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