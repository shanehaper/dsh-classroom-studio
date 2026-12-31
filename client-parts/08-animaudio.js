// ── 动效设计（含独立预览画布） ──────────────────────────────────────────────
function AnimationPane(props) {
  var project = props.project
  var P = props.presets
  var a = project.design.animation
  var _play = React.useState(0); var playKey = _play[0]; var setPlayKey = _play[1]
  var _paused = React.useState(false); var paused = _paused[0]; var setPaused = _paused[1]
  var _speed = React.useState(1); var speed = _speed[0]; var setSpeed = _speed[1]
  var _open = React.useState(false); var advOpen = _open[0]; var setAdvOpen = _open[1]

  function setA(change) {
    var design = Object.assign({}, project.design)
    design.animation = Object.assign({}, a, change)
    props.onChange({ design: design })
  }
  var previewPreset = a.preset === 'auto' ? 'soft' : a.preset === 'none' ? '' : a.preset
  var intensityScale = a.intensity === 'low' ? 0.6 : a.intensity === 'high' ? 1.3 : 1

  return h('div', null,
    h('p', { className: 'cas-hint' }, '动效服务于教学反馈：不阻塞操作、可关闭、尊重系统「减少动态效果」。关闭动效后活动规则与判定照常运行。'),
    h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 12 } },
      h('span', { className: 'cas-label' }, '动效总开关'),
      h('div', { className: 'cas-row' },
        h(LockButton, { locked: (project.design.locks || []).indexOf('animation') >= 0, onToggle: function (v) { props.toggleLock('animation', v) } }),
        h(Switch, { checked: a.enabled, label: '动效总开关', onChange: function (v) { setA({ enabled: v }) } }))),
    h(Field, { label: '动效方案' }, h(Cards, {
      options: P.animationPresets, value: a.preset,
      onChange: function (v) { setA({ preset: v }); setPlayKey(function (k) { return k + 1 }) }
    })),
    a.enabled ? h('div', null,
      h('div', { className: 'cas-label', style: { margin: '12px 0 6px' } }, '动效预览（无需生成完整作品）'),
      h('div', { className: 'cas-anim-stage' },
        previewPreset ? h('div', {
          key: playKey,
          className: 'cas-anim-box',
          'data-anim': paused ? '' : previewPreset,
          style: { animationDuration: (1 / speed) + 's', transform: 'scale(' + intensityScale + ')', animationPlayState: paused ? 'paused' : 'running' }
        }, '知识卡片') : h('span', { className: 'cas-hint', style: { margin: 0 } }, '无动效：状态即时切换')),
      h('div', { className: 'cas-row', style: { marginBottom: 12 } },
        h('button', { className: 'cas-btn sm', onClick: function () { setPaused(false); setPlayKey(function (k) { return k + 1 }) } }, '▶ 播放 / 重播'),
        h('button', { className: 'cas-btn sm', onClick: function () { setPaused(!paused) } }, paused ? '继续' : '暂停'),
        h('span', { style: { fontSize: 12, color: 'var(--cas-text-2)' } }, '速度'),
        h('input', { type: 'range', className: 'cas-slider', min: 0.5, max: 2, step: 0.25, value: speed, style: { width: 90 }, onChange: function (e) { setSpeed(Number(e.target.value)) } }),
        h('span', { style: { fontSize: 12 } }, speed + '×')),
      h('div', { className: 'cas-grid2' },
        h(Field, { label: '动效强度' }, h(Select, { value: a.intensity, options: [{ id: 'low', name: '轻' }, { id: 'medium', name: '中' }, { id: 'high', name: '强' }], onChange: function (v) { setA({ intensity: v }) } })),
        h(Field, { label: '动效速度' }, h(Select, { value: a.speed, options: [{ id: 'slow', name: '慢' }, { id: 'normal', name: '正常' }, { id: 'fast', name: '快' }], onChange: function (v) { setA({ speed: v }) } }))),
      h(Group, { title: '高级动效参数', open: advOpen, onToggle: setAdvOpen },
        h(Field, { label: '动效类型（按需多选）' }, h(Tags, { options: P.animationTypes, value: a.effects, multi: true, onChange: function (v) { setA({ effects: v }) } })),
        h(Field, { label: '减少动态效果' }, h(Select, { value: a.reducedMotion, options: [{ id: 'system', name: '跟随系统' }, { id: 'on', name: '始终减少' }, { id: 'off', name: '不减少' }], onChange: function (v) { setA({ reducedMotion: v }) } })),
        h(Field, { label: '自定义动效描述' }, h(Textarea, { value: a.description, rows: 3, placeholder: '如：答对时卡片弹跳并飘出 +10 分；连击时屏幕边缘闪光…', onChange: function (v) { setA({ description: v }) } })))) : null)
}

