import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createConfigurationPdf } from './pdfService';

const font = new URL('../../assets/fonts/pdf/NotoSans-Regular.ttf', import.meta.url);

describe('PDF document generation', () => {
    it('embeds a Cyrillic font and paginates long selected values without requiring a camera or saved recipe', async () => {
        const bytes = await readFile(font);
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => {
                return await Promise.resolve(new Response(bytes));
            })
        );
        const file = await createConfigurationPdf({
            title: 'Конфігурація виробу',
            filename: 'специфікація',
            createdAt: '2026-11-10T12:00:00Z',
            rows: Array.from({ length: 70 }, (_, index) => {
                return { label: `Параметр ${index}`, value: 'Обране значення, український текст. '.repeat(10) };
            }),
        });
        const buffer = new Uint8Array(await file.arrayBuffer());
        const raw = new TextDecoder('latin1').decode(buffer);
        expect(file.type).toBe('application/pdf');
        expect(file.name).toBe('специфікація.pdf');
        expect(raw.startsWith('%PDF-')).toBe(true);
        expect(raw).toContain('/FontFile2');
        expect(raw).toContain('/ToUnicode');
        const count = Number(raw.match(/\/Count (\d+)/)?.[1]);
        expect(count).toBeGreaterThan(1);
        await writeFile(join(tmpdir(), 'rkr-template-ukrainian-sample.pdf'), buffer);
    });

    it('includes an exact camera image and clickable saved configuration URL', async () => {
        const bytes = await readFile(font);
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => {
                return await Promise.resolve(new Response(bytes));
            })
        );
        const png = Uint8Array.from(
            Buffer.from(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
                'base64'
            )
        );
        const file = await createConfigurationPdf(
            {
                title: 'Configuration',
                filename: 'configuration.pdf',
                rows: [],
                createdAt: '2026-11-10',
                shortId: 'recipe',
                shareUrl: 'https://example.com/?tkConfigId=recipe',
            },
            { front: new File([png], 'front.png', { type: 'image/png' }) }
        );
        const raw = new TextDecoder('latin1').decode(await file.arrayBuffer());
        expect(raw).toContain('/Subtype /Image');
        expect(raw).toContain('/URI (https://example.com/?tkConfigId=recipe)');
    });
});
