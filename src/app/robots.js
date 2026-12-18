import { SITE_URL } from '@/lib/site'

// Search engines and AI assistants are welcome everywhere but the account area.
const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
]

export default function robots() {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: '/account' },
      { userAgent: AI_BOTS, allow: '/', disallow: '/account' },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
