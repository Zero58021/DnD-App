import React, { useState, useRef, useEffect } from 'react';
import { emitDiceRoll } from '../../socketClient';
import './CasinoRoulette.css';

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100];

const polarToCartesian = (cx, cy, r, angleDeg) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
};

const describeWedge = (cx, cy, rOuter, rInner, startAngle, endAngle) => {
  const outerStart = polarToCartesian(cx, cy, rOuter, startAngle);
  const outerEnd = polarToCartesian(cx, cy, rOuter, endAngle);
  const innerEnd = polarToCartesian(cx, cy, rInner, endAngle);
  const innerStart = polarToCartesian(cx, cy, rInner, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    'M', outerStart.x.toFixed(2), outerStart.y.toFixed(2),
    'A', rOuter, rOuter, 0, largeArc, 1, outerEnd.x.toFixed(2), outerEnd.y.toFixed(2),
    'L', innerEnd.x.toFixed(2), innerEnd.y.toFixed(2),
    'A', rInner, rInner, 0, largeArc, 0, innerStart.x.toFixed(2), innerStart.y.toFixed(2),
    'Z',
  ].join(' ');
};

const getSectorStyle = (num, totalSides) => {
  if (num === totalSides) {
    return { fill: '#ffbe0b', textFill: '#090414', hasStroke: false }; // Oro Arcade (Máximo / Crítico)
  }
  if (num === 1) {
    return { fill: '#00cc66', textFill: '#090414', hasStroke: false }; // Verde Arcade (Cero / 1)
  }
  if (num % 2 === 0) {
    return { fill: '#d90452', textFill: '#ffffff', hasStroke: true }; // Rojo Neón Arcade
  }
  return { fill: '#180c30', textFill: '#ffffff', hasStroke: true }; // Negro-Violeta Arcade
};

const getSliceFontSize = (sides) => {
  if (sides <= 8) return 12;
  if (sides <= 12) return 10.5;
  if (sides <= 20) return 8.5;
  if (sides <= 28) return 7.5;
  if (sides <= 36) return 6.5;
  return 5.5;
};

const getCenterFontSize = (text) => {
  const len = String(text).length;
  if (len <= 1) return 20;
  if (len === 2) return 17;
  if (len === 3) return 13;
  return 10.5;
};

