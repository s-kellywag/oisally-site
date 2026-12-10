import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Live but kept out of the sitemap, as on oisally.com.
const UNLISTED_PREFIXES = ['/ai', '/cv'];

export default defineConfig({
  site: 'https://oisally.com',
  output: 'static',
  // Vercel Web Analytics: cookieless; also needs Analytics enabled in the Vercel project.
  adapter: vercel({ webAnalytics: { enabled: true } }),
  integrations: [
    tailwind({
      applyBaseStyles: false,
    }),
    svelte(),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/$/, '') || '/';
        return !UNLISTED_PREFIXES.some((p) => path === p || path.startsWith(p + '/'));
      },
    }),
  ],
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'pt'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
