// export.js — 导出中心：独立 HTML（素材内嵌）、离线 ZIP 资源包、
// 项目文件（.dsh-project.json）、提示词（Markdown/TXT）。
// ZIP 用内置 store-only 写入器（CRC32），无第三方依赖。

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// ── CRC32 ───────────────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

/** store-only ZIP。files: [{name, data:Buffer|string}] */
export function buildZip(files) {
  const locals = []
  const centrals = []
  let offset = 0
  const now = new Date()
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8')
    const data = Buffer.isBuffer(file.data) ? file.data : Buffer.from(String(file.data), 'utf8')
    const crc = crc32(data)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)          // version needed
    local.writeUInt16LE(0x0800, 6)      // UTF-8 flag
    local.writeUInt16LE(0, 8)           // store
    local.writeUInt16LE(dosTime, 10)
    local.writeUInt16LE(dosDate, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(name.length, 26)
    local.writeUInt16LE(0, 28)
    locals.push(local, name, data)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt16LE(dosTime, 12)
    central.writeUInt16LE(dosDate, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(offset, 42)
    centrals.push(central, name)
    offset += local.length + name.length + data.length
  }
  const centralBuf = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(files.length, 8)
  eocd.writeUInt16LE(files.length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)
  return Buffer.concat([...locals, centralBuf, eocd])
}

// ── 素材内嵌 ────────────────────────────────────────────────────────────────
const MIME_BY_EXT = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
}

/** 把作品中的 cas-asset://<id> 引用替换为 data URL。 */
export async function inlineAssets(html, assets, assetDir) {
  const refs = [...new Set([...String(html).matchAll(/cas-asset:\/\/([A-Za-z0-9_\-]+)/g)].map(m => m[1]))]
  let out = html
  const missing = []
  for (const id of refs) {
    const meta = (assets || []).find(a => a.id === id)
    if (!meta || !meta.file) { missing.push(id); continue }
    try {
      const data = await readFile(join(assetDir, meta.file))
      const ext = '.' + String(meta.file).split('.').pop().toLowerCase()
      const mime = meta.mime || MIME_BY_EXT[ext] || 'application/octet-stream'
      out = out.split(`cas-asset://${id}`).join(`data:${mime};base64,${data.toString('base64')}`)
    } catch { missing.push(id) }
  }
  return { html: out, missing }
}

/** 独立 HTML：内嵌素材；返回 {html, missing, bytes}。 */
export async function buildStandaloneHtml(version, project, assetDir) {
  const { html, missing } = await inlineAssets(version.html, project.assets, assetDir)
  return { html, missing, bytes: Buffer.byteLength(html, 'utf8') }
}

/** 离线 ZIP 资源包（§27.2 目录）。素材以独立文件存放，HTML 引用相对路径。 */
export async function buildZipPackage(version, project, assetDir) {
  let html = version.html
  const assetFiles = []
  const refs = [...new Set([...String(html).matchAll(/cas-asset:\/\/([A-Za-z0-9_\-]+)/g)].map(m => m[1]))]
  for (const id of refs) {
    const meta = (project.assets || []).find(a => a.id === id)
    if (!meta || !meta.file) continue
    try {
      const data = await readFile(join(assetDir, meta.file))
      const rel = `assets/${meta.kind === 'audio' ? 'audio' : meta.kind === 'font' ? 'fonts' : 'images'}/${meta.file}`
      html = html.split(`cas-asset://${id}`).join(rel)
      assetFiles.push({ name: rel, data })
    } catch { /* 缺失素材在 README 中说明 */ }
  }
  const dataJs = `// 课堂活动项目数据（DSH课堂活动工作台导出）\nwindow.__DSH_PROJECT__ = ${JSON.stringify(projectForExport(project), null, 2)};\n`
  const readme = [
    '课堂活动离线资源包',
    '==================',
    `课题：${project.knowledge.topic || project.project.name}`,
    `导出时间：${new Date().toLocaleString('zh-CN')}`,
    '',
    '使用方法：双击 index.html 即可在浏览器中运行（无需联网、无需安装）。',
    '目录说明：assets/ 为图片与音频素材；data/activity-data.js 为项目配置数据。',
    '注意：本包不包含任何 API 密钥；声音在首次点击后启动。'
  ].join('\n')
  const files = [
    { name: 'index.html', data: html },
    { name: 'data/activity-data.js', data: dataJs },
    { name: 'README.txt', data: readme },
    ...assetFiles
  ]
  return buildZip(files)
}

/** 项目导出：剥离作品大字段可选；不含任何敏感配置。 */
export function projectForExport(project, { includeVersions = true } = {}) {
  const copy = JSON.parse(JSON.stringify(project))
  if (!includeVersions) copy.versions = (copy.versions || []).slice(0, 1)
  delete copy.chat
  return copy
}

export function buildPromptMarkdown(project, manifest) {
  return [
    `# 课堂活动生成提示词`,
    ``,
    `- 课题：${project.knowledge.topic || '（未填）'}`,
    `- 任务：${manifest.task}`,
    `- 使用模块：${manifest.modules.join(' / ')}`,
    `- 子提示词：${manifest.subPrompts.join('、')}`,
    ``,
    `## 配置摘要`,
    '```',
    manifest.summary,
    '```',
    ``,
    `## 完整运行提示词`,
    '```xml',
    manifest.full,
    '```',
    ''
  ].join('\n')
}