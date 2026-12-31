// ===== part: 00-open.js =====
/* DSH课堂活动工作台 — client half.
 * 单文件 client-modules bundle：由 client-parts/*.js 依序拼接而成（build-client.ps1）。
 * 业务数据在 Host 的 dshHomePath('classroom-activity-studio')，通过 /api/classroom-activity/* 读写。
 * 模型调用全部在 Host 完成；本文件不包含任何密钥。
 */
window.__ModuleLoader__.load({
  id: 'dsh-classroom-studio',
  factory: (require) => {
    var React = require('react')
    var h = React.createElement

    var API = '/api/classroom-activity'
    var STATE_API = API + '/state'
    var WRITE_API = API + '/state/write'

// ===== part: 01-utils.js =====
// ── 工具 ────────────────────────────────────────────────────────────────────
function uid(prefix) { return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }
function textOf(v) { return typeof v === 'string' ? v : '' }
function clamp(v, min, max) { return Math.min(max, Math.max(min, v)) }
function deepClone(v) { return JSON.parse(JSON.stringify(v)) }

function fetchJSON(url, options) {
  return fetch(url, Object.assign({ credentials: 'same-origin', cache: 'no-store' }, options || {}))
    .then(function (response) {
      return response.json().catch(function () { return {} }).then(function (data) {
        if (!response.ok) throw new Error(data && data.error ? data.error : 'HTTP ' + response.status)
        return data
      })
    })
}

function postJSON(url, body) {
  return fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

// SSE 读取：onEvent 收到每个 data 事件；返回 {done, abort}
function streamPost(url, body, onEvent) {
  var controller = new AbortController()
  var done = fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: controller.signal
  }).then(function (response) {
    if (!response.ok) {
      return response.json().catch(function () { return {} }).then(function (data) {
        throw new Error(data && data.error ? data.error : 'HTTP ' + response.status)
      })
    }
    var reader = response.body.getReader()
    var decoder = new TextDecoder()
    var buffer = ''
    function pump() {
      return reader.read().then(function (result) {
        if (result.done) return
        buffer += decoder.decode(result.value, { stream: true })
        var parts = buffer.split('\n\n')
        buffer = parts.pop()
        parts.forEach(function (part) {
          part.split('\n').forEach(function (line) {
            if (line.indexOf('data: ') === 0) {
              try { onEvent(JSON.parse(line.slice(6))) } catch (_) { /* 忽略坏帧 */ }
            }
          })
        })
        return pump()
      })
    }
    return pump()
  }).catch(function (error) {
    if (error && error.name === 'AbortError') { onEvent({ type: 'cancelled' }); return }
    throw error
  })
  return { done: done, abort: function () { controller.abort() } }
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(function () { return true }).catch(function () { return legacyCopy(text) })
  }
  return Promise.resolve(legacyCopy(text))
}
function legacyCopy(text) {
  try {
    var area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    var ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch (_) { return false }
}

function downloadText(name, text, mime) {
  var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' })
  var url = URL.createObjectURL(blob)
  var a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(function () { URL.revokeObjectURL(url) }, 4000)
}

function fileToBase64(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader()
    reader.onload = function () {
      var result = String(reader.result || '')
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = function () { reject(new Error('文件读取失败。')) }
    reader.readAsDataURL(file)
  })
}

function fmtTime(iso) {
  if (!iso) return ''
  return String(iso).slice(0, 16).replace('T', ' ')
}

function hexToRgb(hex) {
  var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())
  if (!m) return null
  var n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function luminance(hex) {
  var rgb = hexToRgb(hex)
  if (!rgb) return 1
  var channels = rgb.map(function (v) {
    var c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}
function contrastRatio(a, b) {
  var la = luminance(a), lb = luminance(b)
  var hi = Math.max(la, lb), lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}
function readableText(bg) { return luminance(bg) > 0.45 ? '#172033' : '#F8FAFC' }

// 从图片提取主色（canvas 量化），用于参考版式本地解析
function extractPalette(img, count) {
  try {
    var canvas = document.createElement('canvas')
    var scale = Math.min(1, 96 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height))
    canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale))
    canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale))
    var ctx2 = canvas.getContext('2d', { willReadFrequently: true })
    ctx2.drawImage(img, 0, 0, canvas.width, canvas.height)
    var data = ctx2.getImageData(0, 0, canvas.width, canvas.height).data
    var buckets = {}
    for (var i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue
      var key = (data[i] >> 5) + ',' + (data[i + 1] >> 5) + ',' + (data[i + 2] >> 5)
      var bucket = buckets[key] || (buckets[key] = { n: 0, r: 0, g: 0, b: 0 })
      bucket.n++; bucket.r += data[i]; bucket.g += data[i + 1]; bucket.b += data[i + 2]
    }
    var sorted = Object.keys(buckets).map(function (k) { return buckets[k] })
      .sort(function (a, b) { return b.n - a.n })
      .slice(0, count || 6)
    return sorted.map(function (bucket) {
      var r = Math.round(bucket.r / bucket.n), g = Math.round(bucket.g / bucket.n), b = Math.round(bucket.b / bucket.n)
      return '#' + [r, g, b].map(function (v) { return v.toString(16).padStart(2, '0') }).join('').toUpperCase()
    })
  } catch (_) { return [] }
}

// WebAudio 程序化音效试听（与作品内实现同一思路：振荡器+包络）
var audioCtx = null
function playTone(kind, volume) {
  try {
    var Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return false
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') audioCtx.resume()
    var now = audioCtx.currentTime
    var gain = audioCtx.createGain()
    gain.connect(audioCtx.destination)
    var vol = clamp(volume == null ? 0.4 : volume, 0, 1) * 0.5
    var recipes = {
      click: [[880, 0.05, 'square']],
      select: [[660, 0.07, 'sine'], [990, 0.07, 'sine']],
      correct: [[523, 0.09, 'sine'], [659, 0.09, 'sine'], [784, 0.16, 'sine']],
      wrong: [[220, 0.16, 'sawtooth'], [174, 0.2, 'sawtooth']],
      score: [[784, 0.06, 'triangle'], [1046, 0.1, 'triangle']],
      combo: [[659, 0.05, 'square'], [784, 0.05, 'square'], [988, 0.05, 'square'], [1318, 0.12, 'square']],
      countdown: [[440, 0.08, 'sine']],
      timeup: [[330, 0.2, 'sine'], [262, 0.3, 'sine']],
      victory: [[523, 0.1, 'sine'], [659, 0.1, 'sine'], [784, 0.1, 'sine'], [1046, 0.3, 'sine']],
      flip: [[500, 0.04, 'triangle'], [700, 0.05, 'triangle']],
      start: [[392, 0.08, 'sine'], [523, 0.08, 'sine'], [659, 0.14, 'sine']],
      end: [[659, 0.1, 'sine'], [523, 0.1, 'sine'], [392, 0.2, 'sine']]
    }
    var recipe = recipes[kind] || recipes.click
    var t = now
    recipe.forEach(function (note) {
      var osc = audioCtx.createOscillator()
      osc.type = note[2]
      osc.frequency.value = note[0]
      var g = audioCtx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + note[1])
      osc.connect(g); g.connect(gain)
      osc.start(t); osc.stop(t + note[1] + 0.02)
      t += note[1] * 0.8
    })
    gain.gain.setValueAtTime(1, now)
    return true
  } catch (_) { return false }
}

function speak(text, rate) {
  try {
    if (!window.speechSynthesis) return false
    window.speechSynthesis.cancel()
    var utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'zh-CN'
    utter.rate = rate || 1
    window.speechSynthesis.speak(utter)
    return true
  } catch (_) { return false }
}
// ===== part: 02-css.js =====
// ── DSH 课堂活动工作台设计系统（§6：极简白＋科技蓝＋局部 AI 蓝紫渐变） ──────
var CSS = [
'.cas{--cas-primary:#2563EB;--cas-primary-hover:#1D4ED8;--cas-primary-light:#EFF6FF;--cas-ai:#7C3AED;--cas-ai-2:#6366F1;--cas-bg:#F6F8FC;--cas-surface:#FFFFFF;--cas-surface-2:#F8FAFC;--cas-text:#172033;--cas-text-2:#64748B;--cas-border:#E2E8F0;--cas-success:#16A34A;--cas-warning:#D97706;--cas-error:#DC2626;--cas-r-sm:6px;--cas-r-md:8px;--cas-r-lg:12px;--cas-r-xl:16px;',
'--cas-glass:rgba(255,255,255,.6);--cas-glass-2:rgba(255,255,255,.42);--cas-glass-border:rgba(255,255,255,.55);--cas-glass-shadow:0 8px 32px rgba(31,38,135,.12);--cas-glass-hi:inset 0 1px 0 rgba(255,255,255,.5);',
'--cas-ambient:radial-gradient(1100px 760px at 88% -12%,rgba(96,165,250,.4),transparent 62%),radial-gradient(950px 700px at -12% 112%,rgba(124,58,237,.3),transparent 62%),radial-gradient(760px 560px at 52% 58%,rgba(45,212,191,.2),transparent 60%),var(--cas-bg);',
'display:flex;flex-direction:column;flex:1;min-height:0;min-width:0;width:100%;height:100%;box-sizing:border-box;font-family:Inter,"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif;color:var(--cas-text);background:var(--cas-ambient);font-size:14px;line-height:1.55;container-type:inline-size;container-name:cas}',
'.cas *,.cas *::before,.cas *::after{box-sizing:border-box}',
':root[data-theme="dark"] .cas,.cas[data-dark="1"]{--cas-primary:#60A5FA;--cas-primary-hover:#93C5FD;--cas-primary-light:#1E3A5F;--cas-bg:#0F172A;--cas-surface:#1E293B;--cas-surface-2:#16213A;--cas-text:#E2E8F0;--cas-text-2:#94A3B8;--cas-border:#334155;--cas-glass:rgba(15,23,42,.55);--cas-glass-2:rgba(30,41,59,.4);--cas-glass-border:rgba(255,255,255,.14);--cas-glass-shadow:0 8px 32px rgba(0,0,0,.35);--cas-glass-hi:inset 0 1px 0 rgba(255,255,255,.08);--cas-ambient:radial-gradient(1100px 760px at 88% -12%,rgba(37,99,235,.3),transparent 62%),radial-gradient(950px 700px at -12% 112%,rgba(124,58,237,.24),transparent 62%),radial-gradient(760px 560px at 52% 58%,rgba(14,165,233,.14),transparent 60%),var(--cas-bg)}',
'@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .cas{--cas-primary:#60A5FA;--cas-primary-hover:#93C5FD;--cas-primary-light:#1E3A5F;--cas-bg:#0F172A;--cas-surface:#1E293B;--cas-surface-2:#16213A;--cas-text:#E2E8F0;--cas-text-2:#94A3B8;--cas-border:#334155;--cas-glass:rgba(15,23,42,.55);--cas-glass-2:rgba(30,41,59,.4);--cas-glass-border:rgba(255,255,255,.14);--cas-glass-shadow:0 8px 32px rgba(0,0,0,.35);--cas-glass-hi:inset 0 1px 0 rgba(255,255,255,.08);--cas-ambient:radial-gradient(1100px 760px at 88% -12%,rgba(37,99,235,.3),transparent 62%),radial-gradient(950px 700px at -12% 112%,rgba(124,58,237,.24),transparent 62%),radial-gradient(760px 560px at 52% 58%,rgba(14,165,233,.14),transparent 60%),var(--cas-bg)}}',
// 顶部栏
'.cas-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 16px;min-height:56px;flex:0 0 auto;background:var(--cas-surface);border-bottom:1px solid var(--cas-border)}',
'.cas-brand{display:flex;align-items:center;gap:8px;min-width:0}',
'.cas-logo{width:26px;height:26px;border-radius:7px;background:linear-gradient(135deg,var(--cas-primary),var(--cas-ai));display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;flex:0 0 auto}',
'.cas-title{font-size:18px;font-weight:700;white-space:nowrap}',
'.cas-proj-name{border:1px solid transparent;background:transparent;color:var(--cas-text);font-size:14px;font-weight:600;padding:4px 8px;border-radius:var(--cas-r-md);min-width:120px;max-width:260px}',
'.cas-proj-name:hover,.cas-proj-name:focus{border-color:var(--cas-border);background:var(--cas-surface-2);outline:none}',
'.cas-bar-actions{display:flex;align-items:center;gap:8px;margin-left:auto;flex-wrap:wrap}',
'.cas-save-state{font-size:12px;color:var(--cas-text-2);white-space:nowrap}',
'.cas-save-state[data-state="error"]{color:var(--cas-error)}',
'.cas-save-state[data-state="saving"]{color:var(--cas-warning)}',
// 主体三栏
'.cas-body{display:flex;flex:1;min-height:0;min-width:0}',
'.cas-nav{flex:0 0 auto;width:184px;background:var(--cas-surface);border-right:1px solid var(--cas-border);display:flex;flex-direction:column;padding:8px;gap:2px;overflow-y:auto;transition:width .18s ease}',
'.cas-nav[data-collapsed="1"]{width:56px}',
'.cas-nav-item{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:var(--cas-r-md);border:none;background:transparent;color:var(--cas-text-2);font-size:14px;font-weight:500;cursor:pointer;text-align:left;width:100%;white-space:nowrap;overflow:hidden}',
'.cas-nav-item:hover{background:var(--cas-surface-2);color:var(--cas-text)}',
'.cas-nav-item[data-on="1"]{background:var(--cas-primary-light);color:var(--cas-primary);font-weight:600}',
'.cas-nav-item .cas-nav-ico{flex:0 0 18px;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:15px}',
'.cas-nav[data-collapsed="1"] .cas-nav-label{display:none}',
'.cas-nav-sep{height:1px;background:var(--cas-border);margin:6px 4px}',
'.cas-nav-foot{margin-top:auto;padding-top:8px}',
// 配置面板
'.cas-config{flex:0 0 auto;width:400px;min-width:300px;max-width:560px;background:var(--cas-surface);border-right:1px solid var(--cas-border);display:flex;flex-direction:column;min-height:0}',
'.cas-config-head{padding:14px 16px 10px;border-bottom:1px solid var(--cas-border);display:flex;align-items:center;gap:8px}',
'.cas-config-title{font-size:18px;font-weight:600}',
'.cas-config-body{flex:1;overflow-y:auto;padding:16px;min-height:0}',
'.cas-config-foot{padding:12px 16px;border-top:1px solid var(--cas-border);background:var(--cas-surface)}',
'.cas-resizer{flex:0 0 5px;cursor:col-resize;background:transparent;transition:background .15s}',
'.cas-resizer:hover,.cas-resizer[data-active="1"]{background:var(--cas-primary-light)}',
// 右侧预览+AI
'.cas-right{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0}',
'.cas-preview{flex:1;display:flex;flex-direction:column;min-height:0;background:transparent}',
'.cas-preview-tabs{display:flex;align-items:center;gap:4px;padding:8px 12px 0;flex-wrap:wrap}',
'.cas-tab{border:none;background:transparent;color:var(--cas-text-2);font-size:13px;font-weight:500;padding:6px 12px;border-radius:var(--cas-r-md) var(--cas-r-md) 0 0;cursor:pointer}',
'.cas-tab[data-on="1"]{background:var(--cas-surface);color:var(--cas-primary);font-weight:600}',
'.cas-preview-tools{display:flex;align-items:center;gap:8px;padding:6px 12px;background:var(--cas-surface);border-bottom:1px solid var(--cas-border);flex-wrap:wrap;font-size:12px;color:var(--cas-text-2)}',
'.cas-canvas-wrap{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:auto;padding:16px;position:relative}',
'.cas-canvas-wrap[data-bg="dark"]{background:#1E293B}',
'.cas-canvas-wrap[data-bg="checker"]{background:repeating-conic-gradient(#E2E8F0 0% 25%,#F8FAFC 0% 50%) 50%/20px 20px}',
'.cas-canvas{position:relative;background:#fff;box-shadow:0 2px 12px rgba(15,23,42,.12);border-radius:4px;overflow:hidden;flex:0 0 auto}',
'.cas-canvas iframe{position:absolute;inset:0;width:100%;height:100%;border:none;background:#fff}',
'.cas-empty-canvas{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--cas-text-2);text-align:center;padding:24px;width:100%;height:100%}',
'.cas-empty-canvas h3{margin:0;font-size:16px;color:var(--cas-text)}',
// AI 对话区
'.cas-assistant{flex:0 0 auto;height:220px;min-height:120px;background:var(--cas-surface);border-top:1px solid var(--cas-border);display:flex;flex-direction:column;min-width:0}',
'.cas-assistant[data-collapsed="1"]{height:42px;min-height:42px}',
'.cas-assistant-head{display:flex;align-items:center;gap:8px;padding:6px 12px;border-bottom:1px solid var(--cas-border);font-size:13px;font-weight:600;flex:0 0 42px;height:42px;min-height:42px;overflow:hidden;flex-wrap:nowrap}',
'.cas-assistant-head .cas-btn{flex-shrink:0}',
'.cas-assistant-body{flex:1;overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px;min-height:0}',
'.cas-msg{max-width:86%;padding:8px 12px;border-radius:var(--cas-r-lg);font-size:13px;white-space:pre-wrap;word-break:break-word}',
'.cas-msg[data-role="user"]{align-self:flex-end;background:var(--cas-primary);color:#fff;border-bottom-right-radius:4px}',
'.cas-msg[data-role="assistant"]{align-self:flex-start;background:var(--cas-surface-2);border:1px solid var(--cas-border);border-bottom-left-radius:4px}',
'.cas-msg[data-role="system"]{align-self:center;background:transparent;color:var(--cas-text-2);font-size:12px;padding:2px 8px}',
'.cas-assistant-input{display:flex;gap:8px;padding:8px 12px;border-top:1px solid var(--cas-border);flex:0 0 auto}',
'.cas-assistant-input textarea{flex:1;resize:none;height:40px;max-height:96px}',
'.cas-native-conv{flex:1;min-height:0;display:flex;flex-direction:column}',
// 通用控件
'.cas-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 14px;border-radius:var(--cas-r-md);border:1px solid var(--cas-border);background:var(--cas-surface);color:var(--cas-text);font-size:13px;font-weight:500;cursor:pointer;transition:background .15s,border-color .15s;white-space:nowrap;font-family:inherit}',
'.cas-btn:hover{background:var(--cas-surface-2);border-color:var(--cas-text-2)}',
'.cas-btn:disabled{opacity:.5;cursor:not-allowed}',
'.cas-btn.primary{height:44px;padding:0 20px;background:var(--cas-primary);border-color:var(--cas-primary);color:#fff;font-size:15px;font-weight:600}',
'.cas-btn.primary:hover{background:var(--cas-primary-hover);border-color:var(--cas-primary-hover)}',
'.cas-btn.ai{background:linear-gradient(135deg,var(--cas-primary),var(--cas-ai));border:none;color:#fff}',
'.cas-btn.ai:hover{filter:brightness(1.08)}',
'.cas-btn.danger{color:var(--cas-error);border-color:var(--cas-error)}',
'.cas-btn.sm{height:28px;padding:0 10px;font-size:12px}',
'.cas-btn.icon{width:32px;height:32px;padding:0;font-size:15px}',
'.cas-btn.block{width:100%}',
'.cas-input,.cas-textarea,.cas-select{width:100%;border:1px solid var(--cas-border);border-radius:var(--cas-r-md);background:var(--cas-surface);color:var(--cas-text);font-size:14px;font-family:inherit;padding:0 12px;transition:border-color .15s}',
'.cas-input,.cas-select{height:40px}',
'.cas-textarea{padding:10px 12px;resize:vertical;min-height:72px;line-height:1.6}',
'.cas-input:focus,.cas-textarea:focus,.cas-select:focus{outline:none;border-color:var(--cas-primary);box-shadow:0 0 0 3px var(--cas-primary-light)}',
'.cas-field{display:flex;flex-direction:column;gap:6px;margin-bottom:16px}',
'.cas-label{font-size:14px;font-weight:500;display:flex;align-items:center;gap:6px}',
'.cas-hint{font-size:12px;color:var(--cas-text-2);margin:0 0 10px;line-height:1.6}',
'.cas-group{border:1px solid var(--cas-border);border-radius:var(--cas-r-lg);margin-bottom:14px;background:var(--cas-surface);overflow:hidden}',
'.cas-group-head{display:flex;align-items:center;gap:8px;padding:10px 14px;cursor:pointer;background:var(--cas-surface-2);font-size:14px;font-weight:600;user-select:none}',
'.cas-group-head .cas-caret{margin-left:auto;color:var(--cas-text-2);font-size:12px;transition:transform .15s}',
'.cas-group[data-open="1"] .cas-caret{transform:rotate(90deg)}',
'.cas-group-body{padding:14px}',
'.cas-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
'.cas-row>*{min-width:0}',
'.cas-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
'.cas-tags{display:flex;flex-wrap:wrap;gap:6px}',
'.cas-tag{border:1px solid var(--cas-border);background:var(--cas-surface);color:var(--cas-text-2);border-radius:999px;padding:4px 12px;font-size:12px;cursor:pointer;transition:all .15s;font-family:inherit}',
'.cas-tag:hover{border-color:var(--cas-primary);color:var(--cas-primary)}',
'.cas-tag[data-on="1"]{background:var(--cas-primary);border-color:var(--cas-primary);color:#fff}',
'.cas-tag[data-tint="ai"][data-on="1"]{background:linear-gradient(135deg,var(--cas-primary),var(--cas-ai));border-color:transparent}',
'.cas-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}',
'.cas-card{border:1px solid var(--cas-border);border-radius:var(--cas-r-lg);background:var(--cas-surface);padding:10px 8px;cursor:pointer;text-align:center;transition:all .15s;font-family:inherit;color:var(--cas-text)}',
'.cas-card:hover{border-color:var(--cas-primary);transform:translateY(-1px)}',
'.cas-card[data-on="1"]{border-color:var(--cas-primary);background:var(--cas-primary-light);box-shadow:0 0 0 1px var(--cas-primary)}',
'.cas-card-name{font-size:13px;font-weight:600}',
'.cas-card-hint{font-size:11px;color:var(--cas-text-2);margin-top:2px;line-height:1.4}',
'.cas-switch{position:relative;width:36px;height:20px;border-radius:999px;background:var(--cas-border);border:none;cursor:pointer;transition:background .15s;flex:0 0 auto;padding:0}',
'.cas-switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s;box-shadow:0 1px 3px rgba(0,0,0,.2)}',
'.cas-switch[aria-checked="true"]{background:var(--cas-primary)}',
'.cas-switch[aria-checked="true"]::after{left:18px}',
'.cas-slider{width:100%;accent-color:var(--cas-primary);height:20px}',
'.cas-badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 8px;border-radius:999px;background:var(--cas-surface-2);color:var(--cas-text-2);border:1px solid var(--cas-border)}',
'.cas-badge[data-tone="ok"]{color:var(--cas-success);border-color:var(--cas-success)}',
'.cas-badge[data-tone="warn"]{color:#B45309;border-color:#B45309}',
'.cas-badge[data-tone="err"]{color:var(--cas-error);border-color:var(--cas-error)}',
'.cas-badge[data-tone="ai"]{color:var(--cas-ai);border-color:var(--cas-ai)}',
'.cas-lock{border:none;background:transparent;cursor:pointer;font-size:13px;color:var(--cas-text-2);padding:2px 6px;border-radius:var(--cas-r-sm)}',
'.cas-lock[data-on="1"]{color:var(--cas-warning)}',
'.cas-empty{padding:32px 16px;text-align:center;color:var(--cas-text-2);font-size:13px}',
'.cas-err{color:var(--cas-error);font-size:12px;margin:6px 0;white-space:pre-wrap}',
'.cas-ok{color:var(--cas-success);font-size:12px;margin:6px 0}',
// 知识点列表
'.cas-klist{display:flex;flex-direction:column;gap:8px}',
'.cas-kitem{display:flex;gap:8px;align-items:flex-start;border:1px solid var(--cas-border);border-radius:var(--cas-r-md);padding:8px 10px;background:var(--cas-surface-2)}',
'.cas-kitem textarea{flex:1;border:none;background:transparent;resize:vertical;min-height:36px;font-size:13px;color:var(--cas-text);font-family:inherit;padding:2px}',
'.cas-kitem textarea:focus{outline:none}',
'.cas-knum{flex:0 0 22px;height:22px;border-radius:50%;background:var(--cas-primary-light);color:var(--cas-primary);font-size:11px;font-weight:600;display:flex;align-items:center;justify-content:center;margin-top:4px}',
// 布局缩略图
'.cas-layout-thumb{width:100%;height:44px;border-radius:4px;background:var(--cas-surface-2);border:1px solid var(--cas-border);position:relative;overflow:hidden;margin-bottom:6px}',
'.cas-layout-thumb i{position:absolute;background:var(--cas-primary);opacity:.55;border-radius:2px}',
// 色板
'.cas-palette{display:flex;flex-direction:column;gap:4px;align-items:center;border:1px solid var(--cas-border);border-radius:var(--cas-r-md);padding:8px 6px;cursor:pointer;background:var(--cas-surface);font-family:inherit;color:var(--cas-text)}',
'.cas-palette[data-on="1"]{border-color:var(--cas-primary);box-shadow:0 0 0 1px var(--cas-primary)}',
'.cas-swatches{display:flex;gap:3px}',
'.cas-swatch{width:18px;height:18px;border-radius:4px;border:1px solid rgba(0,0,0,.08)}',
'.cas-color-field{display:flex;align-items:center;gap:8px}',
'.cas-color-field input[type="color"]{width:36px;height:32px;border:1px solid var(--cas-border);border-radius:var(--cas-r-sm);padding:2px;background:var(--cas-surface);cursor:pointer}',
'.cas-color-field input[type="text"]{flex:1;height:32px;font-family:Consolas,monospace;font-size:12px}',
// 风格库
'.cas-style-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px}',
'.cas-style-card{border:1px solid var(--cas-border);border-radius:var(--cas-r-lg);overflow:hidden;cursor:pointer;background:var(--cas-surface);transition:all .15s;padding:0;font-family:inherit;color:var(--cas-text);text-align:left}',
'.cas-style-card:hover{border-color:var(--cas-primary);transform:translateY(-1px)}',
'.cas-style-card[data-on="1"]{border-color:var(--cas-primary);box-shadow:0 0 0 2px var(--cas-primary-light)}',
'.cas-style-thumb{height:64px;position:relative;overflow:hidden}',
'.cas-style-meta{padding:6px 8px}',
'.cas-style-name{font-size:12px;font-weight:600;display:flex;align-items:center;gap:4px}',
'.cas-style-cat{font-size:10px;color:var(--cas-text-2)}',
'.cas-fav{border:none;background:transparent;cursor:pointer;font-size:12px;padding:0;margin-left:auto;color:var(--cas-text-2)}',
'.cas-fav[data-on="1"]{color:var(--cas-warning)}',
// 动效预览
'.cas-anim-stage{height:150px;border-radius:var(--cas-r-lg);background:var(--cas-surface-2);border:1px solid var(--cas-border);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;margin-bottom:10px}',
'.cas-anim-box{width:110px;height:70px;border-radius:10px;background:linear-gradient(135deg,var(--cas-primary),var(--cas-ai));color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600}',
'@keyframes casFade{from{opacity:0}to{opacity:1}}',
'@keyframes casSlide{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}',
'@keyframes casPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}',
'@keyframes casBounce{0%,100%{transform:translateY(0)}30%{transform:translateY(-18px)}60%{transform:translateY(-6px)}}',
'@keyframes casScan{0%{box-shadow:0 0 0 0 rgba(37,99,235,.5)}70%{box-shadow:0 0 0 16px rgba(37,99,235,0)}100%{box-shadow:0 0 0 0 rgba(37,99,235,0)}}',
'@keyframes casWrite{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}',
'@keyframes casFloat{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-8px) rotate(1deg)}}',
'.cas-anim-box[data-anim="minimal"]{animation:casFade .2s ease both}',
'.cas-anim-box[data-anim="soft"]{animation:casSlide .6s cubic-bezier(.22,.8,.36,1) both}',
'.cas-anim-box[data-anim="lively"]{animation:casPop .5s cubic-bezier(.34,1.56,.64,1) both}',
'.cas-anim-box[data-anim="game"]{animation:casBounce .8s ease both}',
'.cas-anim-box[data-anim="tech"]{animation:casScan 1s ease both}',
'.cas-anim-box[data-anim="immersive"]{animation:casFloat 2.4s ease-in-out infinite}',
'.cas-anim-box[data-anim="chalk"]{animation:casWrite .9s steps(12) both}',
'.cas-anim-box[data-anim="present"]{animation:casSlide .8s ease both}',
'@media (prefers-reduced-motion:reduce){.cas-anim-box,.cas-spinner{animation:none!important}.cas-card:hover,.cas-style-card:hover,.cas-proj-item:hover{transform:none!important}.cas-btn,.cas-tag,.cas-card,.cas-nav-item{transition:none!important}}',
// 参考版式
'.cas-ref-item{border:1px solid var(--cas-border);border-radius:var(--cas-r-lg);padding:12px;margin-bottom:12px;background:var(--cas-surface)}',
'.cas-ref-img-wrap{position:relative;border-radius:var(--cas-r-md);overflow:hidden;margin:8px 0;cursor:crosshair;background:var(--cas-surface-2)}',
'.cas-ref-img-wrap img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}',
'.cas-ref-region{position:absolute;border:2px solid var(--cas-ai);background:rgba(124,58,237,.14);border-radius:3px}',
'.cas-ref-region b{position:absolute;top:-18px;left:0;font-size:10px;background:var(--cas-ai);color:#fff;padding:1px 6px;border-radius:3px;font-weight:500}',
// 预览中心文本视图
'.cas-codeview{flex:1;min-height:0;display:flex;flex-direction:column;padding:12px;gap:8px}',
'.cas-codeview textarea{flex:1;font-family:Consolas,"JetBrains Mono",monospace;font-size:12px;line-height:1.5;resize:none;white-space:pre;overflow:auto}',
'.cas-report{flex:1;overflow-y:auto;padding:12px 16px}',
'.cas-report-item{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--cas-border);font-size:13px}',
'.cas-report-item .cas-badge{flex:0 0 auto;margin-top:1px}',
// 生成进度
'.cas-genbar{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:8px 16px;background:var(--cas-primary-light);border-bottom:1px solid var(--cas-border);font-size:13px;flex:0 0 auto}',
'.cas-genbar-row{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:nowrap}',
'.cas-genbar-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.cas-assistant-resize{height:7px;cursor:ns-resize;display:flex;align-items:center;justify-content:center;background:var(--cas-surface-2);border-bottom:1px solid var(--cas-border);flex:0 0 auto;user-select:none;touch-action:none}',
'.cas-assistant-resize:hover{background:var(--cas-primary-light)}',
'.cas-assistant-grip{width:48px;height:3px;border-radius:2px;background:var(--cas-border)}',
'.cas-bind-bar{padding:5px 12px;font-size:12px;color:var(--cas-text-2);background:var(--cas-primary-light);border-bottom:1px solid var(--cas-border);display:flex;gap:8px;align-items:center;flex:0 0 auto;min-width:0}',
'.cas-spinner{width:14px;height:14px;border:2px solid var(--cas-primary);border-top-color:transparent;border-radius:50%;animation:casSpin .8s linear infinite;flex:0 0 auto}',
'@keyframes casSpin{to{transform:rotate(360deg)}}',
'.cas-gen-stream{max-height:110px;overflow-y:auto;font-family:Consolas,monospace;font-size:11px;color:var(--cas-text-2);background:var(--cas-surface-2);border-radius:var(--cas-r-md);padding:6px 8px;white-space:pre-wrap;word-break:break-all}',
// 项目管理
'.cas-proj-item{display:flex;align-items:center;gap:10px;border:1px solid var(--cas-border);border-radius:var(--cas-r-lg);padding:10px 12px;margin-bottom:8px;background:var(--cas-surface);cursor:pointer;transition:border-color .15s}',
'.cas-proj-item:hover{border-color:var(--cas-primary)}',
'.cas-proj-item[data-on="1"]{border-color:var(--cas-primary);background:var(--cas-primary-light)}',
'.cas-proj-info{flex:1;min-width:0}',
'.cas-proj-title{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.cas-proj-sub{font-size:12px;color:var(--cas-text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.cas-version-item{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--cas-border);border-radius:var(--cas-r-md);margin-bottom:6px;font-size:12px;background:var(--cas-surface)}',
// 模态
'.cas-modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;z-index:1000;padding:24px}',
'.cas-modal{background:var(--cas-surface);border-radius:var(--cas-r-xl);max-width:640px;width:100%;max-height:84vh;display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(15,23,42,.25)}',
'.cas-modal-head{display:flex;align-items:center;gap:8px;padding:14px 18px;border-bottom:1px solid var(--cas-border);font-size:15px;font-weight:600}',
'.cas-modal-body{padding:16px 18px;overflow-y:auto;flex:1;min-height:0}',
'.cas-modal-foot{padding:12px 18px;border-top:1px solid var(--cas-border);display:flex;gap:8px;justify-content:flex-end}',
// 素材
'.cas-asset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}',
'.cas-asset{border:1px solid var(--cas-border);border-radius:var(--cas-r-lg);overflow:hidden;background:var(--cas-surface)}',
'.cas-asset-thumb{height:80px;display:flex;align-items:center;justify-content:center;background:var(--cas-surface-2);overflow:hidden}',
'.cas-asset-thumb img{max-width:100%;max-height:100%;object-fit:contain}',
'.cas-asset-meta{padding:6px 8px;font-size:11px}',
// 全屏专注
'.cas-fullscreen{position:fixed;inset:0;z-index:999;background:#0F172A;display:flex;flex-direction:column}',
'.cas-fullscreen .cas-canvas-wrap{flex:1;padding:0}',
'.cas-fullscreen-bar{display:flex;align-items:center;gap:8px;padding:6px 12px;background:#1E293B;color:#E2E8F0;font-size:12px}',
// 响应式
'@container cas (max-width:1100px){.cas-config{width:340px;min-width:280px}.cas-nav{width:160px}}',
'@container cas (max-width:860px){.cas-body{flex-direction:column;overflow-y:auto}.cas-nav{width:100%;flex-direction:row;overflow-x:auto;border-right:none;border-bottom:1px solid var(--cas-border)}.cas-nav-sep,.cas-nav-foot{display:none}.cas-config{width:100%;max-width:none;border-right:none;border-bottom:1px solid var(--cas-border);max-height:46vh}.cas-resizer{display:none}.cas-right{min-height:420px}}',
// ── 玻璃拟态（Glassmorphism）：半透明磨砂面板 + 环境光背景 ──
'.cas-bar,.cas-nav,.cas-config,.cas-assistant,.cas-preview-tools,.cas-modal{background:var(--cas-glass);backdrop-filter:blur(18px) saturate(1.5);-webkit-backdrop-filter:blur(18px) saturate(1.5);box-shadow:var(--cas-glass-shadow),var(--cas-glass-hi)}',
'.cas-bar{border-bottom:1px solid var(--cas-glass-border)}',
'.cas-nav{border-right:1px solid var(--cas-glass-border)}',
'.cas-config{border-right:1px solid var(--cas-glass-border)}',
'.cas-config-head,.cas-config-foot{background:transparent;border-color:var(--cas-glass-border)}',
'.cas-assistant{border-top:1px solid var(--cas-glass-border)}',
'.cas-assistant-head,.cas-assistant-body,.cas-assistant-resize{background:transparent}',
'.cas-assistant-resize{border-bottom:1px solid var(--cas-glass-border)}',
'.cas-bind-bar{background:var(--cas-glass-2);border-bottom:1px solid var(--cas-glass-border)}',
'.cas-preview-tools{border-bottom:1px solid var(--cas-glass-border)}',
'.cas-tab[data-on="1"]{background:var(--cas-glass)}',
'.cas-group,.cas-card,.cas-proj-item,.cas-version-item,.cas-ref-item,.cas-asset,.cas-kitem,.cas-input,.cas-textarea,.cas-select,.cas-btn,.cas-tag,.cas-palette,.cas-style-card{background:var(--cas-glass-2);border-color:var(--cas-glass-border)}',
'.cas-group-head{background:var(--cas-glass-2)}',
'.cas-asset-thumb,.cas-style-thumb{background:var(--cas-glass-2)}',
'.cas-modal{border:1px solid var(--cas-glass-border)}',
'.cas-nav-item[data-on="1"]{background:var(--cas-glass);box-shadow:var(--cas-glass-hi)}',
'@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.cas-bar,.cas-nav,.cas-config,.cas-assistant,.cas-preview-tools,.cas-modal{background:var(--cas-surface)}}'
].join('\n')

