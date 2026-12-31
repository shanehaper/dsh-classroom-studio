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
