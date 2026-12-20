import { Configurator } from '@/configurator';
import { queryClient } from '@/lib/@queryClient';
import { ThreekitContextProvider } from '@/context/ThreekitContext';

import '@/styles/index.css';

import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThreekitProvider } from '@threekit-tools/treble';
import { DISPLAY_OPTIONS } from '@threekit-tools/treble/dist/types';
import { envSchema } from '@/lib/schemas';
import s from './setup.module.css';

if (import.meta.env.DEV && import.meta.env.MODE === 'scan') {
    void import('react-scan').then(({ scan }) => scan({ enabled: true }));
}
const config = envSchema.safeParse({
    VITE_TK_ENV: import.meta.env.VITE_TK_ENV,
    VITE_TK_ORG_ID: import.meta.env.VITE_TK_ORG_ID,
    VITE_TK_PUBLIC_TOKEN: import.meta.env.VITE_TK_PUBLIC_TOKEN,
    VITE_TK_ASSET_ID: import.meta.env.VITE_TK_ASSET_ID,
});

const el = document.getElementById('threekit-player');

if (!el) {
    throw new Error('[Threekit] Mount element #threekit-player not found');
}

const root = ReactDOM.createRoot(el);
if (!config.success) {
    root.render(
        <section className={s.setup} aria-labelledby="tk-setup">
            <h1 id="tk-setup">Set up Threekit</h1>
            <p>
                Set these public values in <code>.env.local</code> and restart Vite or rebuild the widget.
            </p>
            <ul>
                {config.error.issues.map(({ path }) => (
                    <li key={path.join('.')}>
                        <code>{path.join('.')}</code>
                    </li>
                ))}
            </ul>
        </section>
    );
} else {
    const {
        VITE_TK_ENV: env,
        VITE_TK_PUBLIC_TOKEN: publicToken,
        VITE_TK_ORG_ID: orgId,
        VITE_TK_ASSET_ID: assetId,
    } = config.data;
    root.render(
        <StrictMode>
            <QueryClientProvider client={queryClient}>
                <ThreekitProvider
                    removeTheme
                    productId="default"
                    threekitEnv={env}
                    assetId={assetId}
                    serverUrl={`https://${env}.threekit.com`}
                    project={{
                        credentials: {
                            [env]: {
                                publicToken,
                                orgId,
                            },
                        },

                        products: {
                            default: {
                                [env]: assetId,
                            },
                        },
                    }}
                    playerConfig={{
                        publishStage: 'draft',
                        display: DISPLAY_OPTIONS.WEBGL,
                    }}
                >
                    <ThreekitContextProvider>
                        <Configurator />
                    </ThreekitContextProvider>
                </ThreekitProvider>
            </QueryClientProvider>
        </StrictMode>
    );
}