var styleEl = null
function ensureStyles() {
  if (styleEl && document.head.contains(styleEl)) return
  styleEl = document.querySelector('style[data-plugin-css="dsh-classroom-studio"]')
  if (!styleEl) {
    styleEl = document.createElement('style')
    styleEl.dataset.pluginCss = 'dsh-classroom-studio'
    document.head.appendChild(styleEl)
  }
  if (styleEl.textContent !== CSS) styleEl.textContent = CSS
}

// ===== part: 03-controls.js =====
// ── 通用控件 ────────────────────────────────────────────────────────────────
function Field(props) {
  return h('label', { className: 'cas-field' },
    h('span', { className: 'cas-label' }, props.label, props.right || null),
    props.children,
    props.hint ? h('span', { className: 'cas-hint', style: { margin: 0 } }, props.hint) : null)
}

function Input(props) {
  return h('input', {
    className: 'cas-input' + (props.className ? ' ' + props.className : ''),
    value: props.value == null ? '' : props.value,
    placeholder: props.placeholder,
    type: props.type || 'text',
    list: props.list,
    disabled: props.disabled,
    onChange: function (e) { props.onChange(e.target.value) },
    spellCheck: false
  })
}

function Textarea(props) {
  return h('textarea', {
    className: 'cas-textarea',
    value: props.value == null ? '' : props.value,
    placeholder: props.placeholder,
    rows: props.rows || 4,
    disabled: props.disabled,
    onChange: function (e) { props.onChange(e.target.value) },
    spellCheck: false
  })
}

function Select(props) {
  return h('select', {
    className: 'cas-select',
    value: props.value == null ? '' : props.value,
    disabled: props.disabled,
    onChange: function (e) { props.onChange(e.target.value) }
  }, (props.options || []).map(function (opt) {
    return h('option', { key: opt.id != null ? opt.id : opt, value: opt.id != null ? opt.id : opt }, opt.name != null ? opt.name : opt)
  }))
}

function Switch(props) {
  return h('button', {
    type: 'button',
    className: 'cas-switch',
    role: 'switch',
    'aria-checked': props.checked ? 'true' : 'false',
    'aria-label': props.label || '开关',
    disabled: props.disabled,
    onClick: function () { props.onChange(!props.checked) }
  })
}

function SwitchRow(props) {
  return h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 10 } },
    h('span', { style: { fontSize: 13 } }, props.label),
    h(Switch, { checked: props.checked, onChange: props.onChange, label: props.label }))
}

function Slider(props) {
  return h('div', { className: 'cas-row', style: { gap: 8 } },
    h('input', {
      type: 'range', className: 'cas-slider',
      min: props.min == null ? 0 : props.min,
      max: props.max == null ? 100 : props.max,
      step: props.step == null ? 1 : props.step,
      value: props.value == null ? 0 : props.value,
      disabled: props.disabled,
      onChange: function (e) { props.onChange(Number(e.target.value)) },
      style: { flex: 1 }
    }),
    h('span', { style: { fontSize: 12, color: 'var(--cas-text-2)', minWidth: 44, textAlign: 'right' } },
      props.format ? props.format(props.value) : props.value))
}

function Tags(props) {
  var values = Array.isArray(props.value) ? props.value : []
  return h('div', { className: 'cas-tags' }, (props.options || []).map(function (opt) {
    var id = opt.id != null ? opt.id : opt
    var name = opt.name != null ? opt.name : opt
    var on = values.indexOf(id) >= 0
    return h('button', {
      key: id, type: 'button', className: 'cas-tag',
      'data-on': on ? '1' : '0', 'data-tint': props.tint,
      onClick: function () {
        if (props.multi === false) { props.onChange(on ? [] : [id]); return }
        props.onChange(on ? values.filter(function (v) { return v !== id }) : values.concat([id]))
      }
    }, name)
  }))
}

function Cards(props) {
  return h('div', { className: 'cas-cards', style: props.style }, (props.options || []).map(function (opt) {
    var on = props.value === opt.id
    return h('button', {
      key: opt.id, type: 'button', className: 'cas-card', 'data-on': on ? '1' : '0',
      onClick: function () { props.onChange(opt.id) }
    },
      props.render ? props.render(opt, on) : null,
      h('div', { className: 'cas-card-name' }, opt.name),
      opt.hint ? h('div', { className: 'cas-card-hint' }, opt.hint) : null)
  }))
}

function Group(props) {
  var open = props.open !== false
  return h('section', { className: 'cas-group', 'data-open': open ? '1' : '0' },
    h('div', {
      className: 'cas-group-head',
      onClick: function () { if (props.onToggle) props.onToggle(!open) }
    },
      h('span', { className: 'cas-caret' }, '▶'),
      h('span', null, props.title),
      props.right ? h('span', { onClick: function (e) { e.stopPropagation() }, style: { marginLeft: 8, display: 'inline-flex' } }, props.right) : null),
    open ? h('div', { className: 'cas-group-body' }, props.children) : null)
}

function Modal(props) {
  var panelRef = React.useRef(null)
  var restoreRef = React.useRef(null)
  React.useEffect(function () {
    restoreRef.current = document.activeElement
    var panel = panelRef.current
    function focusables() {
      if (!panel) return []
      return Array.prototype.filter.call(
        panel.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'),
        function (el) { return !el.disabled && el.offsetParent !== null }
      )
    }
    var first = focusables()[0]
    if (first) first.focus()
    function onKey(e) {
      if (e.key === 'Escape') { props.onClose(); return }
      if (e.key === 'Tab') {
        var f = focusables()
        if (!f.length) return
        var idx = f.indexOf(document.activeElement)
        if (e.shiftKey && idx <= 0) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && idx === f.length - 1) { e.preventDefault(); f[0].focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return function () {
      document.removeEventListener('keydown', onKey)
      if (restoreRef.current && restoreRef.current.focus) restoreRef.current.focus()
    }
  }, [props.onClose])
  return h('div', {
    className: 'cas-modal-backdrop',
    onClick: function (e) { if (e.target === e.currentTarget) props.onClose() }
  },
    h('div', { className: 'cas-modal', ref: panelRef, role: 'dialog', 'aria-modal': 'true', 'aria-label': props.title },
      h('div', { className: 'cas-modal-head' },
        h('span', { style: { flex: 1 } }, props.title),
        h('button', { className: 'cas-btn icon', onClick: props.onClose, 'aria-label': '关闭' }, '×')),
      h('div', { className: 'cas-modal-body' }, props.children),
      props.foot ? h('div', { className: 'cas-modal-foot' }, props.foot) : null))
}

function ColorField(props) {
  var value = props.value || ''
  return h('div', { className: 'cas-color-field' },
    h('input', {
      type: 'color',
      value: /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#2563EB',
      onChange: function (e) { props.onChange(e.target.value.toUpperCase()) },
      'aria-label': props.label || '选择颜色'
    }),
    h('input', {
      type: 'text', className: 'cas-input', value: value,
      placeholder: '#2563EB',
      onChange: function (e) { props.onChange(e.target.value) },
      spellCheck: false
    }))
}

function LockButton(props) {
  return h('button', {
    type: 'button', className: 'cas-lock', 'data-on': props.locked ? '1' : '0',
    title: props.locked ? '已锁定：AI 与参考解析不会覆盖。点击解除' : '点击锁定：保护这组参数不被隐式覆盖',
    onClick: function () { props.onToggle(!props.locked) }
  }, h(Icon, { name: props.locked ? 'lock' : 'unlock', size: 12 }), props.locked ? ' 已锁定' : ' 未锁定')
}

var STATUS_LABEL = {
  'passed-static': '静态通过', 'passed-program': '程序验证', 'needs-runtime': '需运行验证',
  'needs-teacher': '需教师确认', failed: '未通过', unverified: '未验证'
}
var STATUS_TONE = {
  'passed-static': 'ok', 'passed-program': 'ok', 'needs-runtime': 'warn',
  'needs-teacher': 'warn', failed: 'err', unverified: ''
}
function StatusBadge(props) {
  return h('span', { className: 'cas-badge', 'data-tone': STATUS_TONE[props.status] || '' },
    STATUS_LABEL[props.status] || props.status)
}

function Empty(props) {
  return h('div', { className: 'cas-empty' }, props.children || '暂无内容')
}

// 布局缩略图（纯 CSS 示意）
var LAYOUT_THUMBS = {
  auto: [[8, 8, 84, 14], [8, 30, 40, 60], [52, 30, 40, 60]],
  'top-bottom': [[8, 6, 84, 16], [8, 28, 84, 40], [8, 74, 84, 18]],
  'left-right': [[6, 8, 42, 84], [52, 8, 42, 84]],
  symmetric: [[4, 8, 42, 84], [54, 8, 42, 84], [47, 30, 6, 40]],
  center: [[30, 20, 40, 60], [6, 8, 18, 12], [76, 8, 18, 12], [6, 80, 18, 12], [76, 80, 18, 12]],
  grid: [[6, 6, 27, 40], [37, 6, 27, 40], [68, 6, 27, 40], [6, 52, 27, 40], [37, 52, 27, 40], [68, 52, 27, 40]],
  zones: [[4, 6, 30, 88], [36, 6, 30, 88], [68, 6, 28, 88]],
  immersive: [[0, 0, 100, 100], [30, 70, 40, 16]],
  custom: [[8, 8, 84, 84]]
}
function LayoutThumb(props) {
  var blocks = LAYOUT_THUMBS[props.id] || LAYOUT_THUMBS.auto
  return h('div', { className: 'cas-layout-thumb' }, blocks.map(function (b, i) {
    return h('i', { key: i, style: { left: b[0] + '%', top: b[1] + '%', width: b[2] + '%', height: b[3] + '%' } })
  }))
}

// 风格缩略图：用风格真实配置渲染
function StyleThumb(props) {
  var s = props.style
  var colors = s.primaryColors || ['#2563EB', '#60A5FA', '#EFF6FF']
  var bg = colors[2] || '#fff'
  var bgStyle = { background: bg }
  if (s.background && s.background.type === 'gradient') bgStyle.background = 'linear-gradient(135deg,' + colors[2] + ',' + colors[0] + '33)'
  if (s.background && (s.background.type === 'pattern' || s.background.type === 'texture')) {
    bgStyle.backgroundImage = 'repeating-linear-gradient(0deg, transparent 0 7px, ' + colors[0] + '18 7px 8px)'
  }
  var radius = (s.componentStyle && s.componentStyle.radius) || 8
  return h('div', { className: 'cas-style-thumb', style: bgStyle },
    h('div', { style: { position: 'absolute', left: '10%', top: '14%', width: '52%', height: 10, borderRadius: Math.min(radius, 6), background: colors[0], opacity: .9 } }),
    h('div', { style: { position: 'absolute', left: '10%', top: '42%', width: '36%', height: 26, borderRadius: Math.min(radius, 12), background: colors[1], opacity: .75 } }),
    h('div', { style: { position: 'absolute', left: '52%', top: '42%', width: '36%', height: 26, borderRadius: Math.min(radius, 12), background: colors[0], opacity: .35 } }),
    h('div', { style: { position: 'absolute', right: '8%', top: '10%', width: 12, height: 12, borderRadius: '50%', background: colors[1] } }))
}

// ===== part: 04-knowledge.js =====
// ── Module 01 知识清单 ──────────────────────────────────────────────────────
var GRADE_OPTIONS = [
  '幼儿园小班', '幼儿园中班', '幼儿园大班',
  '小学一年级', '小学二年级', '小学三年级', '小学四年级', '小学五年级', '小学六年级',
  '初中七年级', '初中八年级', '初中九年级',
  '高中一年级', '高中二年级', '高中三年级', '中职', '大学'
]

function KnowledgePane(props) {
  var project = props.project
  var k = project.knowledge
  var _paste = React.useState(false); var pasteOpen = _paste[0]; var setPasteOpen = _paste[1]
  var _pasteText = React.useState(''); var pasteText = _pasteText[0]; var setPasteText = _pasteText[1]
  var _pasteItems = React.useState([]); var pasteItems = _pasteItems[0]; var setPasteItems = _pasteItems[1]
  var _pasteChecked = React.useState({}); var pasteChecked = _pasteChecked[0]; var setPasteChecked = _pasteChecked[1]
  var _import = React.useState(null); var importPreview = _import[0]; var setImportPreview = _import[1]
  var _busy = React.useState(''); var busy = _busy[0]; var setBusy = _busy[1]
  var _err = React.useState(''); var err = _err[0]; var setErr = _err[1]
  var fileRef = React.useRef(null)

  function setK(change) { props.onChange({ knowledge: Object.assign({}, k, change) }) }
  function setItem(id, change) {
    setK({ contents: k.contents.map(function (item) { return item.id === id ? Object.assign({}, item, change) : item }) })
  }
  function removeItem(id) {
    setK({ contents: k.contents.filter(function (item) { return item.id !== id }) })
    props.notify('已删除知识点，可点顶栏「撤销」恢复。')
  }
  function addItem() { setK({ contents: k.contents.concat([{ id: uid('k'), text: '', note: '' }]) }) }

  function previewPaste() {
    setErr('')
    if (!pasteText.trim()) { setErr('请先粘贴内容。'); return }
    postJSON(API + '/split-text', { text: pasteText }).then(function (data) {
      var items = data.items || []
      setPasteItems(items)
      var checked = {}
      items.forEach(function (_, i) { checked[i] = true })
      setPasteChecked(checked)
    }).catch(function (e) { setErr(String(e.message || e)) })
  }

  function confirmPaste(mode) {
    var selected = pasteItems.filter(function (_, i) { return pasteChecked[i] })
      .map(function (text) { return { id: uid('k'), text: text, note: '' } })
    if (!selected.length) { setErr('没有选中任何条目。'); return }
    setK({ contents: mode === 'replace' ? selected : k.contents.concat(selected) })
    setPasteOpen(false); setPasteText(''); setPasteItems([])
    props.notify('已' + (mode === 'replace' ? '替换为' : '追加') + ' ' + selected.length + ' 条知识点。')
  }

  function onImportFile(file) {
    if (!file) return
    setErr(''); setBusy('正在解析 ' + file.name + ' …')
    fileToBase64(file).then(function (dataBase64) {
      return postJSON(API + '/import-doc', { fileName: file.name, dataBase64: dataBase64 })
    }).then(function (data) {
      setBusy('')
      setImportPreview({ fileName: file.name, text: data.text || '', lines: data.lines || [], warnings: data.warnings || [], suggested: data.suggested || [] })
    }).catch(function (e) { setBusy(''); setErr(String(e.message || e)) })
  }

  function confirmImport(mode) {
    var items = (importPreview.suggested || []).map(function (text) { return { id: uid('k'), text: text, note: '' } })
    if (!items.length) { setErr('解析结果为空，请检查文件内容。'); return }
    setK({ contents: mode === 'replace' ? items : k.contents.concat(items) })
    setImportPreview(null)
    props.notify('已导入 ' + items.length + ' 条知识点（' + (mode === 'replace' ? '替换' : '追加') + '），可继续编辑。')
  }

  return h('div', null,
    h('p', { className: 'cas-hint' }, '填写本次活动的教学信息。学科由 AI 根据内容自动推断，无需额外填写。知识点会完整保留进作品，不会被擅自删改。'),
    h(Field, { label: '单元' }, h(Input, { value: k.unit, placeholder: '如：第三单元 秦汉时期', onChange: function (v) { setK({ unit: v }) } })),
    h(Field, { label: '主题（课题）' }, h(Input, { value: k.topic, placeholder: '如：水果英语单词', onChange: function (v) { setK({ topic: v }) } })),
    h(Field, { label: '年级', hint: '可搜索选择，也可直接输入自定义年级' },
      h('div', null,
        h(Input, { value: k.grade, placeholder: '如：小学三年级', list: 'cas-grade-list', onChange: function (v) { setK({ grade: v }) } }),
        h('datalist', { id: 'cas-grade-list' }, GRADE_OPTIONS.map(function (g) { return h('option', { key: g, value: g }) })))),
    h(Field, { label: '教学目标' }, h(Textarea, { value: k.objectives, rows: 3, placeholder: '如：正确区分奇数和偶数；能按规则完成分类并说明理由。', onChange: function (v) { setK({ objectives: v }) } })),
    h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 8 } },
      h('span', { className: 'cas-label' }, '教学内容（知识点 ' + k.contents.length + ' 条）'),
      h('div', { className: 'cas-row', style: { gap: 6 } },
        h('button', { className: 'cas-btn sm', onClick: function () { setPasteOpen(true) } }, '批量粘贴'),
        h('button', { className: 'cas-btn sm', onClick: function () { fileRef.current && fileRef.current.click() } }, '导入文档'),
        h('input', {
          ref: fileRef, type: 'file', accept: '.txt,.md,.csv,.docx,.xlsx', style: { display: 'none' },
          onChange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; onImportFile(f) }
        }))),
    busy ? h('p', { className: 'cas-hint' }, busy) : null,
    err ? h('p', { className: 'cas-err' }, err) : null,
    h('div', { className: 'cas-klist' },
      k.contents.map(function (item, index) {
        return h('div', { className: 'cas-kitem', key: item.id },
          h('span', { className: 'cas-knum' }, index + 1),
          h('textarea', {
            value: item.text, rows: 2, placeholder: '知识点 / 题目 / 配对内容…',
            onChange: function (e) { setItem(item.id, { text: e.target.value }) }
          }),
          h('button', { className: 'cas-btn icon sm', title: '删除这条知识点', onClick: function () { removeItem(item.id) } }, '×'))
      }),
      !k.contents.length ? h(Empty, null, '还没有知识点。点「新增知识点」手动输入，或批量粘贴 / 导入文档。') : null),
    h('div', { style: { marginTop: 10 } },
      h('button', { className: 'cas-btn block', onClick: addItem }, '＋ 新增知识点')),

    pasteOpen ? h(Modal, {
      title: '批量粘贴', onClose: function () { setPasteOpen(false) },
      foot: h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn', onClick: function () { setPasteOpen(false) } }, '取消'),
        pasteItems.length ? h('button', { className: 'cas-btn', onClick: function () { confirmPaste('replace') } }, '替换现有知识点') : null,
        pasteItems.length ? h('button', { className: 'cas-btn primary', onClick: function () { confirmPaste('append') } }, '追加 ' + pasteItems.filter(function (_, i) { return pasteChecked[i] }).length + ' 条') : null)
    },
      h('p', { className: 'cas-hint' }, '每行一条；行首编号会自动去掉；过长的分号句会拆分。先预览确认，再写入知识清单。'),
      h(Textarea, { value: pasteText, rows: 6, placeholder: 'Apple 苹果\nBanana 香蕉\nOrange 橙子\nGrape 葡萄', onChange: setPasteText }),
      h('div', { style: { margin: '10px 0' } }, h('button', { className: 'cas-btn', onClick: previewPaste }, '预览拆分')),
      pasteItems.length ? h('div', { className: 'cas-klist' }, pasteItems.map(function (text, i) {
        return h('label', { className: 'cas-kitem', key: i, style: { cursor: 'pointer' } },
          h('input', {
            type: 'checkbox', checked: !!pasteChecked[i],
            onChange: function (e) { setPasteChecked(Object.assign({}, pasteChecked, (function () { var o = {}; o[i] = e.target.checked; return o })())) }
          }),
          h('span', { style: { flex: 1, fontSize: 13 } }, text))
      })) : null) : null,

    importPreview ? h(Modal, {
      title: '导入预览 · ' + importPreview.fileName, onClose: function () { setImportPreview(null) },
      foot: h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn', onClick: function () { setImportPreview(null) } }, '取消'),
        h('button', { className: 'cas-btn', onClick: function () { confirmImport('replace') } }, '替换现有知识点'),
        h('button', { className: 'cas-btn primary', onClick: function () { confirmImport('append') } }, '追加 ' + importPreview.suggested.length + ' 条'))
    },
      importPreview.warnings.map(function (w, i) { return h('p', { key: i, className: 'cas-hint', style: { color: 'var(--cas-warning)' } }, w) }),
      h('p', { className: 'cas-hint' }, '解析结果可直接编辑；确认前不会覆盖知识清单。'),
      h(Textarea, {
        value: importPreview.text, rows: 10,
        onChange: function (v) {
          var lines = v.split(/\r?\n/).map(function (l) { return l.trim() }).filter(Boolean)
          setImportPreview(Object.assign({}, importPreview, { text: v, lines: lines, suggested: lines }))
        }
      })) : null)
}

