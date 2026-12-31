// generate.js — 生成控制器：真实模型调用（ctx.llm.stream）、流式输出、
// 任务取消、静态检查与自动修复（≤maxRepairAttempts 次）。

import { compose } from './prompts.js'
import { validateArtifact, extractHtml, repairHints } from './validate.js'
import { FAST_TYPES } from './presets.js'

export class GenerationError extends Error {
  constructor(message, code) { super(message); this.code = code || 'generation-failed' }
}

/** 解析本次调用使用的模型：inherit → DSH 当前默认模型（读取真实配置，不硬编码）。 */
export function resolveSelection(ctx, project) {
  const wanted = project.model || {}
  if (wanted.provider && wanted.provider !== 'inherit' && wanted.modelId) {
    return { provider: wanted.provider, model: wanted.modelId }
  }
  const defaults = ctx.get('agentDefaultModel')
  if (!defaults) throw new GenerationError('当前环境没有默认模型服务，请在设置中选择模型。', 'no-model')
  const selection = defaults.currentSelection()
  if (!selection?.provider || !selection?.model) throw new GenerationError('DSH 尚未配置默认模型，请先在会话中选择模型。', 'no-model')
  return { provider: selection.provider, model: selection.model, reasoningEffort: selection.reasoningEffort }
}

export function modelLabel(selection) {
  return `${selection.provider}/${selection.model}`
}

/** 从模型输出中提取 JSON（容忍 Markdown 围栏与前后解释）。 */
export function extractJson(text) {
  const raw = String(text || '').trim()
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : raw
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  try { return JSON.parse(candidate.slice(start, end + 1)) } catch { return null }
}

/**
 * 一次真实模型调用。onDelta 收到流式文本增量；signal 取消。
 * 输出达到 max-tokens 且像被截断的 HTML 时自动续写（最多 2 次）。
 */
export async function callModel(ctx, selection, prompt, { signal, onDelta, images = [], system, maxTokens = 32768 } = {}) {
  const llm = ctx.get('llm')
  if (!llm) throw new GenerationError('当前环境没有可用的模型服务（llm）。', 'no-llm')

  const content = [{ type: 'text', text: prompt }]
  for (const image of images) content.push({ type: 'image', attachment: image })

  let text = ''
  let finish = null
  let usage = null
  let continuations = 0

  while (true) {
    const messages = continuations === 0
      ? [{ role: 'user', content }]
      : [
          { role: 'user', content },
          { role: 'assistant', content: [{ type: 'text', text }], source: { kind: 'model', provider: selection.provider, model: selection.model } },
          { role: 'user', content: [{ type: 'text', text: '输出在中途被截断。请从中断处继续输出剩余内容，不要重复已输出的部分，不要任何解释。' }] }
        ]
    const stream = llm.stream({
      provider: selection.provider,
      model: selection.model,
      ...selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {},
      messages,
      ...system ? { system } : {},
      maxTokens,
      signal,
      purpose: 'classroom-activity-studio'
    })
    let roundText = ''
    for await (const chunk of stream) {
      if (signal?.aborted) throw new GenerationError('生成已取消。', 'cancelled')
      if (chunk.type === 'text-delta') {
        roundText += chunk.text
        text += chunk.text
        onDelta?.(chunk.text)
      } else if (chunk.type === 'usage') {
        usage = chunk.usage
      } else if (chunk.type === 'finish') {
        finish = chunk.reason
      }
    }
    if (finish?.kind === 'error') throw new GenerationError(`模型调用失败：${finish.failure?.message || '未知错误'}`, 'model-error')
    if (finish?.kind === 'aborted') throw new GenerationError('生成已取消。', 'cancelled')
    const truncated = finish?.kind === 'max-tokens'
    const htmlIncomplete = /<!DOCTYPE html>/i.test(text) && !/<\/html>\s*$/i.test(text)
    if (truncated && htmlIncomplete && continuations < 2) { continuations++; continue }
    return { text, finish, usage, truncated }
  }
}

/** 智能分级：决定快速 / 标准 / 深度。 */
export function classifyGeneration(project, mode) {
  if (mode && mode !== 'smart') return mode
  const type = project.organization.activityType
  const org = project.organization.participationMode
  if (FAST_TYPES.includes(type) && !['pair-vs', 'group-vs', 'relay', 'group-levels'].includes(org)) return 'fast'
  if (['pair-vs', 'group-vs', 'relay', 'group-levels', 'multi-device'].includes(org)) return 'deep'
  if (['虚拟实验', '情境模拟', '过程演示', '迷宫', '闯关', '拼图'].includes(type)) return 'deep'
  return 'standard'
}

/**
 * 完整生成流程。onEvent 推送真实阶段：
 * {type:'phase', phase, detail} / {type:'delta', text} / {type:'plan', plan}
 * {type:'validation', report, attempt} / {type:'done', html, report, model, plan}
 */
