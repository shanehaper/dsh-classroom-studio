# DSH 课堂活动工作台（dsh-classroom-studio）

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.3.0--rc.x-4B6BFB)](https://github.com/deepseek-ai/deepseek-harness)
[![Version](https://img.shields.io/badge/version-1.1.2-8A5CF6)](./package.json)
[![在线展示](https://img.shields.io/badge/在线展示-GitHub%20Pages-4d8dff)](https://shanehaper.github.io/dsh-classroom-studio/)

> 🌐 **在线展示网页**：<https://shanehaper.github.io/dsh-classroom-studio/>

面向 **DeepSeek Harness (DSH)** 的一体化 AI 课堂活动设计与生成工作台，服务教师、教学设计人员与教研人员，覆盖全学段全学科。

输入知识清单与组织形式要求，即可调用 DSH 已配置的大模型，真实生成可交互、可离线运行的课堂活动，并支持自然语言修改、版本管理与多格式导出。

> Classroom Activity Studio — an AI-powered interactive classroom activity design and generation workbench plugin for DeepSeek Harness (DSH). Built-in preview, natural-language editing, version management and offline HTML export.

---

## 生成效果演示

下面是**由本工作台真实生成并导出的独立 HTML 互动课件**（「光的反射定律」演示）的实际运行效果——导出的 HTML 内嵌全部素材，无需网络或服务器，双击即可在浏览器中离线运行：

![生成效果演示：光的反射定律互动课件](docs/screenshots/demo-generation.gif)

- **实时光学模拟**：拖动入射角滑杆或点击预设角度（0° / 30° / 45° / 60°），反射光线与角度数值实时对称更新。
- **知识点卡片联动**：逐条点击右侧知识卡片完成本课小结（分居法线两侧、反射角等于入射角、三线共面、光路可逆）。
- **课堂演示控制**：支持暂停 / 重置演示、法线与角度标注开关、折转光屏、声音开关与全屏展示。

## 界面展示

| 知识清单与实时作品预览 | 组织形式（三层联动） |
| :---: | :---: |
| [![知识清单](docs/screenshots/01-knowledge-list.png)](docs/screenshots/01-knowledge-list.png) | [![组织形式](docs/screenshots/02-organization.png)](docs/screenshots/02-organization.png) |
| 单元 / 课题 / 年级 / 教学目标与知识点清单，右侧实时预览「光的反射定律」演示活动 | 13 种课堂组织形式 × 15 类活动类型 × 17 种交互方式，未选组合由 AI 智能适配 |

| 版式设计 | 版面风格库 |
| :---: | :---: |
| [![版式设计](docs/screenshots/03-layout-design.png)](docs/screenshots/03-layout-design.png) | [![版面风格](docs/screenshots/04-style-presets.png)](docs/screenshots/04-style-presets.png) |
| 布局缩略图、字体字号、预设色板与自定义颜色，支持设计参数锁定 | 50 种真实可区分的视觉风格（S01–S50），支持搜索、收藏与融合权重 |

点击任意截图可查看原图。

## 核心能力

- **知识清单**：单元 / 主题 / 年级 / 教学目标 / 知识点列表；支持手动输入、批量粘贴（拆分预览确认）、文档导入（TXT / MD / CSV / DOCX / XLSX，内置解析器）。
- **组织形式**：13 种课堂组织形式 × 15 类 60+ 活动类型 × 17 种交互方式，三层选择 + 参数联动提示。
- **活动规则**：智能混合型参数面板——基础参数 + 按活动类型动态展示的高级参数 + 自适应评价反馈与教师控制。
- **版式设计**：画布比例 / 布局缩略图 / 字体字号（1920×1080 基准字号表）/ 12 预设色板与自定义颜色 / 背景设计；分组折叠 + 设计锁定（数据层强制生效）。
- **动效与声音**：11 种动效预设 + 独立动效预览画布；声音五子模块（背景音乐 / 操作音效 / 反馈音效 / 语音播报 / 自定义音频），WebAudio 程序化试听。
- **版面风格**：50 种风格配置（S01–S50），分类筛选 / 搜索 / 收藏 / 多风格融合权重 / 关键词 / AI 描述助手 / 负向约束。
- **参考版式**：图片上传 / 粘贴 / 拖拽，本地取色，局部框选，参考范围与强度；模型支持图片输入时可 AI 视觉解析，教师配置优先回填。
- **真实生成**：Host 侧通过 DSH `llm` 服务流式调用当前默认模型（或项目指定模型），模块化提示词编排（L0–L8 / P01–P13），静态检查 + 自动修复（≤ 3 次），可取消。
- **隔离预览**：sandbox iframe（无 same-origin），设备尺寸模拟、缩放、重载、背景切换、全屏专注。
- **AI 修改**：参数化修改优先（字号 / 颜色 / 音量 / 时长 / 开关由程序直接完成并双向同步），复杂修改走最小范围协议；也可在 DSH 会话中通过 `classroom_*` Agent 工具直接操作。
- **项目与版本**：自动保存（revision 冲突保护）、历史版本恢复 / 另存、模板中心（活动 / 风格 / 组织 / 版式）、素材管理（引用检查）。
- **多格式导出**：
  - 独立 HTML（素材内嵌，双击离线运行）
  - 离线 ZIP 资源包
  - 项目文件 `.dsh-project.json`（可重新导入恢复）
  - 生成提示词 Markdown / TXT

## 环境要求

- **DeepSeek Harness（DSH）**：`0.3.0-rc.2` 及以上（含 DSH Desktop 桌面版，推荐）
- 大模型配置：在 DSH 中配置好可用模型与对应密钥；密钥由 DSH 自身凭证体系保管，插件不单独保存 API Key

## 安装与启用

仓库已包含构建好的 `lib/client.js`，克隆或下载后无需先构建即可安装：

```bash
git clone https://github.com/shanehaper/dsh-classroom-studio.git
```

然后在 DSH 中任选一种方式安装：

1. **插件管理器安装本地目录**：打开 DSH「插件」页 →「添加插件」，选择刚克隆/解压的目录；或在会话中让 AI 调用 `plugin_manager` 的 `install_bundle` 安装该绝对路径。
2. **加入 profile 本地包**：作为本地 bundle 依赖加入 DSH profile 的依赖与 bundle 列表，并保留默认 patch（`cordis.patch.yml`）。

启用后，在 DSH 顶部工作台切换器中即可看到并打开「课堂活动工作台」。

## 使用流程

1. 新建活动，在「知识清单」填写课题、年级、教学目标与知识点（可批量粘贴或导入文档）。
2. 在「组织形式」「活动规则」「版式设计」「动效设计」「声音设计」「版面风格」中按需调整，未选参数可由 AI 自动补全；需要锁定的设计组可单独锁定。
3. 点击「生成课堂活动」，在右侧隔离沙箱预览中实际操作验证。
4. 在下方「AI 修改」输入自然语言要求（例如「将标题改为 60px 红色字体，其他保持不变」），或打开完整 DSH 会话协作修改。
5. 满意后导出 **HTML**（课堂投影离线使用）或 **ZIP** 资源包，也可存入模板中心复用。

也可以在任意 DSH 会话中让 AI 使用 `classroom_project_save`、`classroom_generate`、`classroom_modify`、`classroom_export` 等工具操作工作台。

## 数据与隐私

- 业务数据保存在本机 `<DSH_HOME>/classroom-activity-studio/`：
  - 项目数据：`projects.json`
  - 用户上传素材：`assets/`
- **上述本机运行数据不会包含在本开源仓库中**，仓库已通过 `.gitignore` 排除。
- 插件不读取或外发模型 API 密钥，密钥仅保存在 DSH 自身的凭证体系中。
- 导出的 HTML 文件不依赖工作台或网络即可运行。

## 开发与构建

- **Host 半区**：`dsh/*.js`（原生 ESM，无构建步骤）。
- **Client 半区**：`client-parts/*.js` 按固定顺序拼接为同一闭包作用域下的单文件 `lib/client.js`。

修改 `client-parts/` 中的模块后，在仓库根目录运行 PowerShell 构建脚本：

```powershell
.\build-client.ps1
```

脚本会按依赖顺序拼接 `00-open.js` 至 `14-root.js`（共 13 个模块）并写入 `lib/client.js`。

## 目录结构

```text
dsh-classroom-studio/
├── client-parts/        # Client 半区模块化源码（UI 面板、设计器、预览、管理等）
├── dsh/                 # Host 半区 ESM 源码（schema、提示词、生成、校验、导出、路由与工具）
├── lib/
│   └── client.js        # 由 build-client.ps1 生成的浏览器半区产物
├── docs/                # 功能详情与展示截图
│   ├── DETAIL.md
│   ├── preview-fruit-battle.png
│   └── screenshots/     # README 展示截图与生成效果动图
├── locale/              # 中英文案资源
├── build-client.ps1     # Client 构建脚本
├── cordis.patch.yml     # DSH bundle 挂载配置
├── icon.svg
├── package.json
├── LICENSE              # MIT License
└── README.md
```

## 已知限制

- PDF / 旧版 DOC / XLS 导入不可靠时会提示替代方式（复制粘贴或另存为新格式）。
- AI 视觉解析依赖所选模型支持图片输入；不支持时自动降级为本地取色并明确标注。
- 多终端互动、在线语音等在线增强能力依赖外部服务，离线导出时会标注。
- 静态检查不替代运行验证：交互行为需在预览中实际操作确认。

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源，保留原软件著作权与许可声明（`Copyright (c) 2026 Nick`）。
