import { afterEach, describe, expect, it, vi } from 'vitest';
import { uploadThreekitFile } from './fileUpload';
import { buildShareUrl, normalizeFileUrl } from './urls';

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('Threekit file and share URLs', () => {
    it('normalizes hashes, paths and complete URLs; rejects unsafe references', () => {
        expect(normalizeFileUrl('hash', 'https://preview.threekit.com')).toBe(
            'https://preview.threekit.com/api/files/hash/hash'
        );
        expect(normalizeFileUrl('/api/files/id/content')).toBe('https://preview.threekit.com/api/files/id/content');
        expect(normalizeFileUrl('https://cdn.example.com/image.png')).toBe('https://cdn.example.com/image.png');
        expect(() => {
            normalizeFileUrl('javascript:alert(1)');
        }).toThrow('Invalid');
        expect(() => {
            normalizeFileUrl('//unsafe.example.com/file');
        }).toThrow('Invalid');
        expect(buildShareUrl('new', 'https://example.com/products/configure?tkConfigId=old&lang=uk#view')).toBe(
            'https://example.com/products/configure?tkConfigId=new&lang=uk#view'
        );
    });

    it('uploads multipart files with browser credentials and validates the returned file ID', async () => {
        vi.stubEnv('VITE_TK_PUBLIC_TOKEN', 'public-token');
        vi.stubEnv('VITE_TK_ORG_ID', 'org');
        const fetchMock = vi.fn(async () => {
            return await Promise.resolve(Response.json({ files: [{ id: 'pdf-id' }] }));
        });
        vi.stubGlobal('fetch', fetchMock);
        const file = new File(['pdf'], 'configuration.pdf', { type: 'application/pdf' });
        expect(await uploadThreekitFile(file)).toBe('https://preview.threekit.com/api/files/pdf-id/content');
        const [url, options] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
        expect(url.searchParams.get('bearer_token')).toBe('public-token');
        expect(url.searchParams.get('orgId')).toBe('org');
        expect((options.body as FormData).get('files')).toBeInstanceOf(File);
        fetchMock.mockResolvedValueOnce(Response.json({ files: [] }));
        await expect(uploadThreekitFile(file)).rejects.toThrow('file ID');
        fetchMock.mockResolvedValueOnce(new Response('', { status: 403 }));
        await expect(uploadThreekitFile(file)).rejects.toThrow('403');
    });
});
