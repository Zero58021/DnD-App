import React, { useState, useEffect, useRef } from 'react';
import PlayArea from './dice/PlayArea';
import DiceSelector from './dice/DiceSelector';
import SkinSelector from './dice/SkinSelector';
import CasinoRoulette from './dice/CasinoRoulette';
import { emitDiceRoll } from '../socketClient';
import './DiceTab.css';

const generateId = () => Math.random().toString(36).substr(2, 9);

export default function DiceTab({ player, isReadOnly = true, dmRollsPublic = false, onToggleDmRollsPublic }) {
  const [diceMode, setDiceMode] = useState('table'); // 'table' | 'roulette'
  const [playArea, setPlayArea] = useState([]);
  const [rollState, setRollState] = useState('idle'); // 'idle', 'shaking', 'throwing'
  const [handColor, setHandColor] = useState(() => localStorage.getItem('diceHandColor') || 'roja'); // default to 'roja'
  const [selectedSkin, setSelectedSkin] = useState(() => localStorage.getItem('diceSelectedSkin') || 'Clásicos');

  useEffect(() => {
    localStorage.setItem('diceHandColor', handColor);
  }, [handColor]);

  useEffect(() => {
    localStorage.setItem('diceSelectedSkin', selectedSkin);
  }, [selectedSkin]);

  const hasD20Crit = playArea.some(d => d.sides === 20 && d.value === 20);
  const hasD20Fail = playArea.some(d => d.sides === 20 && d.value === 1);

  const [showCritOverlay, setShowCritOverlay] = useState(false);
  const [showFailOverlay, setShowFailOverlay] = useState(false);
  const overlayTimerRef = useRef(null);
  const rollTimersRef = useRef([]);
  const lastHandledBatchRef = useRef(0);
  const [rollBatchId, setRollBatchId] = useState(0);

  const triggerCritOverlay = () => {
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    setShowFailOverlay(false);
    setShowCritOverlay(true);
    overlayTimerRef.current = setTimeout(() => setShowCritOverlay(false), 5000);
  };

  const triggerFailOverlay = () => {
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    setShowCritOverlay(false);
    setShowFailOverlay(true);
    overlayTimerRef.current = setTimeout(() => setShowFailOverlay(false), 5000);
  };

  useEffect(() => {
    return () => {
      if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
      rollTimersRef.current.forEach(t => clearTimeout(t));
      rollTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (diceMode !== 'table') return;
    if (rollState === 'idle' && rollBatchId > 0 && rollBatchId !== lastHandledBatchRef.current) {
      lastHandledBatchRef.current = rollBatchId;
      if (hasD20Crit) {
        triggerCritOverlay();
      } else if (hasD20Fail) {
        triggerFailOverlay();
      }
    } else if (rollState !== 'idle') {
      setShowCritOverlay(false);
      setShowFailOverlay(false);
    }
  }, [diceMode, rollState, rollBatchId, hasD20Crit, hasD20Fail]);

  const handleAddDie = (sides) => {
    if (rollState !== 'idle') return;
    const newDie = {
      id: generateId(),
      type: `d${sides}`,
      sides: sides,
      value: null,
      selected: false,
      skin: selectedSkin,
    };
    setPlayArea([...playArea, newDie]);
  };

  const handleClear = () => {
    setPlayArea([]);
  };

  const handleRoll = () => {
    if (playArea.length === 0 || rollState !== 'idle') return;

    const diceToRoll = playArea.map(die => ({ ...die, value: null }));
    setPlayArea(diceToRoll);

    setRollState('shaking');

    rollTimersRef.current.forEach(t => clearTimeout(t));
    const t1 = setTimeout(() => {
      setRollState('throwing');

      const t2 = setTimeout(() => {
        let totalValue = 0;
        const finishedDice = diceToRoll.map(die => {
          let value;
          if (die.sides === 100) {
            value = Math.floor(Math.random() * 100) + 1;
          } else {
            value = Math.floor(Math.random() * die.sides) + 1;
          }
          totalValue += value;
          return { ...die, value, skin: selectedSkin };
        });
        setPlayArea(finishedDice);
        setRollState('idle');
        setRollBatchId(prev => prev + 1);

        if (player) {
          emitDiceRoll({
            playerName: player.name,
            totalValue: totalValue,
            dice: finishedDice,
            avatar: player.avatar,
            group: player.group || 'Grupo Principal'
          });
        }
      }, 1200);
      rollTimersRef.current.push(t2);
    }, 1000);
    rollTimersRef.current = [t1];
  };

  return (
    <div className="dice-tab-container relative">
      {/* Overlay de Crítico D20 */}
      {showCritOverlay && (
        <div className="pop-in absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/75 rounded-2xl overflow-hidden backdrop-blur-sm">
          <div className="relative flex flex-col items-center">
            <img src="/Dados/D20.png?v=3" alt="¡Crítico Natural!" className="w-80 h-80 object-contain drop-shadow-[0_0_35px_rgba(245,158,11,0.8)]" />
            <span className="text-3xl font-black text-amber-300 tracking-widest uppercase drop-shadow-lg -mt-6">
              ¡Crítico Natural 20!
            </span>
          </div>
        </div>
      )}

      {/* Overlay de Pifia D1 */}
      {showFailOverlay && (
        <div className="pop-in absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/75 rounded-2xl overflow-hidden backdrop-blur-sm">
          <div className="relative flex flex-col items-center">
            <img src="/Dados/D1.png?v=3" alt="¡Pifia 1!" className="w-80 h-80 object-contain drop-shadow-[0_0_35px_rgba(225,29,72,0.8)]" />
            <span className="text-3xl font-black text-rose-500 tracking-widest uppercase drop-shadow-lg -mt-6">
              ¡Pifia 1!
            </span>
          </div>
        </div>
      )}

      <div className="game-container flex flex-col gap-4 sm:gap-6 w-full max-w-5xl mx-auto">
        {/* Selector de Modo: Mesa de Dados vs Ruleta de Casino */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setDiceMode('table')}
            className={`pixel-btn px-4 py-2.5 text-xs sm:text-sm transition-all ${
              diceMode === 'table'
                ? 'dice-mode-btn-active'
                : 'dice-mode-btn-inactive'
            }`}
          >
            🎲 Mesa de Dados
          </button>
          <button
            type="button"
            onClick={() => setDiceMode('roulette')}
            className={`pixel-btn px-4 py-2.5 text-xs sm:text-sm transition-all ${
              diceMode === 'roulette'
                ? 'dice-mode-btn-active'
                : 'dice-mode-btn-inactive'
            }`}
          >
            🎡 Ruleta de Casino
          </button>
          {!isReadOnly && onToggleDmRollsPublic && (
            <button
              type="button"
              onClick={onToggleDmRollsPublic}
              className={`pixel-btn px-3 py-2.5 text-xs sm:text-sm transition-all ${
                dmRollsPublic
                  ? 'dice-mode-btn-active'
                  : 'dice-mode-btn-inactive'
              }`}
              title={dmRollsPublic ? 'Tus tiradas como DM son visibles para los jugadores' : 'Tus tiradas como DM están ocultas para los jugadores'}
            >
              {dmRollsPublic ? '👁️ Tiradas DM: Públicas' : '🙈 Tiradas DM: Ocultas'}
            </button>
          )}
        </div>

        {diceMode === 'table' ? (
          <>
            {/* Mesa Principal */}
            <PlayArea
              playArea={playArea}
              onRoll={handleRoll}
              onClear={handleClear}
              rollState={rollState}
              handColor={handColor}
              onHandColorChange={setHandColor}
              selectedSkin={selectedSkin}
            />

            {/* Selector de Dados (D4, D6, D8, D10, D12, D20, D100) */}
            <DiceSelector
              onAddDie={handleAddDie}
              playArea={playArea}
            />

            {/* Selector de Estilos / Skins */}
            <SkinSelector
              selectedSkin={selectedSkin}
              onSkinChange={setSelectedSkin}
            />
          </>
        ) : (
          <CasinoRoulette
            player={player}
            onCrit={triggerCritOverlay}
            onFail={triggerFailOverlay}
          />
        )}
      </div>
    </div>
  );
}
