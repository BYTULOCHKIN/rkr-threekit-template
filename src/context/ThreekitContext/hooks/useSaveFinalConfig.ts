import { useThreekit } from '@/context/ThreekitContext';

/** Saves the current recipe, snapshot attachments and standalone PDF. */
export const useSaveFinalConfig = () => {
    return useThreekit().saveFinalConfiguration;
};
