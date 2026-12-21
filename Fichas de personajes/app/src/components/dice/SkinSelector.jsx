import React from 'react';
import diceManifest from './diceManifest.json';
import { D20 } from './DiceSvg';
import './SkinSelector.css';

const SkinSelector = ({ selectedSkin, onSkinChange }) => {
  const skins = ['Clásicos', ...Object.keys(diceManifest)];

  return (
    <div className="skin-selector pixel-panel flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase font-bold tracking-wider text-[#00ffcc] drop-shadow-[2px_2px_0px_#000]">
          Elegir Estilo de Dado
        </h3>
        <span className="text-[9px] font-bold text-[#00ff55] bg-black/60 border border-[#00ff55]/50 px-2 py-0.5 rounded">
          {selectedSkin.replace(/^Dados\s+/, '').toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
        {skins.map(skin => {
          const isClassic = skin === 'Clásicos';
          const isSelected = selectedSkin === skin;
          const shortName = isClassic ? 'CLÁSICOS' : skin.replace(/^Dados\s+/, '').toUpperCase();

          return (
            <button
              key={skin}
              type="button"
              className={`skin-retro-card p-1.5 rounded flex flex-col items-center justify-between transition-all duration-150 cursor-pointer ${
                isSelected
                  ? 'bg-black/80 border-2 border-[#00ff55] shadow-[0_0_10px_#00ff55] scale-105'
                  : 'bg-black/60 border-2 border-[#553377] hover:border-[#aaa] hover:scale-105'
              }`}
              onClick={() => onSkinChange(skin)}
              title={skin}
            >
              {/* Imagen del Dado */}
              <div className="w-12 h-12 flex items-center justify-center relative my-0.5">
                {isClassic ? (
                  <div className="w-8 h-8">
                    <D20 color="#55ffff" stroke="#000" />
                  </div>
                ) : (
                  <img
                    src={diceManifest[skin]?.thumbnail || ''}
                    alt={skin}
                    className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]"
                    loading="lazy"
                  />
                )}
              </div>

              {/* Nombre en fuente retro pixel sin solapamientos */}
              <span
                className="text-[7px] sm:text-[8px] font-bold text-center mt-1 leading-tight truncate w-full"
                style={{ color: isSelected ? '#00ff55' : '#ffffff' }}
              >
                {shortName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SkinSelector;
