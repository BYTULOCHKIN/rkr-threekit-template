import type { ReactNode } from 'react';
import type { ThreekitContextValue } from './types';
import { createContext, useContext, useEffect } from 'react';
import { useConfiguratorStore } from '@/store/store';
import { configuratorSettings } from '@/lib/configuratorSettings';
import {
    exportConfigurationPdf,
    saveConfiguration,
    saveConfigurationArtifacts,
    takeSnapshots,
} from '@/services/threekit/artifactService';
import {
    getConfigurationSnapshot,
    registerNestedPath,
    resetConfiguration,
    restoreConfiguration,
    runPlayerOperation,
    setAttribute,
    setNestedAttributes,
    travelHistory,
} from '@/services/threekit/configurationService';
import { readTransform } from '@/services/threekit/playerApi';

const ThreekitContext = createContext<ThreekitContextValue | null>(null);
const actions: Omit<ThreekitContextValue, 'isLoaded' | 'isProcessing' | 'error'> = {
    setAttribute,
    setNestedAttribute: (path, name, value) => {
        return setNestedAttributes([{ path, name, value }]);
    },
    setNestedAttributes,
    registerNestedPath,
    getTranslation: (nodeId) => {
        return runPlayerOperation(async () => {
            return await readTransform(nodeId, 'translation');
        });
    },
    getRotation: (nodeId) => {
        return runPlayerOperation(async () => {
            return await readTransform(nodeId, 'rotation');
        });
    },
    getConfigurationSnapshot,
    restoreConfiguration,
    resetConfiguration,
    undo: () => {
        return travelHistory('undo');
    },
    redo: () => {
        return travelHistory('redo');
    },
    saveConfiguration: (metadata) => {
        return saveConfiguration(metadata, configuratorSettings.shareBaseUrl);
    },
    takeSnapshots: (views = configuratorSettings.cameras) => {
        return takeSnapshots(views);
    },
    exportPdf: (options = configuratorSettings.pdf, views = configuratorSettings.cameras) => {
        return exportConfigurationPdf(options, views);
    },
    saveFinalConfiguration: (options = {}) => {
        return saveConfigurationArtifacts({
            views: configuratorSettings.cameras,
            pdf: configuratorSettings.pdf,
            shareBaseUrl: configuratorSettings.shareBaseUrl,
            ...options,
        });
    },
};

/** Exposes serialized Player operations and registers the project's configured nested paths. */
export const ThreekitContextProvider = ({ children }: { children: ReactNode }) => {
    const isLoaded = useConfiguratorStore((state) => {
        return state.isLoaded;
    });
    const isProcessing = useConfiguratorStore((state) => {
        return state.isProcessing;
    });
    const error = useConfiguratorStore((state) => {
        return state.error;
    });
    useEffect(() => {
        const cleanups = configuratorSettings.nestedPaths.map(registerNestedPath);
        return () => {
            cleanups.forEach((cleanup) => {
                cleanup();
            });
        };
    }, []);
    return (
        <ThreekitContext.Provider value={{ ...actions, isLoaded, isProcessing, error }}>
            {children}
        </ThreekitContext.Provider>
    );
};

/** Provides configuration, history, camera and export operations for the loaded Threekit Player. */
export const useThreekit = () => {
    const context = useContext(ThreekitContext);
    if (!context) throw new Error('useThreekit must be used within ThreekitContextProvider');
    return context;
};
