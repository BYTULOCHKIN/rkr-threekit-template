import type { IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import { describe, expect, it } from 'vitest';
import { buildPdfModel, formatAttributeValue } from './pdfModel';

const attribute = (value: unknown, extra = {}): IThreekitDisplayAttribute => {
    return {
        name: 'Finish',
        label: 'Finish label',
        value,
        values: [],
        ...extra,
    } as unknown as IThreekitDisplayAttribute;
};

describe('printable configuration model', () => {
    it('uses selected asset labels, enum labels, array selections and stable fallbacks', () => {
        const values = [
            { assetId: 'red', label: 'Червоний' },
            { assetId: 'blue', name: 'Синій' },
        ];
        expect(formatAttributeValue(attribute({ assetId: 'red' }, { values }))).toBe('Червоний');
        expect(formatAttributeValue(attribute([{ assetId: 'red' }, { assetId: 'blue' }], { values }))).toBe(
            'Червоний, Синій'
        );
        expect(formatAttributeValue(attribute({ assetId: 'unknown' }, { values }))).toBe('unknown');
        expect(formatAttributeValue(attribute('red', { values: [{ value: 'red', label: 'Червоний' }] }))).toBe(
            'Червоний'
        );
        expect(formatAttributeValue(attribute({ unexpected: 'object' }))).toBe('[Unsupported value]');
    });

    it('preserves false and zero; formats colors and empty values', () => {
        expect(formatAttributeValue(attribute(false))).toBe('No');
        expect(formatAttributeValue(attribute(0))).toBe('0');
        expect(formatAttributeValue(attribute({ r: 1, g: 0, b: 0.5 }))).toBe('#FF0080');
        for (const value of [undefined, null, '', []]) expect(formatAttributeValue(attribute(value))).toBe('—');
        expect(formatAttributeValue()).toBe('—');
    });

    it('reads configured nested paths in order and reports missing selections', () => {
        const model = buildPdfModel(
            {
                title: 'Моя конфігурація',
                attributes: [
                    { path: ['Template'], name: 'Text', label: 'Напис' },
                    { name: 'Finish' },
                    { name: 'Missing' },
                ],
            },
            (path) => {
                return path ? [attribute('Привіт', { name: 'Text' })] : [attribute('blue')];
            },
            { shortId: 'recipe', shareUrl: 'https://example.com/?tkConfigId=recipe' },
            new Date('2026-11-10T12:00:00Z')
        );
        expect(model.rows).toEqual([
            { label: 'Напис', value: 'Привіт' },
            { label: 'Finish label', value: 'blue' },
            { label: 'Missing', value: '—' },
        ]);
        expect(model.createdAt).toBe('2026-11-10T12:00:00.000Z');
        expect(model.shortId).toBe('recipe');
    });

    it('defaults to root attributes and permits an explicitly empty selection', () => {
        const read = () => {
            return [attribute('blue')];
        };
        expect(buildPdfModel({}, read).rows).toHaveLength(1);
        expect(buildPdfModel({ attributes: [] }, read).rows).toHaveLength(0);
    });
});
