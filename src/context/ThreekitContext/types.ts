import type { IConfiguration, ICoordinates, ISetConfiguration } from '@threekit-tools/treble/dist/types';
import type { PdfOptions } from '@/services/pdf/pdfModel';
import type { SaveArtifactsOptions, SavedConfigurationArtifacts } from '@/services/threekit/artifactService';
import type { CameraView } from '@/services/threekit/cameraSnapshots';
import type { NestedAttributeUpdate } from '@/services/threekit/configurationService';
import type { NestedPath } from './nested-types';

export interface ThreekitContextValue {
    isLoaded: boolean;
    isProcessing: boolean;
    error: string | null;
    setAttribute: (name: string, value: ISetConfiguration[string]) => Promise<void>;
    setNestedAttribute: (path: NestedPath, name: string, value: ISetConfiguration[string]) => Promise<void>;
    setNestedAttributes: (updates: NestedAttributeUpdate[]) => Promise<void>;
    registerNestedPath: (path: NestedPath) => () => void;
    getTranslation: (nodeId: string) => Promise<ICoordinates>;
    getRotation: (nodeId: string) => Promise<ICoordinates>;
    getConfigurationSnapshot: () => IConfiguration;
    restoreConfiguration: (configuration: IConfiguration) => Promise<void>;
    resetConfiguration: () => Promise<void>;
    undo: () => Promise<void>;
    redo: () => Promise<void>;
    saveConfiguration: (metadata?: Record<string, unknown>) => Promise<string>;
    takeSnapshots: (views?: CameraView[]) => Promise<Record<string, File>>;
    exportPdf: (options?: PdfOptions, views?: CameraView[]) => Promise<File>;
    saveFinalConfiguration: (options?: SaveArtifactsOptions) => Promise<SavedConfigurationArtifacts>;
}
