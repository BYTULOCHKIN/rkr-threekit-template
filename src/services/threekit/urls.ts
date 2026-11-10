/** Resolves browser-safe credentials for the configured Threekit environment. */
export const getThreekitSettings = () => {
    const env = import.meta.env.VITE_TK_ENV ?? 'preview';
    if (!/^[a-z0-9-]+$/i.test(env)) throw new Error('Invalid Threekit environment.');
    return {
        baseUrl: `https://${env}.threekit.com`,
        token: import.meta.env.VITE_TK_PUBLIC_TOKEN as string | undefined,
        orgId: import.meta.env.VITE_TK_ORG_ID as string | undefined,
    };
};

/** Builds a share link preserving the host page path, query parameters and hash. */
export const buildShareUrl = (shortId: string, baseUrl = window.location.href): string => {
    const url = new URL(baseUrl);
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Share URL must use HTTP or HTTPS.');
    url.searchParams.set('tkConfigId', shortId);
    return url.toString();
};

/** Normalizes attachment URLs, host-relative paths and file hashes. */
export const normalizeFileUrl = (value: string, baseUrl = getThreekitSettings().baseUrl): string => {
    if (!value.trim()) throw new Error('Threekit returned an empty file reference.');
    if (/^https?:\/\//i.test(value)) return new URL(value).toString();
    if (value.startsWith('/') && !value.startsWith('//')) return `${baseUrl}${value}`;
    if (!/^[a-z0-9_-]+$/i.test(value)) throw new Error('Invalid Threekit file reference.');
    return `${baseUrl}/api/files/hash/${encodeURIComponent(value)}`;
};