// ===== part: 05-organization.js =====
// ── Module 02 组织形式（三层结构＋参数联动） ────────────────────────────────
function OrganizationPane(props) {
  var project = props.project
  var P = props.presets
  var o = project.organization
  var _cat = React.useState(''); var activeCat = _cat[0]; var setCat = _cat[1]

  function setO(change) { props.onChange({ organization: Object.assign({}, o, change) }) }

  var categories = P.activityCategories || []
  var currentCat = categories.find(function (c) { return c.id === activeCat })
    || categories.find(function (c) { return c.types.indexOf(o.activityType) >= 0 })
    || categories[0]

  // 参数联动推导（§9.4）
  var hints = []
  var warnings = []
  if (o.participationMode === 'pair-vs') {
    hints.push('双人对战：自动采用左右对称布局、独立操作区域与独立积分、同步计时、明确胜负条件。')
    if (o.interactionMethods.indexOf('拖拽') >= 0 || o.interactionMethods.indexOf('点击') >= 0) {
      hints.push('已选触控类交互：双方操作区将适配触屏，知识点配置保证公平。')
    }
    if (!o.interactionMethods.length) warnings.push('建议至少选择一种交互方式（点击 / 拖拽）。')
  }
  if (o.participationMode === 'group-vs' || o.participationMode === 'group-coop') {
    hints.push('小组模式：建议设置分组数量，布局采用多组分区。')
  }
  if (o.participationMode === 'demo') {
    hints.push('教师演示：控制栏以教师操作为主，不强制计分与胜负。')
  }
  if (o.participationMode === 'multi-device') {
    warnings.push('多终端互动依赖在线服务；离线导出时该能力不可用，会在作品中标注。')
  }
  if (o.interactionMethods.indexOf('语音输入') >= 0) {
    warnings.push('语音输入依赖浏览器识别能力与在线服务，不可用时自动降级为键盘输入。')
  }
  if (o.interactionMethods.indexOf('手写输入') >= 0) {
    warnings.push('手写输入需要触屏/手写板设备；将提供画布手写与键盘输入双通道。')
  }
  if (o.activityType === '拖拽分类' && o.interactionMethods.length && o.interactionMethods.indexOf('拖拽') < 0 && o.interactionMethods.indexOf('点击') < 0) {
    warnings.push('拖拽分类建议包含「拖拽」或「点击」交互，当前组合可能不易操作。')
  }
  if (o.activityType === '连线匹配' && o.interactionMethods.indexOf('连线') < 0 && o.interactionMethods.indexOf('点击') < 0) {
    warnings.push('连线匹配建议包含「连线」或「点击」交互。')
  }

  return h('div', null,
    h('p', { className: 'cas-hint' }, '三层选择：先定课堂组织形式，再选活动类型，最后勾选交互方式。未选的组合由 AI 智能适配。'),
    h(Field, { label: '第一层 · 课堂组织形式' },
      h(Cards, {
        options: P.participationModes, value: o.participationMode,
        onChange: function (v) { setO({ participationMode: v }) }
      })),
    o.participationMode === 'custom' ? h(Field, { label: '自定义组织形式描述' },
      h(Textarea, { value: o.customDescription, rows: 3, placeholder: '描述你的课堂组织方式…', onChange: function (v) { setO({ customDescription: v }) } })) : null,

    h(Field, { label: '第二层 · 课堂活动类型' },
      h('div', { className: 'cas-tags', style: { marginBottom: 8 } }, categories.map(function (c) {
        return h('button', {
          key: c.id, type: 'button', className: 'cas-tag',
          'data-on': currentCat && currentCat.id === c.id ? '1' : '0',
          onClick: function () { setCat(c.id) }
        }, c.name)
      })),
      currentCat ? h(Cards, {
        options: currentCat.types.map(function (t) { return { id: t, name: t } }),
        value: o.activityType,
        onChange: function (v) { setO({ activityType: v }) }
      }) : null),
    o.activityType === '自然语言描述活动机制' || (currentCat && currentCat.id === 'custom') ? h(Field, { label: '自定义活动机制描述' },
      h(Textarea, { value: o.customDescription, rows: 3, placeholder: '用自然语言描述活动玩法、流程与判定…', onChange: function (v) { setO({ customDescription: v }) } })) : null,

    h(Field, { label: '第三层 · 交互操作方式（可多选）' },
      h(Tags, { options: P.interactionMethods, value: o.interactionMethods, multi: true, onChange: function (v) { setO({ interactionMethods: v }) } })),

    hints.length || warnings.length ? h('div', { className: 'cas-group', 'data-open': '1', style: { marginTop: 4 } },
      h('div', { className: 'cas-group-body' },
        h('div', { className: 'cas-label', style: { marginBottom: 6 } }, '参数联动'),
        hints.map(function (t, i) { return h('p', { key: 'h' + i, className: 'cas-hint', style: { margin: '0 0 6px' } }, '✓ ' + t) }),
        warnings.map(function (t, i) { return h('p', { key: 'w' + i, className: 'cas-hint', style: { margin: '0 0 6px', color: 'var(--cas-warning)' } }, '⚠ ' + t) }))) : null)
}

// ── Module 03 活动规则（智能混合型） ────────────────────────────────────────
var QUIZ_TYPES = ['单选', '多选', '判断', '填空', '抢答', '速答', '知识擂台', '积分PK', '竞速比赛']
var ROUND_TYPES = ['闯关', '分组闯关', '接力挑战', '知识擂台', '迷宫']

function RulesPane(props) {
  var project = props.project
  var P = props.presets
  var r = project.rules
  var _adv = React.useState(false); var advOpen = _adv[0]; var setAdvOpen = _adv[1]
  var _fb = React.useState(false); var fbOpen = _fb[0]; var setFbOpen = _fb[1]
  var _tc = React.useState(false); var tcOpen = _tc[0]; var setTcOpen = _tc[1]

  function setR(change) { props.onChange({ rules: Object.assign({}, r, change) }) }
  function numOrNull(v) { return v === '' ? null : Number(v) }

  var type = project.organization.activityType
  var showQuestions = QUIZ_TYPES.indexOf(type) >= 0 || !type
  var showRounds = ROUND_TYPES.indexOf(type) >= 0

  return h('div', null,
    h('p', { className: 'cas-hint' }, '只填你想控制的规则，其余由 AI 按活动类型自动设计。已填参数不会被覆盖。'),
    h('div', { className: 'cas-grid2' },
      h(Field, { label: '活动时长（秒）' },
        h(Input, {
          type: 'number', value: r.duration == null ? '' : r.duration, placeholder: '留空由 AI 决定',
          onChange: function (v) { setR({ duration: numOrNull(v) }) }
        })),
      h(Field, { label: '计时方式' },
        h(Select, {
          value: r.timerMode,
          options: [
            { id: 'auto', name: 'AI 自动' }, { id: 'countdown', name: '倒计时' },
            { id: 'countup', name: '正计时' }, { id: 'none', name: '不计时' }
          ],
          onChange: function (v) { setR({ timerMode: v }) }
        })),
      h(Field, { label: '参与人数' },
        h(Input, {
          type: 'number', value: r.participants == null ? '' : r.participants, placeholder: '留空自动',
          onChange: function (v) { setR({ participants: numOrNull(v) }) }
        })),
      h(Field, { label: '分组数量' },
        h(Input, {
          type: 'number', value: r.groupCount == null ? '' : r.groupCount, placeholder: '留空自动',
          onChange: function (v) { setR({ groupCount: numOrNull(v) }) }
        }))
    ),
    h(Field, { label: '自定义规则描述' }, h(Textarea, { value: r.customRules, rows: 3, placeholder: '如：答错不扣分但冻结 3 秒；每队轮流派一人作答…', onChange: function (v) { setR({ customRules: v }) } })),

    h(Group, { title: '高级参数（按活动类型动态展示）', open: advOpen, onToggle: setAdvOpen },
      h('div', { className: 'cas-grid2' },
        showRounds ? h(Field, { label: '活动轮次' }, h(Input, { type: 'number', value: r.rounds == null ? '' : r.rounds, placeholder: '留空自动', onChange: function (v) { setR({ rounds: numOrNull(v) }) } })) : null,
        showQuestions ? h(Field, { label: '题目数量' }, h(Input, { type: 'number', value: r.questionCount == null ? '' : r.questionCount, placeholder: '留空自动', onChange: function (v) { setR({ questionCount: numOrNull(v) }) } })) : null,
        showQuestions ? h(Field, { label: '出题顺序' }, h(Select, { value: r.questionOrder, options: [{ id: 'auto', name: 'AI 自动' }, { id: 'sequential', name: '顺序' }, { id: 'random', name: '随机' }], onChange: function (v) { setR({ questionOrder: v }) } })) : null,
        h(Field, { label: '每题答题次数' }, h(Input, { type: 'number', value: r.attempts == null ? '' : r.attempts, placeholder: '留空自动', onChange: function (v) { setR({ attempts: numOrNull(v) }) } })),
        h(Field, { label: '错误处理' }, h(Select, { value: r.errorHandling, options: [{ id: 'auto', name: 'AI 自动' }, { id: 'retry', name: '可再次尝试' }, { id: 'reveal', name: '显示正确答案' }, { id: 'skip', name: '跳过' }], onChange: function (v) { setR({ errorHandling: v }) } })),
        h(Field, { label: '连击奖励（分）' }, h(Input, { type: 'number', value: r.comboBonus == null ? '' : r.comboBonus, placeholder: '留空自动', onChange: function (v) { setR({ comboBonus: numOrNull(v) }) } })),
        h(Field, { label: '难度变化' }, h(Select, { value: r.difficultyChange, options: [{ id: 'auto', name: 'AI 自动' }, { id: 'none', name: '不变' }, { id: 'increase', name: '递增' }, { id: 'decrease', name: '递减' }], onChange: function (v) { setR({ difficultyChange: v }) } }))),
      h(Field, { label: '计分规则（JSON 或文字）' }, h(Textarea, {
        value: typeof r.scoring === 'object' && Object.keys(r.scoring || {}).length ? JSON.stringify(r.scoring) : '',
        rows: 2, placeholder: '如 {"correct":10,"wrong":-2,"combo":5}；留空由 AI 设计',
        onChange: function (v) {
          if (!v.trim()) { setR({ scoring: {} }); return }
          try { setR({ scoring: JSON.parse(v) }) } catch (_) { setR({ scoring: { note: v } }) }
        }
      })),
      h(Field, { label: '胜负条件' }, h(Input, { value: r.winCondition, placeholder: '如：先完成全部匹配的一方获胜（非竞赛活动可留空）', onChange: function (v) { setR({ winCondition: v }) } })),
      h(Field, { label: '活动结束条件' }, h(Input, { value: r.endCondition, placeholder: '如：全部题目完成或时间结束', onChange: function (v) { setR({ endCondition: v }) } }))),

    h(Group, {
      title: '评价反馈（自适应）', open: fbOpen, onToggle: setFbOpen,
      right: h('span', { className: 'cas-badge' }, project.feedback.mode === 'adaptive' ? 'AI 按需选择' : '自定义')
    },
      h('div', { className: 'cas-row', style: { marginBottom: 10 } },
        h('span', { style: { fontSize: 13 } }, '由 AI 按活动类型自适应选择'),
        h(Switch, { checked: project.feedback.mode === 'adaptive', label: '自适应反馈', onChange: function (v) { props.onChange({ feedback: Object.assign({}, project.feedback, { mode: v ? 'adaptive' : 'custom' }) }) } })),
      project.feedback.mode === 'custom' ? h(Tags, {
        options: P.feedbackCapabilities, value: project.feedback.enabled, multi: true,
        onChange: function (v) { props.onChange({ feedback: Object.assign({}, project.feedback, { enabled: v }) }) }
      }) : h('p', { className: 'cas-hint', style: { margin: 0 } }, '正误反馈、积分、庆祝、错题回顾等能力按需调用，不会把全部功能塞进每个活动。')),

    h(Group, {
      title: '教师控制（自适应）', open: tcOpen, onToggle: setTcOpen,
      right: h('span', { className: 'cas-badge' }, project.teacherControls.mode === 'adaptive' ? 'AI 按需选择' : '自定义')
    },
      h('div', { className: 'cas-row', style: { marginBottom: 10 } },
        h('span', { style: { fontSize: 13 } }, '由 AI 按活动类型自适应选择'),
        h(Switch, { checked: project.teacherControls.mode === 'adaptive', label: '自适应控制', onChange: function (v) { props.onChange({ teacherControls: Object.assign({}, project.teacherControls, { mode: v ? 'adaptive' : 'custom' }) }) } })),
      project.teacherControls.mode === 'custom' ? h('div', null,
        h(Tags, {
          options: P.teacherControls, value: project.teacherControls.enabledControls, multi: true,
          onChange: function (v) { props.onChange({ teacherControls: Object.assign({}, project.teacherControls, { enabledControls: v }) }) }
        }),
        h(Field, { label: '控制栏位置', hint: '重新开始 / 提前结束等操作自带误触保护' },
          h(Select, {
            value: project.teacherControls.placement,
            options: [{ id: 'auto', name: 'AI 智能选择' }, { id: 'top', name: '顶部工具栏' }, { id: 'bottom', name: '底部工具栏' }, { id: 'floating', name: '悬浮工具栏' }, { id: 'collapsed', name: '折叠菜单' }],
            onChange: function (v) { props.onChange({ teacherControls: Object.assign({}, project.teacherControls, { placement: v }) }) }
          }))) : h('p', { className: 'cas-hint', style: { margin: 0 } }, '开始 / 暂停 / 重置 / 全屏 / 声音等控制按活动类型智能选择，不相关功能不显示。')))
}

