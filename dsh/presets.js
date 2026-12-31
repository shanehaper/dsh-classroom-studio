// presets.js — 可扩展配置注册表（组织形式 / 活动类型 / 交互方式 / 布局 /
// 字体字号 / 色板 / 动效 / 声音 / 50 种视觉风格 / 参考范围 / 事件）。
// Host 与 Client 共用这一份：客户端通过 /api/classroom-activity/presets 读取。

export const PARTICIPATION_MODES = [
  { id: 'demo', name: '教师演示', hint: '教师主控，大屏演示' },
  { id: 'solo', name: '个人挑战', hint: '学生独立完成任务' },
  { id: 'pair-coop', name: '双人合作', hint: '两人协作完成同一任务' },
  { id: 'pair-vs', name: '双人对战', hint: '左右对称、独立操作、公平计分' },
  { id: 'group-coop', name: '小组合作', hint: '组内分工协作' },
  { id: 'group-vs', name: '小组竞赛', hint: '多组同题竞速或积分对抗' },
  { id: 'whole-class', name: '全班互动', hint: '全班共同参与' },
  { id: 'random-pick', name: '随机抽选', hint: '随机点名或抽题' },
  { id: 'relay', name: '接力挑战', hint: '按顺序轮流作答' },
  { id: 'group-levels', name: '分组闯关', hint: '各组依次闯关' },
  { id: 'human-ai', name: '人机互动', hint: '学生与程序角色互动' },
  { id: 'multi-device', name: '多终端互动', hint: '需要在线服务，导出时标注' },
  { id: 'custom', name: '自定义组织形式', hint: '用自然语言描述' }
]

export const ACTIVITY_CATEGORIES = [
  { id: 'quiz', name: '答题类', types: ['单选', '多选', '判断', '填空', '抢答', '速答'] },
  { id: 'match', name: '匹配类', types: ['连线匹配', '翻牌配对', '图文匹配', '知识配对'] },
  { id: 'classify', name: '分类类', types: ['拖拽分类', '知识归组', '类别辨析'] },
  { id: 'order', name: '排序类', types: ['时间排序', '逻辑排序', '步骤排序', '句子重组'] },
  { id: 'explore', name: '探索类', types: ['找不同', '找错误', '知识寻宝'] },
  { id: 'contest', name: '竞赛类', types: ['知识擂台', '拔河竞赛', '积分PK', '竞速比赛'] },
  { id: 'game', name: '游戏类', types: ['消除', '打地鼠', '迷宫', '拼图', '闯关'] },
  { id: 'random', name: '随机类', types: ['幸运转盘', '随机抽签', '随机点名', '盲盒'] },
  { id: 'memory', name: '记忆类', types: ['翻牌记忆', '瞬时记忆', '词汇记忆'] },
  { id: 'simulate', name: '模拟类', types: ['虚拟实验', '情境模拟', '过程演示'] },
  { id: 'express', name: '表达类', types: ['看图说话', '角色扮演', '情境表达'] },
  { id: 'survey', name: '调研类', types: ['投票', '即时调查', '意见收集'] },
  { id: 'construct', name: '建构类', types: ['思维导图', '概念地图', '流程建构'] },
  { id: 'create', name: '创作类', types: ['自由绘画', '创意拼搭', '作品展示'] },
  { id: 'custom', name: '自定义', types: ['自然语言描述活动机制'] }
]

export const INTERACTION_METHODS = [
  '点击', '双击', '拖拽', '连线', '滑动', '长按', '翻转', '旋转', '框选',
  '键盘输入', '手写输入', '语音输入', '触屏操作', '多点触控', '鼠标操作', '自动播放', '自定义方式'
]

export const LAYOUTS = [
  { id: 'auto', name: 'AI智能布局', hint: '由 AI 根据内容与组织形式决定' },
  { id: 'top-bottom', name: '上下结构', hint: '标题/内容在上，操作区在下' },
  { id: 'left-right', name: '左右结构', hint: '内容一侧，操作一侧' },
  { id: 'symmetric', name: '双人对称结构', hint: '左右独立操作区，适合对战' },
  { id: 'center', name: '中心聚焦结构', hint: '主体居中，辅助信息环绕' },
  { id: 'grid', name: '网格卡片结构', hint: '卡片网格，适合配对/分类' },
  { id: 'zones', name: '多组分区结构', hint: '多个小组各自分区' },
  { id: 'immersive', name: '全屏沉浸式结构', hint: '场景化全屏，适合模拟/探索' },
  { id: 'custom', name: '自定义布局描述', hint: '用自然语言描述' }
]

export const FONT_OPTIONS = [
  { id: 'auto', name: 'AI智能选择', stack: '' },
  { id: 'system', name: '系统默认', stack: 'system-ui, "Microsoft YaHei", sans-serif' },
  { id: 'sans', name: '无衬线（思源黑体/微软雅黑）', stack: '"Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei", sans-serif' },
  { id: 'serif', name: '衬线（宋体/思源宋体）', stack: '"Source Han Serif SC", "Noto Serif SC", SimSun, serif' },
  { id: 'kai', name: '楷体', stack: 'KaiTi, "Kaiti SC", STKaiti, serif' },
  { id: 'round', name: '圆体', stack: '"Yuanti SC", YouYuan, "Microsoft YaHei", sans-serif' },
  { id: 'hand', name: '手写风格', stack: '"Xingkai SC", "STXingkai", KaiTi, cursive' },
  { id: 'en', name: '英文（Inter/Arial）', stack: 'Inter, Arial, sans-serif' },
  { id: 'mono', name: '等宽（Consolas）', stack: 'Consolas, "JetBrains Mono", monospace' },
  { id: 'math', name: '数学（衬线+等宽数字）', stack: '"Times New Roman", "STIX Two Math", serif' }
]

