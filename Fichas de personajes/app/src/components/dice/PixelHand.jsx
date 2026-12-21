import React from 'react';

const PALETTE = {
  'O': '#4a2c20', // Outline (Dark brown)
  'L': '#fad6b1', // Skin Light (Highlights)
  'M': '#e6a87c', // Skin Mid (Base)
  'D': '#c46c4b', // Skin Dark (Shadows)
  'C': '#ffffff', // Cuff Light
  'c': '#a8a8b8', // Cuff Dark
  '.': 'transparent'
};

const renderPixelArt = (artArray) => {
  const height = artArray.length;
  const width = artArray[0].length;
  const rects = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const char = artArray[y][x];
      if (char !== '.') {
        rects.push(
          <rect 
            key={`${x}-${y}`} 
            x={x} 
            y={y} 
            width="1.05" // slight overlap to prevent rendering gaps
            height="1.05" 
            fill={PALETTE[char]} 
          />
        );
      }
    }
  }

  return (
    <svg 
      viewBox={`0 0 ${width} ${height}`} 
      xmlns="http://www.w3.org/2000/svg" 
      shapeRendering="crispEdges" 
      style={{width: '100%', height: '100%', display: 'block'}}
    >
      {rects}
    </svg>
  );
};

// Shaking hand (Thumbs up / clenched fist style from the user's reference)
const fistArt = [
  ".......OO.......",
  "......OLLO......",
  "......OLLO......",
  ".....ODLLO......",
  ".....ODLLOOOO...",
  "....ODLLLLLLLO..",
  "...OODMMMLLLLLO.",
  ".OCCODDMMLLLLLO.",
  ".OCCODDMMLLLLLO.",
  "OcccODDMMLLLLLO.",
  "OcccODDMMLLLLO..",
  ".OcccODMMLLLLO..",
  "..OOOOOOOOOOO...",
  "................"
];

// Open hand (Throwing) - matching the new silhouette with flesh tones
const openHandArt = [
  "........OO.OO.......",
  ".......OLLOLLO.OO...",
  ".......OLLOLLO.LMO..",
  ".......OLLOLLO.LMO..",
  ".....OOOLLOLLO.LMO..",
  "....OLLOLLOLLOOLMO..",
  "...OLLOLLOLLOOLMO...",
  "...OLLOOLLLLLLDDO...",
  "....OOOOLLMMMMDDO...",
  "......OLLMMMMMDDO...",
  "......OLLMMMMMDDO...",
  "......OLLMMMMMDDO...",
  "......ODDDDDDDDDO...",
  "......OCCCCCCCCCO...",
  "......OCCC.CCCCCO...",
  "......OcccccccccO...",
  "......OOOOOOOOOOO..."
];

export const PixelFist = () => renderPixelArt(fistArt);
export const PixelOpenHand = () => renderPixelArt(openHandArt);
