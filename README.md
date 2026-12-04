# 爆款工具箱 · 我的私用手册

一个能一直更新的创作者工具箱：爆款赛道库、拆解库、舞蹈专区、拍摄、剪辑、文案、热点日历、避坑库 + 登录、积分、邀请推广、会员、社区、后台。

不是纯 HTML 静态页，是 **前端 + 后端 + 数据库** 的完整应用。

## 快速跑起来

```bash
npm install
cp .env.example .env
# 去 https://supabase.com 建项目，把 URL 和 anon key 填到 .env
# 在 Supabase SQL Editor 里先跑 supabase/schema.sql，再跑 supabase/seed.sql
npm run dev
# 打开 http://localhost:5173
```

手机和电脑打开同一个地址都能用。手机是底部导航，电脑是左侧边栏。

## 推到 GitHub

```bash
git init
git add .
git commit -m "feat: 爆款工具箱完整版"
git branch -M main
git remote add origin https://github.com/你的用户名/baokuan-toolbox.git
git push -u origin main
```

## 怎么更新内容（不用改代码）

- 赛道 / 案例 / 文案都在 `src/data/*.json` 里，改 JSON 就能更新。
- 也可以在应用里的「我的后台」直接新增赛道和案例，会写到数据库。
- 详细看 `docs/UPDATE.md`

## 部署

- 前端：Vercel / Netlify，选 Vite 项目
- 后端 + 数据库：Supabase（PostgreSQL）
- 域名 + 备案：国内用手机号短信和微信登录要备案，见 `docs/DEPLOY.md`

## 技术栈

- 前端：Vite + React + TypeScript + Tailwind
- 后端：Supabase（PostgreSQL + Auth + Storage + Edge Functions）
- 数据：JSON（公开内容）+ Supabase 表（用户私有数据）
- 离线：PWA + IndexedDB

## 目录

```
src/            前端
src/data/       公开内容 JSON（赛道、案例、文案）
src/lib/        Supabase、积分规则
supabase/       建表 SQL + 种子数据
docs/           更新、推广、部署文档
public/         图标、海报模板
```
