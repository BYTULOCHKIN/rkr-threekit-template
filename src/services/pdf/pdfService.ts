import type { ConfigurationPdfModel } from './pdfModel';
import fontUrl from '@/assets/fonts/pdf/NotoSans-Regular.ttf?url';

let fontPromise: Promise<string> | undefined;
const loadFont = async (): Promise<string> => {
    if (fontPromise) return await fontPromise;
    fontPromise = (async () => {
        const response = await fetch(fontUrl);
        if (!response.ok) throw new Error(`PDF font could not be loaded (${response.status}).`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        let binary = '';
        for (let offset = 0; offset < bytes.length; offset += 8192) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
        }
        return btoa(binary);
    })();
    try {
        return await fontPromise;
    } catch (error) {
        fontPromise = undefined;
        throw error;
    }
};

/** Creates a paginated UTF-8 configuration PDF with optional exact saved camera files. */
export const createConfigurationPdf = async (
    model: ConfigurationPdfModel,
    snapshots: Record<string, File> = {}
): Promise<File> => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ format: 'a4', unit: 'mm', compress: true, putOnlyUsedFonts: true });
    doc.addFileToVFS('NotoSans-Regular.ttf', await loadFont());
    doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
    doc.setFont('NotoSans', 'normal');
    const paintPage = () => {
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 210, 297, 'F');
    };
    paintPage();
    let y = 18;
    const write = (text: string, fontSize = 10, url?: string) => {
        doc.setFontSize(fontSize);
        const lines = doc.splitTextToSize(text, 178) as string[];
        for (const line of lines) {
            const height = fontSize * 0.5;
            if (y + height > 278) {
                doc.addPage();
                paintPage();
                y = 18;
            }
            doc.text(line, 16, y);
            if (url) doc.link(16, y - height + 1, 178, height, { url });
            y += height;
        }
        y += 3;
    };
    write(model.title, 18);
    write(model.createdAt);
    if (model.shortId) write(`ID: ${model.shortId}`);
    if (model.shareUrl) write(model.shareUrl, 10, model.shareUrl);
    for (const row of model.rows) {
        doc.setFontSize(10);
        const labels = doc.splitTextToSize(row.label, 54) as string[];
        const values = doc.splitTextToSize(row.value, 116) as string[];
        const lineCount = Math.max(labels.length, values.length);
        for (let index = 0; index < lineCount; index += 1) {
            if (y + 5 > 278) {
                doc.addPage();
                paintPage();
                y = 18;
            }
            if (labels[index]) doc.text(labels[index], 16, y);
            if (values[index]) doc.text(values[index], 78, y);
            y += 5;
        }
        doc.setDrawColor(220, 220, 220);
        doc.line(16, y - 2, 194, y - 2);
        y += 3;
    }
    for (const [key, file] of Object.entries(snapshots)) {
        write(key, 12);
        const image = new Uint8Array(await file.arrayBuffer());
        const properties = doc.getImageProperties(image);
        const scale = Math.min(178 / properties.width, 110 / properties.height);
        const width = properties.width * scale;
        const height = properties.height * scale;
        if (y + height > 278) {
            doc.addPage();
            paintPage();
            y = 18;
        }
        doc.addImage(image, file.type === 'image/jpeg' ? 'JPEG' : 'PNG', 16, y, width, height);
        y += height + 8;
    }
    const pageCount = doc.getNumberOfPages();
    for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page);
        doc.setFontSize(9);
        doc.text(`${page} / ${pageCount}`, 194, 290, { align: 'right' });
    }
    const filename = model.filename.replace(/[\\/]/g, '_');
    return new File([doc.output('blob')], filename.endsWith('.pdf') ? filename : `${filename}.pdf`, {
        type: 'application/pdf',
    });
};
