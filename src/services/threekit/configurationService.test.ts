import { useConfiguratorStore as store } from '@/store/store';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { nestedPathKey } from './configuration';
import {
    getConfigurationSnapshot,
    initializeConfiguration,
    registerNestedPath,
    resetConfiguration,
    restoreConfiguration,
    runPlayerOperation,
    setAttribute,
    setNestedAttributes,
    travelHistory,
} from './configurationService';
import { createTestPlayer } from './testPlayer';

describe('Player configuration history', () => {
    let fixture: ReturnType<typeof createTestPlayer>;
    let unregister: () => void;
    beforeEach(() => {
        store.setState({ isLoaded: false });
        fixture = createTestPlayer();
        unregister = registerNestedPath(['Template']);
        initializeConfiguration();
    });
    afterEach(() => {
        unregister();
    });

    it('keeps root and nested values in one-step snapshots, with scene evaluation and no service steps', async () => {
        expect(store.temporal.getState().pastStates).toHaveLength(0);
        await setAttribute('Finish', 'blue');
        await setNestedAttributes([
            { path: ['Template'], name: 'Text', value: 'updated' },
            { path: ['Template'], name: 'Scale', value: 2 },
        ]);
        expect(fixture.evaluate).toHaveBeenCalledTimes(2);
        expect(store.temporal.getState().pastStates).toHaveLength(2);
        await travelHistory('undo');
        expect(fixture.getConfiguration().Template).toMatchObject({ configuration: { Text: 'hello', Scale: 1 } });
        expect(store.getState().nestedAttributes[nestedPathKey(['Template'])][0].value).toBe('hello');
        await travelHistory('undo');
        expect(fixture.getConfiguration().Finish).toBe('red');
        await travelHistory('redo');
        await travelHistory('redo');
        expect(fixture.getConfiguration().Template).toMatchObject({ configuration: { Text: 'updated', Scale: 2 } });
        expect(store.getState().configuration).toEqual(fixture.getConfiguration());
        await runPlayerOperation(async () => {
            await Promise.resolve();
        });
        expect(store.temporal.getState().pastStates).toHaveLength(2);
    });

    it('ignores no-op edits and clears redo on a new edit', async () => {
        await setAttribute('Finish', 'red');
        expect(store.temporal.getState().pastStates).toHaveLength(0);
        await setAttribute('Finish', 'blue');
        await travelHistory('undo');
        expect(store.temporal.getState().futureStates).toHaveLength(1);
        await setAttribute('Finish', 'green');
        expect(store.temporal.getState().futureStates).toHaveLength(0);
    });

    it('returns independent snapshots, restores as one step, resets to the loaded recipe', async () => {
        const snapshot = getConfigurationSnapshot();
        snapshot.Finish = 'external';
        expect(fixture.getConfiguration().Finish).toBe('red');
        await restoreConfiguration(snapshot);
        expect(store.temporal.getState().pastStates).toHaveLength(1);
        await resetConfiguration();
        expect(fixture.getConfiguration().Finish).toBe('red');
        expect(store.temporal.getState().pastStates).toHaveLength(0);
        expect(store.temporal.getState().futureStates).toHaveLength(0);
    });

    it('clears unavailable nested data on an asset swap and restores it on undo', async () => {
        await setAttribute('Template', { assetId: 'empty' });
        expect(store.getState().nestedAttributes[nestedPathKey(['Template'])]).toEqual([]);
        await travelHistory('undo');
        expect(store.getState().nestedAttributes[nestedPathKey(['Template'])]).toHaveLength(2);
    });

    it('rolls back a partially applied batch without committing history', async () => {
        const before = fixture.getConfiguration();
        await expect(
            setNestedAttributes([
                { path: ['Template'], name: 'Text', value: 'partial' },
                { path: ['Missing'], name: 'Text', value: 'fail' },
            ])
        ).rejects.toThrow('unavailable');
        expect(fixture.getConfiguration()).toEqual(before);
        expect(store.getState().configuration).toEqual(before);
        expect(store.temporal.getState().pastStates).toHaveLength(0);
        expect(store.getState().isProcessing).toBe(false);
    });

    it('preserves history cursor and scene when an undo evaluation fails', async () => {
        await setAttribute('Finish', 'blue');
        fixture.evaluate.mockRejectedValueOnce(new Error('evaluate failed'));
        await expect(travelHistory('undo')).rejects.toThrow('evaluate failed');
        expect(fixture.getConfiguration().Finish).toBe('blue');
        expect(store.temporal.getState().pastStates).toHaveLength(1);
        expect(store.temporal.getState().futureStates).toHaveLength(0);
        expect(store.getState().isProcessing).toBe(false);
        await travelHistory('undo');
        expect(fixture.getConfiguration().Finish).toBe('red');
    });

    it('reports both failures and stops work if recovery also fails', async () => {
        fixture.evaluate.mockRejectedValue(new Error('evaluate unavailable'));
        await expect(setAttribute('Finish', 'blue')).rejects.toThrow('recovery both failed');
        expect(store.getState().error).toContain('evaluate unavailable');
        expect(store.getState().isLoaded).toBe(false);
        expect(store.getState().isProcessing).toBe(false);
        await expect(setAttribute('Finish', 'green')).rejects.toThrow('not ready');
    });

    it('serializes concurrent edits and immutable inputs, and continues after rejection', async () => {
        const order: string[] = [];
        let release: () => void = () => {};
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        const first = runPlayerOperation(async () => {
            await gate;
            order.push('first');
        });
        const second = setAttribute('Finish', 'green');
        expect(store.getState().isProcessing).toBe(true);
        expect(() => {
            getConfigurationSnapshot();
        }).toThrow('idle');
        release();
        await Promise.all([first, second]);
        expect(order).toEqual(['first']);
        expect(fixture.getConfiguration().Finish).toBe('green');
        fixture.setConfiguration.mockRejectedValueOnce(new Error('change failed'));
        await expect(setAttribute('Finish', 'bad')).rejects.toThrow('change failed');
        await setAttribute('Finish', 'good');
        expect(fixture.getConfiguration().Finish).toBe('good');
    });

    it('keeps a 50-step history limit and does not reinitialize a mounted instance', async () => {
        for (let value = 0; value < 55; value += 1) await setAttribute('Counter', value);
        initializeConfiguration();
        expect(store.temporal.getState().pastStates).toHaveLength(50);
    });

    it('uses collision-free registered paths and reference-counted cleanup', () => {
        expect(nestedPathKey(['a.b'])).not.toBe(nestedPathKey(['a', 'b']));
        expect(nestedPathKey(['items', 1])).not.toBe(nestedPathKey(['items', '1']));
        const cleanup = registerNestedPath(['Template']);
        cleanup();
        expect(store.getState().nestedAttributes[nestedPathKey(['Template'])]).toHaveLength(2);
    });

    it('rejects unavailable Player operations without making API calls', async () => {
        store.setState({ isLoaded: false });
        await expect(setAttribute('Finish', 'blue')).rejects.toThrow('not ready');
        expect(fixture.setConfiguration).not.toHaveBeenCalled();
        expect(store.getState().isProcessing).toBe(false);
    });

    it('populates paths registered during a queued export, even without subsequent edits', async () => {
        let release: () => void = () => {};
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        const operation = runPlayerOperation(async () => {
            await gate;
        });
        const cleanup = registerNestedPath(['Template']);
        release();
        await operation;
        await runPlayerOperation(async () => {
            await Promise.resolve();
        });
        expect(store.getState().nestedAttributes[nestedPathKey(['Template'])]).toHaveLength(2);
        cleanup();
    });

    it('captures batch arguments before queued execution', async () => {
        const updates = [{ path: ['Template'] as const, name: 'Text', value: 'captured' }];
        const pending = setNestedAttributes(updates);
        updates[0].value = 'mutated';
        await pending;
        expect(fixture.getConfiguration().Template).toMatchObject({ configuration: { Text: 'captured' } });
    });
});