// ===== part: 07-design.js =====
// ── Module 04 版式设计（分组折叠＋设计锁定） ────────────────────────────────
function DesignPane(props) {
  var project = props.project
  var P = props.presets
  var d = project.design
  var _open = React.useState({ canvas: true, layout: true, typo: false, color: true, bg: false })
  var openMap = _open[0]; var setOpenMap = _open[1]
  function toggle(key) { return function (v) { setOpenMap(Object.assign({}, openMap, (function () { var o = {}; o[key] = v; return o })())) } }
  function setD(key, value) {
    var design = Object.assign({}, d); design[key] = value
    props.onChange({ design: design })
  }
  function lockRight(group) {
    return h(LockButton, { locked: (d.locks || []).indexOf(group) >= 0 || (d.locks || []).indexOf('all') >= 0, onToggle: function (v) { props.toggleLock(group, v) } })
  }

  var canvas = d.canvas
  var ratio = (P.canvasRatios || []).find(function (r) { return r.id === canvas.aspectRatio })

  return h('div', null,
    h('p', { className: 'cas-hint' }, '所有参数默认允许 AI 自动适配；你明确设置的参数会被保留。点 🔓 可锁定一组设计，锁定后 AI 与参考解析都不会覆盖。'),

    h(Group, { title: '画布设置', open: openMap.canvas, onToggle: toggle('canvas'), right: lockRight('style') },
      h(Field, { label: '画布比例' },
        h(Select, {
          value: canvas.aspectRatio, options: P.canvasRatios,
          onChange: function (v) {
            var found = (P.canvasRatios || []).find(function (r) { return r.id === v })
            setD('canvas', Object.assign({}, canvas, {
              aspectRatio: v,
              width: found && found.w ? found.w : canvas.width,
              height: found && found.h ? found.h : canvas.height
            }))
          }
        })),
      canvas.aspectRatio === 'custom' ? h('div', { className: 'cas-grid2' },
        h(Field, { label: '宽（px）' }, h(Input, { type: 'number', value: canvas.width, onChange: function (v) { setD('canvas', Object.assign({}, canvas, { width: Number(v) || 1920 })) } })),
        h(Field, { label: '高（px）' }, h(Input, { type: 'number', value: canvas.height, onChange: function (v) { setD('canvas', Object.assign({}, canvas, { height: Number(v) || 1080 })) } }))) : null,
      h('p', { className: 'cas-hint' }, '设计基准 ' + canvas.width + '×' + canvas.height + '，仅用于比例与字号计算；作品等比缩放适配任意窗口与全屏。'),
      h(SwitchRow, { label: '窗口变化自适应', checked: canvas.responsive, onChange: function (v) { setD('canvas', Object.assign({}, canvas, { responsive: v })) } }),
      h(Field, { label: '安全边距（px）' }, h(Slider, { value: canvas.safeMargin, min: 0, max: 120, onChange: function (v) { setD('canvas', Object.assign({}, canvas, { safeMargin: v })) }, format: function (v) { return v + 'px' } }))),

    h(Group, { title: '页面布局', open: openMap.layout, onToggle: toggle('layout'), right: lockRight('layout') },
      h(Cards, {
        options: P.layouts, value: d.layout.type,
        onChange: function (v) { setD('layout', Object.assign({}, d.layout, { type: v })) },
        render: function (opt) { return h(LayoutThumb, { id: opt.id }) },
        style: { gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))' }
      }),
      d.layout.type === 'custom' ? h(Field, { label: '自定义布局描述' },
        h(Textarea, { value: d.layout.description, rows: 3, placeholder: '描述区域划分与内容位置…', onChange: function (v) { setD('layout', Object.assign({}, d.layout, { description: v })) } })) : null,
      h('p', { className: 'cas-hint', style: { marginTop: 8, marginBottom: 0 } }, '内容过多时优先分页或分组，不会无限缩小字体。')),

    h(Group, { title: '字体与字号', open: openMap.typo, onToggle: toggle('typo'), right: lockRight('typography') },
      h(Field, { label: '全局字体' }, h(Select, {
        value: d.typography.globalFont, options: P.fontOptions,
        onChange: function (v) { setD('typography', Object.assign({}, d.typography, { globalFont: v })) }
      })),
      d.typography.globalFont === 'custom' ? h(Field, { label: '自定义字体栈', hint: '未安装字体会自动回退；上传字体需确认授权' },
        h(Input, { value: d.typography.customFontStack, placeholder: '"My Font", "Microsoft YaHei", sans-serif', onChange: function (v) { setD('typography', Object.assign({}, d.typography, { customFontStack: v })) } })) : null,
      h(Field, { label: '字号方案' }, h(Tags, {
        options: P.sizePresets, value: [d.typography.sizePreset], multi: false,
        onChange: function (v) { setD('typography', Object.assign({}, d.typography, { sizePreset: v[0] || 'auto' })) }
      })),
      h(Field, { label: '全局字重' }, h(Select, {
        value: d.typography.weight,
        options: [{ id: 'auto', name: 'AI 自动' }, { id: '300', name: '细' }, { id: '400', name: '常规' }, { id: '500', name: '中等' }, { id: '700', name: '粗' }],
        onChange: function (v) { setD('typography', Object.assign({}, d.typography, { weight: v })) }
      })),
      h('div', { className: 'cas-label', style: { margin: '10px 0 6px' } }, '元素级覆盖（继承全局，可单独调整）'),
      Object.keys(P.sizeTable).map(function (key) {
        var row = P.sizeTable[key]
        var el = (d.typography.elements || {})[key] || {}
        function setEl(change) {
          var elements = Object.assign({}, d.typography.elements)
          elements[key] = Object.assign({}, el, change)
          setD('typography', Object.assign({}, d.typography, { elements: elements }))
        }
        return h('div', { className: 'cas-row', key: key, style: { marginBottom: 6, fontSize: 12 } },
          h('span', { style: { flex: '0 0 72px', color: 'var(--cas-text-2)' } }, row.label),
          h('input', {
            className: 'cas-input', type: 'number', style: { width: 76, height: 30, fontSize: 12 },
            value: el.size == null ? '' : el.size, placeholder: String(row[d.typography.sizePreset === 'auto' ? 'standard' : d.typography.sizePreset] || row.standard),
            onChange: function (e) { setEl({ size: e.target.value === '' ? undefined : Number(e.target.value) }) }
          }),
          h('span', { style: { color: 'var(--cas-text-2)' } }, 'px'),
          h('input', {
            className: 'cas-input', style: { flex: 1, height: 30, fontSize: 12 },
            value: el.color || '', placeholder: '颜色（留空继承）',
            onChange: function (e) { setEl({ color: e.target.value || undefined }) }
          }))
      })),

    h(Group, { title: '色彩设计', open: openMap.color, onToggle: toggle('color'), right: lockRight('colors') },
      h(Tags, {
        options: [{ id: 'auto', name: 'AI 智能配色' }, { id: 'palette', name: '预设色板' }, { id: 'custom', name: '自定义颜色' }, { id: 'reference', name: '参考提取' }],
        value: [d.colors.mode], multi: false, tint: 'ai',
        onChange: function (v) { setD('colors', Object.assign({}, d.colors, { mode: v[0] || 'auto' })) }
      }),
      d.colors.mode === 'palette' ? h('div', { className: 'cas-cards', style: { marginTop: 10, gridTemplateColumns: 'repeat(auto-fill,minmax(92px,1fr))' } },
        (P.palettes || []).map(function (p) {
          return h('button', {
            key: p.id, type: 'button', className: 'cas-palette', 'data-on': d.colors.paletteId === p.id ? '1' : '0',
            onClick: function () { setD('colors', Object.assign({}, d.colors, { paletteId: p.id, palette: { primary: p.primary, secondary: p.secondary, background: p.background } })) }
          },
            h('span', { className: 'cas-swatches' },
              h('i', { className: 'cas-swatch', style: { background: p.primary } }),
              h('i', { className: 'cas-swatch', style: { background: p.secondary } }),
              h('i', { className: 'cas-swatch', style: { background: p.background } })),
            h('span', { style: { fontSize: 11 } }, p.name))
        })) : null,
      d.colors.mode === 'custom' || d.colors.mode === 'reference' ? h('div', { style: { marginTop: 10 } },
        [['primary', '主色'], ['secondary', '辅助色'], ['accent', '强调色'], ['background', '页面背景'], ['surface', '卡片背景'], ['text', '正文颜色'], ['title', '标题颜色'], ['border', '边框颜色'], ['correct', '正确反馈'], ['incorrect', '错误反馈']].map(function (pair) {
          return h(Field, { key: pair[0], label: pair[1] },
            h(ColorField, {
              label: pair[1],
              value: (d.colors.customColors || {})[pair[0]] || '',
              onChange: function (v) {
                var customColors = Object.assign({}, d.colors.customColors)
                if (v) customColors[pair[0]] = v; else delete customColors[pair[0]]
                setD('colors', Object.assign({}, d.colors, { customColors: customColors }))
              }
            }))
        }),
        h('p', { className: 'cas-hint' }, '队伍专属颜色由 AI 按主色派生，保证双方对比清晰。')) : null,
      d.colors.mode === 'reference' ? h('p', { className: 'cas-hint', style: { color: 'var(--cas-ai)' } }, '到「风格与参考」模块上传参考图并解析，取色结果会回填到这里。') : null),

    h(Group, { title: '背景设计', open: openMap.bg, onToggle: toggle('bg'), right: lockRight('background') },
      h(Field, { label: '背景类型' }, h(Select, {
        value: d.background.type,
        options: [
          { id: 'auto', name: 'AI 智能设计' }, { id: 'solid', name: '纯色' }, { id: 'gradient', name: '渐变' },
          { id: 'image', name: '图片' }, { id: 'pattern', name: '图案' }, { id: 'texture', name: '纹理' },
          { id: 'scene', name: '场景' }, { id: 'dynamic', name: '动态' }
        ],
        onChange: function (v) { setD('background', Object.assign({}, d.background, { type: v })) }
      })),
      d.background.type === 'solid' ? h(Field, { label: '背景颜色' },
        h(ColorField, {
          value: (d.background.settings || {}).color || '',
          onChange: function (v) { setD('background', Object.assign({}, d.background, { settings: Object.assign({}, d.background.settings, { color: v }) })) }
        })) : null,
      d.background.type === 'image' ? h('div', null,
        h(AssetPicker, {
          project: project, kind: 'image', value: d.background.assetId,
          onPick: function (id) { setD('background', Object.assign({}, d.background, { assetId: id })) },
          upload: props.uploadAsset
        }),
        h(Field, { label: '填充方式' }, h(Select, {
          value: (d.background.settings || {}).fit || 'cover',
          options: [{ id: 'cover', name: '填充裁切' }, { id: 'contain', name: '完整包含' }, { id: 'tile', name: '平铺' }],
          onChange: function (v) { setD('background', Object.assign({}, d.background, { settings: Object.assign({}, d.background.settings, { fit: v }) })) }
        })),
        h(Field, { label: '遮罩透明度（保证文字可读）' }, h(Slider, {
          value: Math.round(((d.background.settings || {}).overlay == null ? 0.3 : d.background.settings.overlay) * 100),
          onChange: function (v) { setD('background', Object.assign({}, d.background, { settings: Object.assign({}, d.background.settings, { overlay: v / 100 }) })) },
          format: function (v) { return v + '%' }
        }))) : null,
      h(Field, { label: '背景补充描述' }, h(Textarea, { value: d.background.description, rows: 2, placeholder: '如：淡蓝色渐变，底部有低矮的山丘剪影…', onChange: function (v) { setD('background', Object.assign({}, d.background, { description: v })) } })),
      h('p', { className: 'cas-hint', style: { margin: 0 } }, '背景不得降低文字可读性；动态背景低频、可关闭。')))
}

// 素材选择器（背景/音频共用）
function AssetPicker(props) {
  var assets = (props.project.assets || []).filter(function (a) { return !props.kind || a.kind === props.kind || (props.kind === 'image' && a.kind === 'svg') })
  var fileRef = React.useRef(null)
  return h('div', null,
    h('div', { className: 'cas-row', style: { marginBottom: 8 } },
      h('select', {
        className: 'cas-select', style: { flex: 1 },
        value: props.value || '',
        onChange: function (e) { props.onPick(e.target.value || null) }
      },
        h('option', { value: '' }, '（不使用素材）'),
        assets.map(function (a) { return h('option', { key: a.id, value: a.id }, a.name) })),
      h('button', { className: 'cas-btn sm', onClick: function () { fileRef.current && fileRef.current.click() } }, '上传'),
      h('input', {
        ref: fileRef, type: 'file', style: { display: 'none' },
        accept: props.kind === 'audio' ? 'audio/*' : 'image/*',
        onChange: function (e) {
          var f = e.target.files && e.target.files[0]
          e.target.value = ''
          if (f) props.upload(f, props.kind || 'image').then(function (meta) { if (meta) props.onPick(meta.id) })
        }
      })),
    props.value ? h('p', { className: 'cas-hint', style: { margin: 0 } }, '已选素材将在导出时内嵌或打包。') : null)
}
// ===== part: 08-animaudio.js =====
// ── 动效设计（含独立预览画布） ──────────────────────────────────────────────
function AnimationPane(props) {
  var project = props.project
  var P = props.presets
  var a = project.design.animation
  var _play = React.useState(0); var playKey = _play[0]; var setPlayKey = _play[1]
  var _paused = React.useState(false); var paused = _paused[0]; var setPaused = _paused[1]
  var _speed = React.useState(1); var speed = _speed[0]; var setSpeed = _speed[1]
  var _open = React.useState(false); var advOpen = _open[0]; var setAdvOpen = _open[1]

  function setA(change) {
    var design = Object.assign({}, project.design)
    design.animation = Object.assign({}, a, change)
    props.onChange({ design: design })
  }
  var previewPreset = a.preset === 'auto' ? 'soft' : a.preset === 'none' ? '' : a.preset
  var intensityScale = a.intensity === 'low' ? 0.6 : a.intensity === 'high' ? 1.3 : 1

  return h('div', null,
    h('p', { className: 'cas-hint' }, '动效服务于教学反馈：不阻塞操作、可关闭、尊重系统「减少动态效果」。关闭动效后活动规则与判定照常运行。'),
    h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 12 } },
      h('span', { className: 'cas-label' }, '动效总开关'),
      h('div', { className: 'cas-row' },
        h(LockButton, { locked: (project.design.locks || []).indexOf('animation') >= 0, onToggle: function (v) { props.toggleLock('animation', v) } }),
        h(Switch, { checked: a.enabled, label: '动效总开关', onChange: function (v) { setA({ enabled: v }) } }))),
    h(Field, { label: '动效方案' }, h(Cards, {
      options: P.animationPresets, value: a.preset,
      onChange: function (v) { setA({ preset: v }); setPlayKey(function (k) { return k + 1 }) }
    })),
    a.enabled ? h('div', null,
      h('div', { className: 'cas-label', style: { margin: '12px 0 6px' } }, '动效预览（无需生成完整作品）'),
      h('div', { className: 'cas-anim-stage' },
        previewPreset ? h('div', {
          key: playKey,
          className: 'cas-anim-box',
          'data-anim': paused ? '' : previewPreset,
          style: { animationDuration: (1 / speed) + 's', transform: 'scale(' + intensityScale + ')', animationPlayState: paused ? 'paused' : 'running' }
        }, '知识卡片') : h('span', { className: 'cas-hint', style: { margin: 0 } }, '无动效：状态即时切换')),
      h('div', { className: 'cas-row', style: { marginBottom: 12 } },
        h('button', { className: 'cas-btn sm', onClick: function () { setPaused(false); setPlayKey(function (k) { return k + 1 }) } }, '▶ 播放 / 重播'),
        h('button', { className: 'cas-btn sm', onClick: function () { setPaused(!paused) } }, paused ? '继续' : '暂停'),
        h('span', { style: { fontSize: 12, color: 'var(--cas-text-2)' } }, '速度'),
        h('input', { type: 'range', className: 'cas-slider', min: 0.5, max: 2, step: 0.25, value: speed, style: { width: 90 }, onChange: function (e) { setSpeed(Number(e.target.value)) } }),
        h('span', { style: { fontSize: 12 } }, speed + '×')),
      h('div', { className: 'cas-grid2' },
        h(Field, { label: '动效强度' }, h(Select, { value: a.intensity, options: [{ id: 'low', name: '轻' }, { id: 'medium', name: '中' }, { id: 'high', name: '强' }], onChange: function (v) { setA({ intensity: v }) } })),
        h(Field, { label: '动效速度' }, h(Select, { value: a.speed, options: [{ id: 'slow', name: '慢' }, { id: 'normal', name: '正常' }, { id: 'fast', name: '快' }], onChange: function (v) { setA({ speed: v }) } }))),
      h(Group, { title: '高级动效参数', open: advOpen, onToggle: setAdvOpen },
        h(Field, { label: '动效类型（按需多选）' }, h(Tags, { options: P.animationTypes, value: a.effects, multi: true, onChange: function (v) { setA({ effects: v }) } })),
        h(Field, { label: '减少动态效果' }, h(Select, { value: a.reducedMotion, options: [{ id: 'system', name: '跟随系统' }, { id: 'on', name: '始终减少' }, { id: 'off', name: '不减少' }], onChange: function (v) { setA({ reducedMotion: v }) } })),
        h(Field, { label: '自定义动效描述' }, h(Textarea, { value: a.description, rows: 3, placeholder: '如：答对时卡片弹跳并飘出 +10 分；连击时屏幕边缘闪光…', onChange: function (v) { setA({ description: v }) } })))) : null)
}

// ── 声音设计（五个独立子模块） ──────────────────────────────────────────────
function AudioPane(props) {
  var project = props.project
  var P = props.presets
  var audio = project.design.audio
  var _open = React.useState({ bgm: false, ui: true, fb: true, speech: false, custom: false })
  var openMap = _open[0]; var setOpenMap = _open[1]
  function toggle(key) { return function (v) { setOpenMap(Object.assign({}, openMap, (function () { var o = {}; o[key] = v; return o })())) } }
  function setAudio(change) {
    var design = Object.assign({}, project.design)
    design.audio = Object.assign({}, audio, change)
    props.onChange({ design: design })
  }
  function setSub(key, change) {
    var next = Object.assign({}, audio)
    next[key] = Object.assign({}, audio[key], change)
    setAudio(next)
  }
  function testSound(kind, volume) {
    var ok = playTone(kind, volume)
    props.notify(ok ? '已试听「' + kind + '」音效（程序化合成，无需外部文件）。' : '当前浏览器不支持 WebAudio。')
  }
  var audioAssets = (project.assets || []).filter(function (a) { return a.kind === 'audio' })

  return h('div', null,
    h('p', { className: 'cas-hint' }, '声音默认克制：背景音乐关闭、语音播报关闭。所有声音在首次交互后启动，可一键静音；暂停活动时声音同步暂停。'),
    h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 10 } },
      h('span', { className: 'cas-label' }, '声音总开关'),
      h('div', { className: 'cas-row' },
        h(LockButton, { locked: (project.design.locks || []).indexOf('audio') >= 0, onToggle: function (v) { props.toggleLock('audio', v) } }),
        h(Switch, { checked: audio.enabled, label: '声音总开关', onChange: function (v) { setAudio({ enabled: v }) } }))),
    h(Field, { label: '主音量' }, h(Slider, { value: Math.round(audio.masterVolume * 100), onChange: function (v) { setAudio({ masterVolume: v / 100 }) }, format: function (v) { return v + '%' } })),
    h('div', { style: { marginBottom: 12 } },
      h('button', { className: 'cas-btn sm', onClick: function () { setAudio({ enabled: false }); props.notify('已一键静音。') } }, h(Icon, { name: 'mute', size: 13 }), ' 一键静音'),
      h('button', { className: 'cas-btn sm', style: { marginLeft: 6 }, onClick: function () { setAudio({ enabled: true }) } }, '恢复声音')),

    h(Group, { title: '① 背景音乐', open: openMap.bgm, onToggle: toggle('bgm'), right: h('span', { className: 'cas-badge' }, audio.bgm.enabled ? '开' : '默认关闭') },
      h(SwitchRow, { label: '启用背景音乐', checked: audio.bgm.enabled, onChange: function (v) { setSub('bgm', { enabled: v }) } }),
      h(Field, { label: '音乐风格', hint: '仅使用原创、授权或你上传的音乐；未上传素材时该风格仅作生成参考，不会虚构音频' },
        h(Select, { value: audio.bgm.style || 'none', options: P.bgmStyles, onChange: function (v) { setSub('bgm', { style: v }) } })),
      h(Field, { label: '音乐素材' }, h(AssetPicker, { project: project, kind: 'audio', value: audio.bgm.assetId, onPick: function (id) { setSub('bgm', { assetId: id }) }, upload: props.uploadAsset })),
      h(Field, { label: '背景音乐音量' }, h(Slider, { value: Math.round((audio.bgm.volume == null ? 0.2 : audio.bgm.volume) * 100), onChange: function (v) { setSub('bgm', { volume: v / 100 }) }, format: function (v) { return v + '%' } })),
      h(SwitchRow, { label: '循环播放', checked: audio.bgm.loop !== false, onChange: function (v) { setSub('bgm', { loop: v }) } }),
      h(SwitchRow, { label: '淡入淡出 / 语音时自动压低', checked: audio.bgm.fadeIn !== false, onChange: function (v) { setSub('bgm', { fadeIn: v }) } })),

    h(Group, { title: '② 操作音效', open: openMap.ui, onToggle: toggle('ui'), right: h('span', { className: 'cas-badge' }, audio.uiSound.enabled ? '开' : '关') },
      h(SwitchRow, { label: '启用操作音效', checked: audio.uiSound.enabled, onChange: function (v) { setSub('uiSound', { enabled: v }) } }),
      h(Field, { label: '音量' }, h(Slider, { value: Math.round(audio.uiSound.volume * 100), onChange: function (v) { setSub('uiSound', { volume: v / 100 }) }, format: function (v) { return v + '%' } })),
      h('div', { className: 'cas-tags' }, ['click', 'select', 'flip', 'start', 'end'].map(function (kind) {
        var labels = { click: '点击', select: '选择', flip: '翻牌', start: '活动开始', end: '活动结束' }
        return h('button', { key: kind, className: 'cas-tag', onClick: function () { testSound(kind, audio.uiSound.volume) } }, '♪ ' + labels[kind])
      })),
      h('p', { className: 'cas-hint', style: { marginTop: 8, marginBottom: 0 } }, '拖拽 / 释放 / 吸附 / 连线 / 页面切换音效由作品按事件自动绑定。')),

    h(Group, { title: '③ 反馈音效', open: openMap.fb, onToggle: toggle('fb'), right: h('span', { className: 'cas-badge' }, audio.feedbackSound.enabled ? '开' : '关') },
      h(SwitchRow, { label: '启用反馈音效', checked: audio.feedbackSound.enabled, onChange: function (v) { setSub('feedbackSound', { enabled: v }) } }),
      h(Field, { label: '音量' }, h(Slider, { value: Math.round(audio.feedbackSound.volume * 100), onChange: function (v) { setSub('feedbackSound', { volume: v / 100 }) }, format: function (v) { return v + '%' } })),
      h('div', { className: 'cas-tags' }, ['correct', 'wrong', 'score', 'combo', 'countdown', 'timeup', 'victory'].map(function (kind) {
        var labels = { correct: '答对', wrong: '答错', score: '加分', combo: '连击', countdown: '倒计时', timeup: '时间结束', victory: '获胜' }
        return h('button', { key: kind, className: 'cas-tag', onClick: function () { testSound(kind, audio.feedbackSound.volume) } }, '♪ ' + labels[kind])
      }))),

    h(Group, { title: '④ 语音播报', open: openMap.speech, onToggle: toggle('speech'), right: h('span', { className: 'cas-badge' }, audio.speech.enabled ? '开' : '默认关闭') },
      h(SwitchRow, { label: '启用语音播报', checked: audio.speech.enabled, onChange: function (v) { setSub('speech', { enabled: v }) } }),
      h('p', { className: 'cas-hint' }, '使用浏览器 SpeechSynthesis；不可用的音色不会伪装可用，缺失时静默降级。'),
      h(Field, { label: '播报内容（多选）' }, h(Tags, { options: P.speechItems, value: audio.speech.items || [], multi: true, onChange: function (v) { setSub('speech', { items: v }) } })),
      h('div', { className: 'cas-grid2' },
        h(Field, { label: '语言' }, h(Select, { value: audio.speech.language || 'auto', options: [{ id: 'auto', name: '自动' }, { id: 'zh-CN', name: '中文' }, { id: 'en-US', name: '英文' }], onChange: function (v) { setSub('speech', { language: v }) } })),
        h(Field, { label: '语速' }, h(Slider, { value: audio.speech.rate || 1, min: 0.5, max: 2, step: 0.1, onChange: function (v) { setSub('speech', { rate: v }) }, format: function (v) { return v + '×' } }))),
      h('button', {
        className: 'cas-btn sm',
        onClick: function () {
          var ok = speak('同学们好，欢迎来到课堂活动！', audio.speech.rate || 1)
          props.notify(ok ? '已试听语音播报。' : '当前浏览器不支持语音合成。')
        }
      }, '♪ 试听播报')),

    h(Group, { title: '⑤ 自定义音频', open: openMap.custom, onToggle: toggle('custom'), right: h('span', { className: 'cas-badge' }, audioAssets.length + ' 个') },
      h('p', { className: 'cas-hint' }, '支持 MP3 / WAV / OGG 等浏览器实际支持的格式。上传后可绑定知识点、交互元素或课堂事件。'),
      h(AssetPicker, { project: project, kind: 'audio', value: null, onPick: function () { }, upload: props.uploadAsset }),
      audioAssets.map(function (asset) {
        return h('div', { className: 'cas-version-item', key: asset.id },
          h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' } }, asset.name),
          h('button', {
            className: 'cas-btn sm',
            onClick: function () {
              var el = new Audio(API + '/asset?id=' + encodeURIComponent(asset.id))
              el.volume = clamp(audio.masterVolume, 0, 1)
              el.play().catch(function () { props.notify('播放失败：浏览器阻止了自动播放，请先点击页面。') })
            }
          }, '试听'),
          h('button', {
            className: 'cas-btn sm danger',
            onClick: function () { props.deleteAsset(asset.id) }
          }, '删除'))
      }),
      h(Field, { label: '声音补充描述' }, h(Textarea, { value: audio.description, rows: 2, placeholder: '如：答对播放掌声；倒计时最后 5 秒滴答声…', onChange: function (v) { setAudio({ description: v }) } }))))
}

