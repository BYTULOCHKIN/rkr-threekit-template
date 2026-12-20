import type { IConfiguration, IConfigurationAttribute, ISetConfiguration } from '@threekit-tools/treble/dist/types';
import type { NestedPath } from '@/context/ThreekitContext/nested-types';
import { useConfiguratorStore as store } from '@/store/store';
import { cloneConfiguration, nestedPathKey } from './configuration';
import { applyConfiguration, evaluatePlayer, readDisplayAttributes, resolveNestedConfigurator } from './playerApi';

export interface NestedAttributeUpdate {
    path: NestedPath;
    name: string;
    value: IConfigurationAttribute;
}

const registrations = new Map<string, { path: NestedPath; count: number }>();
let tail: Promise<void> = Promise.resolve();
let pending = 0;

const errorMessage = (error: unknown): string => {
    if (error instanceof AggregateError) {
        return `${error.message}: ${error.errors.map(errorMessage).join('; ')}`;
    }
    return error instanceof Error ? error.message : String(error);
};

/** Serializes all Player operations so exports and edits cannot observe mixed states. */
export const runPlayerOperation = async <T>(operation: () => Promise<T>): Promise<T> => {
    const predecessor = tail;
    let release: () => void = () => {};
    tail = new Promise<void>((resolve) => {
        release = resolve;
    });
    pending += 1;
    store.setState({ isProcessing: true });
    try {
        await predecessor;
        if (!store.getState().isLoaded) throw new Error('Threekit Player is not ready.');
        store.setState({ error: null });
        return await operation();
    } catch (error) {
        store.setState({ error: errorMessage(error) });
        throw error;
    } finally {
        pending -= 1;
        store.setState({ isProcessing: pending > 0 });
        release();
    }
};

const readSceneState = () => {
    const nestedAttributes = Object.fromEntries(
        [...registrations].map(([key, { path }]) => {
            return [key, readDisplayAttributes(path)];
        })
    );
    return {
        attributes: readDisplayAttributes(),
        nestedAttributes,
        configuration: cloneConfiguration(window.threekit.configurator.getFullConfiguration()),
    };
};

const withoutHistory = (action: () => void) => {
    const history = store.temporal.getState();
    const tracking = history.isTracking;
    history.pause();
    try {
        action();
    } finally {
        if (tracking) history.resume();
    }
};

/** Registers a nested path and keeps its attributes synchronized until the returned cleanup is called. */
export const registerNestedPath = (path: NestedPath): (() => void) => {
    const key = nestedPathKey(path);
    const entry = registrations.get(key);
    registrations.set(key, { path: [...path], count: (entry?.count ?? 0) + 1 });
    const refresh = () => {
        if (!registrations.has(key)) return;
        store.setState({
            nestedAttributes: { ...store.getState().nestedAttributes, [key]: readDisplayAttributes(path) },
        });
    };
    if (store.getState().isLoaded) {
        if (store.getState().isProcessing) {
            // A subscription mounted during export must populate even if there is no subsequent edit.
            void runPlayerOperation(async () => {
                await Promise.resolve();
                refresh();
            }).catch(() => {});
        } else {
            refresh();
        }
    }
    return () => {
        const registered = registrations.get(key);
        if (!registered) return;
        if (registered.count > 1) {
            registered.count -= 1;
            return;
        }
        registrations.delete(key);
        const attributes = { ...store.getState().nestedAttributes };
        delete attributes[key];
        store.setState({ nestedAttributes: attributes });
    };
};

/** Captures the loaded configuration, including Treble's tkConfigId restore, as the reset baseline. */
export const initializeConfiguration = (): void => {
    const instanceId = window.threekit.player.instanceId;
    if (store.getState().isLoaded && store.getState().instanceId === instanceId) return;
    const state = readSceneState();
    withoutHistory(() => {
        store.setState({
            ...state,
            initialConfiguration: cloneConfiguration(state.configuration),
            instanceId,
            isLoaded: true,
            error: null,
        });
        store.temporal.getState().clear();
    });
};

const transaction = async (change: () => Promise<void>, mode: 'edit' | 'undo' | 'redo' | 'reset' = 'edit') => {
    const before = cloneConfiguration(window.threekit.configurator.getFullConfiguration());
    try {
        await change();
        await evaluatePlayer();
        const next = readSceneState();
        if (mode === 'edit') {
            store.setState(next);
            return;
        }
        withoutHistory(() => {
            if (mode === 'undo' || mode === 'redo') store.temporal.getState()[mode]();
            store.setState(next);
            if (mode === 'reset') store.temporal.getState().clear();
        });
    } catch (error) {
        try {
            await applyConfiguration(before);
            await evaluatePlayer();
            const actual = readSceneState();
            withoutHistory(() => {
                store.setState(actual);
            });
        } catch (recoveryError) {
            // History is unsafe after failed recovery; retain the real error and require reinitialization.
            withoutHistory(() => {
                store.temporal.getState().clear();
                store.setState({ isLoaded: false });
            });
            throw new AggregateError([error, recoveryError], 'Configuration update and recovery both failed', {
                cause: recoveryError,
            });
        }
        throw error;
    }
};

/** Changes one root attribute and commits one full configuration history entry on success. */
export const setAttribute = (name: string, value: ISetConfiguration[string]): Promise<void> => {
    const update = structuredClone({ [name]: value });
    return runPlayerOperation(async () => {
        await transaction(async () => {
            await window.threekit.configurator.setConfiguration(update);
        });
    });
};

/** Changes nested attributes atomically from the UI's perspective with one evaluation and history entry. */
export const setNestedAttributes = (updates: NestedAttributeUpdate[]): Promise<void> => {
    const captured = structuredClone(updates);
    return runPlayerOperation(async () => {
        if (captured.length === 0) return;
        await transaction(async () => {
            for (const update of captured) {
                const conf = resolveNestedConfigurator(update.path);
                if (!conf) throw new Error(`Nested configurator is unavailable: ${nestedPathKey(update.path)}`);
                await conf.setConfiguration({ [update.name]: update.value });
            }
        });
    });
};

/** Returns an independent full snapshot; synchronous reads are rejected while Player operations are pending. */
export const getConfigurationSnapshot = (): IConfiguration => {
    const state = store.getState();
    if (!state.isLoaded || state.isProcessing || !state.configuration) {
        throw new Error('Wait until Threekit Player is ready and idle before taking a configuration snapshot.');
    }
    return cloneConfiguration(state.configuration);
};

/** Restores a full snapshot as one undoable change. */
export const restoreConfiguration = (configuration: IConfiguration): Promise<void> => {
    const copy = cloneConfiguration(configuration);
    return runPlayerOperation(async () => {
        await transaction(async () => {
            await applyConfiguration(copy);
        });
    });
};

/** Restores the configuration loaded at startup and clears history. */
export const resetConfiguration = (): Promise<void> => {
    return runPlayerOperation(async () => {
        const initial = store.getState().initialConfiguration;
        if (!initial) throw new Error('Initial Threekit configuration is unavailable.');
        await transaction(async () => {
            await applyConfiguration(cloneConfiguration(initial));
        }, 'reset');
    });
};

/** Applies a history target to Player before moving the history cursor, preserving it on failure. */
export const travelHistory = (direction: 'undo' | 'redo'): Promise<void> => {
    return runPlayerOperation(async () => {
        const history = store.temporal.getState();
        const states = direction === 'undo' ? history.pastStates : history.futureStates;
        const target = states.at(-1)?.configuration;
        if (!target) return;
        await transaction(async () => {
            await applyConfiguration(cloneConfiguration(target));
        }, direction);
    });
};
