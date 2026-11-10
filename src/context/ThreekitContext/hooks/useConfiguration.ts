import { useThreekit } from '@/context/ThreekitContext';

/** Provides full Threekit snapshot, restore and reset operations. */
export const useConfiguration = () => {
    const { getConfigurationSnapshot, restoreConfiguration, resetConfiguration } = useThreekit();
    return { getConfigurationSnapshot, restoreConfiguration, resetConfiguration };
};