// ── 声音设计（五个独立子模块） ──────────────────────────────────────────────
function AudioPane(props) {
  var project = props.project
  var P = props.presets
  var audio = project.design.audio
  var _open = React.useState({ bgm: false, ui: true, fb: true, speech: false, custom: false })
  var openMap = _open[0]; var setOpenMap = _open[1]
  function toggle(key) { return function (v) { setOpenMap(Object.assign({}, openMap, (function () { var o = {}; o[key] = v; return o })())) } }
  function setAudio(change) {
    var design = Object.assign({}, project.design)
    design.audio = Object.assign({}, audio, change)
    props.onChange({ design: design })
  }
  function setSub(key, change) {
    var next = Object.assign({}, audio)
    next[key] = Object.assign({}, audio[key], change)
    setAudio(next)
  }
  function testSound(kind, volume) {
    var ok = playTone(kind, volume)
    props.notify(ok ? '已试听「' + kind + '」音效（程序化合成，无需外部文件）。' : '当前浏览器不支持 WebAudio。')
  }
  var audioAssets = (project.assets || []).filter(function (a) { return a.kind === 'audio' })

  return h('div', null,
    h('p', { className: 'cas-hint' }, '声音默认克制：背景音乐关闭、语音播报关闭。所有声音在首次交互后启动，可一键静音；暂停活动时声音同步暂停。'),
    h('div', { className: 'cas-row', style: { justifyContent: 'space-between', marginBottom: 10 } },
      h('span', { className: 'cas-label' }, '声音总开关'),
      h('div', { className: 'cas-row' },
        h(LockButton, { locked: (project.design.locks || []).indexOf('audio') >= 0, onToggle: function (v) { props.toggleLock('audio', v) } }),
        h(Switch, { checked: audio.enabled, label: '声音总开关', onChange: function (v) { setAudio({ enabled: v }) } }))),
    h(Field, { label: '主音量' }, h(Slider, { value: Math.round(audio.masterVolume * 100), onChange: function (v) { setAudio({ masterVolume: v / 100 }) }, format: function (v) { return v + '%' } })),
    h('div', { style: { marginBottom: 12 } },
      h('button', { className: 'cas-btn sm', onClick: function () { setAudio({ enabled: false }); props.notify('已一键静音。') } }, h(Icon, { name: 'mute', size: 13 }), ' 一键静音'),
      h('button', { className: 'cas-btn sm', style: { marginLeft: 6 }, onClick: function () { setAudio({ enabled: true }) } }, '恢复声音')),

    h(Group, { title: '① 背景音乐', open: openMap.bgm, onToggle: toggle('bgm'), right: h('span', { className: 'cas-badge' }, audio.bgm.enabled ? '开' : '默认关闭') },
      h(SwitchRow, { label: '启用背景音乐', checked: audio.bgm.enabled, onChange: function (v) { setSub('bgm', { enabled: v }) } }),
      h(Field, { label: '音乐风格', hint: '仅使用原创、授权或你上传的音乐；未上传素材时该风格仅作生成参考，不会虚构音频' },
        h(Select, { value: audio.bgm.style || 'none', options: P.bgmStyles, onChange: function (v) { setSub('bgm', { style: v }) } })),
      h(Field, { label: '音乐素材' }, h(AssetPicker, { project: project, kind: 'audio', value: audio.bgm.assetId, onPick: function (id) { setSub('bgm', { assetId: id }) }, upload: props.uploadAsset })),
      h(Field, { label: '背景音乐音量' }, h(Slider, { value: Math.round((audio.bgm.volume == null ? 0.2 : audio.bgm.volume) * 100), onChange: function (v) { setSub('bgm', { volume: v / 100 }) }, format: function (v) { return v + '%' } })),
      h(SwitchRow, { label: '循环播放', checked: audio.bgm.loop !== false, onChange: function (v) { setSub('bgm', { loop: v }) } }),
      h(SwitchRow, { label: '淡入淡出 / 语音时自动压低', checked: audio.bgm.fadeIn !== false, onChange: function (v) { setSub('bgm', { fadeIn: v }) } })),

    h(Group, { title: '② 操作音效', open: openMap.ui, onToggle: toggle('ui'), right: h('span', { className: 'cas-badge' }, audio.uiSound.enabled ? '开' : '关') },
      h(SwitchRow, { label: '启用操作音效', checked: audio.uiSound.enabled, onChange: function (v) { setSub('uiSound', { enabled: v }) } }),
      h(Field, { label: '音量' }, h(Slider, { value: Math.round(audio.uiSound.volume * 100), onChange: function (v) { setSub('uiSound', { volume: v / 100 }) }, format: function (v) { return v + '%' } })),
      h('div', { className: 'cas-tags' }, ['click', 'select', 'flip', 'start', 'end'].map(function (kind) {
        var labels = { click: '点击', select: '选择', flip: '翻牌', start: '活动开始', end: '活动结束' }
        return h('button', { key: kind, className: 'cas-tag', onClick: function () { testSound(kind, audio.uiSound.volume) } }, '♪ ' + labels[kind])
      })),
      h('p', { className: 'cas-hint', style: { marginTop: 8, marginBottom: 0 } }, '拖拽 / 释放 / 吸附 / 连线 / 页面切换音效由作品按事件自动绑定。')),

    h(Group, { title: '③ 反馈音效', open: openMap.fb, onToggle: toggle('fb'), right: h('span', { className: 'cas-badge' }, audio.feedbackSound.enabled ? '开' : '关') },
      h(SwitchRow, { label: '启用反馈音效', checked: audio.feedbackSound.enabled, onChange: function (v) { setSub('feedbackSound', { enabled: v }) } }),
      h(Field, { label: '音量' }, h(Slider, { value: Math.round(audio.feedbackSound.volume * 100), onChange: function (v) { setSub('feedbackSound', { volume: v / 100 }) }, format: function (v) { return v + '%' } })),
      h('div', { className: 'cas-tags' }, ['correct', 'wrong', 'score', 'combo', 'countdown', 'timeup', 'victory'].map(function (kind) {
        var labels = { correct: '答对', wrong: '答错', score: '加分', combo: '连击', countdown: '倒计时', timeup: '时间结束', victory: '获胜' }
        return h('button', { key: kind, className: 'cas-tag', onClick: function () { testSound(kind, audio.feedbackSound.volume) } }, '♪ ' + labels[kind])
      }))),

    h(Group, { title: '④ 语音播报', open: openMap.speech, onToggle: toggle('speech'), right: h('span', { className: 'cas-badge' }, audio.speech.enabled ? '开' : '默认关闭') },
      h(SwitchRow, { label: '启用语音播报', checked: audio.speech.enabled, onChange: function (v) { setSub('speech', { enabled: v }) } }),
      h('p', { className: 'cas-hint' }, '使用浏览器 SpeechSynthesis；不可用的音色不会伪装可用，缺失时静默降级。'),
      h(Field, { label: '播报内容（多选）' }, h(Tags, { options: P.speechItems, value: audio.speech.items || [], multi: true, onChange: function (v) { setSub('speech', { items: v }) } })),
      h('div', { className: 'cas-grid2' },
        h(Field, { label: '语言' }, h(Select, { value: audio.speech.language || 'auto', options: [{ id: 'auto', name: '自动' }, { id: 'zh-CN', name: '中文' }, { id: 'en-US', name: '英文' }], onChange: function (v) { setSub('speech', { language: v }) } })),
        h(Field, { label: '语速' }, h(Slider, { value: audio.speech.rate || 1, min: 0.5, max: 2, step: 0.1, onChange: function (v) { setSub('speech', { rate: v }) }, format: function (v) { return v + '×' } }))),
      h('button', {
        className: 'cas-btn sm',
        onClick: function () {
          var ok = speak('同学们好，欢迎来到课堂活动！', audio.speech.rate || 1)
          props.notify(ok ? '已试听语音播报。' : '当前浏览器不支持语音合成。')
        }
      }, '♪ 试听播报')),

    h(Group, { title: '⑤ 自定义音频', open: openMap.custom, onToggle: toggle('custom'), right: h('span', { className: 'cas-badge' }, audioAssets.length + ' 个') },
      h('p', { className: 'cas-hint' }, '支持 MP3 / WAV / OGG 等浏览器实际支持的格式。上传后可绑定知识点、交互元素或课堂事件。'),
      h(AssetPicker, { project: project, kind: 'audio', value: null, onPick: function () { }, upload: props.uploadAsset }),
      audioAssets.map(function (asset) {
        return h('div', { className: 'cas-version-item', key: asset.id },
          h('span', { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' } }, asset.name),
          h('button', {
            className: 'cas-btn sm',
            onClick: function () {
              var el = new Audio(API + '/asset?id=' + encodeURIComponent(asset.id))
              el.volume = clamp(audio.masterVolume, 0, 1)
              el.play().catch(function () { props.notify('播放失败：浏览器阻止了自动播放，请先点击页面。') })
            }
          }, '试听'),
          h('button', {
            className: 'cas-btn sm danger',
            onClick: function () { props.deleteAsset(asset.id) }
          }, '删除'))
      }),
      h(Field, { label: '声音补充描述' }, h(Textarea, { value: audio.description, rows: 2, placeholder: '如：答对播放掌声；倒计时最后 5 秒滴答声…', onChange: function (v) { setAudio({ description: v }) } }))))
}
