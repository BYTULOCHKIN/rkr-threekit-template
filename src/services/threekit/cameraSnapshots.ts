import { evaluatePlayer } from './playerApi';

export interface CameraView {
    key: string;
    cameraId?: string;
    cameraName?: string;
    width?: number;
    height?: number;
    mimeType?: 'image/png' | 'image/jpeg';
}

interface SnapshotPlayer {
    instanceId: string;
    scene: {
        filterNodes: (query: {
            from: string;
            hierarchical: boolean;
            type: 'Camera';
            id?: string;
            name?: RegExp;
        }) => string[];
    };
    snapshotAsync: (options: {
        cameraId: string;
        size: { width: number; height: number };
        mimeType: string;
    }) => Promise<string>;
}

/** Validates snapshot settings before rendering or persisting any artifacts. */
export const validateCameraViews = (views: CameraView[]): void => {
    const keys = new Set<string>();
    for (const view of views) {
        if (!view.key.trim() || keys.has(view.key)) throw new Error(`Duplicate or empty snapshot key: ${view.key}`);
        keys.add(view.key);
        if (Boolean(view.cameraId?.trim()) === Boolean(view.cameraName?.trim())) {
            throw new Error(`Specify exactly one camera ID or name for snapshot: ${view.key}`);
        }
        for (const dimension of [view.width ?? 1200, view.height ?? 1200]) {
            if (!Number.isInteger(dimension) || dimension < 1 || dimension > 8192) {
                throw new Error(`Snapshot dimensions must be integers between 1 and 8192: ${view.key}`);
            }
        }
        if (view.mimeType && !['image/png', 'image/jpeg'].includes(view.mimeType)) {
            throw new Error(`Unsupported snapshot format: ${view.key}`);
        }
    }
};

/** Captures explicit camera nodes without changing the active navigation camera. Call inside runPlayerOperation. */
export const captureCameraSnapshots = async (views: CameraView[]): Promise<Record<string, File>> => {
    validateCameraViews(views);
    if (views.length === 0) return {};
    await evaluatePlayer();
    const player = window.threekit.player as unknown as SnapshotPlayer;
    const snapshots: [string, File][] = [];
    for (const view of views) {
        try {
            const name = view.cameraName?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const ids = player.scene.filterNodes({
                from: player.instanceId,
                hierarchical: true,
                type: 'Camera',
                ...(view.cameraId ? { id: view.cameraId } : { name: new RegExp(`^${name}$`) }),
            });
            if (ids.length !== 1) throw new Error(`Expected one camera, found ${ids.length}.`);
            const dataUrl = await player.snapshotAsync({
                cameraId: ids[0],
                mimeType: view.mimeType ?? 'image/png',
                size: { width: view.width ?? 1200, height: view.height ?? 1200 },
            });
            if (!dataUrl.startsWith('data:image/')) throw new Error('Player returned an invalid image.');
            const response = await fetch(dataUrl);
            const blob = await response.blob();
            if (!blob.size || !['image/png', 'image/jpeg'].includes(blob.type)) {
                throw new Error('Player returned an empty or unsupported image.');
            }
            const extension = blob.type === 'image/jpeg' ? 'jpg' : 'png';
            const filename = view.key.replace(/[^\p{L}\p{N}_-]/gu, '_');
            snapshots.push([view.key, new File([blob], `${filename}.${extension}`, { type: blob.type })]);
        } catch (cause) {
            throw new Error(
                `Snapshot "${view.key}" failed: ${cause instanceof Error ? cause.message : String(cause)}`,
                { cause }
            );
        }
    }
    return Object.fromEntries(snapshots);
};
