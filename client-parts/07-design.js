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