# 部署指南

本项目是**纯静态前端**，构建产物是 `dist/` 目录里的静态文件，可部署到任何静态托管平台。

## 本地

```bash
npm install
npm run build
npm run preview        # http://localhost:4173
```

## Vercel（推荐，零配置）

1. 把仓库导入 Vercel
2. Framework 选 **Vite**，构建命令 `npm run build`，输出目录 `dist`
3. 因为用了相对路径（`base: './'`），部署到任意子路径也不会资源 404
4. 无需环境变量（AI Key 由用户在浏览器端自行填写）

## Netlify

- Build command: `npm run build`
- Publish directory: `dist`

## Nginx / 自有服务器

把 `dist/` 内容拷到站点根目录即可。单页应用无需特殊 rewrite（本项目没有前端路由，全是状态切换）。示例：

```nginx
server {
    listen 80;
    root /var/www/baokuan/dist;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
}
```

## GitHub Pages

1. `npm run build`
2. 把 `dist/` 内容推送到 `gh-pages` 分支，或用 Actions 自动化
3. 因为 `base: './'`，在 `https://<user>.github.io/<repo>/` 子路径下也能正常加载

## 注意事项

- **AI Key 是浏览器端填写的**，不进入构建产物，无需在托管平台配置任何密钥。
- 报告数据存在用户自己的浏览器 localStorage，不经过服务器，因此**无需后端和数据库**。
- 当前版本是纯静态、无账号的。若将来要加多人协作/云同步，需自行引入后端（如 Supabase），届时再处理环境变量与权限规则。
