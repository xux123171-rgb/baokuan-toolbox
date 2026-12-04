# 爆款工作台

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

> 把爆款拆成可执行的规则 —— 一个本地优先、可解释的中文爆款内容拆解工具。

**[English](README.en.md)** | 在线演示：**https://xux123171-rgb.github.io/baokuan-toolbox/**

贴一段文案，立刻得到**钩子诊断 + 6 维可解释评分 + 结构拆解 + 改编脚本 + A/B 变体**。纯前端、无需后端、无需注册，数据只存在你自己的浏览器里。

![拆解工作台](docs/screenshots/workbench.png)

<p align="center">
  <img src="docs/screenshots/hookforge.png" width="49%" alt="钩子工坊" />
  <img src="docs/screenshots/toolbox.png" width="32%" alt="工具箱" />
  <img src="docs/screenshots/mobile.png" width="16%" alt="移动端" />
</p>

## 功能

| 模块 | 说明 |
|---|---|
| ⚡ 拆解工作台 | 三种模式：**单条精拆**（贴文案 → 6 维评分 + 命中公式 + 报告 + 改编脚本 + A/B 变体 + 屏幕文字 + 翻车提醒，可选 AI 增强）、**批量拆解**（每行一条、最多 20 条，本地引擎快速出分并排序，一键保存/导出）、**A/B 对比**（两版文案并排评分，逐维度找差距，胜者与最大差距维度一目了然） |
| 🪝 钩子工坊 | 输入主题词，基于 39 条结构化钩子公式**本地批量生成钩子文案**（6/12/20/39 条可选，可重掷换一批），每条附屏幕文字建议与翻车点；公式库可按类别浏览；生成结果一键「送工作台评分」 |
| 🧰 工具箱 | 七件创作工具，全部本地计算：**脚本节拍器**（按句切节拍 + 自动标结构角色 + 时间轴 + 节奏诊断）、**标题工坊**（12 条标题公式 + 小红书 20 字长度体检）、**话题标签推荐**（赛道池 + 文案关键词联想）、**选题灵感**（10 条选题公式 × 赛道落点词典，解决「今天拍什么」）、**发布时间参考**（四平台经验时段 + 按当前时间算下一个推荐窗口）、**数据漏斗估算**（输入播放量，按行业基准估完播/赞/评/藏/粉三档区间）、**口播化改写**（书面腔转口播腔：高置信词典替换 + 长句拆分建议 + 口语化评分） |
| 🩺 发布体检 | **合规体检**：本地词库检测广告法极限词、夸大功效、诱导互动、医疗宣称四类风险表达，逐条给出建议替换词与风险等级（⚠️ 仅提示、不阻断，最终判断请以人工为准）；**口播时长估算**：按 250 字/分钟含标点停顿实时估算；**平台适配**：按字数给出抖音/小红书/公众号/B站 四平台的适配状态与发布建议；输入框实时显示字数与时长，批量拆解结果行也带时长标签，CSV 导出新增「口播时长/合规等级」两列 |
| 📚 案例库 | 48 条深度拆解，每条带 Viral DNA（逐镜时间轴 / 关键词锚点 / 情绪曲线 / 转化逻辑），可按赛道筛选、搜索，支持 **★ 收藏**与「已收藏」筛选 |
| 🗂 我的报告 | 本地保存历史报告（最多 50 条），可展开回看全文、复制 Markdown、下载 `.md`；顶部**统计仪表盘**：累计拆解 / 平均分 / 最高分 / AI 占比 / 总分趋势折线 / 评级分布 / 最常拆赛道 |
| ⚙️ 设置 | 可调 6 维评分权重（自动归一化）、免费 API 一键预设（智谱 GLM 等）、可选接入 OpenAI 兼容 API；**一键备份/恢复**：报告 + 配置导出为 JSON 文件、换设备导入（API Key 永不写入备份文件） |

**顺手的小功能**：输入框 `Ctrl/⌘ + Enter` 快速拆解；报告各段（钩子/结构/脚本/变体）独立复制；单条、批量、对比结论都能复制或下载 `.md`，批量结果可**导出 CSV**（Excel 友好）；**生成分享卡 PNG**——把评分结果画成一张图，直接发群里；**暗色模式**——顶栏一键切换（跟随系统 / 亮色 / 暗色），暗色对比度实测 ≥4.5:1；**PWA 支持**——可安装到桌面/手机主屏，Service Worker 离线缓存，断网也能用本地引擎。界面采用编辑杂志风格，暖纸配色、衬线标题、等宽数字，正文对比度达 WCAG AA，支持减少动效偏好与移动端。

