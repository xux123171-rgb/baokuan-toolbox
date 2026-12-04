# 更新日志

本项目的所有重要变更都会记录在此文件。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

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
