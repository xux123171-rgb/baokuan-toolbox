// 免费/低成本 OpenAI 兼容 API 预设。一键填入 base_url 与模型名，用户只需粘贴自己的 key。
// 注：免费额度和模型可用性以各平台官方页面为准，这里只做便捷配置，不承诺长期免费。

export interface ApiPreset {
  id: string
  name: string
  baseUrl: string
  model: string
  signupUrl: string
  note: string
  badge: string
}

export const API_PRESETS: ApiPreset[] = [
  {
    id: 'zhipu',
    name: '智谱 GLM Flash',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash-250414',
    signupUrl: 'https://open.bigmodel.cn/',
    note: '永久免费 · 国内直连 · 非推理模型、输出干净 JSON，推荐首选',
    badge: '推荐',
  },
  {
    id: 'zhipu-47',
    name: '智谱 GLM 4.7',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4.7-flash',
    signupUrl: 'https://open.bigmodel.cn/',
    note: '永久免费 · 200K 上下文 · 推理模型，能力更强但偶有限流',
    badge: '免费',
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    signupUrl: 'https://console.groq.com/keys',
    note: '免费额度 · 推理速度极快 · 需海外网络',
    badge: '快速',
  },
  {
    id: 'modelscope',
    name: '魔搭 ModelScope',
    baseUrl: 'https://api-inference.modelscope.cn/v1',
    model: 'Qwen/Qwen3-8B',
    signupUrl: 'https://modelscope.cn/my/myaccesstoken',
    note: '国内直连 · 有免费额度 · 阿里通义千问系列',
    badge: '国内',
  },
]
