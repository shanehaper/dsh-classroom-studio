// ── Module 02 组织形式（三层结构＋参数联动） ────────────────────────────────
function OrganizationPane(props) {
  var project = props.project
  var P = props.presets
  var o = project.organization
  var _cat = React.useState(''); var activeCat = _cat[0]; var setCat = _cat[1]

  function setO(change) { props.onChange({ organization: Object.assign({}, o, change) }) }

  var categories = P.activityCategories || []
  var currentCat = categories.find(function (c) { return c.id === activeCat })
    || categories.find(function (c) { return c.types.indexOf(o.activityType) >= 0 })
    || categories[0]

  // 参数联动推导（§9.4）
  var hints = []
  var warnings = []
  if (o.participationMode === 'pair-vs') {
    hints.push('双人对战：自动采用左右对称布局、独立操作区域与独立积分、同步计时、明确胜负条件。')
    if (o.interactionMethods.indexOf('拖拽') >= 0 || o.interactionMethods.indexOf('点击') >= 0) {
      hints.push('已选触控类交互：双方操作区将适配触屏，知识点配置保证公平。')
    }
    if (!o.interactionMethods.length) warnings.push('建议至少选择一种交互方式（点击 / 拖拽）。')
  }
  if (o.participationMode === 'group-vs' || o.participationMode === 'group-coop') {
    hints.push('小组模式：建议设置分组数量，布局采用多组分区。')
  }
  if (o.participationMode === 'demo') {
    hints.push('教师演示：控制栏以教师操作为主，不强制计分与胜负。')
  }
  if (o.participationMode === 'multi-device') {
    warnings.push('多终端互动依赖在线服务；离线导出时该能力不可用，会在作品中标注。')
  }
  if (o.interactionMethods.indexOf('语音输入') >= 0) {
    warnings.push('语音输入依赖浏览器识别能力与在线服务，不可用时自动降级为键盘输入。')
  }
  if (o.interactionMethods.indexOf('手写输入') >= 0) {
    warnings.push('手写输入需要触屏/手写板设备；将提供画布手写与键盘输入双通道。')
  }
  if (o.activityType === '拖拽分类' && o.interactionMethods.length && o.interactionMethods.indexOf('拖拽') < 0 && o.interactionMethods.indexOf('点击') < 0) {
    warnings.push('拖拽分类建议包含「拖拽」或「点击」交互，当前组合可能不易操作。')
  }
  if (o.activityType === '连线匹配' && o.interactionMethods.indexOf('连线') < 0 && o.interactionMethods.indexOf('点击') < 0) {
    warnings.push('连线匹配建议包含「连线」或「点击」交互。')
  }

  return h('div', null,
    h('p', { className: 'cas-hint' }, '三层选择：先定课堂组织形式，再选活动类型，最后勾选交互方式。未选的组合由 AI 智能适配。'),
    h(Field, { label: '第一层 · 课堂组织形式' },
      h(Cards, {
        options: P.participationModes, value: o.participationMode,
        onChange: function (v) { setO({ participationMode: v }) }
      })),
    o.participationMode === 'custom' ? h(Field, { label: '自定义组织形式描述' },
      h(Textarea, { value: o.customDescription, rows: 3, placeholder: '描述你的课堂组织方式…', onChange: function (v) { setO({ customDescription: v }) } })) : null,

    h(Field, { label: '第二层 · 课堂活动类型' },
      h('div', { className: 'cas-tags', style: { marginBottom: 8 } }, categories.map(function (c) {
        return h('button', {
          key: c.id, type: 'button', className: 'cas-tag',
          'data-on': currentCat && currentCat.id === c.id ? '1' : '0',
          onClick: function () { setCat(c.id) }
        }, c.name)
      })),
      currentCat ? h(Cards, {
        options: currentCat.types.map(function (t) { return { id: t, name: t } }),
        value: o.activityType,
        onChange: function (v) { setO({ activityType: v }) }
      }) : null),
    o.activityType === '自然语言描述活动机制' || (currentCat && currentCat.id === 'custom') ? h(Field, { label: '自定义活动机制描述' },
      h(Textarea, { value: o.customDescription, rows: 3, placeholder: '用自然语言描述活动玩法、流程与判定…', onChange: function (v) { setO({ customDescription: v }) } })) : null,

    h(Field, { label: '第三层 · 交互操作方式（可多选）' },
      h(Tags, { options: P.interactionMethods, value: o.interactionMethods, multi: true, onChange: function (v) { setO({ interactionMethods: v }) } })),

    hints.length || warnings.length ? h('div', { className: 'cas-group', 'data-open': '1', style: { marginTop: 4 } },
      h('div', { className: 'cas-group-body' },
        h('div', { className: 'cas-label', style: { marginBottom: 6 } }, '参数联动'),
        hints.map(function (t, i) { return h('p', { key: 'h' + i, className: 'cas-hint', style: { margin: '0 0 6px' } }, '✓ ' + t) }),
        warnings.map(function (t, i) { return h('p', { key: 'w' + i, className: 'cas-hint', style: { margin: '0 0 6px', color: 'var(--cas-warning)' } }, '⚠ ' + t) }))) : null)
}

