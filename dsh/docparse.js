// docparse.js — 知识清单文档导入：TXT / MD / DOCX / XLSX / XLS。
// DOCX/XLSX 用内置 ZIP 读取（node:zlib），不引入大型依赖。
// PDF 与旧版 XLS（BIFF）无法可靠解析时明确说明原因与替代方式。

import { inflateRawSync } from 'node:zlib'

// ── 最小 ZIP 读取器（central directory + local header） ─────────────────────
export function readZip(buffer) {
  const entries = new Map()
  // 找 End of Central Directory（从尾部向前搜签名 0x06054b50）
  let eocd = -1
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 22 - 65536); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd === -1) throw new Error('不是有效的 ZIP/DOCX/XLSX 文件。')
  const count = buffer.readUInt16LE(eocd + 10)
  let offset = buffer.readUInt32LE(eocd + 16)
  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break
    const method = buffer.readUInt16LE(offset + 10)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const nameLen = buffer.readUInt16LE(offset + 28)
    const extraLen = buffer.readUInt16LE(offset + 30)
    const commentLen = buffer.readUInt16LE(offset + 32)
    const localOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLen)
    // local header
    const localNameLen = buffer.readUInt16LE(localOffset + 26)
    const localExtraLen = buffer.readUInt16LE(localOffset + 28)
    const dataStart = localOffset + 30 + localNameLen + localExtraLen
    const raw = buffer.subarray(dataStart, dataStart + compressedSize)
    let data
    if (method === 0) data = raw
    else if (method === 8) data = inflateRawSync(raw)
    else { offset += 46 + nameLen + extraLen + commentLen; continue }
    entries.set(name, data)
    offset += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

function xmlText(xml) {
  return xml
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
}

/** DOCX：word/document.xml 按段落提取，保留表格单元格分隔。 */
export function parseDocx(buffer) {
  const entries = readZip(buffer)
  const doc = entries.get('word/document.xml')
  if (!doc) throw new Error('DOCX 中没有找到正文（word/document.xml）。')
  const xml = doc.toString('utf8')
  const paragraphs = []
  const paraRe = /<w:p\b[\s\S]*?<\/w:p>/g
  let match
  while ((match = paraRe.exec(xml))) {
    const chunk = match[0]
    const texts = [...chunk.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map(m => xmlText(m[1]))
    const line = texts.join('')
    if (line.trim()) paragraphs.push(line)
  }
  return { text: paragraphs.join('\n'), lines: paragraphs, warnings: [] }
}

/** XLSX：sharedStrings + 第一个工作表，按行提取单元格。 */
export function parseXlsx(buffer) {
  const entries = readZip(buffer)
  const shared = []
  const ss = entries.get('xl/sharedStrings.xml')
  if (ss) {
    const xml = ss.toString('utf8')
    for (const si of xml.match(/<si>[\s\S]*?<\/si>/g) || []) {
      const texts = [...si.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => xmlText(m[1]))
      shared.push(texts.join(''))
    }
  }
  const sheetName = [...entries.keys()].filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0]
  if (!sheetName) throw new Error('XLSX 中没有找到工作表。')
  const xml = entries.get(sheetName).toString('utf8')
  const lines = []
  for (const row of xml.match(/<row\b[\s\S]*?<\/row>/g) || []) {
    const cells = []
    for (const cell of row.match(/<c\b[\s\S]*?(?:<\/c>|\/>)/g) || []) {
      const type = (cell.match(/\bt="([^"]+)"/) || [])[1]
      const vMatch = cell.match(/<v>([\s\S]*?)<\/v>/)
      const isMatch = cell.match(/<is>[\s\S]*?<t(?:\s[^>]*)?>([\s\S]*?)<\/t>[\s\S]*?<\/is>/)
      let value = ''
      if (type === 's' && vMatch) value = shared[Number(vMatch[1])] ?? ''
      else if (type === 'inlineStr' && isMatch) value = xmlText(isMatch[1])
      else if (vMatch) value = xmlText(vMatch[1])
      cells.push(value)
    }
    const line = cells.filter(c => String(c).trim()).join('｜')
    if (line.trim()) lines.push(line)
  }
  return { text: lines.join('\n'), lines, warnings: ['表格按行导入，单元格用「｜」分隔，请在预览中确认拆分。'] }
}

/** 入口：按扩展名与内容分派。返回 {text, lines, warnings} 或抛出带原因的 Error。 */
export function parseDocument(fileName, buffer) {
  const name = String(fileName || '').toLowerCase()
  if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.csv')) {
    const text = buffer.toString('utf8').replace(/^\uFEFF/, '')
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    return { text, lines, warnings: [] }
  }
  if (name.endsWith('.docx')) return parseDocx(buffer)
  if (name.endsWith('.xlsx')) return parseXlsx(buffer)
  if (name.endsWith('.doc')) throw new Error('旧版 .doc 格式无法可靠解析。请用 Word 另存为 .docx，或直接复制文本粘贴。')
  if (name.endsWith('.xls')) throw new Error('旧版 .xls 格式无法可靠解析。请用 Excel 另存为 .xlsx，或直接复制文本粘贴。')
  if (name.endsWith('.pdf')) throw new Error('PDF 文本解析在当前离线环境不可靠（扫描版与复杂排版无法保证正确）。请复制 PDF 中的文字后批量粘贴，或另存为 TXT/DOCX 再导入。')
  if (name.endsWith('.pptx') || name.endsWith('.ppt')) throw new Error('PPT 适合作为「参考版式」而不是知识清单来源。请在参考版式模块上传，或复制其中的文字粘贴。')
  // 未知扩展名：尝试当纯文本
  const text = buffer.toString('utf8')
  if (/[\x00-\x08\x0e-\x1f]/.test(text.slice(0, 2000))) throw new Error(`无法识别「${fileName}」的格式。支持 TXT / MD / CSV / DOCX / XLSX，其他格式请复制文本粘贴。`)
  return { text, lines: text.split(/\r?\n/).map(l => l.trim()).filter(Boolean), warnings: ['按纯文本尝试读取，请确认内容正确。'] }
}

/** 批量粘贴拆分：按行/编号/分号切分，供预览确认。 */
export function splitPasted(text) {
  const raw = String(text || '').replace(/\r\n/g, '\n')
  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean)
  const items = []
  for (const line of lines) {
    // 去掉行首编号：1. / 1、/ (1) / ①
    const cleaned = line.replace(/^[\(（]?\d+[\)）\.、．:：]\s*/, '').replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '')
    if (cleaned.includes('；') && cleaned.length > 30) {
      for (const part of cleaned.split('；')) { if (part.trim()) items.push(part.trim()) }
    } else if (cleaned) {
      items.push(cleaned)
    }
  }
  return items
}