export async function generateArtifact(ctx, project, { signal, onEvent } = {}) {
  const emit = (event) => { try { onEvent?.(event) } catch { /* 事件消费失败不影响生成 */ } }
  const selection = resolveSelection(ctx, project)
  const tier = classifyGeneration(project, project.generation.mode)
  emit({ type: 'phase', phase: 'prepare', detail: `模型 ${modelLabel(selection)}｜${tier === 'fast' ? '快速' : tier === 'deep' ? '深度' : '标准'}生成` })

  if (!project.knowledge.contents.length && !project.knowledge.topic.trim()) {
    throw new GenerationError('请先填写知识清单（至少课题或一条知识点）。', 'empty-knowledge')
  }

  // 深度生成 / 生成前查看方案：先产出设计方案 JSON
  let plan = null
  if (tier === 'deep' || project.generation.previewPlanFirst) {
    emit({ type: 'phase', phase: 'plan', detail: '正在设计教学方案与活动规则…' })
    const planResult = await callModel(ctx, selection, compose('plan', project), { signal, maxTokens: 8192 })
    plan = extractJson(planResult.text)
    if (plan) emit({ type: 'plan', plan })
  }

  const maxAttempts = project.generation.autoRepair ? Math.max(1, project.generation.maxRepairAttempts + 1) : 1
  let html = null
  let report = null
  let lastError = null

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (signal?.aborted) throw new GenerationError('生成已取消。', 'cancelled')
    emit({ type: 'phase', phase: attempt === 1 ? 'generate' : 'repair', detail: attempt === 1 ? '正在生成课堂活动作品…' : `第 ${attempt - 1} 次自动修复…` })

    let result
    if (attempt === 1) {
      result = await callModel(ctx, selection, compose('generate', project, { plan }), {
        signal,
        onDelta: (text) => emit({ type: 'delta', text }),
        maxTokens: 32768
      })
    } else {
      const repairPrompt = compose('repair', project, { report, currentHtml: html })
      result = await callModel(ctx, selection, repairPrompt, { signal, maxTokens: 32768 })
    }

    const candidate = extractHtml(result.text)
    if (!candidate) {
      lastError = '模型输出中没有完整的 HTML 文档（缺少 <!DOCTYPE html> 或 </html>）。'
      report = { items: [{ id: 'doc-complete', dimension: '页面完整性', status: 'failed', detail: lastError }], failed: true, summary: lastError }
      emit({ type: 'validation', report, attempt })
      html = html || null
      continue
    }
    html = candidate

    if (!project.generation.autoValidate) {
      report = { items: [], failed: false, summary: '自动检查已关闭，作品未验证。', method: 'disabled' }
      emit({ type: 'validation', report, attempt })
      break
    }
    report = validateArtifact(html, project)
    emit({ type: 'validation', report, attempt })
    if (!report.failed) break
    lastError = report.summary
    if (attempt === maxAttempts) break
    // 下一轮用 P13 修复；保留当前候选以便修复失败时回退
  }

  if (!html) throw new GenerationError(lastError || '生成失败：没有产出可用作品。', 'no-artifact')

  emit({ type: 'done', html, report, model: modelLabel(selection), plan, tier })
  return { html, report, model: modelLabel(selection), plan, tier, failed: !!report?.failed }
}

/** P11：模型驱动的局部修改。返回 {summary, configPatch, html?, conflicts}。 */
export async function modifyWithModel(ctx, project, instruction, currentHtml, { signal, onEvent, forceHtml = false, retryReason = '' } = {}) {
  const selection = resolveSelection(ctx, project)
  const shortModel = String(selection.model || '').split('/').pop()
  onEvent?.({ type: 'phase', phase: 'modify', detail: forceHtml ? '正在直接修改作品代码…' : `模型 ${shortModel} 正在分析修改…` })
  const result = await callModel(ctx, selection, compose('modify', project, { instruction, currentHtml, forceHtml, retryReason }), {
    signal,
    onDelta: (text) => onEvent?.({ type: 'delta', text }),
    maxTokens: 32768
  })
  const parsed = extractJson(result.text)
  if (!parsed) {
    // 模型直接给了 HTML 的情况
    const html = extractHtml(result.text)
    if (html) return { summary: '按指令更新了作品', configPatch: [], html, conflicts: [], model: modelLabel(selection) }
    throw new GenerationError('模型没有返回可解析的修改结果，请重试或换一种说法。', 'bad-modify-output')
  }
  return {
    summary: String(parsed.summary || '已修改'),
    configPatch: Array.isArray(parsed.configPatch) ? parsed.configPatch : [],
    html: typeof parsed.html === 'string' && parsed.html.includes('<!DOCTYPE') ? extractHtml(parsed.html) : null,
    conflicts: Array.isArray(parsed.conflicts) ? parsed.conflicts : [],
    requiresConfirmation: parsed.requiresConfirmation === true,
    model: modelLabel(selection)
  }
}

/** P09：参考版式视觉解析（模型支持图片理解时）。 */
export async function analyzeReferenceWithModel(ctx, project, reference, imageRef, { signal } = {}) {
  const selection = resolveSelection(ctx, project)
  const llm = ctx.get('llm')
  let supportsImage = false
  try {
    const info = await llm.resolveModelInfo(selection.provider, selection.model, signal)
    supportsImage = (info?.inputModalities || []).includes('image')
  } catch { supportsImage = false }
  if (!supportsImage) {
    return { degraded: true, reason: `当前模型 ${modelLabel(selection)} 不支持图片理解。已保留本地取色结果，可切换到支持视觉的模型后重新解析。` }
  }
  const prompt = compose('analyze-reference', project) + `\n\n本次解析的参考：「${reference.name || reference.id}」，参考范围：${(reference.scopes || []).join('、') || '整体视觉风格'}。`
  const result = await callModel(ctx, selection, prompt, { signal, images: [imageRef], maxTokens: 8192 })
  const parsed = extractJson(result.text)
  if (!parsed) throw new GenerationError('视觉解析结果无法解析为 JSON，请重试。', 'bad-vision-output')
  return { degraded: false, analysis: parsed, model: modelLabel(selection) }
}