// ── 通用控件 ────────────────────────────────────────────────────────────────
function Field(props) {
  return h('label', { className: 'cas-field' },
    h('span', { className: 'cas-label' }, props.label, props.right || null),
    props.children,
    props.hint ? h('span', { className: 'cas-hint', style: { margin: 0 } }, props.hint) : null)
}

function Input(props) {
  return h('input', {
    className: 'cas-input' + (props.className ? ' ' + props.className : ''),
    value: props.value == null ? '' : props.value,
    placeholder: props.placeholder,
    type: props.type || 'text',
    list: props.list,
    disabled: props.disabled,
    onChange: function (e) { props.onChange(e.target.value) },
    spellCheck: false
  })
}

function Textarea(props) {
  return h('textarea', {
    className: 'cas-textarea',
    value: props.value == null ? '' : props.value,
    placeholder: props.placeholder,
    rows: props.rows || 4,
    disabled: props.disabled,
    onChange: function (e) { props.onChange(e.target.value) },
    spellCheck: false
  })
}

function Select(props) {
  return h('select', {
    className: 'cas-select',
    value: props.value == null ? '' : props.value,
    disabled: props.disabled,
    onChange: function (e) { props.onChange(e.target.value) }
  }, (props.options || []).map(function (opt) {
    return h('option', { key: opt.id != null ? opt.id : opt, value: opt.id != null ? opt.id : opt }, opt.name != null ? opt.name : opt)
  }))
}

function Switch(props) {
  return h('button', {
    type: 'button',
    className: 'cas-switch',
    role: 'switch',
    'aria-checked': props.checked ? 'true' : 'false',
    'aria-label': props.label || '开关',
    disabled: props.disabled,
    onClick: function () { props.onChange(!props.checked) }
  })
}

function SwitchRow(props) {
  return h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 10 } },
    h('span', { style: { fontSize: 13 } }, props.label),
    h(Switch, { checked: props.checked, onChange: props.onChange, label: props.label }))
}

function Slider(props) {
  return h('div', { className: 'cas-row', style: { gap: 8 } },
    h('input', {
      type: 'range', className: 'cas-slider',
      min: props.min == null ? 0 : props.min,
      max: props.max == null ? 100 : props.max,
      step: props.step == null ? 1 : props.step,
      value: props.value == null ? 0 : props.value,
      disabled: props.disabled,
      onChange: function (e) { props.onChange(Number(e.target.value)) },
      style: { flex: 1 }
    }),
    h('span', { style: { fontSize: 12, color: 'var(--cas-text-2)', minWidth: 44, textAlign: 'right' } },
      props.format ? props.format(props.value) : props.value))
}

function Tags(props) {
  var values = Array.isArray(props.value) ? props.value : []
  return h('div', { className: 'cas-tags' }, (props.options || []).map(function (opt) {
    var id = opt.id != null ? opt.id : opt
    var name = opt.name != null ? opt.name : opt
    var on = values.indexOf(id) >= 0
    return h('button', {
      key: id, type: 'button', className: 'cas-tag',
      'data-on': on ? '1' : '0', 'data-tint': props.tint,
      onClick: function () {
        if (props.multi === false) { props.onChange(on ? [] : [id]); return }
        props.onChange(on ? values.filter(function (v) { return v !== id }) : values.concat([id]))
      }
    }, name)
  }))
}

function Cards(props) {
  return h('div', { className: 'cas-cards', style: props.style }, (props.options || []).map(function (opt) {
    var on = props.value === opt.id
    return h('button', {
      key: opt.id, type: 'button', className: 'cas-card', 'data-on': on ? '1' : '0',
      onClick: function () { props.onChange(opt.id) }
    },
      props.render ? props.render(opt, on) : null,
      h('div', { className: 'cas-card-name' }, opt.name),
      opt.hint ? h('div', { className: 'cas-card-hint' }, opt.hint) : null)
  }))
}

function Group(props) {
  var open = props.open !== false
  return h('section', { className: 'cas-group', 'data-open': open ? '1' : '0' },
    h('div', {
      className: 'cas-group-head',
      onClick: function () { if (props.onToggle) props.onToggle(!open) }
    },
      h('span', { className: 'cas-caret' }, '▶'),
      h('span', null, props.title),
      props.right ? h('span', { onClick: function (e) { e.stopPropagation() }, style: { marginLeft: 8, display: 'inline-flex' } }, props.right) : null),
    open ? h('div', { className: 'cas-group-body' }, props.children) : null)
}

