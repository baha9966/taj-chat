import { Trash2 } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

interface SwipeToDeleteRowProps {
  itemKey: string;
  openKey: string | null;
  onOpenChange: (key: string | null) => void;
  onDelete: () => void | Promise<void>;
  deleteLabel: string;
  enabled?: boolean;
  roundedClassName?: string;
  onLongPress?: () => void;
  children: ReactNode;
}

const SWIPE_REVEAL_OFFSET = -86;
const SWIPE_OPEN_THRESHOLD = -36;
const SWIPE_INSTANT_DELETE_THRESHOLD = -132;
const SWIPE_MAX_LEFT_OFFSET = -176;
const LONG_PRESS_DURATION_MS = 460;

export function SwipeToDeleteRow({
  itemKey,
  openKey,
  onOpenChange,
  onDelete,
  deleteLabel,
  enabled = true,
  roundedClassName = 'rounded-2xl',
  onLongPress,
  children,
}: SwipeToDeleteRowProps) {
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    baseOffset: number;
    locked: 'none' | 'horizontal' | 'vertical';
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef<number>(0);

  function clearLongPressTimer() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      clearLongPressTimer();
    };
  }, []);

  if (!enabled && !onLongPress) {
    return <>{children}</>;
  }

  const isOpen = enabled && openKey === itemKey;
  const isDragging = dragOffset !== null;
  const offsetX = enabled ? (isDragging ? dragOffset : isOpen ? SWIPE_REVEAL_OFFSET : 0) : 0;
  const revealWidth = Math.max(0, Math.abs(offsetX) - 6);
  const showButton = enabled && offsetX < -4;
  const isStrongSwipe = offsetX <= SWIPE_INSTANT_DELETE_THRESHOLD;

  function triggerDelete() {
    clearLongPressTimer();
    onOpenChange(null);
    setDragOffset(null);
    dragRef.current = null;
    void onDelete();
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('[data-swipe-delete-btn="true"], input, textarea, audio')) return;

    if (enabled && openKey && openKey !== itemKey) {
      onOpenChange(null);
    }

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset: isOpen ? SWIPE_REVEAL_OFFSET : 0,
      locked: 'none',
    };

    clearLongPressTimer();
    if (onLongPress && !isOpen) {
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        if (!dragRef.current || dragRef.current.locked !== 'none') return;
        dragRef.current = null;
        suppressClickUntilRef.current = Date.now() + 550;
        try {
          navigator.vibrate?.(16);
        } catch {
          // Ignore vibration unsupported
        }
        onLongPress();
      }, LONG_PRESS_DURATION_MS);
    }
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (Math.abs(dx) > 9 || Math.abs(dy) > 9) {
      clearLongPressTimer();
    }

    if (!enabled) {
      if (Math.abs(dx) > 9 || Math.abs(dy) > 9) {
        drag.locked = 'vertical';
      }
      return;
    }

    if (drag.locked === 'vertical') return;

    if (drag.locked === 'none') {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        drag.locked = 'vertical';
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (drag.baseOffset === 0 && dx > 0) {
          drag.locked = 'vertical';
          return;
        }
        drag.locked = 'horizontal';
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
          // Ignore selection clear error
        }
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture error
        }
      } else {
        return;
      }
    }

    const nextOffset = Math.max(SWIPE_MAX_LEFT_OFFSET, Math.min(0, drag.baseOffset + dx));
    setDragOffset(nextOffset);
  }

  function handlePointerUpOrCancel(e: ReactPointerEvent<HTMLDivElement>, cancelled = false) {
    clearLongPressTimer();
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release error
      }
    }

    if (!enabled || drag.locked !== 'horizontal') {
      setDragOffset(null);
      return;
    }

    suppressClickUntilRef.current = Date.now() + 220;
    const dx = e.clientX - drag.startX;
    const finalOffset = cancelled
      ? 0
      : Math.max(SWIPE_MAX_LEFT_OFFSET, Math.min(0, drag.baseOffset + dx));
    setDragOffset(null);

    if (cancelled) {
      onOpenChange(null);
      return;
    }

    if (finalOffset <= SWIPE_INSTANT_DELETE_THRESHOLD) {
      try {
        navigator.vibrate?.(18);
      } catch {
        // Ignore vibration unsupported
      }
      triggerDelete();
      return;
    }

    if (finalOffset <= SWIPE_OPEN_THRESHOLD) {
      onOpenChange(itemKey);
    } else if (isOpen) {
      onOpenChange(null);
    }
  }

  function handleContextMenu(e: ReactMouseEvent<HTMLDivElement>) {
    if (!onLongPress) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('input, textarea, audio')) return;
    e.preventDefault();
    clearLongPressTimer();
    dragRef.current = null;
    suppressClickUntilRef.current = Date.now() + 300;
    onLongPress();
  }

  return (
    <div className={`relative overflow-hidden ${roundedClassName}`}>
      {showButton && (
        <div
          style={{ width: `${Math.min(revealWidth, 148)}px` }}
          className="absolute right-0 top-0 bottom-0 flex items-center justify-end pr-0.5 overflow-hidden pointer-events-none z-10"
        >
          <button
            type="button"
            data-swipe-delete-btn="true"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              triggerDelete();
            }}
            aria-label={deleteLabel}
            title={deleteLabel}
            className={`pointer-events-auto h-[calc(100%-6px)] min-h-[42px] w-full max-w-[136px] px-2.5 ${roundedClassName} text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              isStrongSwipe
                ? 'bg-rose-500 scale-[1.03] ring-2 ring-rose-300/60 shadow-lg shadow-rose-500/40'
                : 'bg-rose-600 hover:bg-rose-500 shadow-md'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            {revealWidth >= 64 && <span className="truncate">{deleteLabel}</span>}
          </button>
        </div>
      )}

      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => handlePointerUpOrCancel(e, false)}
        onPointerCancel={(e) => handlePointerUpOrCancel(e, true)}
        onContextMenu={handleContextMenu}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => {
          if (Date.now() < suppressClickUntilRef.current) {
            e.preventDefault();
            e.stopPropagation();
          } else if (isOpen && !(e.target as HTMLElement | null)?.closest('[data-swipe-delete-btn="true"]')) {
            e.preventDefault();
            e.stopPropagation();
            onOpenChange(null);
          }
        }}
        style={{
          transform: offsetX !== 0 ? `translateX(${offsetX}px)` : undefined,
          transition: isDragging ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
          WebkitTouchCallout: onLongPress ? 'none' : undefined,
        }}
        className={`relative touch-pan-y ${isDragging || onLongPress ? 'select-none' : ''}`}
      >
        {children}
      </div>
    </div>
  );
}

