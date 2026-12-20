import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:39777';
export default defineConfig({
    testDir: 'e2e',
    use: { baseURL },
    webServer: {
        command:
            'npm run build -- --outDir tmp/site && npx --no-install cross-env VITE_TK_PUBLIC_TOKEN=test VITE_TK_ORG_ID=org VITE_TK_ASSET_ID=12345678-1234-4123-8123-123456789abc npm run build:embed -- --outDir tmp/widget && npm run preview -- --outDir tmp/site --host 127.0.0.1 --port 39777 --strictPort',
        url: baseURL,
        env: {
            VITE_BASE: '/',
            VITE_TK_ENV: 'preview',
            VITE_TK_ORG_ID: '',
            VITE_TK_ASSET_ID: '',
            VITE_TK_PUBLIC_TOKEN: '',
        },
    },
});
