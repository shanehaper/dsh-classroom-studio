// schema.js — 统一结构化项目数据（Single Source of Truth）。
// 类型检查、默认值填充、数据验证、锁定保护、版本迁移都在这里完成。

export const SCHEMA_VERSION = '1.0.0'

const now = () => new Date().toISOString()
const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

function str(value, limit = 20000) {
  return typeof value === 'string' ? value.slice(0, limit) : ''
}
function num(value, fallback = null) {
  if (value === null || value === undefined || value === '') return fallback
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function arr(value, limit = 500) {
  return Array.isArray(value) ? value.slice(0, limit) : []
}
function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}
function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}

export function emptyKnowledgeItem(raw = {}) {
  const value = obj(raw)
  return {
    id: str(value.id, 64) || uid('k'),
    text: str(value.text, 4000),
    note: str(value.note, 2000)
  }
}

export function emptyProject(raw = {}) {
  const value = obj(raw)
  const stamp = now()
  const knowledge = obj(value.knowledge)
  const organization = obj(value.organization)
  const rules = obj(value.rules)
  const design = obj(value.design)
  const canvas = obj(design.canvas)
  const layout = obj(design.layout)
  const typography = obj(design.typography)
  const colors = obj(design.colors)
  const background = obj(design.background)
  const animation = obj(design.animation)
  const audio = obj(design.audio)
  const style = obj(design.style)
  const generation = obj(value.generation)
  const model = obj(value.model)
  const project = obj(value.project)

  return {
    schemaVersion: SCHEMA_VERSION,
    project: {
      id: str(project.id, 64) || uid('p'),
      name: str(project.name, 200) || '未命名课堂活动',
      createdAt: str(project.createdAt, 40) || stamp,
      updatedAt: str(project.updatedAt, 40) || stamp,
      version: num(project.version, 1)
    },
    knowledge: {
      unit: str(knowledge.unit, 200),
      topic: str(knowledge.topic, 200),
      grade: str(knowledge.grade, 80),
      objectives: str(knowledge.objectives, 8000),
      contents: arr(knowledge.contents, 500).map(emptyKnowledgeItem)
    },
    organization: {
      participationMode: str(organization.participationMode, 40),
      activityType: str(organization.activityType, 60),
      interactionMethods: arr(organization.interactionMethods, 20).map(v => str(v, 40)).filter(Boolean),
      customDescription: str(organization.customDescription, 8000)
    },
    rules: {
      mode: pick(rules.mode, ['smart', 'manual'], 'smart'),
      duration: num(rules.duration),
      timerMode: pick(rules.timerMode, ['auto', 'countdown', 'countup', 'none'], 'auto'),
      participants: num(rules.participants),
      groupCount: num(rules.groupCount),
      rounds: num(rules.rounds),
      questionCount: num(rules.questionCount),
      questionOrder: pick(rules.questionOrder, ['auto', 'sequential', 'random'], 'auto'),
      attempts: num(rules.attempts),
      errorHandling: pick(rules.errorHandling, ['auto', 'retry', 'reveal', 'skip'], 'auto'),
      scoring: obj(rules.scoring),
      winCondition: str(rules.winCondition, 2000),
      endCondition: str(rules.endCondition, 2000),
      comboBonus: num(rules.comboBonus),
      difficultyChange: pick(rules.difficultyChange, ['auto', 'none', 'increase', 'decrease'], 'auto'),
      customRules: str(rules.customRules, 8000)
    },
    feedback: {
      mode: pick(obj(value.feedback).mode, ['adaptive', 'custom'], 'adaptive'),
      enabled: arr(obj(value.feedback).enabled, 40).map(v => str(v, 40)).filter(Boolean),
      custom: obj(obj(value.feedback).custom)
    },
    teacherControls: {
      mode: pick(obj(value.teacherControls).mode, ['adaptive', 'custom'], 'adaptive'),
      enabledControls: arr(obj(value.teacherControls).enabledControls, 40).map(v => str(v, 40)).filter(Boolean),
      placement: pick(obj(value.teacherControls).placement, ['auto', 'top', 'bottom', 'floating', 'collapsed'], 'auto')
    },
    design: {
      canvas: {
        aspectRatio: str(canvas.aspectRatio, 20) || '16:9',
        width: num(canvas.width, 1920),
        height: num(canvas.height, 1080),
        responsive: canvas.responsive !== false,
        safeMargin: num(canvas.safeMargin, 48),
        background: str(canvas.background, 200)
      },
      layout: {
        type: str(layout.type, 40) || 'auto',
        description: str(layout.description, 4000)
      },
      typography: {
        globalFont: str(typography.globalFont, 40) || 'auto',
        customFontStack: str(typography.customFontStack, 400),
        sizePreset: str(typography.sizePreset, 20) || 'auto',
        weight: str(typography.weight, 20) || 'auto',
        elements: obj(typography.elements)
      },
      colors: {
        mode: pick(colors.mode, ['auto', 'palette', 'custom', 'reference'], 'auto'),
        paletteId: str(colors.paletteId, 40),
        palette: obj(colors.palette),
        customColors: obj(colors.customColors)
      },
      background: {
        type: pick(background.type, ['auto', 'solid', 'gradient', 'image', 'pattern', 'texture', 'scene', 'dynamic'], 'auto'),
        assetId: str(background.assetId, 64) || null,
        settings: obj(background.settings),
        description: str(background.description, 2000)
      },
      animation: {
        enabled: animation.enabled !== false,
        preset: str(animation.preset, 40) || 'auto',
        intensity: pick(animation.intensity, ['low', 'medium', 'high'], 'medium'),
        speed: pick(animation.speed, ['slow', 'normal', 'fast'], 'normal'),
        effects: arr(animation.effects, 30).map(v => str(v, 40)).filter(Boolean),
        description: str(animation.description, 4000),
        reducedMotion: pick(animation.reducedMotion, ['system', 'on', 'off'], 'system')
      },
      audio: {
        enabled: audio.enabled !== false,
        masterVolume: num(audio.masterVolume, 0.7),
        bgm: Object.assign({ enabled: false, volume: 0.2, assetId: null, style: 'none', loop: true, fadeIn: true }, obj(audio.bgm)),
        uiSound: Object.assign({ enabled: true, volume: 0.4 }, obj(audio.uiSound)),
        feedbackSound: Object.assign({ enabled: true, volume: 0.6 }, obj(audio.feedbackSound)),
        speech: Object.assign({ enabled: false, language: 'auto', rate: 1, pitch: 1, volume: 1, items: [] }, obj(audio.speech)),
        bindings: arr(audio.bindings, 100),
        description: str(audio.description, 4000)
      },
      style: {
        primaryStyle: str(style.primaryStyle, 20) || 'auto',
        secondaryStyles: arr(style.secondaryStyles, 5).map(v => str(v, 20)).filter(Boolean),
        styleWeights: obj(style.styleWeights),
        keywords: arr(style.keywords, 40).map(v => str(v, 60)).filter(Boolean),
        description: str(style.description, 8000),
        negativeConstraints: arr(style.negativeConstraints, 40).map(v => str(v, 120)).filter(Boolean),
        favoriteStyles: arr(style.favoriteStyles, 60).map(v => str(v, 20)).filter(Boolean)
      },
      references: arr(design.references, 20).map(normalizeReference),
      locks: arr(design.locks, 20).map(v => str(v, 40)).filter(Boolean)
    },
    additionalRequirements: {
      teaching: str(obj(value.additionalRequirements).teaching ?? (typeof value.additionalRequirements === 'string' ? value.additionalRequirements : ''), 8000),
      interaction: str(obj(value.additionalRequirements).interaction, 8000),
      visual: str(obj(value.additionalRequirements).visual, 8000),
      device: str(obj(value.additionalRequirements).device, 4000),
      forbidden: str(obj(value.additionalRequirements).forbidden, 4000),
      notes: str(obj(value.additionalRequirements).notes, 8000)
    },
    assets: arr(value.assets, 200).map(normalizeAssetMeta),
    generation: {
      mode: pick(generation.mode, ['smart', 'fast', 'standard', 'deep'], 'smart'),
      runtimeMode: pick(generation.runtimeMode, ['offline', 'online'], 'offline'),
      previewPlanFirst: generation.previewPlanFirst === true,
      autoValidate: generation.autoValidate !== false,
      autoRepair: generation.autoRepair !== false,
      maxRepairAttempts: Math.min(Math.max(num(generation.maxRepairAttempts, 3), 0), 5)
    },
    model: {
      provider: str(model.provider, 60) || 'inherit',
      modelId: str(model.modelId, 120) || null
    },
    fieldMetadata: obj(value.fieldMetadata),
    revision: num(value.revision, 1),
    // 作品与版本：versions[0] 为当前有效版本。
    versions: arr(value.versions, 30).map(normalizeVersion),
    chat: arr(value.chat, 100).map(m => ({ role: pick(m.role, ['user', 'assistant'], 'user'), text: str(m.text, 20000), at: str(m.at, 40) || stamp }))
  }
}