// ===== part: 09-styleref.js =====
// ── 版面风格（50 风格库＋融合＋自然语言＋负向约束） ─────────────────────────
function StylePane(props) {
  var project = props.project
  var P = props.presets
  var style = project.design.style
  var _cat = React.useState('全部'); var cat = _cat[0]; var setCat = _cat[1]
  var _query = React.useState(''); var query = _query[0]; var setQuery = _query[1]
  var _busy = React.useState(''); var busy = _busy[0]; var setBusy = _busy[1]
  var _err = React.useState(''); var err = _err[0]; var setErr = _err[1]
  var _kwInput = React.useState(''); var kwInput = _kwInput[0]; var setKwInput = _kwInput[1]
  var _negInput = React.useState(''); var negInput = _negInput[0]; var setNegInput = _negInput[1]
  var _showLib = React.useState(true); var showLib = _showLib[0]; var setShowLib = _showLib[1]

  function setStyle(change) {
    var design = Object.assign({}, project.design)
    design.style = Object.assign({}, style, change)
    props.onChange({ design: design })
  }

  var styles = P.styles || []
  var filtered = styles.filter(function (s) {
    if (cat !== '全部' && s.category !== cat) return false
    if (query && (s.name + s.description + s.category + s.id).toLowerCase().indexOf(query.toLowerCase()) < 0) return false
    return true
  })
  var favorites = style.favoriteStyles || []

  function assist(action) {
    setErr(''); setBusy(action)
    postJSON(API + '/assist', { projectId: project.project.id, action: action, text: style.description })
      .then(function (data) {
        setBusy('')
        if (action === 'keywords') {
          var words = String(data.text || '').split(/[、,，]/).map(function (w) { return w.trim() }).filter(Boolean)
          setStyle({ keywords: Array.from(new Set((style.keywords || []).concat(words))).slice(0, 40) })
          props.notify('已提取 ' + words.length + ' 个关键词。')
        } else if (action === 'recommend') {
          var list = []
          try { list = JSON.parse(String(data.text).slice(String(data.text).indexOf('['), String(data.text).lastIndexOf(']') + 1)) } catch (_) { }
          if (list.length) {
            var first = list[0]
            setStyle({ primaryStyle: first.id })
            props.notify('AI 推荐：' + list.map(function (r) { return r.id + ' ' + r.reason }).join('；') + '（已应用第一个）')
          } else { props.notify(data.text || '没有收到推荐。') }
        } else {
          setStyle({ description: data.text || '' })
          props.notify('风格描述已更新（' + action + '）。')
        }
      })
      .catch(function (e) { setBusy(''); setErr(String(e.message || e)) })
  }

  var primary = styles.find(function (s) { return s.id === style.primaryStyle })

  return h('div', null,
    h('p', { className: 'cas-hint' }, '选择主风格，可叠加辅助风格与关键词；也可以直接用自然语言描述。风格配置真实可区分，不是只有名字不同。'),
    h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 10 } },
      h('span', { className: 'cas-label' }, '主风格：' + (primary ? primary.id + ' ' + primary.name : 'AI 智能决定')),
      h('div', { className: 'cas-row' },
        h(LockButton, { locked: (project.design.locks || []).indexOf('style') >= 0, onToggle: function (v) { props.toggleLock('style', v) } }),
        h('button', { className: 'cas-btn sm', onClick: function () { props.saveTemplate('style') } }, '存为风格模板'))),
    h('div', { className: 'cas-row', style: { marginBottom: 8 } },
      h('input', { className: 'cas-input', style: { flex: 1, height: 32, fontSize: 12 }, placeholder: '搜索风格…', value: query, onChange: function (e) { setQuery(e.target.value) } }),
      h('button', { className: 'cas-btn sm', onClick: function () { setShowLib(!showLib) } }, showLib ? '收起风格库' : '展开风格库')),
    h('div', { className: 'cas-tags', style: { marginBottom: 10 } },
      ['全部'].concat(P.styleCategories || []).map(function (c) {
        return h('button', { key: c, className: 'cas-tag', 'data-on': cat === c ? '1' : '0', onClick: function () { setCat(c) } }, c)
      })),
    showLib ? h('div', { className: 'cas-style-grid' }, filtered.map(function (s) {
      var isPrimary = style.primaryStyle === s.id
      var isSecondary = (style.secondaryStyles || []).indexOf(s.id) >= 0
      var isFav = favorites.indexOf(s.id) >= 0
      return h('div', {
        key: s.id, className: 'cas-style-card', 'data-on': isPrimary ? '1' : '0',
        role: 'button', tabIndex: 0,
        onClick: function () { setStyle({ primaryStyle: s.id }) },
        onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStyle({ primaryStyle: s.id }) } },
        title: s.description + '（点击设为主风格；点 ☆ 收藏；点 ＋ 加为辅助风格）'
      },
        h(StyleThumb, { style: s }),
        h('div', { className: 'cas-style-meta' },
          h('div', { className: 'cas-style-name' },
            h('span', null, s.id + ' ' + s.name),
            h('button', {
              className: 'cas-fav', 'data-on': isFav ? '1' : '0',
              onClick: function (e) {
                e.stopPropagation()
                setStyle({ favoriteStyles: isFav ? favorites.filter(function (f) { return f !== s.id }) : favorites.concat([s.id]) })
              }
            }, isFav ? '★' : '☆')),
          h('div', { className: 'cas-style-cat' },
            s.category,
            h('button', {
              className: 'cas-fav', 'data-on': isSecondary ? '1' : '0', style: { color: isSecondary ? 'var(--cas-ai)' : undefined },
              onClick: function (e) {
                e.stopPropagation()
                var next = isSecondary ? (style.secondaryStyles || []).filter(function (x) { return x !== s.id }) : (style.secondaryStyles || []).concat([s.id]).slice(0, 5)
                setStyle({ secondaryStyles: next })
              }
            }, isSecondary ? '✓辅' : '＋辅'))))
    })) : null,

    (style.secondaryStyles || []).length ? h('div', { style: { marginTop: 12 } },
      h('div', { className: 'cas-label', style: { marginBottom: 6 } }, '多风格融合（权重=设计倾向，非像素复制）'),
      style.secondaryStyles.map(function (sid) {
        var s = styles.find(function (x) { return x.id === sid })
        if (!s) return null
        var weight = (style.styleWeights || {})[sid] == null ? 30 : style.styleWeights[sid]
        return h('div', { className: 'cas-row', key: sid, style: { marginBottom: 6, fontSize: 12 } },
          h('span', { style: { flex: '0 0 110px' } }, s.id + ' ' + s.name),
          h('input', {
            type: 'range', className: 'cas-slider', min: 5, max: 80, value: weight, style: { flex: 1 },
            onChange: function (e) {
              var weights = Object.assign({}, style.styleWeights)
              weights[sid] = Number(e.target.value)
              setStyle({ styleWeights: weights })
            }
          }),
          h('span', { style: { width: 36, textAlign: 'right' } }, weight + '%'))
      })) : null,

    h(Field, { label: '风格关键词', hint: '维度：' + (P.styleKeywordDimensions || []).join(' / ') },
      h('div', null,
        h(Tags, {
          options: style.keywords || [], value: style.keywords || [], multi: true,
          onChange: function (v) { setStyle({ keywords: v }) }
        }),
        h('div', { className: 'cas-row', style: { marginTop: 6 } },
          h('input', {
            className: 'cas-input', style: { flex: 1, height: 32, fontSize: 12 }, placeholder: '添加自定义关键词，回车确认',
            value: kwInput,
            onChange: function (e) { setKwInput(e.target.value) },
            onKeyDown: function (e) {
              if (e.key === 'Enter' && kwInput.trim()) {
                setStyle({ keywords: Array.from(new Set((style.keywords || []).concat([kwInput.trim()]))) })
                setKwInput('')
              }
            }
          })))),

    h(Field, { label: '版面风格描述（自然语言）' },
      h(Textarea, { value: style.description, rows: 4, placeholder: '如：清爽的海洋风格，浅蓝渐变背景，圆润卡片，标题像波浪一样起伏…', onChange: function (v) { setStyle({ description: v }) } })),
    h('div', { className: 'cas-tags', style: { marginBottom: 12 } },
      [['generate', 'AI 生成'], ['optimize', 'AI 优化'], ['expand', 'AI 扩写'], ['condense', 'AI 精简'], ['keywords', '提取关键词'], ['recommend', '推荐风格'], ['random', '随机灵感']].map(function (pair) {
        return h('button', { key: pair[0], className: 'cas-tag', 'data-tint': 'ai', 'data-on': busy === pair[0] ? '1' : '0', disabled: !!busy, onClick: function () { assist(pair[0]) } }, busy === pair[0] ? '…' : pair[1])
      })),
    err ? h('p', { className: 'cas-err' }, err) : null,

    h(Field, { label: '负向视觉约束（不希望出现的设计）' },
      h('div', null,
        h(Tags, {
          options: P.negativeTags, value: style.negativeConstraints, multi: true,
          onChange: function (v) { setStyle({ negativeConstraints: v }) }
        }),
        h('div', { className: 'cas-row', style: { marginTop: 6 } },
          h('input', {
            className: 'cas-input', style: { flex: 1, height: 32, fontSize: 12 }, placeholder: '自定义约束，回车添加',
            value: negInput,
            onChange: function (e) { setNegInput(e.target.value) },
            onKeyDown: function (e) {
              if (e.key === 'Enter' && negInput.trim()) {
                setStyle({ negativeConstraints: (style.negativeConstraints || []).concat([negInput.trim()]) })
                setNegInput('')
              }
            }
          })))),
    h('button', { className: 'cas-btn block', onClick: function () { props.gotoModule('reference') } }, '上传参考版式 →'))
}

// ── 参考版式 ────────────────────────────────────────────────────────────────
function ReferencePane(props) {
  var project = props.project
  var P = props.presets
  var refs = project.design.references || []
  var _err = React.useState(''); var err = _err[0]; var setErr = _err[1]
  var _busy = React.useState(''); var busy = _busy[0]; var setBusy = _busy[1]
  var _draft = React.useState(null); var draft = _draft[0]; var setDraft = _draft[1]
  var fileRef = React.useRef(null)

  function setRefs(next) {
    var design = Object.assign({}, project.design)
    design.references = next
    props.onChange({ design: design })
  }
  function patchRef(id, change) {
    setRefs(refs.map(function (r) { return r.id === id ? Object.assign({}, r, change) : r }))
  }

  function addImage(file) {
    if (!file) return
    setErr('')
    if (!/^image\//.test(file.type)) { setErr('参考版式支持 PNG / JPG / WebP 等图片；PPT/PDF 请先导出页面图片。'); return }
    setBusy('正在上传参考图…')
    props.uploadAsset(file, 'reference').then(function (meta) {
      if (!meta) { setBusy(''); return }
      var ref = {
        id: uid('ref'), name: file.name, assetId: meta.id, kind: 'image',
        scopes: ['整体视觉风格', '色彩搭配'], strength: 50, priority: refs.length + 1,
        regions: [], mode: 'auto', note: '', analysis: {}
      }
      // 本地取色：不依赖模型
      var img = new Image()
      img.onload = function () {
        var palette = extractPalette(img, 6)
        ref.analysis = { localPalette: palette, observedOrInferred: 'observed', method: 'local-canvas' }
        setRefs(refs.concat([ref]))
        setBusy('')
        props.notify('参考图已上传，本地取色完成。可框选局部区域或让 AI 深度解析。')
      }
      img.onerror = function () { setRefs(refs.concat([ref])); setBusy('') }
      img.src = API + '/asset?id=' + encodeURIComponent(meta.id)
    }).catch(function (e) { setBusy(''); setErr(String(e.message || e)) })
  }

  function analyze(ref) {
    setErr(''); setBusy(ref.id)
    postJSON(API + '/analyze-reference', { projectId: project.project.id, referenceId: ref.id })
      .then(function (data) {
        setBusy('')
        if (data.degraded) { props.notify(data.reason || 'AI 视觉解析不可用，本地取色结果仍可用。'); return }
        patchRef(ref.id, { analysis: Object.assign({}, ref.analysis, { ai: data.analysis, model: data.model }) })
        props.notify('AI 视觉解析完成，可在下方应用解析结果。')
      })
      .catch(function (e) { setBusy(''); setErr(String(e.message || e)) })
  }

  function applyAnalysis(ref, mode) {
    var analysis = (ref.analysis && ref.analysis.ai) || {}
    var design = deepClone(project.design)
    var applied = []
    function val(key) {
      var entry = analysis[key]
      if (entry == null) return null
      return typeof entry === 'object' && 'value' in entry ? entry.value : entry
    }
    var colorMap = { primaryColor: 'primary', 主色调: 'primary', secondaryColor: 'secondary', 辅助色调: 'secondary', accentColor: 'accent', 强调色: 'accent', backgroundColor: 'background', 背景色: 'background' }
    Object.keys(colorMap).forEach(function (key) {
      var value = val(key)
      if (typeof value === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(value)) {
        var target = colorMap[key]
        if (mode === 'fill' && design.colors.customColors[target]) return
        design.colors.customColors[target] = value.toUpperCase()
        design.colors.mode = 'custom'
        applied.push(target + ' ' + value)
      }
    })
    var localPalette = ref.analysis && ref.analysis.localPalette
    if (!applied.length && localPalette && localPalette.length) {
      if (!(mode === 'fill' && design.colors.customColors.primary)) {
        design.colors.customColors.primary = localPalette[0]
        design.colors.mode = 'custom'
        applied.push('primary ' + localPalette[0] + '（本地取色）')
      }
      if (localPalette[1] && !(mode === 'fill' && design.colors.customColors.secondary)) {
        design.colors.customColors.secondary = localPalette[1]
        applied.push('secondary ' + localPalette[1])
      }
    }
    if (!applied.length) { props.notify('没有可应用的解析结果。先解析，或检查参考范围。'); return }
    props.onChange({ design: design })
    props.notify('已应用 ' + applied.length + ' 项：' + applied.join('、') + '（教师已有配置优先）')
  }

  // 局部框选
  function regionPointerDown(ref, e) {
    if (e.button !== 0) return
    var rect = e.currentTarget.getBoundingClientRect()
    var x = (e.clientX - rect.left) / rect.width
    var y = (e.clientY - rect.top) / rect.height
    setDraft({ refId: ref.id, x0: x, y0: y, x1: x, y1: y })
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId)
  }
  function regionPointerMove(e) {
    if (!draft) return
    var rect = e.currentTarget.getBoundingClientRect()
    setDraft(Object.assign({}, draft, {
      x1: clamp((e.clientX - rect.left) / rect.width, 0, 1),
      y1: clamp((e.clientY - rect.top) / rect.height, 0, 1)
    }))
  }
  function regionPointerUp(ref) {
    if (!draft || draft.refId !== ref.id) { setDraft(null); return }
    var x = Math.min(draft.x0, draft.x1), y = Math.min(draft.y0, draft.y1)
    var w = Math.abs(draft.x1 - draft.x0), hh = Math.abs(draft.y1 - draft.y0)
    setDraft(null)
    if (w < 0.03 || hh < 0.03) return
    patchRef(ref.id, { regions: (ref.regions || []).concat([{ id: uid('rg'), x: x, y: y, w: w, h: hh, purpose: '整体视觉风格' }]) })
  }

  return h('div', null,
    h('p', { className: 'cas-hint' }, '上传参考版式（图片），勾选参考范围与强度。默认只参考视觉设计，不覆盖你的教学内容；教师配置优先、仅填充空缺。'),
    h('div', {
      className: 'cas-group', 'data-open': '1',
      onDragOver: function (e) { e.preventDefault() },
      onDrop: function (e) {
        e.preventDefault()
        var f = e.dataTransfer.files && e.dataTransfer.files[0]
        addImage(f)
      },
      onPaste: function (e) {
        var items = e.clipboardData && e.clipboardData.items
        if (!items) return
        for (var i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image/') === 0) { addImage(items[i].getAsFile()); break }
        }
      }
    },
      h('div', { className: 'cas-group-body', style: { textAlign: 'center' } },
        h('p', { className: 'cas-hint' }, '拖拽图片到这里，或粘贴截图，或'),
        h('button', { className: 'cas-btn', onClick: function () { fileRef.current && fileRef.current.click() } }, '选择图片上传'),
        h('input', { ref: fileRef, type: 'file', accept: 'image/*', style: { display: 'none' }, onChange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; addImage(f) } }),
        busy && !refs.some(function (r) { return r.id === busy }) ? h('p', { className: 'cas-hint' }, busy) : null,
        err ? h('p', { className: 'cas-err' }, err) : null)),

    refs.map(function (ref) {
      var regions = ref.regions || []
      return h('div', { className: 'cas-ref-item', key: ref.id },
        h('div', { className: 'cas-row' },
          h('input', { className: 'cas-input', style: { flex: 1, height: 32, fontSize: 13 }, value: ref.name, onChange: function (e) { patchRef(ref.id, { name: e.target.value }) } }),
          h('button', { className: 'cas-btn sm danger', onClick: function () { setRefs(refs.filter(function (r) { return r.id !== ref.id })) } }, '移除')),
        h('div', {
          className: 'cas-ref-img-wrap',
          onPointerDown: function (e) { regionPointerDown(ref, e) },
          onPointerMove: regionPointerMove,
          onPointerUp: function () { regionPointerUp(ref) }
        },
          h('img', { src: API + '/asset?id=' + encodeURIComponent(ref.assetId), alt: ref.name, draggable: false }),
          regions.map(function (g, i) {
            return h('div', {
              key: g.id, className: 'cas-ref-region',
              style: { left: g.x * 100 + '%', top: g.y * 100 + '%', width: g.w * 100 + '%', height: g.h * 100 + '%' }
            }, h('b', null, (i + 1) + ' ' + g.purpose))
          }),
          draft && draft.refId === ref.id ? h('div', {
            className: 'cas-ref-region',
            style: {
              left: Math.min(draft.x0, draft.x1) * 100 + '%', top: Math.min(draft.y0, draft.y1) * 100 + '%',
              width: Math.abs(draft.x1 - draft.x0) * 100 + '%', height: Math.abs(draft.y1 - draft.y0) * 100 + '%'
            }
          }) : null),
        h('p', { className: 'cas-hint' }, '在图片上按住拖动可框选局部参考区域。'),
        regions.length ? h('div', { style: { marginBottom: 8 } }, regions.map(function (g, i) {
          return h('div', { className: 'cas-row', key: g.id, style: { marginBottom: 4, fontSize: 12 } },
            h('span', null, '区域 ' + (i + 1)),
            h('select', {
              className: 'cas-select', style: { flex: 1, height: 28, fontSize: 12 }, value: g.purpose,
              onChange: function (e) { patchRef(ref.id, { regions: regions.map(function (x) { return x.id === g.id ? Object.assign({}, x, { purpose: e.target.value }) : x }) }) }
            }, (P.referenceScopes || []).map(function (s) { return h('option', { key: s, value: s }, s) })),
            h('button', { className: 'cas-btn sm', onClick: function () { patchRef(ref.id, { regions: regions.filter(function (x) { return x.id !== g.id }) }) } }, '删除'))
        })) : null,
        h(Field, { label: '参考范围（独立勾选）' },
          h(Tags, { options: P.referenceScopes, value: ref.scopes, multi: true, onChange: function (v) { patchRef(ref.id, { scopes: v }) } })),
        h(Field, { label: '参考强度：' + ref.strength + '/100（0不参考 · 25灵感 · 50风格 · 75结构 · 100高一致）' },
          h(Slider, { value: ref.strength, onChange: function (v) { patchRef(ref.id, { strength: v }) } })),
        h('div', { className: 'cas-grid2' },
          h(Field, { label: '优先级' }, h(Input, { type: 'number', value: ref.priority, onChange: function (v) { patchRef(ref.id, { priority: Number(v) || 1 }) } })),
          h(Field, { label: '参考模式' }, h(Select, { value: ref.mode, options: P.referenceModes, onChange: function (v) { patchRef(ref.id, { mode: v }) } }))),
        h(Field, { label: '自定义说明' }, h(Input, { value: ref.note, placeholder: '如：只参考这张的标题字体…', onChange: function (v) { patchRef(ref.id, { note: v }) } })),
        ref.analysis && ref.analysis.localPalette ? h('div', { className: 'cas-row', style: { marginBottom: 8 } },
          h('span', { className: 'cas-hint', style: { margin: 0 } }, '本地取色：'),
          ref.analysis.localPalette.map(function (c, i) { return h('i', { key: i, className: 'cas-swatch', style: { background: c }, title: c }) })) : null,
        h('div', { className: 'cas-row' },
          h('button', { className: 'cas-btn sm ai', disabled: busy === ref.id, onClick: function () { analyze(ref) } }, busy === ref.id ? '解析中…' : 'AI 深度解析'),
          h('button', { className: 'cas-btn sm', onClick: function () { applyAnalysis(ref, 'fill') } }, '仅填充空缺'),
          h('button', { className: 'cas-btn sm', onClick: function () { applyAnalysis(ref, 'all') } }, '全部应用')),
        ref.analysis && ref.analysis.ai ? h('details', { style: { marginTop: 8, fontSize: 12 } },
          h('summary', { style: { cursor: 'pointer', color: 'var(--cas-text-2)' } }, '查看结构化解析结果（含置信度）'),
          h('pre', { style: { whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxHeight: 200, overflow: 'auto', background: 'var(--cas-surface-2)', padding: 8, borderRadius: 6 } }, JSON.stringify(ref.analysis.ai, null, 1))) : null)
    }),
    !refs.length ? h(Empty, null, '还没有参考版式。也可以从历史作品或模板复用设计。') : null)
}

// ===== part: 11-preview.js =====
// ── Module 05 其他要求 ──────────────────────────────────────────────────────
function RequirementsPane(props) {
  var project = props.project
  var a = project.additionalRequirements
  function setA(change) { props.onChange({ additionalRequirements: Object.assign({}, a, change) }) }
  var fields = [
    ['teaching', '其他教学要求', '如：关注后排学生可见性；预留小组讨论时间…'],
    ['interaction', '其他交互要求', '如：支持触屏一体机；答错后冻结 3 秒…'],
    ['visual', '其他视觉要求', '如：校徽放在右上角；不使用红色作为主色…'],
    ['device', '特殊设备要求', '如：教室为 4:3 老投影；希沃白板…'],
    ['forbidden', '禁止出现的内容', '如：不要出现商业广告；不要英文界面…'],
    ['notes', '补充说明', '任何无法用上面控件表达的需求…']
  ]
  return h('div', null,
    h('p', { className: 'cas-hint' }, '全部可选。用自然语言表达结构化控件覆盖不到的需求，AI 会按参数优先级处理。'),
    fields.map(function (f) {
      return h(Field, { key: f[0], label: f[1] },
        h(Textarea, { value: a[f[0]], rows: 2, placeholder: f[2], onChange: function (v) { var o = {}; o[f[0]] = v; setA(o) } }))
    }))
}

