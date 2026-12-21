import React from 'react';
import './Dice.css';
import { D4, D6, D8, D10, D12, D20 } from './DiceSvg';
import diceManifest from './diceManifest.json';

const Dice = ({ sides, value, isThrowing, skin }) => {
  const displayValue = isThrowing ? '?' : (value !== null ? value : `d${sides}`);

  const getColor = () => {
    switch(sides) {
      case 4: return { bg: '#ff5555', stroke: '#fff' };
      case 6: return { bg: '#55ff55', stroke: '#fff' };
      case 8: return { bg: '#5555ff', stroke: '#fff' };
      case 10: return { bg: '#ffff55', stroke: '#000' };
      case 12: return { bg: '#ff55ff', stroke: '#fff' };
      case 20: return { bg: '#55ffff', stroke: '#000' };
      case 100: return { bg: '#aa55ff', stroke: '#fff' };
      default: return { bg: '#ffffff', stroke: '#000' };
    }
  };

  const colors = getColor();

  const renderSvg = () => {
    switch(sides) {
      case 4: return <D4 color={colors.bg} stroke={colors.stroke} />;
      case 6: return <D6 color={colors.bg} stroke={colors.stroke} />;
      case 8: return <D8 color={colors.bg} stroke={colors.stroke} />;
      case 10: return <D10 color={colors.bg} stroke={colors.stroke} />;
      case 100: return <D10 color={colors.bg} stroke={colors.stroke} />; // Same shape as D10
      case 12: return <D12 color={colors.bg} stroke={colors.stroke} />;
      case 20: return <D20 color={colors.bg} stroke={colors.stroke} />;
      default: return <D6 color={colors.bg} stroke={colors.stroke} />;
    }
  };

  const hasImageToDisplay = !isThrowing && value !== null && skin && skin !== 'Clásicos' && diceManifest[skin];
  const diceTypeStr = `d${sides}`;
  // Custom d100 assets map: "1" -> 10, "2" -> 20, ..., "9" -> 90, "10" -> 00
  const imageKey = sides === 100
    ? (() => {
        const tens = Math.floor((Number(value) % 100) / 10);
        return tens === 0 ? '10' : String(tens);
      })()
    : String(value);

  const imageSrc = hasImageToDisplay && diceManifest[skin]?.faces?.[diceTypeStr]
    ? diceManifest[skin].faces[diceTypeStr][imageKey]
    : null;

  if (imageSrc) {
    return (
      <div className={`dice-wrapper dice-image-wrapper ${isThrowing ? 'explode-out' : 'pop-in'}`}>
        <div className="dice-realistic relative">
          <img
            src={imageSrc}
            alt={`${skin} ${diceTypeStr} - ${value}`}
            style={{ width: '100%', height: '100%', objectFit: 'contain', zIndex: 1 }}
            className="drop-shadow-[0_12px_24px_rgba(0,0,0,0.7)]"
          />
          {sides === 100 && (
            <span
              className="absolute -bottom-1 right-0 z-10 px-1.5 py-0.5 rounded-md bg-black/85 border border-[#00ffcc]/70 text-[#00ffcc] font-black text-xs leading-none shadow-lg"
              title={`Resultado exacto d100: ${value}`}
            >
              {value}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`dice-wrapper ${isThrowing ? 'explode-out' : 'pop-in'}`}>
      <div className={`dice-realistic ${isThrowing ? 'rolling-spin' : ''}`}>
        {renderSvg()}
        <div className="dice-text" style={{ color: '#ffffff' }}>
          {displayValue}
        </div>
      </div>
    </div>
  );
};

export default Dice;
