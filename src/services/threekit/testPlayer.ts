import type { IConfiguration, IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import { vi } from 'vitest';

/** Creates a mutable Player fixture that exercises full configuration changes and recovery. */
export const createTestPlayer = (
    initial: IConfiguration = {
        Finish: 'red',
        Template: { assetId: 'template', configuration: { Text: 'hello', Scale: 1 } },
    }
) => {
    let configuration = structuredClone(initial);
    const getAttributes = (config: IConfiguration): IThreekitDisplayAttribute[] => {
        return Object.entries(config).map(([name, value]) => {
            return { name, value, type: typeof value === 'object' ? 'Asset' : 'String', label: name, values: [] };
        }) as unknown as IThreekitDisplayAttribute[];
    };
    const evaluate = vi.fn(async () => {
        await Promise.resolve();
    });
    const setFullConfiguration = vi.fn(async (next: IConfiguration) => {
        configuration = structuredClone(next);
        await Promise.resolve();
    });
    const setConfiguration = vi.fn(async (next: IConfiguration) => {
        configuration = { ...configuration, ...structuredClone(next) };
        await Promise.resolve();
    });
    const configurator = {
        getFullConfiguration: () => {
            return configuration;
        },
        getDisplayAttributes: () => {
            return getAttributes(configuration);
        },
        setFullConfiguration,
        setConfiguration,
        getNestedConfigurator: (path: (string | number)[]) => {
            let nested = configuration;
            for (const segment of path) {
                const asset = nested[segment];
                if (
                    !asset ||
                    typeof asset !== 'object' ||
                    !('configuration' in asset) ||
                    !asset.configuration ||
                    typeof asset.configuration !== 'object'
                )
                    return undefined;
                nested = asset.configuration;
            }
            const target = nested;
            return {
                getDisplayAttributes: () => {
                    return getAttributes(target);
                },
                setConfiguration: vi.fn(async (next: IConfiguration) => {
                    Object.assign(target, structuredClone(next));
                    await Promise.resolve();
                }),
            };
        },
    };
    const player = {
        instanceId: `test-${Math.random()}`,
        enableApi: () => {
            return { api: { evaluate } };
        },
        scene: {
            filterNodes: vi.fn(() => {
                return ['camera'];
            }),
        },
        snapshotAsync: vi.fn(async () => {
            return await Promise.resolve('data:image/png;base64,aGVsbG8=');
        }),
        saveConfiguration: vi.fn(() => {
            return {
                shortId: 'recipe',
                res: Promise.resolve({ shortId: 'recipe', attachments: { front: 'hash-front' } }),
            };
        }),
    };
    vi.stubGlobal('window', {
        threekit: { player, configurator },
        location: { href: 'https://example.com/configurator?lang=uk' },
    });
    return {
        player,
        configurator,
        evaluate,
        setConfiguration,
        setFullConfiguration,
        getConfiguration: () => {
            return structuredClone(configuration);
        },
    };
};
