import type { IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import type { NestedPath } from '@/context/ThreekitContext/nested-types';

export interface PdfAttributeSelection {
    name: string;
    path?: NestedPath;
    label?: string;
}

export interface PdfOptions {
    title?: string;
    filename?: string;
    /** Omitted: all root attributes. Empty array: no attribute rows. */
    attributes?: PdfAttributeSelection[];
}

export interface ConfigurationPdfModel {
    title: string;
    filename: string;
    createdAt: string;
    rows: { label: string; value: string }[];
    shortId?: string;
    shareUrl?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
};

/** Formats selected Threekit values using option labels, preserving false and zero. */
export const formatAttributeValue = (attribute?: IThreekitDisplayAttribute): string => {
    if (!attribute) return '—';
    const options: unknown[] = 'values' in attribute ? attribute.values : [];
    const format = (value: unknown): string => {
        if (value === null || value === undefined || value === '') return '—';
        if (typeof value === 'boolean') return value ? 'Yes' : 'No';
        if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '—';
        if (typeof value === 'string') {
            const option = options.find((entry) => {
                return isRecord(entry) && entry.value === value;
            });
            return isRecord(option) && typeof option.label === 'string' ? option.label : value;
        }
        if (Array.isArray(value)) return value.length ? value.map(format).join(', ') : '—';
        if (isRecord(value) && typeof value.assetId === 'string') {
            const option = options.find((entry) => {
                return isRecord(entry) && entry.assetId === value.assetId;
            });
            if (isRecord(option)) return String(option.label || option.name || value.assetId || '—');
            return value.assetId || '—';
        }
        if (
            isRecord(value) &&
            ['r', 'g', 'b'].every((key) => {
                return typeof value[key] === 'number';
            })
        ) {
            const components = ['r', 'g', 'b'].map((key) => {
                return Math.round(Math.max(0, Math.min(1, value[key] as number)) * 255)
                    .toString(16)
                    .padStart(2, '0');
            });
            return `#${components.join('').toUpperCase()}`;
        }
        return '[Unsupported value]';
    };
    return format(attribute.value);
};

/** Builds an immutable printable summary from current root/nested display attributes. */
export const buildPdfModel = (
    options: PdfOptions,
    readAttributes: (path?: NestedPath) => IThreekitDisplayAttribute[],
    saved?: { shortId: string; shareUrl: string },
    now = new Date()
): ConfigurationPdfModel => {
    const selections: PdfAttributeSelection[] =
        options.attributes ??
        readAttributes().map((attribute) => {
            return { name: attribute.name, label: attribute.label || attribute.name };
        });
    return {
        title: options.title ?? 'Configuration',
        filename: options.filename ?? 'configuration.pdf',
        createdAt: now.toISOString(),
        rows: selections.map((selection) => {
            const attribute = readAttributes(selection.path).find((entry) => {
                return entry.name === selection.name;
            });
            return {
                label: selection.label ?? attribute?.label ?? selection.name,
                value: formatAttributeValue(attribute),
            };
        }),
        ...saved,
    };
};
