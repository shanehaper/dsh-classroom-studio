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