import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// PWA：生产构建才注册 Service Worker（离线可用）；BASE_URL 兼容子路径部署（如 GitHub Pages）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // SW 注册失败不影响正常使用（比如某些浏览器隐私模式），静默降级
    })
  })
}
