import React, { useEffect, useRef, useState } from 'react';
import Dice from './Dice';
import { emitDiceRoll } from '../../socketClient';
import '../DiceTab.css';
import './PlayArea.css';

export default function QuickDiceRollOverlay({ activeRoll, onClose }) {
  const [rollPhase, setRollPhase] = useState('shaking'); // 'shaking' | 'throwing' | 'result'
  const emittedRollIdRef = useRef(null);
  const timersRef = useRef([]);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const handColor = typeof window !== 'undefined'
    ? (localStorage.getItem('diceHandColor') || 'roja')
    : 'roja';
  const selectedSkin = typeof window !== 'undefined'
    ? (localStorage.getItem('diceSelectedSkin') || 'Clásicos')
    : 'Clásicos';

  const emitOnce = (rollObj) => {
    if (!rollObj || emittedRollIdRef.current === rollObj.id) return;
    emittedRollIdRef.current = rollObj.id;
    emitDiceRoll(rollObj.payload);
  };

  useEffect(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];

    if (!activeRoll) return undefined;

    setRollPhase('shaking');

    const t1 = setTimeout(() => {
      setRollPhase('throwing');
    }, 550);

    const t2 = setTimeout(() => {
      setRollPhase('result');
      emitOnce(activeRoll);
    }, 1350);

    const t3 = setTimeout(() => {
      onCloseRef.current?.();
    }, 3600);

    timersRef.current = [t1, t2, t3];

    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
      // Garantizar emisión aunque el overlay se cierre o se reemplace antes de aterrizar
      emitOnce(activeRoll);
    };
  }, [activeRoll]);

  if (!activeRoll?.payload) return null;

  const { payload } = activeRoll;
  const diceList = Array.isArray(payload.dice) && payload.dice.length > 0
    ? payload.dice
    : [{ sides: 20, value: payload.totalValue ?? 0 }];
  const modVal = Number.isFinite(Number(payload.mod)) ? Number(payload.mod) : 0;
  const totalVal = payload.totalValue ?? 0;

  const hasD20Crit = rollPhase === 'result' && diceList.some((d) => d.sides === 20 && d.value === 20);
  const hasD20Fail = rollPhase === 'result' && diceList.some((d) => d.sides === 20 && d.value === 1);

  const handleDismiss = () => {
    emitOnce(activeRoll);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      onClick={handleDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Tirada rápida de dados"
    >
      <div
        className="w-full max-w-lg rounded-2xl p-4 sm:p-5 flex flex-col gap-3 relative overflow-hidden bg-[#1a1a2e]/95 border-2 border-[#00ffcc]/60 shadow-[0_0_40px_rgba(0,255,204,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#00ffcc]/30 pb-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-[#00ffcc]/80 font-bold truncate">
              {payload.playerName || 'Aventurero'}
            </p>
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              {payload.label || 'Tirada rápida'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="pixel-btn bg-[#ff0055] text-white text-[10px] px-2.5 py-1 border border-white shrink-0"
            title="Saltar animación / Cerrar"
          >
            ✕
          </button>
        </div>

        <div className="dice-tray-surface relative min-h-[220px] sm:min-h-[250px] rounded-xl flex flex-col items-center justify-center p-4 overflow-hidden">
          {/* Mano agitando */}
          {rollPhase === 'shaking' && (
            <div className="shaking-fist w-40 h-40 sm:w-48 sm:h-48 z-30">
              <img
                src={`/Manos/Mano ${handColor} cerrada.png`}
                alt="Mano agitando"
                style={{ width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: 'screen' }}
              />
            </div>
          )}

          {/* Mano lanzando */}
          {rollPhase === 'throwing' && (
            <div className="throwing-hand w-40 h-40 sm:w-48 sm:h-48 z-30">
              <img
                src={`/Manos/Mano ${handColor} abierta.png`}
                alt="Mano lanzando"
                style={{ width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: 'screen' }}
              />
            </div>
          )}

          {/* Dados girando o resultado aterrizado */}
          {rollPhase !== 'shaking' && (
            <div className="flex flex-wrap items-center justify-center gap-4 z-10">
              {diceList.map((d, idx) => (
                <Dice
                  key={`${activeRoll.id}-${idx}`}
                  sides={d.sides || 20}
                  value={d.value}
                  isThrowing={rollPhase === 'throwing'}
                  skin={selectedSkin}
                />
              ))}
            </div>
          )}

          {/* Crítico / Pifia natural */}
          {hasD20Crit && (
            <div className="mt-3 px-4 py-1.5 rounded-full bg-amber-500/20 border-2 border-amber-400 text-amber-300 font-black tracking-widest text-sm sm:text-base animate-bounce shadow-[0_0_25px_rgba(251,191,36,0.45)] z-20">
              ✨ ¡CRÍTICO NATURAL (20)! ✨
            </div>
          )}
          {hasD20Fail && (
            <div className="mt-3 px-4 py-1.5 rounded-full bg-red-600/25 border-2 border-red-400 text-red-300 font-black tracking-widest text-sm sm:text-base animate-pulse shadow-[0_0_25px_rgba(248,113,113,0.45)] z-20">
              💀 ¡PIFIA NATURAL (1)! 💀
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="text-xs text-neutral-300">
            {rollPhase === 'result' ? (
              <span>
                Dados: <strong>{diceList.map((d) => `${d.value} (d${d.sides})`).join(' + ')}</strong>
                {modVal !== 0 && <span> {modVal >= 0 ? `+ ${modVal}` : `- ${Math.abs(modVal)}`}</span>}
              </span>
            ) : (
              <span className="text-[#00ffcc] font-semibold animate-pulse">Lanzando dados...</span>
            )}
          </div>

          {rollPhase === 'result' && (
            <div className="pop-in flex items-center gap-2 bg-[#00ff55]/15 border border-[#00ff55]/50 px-3 py-1 rounded-lg">
              <span className="text-[10px] uppercase tracking-wider text-[#00ff55] font-bold">TOTAL</span>
              <span className="text-xl sm:text-2xl font-black text-[#00ff55]">{totalVal}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
