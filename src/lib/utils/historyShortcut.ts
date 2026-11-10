/** Resolves history shortcuts without overriding native text-field undo or IME input. */
export const getHistoryShortcut = (
    event: Pick<KeyboardEvent, 'target' | 'isComposing' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'key'>
): 'undo' | 'redo' | undefined => {
    if (event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return undefined;
    if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
    ) {
        return undefined;
    }
    const key = event.key.toLowerCase();
    if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
    if (key === 'y' && event.ctrlKey && !event.metaKey && !event.shiftKey) return 'redo';
    return undefined;
};
