import React, { useState } from 'react';
import PlayArea from './components/PlayArea';
import DiceSelector from './components/DiceSelector';
import HandSelector from './components/HandSelector';
import SkinSelector from './components/SkinSelector';
import diceManifest from './diceManifest.json';

const generateId = () => Math.random().toString(36).substr(2, 9);

function App() {
  const [playArea, setPlayArea] = useState([]);
  const [rollState, setRollState] = useState('idle'); // 'idle', 'shaking', 'throwing'
  const [handColor, setHandColor] = useState('roja'); // default to 'roja'
  const [selectedSkin, setSelectedSkin] = useState(Object.keys(diceManifest)[0] || 'Dados azulitos');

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

    setTimeout(() => {
      setRollState('throwing');
      
      setTimeout(() => {
        const finishedDice = diceToRoll.map(die => {
          let value;
          if (die.sides === 100) {
            value = Math.floor(Math.random() * 100) + 1;
          } else {
            value = Math.floor(Math.random() * die.sides) + 1;
          }
          return { ...die, value };
        });
        setPlayArea(finishedDice);
        setRollState('idle');
      }, 1200); 
      
    }, 1000); 
  };

  return (
    <div className="game-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1100px', margin: '0 auto', padding: '20px' }}>
      <PlayArea 
        playArea={playArea} 
        onRoll={handleRoll} 
        onClear={handleClear}
        rollState={rollState}
        handColor={handColor}
        onHandColorChange={setHandColor}
      />
      <DiceSelector 
        onAddDie={handleAddDie} 
        playArea={playArea}
      />
      <SkinSelector selectedSkin={selectedSkin} onSkinChange={setSelectedSkin} />
    </div>
  );
}

export default App;