**运行模式**：
- **本地引擎（默认）**：零配置、离线可用，评分与拆解完全在本机完成，隐私友好。
- **AI 增强（可选）**：填入 API Key 后改编脚本更灵活；Key 只存本机浏览器，AI 不可用时自动降级，功能不中断。

**免费 AI Key 推荐**：设置页内置一键预设，推荐 **[智谱 GLM Flash](https://open.bigmodel.cn/)**（`glm-4-flash-250414`，永久免费、国内直连、输出干净 JSON）；也支持智谱 4.7 推理模型、Groq、魔搭 ModelScope。申请 Key 后在设置页粘贴即可，前端直连、无需后端。付费或免费额度以各平台官方页面为准。

## 快速开始

```bash
npm install
npm run dev        # 开发模式 → http://localhost:5173
```

生产构建与预览：

```bash
npm run build      # 类型检查 + 打包到 dist/
npm run preview    # 本地预览构建产物
```

数据自检与单元测试：

```bash
npm run validate   # 校验结构化数据契约
npm test           # 运行 97 项单元测试（评分/拆解/钩子/对比/统计/备份/主题/CSV/合规/适配/节拍/标题/标签/选题/时段/漏斗/口播改写，零新增依赖）
```

更多用法见 **[docs/USAGE.md](docs/USAGE.md)**（图文使用手册）。

## 为什么不做一个"静态清单"

很多同类工具只是给人看的钩子清单，机器无法使用。这里的数据是**可执行结构**：

- `hooks.json` 里每条钩子都带 `template / trap / match 正则 / score_base`，可被程序自动匹配和打分
- 评分不是黑箱：每个分数都附带**命中证据**和**改进建议**
- 贴文案即出报告：从"看别人怎么做"变成"我这段该怎么改"

## 项目结构

```
src/
├── types.ts              # 数据契约（核心）
├── data/
│   ├── tracks.json       # 12 赛道
│   ├── breakdowns.json   # 48 条拆解（含 Viral DNA）
│   └── hooks.json        # 39 条结构化钩子公式
├── lib/
│   ├── scoring.ts        # 可解释 6 维评分引擎
│   ├── analyzer.ts       # 拆解引擎（本地规则 + AI 增强双通道）
│   ├── hookforge.ts      # 钩子生成引擎（模板槽位词典）
│   ├── compare.ts        # A/B 对比引擎
│   ├── stats.ts          # 报告统计 + SVG 迷你趋势图
│   ├── sharecard.ts      # 评分分享卡 Canvas 绘制
│   ├── csv.ts            # 批量结果 CSV 导出
│   ├── theme.ts          # 主题解析（跟随系统/亮/暗）
│   ├── storage.ts        # 本地持久化 + Markdown 导出 + 备份/收藏
│   └── useToast.ts
├── pages/                # 5 个页面（工作台 / 钩子工坊 / 案例库 / 报告 / 设置）
└── App.tsx
public/                   # PWA：manifest、Service Worker、图标
scripts/
├── build_data.py         # 原始数据 → 结构化数据（构建期）
└── validate-data.mjs     # 数据契约校验
```

## 数据来源

原始数据（36 条拆解 + 12 赛道）由项目作者整理，`scripts/build_data.py` 将其升级为结构化数据，并补充 12 条结构范式案例（共 48 条）：
- 每条拆解补充 `dna`（钩子点 / 逐镜 beats / 关键词 / 情绪曲线 / 转化逻辑）和质量分
- 钩子库重建为带 `template / example / on_screen / trap / match 正则 / score_base` 的可执行结构

运行 `python3 scripts/build_data.py` 可从源数据重新生成（源数据路径见脚本头部，需按本地路径调整）。

## 技术栈

React 18 + TypeScript + Vite 5。无 UI 框架、无后端、无数据库——刻意保持简单，方便任何人克隆后直接跑起来。

## 参与贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。欢迎扩充钩子公式、补充拆解案例、改进评分规则。

**Roadmap（欢迎认领）**：
- [ ] 更多赛道与拆解案例（当前 12 赛道 / 48 案例，目标 20 赛道 / 100 案例）
- [ ] 更多钩子公式与方言/垂类变体
- [ ] 报告数据可视化增强（雷达图、历史对比）
- [ ] 英文界面（i18n）
- [ ] 更多免费 AI 供应商预设

仓库附带现成的 GitHub Actions CI 配置（[docs/ci-workflow.yml](docs/ci-workflow.yml)）：push/PR 时自动跑数据校验、单元测试与生产构建。启用方式是把该文件复制到 `.github/workflows/ci.yml`（用带 `workflow` 权限的令牌推送，或在 GitHub 网页端新建文件粘贴），主分支即可持续验证。

## 许可证

[MIT](LICENSE) · Copyright (c) 2026 xux123171-rgb
