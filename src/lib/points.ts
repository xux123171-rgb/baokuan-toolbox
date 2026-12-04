export const POINT_RULES = {
  signin: 5, firstOpen: 5, completeProfile: 20, favorite: 2, viewCase: 3,
  completeTodo: 10, review: 15, comment: 2, share: 10, invite: 50, postAdopted: 100,
} as const
export const LEVELS = [
  { name: '青铜', min: 0 }, { name: '白银', min: 100 },
  { name: '黄金', min: 500 }, { name: '黑钻', min: 1500 },
]
export function getLevel(points: number) {
  let cur = LEVELS[0], next: any = null
  for (let i = 0; i < LEVELS.length; i++) {
    if (points >= LEVELS[i].min) cur = LEVELS[i]
    else { next = LEVELS[i]; break }
  }
  return { cur, next }
}
export function makeInviteCode() { return Math.random().toString(36).slice(2, 8).toUpperCase() }
