import type { IConfiguration, IThreekitDisplayAttribute } from '@threekit-tools/treble/dist/types';
import { temporal } from 'zundo';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { configurationsEqual } from '@/services/threekit/configuration';

export interface ConfiguratorState {
    attributes: IThreekitDisplayAttribute[];
    nestedAttributes: Record<string, IThreekitDisplayAttribute[]>;
    configuration: IConfiguration | null;
    initialConfiguration: IConfiguration | null;
    instanceId: string | null;
    isProcessing: boolean;
    isLoaded: boolean;
    error: string | null;
}

/** Stores Player snapshots; only successful configuration changes enter temporal history. */
export const useConfiguratorStore = create<ConfiguratorState>()(
    devtools(
        temporal(
            (): ConfiguratorState => {
                return {
                    attributes: [],
                    nestedAttributes: {},
                    configuration: null,
                    initialConfiguration: null,
                    instanceId: null,
                    isProcessing: false,
                    isLoaded: false,
                    error: null,
                };
            },
            {
                limit: 50,
                partialize: (state) => {
                    return { configuration: state.configuration };
                },
                equality: (left, right) => {
                    return configurationsEqual(left.configuration, right.configuration);
                },
            }
        ),
        { name: 'ConfiguratorStore' }
    )
);