export function normalizeReference(raw = {}) {
  const value = obj(raw)
  return {
    id: str(value.id, 64) || uid('ref'),
    name: str(value.name, 200),
    assetId: str(value.assetId, 64),
    kind: pick(value.kind, ['image', 'pptx', 'pdf', 'html', 'web', 'history', 'template'], 'image'),
    page: num(value.page),
    scopes: arr(value.scopes, 20).map(v => str(v, 40)).filter(Boolean),
    strength: Math.min(Math.max(num(value.strength, 50), 0), 100),
    priority: num(value.priority, 1),
    regions: arr(value.regions, 10).map(r => ({
      id: str(r.id, 64) || uid('rg'),
      x: num(r.x, 0), y: num(r.y, 0), w: num(r.w, 0), h: num(r.h, 0),
      purpose: str(r.purpose, 60)
    })),
    mode: str(value.mode, 40) || 'auto',
    note: str(value.note, 2000),
    analysis: obj(value.analysis)
  }
}

export function normalizeAssetMeta(raw = {}) {
  const value = obj(raw)
  return {
    id: str(value.id, 64) || uid('a'),
    name: str(value.name, 200),
    kind: pick(value.kind, ['image', 'audio', 'font', 'svg', 'reference', 'document'], 'image'),
    mime: str(value.mime, 100),
    bytes: num(value.bytes, 0),
    file: str(value.file, 300),
    createdAt: str(value.createdAt, 40) || now()
  }
}

