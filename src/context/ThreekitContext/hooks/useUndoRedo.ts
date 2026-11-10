import { useConfiguratorStore } from '@/store/store';
import { useStore } from 'zustand';
import { useThreekit } from '@/context/ThreekitContext';

/** Returns Player-synchronized history actions and reactive availability flags. */
export const useUndoRedo = () => {
    const { undo, redo } = useThreekit();
    const canUndo = useStore(useConfiguratorStore.temporal, (state) => {
        return state.pastStates.length > 0;
    });
    const canRedo = useStore(useConfiguratorStore.temporal, (state) => {
        return state.futureStates.length > 0;
    });
    return { undo, redo, canUndo, canRedo };
};