export default function CasinoRoulette({ player, onCrit, onFail, compact = false }) {
  const [sides, setSides] = useState(20);
  const [customInput, setCustomInput] = useState('20');
  const [modifier, setModifier] = useState(0);
  const [modifierInput, setModifierInput] = useState('0');
  const [rollLabel, setRollLabel] = useState('');

  const [isSpinning, setIsSpinning] = useState(false);
  const [spinTransition, setSpinTransition] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [ballRotation, setBallRotation] = useState(0);
  const [ballInPocket, setBallInPocket] = useState(true);
  const [previewNumber, setPreviewNumber] = useState(null);

  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);

  const spinTimerRef = useRef(null);
  const pocketTimerRef = useRef(null);
  const previewIntervalRef = useRef(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      if (pocketTimerRef.current) clearTimeout(pocketTimerRef.current);
      if (previewIntervalRef.current) clearInterval(previewIntervalRef.current);
    };
  }, []);

  const handleSelectSides = (newSides) => {
    if (isSpinning) return;
    const clamped = Math.max(2, Math.min(100, parseInt(newSides, 10) || 20));
    setSides(clamped);
    setCustomInput(String(clamped));
    setSpinTransition(false);
    setWheelRotation(0);
    setBallRotation(0);
    setBallInPocket(true);
    setPreviewNumber(null);
    setLastResult(null);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    handleSelectSides(customInput);
  };

  const handleSpin = () => {
    if (isSpinning) return;

    const activeSides = Math.max(2, Math.min(100, parseInt(customInput, 10) || sides));
    if (activeSides !== sides) {
      setSides(activeSides);
    }

    const winningNumber = Math.floor(Math.random() * activeSides) + 1;
    const winIdx = winningNumber - 1;
    const sliceDeg = 360 / activeSides;
    const jitter = (Math.random() - 0.5) * sliceDeg * 0.36;

    const desiredMod = (((-winIdx * sliceDeg) % 360) + 360) % 360;
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    let delta = desiredMod - currentMod;
    if (delta <= 0) delta += 360;
    const extraSpins = (5 + Math.floor(Math.random() * 2)) * 360;
    const nextWheelRotation = wheelRotation + extraSpins + delta + jitter;

    const ballCurrentMod = ((ballRotation % 360) + 360) % 360;
    const targetBallMod = ((jitter % 360) + 360) % 360;
    let ballDelta = targetBallMod - ballCurrentMod;
    if (ballDelta >= 0) ballDelta -= 360;
    const nextBallRotation = ballRotation - 6 * 360 + ballDelta;

    setIsSpinning(true);
    setSpinTransition(true);
    setBallInPocket(false);
    setLastResult(null);

    if (previewIntervalRef.current) clearInterval(previewIntervalRef.current);
    previewIntervalRef.current = setInterval(() => {
      setPreviewNumber(Math.floor(Math.random() * activeSides) + 1);
    }, 75);

    requestAnimationFrame(() => {
      setWheelRotation(nextWheelRotation);
      setBallRotation(nextBallRotation);
    });

    if (pocketTimerRef.current) clearTimeout(pocketTimerRef.current);
    pocketTimerRef.current = setTimeout(() => {
      setBallInPocket(true);
    }, 2200);

    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    spinTimerRef.current = setTimeout(() => {
      if (previewIntervalRef.current) clearInterval(previewIntervalRef.current);
      setPreviewNumber(winningNumber);
      setIsSpinning(false);

      const modVal = parseInt(modifier, 10) || 0;
      const totalValue = winningNumber + modVal;
      const cleanLabel = rollLabel.trim();

      const entry = {
        id: `spin_${Date.now()}`,
        raw: winningNumber,
        modifier: modVal,
        total: totalValue,
        sides: activeSides,
        label: cleanLabel,
        timestamp: Date.now(),
      };
      setLastResult(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 10));

      if (activeSides === 20 && winningNumber === 20 && typeof onCrit === 'function') {
        onCrit();
      } else if (activeSides === 20 && winningNumber === 1 && typeof onFail === 'function') {
        onFail();
      }

      const modStr = modVal !== 0 ? (modVal > 0 ? `+${modVal}` : `${modVal}`) : '';
      const baseTitle = cleanLabel
        ? `🎡 Ruleta ${cleanLabel} (d${activeSides}${modStr})`
        : `🎡 Ruleta de Casino (d${activeSides}${modStr})`;

      emitDiceRoll({
        playerName: player?.name || 'Dungeon Master',
        totalValue,
        dice: [{ sides: activeSides, value: winningNumber }],
        mod: modVal,
        label: baseTitle,
        avatar: player?.avatar || null,
        group: player?.group || undefined
      });
    }, 3250);
  };

  const cx = 200;
  const cy = 200;
  const outerRimR = 192;
  const ballTrackR = 176;
  const sectorOuterR = 160;
  const sectorInnerR = 72;
  const sliceDeg = 360 / sides;
  const labelStep = sides <= 36 ? 1 : sides <= 60 ? 2 : 5;
  const ballBaseY = cy - (ballTrackR - 2);
  const ballPocketOffset = (ballTrackR - 2) - (sectorOuterR - 14);
  const ballRadius = sides > 50 ? 5.5 : 7;

  const displayedCenterNum = isSpinning
    ? previewNumber ?? '?'
    : lastResult
      ? lastResult.raw
      : `d${sides}`;

  const rimBulbAngles = Array.from({ length: 16 }, (_, i) => i * 22.5);

  return (
    <div className="roulette-retro-root w-full flex flex-col gap-4">
      {/* Cabecera de Controles de Dado (Estilo Retro Pixel) */}
      <div className="roulette-pixel-panel flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#00ffcc]/30 pb-2.5">
          <div>
            <h3 className="text-[11px] sm:text-sm font-bold text-[#00ffcc] tracking-wider uppercase flex items-center gap-2 drop-shadow-[2px_2px_0px_#000] leading-snug">
              <span>🎡</span>
              <span>Ruleta de Casino (Cualquier Dado)</span>
            </h3>
            <p className="text-[8px] sm:text-[9px] text-[#aaa] mt-1.5 leading-relaxed">
              Elige un dado estándar o escribe cualquier número de caras (2 a 100) y gira la ruleta.
            </p>
          </div>
          {lastResult && (
            <div className="roulette-pop-in px-3 py-2 bg-[#080412] border-2 border-[#00ff55] rounded shadow-[3px_3px_0px_#000] flex flex-wrap items-center gap-2">
              <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-[#00ffcc] font-bold">
                D{lastResult.sides}:
              </span>
              <span
                className="text-base sm:text-lg font-bold drop-shadow-[2px_2px_0px_#000]"
                style={{
                  color:
                    lastResult.raw === lastResult.sides
                      ? '#ffbe0b'
                      : '#00ff55',
                }}
              >
                {lastResult.total}
              </span>
              {lastResult.modifier !== 0 && (
                <span className="text-[8px] sm:text-[9px] text-[#aaa]">
                  ({lastResult.raw}
                  {lastResult.modifier > 0
                    ? `+${lastResult.modifier}`
                    : `${lastResult.modifier}`}
                  )
                </span>
              )}
            </div>
          )}
        </div>

        {/* Selector Rápido de Dados + Personalizado */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {QUICK_DICE.map((d) => {
            const active = sides === d;
            return (
              <button
                key={d}
                type="button"
                disabled={isSpinning}
                onClick={() => handleSelectSides(d)}
                className={`roulette-pixel-btn px-2.5 py-2 sm:px-3.5 sm:py-2 text-[9px] sm:text-[11px] font-bold tracking-wider ${active
                  ? 'roulette-pixel-btn--cyan-active'
                  : 'roulette-pixel-btn--dark'
                  }`}
              >
                D{d}
              </button>
            );
          })}

          <form
            onSubmit={handleCustomSubmit}
            className="flex flex-wrap items-center gap-2 sm:ml-auto"
          >
            <label className="text-[8px] sm:text-[9px] text-[#00ffcc] uppercase tracking-wider drop-shadow-[1px_1px_0px_#000]">
              Custom d:
            </label>
            <input
              type="number"
              min="2"
              max="100"
              disabled={isSpinning}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="roulette-retro-input roulette-retro-input-box w-16 px-2 py-1.5 text-[#00ff55] text-[10px] sm:text-xs font-bold text-center focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSpinning}
              className="roulette-pixel-btn roulette-pixel-btn--green px-3 py-2 text-[9px] sm:text-[10px] font-bold"
            >
              Aplicar
            </button>
          </form>
        </div>

        {/* Modificador y Etiqueta */}
        <div className="flex flex-wrap items-stretch gap-2.5">
          <div className="roulette-retro-input-box flex items-center gap-2 px-3 py-2 shrink-0">
            <span className="text-[8px] sm:text-[9px] text-[#00ffcc] uppercase whitespace-nowrap">
              Mod:
            </span>
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setModifier((m) => { const next = m - 1; setModifierInput(String(next)); return next; })}
              className="roulette-pixel-btn roulette-pixel-btn--step w-7 h-7 flex items-center justify-center text-xs font-bold"
              title="Restar 1 al modificador"
            >
              -
            </button>
            <input
              type="text"
              inputMode="numeric"
              disabled={isSpinning}
              value={modifierInput}
              onChange={(e) => {
                const raw = e.target.value;
                if (/^-?\d*$/.test(raw)) {
                  setModifierInput(raw);
                  const parsed = parseInt(raw, 10);
                  setModifier(Number.isFinite(parsed) ? parsed : 0);
                }
              }}
              onBlur={() => {
                const parsed = parseInt(modifierInput, 10);
                const safe = Number.isFinite(parsed) ? parsed : 0;
                setModifier(safe);
                setModifierInput(String(safe));
              }}
              className="roulette-retro-input w-12 bg-transparent text-center font-bold text-[11px] sm:text-xs text-[#ffbe0b] focus:outline-none"
            />
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setModifier((m) => { const next = m + 1; setModifierInput(String(next)); return next; })}
              className="roulette-pixel-btn roulette-pixel-btn--step w-7 h-7 flex items-center justify-center text-xs font-bold"
              title="Sumar 1 al modificador"
            >
              +
            </button>
          </div>

          <div className="roulette-retro-input-box flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2">
            <span className="text-[8px] sm:text-[9px] text-[#00ffcc] uppercase whitespace-nowrap">
              Motivo:
            </span>
            <input
              type="text"
              disabled={isSpinning}
              value={rollLabel}
              onChange={(e) => setRollLabel(e.target.value)}
              placeholder="Apuesta, Persuasión, Daño..."
              className="roulette-retro-input flex-1 min-w-0 bg-transparent text-[9px] sm:text-[10px] text-white placeholder-[#776699] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Área Principal de la Ruleta + Historial */}
      <div
        className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-12' : 'md:grid-cols-12'
          } gap-4 items-stretch`}
      >
        {/* Panel del Plato de Ruleta */}
        <div
          className={`${compact ? 'lg:col-span-8' : 'md:col-span-8'
            } roulette-pixel-panel flex flex-col gap-3`}
        >
          {/* Cabecera del panel de ruleta */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#00ffcc]/30 pb-2.5">
            <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#00ffcc] drop-shadow-[2px_2px_0px_#000]">
              Mesa de Ruleta
            </h4>
            <div className="roulette-led-visor flex items-center gap-2.5 px-3 py-1">
              <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-[#00ffcc]">
                {isSpinning
                  ? 'Girando...'
                  : lastResult
                    ? 'Tronera'
                    : `Ruleta D${sides}`}
              </span>
              <span
                className="text-xs sm:text-sm font-bold drop-shadow-[2px_2px_0px_#000]"
                style={{
                  color:
                    lastResult?.raw === sides
                      ? '#ffbe0b'
                      : lastResult?.raw === 1
                        ? '#00ff55'
                        : '#ffffff',
                }}
              >
                {displayedCenterNum}
              </span>
            </div>
          </div>

          {/* Tapete CRT Retro donde gira la ruleta */}
          <div className="roulette-tray-surface relative flex-1 flex flex-col items-center justify-center p-4 sm:p-5 overflow-hidden">
            {/* Contenedor SVG de la Ruleta Retro */}
            <div className="relative w-full max-w-[350px] aspect-square flex items-center justify-center">
              {/* Puntero Pixel Art 8-bit Fijo en las 12 en punto */}
              <div
                className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none drop-shadow-[0_3px_0_rgba(0,0,0,0.95)]"
                aria-hidden="true"
              >
                <svg
                  width="34"
                  height="30"
                  viewBox="0 0 17 15"
                  shapeRendering="crispEdges"
                >
                  {/* Contorno negro pixelado */}
                  <rect x="1" y="0" width="15" height="2" fill="#000000" />
                  <rect x="0" y="1" width="17" height="3" fill="#000000" />
                  <rect x="2" y="4" width="13" height="3" fill="#000000" />
                  <rect x="4" y="7" width="9" height="3" fill="#000000" />
                  <rect x="6" y="10" width="5" height="3" fill="#000000" />
                  <rect x="7" y="13" width="3" height="2" fill="#000000" />
                  {/* Relleno dorado arcade */}
                  <rect x="2" y="2" width="13" height="2" fill="#ffbe0b" />
                  <rect x="4" y="4" width="9" height="3" fill="#ffbe0b" />
                  <rect x="6" y="7" width="5" height="3" fill="#ffbe0b" />
                  <rect x="7" y="10" width="3" height="3" fill="#ffbe0b" />
                  {/* Brillo pixel superior */}
                  <rect x="3" y="2" width="11" height="1" fill="#fff8cc" />
                  <rect x="7" y="4" width="3" height="2" fill="#ffffff" />
                </svg>
              </div>

              <svg
                viewBox="0 0 400 400"
                className="w-full h-full drop-shadow-[0_8px_0_rgba(0,0,0,0.75)]"
              >
                <defs>
                  <radialGradient id="retroRimGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="72%" stopColor="#120724" />
                    <stop offset="88%" stopColor="#2c1352" />
                    <stop offset="96%" stopColor="#16082c" />
                    <stop offset="100%" stopColor="#00ffcc" />
                  </radialGradient>
                </defs>

                {/* Aro Exterior Arcade Neón */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={outerRimR}
                  fill="url(#retroRimGrad)"
                  stroke="#00ffcc"
                  strokeWidth="4"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={outerRimR - 8}
                  fill="none"
                  stroke="#ff007f"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  opacity="0.7"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={ballTrackR + 5}
                  fill="#080412"
                  stroke="#00ffcc"
                  strokeWidth="2"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={sectorOuterR + 4}
                  fill="none"
                  stroke="#00ffcc"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                  opacity="0.55"
                />

                {/* 16 Luces Pixel Arcade alrededor del aro */}
                {rimBulbAngles.map((deg, i) => {
                  const pos = polarToCartesian(cx, cy, outerRimR - 8, deg);
                  const isEven = i % 2 === 0;
                  return (
                    <rect
                      key={deg}
                      x={pos.x - 3}
                      y={pos.y - 3}
                      width="6"
                      height="6"
                      fill={isEven ? '#00ffcc' : '#ffbe0b'}
                      stroke="#000000"
                      strokeWidth="1.2"
                      className={
                        isSpinning
                          ? isEven
                            ? 'roulette-bulb-spinning-a'
                            : 'roulette-bulb-spinning-b'
                          : undefined
                      }
                    />
                  );
                })}

                {/* Plato Giratorio con Sectores Retro */}
                <g
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transformOrigin: `${cx}px ${cy}px`,
                    transition: spinTransition
                      ? 'transform 3.2s cubic-bezier(0.12, 0.85, 0.18, 1)'
                      : 'none',
                  }}
                >
                  {Array.from({ length: sides }, (_, idx) => {
                    const num = idx + 1;
                    const startAngle = idx * sliceDeg - sliceDeg / 2;
                    const endAngle = idx * sliceDeg + sliceDeg / 2;
                    const centerAngle = idx * sliceDeg;
                    const sector = getSectorStyle(num, sides);
                    const pathD = describeWedge(
                      cx,
                      cy,
                      sectorOuterR,
                      sectorInnerR,
                      startAngle,
                      endAngle
                    );

                    const showLabel =
                      sides <= 36 ||
                      num === 1 ||
                      num === sides ||
                      num % labelStep === 0;
                    const textR = sides > 36 ? sectorOuterR - 19 : sectorOuterR - 23;
                    const textPos = polarToCartesian(cx, cy, textR, centerAngle);
                    const fontSize = getSliceFontSize(sides);

                    return (
                      <g key={num}>
                        <path
                          d={pathD}
                          fill={sector.fill}
                          stroke="#00ffcc"
                          strokeOpacity={sides > 40 ? '0.6' : '0.85'}
                          strokeWidth={sides > 40 ? '0.6' : '1.25'}
                        />
                        {showLabel && (
                          <text
                            x={textPos.x}
                            y={textPos.y}
                            fill={sector.textFill}
                            stroke={sector.hasStroke ? '#000000' : 'none'}
                            strokeWidth={
                              sector.hasStroke ? (sides > 24 ? '1.4' : '2.2') : '0'
                            }
                            paintOrder="stroke"
                            fontFamily="'Press Start 2P', monospace"
                            fontSize={fontSize}
                            textAnchor="middle"
                            dominantBaseline="central"
                            transform={`rotate(${centerAngle}, ${textPos.x}, ${textPos.y})`}
                          >
                            {num}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Anillo Interior Neón */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={sectorInnerR}
                    fill="#120726"
                    stroke="#00ffcc"
                    strokeWidth="3"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={sectorInnerR - 10}
                    fill="none"
                    stroke="#ff007f"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    opacity="0.7"
                  />

                  {/* Radios Retro Cuadrados de la Torreta */}
                  {[0, 90, 180, 270].map((deg) => {
                    const p1 = polarToCartesian(cx, cy, 43, deg);
                    const p2 = polarToCartesian(cx, cy, sectorInnerR - 4, deg);
                    return (
                      <g key={deg}>
                        <line
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#00ffcc"
                          strokeWidth="6"
                          strokeLinecap="square"
                        />
                        <line
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#ff007f"
                          strokeWidth="2"
                          strokeLinecap="square"
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Bola Retro Neón Giratoria */}
                <g
                  style={{
                    transform: `rotate(${ballRotation}deg)`,
                    transformOrigin: `${cx}px ${cy}px`,
                    transition: spinTransition
                      ? 'transform 3.2s cubic-bezier(0.14, 0.86, 0.2, 1)'
                      : 'none',
                  }}
                >
                  <g
                    style={{
                      transform: `translateY(${ballInPocket ? ballPocketOffset : 0}px)`,
                      transition: 'transform 0.9s ease-in',
                    }}
                  >
                    <circle
                      cx={cx}
                      cy={ballBaseY}
                      r={ballRadius + 2.5}
                      fill="#00ffcc"
                      opacity="0.35"
                    />
                    <circle
                      cx={cx}
                      cy={ballBaseY}
                      r={ballRadius}
                      fill="#ffffff"
                      stroke="#000000"
                      strokeWidth="2"
                    />
                    <rect
                      x={cx - 2.5}
                      y={ballBaseY - 2.5}
                      width="3"
                      height="3"
                      fill="#00ffcc"
                    />
                  </g>
                </g>

                {/* Torreta Central Fija con Pantalla Arcade */}
                <circle
                  cx={cx}
                  cy={cy}
                  r="43"
                  fill="#080412"
                  stroke="#00ffcc"
                  strokeWidth="4"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="36"
                  fill="none"
                  stroke="#ff007f"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.75"
                />
                <text
                  x={cx}
                  y={cy - 12}
                  fill="#00ffcc"
                  fontFamily="'Press Start 2P', monospace"
                  fontSize="6.5"
                  textAnchor="middle"
                >
                  {lastResult ? `D${sides}` : 'ARCADE'}
                </text>
                <text
                  x={cx}
                  y={cy + 9}
                  fill={
                    lastResult?.raw === sides
                      ? '#ffbe0b'
                      : lastResult?.raw === 1
                        ? '#00ff55'
                        : '#ffffff'
                  }
                  fontFamily="'Press Start 2P', monospace"
                  fontSize={getCenterFontSize(displayedCenterNum)}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {displayedCenterNum}
                </text>
              </svg>
            </div>
          </div>

          {/* Botón Arcade de Girar (idéntico al botón ¡LANZAR DADOS!) */}
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning}
              className="roulette-pixel-btn roulette-pixel-btn--cyan text-[10px] sm:text-xs px-6 sm:px-10 py-3 font-bold tracking-wider"
            >
              {isSpinning ? 'GIRANDO RULETA...' : `¡GIRAR RULETA D${sides}!`}
            </button>
          </div>
        </div>

        {/* Panel Lateral: Resumen & Últimos Giros (Estilo Retro Pixel) */}
        <div
          className={`${compact ? 'lg:col-span-4' : 'md:col-span-4'
            } flex flex-col`}
        >
          <div className="roulette-pixel-panel flex-1 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#00ffcc]/30 pb-2.5">
              <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#00ffcc] drop-shadow-[2px_2px_0px_#000] flex items-center gap-1.5">
                <span>🏆</span>
                <span>Últimos Giros</span>
              </h4>
              <span className="text-[9px] font-bold text-[#00ff55] bg-black/60 border border-[#00ff55]/50 px-2 py-0.5 rounded">
                D{sides}
              </span>
            </div>

            {lastResult && (
              <div
                className="roulette-pop-in p-3 rounded bg-[#080412] border-2 text-center shadow-[3px_3px_0px_#000]"
                style={{
                  borderColor:
                    lastResult.raw === lastResult.sides
                      ? '#ffbe0b'
                      : lastResult.raw === 1
                        ? '#00ff55'
                        : '#00ffcc',
                }}
              >
                <div
                  className="text-[8px] sm:text-[9px] uppercase tracking-wider leading-relaxed"
                  style={{
                    color:
                      lastResult.raw === lastResult.sides
                        ? '#ffbe0b'
                        : lastResult.raw === 1
                          ? '#00ff55'
                          : '#00ffcc',
                  }}
                >
                  {lastResult.raw === lastResult.sides
                    ? '✨ ¡Tirada Máxima!'
                    : lastResult.raw === 1
                      ? '🍀 ¡Cayó en el 1!'
                      : 'Resultado Final'}
                </div>
                <div
                  className="text-2xl sm:text-3xl font-bold my-2 drop-shadow-[3px_3px_0px_#000]"
                  style={{
                    color:
                      lastResult.raw === lastResult.sides
                        ? '#ffbe0b'
                        : lastResult.raw === 1
                          ? '#00ff55'
                          : '#ffffff',
                  }}
                >
                  {lastResult.total}
                </div>
                <div className="text-[8px] sm:text-[9px] text-[#aaa] leading-relaxed">
                  d{lastResult.sides}: {lastResult.raw}
                  {lastResult.modifier !== 0 &&
                    ` (${lastResult.modifier > 0 ? '+' : ''}${lastResult.modifier})`}
                </div>
                {lastResult.label && (
                  <div className="text-[8px] sm:text-[9px] text-[#ff007f] mt-1.5 truncate">
                    {lastResult.label}
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto max-h-72 custom-scrollbar pr-0.5">
              {history.length === 0 ? (
                <div className="roulette-tray-surface h-full min-h-[160px] flex flex-col items-center justify-center text-center p-4 text-[#8888aa]">
                  <span className="text-2xl opacity-45 mb-2">🎡</span>
                  <p className="text-[8px] sm:text-[9px] leading-relaxed">
                    Gira la ruleta para registrar tus tiradas aquí y notificar al DM.
                  </p>
                </div>
              ) : (
                history.map((item) => {
                  const isMax = item.raw === item.sides;
                  const isOne = item.raw === 1;
                  return (
                    <div
                      key={item.id}
                      className="roulette-history-item flex items-center justify-between gap-2 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[9px] font-bold text-white truncate">
                          d{item.sides}
                          {item.label ? ` • ${item.label}` : ''}
                        </div>
                        <div className="text-[8px] text-[#8888aa] mt-1">
                          Bola: {item.raw}
                          {item.modifier !== 0
                            ? ` (${item.modifier > 0 ? '+' : ''}${item.modifier})`
                            : ''}
                        </div>
                      </div>
                      <span
                        className="px-2 py-1 rounded border-2 font-bold text-[10px] sm:text-xs shadow-[2px_2px_0px_#000] shrink-0"
                        style={
                          isMax
                            ? {
                              backgroundColor: '#ffbe0b',
                              color: '#000000',
                              borderColor: '#ffffff',
                            }
                            : isOne
                              ? {
                                backgroundColor: '#00ff55',
                                color: '#000000',
                                borderColor: '#ffffff',
                              }
                              : {
                                backgroundColor: '#1f0e3d',
                                color: '#00ffcc',
                                borderColor: 'rgba(0, 255, 204, 0.7)',
                              }
                        }
                      >
                        {item.total}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