export function normalizeVersion(raw = {}) {
  const value = obj(raw)
  return {
    id: str(value.id, 64) || uid('v'),
    label: str(value.label, 200),
    summary: str(value.summary, 2000),
    html: str(value.html, 4 * 1024 * 1024),
    config: obj(value.config),
    model: str(value.model, 160),
    validation: obj(value.validation),
    createdAt: str(value.createdAt, 40) || now()
  }
}

export function emptyState(raw = {}) {
  const value = obj(raw)
  return {
    revision: Number.isInteger(value.revision) && value.revision >= 0 ? value.revision : 0,
    projects: arr(value.projects, 200).map(emptyProject),
    templates: arr(value.templates, 100).map(t => ({
      id: str(obj(t).id, 64) || uid('t'),
      name: str(obj(t).name, 200),
      kind: pick(obj(t).kind, ['activity', 'style', 'organization', 'layout'], 'activity'),
      favorite: obj(t).favorite === true,
      snapshot: emptyProject(obj(t).snapshot),
      createdAt: str(obj(t).createdAt, 40) || now()
    })),
    settings: Object.assign({
      modelProvider: 'inherit',
      modelId: '',
      generationMode: 'smart',
      autoSave: true,
      previewDevice: '1920x1080'
    }, obj(value.settings))
  }
}

// ── 锁定与参数来源 ──────────────────────────────────────────────────────────

export function isLocked(project, group) {
  const locks = project.design.locks || []
  return locks.includes('all') || locks.includes(group)
}

/** 记录一次字段修改的来源（manual / ai / reference / template / default）。 */
export function markField(project, path, source) {
  project.fieldMetadata = project.fieldMetadata || {}
  project.fieldMetadata[path] = { source, locked: isLocked(project, lockGroupFor(path)), updatedAt: now(), revision: project.revision }
}