// ── Module 03 活动规则（智能混合型） ────────────────────────────────────────
var QUIZ_TYPES = ['单选', '多选', '判断', '填空', '抢答', '速答', '知识擂台', '积分PK', '竞速比赛']
var ROUND_TYPES = ['闯关', '分组闯关', '接力挑战', '知识擂台', '迷宫']

function RulesPane(props) {
  var project = props.project
  var P = props.presets
  var r = project.rules
  var _adv = React.useState(false); var advOpen = _adv[0]; var setAdvOpen = _adv[1]
  var _fb = React.useState(false); var fbOpen = _fb[0]; var setFbOpen = _fb[1]
  var _tc = React.useState(false); var tcOpen = _tc[0]; var setTcOpen = _tc[1]

  function setR(change) { props.onChange({ rules: Object.assign({}, r, change) }) }
  function numOrNull(v) { return v === '' ? null : Number(v) }

  var type = project.organization.activityType
  var showQuestions = QUIZ_TYPES.indexOf(type) >= 0 || !type
  var showRounds = ROUND_TYPES.indexOf(type) >= 0

  return h('div', null,
    h('p', { className: 'cas-hint' }, '只填你想控制的规则，其余由 AI 按活动类型自动设计。已填参数不会被覆盖。'),
    h('div', { className: 'cas-grid2' },
      h(Field, { label: '活动时长（秒）' },
        h(Input, {
          type: 'number', value: r.duration == null ? '' : r.duration, placeholder: '留空由 AI 决定',
          onChange: function (v) { setR({ duration: numOrNull(v) }) }
        })),
      h(Field, { label: '计时方式' },
        h(Select, {
          value: r.timerMode,
          options: [
            { id: 'auto', name: 'AI 自动' }, { id: 'countdown', name: '倒计时' },
            { id: 'countup', name: '正计时' }, { id: 'none', name: '不计时' }
          ],
          onChange: function (v) { setR({ timerMode: v }) }
        })),
      h(Field, { label: '参与人数' },
        h(Input, {
          type: 'number', value: r.participants == null ? '' : r.participants, placeholder: '留空自动',
          onChange: function (v) { setR({ participants: numOrNull(v) }) }
        })),
      h(Field, { label: '分组数量' },
        h(Input, {
          type: 'number', value: r.groupCount == null ? '' : r.groupCount, placeholder: '留空自动',
          onChange: function (v) { setR({ groupCount: numOrNull(v) }) }
        }))
    ),
    h(Field, { label: '自定义规则描述' }, h(Textarea, { value: r.customRules, rows: 3, placeholder: '如：答错不扣分但冻结 3 秒；每队轮流派一人作答…', onChange: function (v) { setR({ customRules: v }) } })),

    h(Group, { title: '高级参数（按活动类型动态展示）', open: advOpen, onToggle: setAdvOpen },
      h('div', { className: 'cas-grid2' },
        showRounds ? h(Field, { label: '活动轮次' }, h(Input, { type: 'number', value: r.rounds == null ? '' : r.rounds, placeholder: '留空自动', onChange: function (v) { setR({ rounds: numOrNull(v) }) } })) : null,
        showQuestions ? h(Field, { label: '题目数量' }, h(Input, { type: 'number', value: r.questionCount == null ? '' : r.questionCount, placeholder: '留空自动', onChange: function (v) { setR({ questionCount: numOrNull(v) }) } })) : null,
        showQuestions ? h(Field, { label: '出题顺序' }, h(Select, { value: r.questionOrder, options: [{ id: 'auto', name: 'AI 自动' }, { id: 'sequential', name: '顺序' }, { id: 'random', name: '随机' }], onChange: function (v) { setR({ questionOrder: v }) } })) : null,
        h(Field, { label: '每题答题次数' }, h(Input, { type: 'number', value: r.attempts == null ? '' : r.attempts, placeholder: '留空自动', onChange: function (v) { setR({ attempts: numOrNull(v) }) } })),
        h(Field, { label: '错误处理' }, h(Select, { value: r.errorHandling, options: [{ id: 'auto', name: 'AI 自动' }, { id: 'retry', name: '可再次尝试' }, { id: 'reveal', name: '显示正确答案' }, { id: 'skip', name: '跳过' }], onChange: function (v) { setR({ errorHandling: v }) } })),
        h(Field, { label: '连击奖励（分）' }, h(Input, { type: 'number', value: r.comboBonus == null ? '' : r.comboBonus, placeholder: '留空自动', onChange: function (v) { setR({ comboBonus: numOrNull(v) }) } })),
        h(Field, { label: '难度变化' }, h(Select, { value: r.difficultyChange, options: [{ id: 'auto', name: 'AI 自动' }, { id: 'none', name: '不变' }, { id: 'increase', name: '递增' }, { id: 'decrease', name: '递减' }], onChange: function (v) { setR({ difficultyChange: v }) } }))),
      h(Field, { label: '计分规则（JSON 或文字）' }, h(Textarea, {
        value: typeof r.scoring === 'object' && Object.keys(r.scoring || {}).length ? JSON.stringify(r.scoring) : '',
        rows: 2, placeholder: '如 {"correct":10,"wrong":-2,"combo":5}；留空由 AI 设计',
        onChange: function (v) {
          if (!v.trim()) { setR({ scoring: {} }); return }
          try { setR({ scoring: JSON.parse(v) }) } catch (_) { setR({ scoring: { note: v } }) }
        }
      })),
      h(Field, { label: '胜负条件' }, h(Input, { value: r.winCondition, placeholder: '如：先完成全部匹配的一方获胜（非竞赛活动可留空）', onChange: function (v) { setR({ winCondition: v }) } })),
      h(Field, { label: '活动结束条件' }, h(Input, { value: r.endCondition, placeholder: '如：全部题目完成或时间结束', onChange: function (v) { setR({ endCondition: v }) } }))),

    h(Group, {
      title: '评价反馈（自适应）', open: fbOpen, onToggle: setFbOpen,
      right: h('span', { className: 'cas-badge' }, project.feedback.mode === 'adaptive' ? 'AI 按需选择' : '自定义')
    },
      h('div', { className: 'cas-row', style: { marginBottom: 10 } },
        h('span', { style: { fontSize: 13 } }, '由 AI 按活动类型自适应选择'),
        h(Switch, { checked: project.feedback.mode === 'adaptive', label: '自适应反馈', onChange: function (v) { props.onChange({ feedback: Object.assign({}, project.feedback, { mode: v ? 'adaptive' : 'custom' }) }) } })),
      project.feedback.mode === 'custom' ? h(Tags, {
        options: P.feedbackCapabilities, value: project.feedback.enabled, multi: true,
        onChange: function (v) { props.onChange({ feedback: Object.assign({}, project.feedback, { enabled: v }) }) }
      }) : h('p', { className: 'cas-hint', style: { margin: 0 } }, '正误反馈、积分、庆祝、错题回顾等能力按需调用，不会把全部功能塞进每个活动。')),

    h(Group, {
      title: '教师控制（自适应）', open: tcOpen, onToggle: setTcOpen,
      right: h('span', { className: 'cas-badge' }, project.teacherControls.mode === 'adaptive' ? 'AI 按需选择' : '自定义')
    },
      h('div', { className: 'cas-row', style: { marginBottom: 10 } },
        h('span', { style: { fontSize: 13 } }, '由 AI 按活动类型自适应选择'),
        h(Switch, { checked: project.teacherControls.mode === 'adaptive', label: '自适应控制', onChange: function (v) { props.onChange({ teacherControls: Object.assign({}, project.teacherControls, { mode: v ? 'adaptive' : 'custom' }) }) } })),
      project.teacherControls.mode === 'custom' ? h('div', null,
        h(Tags, {
          options: P.teacherControls, value: project.teacherControls.enabledControls, multi: true,
          onChange: function (v) { props.onChange({ teacherControls: Object.assign({}, project.teacherControls, { enabledControls: v }) }) }
        }),
        h(Field, { label: '控制栏位置', hint: '重新开始 / 提前结束等操作自带误触保护' },
          h(Select, {
            value: project.teacherControls.placement,
            options: [{ id: 'auto', name: 'AI 智能选择' }, { id: 'top', name: '顶部工具栏' }, { id: 'bottom', name: '底部工具栏' }, { id: 'floating', name: '悬浮工具栏' }, { id: 'collapsed', name: '折叠菜单' }],
            onChange: function (v) { props.onChange({ teacherControls: Object.assign({}, project.teacherControls, { placement: v }) }) }
          }))) : h('p', { className: 'cas-hint', style: { margin: 0 } }, '开始 / 暂停 / 重置 / 全屏 / 声音等控制按活动类型智能选择，不相关功能不显示。')))
}
