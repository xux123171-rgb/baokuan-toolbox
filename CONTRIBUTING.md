# 参与贡献

感谢你愿意让这个项目变得更好！这是一个开放的内容拆解工具，任何形式的贡献都受欢迎。

## 你可以做什么

- **扩充钩子公式**：往 `src/data/hooks.json` 添加新公式，每条需带 `template / example / on_screen / trap / match 正则 / score_base` 等字段
- **补充拆解案例**：在原始数据里加案例，然后运行 `python3 scripts/build_data.py` 重新生成结构化数据
- **改进评分规则**：`src/lib/scoring.ts` 里的 6 维规则和正则，欢迎提出更合理的权重与信号
- **修 bug / 加功能**：UI、导出、可访问性、移动端体验等

## 开发流程

```bash
npm install          # 安装依赖
npm run dev          # 本地开发
npm run validate     # 数据契约校验
npm test             # 引擎单元测试
npm run build        # 类型检查 + 构建
```

提交前请确认：
1. `npm run validate` 通过（数据结构没退化）
2. `npm test` 通过（评分/拆解逻辑没被破坏）
3. `npm run build` 通过（TypeScript 严格模式无报错）
4. 若改了数据，附上数据来源或说明

## 数据规范

本项目的核心理念是「数据不是给人看的清单，而是给机器跑的规则」。因此：

- 钩子公式**必须**带 `match` 正则、`template` 模板和 `trap` 翻车点，不能只是纯文本
- 拆解案例**必须**带 `dna`（逐镜、关键词、情绪曲线、转化逻辑）
- `scripts/validate-data.mjs` 会强制校验这些字段，缺字段会导致校验失败

## 行为准则

友善、尊重、就事论事。提交 Issue 或 PR 时请描述清楚问题和复现步骤。

## 许可证

贡献即表示你同意本项目以 [MIT](LICENSE) 许可证发布。
