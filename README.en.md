# Baokuan Toolbox (爆款工作台)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)

> Deconstruct viral short-video copy into executable rules — a local-first, explainable Chinese content analysis workbench.

[简体中文](README.md) | Live demo: **https://xux123171-rgb.github.io/baokuan-toolbox/**

Paste a piece of short-video script and instantly get **hook diagnosis + 6-dimension explainable scoring + structure breakdown + rewrite script + A/B variants**. Pure frontend — no backend, no sign-up, and all data stays in your own browser.

![Workbench](docs/screenshots/workbench.png)

## Features

| Module | Description |
|---|---|
| ⚡ Breakdown Workbench | Three modes: **Single** (6-dim scoring + matched hook formulas + full report + rewrite script, optional AI enhancement), **Batch** (up to 20 lines, scored and ranked locally, export to Markdown/CSV), **A/B Compare** (side-by-side scoring, per-dimension gap analysis, winner verdict) |
| 🪝 Hook Forge | Type a topic and the local template engine fills it into **39 structured hook formulas** (74-slot dictionary), generating 6/12/20/39 hooks at once with on-screen text and anti-pattern notes; results can be sent to the Workbench for scoring |
| 📚 Case Library | 48 deep breakdowns with Viral DNA (beat-by-beat timeline / keyword anchors / emotion curve / conversion logic), filterable by track, searchable, with **★ favorites** |
| 🗂 Reports | Local history (up to 50), expandable full-text view, Markdown copy/download; **stats dashboard**: total count / average / best score / AI ratio / trend sparkline / grade distribution / top tracks |
| ⚙️ Settings | Adjustable 6-dimension weights (auto-normalized), one-click free API presets (Zhipu GLM etc.), optional OpenAI-compatible AI; **backup & restore** (JSON export/import; API keys are never written into backups) |

**Extras**: `Ctrl/⌘ + Enter` quick breakdown; per-section copy buttons; **share-card PNG export** (canvas-rendered score card); **dark mode** (system / light / dark, contrast verified ≥ 4.5:1); **PWA** — installable, offline-capable via Service Worker. Editorial-magazine UI with warm-paper palette, serif display type and mono numerals, WCAG AA contrast.

**Run modes**:
- **Local engine (default)**: zero-config, works offline, fully on-device — privacy friendly.
- **AI enhancement (optional)**: paste an API key for more flexible rewrites; the key stays in your browser and the app falls back to the local engine when AI is unavailable.

**Free AI key**: built-in presets recommend [Zhipu GLM Flash](https://open.bigmodel.cn/) (`glm-4-flash-250414`, free, JSON-clean output); Groq and ModelScope presets are also included. Frontend connects directly — no backend needed.

## Quick start

```bash
npm install
npm run dev        # dev mode → http://localhost:5173
npm run build      # type-check + bundle to dist/
npm run preview    # preview the build
npm run validate   # validate structured data contracts
npm test           # 44 unit tests (zero extra dependencies)
```

## Why not "just a static list"

Most similar tools are human-readable hook lists that machines cannot use. Here the data is **executable structure**:

- Every hook in `hooks.json` carries `template / trap / match regex / score_base` — matched and scored programmatically
- Scoring is explainable: every dimension ships with matched evidence and improvement tips
- Paste → report: from "see how others did it" to "how should I fix mine"

## Tech stack

React 18 + TypeScript + Vite 5. No UI framework, no backend, no database — intentionally simple so anyone can clone and run.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). PRs welcome: more hook formulas, more case breakdowns, scoring improvements, i18n. A ready-made GitHub Actions CI config ships at [docs/ci-workflow.yml](docs/ci-workflow.yml).

## License

[MIT](LICENSE) · Copyright (c) 2026 xux123171-rgb