// 以 1920×1080 为基准的默认字号表（px）。
export const SIZE_TABLE = {
  title:    { label: '主标题',   small: 40, standard: 52, large: 64, xlarge: 80 },
  subtitle: { label: '副标题',   small: 28, standard: 36, large: 44, xlarge: 52 },
  body:     { label: '正文',     small: 24, standard: 32, large: 40, xlarge: 48 },
  question: { label: '题目',     small: 32, standard: 40, large: 48, xlarge: 60 },
  option:   { label: '选项',     small: 28, standard: 36, large: 44, xlarge: 52 },
  card:     { label: '知识卡片', small: 28, standard: 36, large: 44, xlarge: 56 },
  button:   { label: '操作按钮', small: 24, standard: 28, large: 36, xlarge: 44 },
  hint:     { label: '提示文字', small: 20, standard: 24, large: 30, xlarge: 36 },
  score:    { label: '积分数字', small: 36, standard: 48, large: 60, xlarge: 72 },
  timer:    { label: '计时数字', small: 40, standard: 56, large: 72, xlarge: 96 }
}
export const SIZE_PRESETS = [
  { id: 'auto', name: 'AI智能字号' },
  { id: 'small', name: '小型' },
  { id: 'standard', name: '标准' },
  { id: 'large', name: '大型' },
  { id: 'xlarge', name: '特大' }
]

export const PALETTES = [
  { id: 'tech-blue', name: '科技蓝', primary: '#2563EB', secondary: '#60A5FA', background: '#EFF6FF' },
  { id: 'mint', name: '清新薄荷', primary: '#059669', secondary: '#34D399', background: '#ECFDF5' },
  { id: 'orange', name: '活力橙', primary: '#EA580C', secondary: '#FBBF24', background: '#FFF7ED' },
  { id: 'purple', name: '梦幻紫', primary: '#7C3AED', secondary: '#C084FC', background: '#F5F3FF' },
  { id: 'starry', name: '星空深蓝', primary: '#38BDF8', secondary: '#818CF8', background: '#0F172A' },
  { id: 'ink', name: '水墨国风', primary: '#334155', secondary: '#B91C1C', background: '#FAF7F0' },
  { id: 'chalk', name: '黑板粉笔', primary: '#F8FAFC', secondary: '#FDE68A', background: '#164E3B' },
  { id: 'cream', name: '奶油暖色', primary: '#C2410C', secondary: '#FCD34D', background: '#FFFBEB' },
  { id: 'mono', name: '极简黑白', primary: '#171717', secondary: '#737373', background: '#FFFFFF' },
  { id: 'ocean', name: '海洋蓝绿', primary: '#0369A1', secondary: '#14B8A6', background: '#F0FDFA' },
  { id: 'macaron', name: '马卡龙', primary: '#8B5CF6', secondary: '#F9A8D4', background: '#FFF7FC' },
  { id: 'pixel', name: '复古像素', primary: '#EAB308', secondary: '#22D3EE', background: '#18181B' }
]

export const ANIMATION_PRESETS = [
  { id: 'auto', name: 'AI智能设计', hint: '按活动类型与学段自动决定' },
  { id: 'none', name: '无动效', hint: '仅即时状态切换' },
  { id: 'minimal', name: '极简动效', hint: '150ms 内的淡入与位移' },
  { id: 'soft', name: '柔和动效', hint: '缓入缓出，适合低龄与演示' },
  { id: 'lively', name: '活泼动效', hint: '弹跳、缩放，适合小学游戏' },
  { id: 'game', name: '游戏化动效', hint: '得分飘字、连击、庆祝粒子' },
  { id: 'tech', name: '科技动效', hint: '扫描线、光效、数据流动' },
  { id: 'immersive', name: '沉浸式动效', hint: '场景视差与环境动效' },
  { id: 'chalk', name: '板书式动效', hint: '书写出现、擦除切换' },
  { id: 'present', name: '演示型动效', hint: '分步呈现，服务讲解节奏' },
  { id: 'custom', name: '自定义动效', hint: '用自然语言描述' }
]

export const ANIMATION_TYPES = [
  '页面入场', '页面退场', '页面切换', '标题动效', '卡片动效', '按钮动效', '拖拽动效', '连线动效',
  '正确反馈', '错误反馈', '得分动画', '连击动画', '计时提醒', '胜利庆祝', '知识演示', '环境动效'
]

export const BGM_STYLES = [
  { id: 'none', name: '无背景音乐（默认）' },
  { id: 'auto', name: 'AI智能推荐' },
  { id: 'happy', name: '轻松欢快' },
  { id: 'calm', name: '舒缓轻柔' },
  { id: 'tense', name: '紧张竞赛' },
  { id: 'rhythm', name: '轻快节奏' },
  { id: 'electronic', name: '科技电子' },
  { id: 'chinese', name: '中国传统器乐风格' },
  { id: 'nature', name: '自然环境声' },
  { id: 'adventure', name: '探索冒险' },
  { id: 'playful', name: '趣味游戏' },
  { id: 'custom', name: '自定义音频' }
]

