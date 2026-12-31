// modify.js — 参数化修改优先（§24.3）：能用程序直接完成的修改不调用模型。
// 中文指令 → 结构化参数补丁 + 作品 DesignTokens/ACTIVITY_DATA 同步。

import { applyConfigPatch, isLocked } from './schema.js'

export const NAMED_COLORS = {
  红色: '#DC2626', 大红: '#DC2626', 蓝色: '#2563EB', 深蓝: '#1E40AF', 浅蓝: '#BFDBFE', 浅蓝色: '#BFDBFE',
  天蓝: '#38BDF8', 绿色: '#16A34A', 浅绿: '#BBF7D0', 黄色: '#FACC15', 橙色: '#EA580C', 紫色: '#7C3AED',
  粉色: '#F9A8D4', 黑色: '#171717', 白色: '#FFFFFF', 灰色: '#737373', 金色: '#D97706', 棕色: '#92400E',
  青色: '#06B6D4', 米色: '#FEF3C7', 米白: '#FFFBEB', 深色: '#0F172A', 浅色: '#F8FAFC'
}

function colorFrom(text) {
  const hex = text.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/)
  if (hex) return hex[0].toUpperCase()
  // 长名优先，避免「浅蓝色」被「蓝色」抢先匹配
  const names = Object.keys(NAMED_COLORS).sort((a, b) => b.length - a.length)
  for (const name of names) {
    if (text.includes(name)) return NAMED_COLORS[name]
  }
  const rgb = text.match(/rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)/i)
  if (rgb) return rgb[0]
  return null
}

/** :root DesignTokens 写入：替换已有变量或插入新变量。 */
export function applyTokensToHtml(html, tokens) {
  if (!html || !Object.keys(tokens).length) return html
  const rootRe = /(:root\s*\{)([\s\S]*?)(\})/
  const match = html.match(rootRe)
  const declarations = Object.entries(tokens).map(([key, value]) => `${key}: ${value};`)
  if (!match) {
    const style = `<style>\n:root {\n  ${declarations.join('\n  ')}\n}\n</style>`
    return applyTitleOverrides(html.replace(/<head([^>]*)>/i, `<head$1>\n${style}`), tokens)
  }
  let body = match[2]
  for (const [key, value] of Object.entries(tokens)) {
    const varRe = new RegExp(`(${key.replace(/[-]/g, '\\-')}\\s*:\\s*)[^;]+;`)
    if (varRe.test(body)) body = body.replace(varRe, `$1${value};`)
    else body += `\n  ${key}: ${value};`
  }
  return applyTitleOverrides(html.replace(rootRe, `${match[1]}${body}${match[3]}`), tokens)
}

/** 标题参数覆盖：确保 data-role="title" 真正消费字号/颜色 token（幂等）。 */
export function applyTitleOverrides(html, tokens) {
  const rules = []
  const selector = 'h1[data-role="title"],h2[data-role="title"],[data-role="title"]'
  if (tokens['--cas-title-color']) rules.push(`${selector}{color:var(--cas-title-color);}`)
  if (tokens['--cas-title-size']) rules.push(`${selector}{font-size:var(--cas-title-size);}`)
  if (!rules.length) return html
  const block = `<style id="cas-param-overrides">\n${rules.join('\n')}\n</style>`
  const existing = /<style id="cas-param-overrides">[\s\S]*?<\/style>/
  if (existing.test(html)) return html.replace(existing, block)
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, block + '\n</head>')
  return html.replace(/<body([^>]*)>/i, `<body$1>\n${block}`)
}

