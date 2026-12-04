# 部署 + 备案

## 前端
Vercel / Netlify，新建项目选这个仓库，框架选 Vite，Build 命令 npm run build，输出 dist。

## 后端
Supabase 建项目 → 把 .env 填好 → 在 SQL Editor 跑 supabase/schema.sql → 再跑 seed.sql → 在 Authentication 里开启 手机号 / 微信 / GitHub / 邮箱。

## 域名 + 备案
国内用手机号短信和微信登录要备案：先买域名 → ICP备案 → 在 Supabase 配置回调域名。
GitHub Pages 在国内访问慢，不建议做主力，GitHub 只做代码仓库。