export const UI_SOUNDS = ['点击', '选择', '取消', '拖拽', '释放', '翻牌', '吸附', '连线', '页面切换', '活动开始', '活动结束']
export const FEEDBACK_SOUNDS = ['答对', '答错', '加分', '扣分', '连击', '完成任务', '倒计时', '时间结束', '获胜', '奖励', '通关', '掌声']
export const SPEECH_ITEMS = ['活动标题朗读', '活动规则朗读', '题目朗读', '选项朗读', '单词发音', '句子朗读', '正误提示', '鼓励性语言', '倒计时播报', '成绩播报', '自定义文字播报']

export const FEEDBACK_CAPABILITIES = [
  '正误反馈', '正确答案展示', '错误提示', '错题解析', '再次尝试', '积分', '连续答对奖励', '时间奖励',
  '星星奖励', '奖杯与勋章', '能量条', '进度条', '完成庆祝', '最终成绩', '正确率', '排行榜', '获胜方展示',
  '错题回顾', '知识点总结', '再来一次'
]

export const TEACHER_CONTROLS = [
  '开始', '暂停', '继续', '重新开始', '上一题', '下一题', '跳过', '显示答案', '隐藏答案', '活动说明',
  '全屏', '声音开关', '音量', '人工加减分', '提前结束', '返回首页', '结果统计', '自定义控制'
]

export const ACTIVITY_EVENTS = [
  'ACTIVITY_READY', 'ACTIVITY_START', 'ACTIVITY_PAUSE', 'ACTIVITY_RESUME', 'ACTIVITY_RESET', 'ACTIVITY_END',
  'QUESTION_ENTER', 'QUESTION_SUBMIT', 'QUESTION_CORRECT', 'QUESTION_INCORRECT', 'QUESTION_SKIP',
  'ITEM_SELECT', 'ITEM_DRAG_START', 'ITEM_DRAG_END', 'ITEM_MATCH_SUCCESS', 'ITEM_MATCH_FAIL',
  'SCORE_CHANGE', 'COMBO_CHANGE', 'TIMER_WARNING', 'TIMER_END',
  'ROUND_START', 'ROUND_END', 'TASK_COMPLETE', 'VICTORY'
]

export const NEGATIVE_TAGS = [
  '不要渐变', '不要重阴影', '不要复杂背景', '不要卡通人物', '不要过度装饰', '不要霓虹效果',
  '不要小字号', '不要高饱和色', '不要玻璃拟态', '不要背景动画', '不要无关英文', '不要无关元素'
]

export const REFERENCE_SCOPES = [
  '整体视觉风格', '页面布局', '色彩搭配', '字体风格', '字号比例', '背景设计', '卡片样式',
  '按钮样式', '图标风格', '装饰元素', '材质光影', '文字内容', '活动规则', '交互逻辑'
]

export const REFERENCE_MODES = [
  { id: 'inspiration', name: '视觉灵感模式' },
  { id: 'style-transfer', name: '风格迁移模式' },
  { id: 'layout-transfer', name: '布局迁移模式' },
  { id: 'template-reuse', name: '模板复用模式' },
  { id: 'multi-fusion', name: '多参考融合模式' },
  { id: 'auto', name: 'AI智能自适应模式' }
]

export const LOCK_GROUPS = [
  { id: 'knowledge', name: '教学内容' },
  { id: 'rules', name: '活动规则' },
  { id: 'layout', name: '页面布局' },
  { id: 'typography', name: '字体字号' },
  { id: 'colors', name: '色彩方案' },
  { id: 'background', name: '背景设计' },
  { id: 'animation', name: '动效' },
  { id: 'audio', name: '声音' },
  { id: 'style', name: '整体视觉风格' },
  { id: 'all', name: '全部设计' }
]

export const STYLE_KEYWORD_DIMENSIONS = [
  '整体气质', '情绪氛围', '色彩倾向', '空间感', '图形语言', '材质表现',
  '光影表现', '信息密度', '装饰程度', '边角风格', '图标风格', '视觉重心'
]

export const CANVAS_RATIOS = [
  { id: '16:9', name: '16:9（默认）', w: 1920, h: 1080 },
  { id: '16:10', name: '16:10', w: 1920, h: 1200 },
  { id: '4:3', name: '4:3', w: 1600, h: 1200 },
  { id: '1:1', name: '1:1', w: 1200, h: 1200 },
  { id: '9:16', name: '9:16', w: 1080, h: 1920 },
  { id: 'auto', name: '浏览器自适应', w: 0, h: 0 },
  { id: 'custom', name: '自定义宽高', w: 0, h: 0 }
]

export const DEVICE_SIZES = [
  { id: '1920x1080', name: '1920×1080', w: 1920, h: 1080 },
  { id: '1600x900', name: '1600×900', w: 1600, h: 900 },
  { id: '1366x768', name: '1366×768', w: 1366, h: 768 },
  { id: '1280x720', name: '1280×720', w: 1280, h: 720 },
  { id: '1024x768', name: '1024×768', w: 1024, h: 768 },
  { id: '1920x1200', name: '1920×1200', w: 1920, h: 1200 },
  { id: 'tablet', name: '平板横屏', w: 1180, h: 820 },
  { id: 'phone', name: '手机竖屏', w: 390, h: 844 }
]

