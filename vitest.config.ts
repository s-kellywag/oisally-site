import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Vitest config: enables .svelte component tests (jsdom via per-file
// "@vitest-environment jsdom" pragma) alongside the existing node tests.
export default defineConfig({
  plugins: [svelte({ hot: false })],
  resolve: {
    // Svelte 5 client runtime for component tests
    conditions: ['browser'],
  },
  test: {
    include: ['src/**/__tests__/**/*.test.ts'],
  },
});
