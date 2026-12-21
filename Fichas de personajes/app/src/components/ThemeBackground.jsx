import React from 'react';

const POSITIONS = [
  { top: '5%', left: '10%', scale: 1, rotate: 15 },
  { top: '25%', left: '30%', scale: 1.2, rotate: 45 },
  { top: '10%', left: '75%', scale: 0.9, rotate: 10 },
  { top: '55%', left: '20%', scale: 1.5, rotate: -45 },
  { top: '70%', left: '85%', scale: 1.1, rotate: 30 },
  { top: '85%', left: '15%', scale: 0.7, rotate: -15 },
  { top: '15%', left: '45%', scale: 0.6, rotate: 80 },
  { top: '50%', left: '5%', scale: 1.3, rotate: -60 },
  { top: '40%', left: '60%', scale: 0.8, rotate: 55 },
  { top: '95%', left: '75%', scale: 1.4, rotate: -35 },
  { top: '35%', left: '85%', scale: 0.7, rotate: 120 },
  { top: '60%', left: '50%', scale: 1.2, rotate: 15 },
  { top: '12%', left: '90%', scale: 1.1, rotate: -20 },
  { top: '22%', left: '8%', scale: 0.8, rotate: 60 },
  { top: '38%', left: '95%', scale: 0.9, rotate: -10 },
  { top: '48%', left: '35%', scale: 1.4, rotate: 33 },
  { top: '68%', left: '10%', scale: 1.0, rotate: -40 },
  { top: '78%', left: '60%', scale: 0.7, rotate: 88 },
  { top: '92%', left: '40%', scale: 1.2, rotate: -15 },
  { top: '88%', left: '95%', scale: 0.8, rotate: 25 },
  { top: '2%', left: '55%', scale: 1.3, rotate: -5 },
  { top: '28%', left: '65%', scale: 0.6, rotate: 110 },
  { top: '82%', left: '25%', scale: 1.5, rotate: -70 },
  { top: '18%', left: '20%', scale: 0.9, rotate: 5 }
];

