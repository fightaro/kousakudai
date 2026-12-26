import { defineConfig } from 'astro/config';

// 公開先に合わせて環境変数で切り替える。
// 例: SITE_URL=https://example.github.io SITE_BASE=/kousakudai npm run build
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.SITE_BASE || '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