export function lockGroupFor(path) {
  if (path.startsWith('knowledge')) return 'knowledge'
  if (path.startsWith('rules') || path.startsWith('organization') || path.startsWith('feedback') || path.startsWith('teacherControls')) return 'rules'
  if (path.startsWith('design.layout')) return 'layout'
  if (path.startsWith('design.typography')) return 'typography'
  if (path.startsWith('design.colors')) return 'colors'
  if (path.startsWith('design.background')) return 'background'
  if (path.startsWith('design.animation')) return 'animation'
  if (path.startsWith('design.audio')) return 'audio'
  if (path.startsWith('design.style') || path.startsWith('design.canvas')) return 'style'
  return null
}

/**
 * 应用一个参数补丁：[{path, value}]。
 * 锁定字段拒绝隐式覆盖；返回 {applied, rejected}。
 */
export function applyConfigPatch(project, patch, { source = 'manual', unlock = [] } = {}) {
  const applied = []
  const rejected = []
  for (const entry of arr(patch, 200)) {
    const path = str(obj(entry).path, 200)
    if (!path || !/^[a-zA-Z][\w.]*(\[\d+\])?$/.test(path)) { rejected.push({ path, reason: '非法路径' }); continue }
    const group = lockGroupFor(path)
    if (group && isLocked(project, group) && !unlock.includes(group) && !unlock.includes('all') && source !== 'manual-unlock') {
      rejected.push({ path, reason: `「${group}」已锁定，需先解除锁定` })
      continue
    }
    if (setPath(project, path, entry.value)) {
      applied.push(path)
      markField(project, path, source)
    } else {
      rejected.push({ path, reason: '路径不存在' })
    }
  }
  return { applied, rejected }
}

const OPEN_DICT_PARENTS = new Set([
  'design.typography.elements', 'design.colors.customColors', 'design.colors.palette',
  'design.background.settings', 'rules.scoring', 'feedback.custom'
])

export function setPath(root, path, value) {
  const parts = path.split('.')
  let node = root
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]
    if (node[key] === undefined || node[key] === null || typeof node[key] !== 'object') {
      const curPath = parts.slice(0, i).join('.')
      if (OPEN_DICT_PARENTS.has(curPath)) node[key] = {}
      else return false
    }
    node = node[key]
  }
  const last = parts[parts.length - 1]
  if (!(last in node)) {
    const parentPath = parts.slice(0, -1).join('.')
    if (!OPEN_DICT_PARENTS.has(parentPath) && !parentPath.startsWith('design.typography.elements.')) return false
  }
  node[last] = value
  return true
}

export function getPath(root, path) {
  return path.split('.').reduce((node, key) => (node == null ? undefined : node[key]), root)
}

/** 配置摘要：生成前展示给教师确认。 */
export function summarizeProject(project) {
  const k = project.knowledge
  const o = project.organization
  const d = project.design
  const lines = [
    `课题：${k.topic || '（未填）'}｜年级：${k.grade || '（未填）'}｜单元：${k.unit || '（未填）'}`,
    `知识点：${k.contents.length} 条｜教学目标：${k.objectives.trim() ? k.objectives.trim().length + ' 字' : '（未填）'}`,
    `组织形式：${o.participationMode || '（未选）'}｜活动类型：${o.activityType || '（未选）'}｜交互：${o.interactionMethods.join('、') || '（未选）'}`,
    `画布：${d.canvas.aspectRatio} ${d.canvas.width}×${d.canvas.height}｜布局：${d.layout.type}｜字号：${d.typography.sizePreset}`,
    `风格：${d.style.primaryStyle}｜配色：${d.colors.mode}${d.colors.paletteId ? '·' + d.colors.paletteId : ''}｜动效：${d.animation.enabled ? d.animation.preset : '关闭'}｜声音：${d.audio.enabled ? '开' : '关'}`,
    `锁定：${d.locks.length ? d.locks.join('、') : '无'}｜参考：${d.references.length} 张｜生成模式：${project.generation.mode}`
  ]
  return lines.join('\n')
}

export { uid, now }
