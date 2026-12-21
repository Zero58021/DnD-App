import React from 'react';

export const D4 = ({ color, stroke }) => (
  <svg viewBox="0 0 100 100" className="dice-svg">
    <polygon points="50,10 10,85 90,85" fill={color} stroke={stroke} strokeWidth="4" strokeLinejoin="round"/>
    <polygon points="50,10 10,85 50,65" fill="rgba(0,0,0,0.15)"/>
    <polygon points="50,10 90,85 50,65" fill="rgba(255,255,255,0.15)"/>
    <line x1="50" y1="10" x2="50" y2="65" stroke={stroke} strokeWidth="2"/>
    <line x1="10" y1="85" x2="50" y2="65" stroke={stroke} strokeWidth="2"/>
    <line x1="90" y1="85" x2="50" y2="65" stroke={stroke} strokeWidth="2"/>
  </svg>
);

export const D6 = ({ color, stroke }) => (
  <svg viewBox="0 0 100 100" className="dice-svg">
    <polygon points="20,25 80,25 80,85 20,85" fill={color} stroke={stroke} strokeWidth="4" strokeLinejoin="round"/>
    <rect x="25" y="30" width="50" height="50" rx="5" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"/>
  </svg>
);

export const D8 = ({ color, stroke }) => (
  <svg viewBox="0 0 100 100" className="dice-svg">
    <polygon points="50,5 95,50 50,95 5,50" fill={color} stroke={stroke} strokeWidth="4" strokeLinejoin="round"/>
    <polygon points="50,5 5,50 50,50" fill="rgba(0,0,0,0.2)"/>
    <polygon points="50,95 95,50 50,50" fill="rgba(0,0,0,0.3)"/>
    <line x1="50" y1="5" x2="50" y2="95" stroke={stroke} strokeWidth="2"/>
    <line x1="5" y1="50" x2="95" y2="50" stroke={stroke} strokeWidth="2"/>
  </svg>
);

export const D10 = ({ color, stroke }) => (
  <svg viewBox="0 0 100 100" className="dice-svg">
    <polygon points="50,5 90,40 50,95 10,40" fill={color} stroke={stroke} strokeWidth="4" strokeLinejoin="round"/>
    <polygon points="50,5 10,40 50,50" fill="rgba(255,255,255,0.1)"/>
    <polygon points="50,95 10,40 50,50" fill="rgba(0,0,0,0.2)"/>
    <polygon points="50,95 90,40 50,50" fill="rgba(0,0,0,0.3)"/>
    <line x1="50" y1="5" x2="50" y2="95" stroke={stroke} strokeWidth="2"/>
    <line x1="10" y1="40" x2="50" y2="50" stroke={stroke} strokeWidth="2"/>
    <line x1="90" y1="40" x2="50" y2="50" stroke={stroke} strokeWidth="2"/>
  </svg>
);

export const D12 = ({ color, stroke }) => (
  <svg viewBox="0 0 100 100" className="dice-svg">
    <polygon points="30,5 70,5 95,40 50,95 5,40" fill={color} stroke={stroke} strokeWidth="4" strokeLinejoin="round"/>
    <polygon points="38,25 62,25 75,55 50,75 25,55" fill="rgba(0,0,0,0.15)" stroke={stroke} strokeWidth="2" strokeLinejoin="round"/>
    <line x1="30" y1="5" x2="38" y2="25" stroke={stroke} strokeWidth="2"/>
    <line x1="70" y1="5" x2="62" y2="25" stroke={stroke} strokeWidth="2"/>
    <line x1="95" y1="40" x2="75" y2="55" stroke={stroke} strokeWidth="2"/>
    <line x1="50" y1="95" x2="50" y2="75" stroke={stroke} strokeWidth="2"/>
    <line x1="5" y1="40" x2="25" y2="55" stroke={stroke} strokeWidth="2"/>
  </svg>
);

export const D20 = ({ color, stroke }) => (
  <svg viewBox="0 0 100 100" className="dice-svg">
    <polygon points="50,5 95,30 80,85 20,85 5,30" fill={color} stroke={stroke} strokeWidth="4" strokeLinejoin="round"/>
    <polygon points="50,5 80,45 20,45" fill="rgba(255,255,255,0.1)" stroke={stroke} strokeWidth="2"/>
    <polygon points="20,45 80,45 50,95" fill="rgba(0,0,0,0.15)" stroke={stroke} strokeWidth="2"/>
    <line x1="50" y1="5" x2="50" y2="45" stroke={stroke} strokeWidth="2"/>
    <line x1="95" y1="30" x2="80" y2="45" stroke={stroke} strokeWidth="2"/>
    <line x1="5" y1="30" x2="20" y2="45" stroke={stroke} strokeWidth="2"/>
    <line x1="20" y1="85" x2="50" y2="45" stroke={stroke} strokeWidth="2"/>
    <line x1="80" y1="85" x2="50" y2="45" stroke={stroke} strokeWidth="2"/>
    <line x1="50" y1="95" x2="50" y2="45" stroke={stroke} strokeWidth="2"/>
  </svg>
);
