// validate.js — 作品静态检查（P12 的程序化部分）。
// 区分 passed-static / needs-runtime / failed / unverified，绝不把未执行的测试标为通过。

import vm from 'node:vm'

function item(id, dimension, status, detail) {
  return { id, dimension, status, detail }
}

/** 提取全部内联 <script> 代码块（忽略外链脚本——离线模式本就不允许）。 */
export function extractScripts(html) {
  const blocks = []
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi
  let match
  while ((match = re.exec(html))) {
    const attrs = match[1] || ''
    if (/\bsrc\s*=/i.test(attrs)) { blocks.push({ external: true, attrs, code: '' }); continue }
    if (/type\s*=\s*["']?(application\/json|importmap)/i.test(attrs)) continue
    blocks.push({ external: false, attrs, code: match[2] })
  }
  return blocks
}

export function extractHtml(text) {
  const raw = String(text || '')
  const start = raw.search(/<!DOCTYPE html>/i)
  const end = raw.lastIndexOf('</html>')
  if (start === -1 || end === -1 || end < start) return null
  return raw.slice(start, end + 7)
}

/**
 * 静态检查。返回 {items, failed, summary}。
 * 运行级行为（交互判定、计时、暂停）标记 needs-runtime，由预览与教师确认。
 */
export function validateArtifact(html, project) {
  const items = []
  if (typeof html !== 'string' || !html.trim()) {
    return { items: [item('exists', '页面完整性', 'failed', '没有生成作品代码')], failed: true, summary: '作品为空' }
  }

  // 1. 文档完整性
  const startsOk = /^<!DOCTYPE html>/i.test(html.trim())
  const endsOk = /<\/html>\s*$/i.test(html)
  items.push(item('doc-complete', '页面完整性', startsOk && endsOk ? 'passed-static' : 'failed',
    startsOk && endsOk ? 'DOCTYPE 与 </html> 完整' : '文档开头或结尾不完整，疑似截断'))

  // 2. 脚本语法（node:vm 仅编译不执行）
  const scripts = extractScripts(html)
  const inline = scripts.filter(s => !s.external)
  if (!inline.length) {
    items.push(item('script-present', '活动状态', 'failed', '没有内联脚本，作品无法运行'))
  } else {
    let syntaxError = null
    inline.forEach((block, index) => {
      try { new vm.Script(block.code, { filename: `inline-${index}.js` }) }
      catch (error) { syntaxError = syntaxError || `第${index + 1}段脚本：${error.message}` }
    })
    items.push(item('script-syntax', '代码完整性', syntaxError ? 'failed' : 'passed-static',
      syntaxError || `${inline.length} 段内联脚本全部通过语法编译（未执行）`))
  }

  // 3. 截断/占位检测
  const placeholder = /(此处省略|自行补充|TODO[:：]|\/\/\s*\.\.\.\s*$|\{\s*\.\.\.\s*\})/m.test(html)
  items.push(item('no-placeholder', '代码完整性', placeholder ? 'failed' : 'passed-static',
    placeholder ? '发现省略占位标记' : '未发现省略占位'))

  // 4. 离线依赖
  const externalRefs = [...html.matchAll(/(?:src|href)\s*=\s*["'](https?:)?\/\/[^"']+["']/gi)].map(m => m[0])
  const fetchCalls = /\bfetch\s*\(|XMLHttpRequest|import\s*\(\s*["']https?:/i.test(html)
  if (project.generation.runtimeMode === 'offline') {
    items.push(item('offline', '离线运行', externalRefs.length || fetchCalls ? 'failed' : 'passed-static',
      externalRefs.length || fetchCalls ? `发现外部依赖：${(externalRefs.slice(0, 3).join('；') || '网络请求调用')}` : '无外链资源与网络请求'))
  } else {
    items.push(item('online-deps', '在线依赖标注', externalRefs.length ? 'needs-teacher' : 'passed-static',
      externalRefs.length ? '存在外部资源，导出前需确认在线依赖' : '无外部资源'))
  }

  // 5. 密钥泄露
  const keyLeak = /(sk-[A-Za-z0-9]{16,}|api[_-]?key\s*[:=]\s*["'][A-Za-z0-9_\-]{16,})/i.test(html)
  items.push(item('no-secrets', '安全性', keyLeak ? 'failed' : 'passed-static', keyLeak ? '疑似包含密钥' : '未发现密钥样式字符串'))

  // 6. 教学内容保留（静态抽查知识点是否出现在作品中）
  const points = (project.knowledge.contents || []).map(k => k.text.trim()).filter(t => t.length >= 2)
  if (points.length) {
    const missing = points.filter(t => {
      const core = t.slice(0, Math.min(12, t.length))
      return !html.includes(core)
    })
    items.push(item('knowledge-kept', '教学内容', missing.length ? 'failed' : 'passed-static',
      missing.length ? `${missing.length}/${points.length} 条知识点未在作品中出现：${missing.slice(0, 3).map(t => t.slice(0, 20)).join('；')}` : `${points.length} 条知识点全部出现在作品中`))
  } else {
    items.push(item('knowledge-kept', '教学内容', 'unverified', '知识清单为空，无法核对'))
  }

  // 6b. 教师上传素材引用检查：有图片素材却一张未用视为未通过（触发自动修复）
  const imageAssets = (project.assets || []).filter(a => a.kind === 'image' || a.kind === 'svg')
  if (imageAssets.length) {
    const usedIds = imageAssets.filter(a => html.includes(`cas-asset://${a.id}`))
    items.push(item('assets-used', '素材使用', usedIds.length ? 'passed-static' : 'failed',
      usedIds.length
        ? `已引用 ${usedIds.length}/${imageAssets.length} 个上传素材（${usedIds.map(a => a.name).slice(0, 4).join('、')}${usedIds.length > 4 ? ' 等' : ''}）`
        : `上传了 ${imageAssets.length} 张图片素材，但作品中没有使用任何 cas-asset:// 素材（请用 <img src="cas-asset://素材id"> 引用相关图片）`))
  }

  // 7. 数据与表现分离
  const hasData = /ACTIVITY_DATA\s*=/.test(html)
  const hasTokens = /--cas-primary|--cas-title-size/.test(html)
  items.push(item('data-separation', '配置一致性', hasData && hasTokens ? 'passed-static' : 'needs-runtime',
    hasData && hasTokens ? 'ACTIVITY_DATA 与 DesignTokens 均存在' : '缺少标准数据块或 DesignTokens，参数化修改能力受限'))

  // 8. 关键流程入口（静态存在性；行为需运行验证）
  const roles = ['start', 'pause', 'reset']
  const foundRoles = roles.filter(r => new RegExp(`data-role=["'][^"']*${r}|id=["'][^"']*${r}|${r}Btn|on${r}|handle${r}`, 'i').test(html))
  items.push(item('lifecycle', '活动状态', foundRoles.length === roles.length ? 'needs-runtime' : 'failed',
    `开始/暂停/重置入口静态检出 ${foundRoles.length}/3，实际行为需在预览中验证`))

  // 9. 事件引擎
  const hasEvents = /ACTIVITY_RESET|QUESTION_CORRECT|SCORE_CHANGE/.test(html)
  items.push(item('event-engine', '活动状态', hasEvents ? 'needs-runtime' : 'unverified',
    hasEvents ? '检出统一事件名，派发正确性需运行验证' : '未检出标准事件名'))

  // 10. 按钮功能（静态：无 href="#" 空按钮比例）
  const buttons = [...html.matchAll(/<button\b[^>]*>/gi)].length
  items.push(item('buttons', '按钮功能', buttons ? 'needs-runtime' : 'unverified',
    buttons ? `${buttons} 个按钮，点击行为需运行验证` : '未检出 button 元素（可能用其他可点击元素）'))

  // 11. 动效/声音可关闭
  const motionGuard = /prefers-reduced-motion/.test(html)
  const audioGuard = /mute|静音|volume\s*=\s*0|audioEnabled/i.test(html)
  items.push(item('motion-off', '动效', motionGuard ? 'passed-static' : 'needs-runtime',
    motionGuard ? '尊重 prefers-reduced-motion' : '未检出 reduced-motion 处理'))
  items.push(item('audio-off', '声音', audioGuard ? 'needs-runtime' : 'unverified',
    audioGuard ? '检出静音/音量控制，需运行验证' : '未检出静音控制'))

  // 12. 触屏支持
  const pointer = /pointerdown|touchstart|ontouchstart/i.test(html)
  items.push(item('touch', '交互', pointer ? 'needs-runtime' : 'unverified',
    pointer ? '检出 pointer/touch 事件，需运行验证' : '未检出触屏事件处理'))

  // 13. 重复绑定/无限循环风险（粗筛）
  const riskyLoop = /while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\)/.test(html)
  items.push(item('loops', '技术稳定性', riskyLoop ? 'failed' : 'passed-static',
    riskyLoop ? '发现无条件无限循环' : '未发现无条件无限循环'))

  const failed = items.some(i => i.status === 'failed')
  const failedItems = items.filter(i => i.status === 'failed')
  return {
    items,
    failed,
    summary: failed
      ? `${failedItems.length} 项未通过：${failedItems.map(i => i.dimension).join('、')}`
      : `静态检查通过（${items.filter(i => i.status === 'passed-static').length} 项）；${items.filter(i => i.status === 'needs-runtime').length} 项需运行验证`,
    checkedAt: new Date().toISOString(),
    method: 'static+vm-compile'
  }
}

/** 修复提示：把 failed 项整理给 P13。 */
export function repairHints(report) {
  return (report.items || []).filter(i => i.status === 'failed').map(i => `[${i.dimension}] ${i.detail}`)
}
