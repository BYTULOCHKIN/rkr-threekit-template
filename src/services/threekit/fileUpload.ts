import { getThreekitSettings } from './urls';

/** Uploads a standalone artifact through Threekit Files API using the configured public browser token. */
export const uploadThreekitFile = async (file: File): Promise<string> => {
    const { baseUrl, token, orgId } = getThreekitSettings();
    if (!token || !orgId) throw new Error('Threekit file upload requires a public token and organization ID.');
    if (!file.size) throw new Error('Cannot upload an empty file.');
    const url = new URL(`${baseUrl}/api/files`);
    url.searchParams.set('bearer_token', token);
    url.searchParams.set('orgId', orgId);
    const body = new FormData();
    body.append('files', file, file.name);
    const response = await fetch(url, { method: 'POST', body });
    if (!response.ok) throw new Error(`Threekit file upload failed (${response.status}).`);
    const result: unknown = await response.json();
    if (!result || typeof result !== 'object' || !('files' in result) || !Array.isArray(result.files)) {
        throw new Error('Threekit returned an invalid file upload response.');
    }
    const uploaded: unknown = result.files[0];
    if (
        !uploaded ||
        typeof uploaded !== 'object' ||
        !('id' in uploaded) ||
        typeof uploaded.id !== 'string' ||
        !uploaded.id.trim()
    ) {
        throw new Error('Threekit did not return an uploaded file ID.');
    }
    return `${baseUrl}/api/files/${encodeURIComponent(uploaded.id)}/content`;
};