// ── 作品预览中心 ────────────────────────────────────────────────────────────
function PreviewCenter(props) {
  var project = props.project
  var P = props.presets
  var version = (project.versions || [])[0] || null
  var _tab = React.useState('preview'); var tab = _tab[0]; var setTab = _tab[1]
  var _device = React.useState('fit'); var device = _device[0]; var setDevice = _device[1]
  var _bg = React.useState('light'); var bg = _bg[0]; var setBg = _bg[1]
  var _full = React.useState(false); var full = _full[0]; var setFull = _full[1]
  var _reload = React.useState(0); var reloadKey = _reload[0]; var setReload = _reload[1]
  var _resolved = React.useState(''); var resolvedHtml = _resolved[0]; var setResolvedHtml = _resolved[1]
  var _code = React.useState(''); var codeDraft = _code[0]; var setCodeDraft = _code[1]
  var _prompt = React.useState(null); var promptData = _prompt[0]; var setPromptData = _prompt[1]
  var _err = React.useState(''); var err = _err[0]; var setErr = _err[1]
  var _wrapSize = React.useState({ w: 800, h: 450 }); var wrapSize = _wrapSize[0]; var setWrapSize = _wrapSize[1]
  var wrapRef = React.useRef(null)
  var assetCache = React.useRef({})
  var fullRef = React.useRef(null)
  var fullWrapRef = React.useRef(null)

  var canvasW = project.design.canvas.width || 1920
  var canvasH = project.design.canvas.height || 1080

  // 退出全屏：原生全屏优先退出，再收起遮罩
  function exitFull() {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {})
    }
    setFull(false)
  }

  // 全屏状态管理：
  // 1) 原生 Fullscreen API —— ESC 由浏览器在顶层处理，焦点落在作品 iframe 内也能退出；
  // 2) fullscreenchange 同步状态（含作品自身触发原生全屏后再退出的情形）；
  // 3) iframe 内 ESC 经 postMessage 桥接（CSS 遮罩兜底模式下同样可退出）；
  // 4) 父文档 keydown ESC 兜底。
  React.useEffect(function () {
    if (!full) return undefined
    function onFsChange() { if (!document.fullscreenElement) setFull(false) }
    function onKey(e) { if (e.key === 'Escape') exitFull() }
    function onMsg(e) { if (e.data && e.data.type === 'cas-exit-fullscreen') exitFull() }
    document.addEventListener('fullscreenchange', onFsChange)
    document.addEventListener('keydown', onKey)
    window.addEventListener('message', onMsg)
    return function () {
      document.removeEventListener('fullscreenchange', onFsChange)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('message', onMsg)
    }
  }, [full])

  // 进入全屏时尝试原生全屏；若环境拒绝则退回 CSS 遮罩（仍可经桥接/按钮退出）
  React.useLayoutEffect(function () {
    if (full && fullRef.current && fullRef.current.requestFullscreen && !document.fullscreenElement) {
      fullRef.current.requestFullscreen().catch(function () {})
    }
  }, [full])

  // 素材引用 → data URL（隔离 iframe 无法访问工作台路由）
  React.useEffect(function () {
    var alive = true
    var html = version ? version.html : ''
    if (!html) { setResolvedHtml(''); return }
    var ids = Array.from(new Set((html.match(/cas-asset:\/\/[A-Za-z0-9_\-]+/g) || []).map(function (s) { return s.slice('cas-asset://'.length) })))
    if (!ids.length) { setResolvedHtml(html); return }
    Promise.all(ids.map(function (id) {
      if (assetCache.current[id]) return Promise.resolve([id, assetCache.current[id]])
      return fetch(API + '/asset?id=' + encodeURIComponent(id), { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('素材缺失'); return r.blob() })
        .then(function (blob) {
          return new Promise(function (resolve) {
            var reader = new FileReader()
            reader.onload = function () { resolve([id, String(reader.result)]) }
            reader.onerror = function () { resolve([id, null]) }
            reader.readAsDataURL(blob)
          })
        })
        .catch(function () { return [id, null] })
    })).then(function (pairs) {
      if (!alive) return
      var out = html
      pairs.forEach(function (pair) {
        if (pair[1]) {
          assetCache.current[pair[0]] = pair[1]
          out = out.split('cas-asset://' + pair[0]).join(pair[1])
        }
      })
      setResolvedHtml(out)
    })
    return function () { alive = false }
  }, [version && version.id, version && version.html, reloadKey])

  // 画布可用尺寸：正常预览与全屏各用独立 ref，按当前模式测量，
  // 避免共用 ref 在全屏退出后被置空导致缩放停在全屏尺寸。
  React.useEffect(function () {
    function activeNode() { return full ? fullWrapRef.current : wrapRef.current }
    function measure() {
      var node = activeNode()
      if (node) {
        var rect = node.getBoundingClientRect()
        setWrapSize({ w: Math.max(80, rect.width - 32), h: Math.max(60, rect.height - 32) })
      }
    }
    measure()
    var observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    var node = activeNode()
    if (observer && node) observer.observe(node)
    window.addEventListener('resize', measure)
    return function () { if (observer) observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [tab, full])

  var deviceObj = (P.deviceSizes || []).find(function (d) { return d.id === device })
  // 设备模拟：画布按设备尺寸呈现，作品自适应缩放；显示真实缩放比例
  var simW = deviceObj ? deviceObj.w : canvasW
  var simH = deviceObj ? deviceObj.h : canvasH
  var scale = Math.min(wrapSize.w / simW, wrapSize.h / simH)

  function loadPrompt() {
    setErr('')
    postJSON(API + '/prompt', { projectId: project.project.id, task: 'generate' })
      .then(setPromptData)
      .catch(function (e) { setErr(String(e.message || e)) })
  }
  React.useEffect(function () { if (tab === 'prompt' && !promptData) loadPrompt() }, [tab])
  React.useEffect(function () { setPromptData(null) }, [project.project.id])
  React.useEffect(function () { setCodeDraft(version ? version.html : '') }, [version && version.id])

  function exportFile(kind) {
    setErr('')
    postJSON(API + '/export', { projectId: project.project.id, kind: kind })
      .then(function (data) { props.notify('已导出：' + data.path) })
      .catch(function (e) { setErr(String(e.message || e)) })
  }

  var report = version && version.validation && version.validation.items ? version.validation : null

  // 全屏预览专用：向作品注入 ESC→父窗口 桥接（捕获阶段，先于作品自身处理）
  var escBridge = '<script>document.addEventListener("keydown",function(e){if(e.key==="Escape"){try{parent.postMessage({type:"cas-exit-fullscreen"},"*")}catch(_){}}},true);<\/script>'
  var fullHtml = resolvedHtml
    ? (resolvedHtml.indexOf('</body>') >= 0 ? resolvedHtml.replace('</body>', escBridge + '</body>') : resolvedHtml + escBridge)
    : ''

  var canvasNode = version && resolvedHtml
    ? h('div', {
      className: 'cas-canvas',
      style: { width: Math.round(simW * scale), height: Math.round(simH * scale) }
    },
      h('iframe', {
        key: reloadKey,
        title: '课堂活动预览',
        srcDoc: resolvedHtml,
        sandbox: 'allow-scripts allow-modals allow-pointer-lock',
        allowFullScreen: true,
        style: { width: simW, height: simH, transform: 'scale(' + scale + ')', transformOrigin: '0 0', position: 'absolute', left: 0, top: 0, border: 'none' }
      }))
    : h('div', { className: 'cas-canvas', style: { width: Math.round(simW * scale), height: Math.round(simH * scale) } },
      h('div', { className: 'cas-empty-canvas' },
        h('h3', null, props.generating ? '正在生成课堂活动…' : '作品预览画布'),
        h('div', null, props.generating ? '生成完成后这里会显示可交互的作品。' : '填写左侧配置后点击「生成课堂活动」。'),
        h('div', { style: { fontSize: 12 } }, '当前配置：' + project.design.canvas.aspectRatio + ' · ' + simW + '×' + simH + ' · ' + (project.organization.activityType || '未选活动类型'))))

  var previewBody = h('div', { className: 'cas-canvas-wrap', 'data-bg': bg, ref: wrapRef }, canvasNode)

  return h('div', { className: 'cas-preview' },
    h('div', { className: 'cas-preview-tabs' },
      [['preview', '作品预览'], ['source', '源代码'], ['prompt', '结构化提示词'], ['params', '项目参数'], ['report', '检查报告']].map(function (t) {
        return h('button', { key: t[0], className: 'cas-tab', 'data-on': tab === t[0] ? '1' : '0', onClick: function () { setTab(t[0]) } }, t[1])
      })),

    tab === 'preview' ? h('div', { className: 'cas-preview-tools' },
      h('select', {
        className: 'cas-select', style: { width: 150, height: 28, fontSize: 12 }, value: device,
        onChange: function (e) { setDevice(e.target.value) }
      },
        h('option', { value: 'fit' }, '自适应窗口'),
        (P.deviceSizes || []).map(function (d) { return h('option', { key: d.id, value: d.id }, d.name) })),
      h('span', null, deviceObj ? deviceObj.w + '×' + deviceObj.h + '｜' : '', '缩放 ' + Math.round(scale * 100) + '%'),
      h('button', { className: 'cas-btn sm', onClick: function () { setReload(function (k) { return k + 1 }) } }, h(Icon, { name: 'refresh', size: 12 }), ' 重载'),
      h('button', { className: 'cas-btn sm', onClick: function () { setBg(bg === 'light' ? 'dark' : bg === 'dark' ? 'checker' : 'light') } }, '背景：' + (bg === 'light' ? '浅' : bg === 'dark' ? '深' : '格纹')),
      h('button', { className: 'cas-btn sm', disabled: !version, onClick: function () { setFull(true) } }, h(Icon, { name: 'expand', size: 12 }), ' 全屏专注'),
      h('button', { className: 'cas-btn sm', disabled: !version, onClick: function () { exportFile('html') } }, '导出 HTML'),
      h('button', { className: 'cas-btn sm', disabled: !version, onClick: function () { exportFile('zip') } }, '导出 ZIP'),
      err ? h('span', { className: 'cas-err', style: { margin: 0 } }, err) : null) : null,

    tab === 'preview' ? previewBody : null,

    tab === 'source' ? h('div', { className: 'cas-codeview' },
      h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn sm', disabled: !version, onClick: function () { copyText(codeDraft).then(function (ok) { props.notify(ok ? '代码已复制。' : '复制被拒绝，请手动选择复制。') }) } }, '复制代码'),
        h('button', { className: 'cas-btn sm', disabled: !version, onClick: function () { downloadText((project.knowledge.topic || '课堂活动') + '.html', codeDraft, 'text/html;charset=utf-8') } }, '下载代码'),
        h('button', { className: 'cas-btn sm', disabled: !version, onClick: function () { setCodeDraft(codeDraft.replace(/></g, '>\n<')) } }, '格式化'),
        h('button', {
          className: 'cas-btn sm primary', disabled: !version || codeDraft === (version ? version.html : ''),
          onClick: function () { props.onEditHtml(codeDraft) }
        }, '应用修改并重载'),
        h('span', { className: 'cas-hint', style: { margin: 0 } }, '手动改代码后与结构化参数可能不同步，应用时会保存为新版本。')),
      h('textarea', { className: 'cas-textarea', value: codeDraft, onChange: function (e) { setCodeDraft(e.target.value) }, spellCheck: false, placeholder: '生成作品后这里显示完整源代码。' })) : null,

    tab === 'prompt' ? h('div', { className: 'cas-codeview' },
      h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn sm', onClick: loadPrompt }, '⟳ 刷新'),
        h('button', { className: 'cas-btn sm', disabled: !promptData, onClick: function () { copyText(promptData.full).then(function (ok) { props.notify(ok ? '提示词已复制。' : '复制被拒绝。') }) } }, '一键复制'),
        h('button', { className: 'cas-btn sm', onClick: function () { exportFile('prompt-md') } }, '导出 Markdown'),
        h('button', { className: 'cas-btn sm', onClick: function () { exportFile('prompt-txt') } }, '导出 TXT')),
      promptData ? h('p', { className: 'cas-hint', style: { margin: 0 } }, '模块：' + promptData.modules.join(' / ') + '｜子提示词：' + promptData.subPrompts.join('、') + '（不含任何密钥）') : null,
      h('textarea', { className: 'cas-textarea', readOnly: true, value: promptData ? promptData.full : '加载中…', spellCheck: false })) : null,

    tab === 'params' ? h('div', { className: 'cas-codeview' },
      h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn sm', onClick: function () { exportFile('project') } }, '导出项目文件'),
        h('button', { className: 'cas-btn sm', onClick: function () { copyText(JSON.stringify(project, null, 2)).then(function (ok) { props.notify(ok ? '参数已复制。' : '复制被拒绝。') }) } }, '复制 JSON')),
      h('textarea', {
        className: 'cas-textarea', readOnly: true, spellCheck: false,
        value: JSON.stringify(Object.assign({}, project, { versions: (project.versions || []).map(function (v) { return Object.assign({}, v, { html: '（' + (v.html || '').length + ' 字符，见源代码页）' }) }), chat: undefined }), null, 1)
      })) : null,

    tab === 'report' ? h('div', { className: 'cas-report' },
      report ? h('div', null,
        h('p', { className: 'cas-hint' }, '检查方式：' + (report.method || 'static') + '｜' + (report.checkedAt ? fmtTime(report.checkedAt) : '') + '。静态检查不等于运行验证；请在预览中实际操作确认。'),
        h('p', { style: { fontSize: 13, fontWeight: 600 } }, report.summary || ''),
        report.items.map(function (item) {
          return h('div', { className: 'cas-report-item', key: item.id },
            h(StatusBadge, { status: item.status }),
            h('div', null,
              h('div', { style: { fontWeight: 600 } }, item.dimension),
              h('div', { style: { color: 'var(--cas-text-2)', fontSize: 12 } }, item.detail)))
        })) : h(Empty, null, '还没有检查报告。生成作品后自动产生。')) : null,

    full ? require('react-dom').createPortal(
      h('div', { className: 'cas-fullscreen', ref: fullRef },
        h('div', { className: 'cas-fullscreen-bar' },
          h('span', { style: { flex: 1 } }, (project.knowledge.topic || project.project.name) + ' · 全屏专注'),
          h('button', { className: 'cas-btn sm', onClick: function () { setReload(function (k) { return k + 1 }) } }, '⟳ 重置作品'),
          h('button', { className: 'cas-btn sm', onClick: exitFull }, '退出全屏（Esc）')),
        h('div', { className: 'cas-canvas-wrap', 'data-bg': 'dark', ref: fullWrapRef },
          version && resolvedHtml ? h('div', { className: 'cas-canvas', style: { width: Math.round(simW * scale), height: Math.round(simH * scale) } },
            h('iframe', {
              key: 'fs' + reloadKey, title: '课堂活动全屏预览', srcDoc: fullHtml,
              sandbox: 'allow-scripts allow-modals allow-pointer-lock', allowFullScreen: true,
              style: { width: simW, height: simH, transform: 'scale(' + scale + ')', transformOrigin: '0 0', position: 'absolute', left: 0, top: 0, border: 'none' }
            })) : null)),
      document.body) : null)
}

// ===== part: 12-assistant.js =====
// ── AI 对话修改中心（参数化优先＋模型修改＋原生会话协作） ───────────────────
function AssistantPane(props) {
  var project = props.project
  var service = props.service
  var _input = React.useState(''); var input = _input[0]; var setInput = _input[1]
  var _busy = React.useState(false); var busy = _busy[0]; var setBusy = _busy[1]
  var _status = React.useState(''); var status = _status[0]; var setStatus = _status[1]
  var _local = React.useState([]); var localMsgs = _local[0]; var setLocalMsgs = _local[1]
  var _native = React.useState(false); var nativeMode = _native[0]; var setNativeMode = _native[1]
  var _collapsed = React.useState(false); var collapsed = _collapsed[0]; var setCollapsed = _collapsed[1]
  var _height = React.useState(230); var panelHeight = _height[0]; var setPanelHeight = _height[1]
  var heightsRef = React.useRef({ quick: 230, native: Math.max(440, Math.round(window.innerHeight * 0.62)) })
  var streamRef = React.useRef(null)
  var bodyRef = React.useRef(null)

  var messages = (project.chat || []).concat(localMsgs)

  React.useEffect(function () {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [messages.length, status])

  React.useEffect(function () {
    return function () { if (streamRef.current) streamRef.current.abort() }
  }, [])

  function switchMode(nextNative) {
    setNativeMode(nextNative)
    setCollapsed(false)
    setPanelHeight(nextNative ? heightsRef.current.native : heightsRef.current.quick)
  }

  function startResize(e) {
    e.preventDefault()
    e.stopPropagation()
    var startY = e.clientY
    var startH = panelHeight
    function onMove(ev) {
      var next = clamp(startH + (startY - ev.clientY), 160, window.innerHeight - 100)
      setPanelHeight(next)
      heightsRef.current[nativeMode ? 'native' : 'quick'] = next
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  function send() {
    var text = input.trim()
    if (!text || busy) return
    setInput(''); setBusy(true); setStatus('正在修改当前作品…')
    setLocalMsgs(function (prev) { return prev.concat([{ role: 'user', text: text, at: new Date().toISOString() }]) })
    streamRef.current = streamPost(API + '/modify', { projectId: project.project.id, instruction: text }, function (event) {
      if (event.type === 'phase') setStatus(event.detail || event.phase)
      else if (event.type === 'done') {
        setBusy(false); setStatus(''); streamRef.current = null
        if (event.status === 'conflict') {
          setLocalMsgs(function (prev) { return prev.concat([{ role: 'assistant', text: '⚠ 修改未应用：\n' + (event.conflicts || []).map(function (c) { return c.path + '：' + c.reason }).join('\n') + '\n如确需修改，请先在对应设计分组解除锁定。', at: new Date().toISOString() }]) })
        } else {
          setLocalMsgs([])
          props.notify('修改完成：' + (event.summary || ''))
          props.reloadState()
        }
      } else if (event.type === 'error') {
        setBusy(false); setStatus(''); streamRef.current = null
        setLocalMsgs(function (prev) { return prev.concat([{ role: 'assistant', text: '修改失败：' + event.message + '\n项目与上一个有效作品已保留，可重试。', at: new Date().toISOString() }]) })
      } else if (event.type === 'cancelled') {
        setBusy(false); setStatus(''); streamRef.current = null
      }
    })
    streamRef.current.done.catch(function (e) {
      setBusy(false); setStatus(''); streamRef.current = null
      setLocalMsgs(function (prev) { return prev.concat([{ role: 'assistant', text: '修改失败：' + String(e.message || e), at: new Date().toISOString() }]) })
    })
  }

  // 原生会话归属判断：sessionBindings[current] === state.active（教师工作台同款）
  var currentSession = null
  var owns = false
  try {
    currentSession = service && service.currentSession ? service.currentSession() : null
    owns = !!(currentSession && service.state && service.state.sessionBindings[currentSession] === service.state.active)
  } catch (_) { owns = false }

  // 会话 ↔ 当前项目 绑定同步到 Host：切换项目或会话就绪时自动更新，
  // Host 通过动态系统上下文与 classroom_* 工具确保 AI 修改的是当前项目。
  var sessionKey = owns && currentSession ? String(currentSession) : ''
  React.useEffect(function () {
    if (!sessionKey || !project) return
    postJSON(API + '/session-bind', { sessionId: sessionKey, projectId: project.project.id }).catch(function () { })
  }, [sessionKey, project && project.project.id])

  var workspaces = []
  try {
    var snapshot = service.ctx.workspaces.list.getSnapshot()
    workspaces = (snapshot.items || []).filter(function (item) {
      try { return service.workspaceVisible(item.workspaceId) } catch (_) { return true }
    })
  } catch (_) { workspaces = [] }
  var _choice = React.useState(workspaces[0] ? workspaces[0].workspaceId : ''); var choice = _choice[0]; var setChoice = _choice[1]

  function startNative(workspaceId) {
    try {
      var p = Promise.resolve(workspaceId ? service.newSession(workspaceId) : service.newWorkspaceSession())
        .then(function (sid) {
          if (sid) return postJSON(API + '/session-bind', { sessionId: String(sid), projectId: project.project.id }).catch(function () { })
          return null
        })
      service.run(p)
    } catch (e) { props.notify('启动会话失败：' + String((e && e.message) || e)) }
  }

  var nativeBody = props.conversation && owns
    ? h('div', { className: 'cas-native-conv' }, props.conversation)
    : h('div', { style: { padding: 16 } },
      h('p', { className: 'cas-hint' }, '点击「开始对话」后，这里会出现 DSH 原生 AI 对话窗口。会话会自动绑定当前项目，AI 的修改直接更新上方预览的作品，不会另存文件。'),
      workspaces.length ? h('div', { className: 'cas-row', style: { marginBottom: 8 } },
        h('select', { className: 'cas-select', style: { flex: 1 }, value: choice, onChange: function (e) { setChoice(e.target.value) } },
          workspaces.map(function (w) { return h('option', { key: w.workspaceId, value: w.workspaceId }, w.title || w.path || w.workspaceId) })),
        h('button', { className: 'cas-btn primary', style: { height: 36 }, onClick: function () { startNative(choice) } }, '开始对话')) : null,
      h('button', { className: 'cas-btn', onClick: function () { startNative('') } }, workspaces.length ? '新建工作区并开始对话' : '选择文件夹并开始对话'))

  return h('section', {
    className: 'cas-assistant', 'data-collapsed': collapsed ? '1' : '0', 'aria-label': 'AI 对话修改',
    style: !collapsed ? { height: panelHeight, minHeight: panelHeight, flexBasis: panelHeight } : undefined
  },
    !collapsed ? h('div', {
      className: 'cas-assistant-resize', title: '上下拖动调整对话区高度',
      onPointerDown: startResize
    }, h('div', { className: 'cas-assistant-grip' })) : null,
    h('div', { className: 'cas-assistant-head' },
      h('span', { className: 'cas-spinner', style: { display: busy ? '' : 'none', flexShrink: 0 } }),
      h('span', {
        style: { flex: '0 1 auto', minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
        title: project.knowledge.topic || project.project.name
      }, nativeMode ? 'AI 协作会话' : 'AI 修改 · ' + (project.knowledge.topic || project.project.name)),
      busy && status
        ? h('span', { style: { flex: 1, minWidth: 0, fontSize: 12, color: 'var(--cas-text-2)', fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, title: status }, status)
        : h('span', { style: { flex: 1 } }),
      h('button', { className: 'cas-btn sm', onClick: function () { switchMode(!nativeMode) } }, nativeMode ? '回到快速修改' : '打开完整会话'),
      h('button', { className: 'cas-btn sm', disabled: busy || !props.canUndo, onClick: props.undo, title: '撤销上一次修改' }, h(Icon, { name: 'undo', size: 12 }), ' 撤销'),
      h('button', { className: 'cas-btn icon sm', onClick: function () { setCollapsed(!collapsed) }, 'aria-label': collapsed ? '展开' : '收起' }, collapsed ? '▲' : '▼')),
    !collapsed ? (nativeMode
      ? h('div', { style: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } },
        h('div', { className: 'cas-bind-bar' },
          h('span', { className: 'cas-badge', 'data-tone': owns ? 'ok' : '' }, owns ? '已绑定' : '未连接'),
          h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
            '当前修改对象：' + (project.knowledge.topic || project.project.name) + '（' + project.knowledge.contents.length + ' 知识点）· 修改直接更新上方作品')),
        h('div', { className: 'cas-assistant-body', style: { padding: 0, overflow: 'hidden' } }, nativeBody))
      : h('div', { style: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } },
        h('div', { className: 'cas-assistant-body', ref: bodyRef },
          !messages.length ? h('div', { className: 'cas-msg', 'data-role': 'system' }, '试试：「将标题改为60px红色字体，其他全部保持不变」「背景改成浅蓝色」「音量调到50%」「关闭动效」。字号/颜色/音量等参数化修改即时完成并同步表单；复杂修改由模型最小范围处理。') : null,
          messages.map(function (m, i) {
            return h('div', { className: 'cas-msg', 'data-role': m.role, key: i }, m.text)
          }),
          busy ? h('div', { className: 'cas-msg', 'data-role': 'system' }, status || '处理中…') : null),
        h('div', { className: 'cas-assistant-input' },
          h('textarea', {
            className: 'cas-textarea', value: input, placeholder: '输入修改要求…（Enter 发送，Shift+Enter 换行）',
            onChange: function (e) { setInput(e.target.value) },
            onKeyDown: function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }
          }),
          busy
            ? h('button', { className: 'cas-btn danger', onClick: function () { if (streamRef.current) streamRef.current.abort() } }, '取消')
            : h('button', { className: 'cas-btn primary', style: { height: 40 }, disabled: !input.trim(), onClick: send }, '发送')))) : null)
}
// ===== part: 13-manage.js =====
// ── 项目管理中心 ────────────────────────────────────────────────────────────
function ProjectsPane(props) {
  var state = props.state
  var project = props.project
  var _query = React.useState(''); var query = _query[0]; var setQuery = _query[1]
  var _renaming = React.useState(''); var renaming = _renaming[0]; var setRenaming = _renaming[1]
  var _name = React.useState(''); var nameDraft = _name[0]; var setNameDraft = _name[1]
  var _confirmDelete = React.useState(null); var confirmDelete = _confirmDelete[0]; var setConfirmDelete = _confirmDelete[1]
  var _confirmVer = React.useState(null); var confirmVer = _confirmVer[0]; var setConfirmVer = _confirmVer[1]

  var projects = state.projects || []
  var filtered = projects.filter(function (p) {
    if (!query) return true
    return (p.project.name + p.knowledge.topic + p.knowledge.grade).toLowerCase().indexOf(query.toLowerCase()) >= 0
  }).slice().sort(function (a, b) { return String(b.project.updatedAt).localeCompare(String(a.project.updatedAt)) })

  return h('div', null,
    h('div', { className: 'cas-row', style: { marginBottom: 10 } },
      h('input', { className: 'cas-input', style: { flex: 1, height: 34, fontSize: 13 }, placeholder: '搜索项目…', value: query, onChange: function (e) { setQuery(e.target.value) } }),
      h('button', { className: 'cas-btn primary', style: { height: 34 }, onClick: props.onNewProject }, '＋ 新建活动')),
    filtered.map(function (p) {
      var on = project && p.project.id === project.project.id
      return h('div', {
        key: p.project.id, className: 'cas-proj-item', 'data-on': on ? '1' : '0',
        role: 'button', tabIndex: 0,
        onClick: function () { props.onSelectProject(p.project.id) },
        onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onSelectProject(p.project.id) } }
      },
        h('div', { className: 'cas-proj-info' },
          renaming === p.project.id
            ? h('input', {
              className: 'cas-input', style: { height: 30, fontSize: 13 }, value: nameDraft, autoFocus: true,
              onClick: function (e) { e.stopPropagation() },
              onChange: function (e) { setNameDraft(e.target.value) },
              onKeyDown: function (e) {
                if (e.key === 'Enter') { props.onRenameProject(p.project.id, nameDraft); setRenaming('') }
                if (e.key === 'Escape') setRenaming('')
              },
              onBlur: function () { props.onRenameProject(p.project.id, nameDraft); setRenaming('') }
            })
            : h('div', { className: 'cas-proj-title' }, p.project.name),
          h('div', { className: 'cas-proj-sub' },
            (p.knowledge.grade || '年级未填') + ' · ' + (p.knowledge.topic || '课题未填') + ' · 知识点 ' + p.knowledge.contents.length + ' · 版本 ' + (p.versions || []).length + ' · ' + fmtTime(p.project.updatedAt))),
        h('button', { className: 'cas-btn sm', title: '重命名', onClick: function (e) { e.stopPropagation(); setRenaming(p.project.id); setNameDraft(p.project.name) } }, h(Icon, { name: 'edit', size: 13 })),
        h('button', { className: 'cas-btn sm', title: '复制项目', onClick: function (e) { e.stopPropagation(); props.onDuplicateProject(p.project.id) } }, h(Icon, { name: 'copy', size: 13 })),
        h('button', { className: 'cas-btn sm danger', title: '删除项目', onClick: function (e) { e.stopPropagation(); setConfirmDelete(p) } }, h(Icon, { name: 'trash', size: 13 })))
    }),
    !filtered.length ? h(Empty, null, projects.length ? '没有匹配的项目。' : '还没有项目。点「新建活动」开始。') : null,

    project ? h('div', { style: { marginTop: 16 } },
      h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 8 } },
        h('span', { className: 'cas-label' }, '历史版本（' + (project.versions || []).length + '）'),
        h('button', { className: 'cas-btn sm', disabled: !(project.versions || []).length, onClick: props.onManualVersion }, '保存当前版本')),
      h('p', { className: 'cas-hint' }, '每次生成 / AI 修改 / 手动保存都会留下可恢复版本。'),
      (project.versions || []).map(function (v, i) {
        var shortModel = v.model ? String(v.model).split('/').pop() : ''
        return h('div', { className: 'cas-version-item', key: v.id },
          h('span', { className: 'cas-badge', 'data-tone': i === 0 ? 'ai' : '', style: { flexShrink: 0 } }, i === 0 ? '当前' : '#' + (i + 1)),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('div', { style: { fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, v.label),
            h('div', { style: { color: 'var(--cas-text-2)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: (v.summary || '') + ' ' + v.model }, fmtTime(v.createdAt) + (shortModel ? ' · ' + shortModel : ''))),
          h('div', { style: { display: 'flex', gap: 4, flexShrink: 0 } },
            i !== 0 ? h('button', { className: 'cas-btn sm', onClick: function () { props.onRestoreVersion(v.id) } }, '恢复') : null,
            h('button', { className: 'cas-btn sm', onClick: function () { props.onCopyVersion(v.id) } }, '另存'),
            h('button', { className: 'cas-btn sm danger', title: '删除此版本', onClick: function () { setConfirmVer(v) } }, '删除')))
      }),
      !(project.versions || []).length ? h(Empty, null, '还没有版本。生成作品后自动创建。') : null) : null,

    confirmVer ? h(Modal, {
      title: '删除历史版本', onClose: function () { setConfirmVer(null) },
      foot: h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn', onClick: function () { setConfirmVer(null) } }, '取消'),
        h('button', {
          className: 'cas-btn danger',
          onClick: function () { props.onDeleteVersion(confirmVer.id); setConfirmVer(null) }
        }, '确认删除'))
    }, h('p', null, '删除版本「' + confirmVer.label + '」（' + fmtTime(confirmVer.createdAt) + '）？' + (project && project.versions && project.versions[0] && project.versions[0].id === confirmVer.id ? '它是当前版本，删除后自动切换到下一个版本。' : '') + '（删除后可在顶栏点「撤销」恢复）')) : null,

    confirmDelete ? h(Modal, {
      title: '删除项目', onClose: function () { setConfirmDelete(null) },
      foot: h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn', onClick: function () { setConfirmDelete(null) } }, '取消'),
        h('button', {
          className: 'cas-btn danger',
          onClick: function () { props.onDeleteProject(confirmDelete.project.id); setConfirmDelete(null) }
        }, '确认删除'))
    }, h('p', null, '将删除「' + confirmDelete.project.name + '」及其全部版本。此操作不可撤销，建议先导出项目文件。')) : null)
}