function Modal(props) {
  var panelRef = React.useRef(null)
  var restoreRef = React.useRef(null)
  React.useEffect(function () {
    restoreRef.current = document.activeElement
    var panel = panelRef.current
    function focusables() {
      if (!panel) return []
      return Array.prototype.filter.call(
        panel.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'),
        function (el) { return !el.disabled && el.offsetParent !== null }
      )
    }
    var first = focusables()[0]
    if (first) first.focus()
    function onKey(e) {
      if (e.key === 'Escape') { props.onClose(); return }
      if (e.key === 'Tab') {
        var f = focusables()
        if (!f.length) return
        var idx = f.indexOf(document.activeElement)
        if (e.shiftKey && idx <= 0) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && idx === f.length - 1) { e.preventDefault(); f[0].focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return function () {
      document.removeEventListener('keydown', onKey)
      if (restoreRef.current && restoreRef.current.focus) restoreRef.current.focus()
    }
  }, [props.onClose])
  return h('div', {
    className: 'cas-modal-backdrop',
    onClick: function (e) { if (e.target === e.currentTarget) props.onClose() }
  },
    h('div', { className: 'cas-modal', ref: panelRef, role: 'dialog', 'aria-modal': 'true', 'aria-label': props.title },
      h('div', { className: 'cas-modal-head' },
        h('span', { style: { flex: 1 } }, props.title),
        h('button', { className: 'cas-btn icon', onClick: props.onClose, 'aria-label': '关闭' }, '×')),
      h('div', { className: 'cas-modal-body' }, props.children),
      props.foot ? h('div', { className: 'cas-modal-foot' }, props.foot) : null))
}

function ColorField(props) {
  var value = props.value || ''
  return h('div', { className: 'cas-color-field' },
    h('input', {
      type: 'color',
      value: /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#2563EB',
      onChange: function (e) { props.onChange(e.target.value.toUpperCase()) },
      'aria-label': props.label || '选择颜色'
    }),
    h('input', {
      type: 'text', className: 'cas-input', value: value,
      placeholder: '#2563EB',
      onChange: function (e) { props.onChange(e.target.value) },
      spellCheck: false
    }))
}

function LockButton(props) {
  return h('button', {
    type: 'button', className: 'cas-lock', 'data-on': props.locked ? '1' : '0',
    title: props.locked ? '已锁定：AI 与参考解析不会覆盖。点击解除' : '点击锁定：保护这组参数不被隐式覆盖',
    onClick: function () { props.onToggle(!props.locked) }
  }, h(Icon, { name: props.locked ? 'lock' : 'unlock', size: 12 }), props.locked ? ' 已锁定' : ' 未锁定')
}

var STATUS_LABEL = {
  'passed-static': '静态通过', 'passed-program': '程序验证', 'needs-runtime': '需运行验证',
  'needs-teacher': '需教师确认', failed: '未通过', unverified: '未验证'
}
var STATUS_TONE = {
  'passed-static': 'ok', 'passed-program': 'ok', 'needs-runtime': 'warn',
  'needs-teacher': 'warn', failed: 'err', unverified: ''
}
function StatusBadge(props) {
  return h('span', { className: 'cas-badge', 'data-tone': STATUS_TONE[props.status] || '' },
    STATUS_LABEL[props.status] || props.status)
}

function Empty(props) {
  return h('div', { className: 'cas-empty' }, props.children || '暂无内容')
}

// 布局缩略图（纯 CSS 示意）
var LAYOUT_THUMBS = {
  auto: [[8, 8, 84, 14], [8, 30, 40, 60], [52, 30, 40, 60]],
  'top-bottom': [[8, 6, 84, 16], [8, 28, 84, 40], [8, 74, 84, 18]],
  'left-right': [[6, 8, 42, 84], [52, 8, 42, 84]],
  symmetric: [[4, 8, 42, 84], [54, 8, 42, 84], [47, 30, 6, 40]],
  center: [[30, 20, 40, 60], [6, 8, 18, 12], [76, 8, 18, 12], [6, 80, 18, 12], [76, 80, 18, 12]],
  grid: [[6, 6, 27, 40], [37, 6, 27, 40], [68, 6, 27, 40], [6, 52, 27, 40], [37, 52, 27, 40], [68, 52, 27, 40]],
  zones: [[4, 6, 30, 88], [36, 6, 30, 88], [68, 6, 28, 88]],
  immersive: [[0, 0, 100, 100], [30, 70, 40, 16]],
  custom: [[8, 8, 84, 84]]
}
function LayoutThumb(props) {
  var blocks = LAYOUT_THUMBS[props.id] || LAYOUT_THUMBS.auto
  return h('div', { className: 'cas-layout-thumb' }, blocks.map(function (b, i) {
    return h('i', { key: i, style: { left: b[0] + '%', top: b[1] + '%', width: b[2] + '%', height: b[3] + '%' } })
  }))
}

// 风格缩略图：用风格真实配置渲染
function StyleThumb(props) {
  var s = props.style
  var colors = s.primaryColors || ['#2563EB', '#60A5FA', '#EFF6FF']
  var bg = colors[2] || '#fff'
  var bgStyle = { background: bg }
  if (s.background && s.background.type === 'gradient') bgStyle.background = 'linear-gradient(135deg,' + colors[2] + ',' + colors[0] + '33)'
  if (s.background && (s.background.type === 'pattern' || s.background.type === 'texture')) {
    bgStyle.backgroundImage = 'repeating-linear-gradient(0deg, transparent 0 7px, ' + colors[0] + '18 7px 8px)'
  }
  var radius = (s.componentStyle && s.componentStyle.radius) || 8
  return h('div', { className: 'cas-style-thumb', style: bgStyle },
    h('div', { style: { position: 'absolute', left: '10%', top: '14%', width: '52%', height: 10, borderRadius: Math.min(radius, 6), background: colors[0], opacity: .9 } }),
    h('div', { style: { position: 'absolute', left: '10%', top: '42%', width: '36%', height: 26, borderRadius: Math.min(radius, 12), background: colors[1], opacity: .75 } }),
    h('div', { style: { position: 'absolute', left: '52%', top: '42%', width: '36%', height: 26, borderRadius: Math.min(radius, 12), background: colors[0], opacity: .35 } }),
    h('div', { style: { position: 'absolute', right: '8%', top: '10%', width: 12, height: 12, borderRadius: '50%', background: colors[1] } }))
}
