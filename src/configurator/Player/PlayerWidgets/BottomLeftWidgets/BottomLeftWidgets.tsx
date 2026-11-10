import { useEffect } from 'react';
import { Player } from '@threekit-tools/treble/dist';
import { getHistoryShortcut } from '@/lib/utils/historyShortcut';
import { useThreekit } from '@/context/ThreekitContext';
import { useUndoRedo } from '@/context/ThreekitContext/hooks/useUndoRedo';
import { Button } from '@/components/ui/Button/Button';
import s from './BottomLeftWidgets.module.css';

export const BottomLeftWidgets = () => {
    const { undo, redo, canUndo, canRedo } = useUndoRedo();
    const { isLoaded, isProcessing } = useThreekit();
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isLoaded || isProcessing) return;
            const action = getHistoryShortcut(event);
            if (action === 'undo' && canUndo) {
                event.preventDefault();
                void undo().catch(() => {});
            }
            if (action === 'redo' && canRedo) {
                event.preventDefault();
                void redo().catch(() => {});
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [undo, redo, canUndo, canRedo, isLoaded, isProcessing]);
    return (
        <Player.BottomLeftWidgets>
            <div className={s.container_widgets}>
                <Button
                    className={s.button}
                    disabled={!isLoaded || isProcessing || !canUndo}
                    onClick={() => {
                        void undo().catch(() => {});
                    }}
                >
                    Undo
                </Button>
                <Button
                    className={s.button}
                    disabled={!isLoaded || isProcessing || !canRedo}
                    onClick={() => {
                        void redo().catch(() => {});
                    }}
                >
                    Redo
                </Button>
            </div>
        </Player.BottomLeftWidgets>
    );
};
