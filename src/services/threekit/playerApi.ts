import type { IConfiguration, ICoordinates, IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import type { NestedPath } from '@/context/ThreekitContext/nested-types';
import { PLUG_TYPES, PRIVATE_APIS, TRANSFORM_PROPERTY_TYPES } from '@threekit-tools/treble/dist/types';

/** Evaluates the Player after configuration changes, before reading/exporting the scene. */
export const evaluatePlayer = async (): Promise<void> => {
    await window.threekit.player.enableApi(PRIVATE_APIS.PLAYER).api.evaluate();
};

/** Resolves an optional nested asset path, including paths invalidated by an asset swap. */
export const resolveNestedConfigurator = (path: NestedPath) => {
    try {
        return window.threekit.configurator.getNestedConfigurator([...path]);
    } catch {
        return undefined;
    }
};

/** Reads root or nested display attributes; unavailable nested assets produce an empty list. */
export const readDisplayAttributes = (path?: NestedPath): IThreekitDisplayAttribute[] => {
    if (!path) return window.threekit.configurator.getDisplayAttributes();
    return resolveNestedConfigurator(path)?.getDisplayAttributes() ?? [];
};

/** Reads a Threekit Transform translation or rotation. */
export const readTransform = async (nodeId: string, property: 'translation' | 'rotation'): Promise<ICoordinates> => {
    const result = await window.threekit.player.scene.get({
        id: nodeId,
        plug: 'Transform' as unknown as PLUG_TYPES.TRANSFORM,
        property: property as unknown as TRANSFORM_PROPERTY_TYPES.TRANSLATION,
    });
    return result as unknown as ICoordinates;
};

export interface SavedPlayerConfiguration {
    shortId: string;
    thumbnail?: string | null;
    attachments?: Record<string, string>;
}

interface PersistencePlayer {
    saveConfiguration: (params: {
        metadata?: Record<string, unknown>;
        attachments?: Record<string, File>;
    }) => { shortId: string; res: Promise<SavedPlayerConfiguration> } | Promise<SavedPlayerConfiguration>;
}

/** Waits for completed persistence, including the Player's deferred `res` response. */
export const persistConfiguration = async (
    metadata?: Record<string, unknown>,
    attachments?: Record<string, File>
): Promise<SavedPlayerConfiguration> => {
    const player = window.threekit.player as unknown as PersistencePlayer;
    const result = await player.saveConfiguration({ metadata, attachments });
    const saved = 'res' in result ? await result.res : result;
    const shortId = saved.shortId || result.shortId;
    if (!shortId) throw new Error('Threekit did not return a saved configuration ID.');
    return { ...saved, shortId };
};

/** Applies a full configuration; evaluation is performed by the owning transaction. */
export const applyConfiguration = async (configuration: IConfiguration): Promise<void> => {
    await window.threekit.configurator.setFullConfiguration(configuration);
};
