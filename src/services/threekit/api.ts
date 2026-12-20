import type { IConfiguration } from '@threekit-tools/treble/dist/types';
import ky from 'ky';
import { getThreekitSettings } from './urls';

export interface SavedConfiguration {
    variant: IConfiguration;
    metadata: Record<string, unknown>;
}

export const getSavedConfiguration = (configurationId: string): Promise<SavedConfiguration> => {
    const { token, baseUrl } = getThreekitSettings();
    if (!token) throw new Error('Missing Threekit public token');
    return ky
        .get(`${baseUrl}/api/configurations/${encodeURIComponent(configurationId)}`, {
            retry: 0,
            searchParams: { bearer_token: token },
        })
        .json<SavedConfiguration>();
};