// ── 50 种视觉风格：每种都有真实可区分的配置 ────────────────────────────────
function style(id, name, category, description, cfg) {
  return Object.assign({
    id, name, category, description,
    primaryColors: ['#2563EB', '#60A5FA', '#EFF6FF'],
    typography: { family: 'sans', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    background: { type: 'solid', detail: '浅色纯底' },
    layoutPreference: 'auto',
    componentStyle: { radius: 12, border: 'none', shadow: 'soft', padding: 'comfortable' },
    illustrationStyle: 'none',
    material: 'flat',
    lighting: 'even',
    animationPreference: 'soft',
    decorationRules: [],
    thumbnail: null
  }, cfg)
}

export const STYLES = [
  // 现代简约类
  style('S01', '极简主义', '现代简约', '大量留白，极少装饰，内容即主角', {
    primaryColors: ['#171717', '#737373', '#FFFFFF'],
    typography: { family: 'sans', weight: 'light', scale: 'large', letterSpacing: 'wide' },
    background: { type: 'solid', detail: '纯白' },
    componentStyle: { radius: 4, border: 'hairline', shadow: 'none', padding: 'spacious' },
    animationPreference: 'minimal', decorationRules: ['禁止装饰图形', '仅用细分隔线']
  }),
  style('S02', '现代扁平', '现代简约', '扁平色块、清晰层级、无立体效果', {
    primaryColors: ['#2563EB', '#F59E0B', '#F6F8FC'],
    componentStyle: { radius: 10, border: 'none', shadow: 'none', padding: 'comfortable' },
    animationPreference: 'minimal', decorationRules: ['纯色块分区', '无渐变无阴影']
  }),
  style('S03', '瑞士平面设计', '现代简约', '网格系统、强对齐、大字号层级', {
    primaryColors: ['#DC2626', '#171717', '#FAFAFA'],
    typography: { family: 'sans', weight: 'bold', scale: 'xlarge', letterSpacing: 'tight' },
    layoutPreference: 'grid',
    componentStyle: { radius: 0, border: 'none', shadow: 'none', padding: 'tight' },
    decorationRules: ['严格网格对齐', '红色强调块']
  }),
  style('S04', '高级简约', '现代简约', '低饱和、细线、精致间距的克制质感', {
    primaryColors: ['#334155', '#94A3B8', '#F8FAFC'],
    typography: { family: 'serif', weight: 'regular', scale: 'standard', letterSpacing: 'wide' },
    componentStyle: { radius: 8, border: 'hairline', shadow: 'soft', padding: 'spacious' },
    material: 'paper', decorationRules: ['细线描边', '低饱和点缀']
  }),
  style('S05', 'Bento Grid便当盒', '现代简约', '大小不等的圆角格子拼盘布局', {
    primaryColors: ['#6366F1', '#A5B4FC', '#F5F7FF'],
    layoutPreference: 'grid',
    componentStyle: { radius: 20, border: 'none', shadow: 'soft', padding: 'comfortable' },
    decorationRules: ['不等宽格子和圆角卡片', '每格一个信息焦点']
  }),
  style('S06', '杂志排版', '现代简约', '编辑式排版、栏式结构、标题装饰线', {
    primaryColors: ['#0F172A', '#E11D48', '#FFFBF5'],
    typography: { family: 'serif', weight: 'bold', scale: 'large', letterSpacing: 'normal' },
    layoutPreference: 'left-right',
    decorationRules: ['首字下沉或大引号', '栏间细线', '页眉页脚装饰']
  }),
  // 教育教学类
  style('S07', '黑板粉笔', '教育教学', '深绿黑板底、粉笔白字、手写质感', {
    primaryColors: ['#F8FAFC', '#FDE68A', '#164E3B'],
    typography: { family: 'kai', weight: 'regular', scale: 'large', letterSpacing: 'normal' },
    background: { type: 'texture', detail: '墨绿黑板纹理，轻微粉笔灰' },
    componentStyle: { radius: 6, border: 'chalk', shadow: 'none', padding: 'comfortable' },
    material: 'chalk', animationPreference: 'chalk',
    decorationRules: ['粉笔手绘下划线', '虚线框', '禁止照片级素材']
  }),
  style('S08', '白板教学', '教育教学', '白底马克笔色、便签与箭头标注', {
    primaryColors: ['#1D4ED8', '#DC2626', '#FFFFFF'],
    typography: { family: 'hand', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    background: { type: 'solid', detail: '纯白略带网格' },
    componentStyle: { radius: 8, border: 'marker', shadow: 'soft', padding: 'comfortable' },
    decorationRules: ['马克笔圈注', '便签贴纸', '手绘箭头']
  }),
  style('S09', '教材插画', '教育教学', '课本插图风、温和配色、图文并排', {
    primaryColors: ['#059669', '#FBBF24', '#FEFCE8'],
    typography: { family: 'sans', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    illustrationStyle: 'textbook-flat',
    componentStyle: { radius: 12, border: 'none', shadow: 'soft', padding: 'comfortable' },
    decorationRules: ['知识点配小插图', '图注规范']
  }),
  style('S10', '学习笔记', '教育教学', '横线纸底、荧光笔重点、手写批注', {
    primaryColors: ['#2563EB', '#F59E0B', '#FFFEF5'],
    typography: { family: 'kai', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    background: { type: 'pattern', detail: '米白横线笔记纸，左侧红边线' },
    componentStyle: { radius: 6, border: 'none', shadow: 'none', padding: 'comfortable' },
    material: 'paper', decorationRules: ['荧光笔高亮', '手写批注气泡', '胶带贴角']
  }),
  style('S11', '教学课件', '教育教学', '标准课件风：标题栏+内容区+页脚', {
    primaryColors: ['#1E40AF', '#3B82F6', '#F1F5F9'],
    layoutPreference: 'top-bottom',
    componentStyle: { radius: 8, border: 'none', shadow: 'soft', padding: 'comfortable' },
    decorationRules: ['顶部标题色带', '底部页码与课题']
  }),
  style('S12', '思维导图', '教育教学', '中心主题放射分支、连线节点', {
    primaryColors: ['#7C3AED', '#34D399', '#FAF5FF'],
    layoutPreference: 'center',
    componentStyle: { radius: 999, border: 'none', shadow: 'soft', padding: 'tight' },
    decorationRules: ['曲线分支连线', '节点胶囊形', '分支配色区分']
  }),
  style('S13', '信息图表', '教育教学', '数据化图形、图标统计、流程箭头', {
    primaryColors: ['#0369A1', '#14B8A6', '#F0FDFA'],
    layoutPreference: 'grid',
    componentStyle: { radius: 10, border: 'none', shadow: 'soft', padding: 'comfortable' },
    illustrationStyle: 'infographic', decorationRules: ['大数字强调', '图标化条目']
  }),
  style('S14', '实验室', '教育教学', '实验器材图形、刻度与标注、理性蓝灰', {
    primaryColors: ['#475569', '#0EA5E9', '#F8FAFC'],
    typography: { family: 'mono', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    background: { type: 'pattern', detail: '浅灰坐标网格' },
    illustrationStyle: 'scientific-line',
    decorationRules: ['刻度标注线', '器材线稿图标', '数据标签']
  }),
  // 儿童趣味类
  style('S15', '卡通插画', '儿童趣味', '圆润造型、明快配色、友好角色', {
    primaryColors: ['#F97316', '#38BDF8', '#FFF7ED'],
    typography: { family: 'round', weight: 'bold', scale: 'large', letterSpacing: 'normal' },
    illustrationStyle: 'cartoon',
    componentStyle: { radius: 20, border: 'thick', shadow: 'pop', padding: 'comfortable' },
    animationPreference: 'lively', decorationRules: ['圆角粗描边', '星星云朵点缀', '表情化反馈']
  }),
  style('S16', '马卡龙', '儿童趣味', '粉嫩低饱和糖果色、柔软圆角', {
    primaryColors: ['#8B5CF6', '#F9A8D4', '#FFF7FC'],
    typography: { family: 'round', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    componentStyle: { radius: 24, border: 'none', shadow: 'soft', padding: 'spacious' },
    animationPreference: 'soft', decorationRules: ['糖果色交替卡片', '圆点装饰']
  }),
  style('S17', '童话绘本', '儿童趣味', '水彩质感、故事场景、柔和叙事', {
    primaryColors: ['#D97706', '#84CC16', '#FFFBEB'],
    typography: { family: 'kai', weight: 'regular', scale: 'large', letterSpacing: 'normal' },
    background: { type: 'texture', detail: '米黄纸纹' },
    illustrationStyle: 'watercolor-story', material: 'paper',
    decorationRules: ['手绘边框', '场景化底图', '柔和阴影']
  }),
  style('S18', '黏土3D', '儿童趣味', '软陶质感、圆润立体、柔光', {
    primaryColors: ['#FB7185', '#60A5FA', '#FDF2F8'],
    typography: { family: 'round', weight: 'bold', scale: 'large', letterSpacing: 'normal' },
    componentStyle: { radius: 24, border: 'none', shadow: 'clay', padding: 'comfortable' },
    material: 'clay', lighting: 'soft-studio',
    decorationRules: ['内高光软阴影', '圆润立体按钮']
  }),
  style('S19', '手工剪纸', '儿童趣味', '彩纸层叠、撕边轮廓、拼贴感', {
    primaryColors: ['#DC2626', '#FACC15', '#FEF9C3'],
    typography: { family: 'round', weight: 'bold', scale: 'standard', letterSpacing: 'normal' },
    componentStyle: { radius: 4, border: 'none', shadow: 'layered', padding: 'comfortable' },
    material: 'paper-cut', decorationRules: ['纸片层叠阴影', '撕边轮廓', '胶带固定']
  }),
  style('S20', '积木拼搭', '儿童趣味', '方块积木、凸点纹理、拼插结构', {
    primaryColors: ['#EF4444', '#3B82F6', '#F0F9FF'],
    layoutPreference: 'grid',
    componentStyle: { radius: 8, border: 'thick', shadow: 'block', padding: 'tight' },
    material: 'plastic-block', decorationRules: ['积木凸点', '拼插缝隙线']
  }),
  style('S21', '水彩手绘', '儿童趣味', '透明水彩晕染、铅笔线稿', {
    primaryColors: ['#0D9488', '#F472B6', '#F0FDFA'],
    typography: { family: 'hand', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    background: { type: 'texture', detail: '水彩纸纹与淡晕染' },
    illustrationStyle: 'watercolor', material: 'watercolor-paper',
    decorationRules: ['晕染色块', '铅笔线稿边框']
  }),
  // 游戏化类
  style('S22', '复古像素', '游戏化', '8-bit 像素字体与图形、硬边阴影', {
    primaryColors: ['#EAB308', '#22D3EE', '#18181B'],
    typography: { family: 'mono', weight: 'bold', scale: 'standard', letterSpacing: 'wide' },
    background: { type: 'pattern', detail: '深色像素网格' },
    componentStyle: { radius: 0, border: 'pixel', shadow: 'hard', padding: 'tight' },
    animationPreference: 'game', decorationRules: ['像素边框', '硬边投影', '扫描线可选']
  }),
  style('S23', '街机游戏', '游戏化', '霓虹招牌、按键面板、高分榜', {
    primaryColors: ['#F43F5E', '#A855F7', '#0F0F23'],
    typography: { family: 'mono', weight: 'bold', scale: 'large', letterSpacing: 'wide' },
    background: { type: 'gradient', detail: '深紫黑渐变+霓虹光斑' },
    componentStyle: { radius: 12, border: 'neon', shadow: 'glow', padding: 'comfortable' },
    lighting: 'neon', animationPreference: 'game',
    decorationRules: ['霓虹描边', 'START 字样按钮', '像素星星']
  }),
  style('S24', '冒险闯关', '游戏化', '地图路径、关卡节点、宝箱奖励', {
    primaryColors: ['#16A34A', '#F59E0B', '#ECFDF5'],
    layoutPreference: 'immersive',
    background: { type: 'scene', detail: '冒险地图场景' },
    illustrationStyle: 'adventure-map',
    decorationRules: ['关卡路径虚线', '宝箱与旗子图标', '进度脚印']
  }),
  style('S25', '棋盘游戏', '游戏化', '棋盘格、棋子、骰子与回合', {
    primaryColors: ['#92400E', '#FBBF24', '#FFFBEB'],
    layoutPreference: 'grid',
    background: { type: 'pattern', detail: '木纹棋盘格' },
    material: 'wood', decorationRules: ['棋子圆形头像', '骰子点数', '回合指示']
  }),
  style('S26', '卡牌游戏', '游戏化', '卡牌边框、稀有度光泽、抽卡动效', {
    primaryColors: ['#6D28D9', '#FBBF24', '#1E1B4B'],
    componentStyle: { radius: 14, border: 'card-frame', shadow: 'glow', padding: 'tight' },
    background: { type: 'gradient', detail: '深靛蓝绒布渐变' },
    material: 'foil-card', animationPreference: 'game',
    decorationRules: ['卡框花纹', '稀有度角标', '翻牌动效']
  }),
  style('S27', '体育竞技', '游戏化', '赛场线条、号码牌、计分板', {
    primaryColors: ['#16A34A', '#FFFFFF', '#14532D'],
    typography: { family: 'sans', weight: 'bold', scale: 'xlarge', letterSpacing: 'tight' },
    background: { type: 'scene', detail: '球场草坪与边线' },
    componentStyle: { radius: 8, border: 'thick', shadow: 'hard', padding: 'comfortable' },
    decorationRules: ['计分板数字', '号码布', '哨子图标']
  }),
  style('S28', '知识擂台', '游戏化', '擂台聚光、VS 对阵、血条能量', {
    primaryColors: ['#DC2626', '#3B82F6', '#111827'],
    layoutPreference: 'symmetric',
    background: { type: 'gradient', detail: '深色擂台聚光' },
    lighting: 'spotlight', animationPreference: 'game',
    decorationRules: ['中央 VS 徽标', '双方能量条', '聚光光束']
  }),
  style('S29', '寻宝探索', '游戏化', '藏宝图、放大镜、线索标记', {
    primaryColors: ['#B45309', '#10B981', '#FEF3C7'],
    layoutPreference: 'immersive',
    background: { type: 'texture', detail: '羊皮纸藏宝图' },
    material: 'parchment', decorationRules: ['虚线路径', 'X 标记', '放大镜图标']
  }),
  // 科技未来类
  style('S30', '科技蓝', '科技未来', '蓝色光效、电路纹理、数据面板', {
    primaryColors: ['#2563EB', '#38BDF8', '#EFF6FF'],
    background: { type: 'pattern', detail: '浅底电路网格' },
    componentStyle: { radius: 10, border: 'tech', shadow: 'soft', padding: 'comfortable' },
    animationPreference: 'tech', decorationRules: ['角标装饰', '细光边', '数据标签']
  }),
  style('S31', '未来科幻', '科技未来', '深空底、全息面板、扫描线', {
    primaryColors: ['#22D3EE', '#818CF8', '#020617'],
    typography: { family: 'mono', weight: 'regular', scale: 'standard', letterSpacing: 'wide' },
    background: { type: 'gradient', detail: '深空蓝黑渐变+星点' },
    componentStyle: { radius: 8, border: 'holo', shadow: 'glow', padding: 'comfortable' },
    lighting: 'hologram', animationPreference: 'tech',
    decorationRules: ['全息边框', '扫描线动效', 'HUD 角标']
  }),
  style('S32', '太空宇宙', '科技未来', '星球轨道、星云背景、宇航元素', {
    primaryColors: ['#8B5CF6', '#F472B6', '#0B1026'],
    background: { type: 'scene', detail: '星云与行星' },
    illustrationStyle: 'space',
    decorationRules: ['轨道环线', '星球图标', '流星点缀']
  }),
  style('S33', '赛博霓虹', '科技未来', '高对比霓虹、故障艺术、都市夜景', {
    primaryColors: ['#F0ABFC', '#22D3EE', '#09090B'],
    typography: { family: 'mono', weight: 'bold', scale: 'large', letterSpacing: 'wide' },
    background: { type: 'gradient', detail: '黑底霓虹光带' },
    lighting: 'neon', animationPreference: 'tech',
    decorationRules: ['霓虹描边字', '故障错位效果（低频）', '网格地平线']
  }),
  style('S34', '数据可视化', '科技未来', '图表语言、仪表盘、指标卡', {
    primaryColors: ['#0EA5E9', '#10B981', '#F8FAFC'],
    layoutPreference: 'grid',
    typography: { family: 'mono', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    componentStyle: { radius: 10, border: 'hairline', shadow: 'soft', padding: 'comfortable' },
    decorationRules: ['迷你图表', '指标大数字', '图例规范']
  }),
  style('S35', '玻璃拟态', '科技未来', '半透明磨砂层、柔光背景', {
    primaryColors: ['#6366F1', '#A5B4FC', '#EEF2FF'],
    background: { type: 'gradient', detail: '柔和多彩渐变底' },
    componentStyle: { radius: 16, border: 'glass', shadow: 'soft', padding: 'comfortable' },
    material: 'frosted-glass', decorationRules: ['磨砂半透明卡片', '细白描边']
  }),
  style('S36', '三维立体', '科技未来', '等距视角、立体块面、空间层次', {
    primaryColors: ['#4F46E5', '#38BDF8', '#F5F3FF'],
    componentStyle: { radius: 12, border: 'none', shadow: 'isometric', padding: 'comfortable' },
    material: 'isometric', lighting: 'soft-studio',
    decorationRules: ['等距立体图形', '层次投影']
  }),
  // 传统文化类
  style('S37', '新中式', '传统文化', '留白意境、朱砂点缀、现代中式排版', {
    primaryColors: ['#334155', '#B91C1C', '#FAF7F0'],
    typography: { family: 'serif', weight: 'regular', scale: 'large', letterSpacing: 'wide' },
    background: { type: 'texture', detail: '宣纸米白' },
    material: 'rice-paper', decorationRules: ['朱砂印章', '竖排标题可选', '细金线']
  }),
  style('S38', '水墨国风', '传统文化', '墨色晕染、山水意境、书法标题', {
    primaryColors: ['#1F2937', '#9CA3AF', '#F5F5F4'],
    typography: { family: 'kai', weight: 'regular', scale: 'xlarge', letterSpacing: 'wide' },
    background: { type: 'texture', detail: '水墨晕染宣纸' },
    illustrationStyle: 'ink-wash', material: 'ink-paper',
    animationPreference: 'chalk', decorationRules: ['墨迹笔触', '留白', '红色印章']
  }),
  style('S39', '古典卷轴', '传统文化', '卷轴展开、绢帛底色、界格排版', {
    primaryColors: ['#78350F', '#D97706', '#FEF3C7'],
    typography: { family: 'kai', weight: 'regular', scale: 'large', letterSpacing: 'wide' },
    background: { type: 'texture', detail: '绢帛卷轴底' },
    material: 'silk-scroll', decorationRules: ['卷轴轴头', '界格线', '云纹边饰']
  }),
  style('S40', '敦煌艺术', '传统文化', '壁画矿物色、藻井纹样、飞天线条', {
    primaryColors: ['#9A3412', '#15803D', '#FDF6E3'],
    typography: { family: 'kai', weight: 'regular', scale: 'large', letterSpacing: 'normal' },
    background: { type: 'texture', detail: '土红壁画底' },
    illustrationStyle: 'mural', material: 'mineral-pigment',
    decorationRules: ['藻井边饰', '忍冬纹', '石绿土红配色']
  }),
  style('S41', '国潮插画', '传统文化', '传统元素+潮流配色、撞色张力', {
    primaryColors: ['#DC2626', '#0D9488', '#FFF1F2'],
    typography: { family: 'sans', weight: 'bold', scale: 'xlarge', letterSpacing: 'tight' },
    illustrationStyle: 'guochao',
    componentStyle: { radius: 12, border: 'thick', shadow: 'pop', padding: 'comfortable' },
    decorationRules: ['祥云瑞兽元素', '撞色色块', '粗描边']
  }),
  style('S42', '书法艺术', '传统文化', '笔墨纸砚、行楷标题、飞白质感', {
    primaryColors: ['#111827', '#6B7280', '#FAFAF9'],
    typography: { family: 'hand', weight: 'bold', scale: 'xlarge', letterSpacing: 'wide' },
    background: { type: 'texture', detail: '生宣纸纹' },
    material: 'brush-ink', decorationRules: ['飞白笔触', '落款印章', '竖排可选']
  }),
  style('S43', '传统剪纸', '传统文化', '红纸镂空、对称纹样、窗花边框', {
    primaryColors: ['#B91C1C', '#FCA5A5', '#FFF5F5'],
    typography: { family: 'kai', weight: 'bold', scale: 'large', letterSpacing: 'normal' },
    componentStyle: { radius: 4, border: 'paper-cut', shadow: 'layered', padding: 'comfortable' },
    material: 'paper-cut', decorationRules: ['镂空窗花角饰', '对称纹样', '锯齿边']
  }),
  // 自然情境类
  style('S44', '森林自然', '自然情境', '林间绿意、木质元素、叶形装饰', {
    primaryColors: ['#15803D', '#A3E635', '#F7FEE7'],
    typography: { family: 'round', weight: 'regular', scale: 'standard', letterSpacing: 'normal' },
    background: { type: 'scene', detail: '浅绿森林场景' },
    illustrationStyle: 'nature-flat', material: 'wood-leaf',
    decorationRules: ['叶片装饰', '木纹卡片', '年轮图标']
  }),
  style('S45', '海洋世界', '自然情境', '蓝色水波、气泡、海洋生物', {
    primaryColors: ['#0369A1', '#22D3EE', '#ECFEFF'],
    background: { type: 'gradient', detail: '浅海蓝渐变+波纹' },
    illustrationStyle: 'ocean', animationPreference: 'soft',
    decorationRules: ['气泡上浮（低频）', '波浪分隔线', '贝壳海星点缀']
  }),
  style('S46', '田园农场', '自然情境', '麦田暖色、栅栏麻布、作物图标', {
    primaryColors: ['#CA8A04', '#65A30D', '#FEFCE8'],
    background: { type: 'scene', detail: '田园麦浪' },
    material: 'burlap', decorationRules: ['麻布纹理卡片', '栅栏分隔', '作物图标']
  }),
  style('S47', '城市场景', '自然情境', '天际线、路标、都市色块', {
    primaryColors: ['#475569', '#F59E0B', '#F1F5F9'],
    background: { type: 'scene', detail: '城市天际线剪影' },
    illustrationStyle: 'city-flat', decorationRules: ['路标指示牌', '建筑剪影', '斑马线分隔']
  }),
  style('S48', '校园场景', '自然情境', '教室操场、课桌椅、铃声图标', {
    primaryColors: ['#2563EB', '#F97316', '#FFF7ED'],
    background: { type: 'scene', detail: '校园操场浅色场景' },
    illustrationStyle: 'campus', decorationRules: ['课桌卡片', '铃铛图标', '黑板标题栏']
  }),
  style('S49', '历史场景', '自然情境', '古地图、文物纹样、年代轴', {
    primaryColors: ['#7C2D12', '#D6D3D1', '#FAF5EF'],
    typography: { family: 'serif', weight: 'regular', scale: 'large', letterSpacing: 'normal' },
    background: { type: 'texture', detail: '古旧地图纸' },
    material: 'aged-paper', decorationRules: ['年代轴', '文物线描', '火漆印章']
  }),
  style('S50', '写实场景', '自然情境', '照片级场景底图、真实光影', {
    primaryColors: ['#1E293B', '#94A3B8', '#F8FAFC'],
    background: { type: 'scene', detail: '写实场景（需教师提供授权图片）' },
    material: 'photographic', lighting: 'natural',
    decorationRules: ['半透明遮罩保证文字可读', '无素材时降级为渐变场景']
  })
]

export const STYLE_CATEGORIES = ['现代简约', '教育教学', '儿童趣味', '游戏化', '科技未来', '传统文化', '自然情境']

export const GENERATION_MODES = [
  { id: 'smart', name: '智能生成（默认）', hint: '按活动复杂度自动选择快速/标准/深度' },
  { id: 'fast', name: '快速生成', hint: '直接生成＋基础检查，适合随机点名/转盘等' },
  { id: 'standard', name: '标准生成', hint: '教学解析→规则→视觉→生成→检查' },
  { id: 'deep', name: '深度生成', hint: '完整状态模型与多阶段检查，适合对战/竞赛' }
]

export const FAST_TYPES = ['随机点名', '幸运转盘', '随机抽签', '盲盒', '判断', '单选']

export const PRESETS = {
  participationModes: PARTICIPATION_MODES,
  activityCategories: ACTIVITY_CATEGORIES,
  interactionMethods: INTERACTION_METHODS,
  layouts: LAYOUTS,
  fontOptions: FONT_OPTIONS,
  sizeTable: SIZE_TABLE,
  sizePresets: SIZE_PRESETS,
  palettes: PALETTES,
  animationPresets: ANIMATION_PRESETS,
  animationTypes: ANIMATION_TYPES,
  bgmStyles: BGM_STYLES,
  uiSounds: UI_SOUNDS,
  feedbackSounds: FEEDBACK_SOUNDS,
  speechItems: SPEECH_ITEMS,
  feedbackCapabilities: FEEDBACK_CAPABILITIES,
  teacherControls: TEACHER_CONTROLS,
  activityEvents: ACTIVITY_EVENTS,
  negativeTags: NEGATIVE_TAGS,
  referenceScopes: REFERENCE_SCOPES,
  referenceModes: REFERENCE_MODES,
  lockGroups: LOCK_GROUPS,
  styleKeywordDimensions: STYLE_KEYWORD_DIMENSIONS,
  canvasRatios: CANVAS_RATIOS,
  deviceSizes: DEVICE_SIZES,
  styles: STYLES,
  styleCategories: STYLE_CATEGORIES,
  generationModes: GENERATION_MODES,
  fastTypes: FAST_TYPES
}