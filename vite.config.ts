/// <reference types="vite-plugin-svgr/client" />
import { fileURLToPath } from 'node:url';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, loadEnv } from 'vite';
import svgr from 'vite-plugin-svgr';

type TrebleEnv = {
    THREEKIT_ENV: string;
    TREBLE_DEBUG: boolean;
    TREBLE_SCRIPTS: boolean;
};

type TrebleEnvKey = keyof TrebleEnv;

type ClientEnv = Record<string, string | undefined>;

const getEnvValue = (env: ClientEnv, key: string): string | undefined => {
    return process.env[key] ?? env[key];
};

const getTrebleEnvValue = (env: ClientEnv, key: TrebleEnvKey): string | undefined => {
    return getEnvValue(env, key) ?? getEnvValue(env, `VITE_${key}`);
};

const parseBooleanEnv = (value: string | undefined, fallback = false): boolean => {
    if (value === undefined) return fallback;

    const normalizedValue = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'on'].includes(normalizedValue)) return true;
    if (['false', '0', 'no', 'off'].includes(normalizedValue)) return false;

    return fallback;
};

const getTrebleEnv = (env: ClientEnv): TrebleEnv => {
    return {
        THREEKIT_ENV: getTrebleEnvValue(env, 'THREEKIT_ENV') ?? getEnvValue(env, 'VITE_TK_ENV') ?? 'preview',
        TREBLE_DEBUG: parseBooleanEnv(getTrebleEnvValue(env, 'TREBLE_DEBUG')),
        TREBLE_SCRIPTS: parseBooleanEnv(getTrebleEnvValue(env, 'TREBLE_SCRIPTS')),
    };
};

const defineTrebleEnv = (env: TrebleEnv) => {
    return Object.fromEntries(
        Object.entries(env).map(([key, value]) => {
            return [`process.env.${key}`, JSON.stringify(value)];
        })
    ) as Record<`process.env.${TrebleEnvKey}`, string>;
};

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const isEmbedBuild = process.env.BUILD_MODE === 'embed';
    const trebleEnv = getTrebleEnv(env);
    return {
        base: isEmbedBuild ? '/' : env.VITE_BASE || '/',
        optimizeDeps: {
            include: [
                '@threekit-tools/treble',
                '@threekit-tools/treble/dist/types',
                '@threekit-tools/treble/dist/store/treble',
                '@threekit-tools/treble/dist/store/index',
            ],
        },
        plugins: [
            react(),
            babel({ presets: [reactCompilerPreset()] }),
            mode === 'analyze' && visualizer({ filename: 'tmp/bundle.html' }),
            isEmbedBuild && {
                name: 'embed-styles',
                enforce: 'post',
                generateBundle(_, bundle) {
                    const entry = Object.values(bundle).find((item) => item.type === 'chunk' && item.isEntry);
                    if (entry?.type !== 'chunk') this.error('Missing embed entry');
                    for (const [file, asset] of Object.entries(bundle)) {
                        if (asset.type !== 'asset' || !file.endsWith('.css')) continue;
                        const css =
                            typeof asset.source === 'string' ? asset.source : new TextDecoder().decode(asset.source);
                        entry.code =
                            '(()=>{const style=document.createElement("style"); style.textContent=' +
                            JSON.stringify(css) +
                            '; document.head.append(style)})();\n' +
                            entry.code;
                        delete bundle[file];
                    }
                },
            },
            svgr({
                include: '**/*.svg?react',
                svgrOptions: {
                    plugins: ['@svgr/plugin-svgo', '@svgr/plugin-jsx'],
                    svgoConfig: {
                        plugins: [
                            {
                                name: 'preset-default',
                                params: { overrides: { removeViewBox: false } },
                            },
                            'convertColors',
                            'prefixIds',
                        ],
                    },
                },
            }),
        ],

        build: isEmbedBuild
            ? {
                  lib: {
                      entry: fileURLToPath(new URL('./src/embed.tsx', import.meta.url)),
                      name: 'ThreekitConfigurator',
                      fileName: () => {
                          return 'threekit-embed.js';
                      },
                      formats: ['iife'],
                  },
                  outDir: 'dist-embed',
                  copyPublicDir: false,
                  rolldownOptions: { output: { codeSplitting: false } },
                  target: ['es2022', 'edge100', 'firefox100', 'chrome100', 'safari15.4', 'opera90'],
                  assetsInlineLimit: () => {
                      return true;
                  },
              }
            : {
                  outDir: 'dist',
              },

        define: {
            ...defineTrebleEnv(trebleEnv),
            ...(isEmbedBuild ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {}),
        },

        resolve: {
            alias: [
                // Treble probes optional CommonJS files even when the provider receives all settings.
                {
                    find: /^\/(?:threekit\.config|\.treble\/(?:player|treble)\.config)\.js$/,
                    replacement: fileURLToPath(new URL('./src/lib/trebleDefaults.ts', import.meta.url)),
                },
                {
                    find: '@/icons',
                    replacement: fileURLToPath(new URL('./src/icons', import.meta.url)),
                },
                {
                    find: '@',
                    replacement: fileURLToPath(new URL('./src', import.meta.url)),
                },
            ],
        },

        server: {
            port: 9777,
        },

        preview: {
            port: 3000,
        },
    };
});