/** 读取并修改 ACTIVITY_DATA（平衡括号扫描，尊重字符串）。 */
export function mutateActivityData(html, mutator) {
  const anchor = html.search(/ACTIVITY_DATA\s*=\s*\{/)
  if (anchor === -1) return { html, changed: false }
  const start = html.indexOf('{', anchor)
  let depth = 0
  let inString = null
  let end = -1
  for (let i = start; i < html.length; i++) {
    const ch = html[i]
    if (inString) {
      if (ch === '\\') { i++; continue }
      if (ch === inString) inString = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') { inString = ch; continue }
    if (ch === '{') depth++
    else if (ch === '}') { depth--; if (depth === 0) { end = i; break } }
  }
  if (end === -1) return { html, changed: false }
  const literal = html.slice(start, end + 1)
  let data
  try { data = JSON.parse(literal) } catch { return { html, changed: false } }
  const next = mutator(data)
  if (!next) return { html, changed: false }
  return { html: html.slice(0, start) + JSON.stringify(next, null, 2) + html.slice(end + 1), changed: true }
}

/**
 * 尝试程序化修改。返回 {handled, summary, configPatch, html, conflicts, tokens}。
 * handled=false 时交给模型（P11）。
 */
export function tryProgrammaticModify(project, instruction, currentHtml) {
  const text = String(instruction || '').trim()
  if (!text) return { handled: false }
  const patch = []
  const tokens = {}
  const notes = []
  const conflicts = []
  let html = currentHtml || null
  let dataChanged = false
  // 元素级覆盖在同一份工作副本上累积，避免后一条补丁覆盖前一条
  const elements = Object.assign({}, project.design.typography.elements)
  const titleEl = Object.assign({}, elements.title)
  let titleTouched = false

  const lockConflict = (group, label) => {
    if (isLocked(project, group)) conflicts.push({ path: label, reason: `「${group}」已锁定，请先解除锁定再修改` })
  }

  // 标题字号：只检查「标题」与数字之间的片段是否谈颜色，避免误拦组合指令
  let titleSizeValue = null
  const sizeWithUnit = text.match(/(?:主?标题)([^，。；,;]{0,12}?)(\d{2,3})\s*(?:px|像素)/)
  if (sizeWithUnit && !/颜色|色/.test(sizeWithUnit[1])) titleSizeValue = Number(sizeWithUnit[2])
  if (titleSizeValue == null) {
    const sizeWord = text.match(/(?:主?标题)(?:的)?(?:字号|大小|字体大小)(?:改成|改为|设为|调整为|变成|是)?[^，。；,;0-9]{0,4}(\d{2,3})/)
    if (sizeWord) titleSizeValue = Number(sizeWord[1])
  }
  if (titleSizeValue != null && titleSizeValue >= 12 && titleSizeValue <= 200) {
    lockConflict('typography', 'design.typography.elements.title')
    titleEl.size = titleSizeValue
    titleTouched = true
    tokens['--cas-title-size'] = `${titleSizeValue}px`
    notes.push(`主标题字号 → ${titleSizeValue}px`)
  }

  // 标题颜色
  const titleColorSeg = text.match(/(?:主?标题)[^，。；,;]{0,16}?(红色|蓝色|浅蓝色|绿色|黄色|橙色|紫色|粉色|黑色|白色|灰色|金色|#[0-9a-fA-F]{3,6})/)
  if (titleColorSeg) {
    const color = colorFrom(titleColorSeg[1])
    if (color) {
      lockConflict('typography', 'design.typography.elements.title.color')
      titleEl.color = color
      titleTouched = true
      tokens['--cas-title-color'] = color
      notes.push(`主标题颜色 → ${color}`)
    }
  }
  if (titleTouched) {
    elements.title = titleEl
    patch.push({ path: 'design.typography.elements', value: elements })
  }

  // 背景颜色
  const bgSeg = text.match(/背景(?:颜色|色)?(?:改成|改为|换成|设为|调整为|变成|用)?[^，。；,;]{0,10}?(浅蓝色|浅蓝色|红色|蓝色|深蓝|浅蓝|天蓝|绿色|浅绿|黄色|橙色|紫色|粉色|黑色|白色|灰色|金色|棕色|青色|米色|米白|深色|浅色|#[0-9a-fA-F]{3,6})/)
  if (bgSeg) {
    const color = colorFrom(bgSeg[1])
    if (color) {
      lockConflict('background', 'design.background')
      patch.push({ path: 'design.background', value: Object.assign({}, project.design.background, { type: 'solid', settings: Object.assign({}, project.design.background.settings, { color }) }) })
      tokens['--cas-bg'] = color
      notes.push(`背景颜色 → ${color}`)
    }
  }

  // 主色/主题色
  const primarySeg = text.match(/(?:主色|主题色|强调色)(?:改成|改为|换成|设为|调整为|变成|用)?[^，。；,;]{0,8}?(#[0-9a-fA-F]{3,6}|红色|蓝色|绿色|黄色|橙色|紫色|粉色|黑色|白色|金色|青色)/)
  if (primarySeg) {
    const color = colorFrom(primarySeg[1])
    if (color) {
      lockConflict('colors', 'design.colors.customColors.primary')
      patch.push({ path: 'design.colors.customColors', value: Object.assign({}, project.design.colors.customColors, { primary: color }) })
      patch.push({ path: 'design.colors.mode', value: 'custom' })
      tokens['--cas-primary'] = color
      notes.push(`主色 → ${color}`)
    }
  }

  // 音量
  const volume = text.match(/(?:主?音量)(?:调到|改为|设为|调整为|变成)?[^0-9]{0,6}(\d{1,3})\s*%/)
  if (volume) {
    const v = Math.min(100, Math.max(0, Number(volume[1]))) / 100
    lockConflict('audio', 'design.audio.masterVolume')
    patch.push({ path: 'design.audio.masterVolume', value: v })
    notes.push(`主音量 → ${Math.round(v * 100)}%`)
  }

  // 静音 / 声音开关
  if (/静音|关闭声音|关掉声音|不要声音|(关闭|关掉|取消)[^，。；,;]{0,6}声音/.test(text)) {
    lockConflict('audio', 'design.audio.enabled')
    patch.push({ path: 'design.audio.enabled', value: false })
    notes.push('声音 → 关闭')
  } else if (/打开声音|开启声音|恢复声音/.test(text)) {
    lockConflict('audio', 'design.audio.enabled')
    patch.push({ path: 'design.audio.enabled', value: true })
    notes.push('声音 → 开启')
  }

  // 动效开关与速度
  if (/关闭动效|关掉动效|不要动效|取消动效|无动效/.test(text)) {
    lockConflict('animation', 'design.animation.enabled')
    patch.push({ path: 'design.animation.enabled', value: false })
    notes.push('动效 → 关闭')
  } else if (/打开动效|开启动效|恢复动效/.test(text)) {
    lockConflict('animation', 'design.animation.enabled')
    patch.push({ path: 'design.animation.enabled', value: true })
    notes.push('动效 → 开启')
  }
  if (/动效|动画/.test(text)) {
    if (/快一点|加快|更快|快一些/.test(text)) {
      lockConflict('animation', 'design.animation.speed')
      patch.push({ path: 'design.animation.speed', value: 'fast' })
      notes.push('动效速度 → 快')
    } else if (/慢一点|减慢|更慢|慢一些/.test(text)) {
      lockConflict('animation', 'design.animation.speed')
      patch.push({ path: 'design.animation.speed', value: 'slow' })
      notes.push('动效速度 → 慢')
    }
  }

  // 活动时长
  const duration = text.match(/(?:时长|时间|限时)(?:改成|改为|设为|调整为|变成)?[^0-9]{0,6}(\d{1,4})\s*(分钟|秒|分)/)
  if (duration) {
    const seconds = duration[2] === '秒' ? Number(duration[1]) : Number(duration[1]) * 60
    if (seconds > 0 && seconds <= 7200) {
      lockConflict('rules', 'rules.duration')
      patch.push({ path: 'rules.duration', value: seconds })
      if (html) {
        const result = mutateActivityData(html, (data) => {
          let touched = false
          if (typeof data.duration === 'number') { data.duration = seconds; touched = true }
          if (data.rules && typeof data.rules.duration === 'number') { data.rules.duration = seconds; touched = true }
          if (data.timing && typeof data.timing.duration === 'number') { data.timing.duration = seconds; touched = true }
          if (!touched) { data.duration = seconds; touched = true }
          return data
        })
        html = result.html
        dataChanged = result.changed
      }
      notes.push(`活动时长 → ${seconds} 秒${dataChanged ? '（已同步作品数据）' : '（作品数据未同步，建议重新生成）'}`)
    }
  }

  if (!patch.length) return { handled: false }

  if (conflicts.length) {
    return { handled: true, summary: '', configPatch: [], html: null, conflicts, tokens: {} }
  }

  if (html && Object.keys(tokens).length) html = applyTokensToHtml(html, tokens)

  return {
    handled: true,
    summary: notes.join('；'),
    configPatch: patch,
    html,
    conflicts: [],
    tokens
  }
}

/** 把配置补丁同步进作品的 DesignTokens（对话修改后调用）。 */
export function syncTokensFromConfig(project, html) {
  if (!html) return html
  const tokens = {}
  const custom = project.design.colors.customColors || {}
  const palette = project.design.colors.palette || {}
  const map = { primary: '--cas-primary', secondary: '--cas-secondary', accent: '--cas-accent', background: '--cas-bg', surface: '--cas-surface', text: '--cas-text', correct: '--cas-correct', incorrect: '--cas-incorrect' }
  for (const [key, token] of Object.entries(map)) {
    const value = custom[key] || palette[key]
    if (typeof value === 'string' && value) tokens[token] = value
  }
  const elements = project.design.typography.elements || {}
  const sizeMap = { title: '--cas-title-size', subtitle: '--cas-subtitle-size', body: '--cas-body-size', question: '--cas-question-size', option: '--cas-option-size', button: '--cas-button-size', timer: '--cas-timer-size', score: '--cas-score-size' }
  for (const [key, token] of Object.entries(sizeMap)) {
    const size = elements[key]?.size
    if (Number.isFinite(Number(size)) && size !== '') tokens[token] = `${Number(size)}px`
    const color = elements[key]?.color
    if (key === 'title' && typeof color === 'string' && color) tokens['--cas-title-color'] = color
  }
  if (project.design.background.type === 'solid' && project.design.background.settings?.color) {
    tokens['--cas-bg'] = project.design.background.settings.color
  }
  return applyTokensToHtml(html, tokens)
}

export { applyConfigPatch }
