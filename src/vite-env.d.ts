/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

interface ImportMetaEnv {
    readonly VITE_API_URL?: string;
    readonly VITE_TK_ENV?: string;
    readonly VITE_TK_PUBLIC_TOKEN?: string;
    readonly VITE_TK_ORG_ID?: string;
    readonly VITE_TK_ASSET_ID?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
