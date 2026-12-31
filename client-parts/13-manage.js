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
