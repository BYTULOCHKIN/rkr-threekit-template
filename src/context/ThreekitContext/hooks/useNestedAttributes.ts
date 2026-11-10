import type { IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import type { NestedPath } from '../nested-types';
import { useEffect } from 'react';
import { useConfiguratorStore } from '@/store/store';
import { nestedPathKey } from '@/services/threekit/configuration';
import { registerNestedPath } from '@/services/threekit/configurationService';

const EMPTY_ATTRIBUTES: IThreekitDisplayAttribute[] = [];

/** Subscribes to a collision-free nested path and keeps it registered while mounted. */
export const useNestedAttributes = (path: NestedPath): IThreekitDisplayAttribute[] => {
    const key = nestedPathKey(path);
    useEffect(() => {
        return registerNestedPath(JSON.parse(key) as NestedPath);
    }, [key]);
    return useConfiguratorStore((state) => {
        return state.nestedAttributes[key] ?? EMPTY_ATTRIBUTES;
    });
};
