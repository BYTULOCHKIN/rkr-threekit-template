import type { IConfiguration } from '@threekit-tools/treble/dist/types';
import type { PartialArtifacts } from '@/services/threekit/artifactService';
import { useEffect, useRef, useState } from 'react';
import { configuratorSettings } from '@/lib/configuratorSettings';
import { downloadFile } from '@/lib/utils/downloadFile';
import { useThreekit } from '@/context/ThreekitContext';
import { ArtifactSaveError } from '@/services/threekit/artifactService';
import { Button } from '@/components/ui/Button/Button';
import s from './ConfigurationTools.module.css';

export const ConfigurationTools = () => {
    const api = useThreekit();
    const [snapshot, setSnapshot] = useState<IConfiguration | null>(null);
    const [artifacts, setArtifacts] = useState<PartialArtifacts>({});
    const [previews, setPreviews] = useState<{ key: string; url: string; file: File }[]>([]);
    const previewUrls = useRef<string[]>([]);
    useEffect(() => {
        return () => {
            previewUrls.current.forEach(URL.revokeObjectURL);
        };
    }, []);
    const perform = async (action: () => Promise<void>) => {
        try {
            await action();
        } catch (error) {
            if (error instanceof ArtifactSaveError) setArtifacts(error.partial);
            // Player operations already expose errors through the context.
        }
    };
    const busy = !api.isLoaded || api.isProcessing;
    return (
        <section className={s.tools} aria-label="Configuration tools" aria-busy={api.isProcessing}>
            <div className={s.actions}>
                <Button
                    size="small"
                    disabled={busy}
                    onClick={() => {
                        setSnapshot(api.getConfigurationSnapshot());
                    }}
                >
                    Keep snapshot
                </Button>
                <Button
                    size="small"
                    disabled={busy || !snapshot}
                    onClick={() => {
                        if (snapshot)
                            void perform(async () => {
                                await api.restoreConfiguration(snapshot);
                            });
                    }}
                >
                    Restore snapshot
                </Button>
                <Button
                    size="small"
                    disabled={busy}
                    onClick={() => {
                        void perform(async () => {
                            await api.resetConfiguration();
                        });
                    }}
                >
                    Reset
                </Button>
                <Button
                    size="small"
                    disabled={busy}
                    onClick={() => {
                        void perform(async () => {
                            setArtifacts({ shareUrl: await api.saveConfiguration() });
                        });
                    }}
                >
                    Save link
                </Button>
                <Button
                    size="small"
                    disabled={busy}
                    onClick={() => {
                        void perform(async () => {
                            downloadFile(await api.exportPdf());
                        });
                    }}
                >
                    Download PDF
                </Button>
                <Button
                    size="small"
                    disabled={busy || configuratorSettings.cameras.length === 0}
                    onClick={() => {
                        void perform(async () => {
                            const files = await api.takeSnapshots();
                            previewUrls.current.forEach(URL.revokeObjectURL);
                            const next = Object.entries(files).map(([key, file]) => {
                                return { key, file, url: URL.createObjectURL(file) };
                            });
                            previewUrls.current = next.map((preview) => {
                                return preview.url;
                            });
                            setPreviews(next);
                        });
                    }}
                >
                    Camera snapshots
                </Button>
                <Button
                    size="small"
                    disabled={busy}
                    onClick={() => {
                        void perform(async () => {
                            setArtifacts(await api.saveFinalConfiguration());
                        });
                    }}
                >
                    Save with PDF
                </Button>
            </div>
            {api.error && <p role="alert">{api.error}</p>}
            <div className={s.links}>
                {artifacts.shareUrl && (
                    <a href={artifacts.shareUrl} target="_blank" rel="noreferrer">
                        Open saved configuration
                    </a>
                )}
                {artifacts.pdfUrl && (
                    <a href={artifacts.pdfUrl} target="_blank" rel="noreferrer">
                        Open PDF
                    </a>
                )}
                {artifacts.pdfFile && (
                    <button
                        onClick={() => {
                            if (artifacts.pdfFile) downloadFile(artifacts.pdfFile);
                        }}
                    >
                        Download generated PDF
                    </button>
                )}
                {Object.entries(artifacts.snapshotUrls ?? {}).map(([key, url]) => {
                    return (
                        <a key={key} href={url} target="_blank" rel="noreferrer">
                            {key}
                        </a>
                    );
                })}
            </div>
            {previews.map((preview) => {
                return (
                    <figure key={preview.key}>
                        <img src={preview.url} alt={preview.key} className={s.preview} />
                        <figcaption>
                            <a href={preview.url} download={preview.file.name}>
                                {preview.key}
                            </a>
                        </figcaption>
                    </figure>
                );
            })}
        </section>
    );
};
