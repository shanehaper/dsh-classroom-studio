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
