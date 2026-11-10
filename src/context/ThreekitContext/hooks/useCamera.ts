import { useThreekit } from '@/context/ThreekitContext';

/** Captures files from the project's configured Threekit camera views. */
export const useCamera = () => {
    return useThreekit().takeSnapshots;
};
