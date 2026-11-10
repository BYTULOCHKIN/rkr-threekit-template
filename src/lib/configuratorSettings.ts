import type { NestedPath } from '@/context/ThreekitContext/nested-types';
import type { PdfOptions } from '@/services/pdf/pdfModel';
import type { CameraView } from '@/services/threekit/cameraSnapshots';

/** Project-specific settings; the default template works without named cameras or nested assets. */
export const configuratorSettings: {
    nestedPaths: NestedPath[];
    cameras: CameraView[];
    pdf: PdfOptions;
    shareBaseUrl?: string;
} = {
    nestedPaths: [],
    cameras: [],
    pdf: { title: 'Configuration', filename: 'configuration.pdf' },
};
