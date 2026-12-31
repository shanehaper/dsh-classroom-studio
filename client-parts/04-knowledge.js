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
