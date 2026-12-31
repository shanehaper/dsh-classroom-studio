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
