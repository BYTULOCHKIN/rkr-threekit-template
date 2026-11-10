import { useCallback } from 'react';
import { useConfiguratorStore } from '@/store/store';
import { initializeConfiguration } from '@/services/threekit/configurationService';

/** Initializes full snapshots after Treble finishes loading or restoring tkConfigId. */
export const useThreekitInit = () => {
    const init = useCallback(() => {
        try {
            initializeConfiguration();
        } catch (error) {
            useConfiguratorStore.setState({
                isLoaded: false,
                error: error instanceof Error ? error.message : String(error),
            });
        }
    }, []);
    return { init };
};