// ── 模板中心 ────────────────────────────────────────────────────────────────
var TEMPLATE_KINDS = { activity: '活动模板', style: '风格模板', organization: '组织模板', layout: '版式模板' }

function TemplatesPane(props) {
  var templates = props.state.templates || []
  var _confirm = React.useState(null); var confirm = _confirm[0]; var setConfirm = _confirm[1]
  return h('div', null,
    h('p', { className: 'cas-hint' }, '把完成的活动存为模板；从模板创建新项目时保留设计、替换教学内容。当前项目可在下方直接保存。'),
    props.project ? h('div', { className: 'cas-row', style: { marginBottom: 12 } },
      h('button', { className: 'cas-btn', onClick: function () { props.saveTemplate('activity') } }, '存为活动模板'),
      h('button', { className: 'cas-btn', onClick: function () { props.saveTemplate('style') } }, '存为风格模板'),
      h('button', { className: 'cas-btn', onClick: function () { props.saveTemplate('organization') } }, '存为组织模板'),
      h('button', { className: 'cas-btn', onClick: function () { props.saveTemplate('layout') } }, '存为版式模板')) : null,
    templates.map(function (t) {
      return h('div', { className: 'cas-proj-item', key: t.id },
        h('div', { className: 'cas-proj-info' },
          h('div', { className: 'cas-proj-title' }, t.favorite ? h(Icon, { name: 'star', size: 12, style: { color: 'var(--cas-warning)', marginRight: 4 } }) : null, t.name),
          h('div', { className: 'cas-proj-sub' }, (TEMPLATE_KINDS[t.kind] || t.kind) + ' · ' + (t.snapshot.knowledge.topic || '无课题') + ' · ' + fmtTime(t.createdAt))),
        h('button', { className: 'cas-btn sm', onClick: function () { props.toggleTemplateFav(t.id) } }, t.favorite ? '取消收藏' : '收藏'),
        h('button', { className: 'cas-btn sm primary', style: { height: 28 }, onClick: function () { props.createFromTemplate(t.id) } }, '用它新建'),
        h('button', { className: 'cas-btn sm danger', onClick: function () { setConfirm(t) } }, '删除'))
    }),
    !templates.length ? h(Empty, null, '还没有模板。完成一个活动后点上方按钮保存。') : null,
    confirm ? h(Modal, {
      title: '删除模板', onClose: function () { setConfirm(null) },
      foot: h('div', { className: 'cas-row' },
        h('button', { className: 'cas-btn', onClick: function () { setConfirm(null) } }, '取消'),
        h('button', { className: 'cas-btn danger', onClick: function () { props.deleteTemplate(confirm.id); setConfirm(null) } }, '确认删除'))
    }, h('p', null, '删除模板「' + confirm.name + '」？已创建的项目不受影响。')) : null)
}

// ── 素材管理 ────────────────────────────────────────────────────────────────
function AssetsPane(props) {
  var project = props.project
  var assets = project.assets || []
  var fileRef = React.useRef(null)
  var _kind = React.useState('image'); var kind = _kind[0]; var setKind = _kind[1]
  var _renaming = React.useState(null); var renaming = _renaming[0]; var setRenaming = _renaming[1]
  var _name = React.useState(''); var nameDraft = _name[0]; var setNameDraft = _name[1]

  function inUse(asset) {
    var html = ((project.versions || [])[0] || {}).html || ''
    var uses = []
    if (html.indexOf('cas-asset://' + asset.id) >= 0) uses.push('作品')
    if (project.design.background.assetId === asset.id) uses.push('背景')
    if ((project.design.references || []).some(function (r) { return r.assetId === asset.id })) uses.push('参考')
    if (project.design.audio.bgm.assetId === asset.id) uses.push('背景音乐')
    return uses
  }

  return h('div', null,
    h('p', { className: 'cas-hint' }, '素材用独立 ID 引用，导出时内嵌或打包，不依赖临时 Blob 地址。删除前会检查引用。'),
    h('div', { className: 'cas-row', style: { marginBottom: 12 } },
      h('select', { className: 'cas-select', style: { width: 120 }, value: kind, onChange: function (e) { setKind(e.target.value) } },
        [['image', '图片'], ['audio', '音频'], ['font', '字体'], ['reference', '参考版式']].map(function (k) { return h('option', { key: k[0], value: k[0] }, k[1]) })),
      h('button', { className: 'cas-btn primary', style: { height: 36 }, onClick: function () { fileRef.current && fileRef.current.click() } }, '上传素材'),
      h('input', {
        ref: fileRef, type: 'file', style: { display: 'none' },
        accept: kind === 'audio' ? 'audio/*' : kind === 'font' ? '.woff,.woff2,.ttf' : 'image/*',
        onChange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) props.uploadAsset(f, kind) }
      })),
    h('div', { className: 'cas-asset-grid' }, assets.map(function (asset) {
      var uses = inUse(asset)
      return h('div', { className: 'cas-asset', key: asset.id },
        h('div', { className: 'cas-asset-thumb' },
          asset.kind === 'image' || asset.kind === 'reference' || asset.kind === 'svg'
            ? h('img', { src: API + '/asset?id=' + encodeURIComponent(asset.id), alt: asset.name })
            : h(Icon, { name: asset.kind === 'audio' ? 'music' : asset.kind === 'font' ? 'font' : 'doc', size: 26, style: { color: 'var(--cas-text-2)' } })),
        h('div', { className: 'cas-asset-meta' },
          renaming === asset.id
            ? h('input', {
              className: 'cas-input', style: { height: 26, fontSize: 11 }, value: nameDraft, autoFocus: true,
              onChange: function (e) { setNameDraft(e.target.value) },
              onKeyDown: function (e) { if (e.key === 'Enter') { props.renameAsset(asset.id, nameDraft); setRenaming(null) } if (e.key === 'Escape') setRenaming(null) },
              onBlur: function () { props.renameAsset(asset.id, nameDraft); setRenaming(null) }
            })
            : h('div', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: asset.name }, asset.name),
          h('div', { style: { color: 'var(--cas-text-2)' } }, Math.round(asset.bytes / 1024) + 'KB' + (uses.length ? ' · 用于' + uses.join('/') : ' · 未引用')),
          h('div', { className: 'cas-row', style: { gap: 4, marginTop: 4 } },
            asset.kind === 'audio' ? h('button', {
              className: 'cas-btn sm',
              onClick: function () { var el = new Audio(API + '/asset?id=' + encodeURIComponent(asset.id)); el.play().catch(function () { props.notify('播放被浏览器阻止，请先点击页面。') }) }
            }, '试听') : null,
            h('button', { className: 'cas-btn sm', onClick: function () { setRenaming(asset.id); setNameDraft(asset.name) } }, '改名'),
            h('button', { className: 'cas-btn sm danger', onClick: function () { props.deleteAsset(asset.id, uses.length > 0) } }, '删除'))))
    })),
    !assets.length ? h(Empty, null, '还没有素材。上传图片 / 音频 / 字体后会出现在这里。') : null)
}

// ── 系统设置 ────────────────────────────────────────────────────────────────
function SettingsPane(props) {
  var project = props.project
  var settings = props.state.settings || {}
  var models = props.models
  var gen = project.generation
  var fileRef = React.useRef(null)

  function setGen(change) { props.onChange({ generation: Object.assign({}, gen, change) }) }
  function setSettings(change) { props.onSettingsChange(Object.assign({}, settings, change)) }

  var providerOptions = [{ id: 'inherit', name: '跟随 DSH 默认模型' + (models && models.default ? '（' + models.default.provider + '/' + models.default.model + '）' : '') }]
  if (models && models.providers) {
    models.providers.forEach(function (p) {
      p.models.forEach(function (m) { providerOptions.push({ id: p.id + '::' + m.id, name: p.name + ' · ' + m.name }) })
    })
  }
  var currentModelValue = project.model.provider === 'inherit' ? 'inherit' : project.model.provider + '::' + (project.model.modelId || '')

  return h('div', null,
    h('div', { className: 'cas-label', style: { marginBottom: 8 } }, '模型'),
    h('p', { className: 'cas-hint' }, '模型 ID 从本机 DSH 配置读取，不硬编码；密钥只保存在 DSH，不会进入作品或导出文件。'),
    h(Field, { label: '本项目使用的模型' },
      h(Select, {
        value: currentModelValue, options: providerOptions,
        onChange: function (v) {
          if (v === 'inherit') props.onChange({ model: { provider: 'inherit', modelId: null } })
          else {
            var parts = v.split('::')
            props.onChange({ model: { provider: parts[0], modelId: parts[1] } })
          }
        }
      })),
    models && !models.providers.length ? h('p', { className: 'cas-hint', style: { color: 'var(--cas-warning)' } }, '没有检测到已注册的模型服务。请先在 DSH 会话中配置模型。') : null,

    h('div', { className: 'cas-label', style: { margin: '14px 0 8px' } }, '生成策略'),
    h(Field, { label: '生成模式' }, h(Select, { value: gen.mode, options: props.presets.generationModes, onChange: function (v) { setGen({ mode: v }) } })),
    h(Field, { label: '运行模式', hint: '离线：作品不依赖任何网络资源；在线：允许标注依赖在线服务的能力' },
      h(Select, { value: gen.runtimeMode, options: [{ id: 'offline', name: '离线独立（默认）' }, { id: 'online', name: '在线增强' }], onChange: function (v) { setGen({ runtimeMode: v }) } })),
    h(SwitchRow, { label: '生成前先查看设计方案', checked: gen.previewPlanFirst, onChange: function (v) { setGen({ previewPlanFirst: v }) } }),
    h(SwitchRow, { label: '自动检查作品', checked: gen.autoValidate, onChange: function (v) { setGen({ autoValidate: v }) } }),
    h(SwitchRow, { label: '自动修复（失败时）', checked: gen.autoRepair, onChange: function (v) { setGen({ autoRepair: v }) } }),
    gen.autoRepair ? h(Field, { label: '最大修复次数' }, h(Slider, { value: gen.maxRepairAttempts, min: 1, max: 5, onChange: function (v) { setGen({ maxRepairAttempts: v }) }, format: function (v) { return v + ' 次' } })) : null,

    h('div', { className: 'cas-label', style: { margin: '14px 0 8px' } }, '工作台'),
    h(SwitchRow, { label: '自动保存', checked: settings.autoSave !== false, onChange: function (v) { setSettings({ autoSave: v }) } }),
    h('div', { className: 'cas-row', style: { marginTop: 8 } },
      h('button', { className: 'cas-btn', onClick: function () { fileRef.current && fileRef.current.click() } }, '导入项目文件'),
      h('input', {
        ref: fileRef, type: 'file', accept: '.json,.dsh-project.json', style: { display: 'none' },
        onChange: function (e) {
          var f = e.target.files && e.target.files[0]
          e.target.value = ''
          if (!f) return
          var reader = new FileReader()
          reader.onload = function () { props.onImportProject(String(reader.result || ''), f.name) }
          reader.readAsText(f)
        }
      }),
      h('button', { className: 'cas-btn', onClick: function () { props.exportProject() } }, '导出当前项目')),
    h('p', { className: 'cas-hint', style: { marginTop: 12 } }, '数据保存在本机 DSH 目录（classroom-activity-studio/projects.json）。作品与素材导出后不依赖工作台。'))
}

// ===== part: 14-root.js =====
// ── 图标（内联 SVG，不用 Emoji 代替功能图标） ───────────────────────────────
var ICON_PATHS = {
  knowledge: 'M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5zM14 3v6h6M8 13h8M8 17h5',
  organization: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  rules: 'M9 5h10M9 12h10M9 19h10M4 5h.01M4 12h.01M4 19h.01',
  design: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-2 1-2h2a4 4 0 0 0 4-4c0-5-4-10-9-10zM7.5 10a1 1 0 1 0 0 .01M11 7a1 1 0 1 0 0 .01M15.5 9a1 1 0 1 0 0 .01',
  animation: 'M13 2L4.5 12.5H11L9.5 22 19 10.5h-6.5L13 2z',
  audio: 'M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  style: 'M12 3l2.4 5.3L20 9l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.6-.7L12 3z',
  reference: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5zM3 15l5-5 4 4 3-3 6 6M9 8a1 1 0 1 0 0 .01',
  requirements: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
  projects: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
  templates: 'M4 4h7v7H4V4zM13 4h7v7h-7V4zM4 13h7v7H4v-7zM13 13h7v7h-7v-7z',
  assets: 'M21 15l-5-5L5 21M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5zM9 8a1 1 0 1 0 0 .01',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  lock: 'M5 11h14v10H5V11zM8 11V7a4 4 0 0 1 8 0v4',
  unlock: 'M5 11h14v10H5V11zM8 11V7a4 4 0 0 1 7.5-2',
  refresh: 'M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6',
  expand: 'M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5',
  play: 'M6 4l14 8-14 8V4z',
  pause: 'M7 4h4v16H7V4zM13 4h4v16h-4v-16z',
  copy: 'M9 9h11v11H9V9zM5 15H4V4h11v1',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6',
  star: 'M12 3l2.4 5.3L20 9l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.6-.7L12 3z',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  font: 'M4 20h16M8 16l4-11 4 11M9.5 12h5',
  doc: 'M6 2h9l5 5v15H6V2zM14 2v6h6M9 13h6M9 17h6',
  mute: 'M11 5L6 9H3v6h3l5 4V5zM23 9l-6 6M17 9l6 6',
  undo: 'M3 7v6h6M3 13a9 9 0 1 0 3-7.7L3 7',
  plus: 'M12 5v14M5 12h14',
  chevL: 'M15 18l-6-6 6-6',
  chevR: 'M9 18l6-6-6-6',
  spark: 'M12 2l1.8 5.7L19.5 9l-5.7 1.8L12 16.5l-1.8-5.7L4.5 9l5.7-1.3L12 2zM19 15l.9 2.6L22.5 18l-2.6.9L19 21.5l-.9-2.6L15.5 18l2.6-.4L19 15z'
}
function Icon(props) {
  var d = ICON_PATHS[props.name] || ICON_PATHS.doc
  return h('svg', {
    width: props.size || 16, height: props.size || 16, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
    'aria-hidden': true, style: props.style
  }, h('path', { d: d }))
}

// ── 导航 ────────────────────────────────────────────────────────────────────
var NAV_MODULES = [
  { id: 'knowledge', name: '知识清单', icon: 'knowledge' },
  { id: 'organization', name: '组织形式', icon: 'organization' },
  { id: 'rules', name: '活动规则', icon: 'rules' },
  { id: 'design', name: '版式设计', icon: 'design' },
  { id: 'animation', name: '动效设计', icon: 'animation' },
  { id: 'audio', name: '声音设计', icon: 'audio' },
  { id: 'style', name: '版面风格', icon: 'style' },
  { id: 'reference', name: '参考版式', icon: 'reference' },
  { id: 'requirements', name: '其他要求', icon: 'requirements' }
]
var NAV_MANAGE = [
  { id: 'projects', name: '历史作品', icon: 'projects' },
  { id: 'templates', name: '模板中心', icon: 'templates' },
  { id: 'assets', name: '素材管理', icon: 'assets' },
  { id: 'settings', name: '系统设置', icon: 'settings' }
]

