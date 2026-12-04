// 主题解析：纯函数，方便单测。副作用（DOM/监听）在 App.tsx 中。
import type { ThemePref } from '../types'

/** 把用户偏好解析为实际主题。跟随系统时按系统暗色偏好决定 */
export function resolveTheme(pref: ThemePref, systemPrefersDark: boolean): 'light' | 'dark' {
  if (pref === 'light') return 'light'
  if (pref === 'dark') return 'dark'
  return systemPrefersDark ? 'dark' : 'light'
}

/** 顶栏切换按钮：点一下循环 system → light → dark → system */
export function nextThemePref(cur: ThemePref): ThemePref {
  const order: ThemePref[] = ['system', 'light', 'dark']
  return order[(order.indexOf(cur) + 1) % order.length]
}

/** 切换按钮的显示文案 */
export function themeLabel(pref: ThemePref): string {
  return pref === 'system' ? '主题 · 跟随系统' : pref === 'light' ? '主题 · 亮色' : '主题 · 暗色'
}
