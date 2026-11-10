import { describe, expect, it, vi } from 'vitest';
import { getHistoryShortcut } from './historyShortcut';

const event = (extra: Partial<KeyboardEvent> = {}) => {
    return {
        target: null,
        isComposing: false,
        altKey: false,
        ctrlKey: true,
        metaKey: false,
        shiftKey: false,
        key: 'z',
        ...extra,
    };
};

describe('history shortcuts', () => {
    it('handles Windows/Linux and macOS undo/redo including uppercase keys', () => {
        vi.stubGlobal('Element', class {});
        expect(getHistoryShortcut(event())).toBe('undo');
        expect(getHistoryShortcut(event({ key: 'Z', shiftKey: true }))).toBe('redo');
        expect(getHistoryShortcut(event({ key: 'y' }))).toBe('redo');
        expect(getHistoryShortcut(event({ ctrlKey: false, metaKey: true }))).toBe('undo');
        expect(getHistoryShortcut(event({ isComposing: true }))).toBeUndefined();
        expect(getHistoryShortcut(event({ altKey: true }))).toBeUndefined();
    });

    it('leaves native field undo untouched', () => {
        class Field {
            closest() {
                return this;
            }
        }
        vi.stubGlobal('Element', Field);
        const target = new Field() as unknown as EventTarget;
        expect(getHistoryShortcut(event({ target }))).toBeUndefined();
    });
});
