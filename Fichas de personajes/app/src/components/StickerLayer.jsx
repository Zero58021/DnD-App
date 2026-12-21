import React, { useState, useRef, useEffect } from 'react';

const AVAILABLE_STICKERS = [
  '🩸', '🗡️', '🛡️', '🏹', '⚔️', '💣', '🧨', '📜', '🕯️', '🔮', '✨', '⚡', '🪄', '🧪', '💎', '🔑', '🧭',
  '🌸', '🍃', '🔥', '💧', '🌊', '❄️', '🌪️', '🌲', '🍄', '💀', '🦴', '👁️', '🐾', '🦇', '🕷️', '🕸️', '🐉', '🐍', '🐺',
  '👑', '⭐', '❤️', '💔', '💍', '💰', '🪙', '⚜️', '🎭', '🎲'
];

export default function StickerLayer({ stickers, onUpdate, menuClass = "top-0 right-0", isReadOnly = false }) {
  const containerRef = useRef(null);
  const [showStickerMenu, setShowStickerMenu] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [localStickers, setLocalStickers] = useState(stickers || []);
  const didMoveRef = useRef(false);

  useEffect(() => {
    if (!draggingId) setLocalStickers(stickers || []);
  }, [stickers, draggingId]);

  const emitUpdate = (next) => {
    if (typeof onUpdate === 'function') onUpdate(next);
  };

  const addSticker = (emoji) => {
    const newSticker = {
      id: `stk_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      emoji,
      x: 40 + Math.random() * 20,
      y: 40 + Math.random() * 20,
      rotate: (Math.random() * 40) - 20,
      scale: 1 + (Math.random() * 0.8)
    };
    const updated = [...(stickers || []), newSticker];
    emitUpdate(updated);
    setShowStickerMenu(false);
  };

  const removeSticker = (id) => {
    emitUpdate((stickers || []).filter(s => s.id !== id));
  };

  const handlePointerDown = (e, id) => {
    if (e.target.closest('.delete-btn')) return;
    e.stopPropagation();

    const stickerEl = e.currentTarget;
    const rect = stickerEl.getBoundingClientRect();
    didMoveRef.current = false;
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
    setDraggingId(id);
    try {
      stickerEl.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e) => {
    if (!draggingId || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    if (!containerRect.width || !containerRect.height) return;
    let newX_px = e.clientX - containerRect.left - dragOffset.x;
    let newY_px = e.clientY - containerRect.top - dragOffset.y;

    let newX_pct = (newX_px / containerRect.width) * 100;
    let newY_pct = (newY_px / containerRect.height) * 100;

    newX_pct = Math.max(-5, Math.min(newX_pct, 100));
    newY_pct = Math.max(-5, Math.min(newY_pct, 100));

    didMoveRef.current = true;
    setLocalStickers(prev => prev.map(s => s.id === draggingId ? { ...s, x: newX_pct, y: newY_pct } : s));
  };

  const handlePointerUp = (e) => {
    if (!draggingId) return;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (didMoveRef.current) {
      const draggedSticker = localStickers.find(s => s.id === draggingId);
      if (draggedSticker) {
        const updatedStickers = (stickers || []).map(s => s.id === draggingId ? draggedSticker : s);
        emitUpdate(updatedStickers);
      }
    }
    didMoveRef.current = false;
    setDraggingId(null);
  };

  const adjustSticker = (id, property, delta) => {
    let updatedSticker = null;
    const newStickers = localStickers.map(s => {
      if (s.id === id) {
        let newVal;
        if (property === 'scale') {
          newVal = Math.max(0.3, Math.min(8, (s.scale || 1) + delta));
          updatedSticker = { ...s, scale: newVal };
        } else {
          updatedSticker = { ...s, rotate: (s.rotate || 0) + delta };
        }
        return updatedSticker;
      }
      return s;
    });

    if (updatedSticker) {
      setLocalStickers(newStickers);
      const newPlayerStickers = (stickers || []).map(s => s.id === id ? updatedSticker : s);
      emitUpdate(newPlayerStickers);
    }
  };

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-none z-30">
      {!isReadOnly && (
      <div className={`absolute z-50 pointer-events-auto ${menuClass}`}>
        <button 
          onClick={() => setShowStickerMenu(!showStickerMenu)}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors shadow-lg border border-white/20 hover:scale-110"
          title="Añadir Sticker"
        >
          ✨
        </button>
        
        {showStickerMenu && (
          <div className="absolute top-12 right-0 bg-neutral-900/95 border border-white/20 p-3 rounded-lg shadow-2xl w-64 backdrop-blur-md">
            <div className="text-xs font-bold uppercase tracking-widest text-center mb-2 text-white/70">Pegatinas</div>
            <div className="grid grid-cols-4 gap-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
              {AVAILABLE_STICKERS.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => addSticker(emoji)}
                  className="text-2xl hover:scale-125 transition-transform flex items-center justify-center w-10 h-10 rounded bg-white/5 hover:bg-white/10"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {localStickers.map(sticker => (
        <div
          key={sticker.id}
          className={`absolute inline-flex items-center justify-center select-none group ${isReadOnly ? 'pointer-events-none' : 'pointer-events-auto'}`}
          style={{
            left: `${sticker.x}%`,
            top: `${sticker.y}%`,
            zIndex: draggingId === sticker.id ? 50 : 20,
            touchAction: 'none',
            cursor: isReadOnly ? 'default' : 'move'
          }}
          onPointerDown={isReadOnly ? undefined : (e) => handlePointerDown(e, sticker.id)}
          onPointerMove={isReadOnly ? undefined : handlePointerMove}
          onPointerUp={isReadOnly ? undefined : handlePointerUp}
          onPointerCancel={isReadOnly ? undefined : handlePointerUp}
        >
          <span 
            className="text-4xl filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] pointer-events-none transition-transform"
            style={{ transform: `rotate(${sticker.rotate}deg) scale(${sticker.scale})` }}
          >
            {sticker.emoji}
          </span>
          {!isReadOnly && (
          <>
            <button
              className="delete-btn absolute -top-3 -right-3 bg-red-600/90 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-md hover:bg-red-500 hover:scale-110 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                removeSticker(sticker.id);
              }}
              title="Eliminar"
            >
              ✕
            </button>
            
            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-neutral-900/90 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-xl border border-white/20 whitespace-nowrap">
              <button 
                className="delete-btn text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold"
                onClick={(e) => { e.stopPropagation(); adjustSticker(sticker.id, 'scale', -0.2); }}
                title="Más pequeño"
              >−</button>
              <button 
                className="delete-btn text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold"
                onClick={(e) => { e.stopPropagation(); adjustSticker(sticker.id, 'scale', 0.2); }}
                title="Más grande"
              >+</button>
              <div className="w-[1px] h-5 bg-white/30 mx-1"></div>
              <button 
                className="delete-btn text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold"
                onClick={(e) => { e.stopPropagation(); adjustSticker(sticker.id, 'rotate', -15); }}
                title="Girar Izquierda"
              >↺</button>
              <button 
                className="delete-btn text-white hover:bg-white/20 rounded w-7 h-7 flex items-center justify-center text-sm font-bold"
                onClick={(e) => { e.stopPropagation(); adjustSticker(sticker.id, 'rotate', 15); }}
                title="Girar Derecha"
              >↻</button>
            </div>
          </>
          )}
        </div>
      ))}
    </div>
  );
}
