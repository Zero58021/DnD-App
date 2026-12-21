import React from 'react';
import './DiceSelector.css';

const DND_DICE = [
  { type: 'd4', sides: 4, name: '+D4' },
  { type: 'd6', sides: 6, name: '+D6' },
  { type: 'd8', sides: 8, name: '+D8' },
  { type: 'd10', sides: 10, name: '+D10' },
  { type: 'd12', sides: 12, name: '+D12' },
  { type: 'd20', sides: 20, name: '+D20' },
  { type: 'd100', sides: 100, name: '+D100' },
];

const DiceSelector = ({ onAddDie, playArea = [] }) => {
  return (
    <div className="dice-selector pixel-panel flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase font-bold tracking-wider text-[#00ffcc] drop-shadow-[2px_2px_0px_#000]">
          Añadir Dados
        </h3>
        <span className="text-[9px] text-[#aaa] hidden sm:inline">
          Haz clic para agregar a la mesa
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {DND_DICE.map(die => {
          const countOnTable = playArea.filter(d => d.sides === die.sides).length;

          return (
            <button
              key={die.type}
              type="button"
              className="pixel-btn relative px-3 py-2 sm:px-4 sm:py-2.5 bg-[#00ffcc] hover:bg-[#33ffdd] text-black border-2 sm:border-3 border-white text-[10px] sm:text-xs font-bold transition-all flex items-center justify-center cursor-pointer"
              onClick={() => onAddDie(die.sides)}
              title={`Añadir ${die.name}`}
            >
              {countOnTable > 0 && (
                <span className="absolute -top-2.5 -right-2.5 bg-[#ff0055] text-white font-bold text-[8px] sm:text-[9px] px-1.5 py-0.5 border border-black shadow-[2px_2px_0px_#000]">
                  x{countOnTable}
                </span>
              )}
              <span className="font-bold tracking-wider">{die.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DiceSelector;
