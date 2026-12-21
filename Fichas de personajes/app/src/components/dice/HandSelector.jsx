import React from 'react';
import './HandSelector.css';

const HAND_COLORS = [
  { id: 'roja', label: 'ROJA', preview: '/Manos/Mano roja abierta.png' },
  { id: 'amarilla', label: 'PATITO', preview: '/Manos/Mano amarilla abierta.png' }
];

const HandSelector = ({ selectedColor, onColorChange }) => {
  return (
    <div className="hand-selector-box flex items-center gap-2 bg-black/75 border-2 border-[#00ffcc]/60 rounded-lg px-2.5 py-1.5 shadow-[2px_2px_0px_#000]">
      <span className="text-[10px] sm:text-xs uppercase tracking-wider text-[#00ffcc] font-bold select-none pr-1 drop-shadow-[1px_1px_0px_#000]">
        MANOS:
      </span>
      <div className="flex items-center gap-2">
        {HAND_COLORS.map(color => {
          const isSelected = selectedColor === color.id;
          return (
            <button
              key={color.id}
              type="button"
              onClick={() => onColorChange(color.id)}
              className={`hand-btn px-2.5 py-1 rounded flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#00ffcc] bg-[#00ffcc]/25 shadow-[0_0_10px_#00ffcc]'
                  : 'border-neutral-600 bg-black/60 hover:border-neutral-400 hover:bg-neutral-800'
              }`}
              title={`Usar Mano ${color.label}`}
            >
              <img
                src={color.preview}
                alt={color.label}
                className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow"
              />
              <span
                className="text-[9px] sm:text-[10px] font-bold tracking-wider"
                style={{ color: isSelected ? '#00ffcc' : '#ffffff' }}
              >
                {color.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default HandSelector;
