import type { ConfigurationPdfModel, PdfOptions } from '@/services/pdf/pdfModel';
import type { CameraView } from './cameraSnapshots';
import { buildPdfModel } from '@/services/pdf/pdfModel';
import { captureCameraSnapshots } from './cameraSnapshots';
import { runPlayerOperation } from './configurationService';
import { uploadThreekitFile } from './fileUpload';
import { persistConfiguration, readDisplayAttributes } from './playerApi';
import { buildShareUrl, getThreekitSettings, normalizeFileUrl } from './urls';

export interface SaveArtifactsOptions {
    views?: CameraView[];
    pdf?: PdfOptions;
    metadata?: Record<string, unknown>;
    shareBaseUrl?: string;
}

export interface SavedConfigurationArtifacts {
    shortId: string;
    shareUrl: string;
    configurationUrl: string;
    snapshotUrls: Record<string, string>;
    pdfUrl: string;
}

export type PartialArtifacts = Partial<SavedConfigurationArtifacts> & { pdfFile?: File };

/** Exposes completed persistence artifacts if a later generation/upload step fails. */
export class ArtifactSaveError extends Error {
    constructor(
        readonly stage: 'snapshots' | 'configuration' | 'attachments' | 'pdf' | 'upload',
        readonly partial: PartialArtifacts,
        cause: unknown
    ) {
        super(`Saving artifacts failed at ${stage}: ${cause instanceof Error ? cause.message : String(cause)}`, {
            cause,
        });
        this.name = 'ArtifactSaveError';
    }
}

const renderPdf = async (model: ConfigurationPdfModel, snapshots: Record<string, File>) => {
    const { createConfigurationPdf } = await import('@/services/pdf/pdfService');
    return await createConfigurationPdf(model, snapshots);
};

/** Queues a complete, immutable set of camera snapshots after pending Player edits. */
export const takeSnapshots = (views: CameraView[]): Promise<Record<string, File>> => {
    const copy = structuredClone(views);
    return runPlayerOperation(async () => {
        return await captureCameraSnapshots(copy);
    });
};

/** Exports current selected values locally; neither camera setup nor server persistence is required. */
export const exportConfigurationPdf = (options: PdfOptions = {}, views: CameraView[] = []): Promise<File> => {
    const copy = structuredClone({ options, views });
    return runPlayerOperation(async () => {
        const snapshots = await captureCameraSnapshots(copy.views);
        return await renderPdf(buildPdfModel(copy.options, readDisplayAttributes), snapshots);
    });
};

/** Preserves the legacy Promise<string> sharing API, waiting for actual persistence completion. */
export const saveConfiguration = (metadata?: Record<string, unknown>, shareBaseUrl?: string): Promise<string> => {
    const copy = structuredClone(metadata);
    return runPlayerOperation(async () => {
        const saved = await persistConfiguration(copy);
        return buildShareUrl(saved.shortId, shareBaseUrl);
    });
};

/** Saves one recipe with camera attachments, then creates and uploads its PDF while edits stay serialized. */
export const saveConfigurationArtifacts = (
    options: SaveArtifactsOptions = {}
): Promise<SavedConfigurationArtifacts> => {
    const copy = structuredClone(options);
    return runPlayerOperation(async () => {
        const partial: PartialArtifacts = {};
        let stage: ArtifactSaveError['stage'] = 'snapshots';
        try {
            // Validate the share address before creating a persistent recipe.
            buildShareUrl('validation', copy.shareBaseUrl);
            const snapshots = await captureCameraSnapshots(copy.views ?? []);
            const model = buildPdfModel(copy.pdf ?? {}, readDisplayAttributes);
            stage = 'configuration';
            const saved = await persistConfiguration(copy.metadata, snapshots);
            const { baseUrl } = getThreekitSettings();
            partial.shortId = saved.shortId;
            partial.configurationUrl = `${baseUrl}/api/configurations/${encodeURIComponent(saved.shortId)}`;
            partial.shareUrl = buildShareUrl(saved.shortId, copy.shareBaseUrl);
            partial.snapshotUrls = {};
            stage = 'attachments';
            for (const key of Object.keys(snapshots)) {
                const reference = saved.attachments?.[key] || (key === 'thumbnail' ? saved.thumbnail : undefined);
                if (!reference) throw new Error(`Threekit did not return snapshot attachment: ${key}`);
                partial.snapshotUrls[key] = normalizeFileUrl(reference, baseUrl);
            }
            stage = 'pdf';
            const pdf = await renderPdf({ ...model, shortId: saved.shortId, shareUrl: partial.shareUrl }, snapshots);
            partial.pdfFile = pdf;
            stage = 'upload';
            const pdfUrl = await uploadThreekitFile(pdf);
            return {
                shortId: saved.shortId,
                shareUrl: partial.shareUrl,
                configurationUrl: partial.configurationUrl,
                snapshotUrls: partial.snapshotUrls,
                pdfUrl,
            };
        } catch (cause) {
            throw new ArtifactSaveError(stage, partial, cause);
        }
    });
};
