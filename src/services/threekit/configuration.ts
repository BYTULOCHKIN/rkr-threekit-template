import type { IConfiguration } from '@threekit-tools/treble/dist/types';
import type { NestedPath } from '@/context/ThreekitContext/nested-types';

/** Copies a full Threekit configuration without sharing nested asset references. */
export const cloneConfiguration = (configuration: IConfiguration): IConfiguration => {
    return structuredClone(configuration);
};

const canonicalize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(canonicalize);
    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value)
                .sort(([left], [right]) => {
                    return left.localeCompare(right);
                })
                .map(([key, entry]) => {
                    return [key, canonicalize(entry)];
                })
        );
    }
    return value;
};

/** Compares full Threekit configurations, ignoring object property order. */
export const configurationsEqual = (left: IConfiguration | null, right: IConfiguration | null): boolean => {
    return JSON.stringify(canonicalize(left)) === JSON.stringify(canonicalize(right));
};

/** Encodes nested paths without collisions between dotted names and numeric segments. */
export const nestedPathKey = (path: NestedPath): string => {
    return JSON.stringify(path);
};
