import { useConfiguratorStore as store } from '@/store/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createConfigurationPdf } from '@/services/pdf/pdfService';
import {
    ArtifactSaveError,
    exportConfigurationPdf,
    saveConfiguration,
    saveConfigurationArtifacts,
} from './artifactService';
import { initializeConfiguration, setAttribute } from './configurationService';
import { uploadThreekitFile } from './fileUpload';
import { createTestPlayer } from './testPlayer';

vi.mock('@/services/pdf/pdfService', () => {
    return { createConfigurationPdf: vi.fn() };
});
vi.mock('./fileUpload', () => {
    return { uploadThreekitFile: vi.fn() };
});

describe('configuration artifacts', () => {
    let fixture: ReturnType<typeof createTestPlayer>;
    beforeEach(() => {
        fixture = createTestPlayer();
        initializeConfiguration();
        vi.mocked(createConfigurationPdf)
            .mockReset()
            .mockResolvedValue(new File(['pdf'], 'configuration.pdf', { type: 'application/pdf' }));
        vi.mocked(uploadThreekitFile)
            .mockReset()
            .mockResolvedValue('https://preview.threekit.com/api/files/pdf/content');
    });

    it('waits for deferred persistence and saves one recipe with the exact snapshot files and metadata', async () => {
        let release: (value: { shortId: string; attachments: { front: string } }) => void = () => {};
        const response = new Promise<{ shortId: string; attachments: { front: string } }>((resolve) => {
            release = resolve;
        });
        fixture.player.saveConfiguration.mockReturnValue({ shortId: 'recipe', res: response });
        const pending = saveConfigurationArtifacts({
            views: [{ key: 'front', cameraId: 'camera' }],
            metadata: { quantity: 2 },
            pdf: { attributes: [{ name: 'Finish' }] },
        });
        await vi.waitFor(() => {
            expect(fixture.player.saveConfiguration).toHaveBeenCalledTimes(1);
        });
        expect(createConfigurationPdf).not.toHaveBeenCalled();
        expect(store.getState().isProcessing).toBe(true);
        const laterEdit = setAttribute('Finish', 'green');
        expect(fixture.setConfiguration).not.toHaveBeenCalled();
        release({ shortId: 'recipe', attachments: { front: 'hash-front' } });
        const result = await pending;
        const params = fixture.player.saveConfiguration.mock.calls[0] as unknown as [
            {
                metadata: { quantity: number };
                attachments: Record<string, File>;
            },
        ];
        expect(params[0].metadata).toEqual({ quantity: 2 });
        expect(createConfigurationPdf).toHaveBeenCalledWith(
            expect.objectContaining({
                shortId: 'recipe',
                shareUrl: result.shareUrl,
                rows: [{ label: 'Finish', value: 'red' }],
            }),
            params[0].attachments
        );
        expect(result.snapshotUrls.front).toBe('https://preview.threekit.com/api/files/hash/hash-front');
        expect(result.pdfUrl).toContain('/files/pdf/content');
        expect(result.shareUrl).toBe('https://example.com/configurator?lang=uk&tkConfigId=recipe');
        await laterEdit;
        expect(fixture.getConfiguration().Finish).toBe('green');
        expect(fixture.player.saveConfiguration).toHaveBeenCalledTimes(1);
    });

    it('preserves Promise<string> sharing behavior without requiring cameras or PDF', async () => {
        const url = await saveConfiguration({ quantity: 3 });
        expect(url).toContain('tkConfigId=recipe');
        expect(fixture.player.snapshotAsync).not.toHaveBeenCalled();
        expect(createConfigurationPdf).not.toHaveBeenCalled();
    });

    it('exports locally without server persistence or cameras', async () => {
        const file = await exportConfigurationPdf();
        expect(file.type).toBe('application/pdf');
        expect(fixture.player.saveConfiguration).not.toHaveBeenCalled();
        expect(fixture.player.snapshotAsync).not.toHaveBeenCalled();
    });

    it('exposes completed recipe and local PDF if upload fails', async () => {
        vi.mocked(uploadThreekitFile).mockRejectedValue(new Error('403'));
        const error = await saveConfigurationArtifacts().catch((cause: unknown) => {
            return cause;
        });
        expect(error).toBeInstanceOf(ArtifactSaveError);
        expect(error).toMatchObject({
            stage: 'upload',
            partial: {
                shortId: 'recipe',
                pdfFile: expect.any(File),
                shareUrl: expect.stringContaining('tkConfigId=recipe'),
            },
        });
        expect(store.getState().isProcessing).toBe(false);
    });

    it('does not create PDFs when configuration persistence fails', async () => {
        fixture.player.saveConfiguration.mockImplementation(() => {
            throw new Error('persistence failed');
        });
        await expect(saveConfigurationArtifacts()).rejects.toMatchObject({ stage: 'configuration', partial: {} });
        expect(createConfigurationPdf).not.toHaveBeenCalled();
        expect(store.getState().isProcessing).toBe(false);
    });

    it('rejects missing saved attachments while exposing the saved recipe', async () => {
        await expect(
            saveConfigurationArtifacts({ views: [{ key: 'side', cameraId: 'camera' }] })
        ).rejects.toMatchObject({ stage: 'attachments', partial: { shortId: 'recipe' } });
        expect(createConfigurationPdf).not.toHaveBeenCalled();
    });

    it('exposes the recipe if PDF generation fails and validates share URL before saving', async () => {
        vi.mocked(createConfigurationPdf).mockRejectedValue(new Error('font missing'));
        await expect(saveConfigurationArtifacts()).rejects.toMatchObject({
            stage: 'pdf',
            partial: { shortId: 'recipe' },
        });
        fixture.player.saveConfiguration.mockClear();
        await expect(saveConfigurationArtifacts({ shareBaseUrl: 'javascript:alert(1)' })).rejects.toThrow('HTTP');
        expect(fixture.player.saveConfiguration).not.toHaveBeenCalled();
    });
});
