import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    test: {
        env: { VITE_TK_ENV: 'preview', VITE_TK_PUBLIC_TOKEN: '', VITE_TK_ORG_ID: '' },
        environment: 'node',
        include: ['src/**/*.test.ts'],
        restoreMocks: true,
        unstubGlobals: true,
    },
});
