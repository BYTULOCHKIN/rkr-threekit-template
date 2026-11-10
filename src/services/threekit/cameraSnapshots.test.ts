import { useConfiguratorStore as store } from '@/store/store';
import { beforeEach, describe, expect, it } from 'vitest';
import { takeSnapshots } from './artifactService';
import { initializeConfiguration, setAttribute } from './configurationService';
import { createTestPlayer } from './testPlayer';

describe('camera snapshots', () => {
    let fixture: ReturnType<typeof createTestPlayer>;
    beforeEach(() => {
        fixture = createTestPlayer();
        initializeConfiguration();
    });

    it('renders exact named cameras, honors dimensions and returns image files without history changes', async () => {
        const configuration = fixture.getConfiguration();
        const snapshots = await takeSnapshots([{ key: 'front', cameraName: 'Front (A)*', width: 360, height: 720 }]);
        expect(fixture.player.scene.filterNodes).toHaveBeenCalledWith({
            from: fixture.player.instanceId,
            hierarchical: true,
            type: 'Camera',
            name: /^Front \(A\)\*$/,
        });
        expect(fixture.player.snapshotAsync).toHaveBeenCalledWith({
            cameraId: 'camera',
            mimeType: 'image/png',
            size: { width: 360, height: 720 },
        });
        expect(snapshots.front.name).toBe('front.png');
        expect(snapshots.front.type).toBe('image/png');
        expect(snapshots.front.size).toBeGreaterThan(0);
        expect(fixture.getConfiguration()).toEqual(configuration);
        expect(store.temporal.getState().pastStates).toHaveLength(0);
    });

    it('waits for queued edits and uses camera IDs', async () => {
        const edit = setAttribute('Finish', 'blue');
        fixture.player.snapshotAsync.mockImplementation(async () => {
            expect(fixture.getConfiguration().Finish).toBe('blue');
            return await Promise.resolve('data:image/png;base64,aGVsbG8=');
        });
        await Promise.all([edit, takeSnapshots([{ key: 'front', cameraId: 'camera' }])]);
        expect(fixture.player.scene.filterNodes).toHaveBeenCalledWith(expect.objectContaining({ id: 'camera' }));
    });

    it('supports an empty camera setup', async () => {
        expect(await takeSnapshots([])).toEqual({});
        expect(fixture.player.snapshotAsync).not.toHaveBeenCalled();
    });

    it('rejects duplicate keys, ambiguous selectors and invalid sizes before rendering', async () => {
        await expect(
            takeSnapshots([
                { key: 'x', cameraId: 'a' },
                { key: 'x', cameraId: 'b' },
            ])
        ).rejects.toThrow('Duplicate');
        await expect(takeSnapshots([{ key: 'x', cameraId: 'a', cameraName: 'A' }])).rejects.toThrow('exactly one');
        await expect(takeSnapshots([{ key: 'x', cameraId: 'a', width: 0 }])).rejects.toThrow('dimensions');
        expect(fixture.player.snapshotAsync).not.toHaveBeenCalled();
    });

    it('rejects missing or duplicate cameras instead of falling back to the navigation view', async () => {
        fixture.player.scene.filterNodes.mockReturnValueOnce([]).mockReturnValueOnce(['a', 'b']);
        await expect(takeSnapshots([{ key: 'missing', cameraName: 'Unknown' }])).rejects.toThrow('found 0');
        await expect(takeSnapshots([{ key: 'ambiguous', cameraName: 'Front' }])).rejects.toThrow('found 2');
        expect(fixture.player.snapshotAsync).not.toHaveBeenCalled();
        expect(store.getState().isProcessing).toBe(false);
    });

    it('identifies a failed view and never returns a partial set as success', async () => {
        fixture.player.snapshotAsync.mockRejectedValueOnce(new Error('renderer failed'));
        await expect(takeSnapshots([{ key: 'front', cameraId: 'camera' }])).rejects.toThrow('"front" failed');
        expect(store.getState().isProcessing).toBe(false);
        expect(store.getState().error).toContain('renderer failed');
    });
});
