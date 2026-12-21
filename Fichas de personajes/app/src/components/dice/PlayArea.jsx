import React from 'react';
import Dice from './Dice';
import HandSelector from './HandSelector';
import './PlayArea.css';

const PlayArea = ({ playArea, onRoll, onClear, rollState, handColor, onHandColorChange, selectedSkin }) => {
  const totalPlayValue = playArea.reduce((sum, die) => sum + (die.value || 0), 0);
  const isRolling = rollState !== 'idle';
  const hasDice = playArea.length > 0;

  return (
    <div className="play-area pixel-panel flex flex-col gap-3">
      {/* Cabecera de la Mesa Retro */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#00ffcc]/30 pb-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#00ffcc] drop-shadow-[2px_2px_0px_#000]">
            Mesa de Tiradas
          </h2>
          {onHandColorChange && (
            <HandSelector selectedColor={handColor} onColorChange={onHandColorChange} />
          )}
        </div>

        <div className="flex items-center gap-3">
          {hasDice && rollState === 'idle' && totalPlayValue > 0 && (
            <div className="pop-in text-[#00ff55] font-bold text-sm sm:text-base drop-shadow-[2px_2px_0px_#000] flex items-center gap-2">
              <span className="text-[10px] opacity-75">TOTAL:</span>
              <span className="text-base sm:text-lg">{totalPlayValue}</span>
            </div>
          )}

          <button
            type="button"
            className="pixel-btn bg-[#ff0055] text-white text-[9px] sm:text-[10px] px-3 py-1.5 border-2 border-white disabled:opacity-40 disabled:cursor-not-allowed"
            onClick={onClear}
            disabled={isRolling || !hasDice}
            title="Limpiar mesa"
          >
            Limpiar
          </button>
        </div>
      </div>

      {/* Tapete Retro de Dados */}
      <div className="dice-tray-surface relative flex-1 min-h-[220px] sm:min-h-[260px] rounded-lg flex items-center justify-center p-4 overflow-hidden">
        {/* Dados sobre la mesa */}
        {rollState !== 'shaking' && hasDice && (
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 w-full z-10">
            {playArea.map((die) => (
              <Dice
                key={die.id}
                {...die}
                skin={selectedSkin || die.skin}
                isThrowing={rollState === 'throwing'}
              />
            ))}
          </div>
        )}

        {/* Mensaje cuando está vacía */}
        {!hasDice && (
          <div className="flex flex-col items-center justify-center text-center p-4 text-[#8888aa] select-none">
            <span className="text-2xl sm:text-3xl opacity-40 mb-2">🎲</span>
            <p className="text-[10px] sm:text-xs leading-relaxed max-w-md">
              Añade dados usando los botones de abajo.
            </p>
          </div>
        )}

        {/* Animación de Mano Agitando */}
        {rollState === 'shaking' && (
          <div className="shaking-fist w-44 h-44 sm:w-56 sm:h-56 z-50">
            <img
              src={`/Manos/Mano ${handColor} cerrada.png`}
              alt="Mano agitando"
              style={{ width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: 'screen' }}
            />
          </div>
        )}

        {/* Animación de Mano Lanzando */}
        {rollState === 'throwing' && (
          <div className="throwing-hand w-44 h-44 sm:w-56 sm:h-56 z-50">
            <img
              src={`/Manos/Mano ${handColor} abierta.png`}
              alt="Mano lanzando"
              style={{ width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: 'screen' }}
            />
          </div>
        )}
      </div>

      {/* Botón Arcade de Lanzar */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          className="pixel-btn bg-[#00ffcc] text-black text-xs sm:text-sm px-8 sm:px-12 py-3 border-3 border-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#33ffdd] font-bold"
          onClick={onRoll}
          disabled={!hasDice || isRolling}
        >
          {isRolling ? 'LANZANDO...' : '¡LANZAR DADOS!'}
        </button>
      </div>
    </div>
  );
};

export default PlayArea;
