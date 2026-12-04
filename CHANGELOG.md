# 更新日志

本项目的所有重要变更都会记录在此文件。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### 新增
- 免费 API 一键预设：设置页提供智谱 GLM Flash（推荐，永久免费、输出干净 JSON）、智谱 GLM 4.7、Groq、魔搭 ModelScope 四家预设，一键填入 base_url 与模型名，附申请 Key 直链
- AI 请求健壮性：免费模型 429 限流自动重试（最多 3 次）；自动识别推理模型（4.7/4.5/R1 等）并关闭思考，避免 token 耗尽导致正文为空
- 可调节的 6 维评分权重：设置页提供滑块，按赛道偏好调整各维度重要性，自动归一化并实时影响工作台评分
- 案例库加载更多：初始显示 12 条，点击逐步展开，避免长列表
- 单元测试：`npm test`，用 Node 内置 test runner + esbuild 打包，覆盖评分、匹配、拆解、数据契约、AI 通道共 19 项，零新增依赖
- 12 条结构范式案例，案例库从 36 扩到 48 条（每赛道 4 条）

### 修复
- 具体性评分的中文数字误报："千万别"被误判为"千万"数字，已加否定词排除
- AI 返回解析：兼容 ```json 代码块与前后解释文字，避免模型格式偏差导致降级为本地引擎

## [1.0.0] - 2026-12-05

### 新增
- 拆解工作台：贴文案 → 6 维可解释评分、命中公式、结构拆解、改编脚本、A/B 变体、屏幕文字、翻车提醒
- 案例库：36 条带 Viral DNA 的深度拆解，支持赛道筛选与搜索
- 我的报告：本地保存历史报告，一键复制 Markdown
- 设置：可选接入 OpenAI 兼容 API 做 AI 增强，AI 不可用时自动降级
- 结构化钩子公式库，每条含 template / trap / match 正则 / score_base
- 数据契约校验脚本 `npm run validate`
- 本地规则评分引擎（中文分词、中文数字识别）

### 技术
- React 18 + TypeScript 严格模式 + Vite 5
- 纯静态、无后端、本地优先

[1.0.0]: https://github.com/xux123171-rgb/baokuan-toolbox/releases/tag/v1.0.0
