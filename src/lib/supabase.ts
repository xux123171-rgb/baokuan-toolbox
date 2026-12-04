import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string
export const supabase = createClient(url, key)
// 表：users, points_logs, invites, favorites, todos, reviews, tracks, cases, posts, comments
// 私人数据只查当前用户，公开内容所有人可读