// ── 根组件 ──────────────────────────────────────────────────────────────────
function ClassroomActivityStudio(props) {
  var service = props.service
  ensureStyles()

  var _snap = React.useState({ phase: 'loading', data: null, error: '' }); var snap = _snap[0]; var setSnap = _snap[1]
  var _presets = React.useState(null); var presets = _presets[0]; var setPresets = _presets[1]
  var _models = React.useState(null); var models = _models[0]; var setModels = _models[1]
  var _selected = React.useState(''); var selectedId = _selected[0]; var setSelectedId = _selected[1]
  var _module = React.useState('knowledge'); var activeModule = _module[0]; var setActiveModule = _module[1]
  var _navCollapsed = React.useState(false); var navCollapsed = _navCollapsed[0]; var setNavCollapsed = _navCollapsed[1]
  var _configWidth = React.useState(400); var configWidth = _configWidth[0]; var setConfigWidth = _configWidth[1]
  var _saveState = React.useState('idle'); var saveState = _saveState[0]; var setSaveState = _saveState[1]
  var _toast = React.useState(''); var toast = _toast[0]; var setToast = _toast[1]
  var _gen = React.useState({ busy: false, phase: '', detail: '', stream: '', taskId: '', report: null, plan: null, error: '' }); var gen = _gen[0]; var setGen = _gen[1]
  var _showStream = React.useState(false); var showStream = _showStream[0]; var setShowStream = _showStream[1]
  var _summaryOpen = React.useState(false); var summaryOpen = _summaryOpen[0]; var setSummaryOpen = _summaryOpen[1]
  var _undoStack = React.useState([]); var undoStack = _undoStack[0]; var setUndoStack = _undoStack[1]
  var _exportOpen = React.useState(false); var exportOpen = _exportOpen[0]; var setExportOpen = _exportOpen[1]
  var _exportResult = React.useState(null); var exportResult = _exportResult[0]; var setExportResult = _exportResult[1]
  var _savedTick = React.useState(0); var savedTick = _savedTick[0]; var setSavedTick = _savedTick[1]

  var revisionRef = React.useRef(0)
  var dirtyRef = React.useRef(false)
  var savingRef = React.useRef(false)
  var pendingRef = React.useRef(null)
  var timerRef = React.useRef(null)
  var aliveRef = React.useRef(true)
  var toastTimer = React.useRef(null)
  var genStreamRef = React.useRef(null)
  var undoLastPush = React.useRef(0)
  var dragRef = React.useRef(null)
  var [, bump] = React.useReducer(function (n) { return n + 1 }, 0)

  // 订阅工作台 service：会话创建/归属/切换变化时重渲染，
  // 保证「开始对话」后原生会话能及时挂载（参照教师工作台模式）。
  React.useEffect(function () {
    if (!service || typeof service.subscribe !== 'function') return undefined
    var stop = service.subscribe(bump)
    return typeof stop === 'function' ? stop : undefined
  }, [service])

  var data = snap.data
  var projects = (data && data.projects) || []
  var project = projects.find(function (p) { return p.project.id === selectedId }) || projects[0] || null

  function notify(text) {
    setToast(text)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(function () { if (aliveRef.current) setToast('') }, 4200)
  }

  // 初始加载
  React.useEffect(function () {
    aliveRef.current = true
    fetchJSON(API + '/presets').then(setPresets).catch(function () { })
    fetchJSON(API + '/models').then(setModels).catch(function () { setModels({ providers: [], default: null }) })
    load()
    return function () {
      aliveRef.current = false
      if (timerRef.current) clearTimeout(timerRef.current)
      if (toastTimer.current) clearTimeout(toastTimer.current)
      if (genStreamRef.current) genStreamRef.current.abort()
    }
  }, [])

  function load() {
    setSnap({ phase: 'loading', data: null, error: '' })
    fetchJSON(STATE_API).then(function (state) {
      if (!aliveRef.current) return
      revisionRef.current = state.revision || 0
      setSnap({ phase: 'ready', data: state, error: '' })
      setSelectedId(function (prev) {
        if (prev && (state.projects || []).some(function (p) { return p.project.id === prev })) return prev
        return state.projects && state.projects[0] ? state.projects[0].project.id : ''
      })
      setSaveState('idle')
    }).catch(function (e) {
      if (aliveRef.current) setSnap({ phase: 'error', data: null, error: String(e.message || e) })
    })
  }

  function reloadState() {
    fetchJSON(STATE_API).then(function (state) {
      if (!aliveRef.current) return
      revisionRef.current = state.revision || 0
      dirtyRef.current = false
      pendingRef.current = null
      setSnap({ phase: 'ready', data: state, error: '' })
    }).catch(function () { })
  }

  // 外部写入同步（Agent 工具 / 其他窗口）
  React.useEffect(function () {
    var alive = true
    var inFlight = false
    function sync() {
      if (!alive || inFlight) return
      if (dirtyRef.current || savingRef.current || pendingRef.current) return
      if (typeof document !== 'undefined') {
        var focused = document.activeElement
        if (focused && focused !== document.body && focused.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(focused.tagName)) return
      }
      inFlight = true
      fetchJSON(STATE_API).then(function (state) {
        inFlight = false
        if (!alive || !state || state.revision === revisionRef.current) return
        revisionRef.current = state.revision
        setSnap({ phase: 'ready', data: state, error: '' })
      }).catch(function () { inFlight = false })
    }
    var timer = setInterval(sync, 4000)
    window.addEventListener('focus', sync)
    return function () { alive = false; clearInterval(timer); window.removeEventListener('focus', sync) }
  }, [])

  // 自动保存（防抖 + revision 冲突保护）
  function flush() {
    if (savingRef.current || !pendingRef.current) return
    var body = pendingRef.current
    pendingRef.current = null
    savingRef.current = true
    setSaveState('saving')
    postJSON(WRITE_API, { revision: revisionRef.current, state: body }).then(function (state) {
      if (!aliveRef.current) return
      revisionRef.current = state.revision
      setSaveState(pendingRef.current ? 'saving' : 'saved')
    }).catch(function (e) {
      if (!aliveRef.current) return
      setSaveState('error')
      notify('保存失败：' + String(e.message || e) + '（正在重新加载最新数据）')
      reloadState()
    }).then(function () {
      savingRef.current = false
      if (pendingRef.current && aliveRef.current) flush()
    })
  }

  React.useEffect(function () {
    if (!dirtyRef.current) return
    dirtyRef.current = false
    if (!data) return
    if (data.settings && data.settings.autoSave === false) { setSaveState('dirty'); return }
    pendingRef.current = data
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(flush, 600)
  }, [snap.data])

  function commitData(nextData) {
    dirtyRef.current = true
    setSnap(function (prev) { return Object.assign({}, prev, { data: nextData }) })
  }

  function pushUndo() {
    if (!project) return
    var nowMs = Date.now()
    if (nowMs - undoLastPush.current < 900) return
    undoLastPush.current = nowMs
    setUndoStack(function (prev) { return prev.concat([deepClone(project)]).slice(-20) })
  }

  function updateProject(id, partial) {
    if (!data) return
    pushUndo()
    var next = Object.assign({}, data, {
      projects: data.projects.map(function (p) {
        if (p.project.id !== id) return p
        var merged = Object.assign({}, p, partial)
        merged.project = Object.assign({}, p.project, { updatedAt: new Date().toISOString() })
        merged.revision = (p.revision || 1) + 1
        return merged
      })
    })
    commitData(next)
  }

  function onChange(partial) { if (project) updateProject(project.project.id, partial) }

  function undo() {
    if (!undoStack.length || !data) return
    var prevProject = undoStack[undoStack.length - 1]
    setUndoStack(function (prev) { return prev.slice(0, -1) })
    var next = Object.assign({}, data, {
      projects: data.projects.map(function (p) { return p.project.id === prevProject.project.id ? prevProject : p })
    })
    commitData(next)
    notify('已撤销上一次修改。')
  }

  // ── 项目操作 ──
  function newProject() {
    if (!data) return
    var fresh = {
      schemaVersion: '1.0.0',
      project: { id: uid('p'), name: '未命名课堂活动', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: 1 },
      knowledge: { unit: '', topic: '', grade: '', objectives: '', contents: [] },
      organization: { participationMode: '', activityType: '', interactionMethods: [], customDescription: '' },
      rules: { mode: 'smart', duration: null, timerMode: 'auto', participants: null, groupCount: null, rounds: null, questionCount: null, questionOrder: 'auto', attempts: null, errorHandling: 'auto', scoring: {}, winCondition: '', endCondition: '', comboBonus: null, difficultyChange: 'auto', customRules: '' },
      feedback: { mode: 'adaptive', enabled: [], custom: {} },
      teacherControls: { mode: 'adaptive', enabledControls: [], placement: 'auto' },
      design: {
        canvas: { aspectRatio: '16:9', width: 1920, height: 1080, responsive: true, safeMargin: 48, background: '' },
        layout: { type: 'auto', description: '' },
        typography: { globalFont: 'auto', customFontStack: '', sizePreset: 'auto', weight: 'auto', elements: {} },
        colors: { mode: 'auto', paletteId: '', palette: {}, customColors: {} },
        background: { type: 'auto', assetId: null, settings: {}, description: '' },
        animation: { enabled: true, preset: 'auto', intensity: 'medium', speed: 'normal', effects: [], description: '', reducedMotion: 'system' },
        audio: { enabled: true, masterVolume: 0.7, bgm: { enabled: false, volume: 0.2, assetId: null, style: 'none', loop: true, fadeIn: true }, uiSound: { enabled: true, volume: 0.4 }, feedbackSound: { enabled: true, volume: 0.6 }, speech: { enabled: false, language: 'auto', rate: 1, pitch: 1, volume: 1, items: [] }, bindings: [], description: '' },
        style: { primaryStyle: 'auto', secondaryStyles: [], styleWeights: {}, keywords: [], description: '', negativeConstraints: [], favoriteStyles: [] },
        references: [], locks: []
      },
      additionalRequirements: { teaching: '', interaction: '', visual: '', device: '', forbidden: '', notes: '' },
      assets: [],
      generation: { mode: 'smart', runtimeMode: 'offline', previewPlanFirst: false, autoValidate: true, autoRepair: true, maxRepairAttempts: 3 },
      model: { provider: 'inherit', modelId: null },
      fieldMetadata: {}, revision: 1, versions: [], chat: []
    }
    commitData(Object.assign({}, data, { projects: [fresh].concat(data.projects) }))
    setSelectedId(fresh.project.id)
    setActiveModule('knowledge')
    notify('已新建项目。先填写知识清单。')
  }

  function renameProject(id, name) {
    if (!data || !name.trim()) return
    commitData(Object.assign({}, data, {
      projects: data.projects.map(function (p) {
        return p.project.id === id ? Object.assign({}, p, { project: Object.assign({}, p.project, { name: name.trim().slice(0, 200), updatedAt: new Date().toISOString() }) }) : p
      })
    }))
  }

  function duplicateProject(id) {
    if (!data) return
    var source = data.projects.find(function (p) { return p.project.id === id })
    if (!source) return
    var copy = deepClone(source)
    copy.project.id = uid('p')
    copy.project.name = source.project.name + '（副本）'
    copy.project.createdAt = new Date().toISOString()
    copy.project.updatedAt = copy.project.createdAt
    commitData(Object.assign({}, data, { projects: [copy].concat(data.projects) }))
    setSelectedId(copy.project.id)
    notify('已复制项目。')
  }

  function deleteProject(id) {
    if (!data) return
    commitData(Object.assign({}, data, { projects: data.projects.filter(function (p) { return p.project.id !== id }) }))
    if (selectedId === id) setSelectedId('')
    notify('项目已删除。')
  }

  function restoreVersion(versionId) {
    if (!project) return
    var version = (project.versions || []).find(function (v) { return v.id === versionId })
    if (!version) return
    pushUndo()
    var restored = Object.assign({}, version, { id: uid('v'), label: '恢复自 ' + fmtTime(version.createdAt), createdAt: new Date().toISOString() })
    onChange({ versions: [restored].concat(project.versions) })
    notify('已恢复该版本为当前作品。')
  }

  function copyVersionAsProject(versionId) {
    if (!project || !data) return
    var version = (project.versions || []).find(function (v) { return v.id === versionId })
    if (!version) return
    var copy = deepClone(project)
    copy.project.id = uid('p')
    copy.project.name = project.project.name + '（版本副本）'
    copy.versions = [Object.assign({}, version, { id: uid('v') })]
    commitData(Object.assign({}, data, { projects: [copy].concat(data.projects) }))
    setSelectedId(copy.project.id)
    notify('已把该版本另存为新项目。')
  }

  function deleteVersion(versionId) {
    if (!project) return
    pushUndo()
    var remaining = (project.versions || []).filter(function (v) { return v.id !== versionId })
    onChange({ versions: remaining })
    notify(remaining.length ? '已删除该版本（可点顶栏「撤销」恢复）。' : '已删除该版本，项目暂无作品版本（可点「撤销」恢复）。')
  }

  function manualVersion() {
    if (!project || !(project.versions || []).length) return
    var current = project.versions[0]
    var saved = Object.assign({}, current, { id: uid('v'), label: '手动保存', createdAt: new Date().toISOString() })
    onChange({ versions: [saved].concat(project.versions).slice(0, 30) })
    notify('已保存当前版本快照。')
  }

  function editHtml(html) {
    if (!project || !(project.versions || []).length) return
    pushUndo()
    var current = project.versions[0]
    var next = Object.assign({}, current, {
      id: uid('v'), label: '手动代码修改', html: html,
      summary: '在源代码页手动编辑（可能与结构化参数不同步）',
      createdAt: new Date().toISOString(),
      validation: { items: [{ id: 'manual-edit', dimension: '配置一致性', status: 'needs-teacher', detail: '手动修改代码后，请确认与结构化参数是否一致；不一致时可重新生成同步。' }], failed: false, summary: '手动修改，未自动检查', method: 'manual' }
    })
    onChange({ versions: [next].concat(project.versions).slice(0, 30) })
    notify('代码修改已保存为新版本。')
  }

  // ── 模板 ──
  function saveTemplate(kind) {
    if (!project || !data) return
    var name = project.project.name + '（' + (TEMPLATE_KINDS[kind] || '模板') + '）'
    var template = { id: uid('t'), name: name, kind: kind, favorite: false, snapshot: deepClone(project), createdAt: new Date().toISOString() }
    commitData(Object.assign({}, data, { templates: [template].concat(data.templates || []).slice(0, 100) }))
    notify('已保存模板「' + name + '」。')
  }

  function createFromTemplate(templateId) {
    if (!data) return
    var template = (data.templates || []).find(function (t) { return t.id === templateId })
    if (!template) return
    var fresh = deepClone(template.snapshot)
    fresh.project.id = uid('p')
    fresh.project.name = template.name.replace(/（.*模板）$/, '') + '（新项目）'
    fresh.project.createdAt = new Date().toISOString()
    fresh.project.updatedAt = fresh.project.createdAt
    fresh.versions = []
    fresh.chat = []
    fresh.design.locks = Array.from(new Set((fresh.design.locks || []).concat(['style', 'layout', 'colors', 'typography', 'background', 'animation', 'audio'])))
    commitData(Object.assign({}, data, { projects: [fresh].concat(data.projects) }))
    setSelectedId(fresh.project.id)
    setActiveModule('knowledge')
    notify('已从模板创建：视觉设计已锁定，替换知识清单后即可生成。')
  }

  function deleteTemplate(id) {
    if (!data) return
    commitData(Object.assign({}, data, { templates: (data.templates || []).filter(function (t) { return t.id !== id }) }))
  }
  function toggleTemplateFav(id) {
    if (!data) return
    commitData(Object.assign({}, data, {
      templates: (data.templates || []).map(function (t) { return t.id === id ? Object.assign({}, t, { favorite: !t.favorite }) : t })
    }))
  }

  // ── 素材 ──
  function uploadAsset(file, kind) {
    if (!project) { notify('请先新建或选择一个项目。'); return Promise.resolve(null) }
    return fileToBase64(file).then(function (dataBase64) {
      return postJSON(API + '/asset/upload', { projectId: project.project.id, name: file.name, kind: kind, mime: file.type, dataBase64: dataBase64 })
    }).then(function (data) {
      notify('素材「' + data.asset.name + '」已上传。')
      reloadState()
      return data.asset
    }).catch(function (e) { notify('上传失败：' + String(e.message || e)); return null })
  }

  function deleteAsset(assetId, force) {
    if (!project) return
    postJSON(API + '/asset/delete', { projectId: project.project.id, assetId: assetId, force: !!force })
      .then(function () { notify('素材已删除。'); reloadState() })
      .catch(function (e) {
        if (String(e.message || '').indexOf('引用') >= 0) {
          if (window.confirm(e.message + '\n仍要强制删除吗？')) deleteAsset(assetId, true)
        } else notify('删除失败：' + String(e.message || e))
      })
  }

  function renameAsset(assetId, name) {
    if (!project || !name.trim()) return
    onChange({ assets: (project.assets || []).map(function (a) { return a.id === assetId ? Object.assign({}, a, { name: name.trim() }) : a }) })
  }

  // ── 锁定 ──
  function toggleLock(group, locked) {
    if (!project) return
    var locks = (project.design.locks || []).filter(function (l) { return l !== group })
    if (locked) locks.push(group)
    var design = Object.assign({}, project.design, { locks: locks })
    onChange({ design: design })
    notify(locked ? '已锁定「' + group + '」：AI 与参考解析不会覆盖。' : '已解除锁定「' + group + '」。')
  }

  // ── 生成 ──
  function generate() {
    if (!project || gen.busy) return
    if (!project.knowledge.contents.length && !project.knowledge.topic.trim()) {
      notify('请先填写知识清单（至少课题或一条知识点）。')
      setActiveModule('knowledge')
      return
    }
    pushUndo()
    setGen({ busy: true, phase: 'prepare', detail: '正在准备生成…', stream: '', taskId: '', report: null, plan: null, error: '' })
    genStreamRef.current = streamPost(API + '/generate', { projectId: project.project.id }, function (event) {
      if (!aliveRef.current) return
      if (event.type === 'task') setGen(function (g) { return Object.assign({}, g, { taskId: event.taskId }) })
      else if (event.type === 'phase') setGen(function (g) { return Object.assign({}, g, { phase: event.phase, detail: event.detail || '' }) })
      else if (event.type === 'delta') setGen(function (g) { return Object.assign({}, g, { stream: (g.stream + event.text).slice(-2400) }) })
      else if (event.type === 'plan') setGen(function (g) { return Object.assign({}, g, { plan: event.plan }) })
      else if (event.type === 'validation') setGen(function (g) { return Object.assign({}, g, { report: event.report }) })
      else if (event.type === 'saved') {
        setGen(function (g) { return Object.assign({}, g, { busy: false, phase: 'done', detail: '', report: event.report || g.report }) })
        genStreamRef.current = null
        reloadState()
        setSavedTick(function (t) { return t + 1 })
        notify(event.failed ? '作品已生成，但检查有未通过项，请查看检查报告。' : '课堂活动已生成，可在右侧预览交互。')
      } else if (event.type === 'error') {
        setGen(function (g) { return Object.assign({}, g, { busy: false, phase: 'error', error: event.message || '生成失败' }) })
        genStreamRef.current = null
        notify('生成失败：' + (event.message || '') + '（配置与上一个作品已保留）')
      } else if (event.type === 'cancelled') {
        setGen(function (g) { return Object.assign({}, g, { busy: false, phase: 'cancelled', detail: '' }) })
        genStreamRef.current = null
      }
    })
    genStreamRef.current.done.catch(function (e) {
      if (!aliveRef.current) return
      setGen(function (g) { return Object.assign({}, g, { busy: false, phase: 'error', error: String(e.message || e) }) })
      genStreamRef.current = null
    })
  }

  function cancelGenerate() {
    if (gen.taskId) postJSON(API + '/cancel', { taskId: gen.taskId }).catch(function () { })
    if (genStreamRef.current) genStreamRef.current.abort()
  }

  // ── 项目导入 ──
  function importProject(text, fileName) {
    try {
      var parsed = JSON.parse(text)
      var raw = parsed.project || parsed
      if (!raw || !raw.knowledge || !raw.design) throw new Error('不是有效的项目文件。')
      var fresh = deepClone(raw)
      fresh.project = Object.assign({}, fresh.project, { id: uid('p'), name: (fresh.project && fresh.project.name || fileName || '导入的项目') + '（导入）', updatedAt: new Date().toISOString() })
      commitData(Object.assign({}, data, { projects: [fresh].concat(data.projects) }))
      setSelectedId(fresh.project.id)
      notify('项目已导入，可继续编辑。')
    } catch (e) { notify('导入失败：' + String(e.message || e)) }
  }

  function exportProject() {
    if (!project) return
    postJSON(API + '/export', { projectId: project.project.id, kind: 'project' })
      .then(function (r) { notify('已导出：' + r.path) })
      .catch(function (e) { notify('导出失败：' + String(e.message || e)) })
  }

  function doExportKind(kind) {
    if (!project) return
    postJSON(API + '/export', { projectId: project.project.id, kind: kind })
      .then(function (r) { setExportResult(r); notify('导出完成。') })
      .catch(function (e) { notify('导出失败：' + String(e.message || e)) })
  }

  // ── 面板宽度拖拽 ──
  function startResize(e) {
    e.preventDefault()
    dragRef.current = { x: e.clientX, w: configWidth }
    function move(ev) {
      if (!dragRef.current) return
      setConfigWidth(clamp(dragRef.current.w + (ev.clientX - dragRef.current.x), 300, 560))
    }
    function up() {
      dragRef.current = null
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', up)
  }

  // ── 渲染 ──
  if (snap.phase === 'loading' || !presets) {
    return h('div', { className: 'cas' }, h('div', { className: 'cas-empty', style: { margin: 'auto' } }, h('span', { className: 'cas-spinner' }), ' 正在打开课堂活动工作台…'))
  }
  if (snap.phase === 'error') {
    return h('div', { className: 'cas' }, h('div', { className: 'cas-empty', style: { margin: 'auto' } },
      h('h3', null, '工作台数据读取失败'), h('p', null, snap.error),
      h('button', { className: 'cas-btn primary', onClick: load }, '重试')))
  }

  var saveText = saveState === 'saving' ? '保存中…' : saveState === 'saved' ? '已自动保存' : saveState === 'error' ? '保存失败' : saveState === 'dirty' ? '有未保存修改' : '本机存储'
  var moduleTitle = (NAV_MODULES.concat(NAV_MANAGE).find(function (m) { return m.id === activeModule }) || {}).name || ''

  var paneProps = {
    project: project, presets: presets, onChange: onChange, notify: notify,
    toggleLock: toggleLock, uploadAsset: uploadAsset, deleteAsset: deleteAsset, renameAsset: renameAsset,
    saveTemplate: saveTemplate, gotoModule: setActiveModule
  }

  var configBody = !project
    ? h(Empty, null, '还没有项目。点右上角「新建活动」，或在对话里让 AI 建一个。')
    : activeModule === 'knowledge' ? h(KnowledgePane, paneProps)
      : activeModule === 'organization' ? h(OrganizationPane, paneProps)
        : activeModule === 'rules' ? h(RulesPane, paneProps)
          : activeModule === 'design' ? h(DesignPane, paneProps)
            : activeModule === 'animation' ? h(AnimationPane, paneProps)
              : activeModule === 'audio' ? h(AudioPane, paneProps)
                : activeModule === 'style' ? h(StylePane, paneProps)
                  : activeModule === 'reference' ? h(ReferencePane, paneProps)
                    : activeModule === 'requirements' ? h(RequirementsPane, paneProps)
                      : activeModule === 'projects' ? h(ProjectsPane, {
                        state: data, project: project, onSelectProject: setSelectedId, onNewProject: newProject,
                        onRenameProject: renameProject, onDuplicateProject: duplicateProject, onDeleteProject: deleteProject,
                        onRestoreVersion: restoreVersion, onCopyVersion: copyVersionAsProject, onManualVersion: manualVersion, onDeleteVersion: deleteVersion
                      })
                        : activeModule === 'templates' ? h(TemplatesPane, {
                          state: data, project: project, saveTemplate: saveTemplate, createFromTemplate: createFromTemplate,
                          deleteTemplate: deleteTemplate, toggleTemplateFav: toggleTemplateFav
                        })
                          : activeModule === 'assets' ? h(AssetsPane, paneProps)
                            : h(SettingsPane, {
                              project: project, state: data, models: models, presets: presets,
                              onChange: onChange, onSettingsChange: function (s) { commitData(Object.assign({}, data, { settings: s })) },
                              onImportProject: importProject, exportProject: exportProject
                            })

  return h('div', { className: 'cas' },
    // 顶部全局操作栏
    h('header', { className: 'cas-bar', 'data-dsh-workbench-toolbar': '' },
      h('div', { className: 'cas-brand' },
        h('span', { className: 'cas-logo' }, h(Icon, { name: 'spark', size: 15 })),
        h('span', { className: 'cas-title' }, '课堂活动工作台'),
        project ? h('input', {
          className: 'cas-proj-name', value: project.project.name, 'aria-label': '项目名称',
          onChange: function (e) { renameProject(project.project.id, e.target.value) }
        }) : null),
      h('div', { className: 'cas-bar-actions' },
        h('span', { className: 'cas-badge', 'data-tone': 'ai', title: project && project.model.provider !== 'inherit' ? (project.model.provider + '/' + project.model.modelId) : '使用 DSH 当前默认模型（可在系统设置切换）' },
          project && project.model.provider !== 'inherit' ? String(project.model.modelId || '指定模型') : '默认模型'),
        h('span', { className: 'cas-save-state', 'data-state': saveState === 'error' ? 'error' : saveState === 'saving' ? 'saving' : 'idle' }, saveText),
        h('button', { className: 'cas-btn sm', disabled: !undoStack.length, onClick: undo, title: '撤销上一次修改' }, h(Icon, { name: 'undo', size: 13 }), ' 撤销'),
        h('button', { className: 'cas-btn sm', onClick: function () { setActiveModule('projects') } }, '项目与版本'),
        h('button', { className: 'cas-btn sm', disabled: !project, onClick: function () { setExportResult(null); setExportOpen(true) } }, '导出'),
        h('button', { className: 'cas-btn sm', onClick: newProject }, h(Icon, { name: 'plus', size: 13 }), ' 新建活动'),
        h('button', { className: 'cas-btn icon sm', title: '从本机重新读取', onClick: load }, h(Icon, { name: 'refresh', size: 14 })))),

    // 生成进度（真实阶段，可取消；代码流默认折叠，不干扰查看结果）
    gen.busy || gen.phase === 'error' || gen.phase === 'done' || gen.phase === 'cancelled' ? h('div', { className: 'cas-genbar' },
      h('div', { className: 'cas-genbar-row' },
        gen.busy ? h('span', { className: 'cas-spinner' }) : h(Icon, { name: gen.phase === 'error' ? 'trash' : 'spark', size: 14 }),
        h('span', {
          className: 'cas-genbar-text', title: gen.busy ? (gen.detail || gen.phase) : gen.error || ''
        },
          gen.busy ? (gen.detail || gen.phase) : gen.phase === 'error' ? ('生成失败：' + gen.error) : gen.phase === 'cancelled' ? '生成已取消，上一个有效作品已保留。' : '生成完成，结果已显示在下方作品预览。'),
        gen.busy && gen.stream ? h('button', { className: 'cas-btn sm', onClick: function () { setShowStream(!showStream) } }, showStream ? '收起实时输出' : '查看实时输出') : null,
        gen.busy ? h('button', { className: 'cas-btn sm danger', onClick: cancelGenerate }, '取消生成') : h('button', { className: 'cas-btn sm', onClick: function () { setGen({ busy: false, phase: '', detail: '', stream: '', taskId: '', report: null, plan: null, error: '' }) } }, '关闭')),
      gen.busy && gen.stream && showStream ? h('div', { className: 'cas-gen-stream' }, gen.stream.slice(-1600)) : null,
      !gen.busy && gen.plan ? h('details', { style: { fontSize: 12 } },
        h('summary', { style: { cursor: 'pointer' } }, '查看本次设计方案'),
        h('pre', { style: { whiteSpace: 'pre-wrap', maxHeight: 160, overflow: 'auto' } }, JSON.stringify(gen.plan, null, 1))) : null) : null,

    h('div', { className: 'cas-body' },
      // 左侧导航
      h('nav', { className: 'cas-nav', 'data-collapsed': navCollapsed ? '1' : '0', 'aria-label': '功能导航' },
        NAV_MODULES.map(function (m) {
          return h('button', {
            key: m.id, className: 'cas-nav-item', 'data-on': activeModule === m.id ? '1' : '0',
            title: m.name, onClick: function () { setActiveModule(m.id) }
          }, h('span', { className: 'cas-nav-ico' }, h(Icon, { name: m.icon })), h('span', { className: 'cas-nav-label' }, m.name))
        }),
        h('div', { className: 'cas-nav-sep' }),
        NAV_MANAGE.map(function (m) {
          return h('button', {
            key: m.id, className: 'cas-nav-item', 'data-on': activeModule === m.id ? '1' : '0',
            title: m.name, onClick: function () { setActiveModule(m.id) }
          }, h('span', { className: 'cas-nav-ico' }, h(Icon, { name: m.icon })), h('span', { className: 'cas-nav-label' }, m.name))
        }),
        h('div', { className: 'cas-nav-foot' },
          h('button', { className: 'cas-nav-item', title: navCollapsed ? '展开导航' : '折叠导航', onClick: function () { setNavCollapsed(!navCollapsed) } },
            h('span', { className: 'cas-nav-ico' }, h(Icon, { name: navCollapsed ? 'chevR' : 'chevL' })),
            h('span', { className: 'cas-nav-label' }, '折叠')))),

      // 参数配置面板
      h('section', { className: 'cas-config', style: { width: configWidth }, 'aria-label': '参数配置' },
        h('div', { className: 'cas-config-head' },
          h('span', { className: 'cas-config-title' }, moduleTitle),
          project ? h('span', { className: 'cas-badge' }, project.knowledge.contents.length + ' 知识点') : null),
        h('div', { className: 'cas-config-body' }, configBody),
        h('div', { className: 'cas-config-foot' },
          project ? h('div', null,
            h('button', { className: 'cas-btn ai block', disabled: gen.busy, onClick: generate },
              h(Icon, { name: 'spark', size: 16 }), gen.busy ? ' 正在生成…' : ' 生成课堂活动'),
            h('div', { className: 'cas-row', style: { marginTop: 8, justifyContent: 'space-between' } },
              h('button', { className: 'cas-btn sm', onClick: function () { setSummaryOpen(!summaryOpen) } }, summaryOpen ? '收起配置摘要' : '配置摘要'),
              h('span', { className: 'cas-hint', style: { margin: 0 } }, '未填参数由 AI 自动补全')),
            summaryOpen ? h('pre', { style: { fontSize: 11, whiteSpace: 'pre-wrap', background: 'var(--cas-surface-2)', padding: 8, borderRadius: 6, marginTop: 8, maxHeight: 140, overflow: 'auto' } },
              [project.knowledge.topic || '课题未填', project.knowledge.grade || '年级未填',
              '知识点 ' + project.knowledge.contents.length + ' 条',
              (project.organization.participationMode || '组织未选') + ' / ' + (project.organization.activityType || '类型未选'),
              '交互：' + (project.organization.interactionMethods.join('、') || '未选'),
              '画布 ' + project.design.canvas.aspectRatio + ' · 风格 ' + project.design.style.primaryStyle + ' · 动效 ' + (project.design.animation.enabled ? project.design.animation.preset : '关') + ' · 声音 ' + (project.design.audio.enabled ? '开' : '关'),
              '锁定：' + (project.design.locks.join('、') || '无')].join('\n')) : null) : null)),

      h('div', { className: 'cas-resizer', onPointerDown: startResize, role: 'separator', 'aria-label': '调整配置面板宽度' }),

      // 右侧：预览 + AI 修改
      h('div', { className: 'cas-right' },
        project ? h(PreviewCenter, { project: project, presets: presets, notify: notify, generating: gen.busy, onEditHtml: editHtml, savedTick: savedTick })
          : h('div', { className: 'cas-preview' }, h('div', { className: 'cas-empty-canvas' }, h('h3', null, '欢迎使用课堂活动工作台'), h('div', null, '新建活动后，这里预览生成的课堂互动作品。'))),
        project ? h(AssistantPane, {
          project: project, service: service, conversation: props.conversation, notify: notify,
          reloadState: reloadState, undo: undo, canUndo: undoStack.length > 0
        }) : null)),

    // 导出选择模态
    exportOpen ? h(Modal, {
      title: '导出 · ' + (project ? project.project.name : ''), onClose: function () { setExportOpen(false) },
      foot: h('button', { className: 'cas-btn', onClick: function () { setExportOpen(false) } }, '关闭')
    },
      !exportResult ? h('div', null,
        h('p', { className: 'cas-hint' }, '选择导出格式。作品导出后双击即可离线运行，不依赖工作台与网络。'),
        h('div', { className: 'cas-klist' },
          h('button', { className: 'cas-btn block', disabled: !(project.versions || []).length, onClick: function () { doExportKind('html') } }, '导出作品 HTML（推荐，素材内嵌）'),
          h('button', { className: 'cas-btn block', disabled: !(project.versions || []).length, onClick: function () { doExportKind('zip') } }, '导出离线 ZIP 资源包'),
          h('button', { className: 'cas-btn block', onClick: function () { doExportKind('project') } }, '导出项目文件（.dsh-project.json，可重新导入）'),
          h('button', { className: 'cas-btn block', onClick: function () { doExportKind('prompt-md') } }, '导出生成提示词（Markdown）')))
        : h('div', null,
          h('p', { className: 'cas-ok' }, '已导出到本机：'),
          h('p', { style: { fontSize: 13, wordBreak: 'break-all', background: 'var(--cas-surface-2)', padding: 10, borderRadius: 8 } }, exportResult.path),
          h('div', { className: 'cas-row', style: { marginTop: 10 } },
            h('button', {
              className: 'cas-btn primary', style: { height: 36 },
              onClick: function () { copyText(exportResult.path).then(function (ok) { notify(ok ? '路径已复制。' : '复制被拒绝，请手动选择复制。') }) }
            }, '复制路径'),
            h('button', { className: 'cas-btn', onClick: function () { setExportResult(null) } }, '继续导出其他格式')))) : null,

    // 轻提示
    toast ? h('div', {
      role: 'status',
      style: { position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--cas-text)', color: 'var(--cas-bg)', padding: '8px 16px', borderRadius: 999, fontSize: 13, zIndex: 1200, maxWidth: '80vw', boxShadow: '0 4px 16px rgba(0,0,0,.2)' }
    }, toast) : null)
}

// ── 注册进 DSH 工作台框架 ───────────────────────────────────────────────────
function apply(ctx) {
  ctx.effect(function () {
    return ctx.desktopWorkbenches.register({
      title: '课堂活动工作台',
      description: 'AI 课堂活动设计与生成：知识清单、组织形式、活动规则、版式动效声音、参考版式，真实模型生成可运行作品，支持自然语言修改、版本管理与离线导出。',
      panelTitle: '课堂活动工作台',
      category: '教育教学',
      customFrame: true,
      headerLayout: 'compact'
    }, ClassroomActivityStudio)
  })
}

return { apply: apply, inject: ['desktopWorkbenches'] }
  }
})

