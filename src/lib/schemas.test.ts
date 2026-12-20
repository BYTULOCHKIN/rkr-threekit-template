import { expect, it } from 'vitest';
import { envSchema } from './schemas';

const settings = {
    VITE_TK_ORG_ID: 'org',
    VITE_TK_PUBLIC_TOKEN: ' token ',
    VITE_TK_ASSET_ID: '12345678-1234-4123-8123-123456789abc',
};
it('defaults to preview and trims public settings', () => {
    expect(envSchema.parse(settings)).toMatchObject({ VITE_TK_ENV: 'preview', VITE_TK_PUBLIC_TOKEN: 'token' });
    expect(envSchema.parse({ ...settings, VITE_TK_ENV: 'admin-fts' }).VITE_TK_ENV).toBe('admin-fts');
});
it.each(['', 'example.org/path', 'a@b', '-invalid'])('rejects invalid environment %s', (VITE_TK_ENV) => {
    expect(envSchema.safeParse({ ...settings, VITE_TK_ENV }).success).toBe(false);
});
it.each(Object.keys(settings))('requires %s', (key) => {
    expect(envSchema.safeParse({ ...settings, [key]: ' ' }).success).toBe(false);
});

it('prevents Treble treating an invalid asset as a configuration ID', () => {
    expect(envSchema.safeParse({ ...settings, VITE_TK_ASSET_ID: 'short-id' }).success).toBe(false);
});