export default function ThemeBackground({ theme }) {
  const renderIcon = (type, className) => {
    switch(type) {
      case 'star':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
          </svg>
        );
      case 'leaf':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M17,8C8,10 5.9,16.17 3.82,21.34L5.71,22L6.66,19.7C7.14,19.87 7.64,20 8,20C19,20 22,3 22,3C21,5 14,5.25 9,6.25C4,7.25 2,11.5 2,13.5C2,15.5 3.75,17.25 3.75,17.25C7,8 17,8 17,8Z"/>
          </svg>
        );
      case 'flower':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
             <path d="M12,2C14.76,2 17,4.24 17,7C17,8.38 16.44,9.63 15.54,10.54C16.44,11.44 17,12.69 17,14C17,16.76 14.76,19 12,19C9.24,19 7,16.76 7,14C7,12.69 7.56,11.44 8.46,10.54C7.56,9.63 7,8.38 7,7C7,4.24 9.24,2 12,2M12,5C10.9,5 10,5.9 10,7C10,8.1 10.9,9 12,9C13.1,9 14,8.1 14,7C14,5.9 13.1,5 12,5M12,16C13.1,16 14,15.1 14,14C14,12.9 13.1,12 12,12C10.9,12 10,12.9 10,14C10,15.1 10.9,16 12,16M5,12C5,10.9 5.9,10 7,10C8.1,10 9,10.9 9,12C9,13.1 8.1,14 7,14C5.9,14 5,13.1 5,12M15,12C15,10.9 15.9,10 17,10C18.1,10 19,10.9 19,12C19,13.1 18.1,14 17,14C15.9,14 15,13.1 15,12Z" />
          </svg>
        );
      case 'bat':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
             <path d="M22,9.8C22,9.8 19.33,5.85 15,6.11C10.67,6.37 12,11.2 12,11.2C12,11.2 13.33,6.37 9,6.11C4.67,5.85 2,9.8 2,9.8C2,9.8 4.25,12 4.25,14C4.25,16 2,18 2,18C2,18 5.75,15.5 8.5,15.5C11.25,15.5 12,18 12,18C12,18 12.75,15.5 15.5,15.5C18.25,15.5 22,18 22,18C22,18 19.75,16 19.75,14C19.75,12 22,9.8 22,9.8Z" />
          </svg>
        );
      case 'sparkle':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
             <path d="M7 2L9 8L15 10L9 12L7 18L5 12L-1 10L5 8L7 2M18 12L19.2 16.8L24 18L19.2 19.2L18 24L16.8 19.2L12 18L16.8 16.8L18 12M17 1L17.7 4.3L21 5L17.7 5.7L17 9L16.3 5.7L13 5L16.3 4.3L17 1Z"/>
          </svg>
        );
      case 'octopus':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M12,2A9,9 0 0,0 3,11V14.5A2.5,2.5 0 0,0 5.5,17H6.5A1.5,1.5 0 0,1 8,18.5V20.5A1.5,1.5 0 0,0 9.5,22H10A1,1 0 0,0 11,21V16H13V21A1,1 0 0,0 14,22H14.5A1.5,1.5 0 0,0 16,20.5V18.5A1.5,1.5 0 0,1 17.5,17H18.5A2.5,2.5 0 0,0 21,14.5V11A9,9 0 0,0 12,2M8,9A2,2 0 1,1 10,11A2,2 0 0,1 8,9M16,9A2,2 0 1,1 14,11A2,2 0 0,1 16,9Z" />
          </svg>
        );
      case 'fire':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M12 2C12 2 9 6.5 9 10C9 10 6 12.5 6 15.5C6 19.09 8.91 22 12 22C15.09 22 18 19.09 18 15.5C18 12.5 15 10 15 10C15 10 12 6.5 12 2M12 18C10.62 18 9.5 16.88 9.5 15.5C9.5 15.5 10.5 16.5 12 16.5C13.5 16.5 14.5 15.5 14.5 15.5C14.5 16.88 13.38 18 12 18Z"/>
          </svg>
        );
      case 'moon':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M12 2A9.91 9.91 0 0 0 9 2.46A10 10 0 0 1 9 21.54A10 10 0 1 0 12 2Z"/>
          </svg>
        );
      case 'crown':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5M19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V18H19V19Z"/>
          </svg>
        );
      case 'lightning':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M7 2V13H10V22L17 10H13L17 2H7Z"/>
          </svg>
        );
      case 'mountain':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M14 6l6.83 10H13.68l-3.41-4.7L6.68 16H2.83L9.61 6.57 11.41 9z" />
          </svg>
        );
      case 'cyber':
        return (
          <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M20,19V7H4V19H20M20,3A2,2 0 0,1 22,5V19A2,2 0 0,1 20,21H4A2,2 0 0,1 2,19V5C2,3.89 2.9,3 4,3H20M8.97,15.36L7.56,16.78L3.31,12.53L7.56,8.28L8.97,9.69L6.14,12.53L8.97,15.36M15.03,15.36L17.86,12.53L15.03,9.69L16.44,8.28L20.69,12.53L16.44,16.78L15.03,15.36Z" />
          </svg>
        );
      default:
        return null;
    }
  };

  let iconType = '';
  let colorClass = '';

  switch(theme) {
    case 'dark':
    case 'light':
      // El oscuro no tiene nada, el pergamino usa el patrón CSS fractal de ruido.
      return null;
    case 'arcane':
      iconType = 'sparkle';
      colorClass = 'text-indigo-200/10';
      break;
    case 'druid':
      iconType = 'leaf';
      colorClass = 'text-emerald-500/10';
      break;
    case 'fey':
      iconType = 'flower';
      colorClass = 'text-pink-400/20';
      break;
    case 'blood':
      iconType = 'bat';
      colorClass = 'text-rose-500/10';
      break;
    case 'celestial':
      iconType = 'star';
      colorClass = 'text-amber-400/15';
      break;
    case 'oceanic':
      iconType = 'octopus';
      colorClass = 'text-cyan-500/10';
      break;
    case 'infernal':
      iconType = 'fire';
      colorClass = 'text-orange-600/10';
      break;
    case 'shadow':
      iconType = 'moon';
      colorClass = 'text-purple-600/10';
      break;
    case 'royal':
      iconType = 'crown';
      colorClass = 'text-yellow-600/10';
      break;
    case 'storm':
      iconType = 'lightning';
      colorClass = 'text-yellow-400/10';
      break;
    case 'earth':
      iconType = 'mountain';
      colorClass = 'text-orange-500/10';
      break;
    case 'cyber':
      iconType = 'cyber';
      colorClass = 'text-lime-500/10';
      break;
    default:
      return null;
  }

  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      {POSITIONS.map((pos, i) => {
        // Randomize size slightly based on index
        const size = 20 + (i % 3) * 10; 
        return (
          <div
            key={i}
            className={`absolute ${colorClass}`}
            style={{
              top: pos.top,
              left: pos.left,
              transform: `scale(${pos.scale}) rotate(${pos.rotate}deg)`,
              width: `${size}px`,
              height: `${size}px`
            }}
          >
            {renderIcon(iconType, "w-full h-full drop-shadow-md")}
          </div>
        );
      })}
    </div>
  );
}
