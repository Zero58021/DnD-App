import React, { useState, useEffect } from 'react';

const REGIONS = [
  { id: 1, x: 38, y: 15, w: 45, h: 28, br: '40% 60% 70% 30% / 40% 50% 60% 50%' },
  { id: 2, x: 88, y: 22, w: 24, h: 38, br: '60% 40% 50% 50% / 50% 60% 40% 50%' },
  { id: 3, x: 71, y: 25, w: 28, h: 28, br: '50% 60% 40% 60% / 60% 40% 50% 50%' },
  { id: 4, x: 55, y: 33, w: 18, h: 18, br: '50% 50% 60% 40% / 40% 60% 50% 50%' },
  { id: 5, x: 70, y: 50, w: 25, h: 30, br: '40% 60% 50% 50% / 50% 50% 60% 40%' },
  { id: 6, x: 89, y: 70, w: 22, h: 35, br: '50% 50% 60% 40% / 60% 40% 50% 50%' },
  { id: 7, x: 60, y: 77, w: 30, h: 28, br: '50% 50% 40% 60% / 40% 60% 50% 50%' },
  { id: 8, x: 30, y: 75, w: 45, h: 35, br: '60% 40% 50% 50% / 50% 50% 40% 60%' },
  { id: 9, x: 13, y: 52, w: 22, h: 38, br: '50% 60% 50% 40% / 40% 50% 60% 50%' },
  { id: 10, x: 33, y: 44, w: 35, h: 25, br: '40% 60% 50% 50% / 50% 40% 60% 50%' },
  { id: 11, x: 89, y: 49, w: 18, h: 18, br: '60% 40% 50% 50% / 50% 60% 40% 50%' }
];

export default function WorldMapViewer({ onClose, isReadOnly, mapData }) {
  const [maps, setMaps] = useState([]);
  const [currentMap, setCurrentMap] = useState('Mapa_Kanterbury.png');
  const [zoom, setZoom] = useState(100);
  const [localLocked, setLocalLocked] = useState(() => Array.isArray(mapData?.lockedKingdoms) ? mapData.lockedKingdoms : []);

  useEffect(() => {
    setLocalLocked(Array.isArray(mapData?.lockedKingdoms) ? mapData.lockedKingdoms : []);
  }, [mapData?.lockedKingdoms]);

  useEffect(() => {
    fetch('/api/mundo', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : []))
      .then(data => setMaps(Array.isArray(data) ? data : []))
      .catch(err => {
        console.error('Error loading mundo maps:', err);
        setMaps([]);
      });
  }, []);

  const handleRegionClick = (id) => {
    const kingdomMap = maps.find(m => m.toLowerCase().startsWith(`reino ${id}.`));
    if (kingdomMap) {
      setCurrentMap(kingdomMap);
    } else {
      alert(`El mapa del Reino ${id} todavía no está disponible en la carpeta Mundo.`);
    }
  };

  const handleToggleLock = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (isReadOnly) return;

    const nextLocked = localLocked.includes(id)
      ? localLocked.filter(k => k !== id)
      : [...localLocked, id];
    setLocalLocked(nextLocked);

    const newMapData = JSON.parse(JSON.stringify(mapData || {}));
    newMapData.lockedKingdoms = nextLocked;

    const { groupNotes: _gn, groupNotesStickers: _gns, ...mapPayload } = newMapData;
    fetch('/api/map', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapPayload)
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      })
      .catch(err => {
        console.error('Error toggling kingdom lock:', err);
        setLocalLocked(Array.isArray(mapData?.lockedKingdoms) ? mapData.lockedKingdoms : []);
      });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 md:p-8 backdrop-blur-md">
      {/* Botonera superior */}
      <div className="absolute top-6 right-6 flex gap-4 z-10 pointer-events-auto">
        {currentMap !== 'Mapa_Kanterbury.png' && (
          <button 
            onClick={() => setCurrentMap('Mapa_Kanterbury.png')}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-yellow-500 text-white font-bold py-2.5 px-6 rounded-full shadow-[0_0_15px_rgba(217,119,6,0.5)] transition-all hover:scale-105 border border-amber-400/50"
          >
            <span>🧭</span> Volver al Mundo
          </button>
        )}
        <button 
          onClick={onClose}
          className="flex items-center gap-2 bg-gradient-to-r from-red-800 to-red-600 hover:from-red-600 hover:to-red-500 text-white font-bold py-2.5 px-6 rounded-full shadow-[0_0_15px_rgba(220,38,38,0.5)] transition-all hover:scale-105 border border-red-400/50"
        >
          <span>✕</span> Cerrar Mapa
        </button>
      </div>

      <div className="absolute bottom-6 right-6 flex flex-col md:flex-row gap-2 z-10 pointer-events-auto items-center">
        <button onClick={() => setZoom(z => Math.max(50, z - 25))} className="w-10 h-10 bg-neutral-800 border border-neutral-600 rounded-full text-white font-bold shadow-lg flex items-center justify-center hover:bg-neutral-700">-</button>
        <div className="w-16 h-10 bg-black/60 rounded-full flex items-center justify-center text-sm font-bold border border-neutral-600">{zoom}%</div>
        <button onClick={() => setZoom(z => Math.min(300, z + 25))} className="w-10 h-10 bg-neutral-800 border border-neutral-600 rounded-full text-white font-bold shadow-lg flex items-center justify-center hover:bg-neutral-700">+</button>
      </div>

      {!isReadOnly && currentMap === 'Mapa_Kanterbury.png' && (
        <div className="absolute top-6 left-6 z-10 bg-black/80 border border-amber-500/50 text-amber-400 px-4 py-2 rounded-lg shadow-xl backdrop-blur-sm">
          <p className="text-sm font-bold uppercase tracking-wider">Modo DM Activo</p>
          <p className="text-xs opacity-80">Click derecho en un reino para bloquear/desbloquear.</p>
        </div>
      )}
      
      {/* Visor de mapa */}
      <div className="w-full h-full flex overflow-auto custom-scrollbar rounded-xl border-4 border-neutral-800 bg-neutral-950/50 shadow-2xl relative">
        <div className="relative m-auto flex-shrink-0 transition-all duration-300" style={{ width: `${zoom}%` }}>
          <img
            src={`/Mundo/${encodeURIComponent(currentMap)}`}
            alt="Mapa"
            draggable={false}
            className="w-full h-auto shadow-2xl rounded-lg select-none"
            style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
          />
          
          {/* Botones interactivos sobre el mapa principal */}
          {currentMap === 'Mapa_Kanterbury.png' && REGIONS.map(region => {
            const isAvailable = maps.some(m => m.toLowerCase().startsWith(`reino ${region.id}.`));
            const isLocked = localLocked.includes(region.id);
            
            return (
              <button
                key={region.id}
                onClick={(e) => {
                  if (isLocked && isReadOnly) {
                    e.preventDefault();
                    return;
                  }
                  handleRegionClick(region.id);
                }}
                onContextMenu={(e) => handleToggleLock(e, region.id)}
                className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-all flex items-center justify-center group ${
                  isLocked 
                    ? (isReadOnly ? 'cursor-not-allowed' : 'cursor-pointer')
                    : (isAvailable ? 'cursor-pointer bg-amber-500/0 hover:bg-amber-400/20 border-2 border-transparent hover:border-amber-300 shadow-[0_0_15px_transparent] hover:shadow-[0_0_30px_rgba(251,191,36,0.6)]' : 'cursor-pointer bg-red-500/0 hover:bg-red-500/10 border-2 border-transparent hover:border-red-400/30')
                }`}
                style={{ 
                  left: `${region.x}%`, 
                  top: `${region.y}%`,
                  width: `${region.w}%`,
                  height: `${region.h}%`,
                  borderRadius: region.br
                }}
                title={isReadOnly && isLocked ? `Reino ${region.id} (Desconocido)` : `Explorar Reino ${region.id}`}
              >
                 {isLocked && (
                   <div 
                     className="absolute inset-[-20%] pointer-events-none"
                     style={{
                       borderRadius: region.br,
                       backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.02' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.8'/%3E%3C/svg%3E")`,
                       backgroundColor: isReadOnly ? '#cccccc' : 'rgba(204, 204, 204, 0.4)',
                       backgroundBlendMode: 'overlay',
                       backdropFilter: isReadOnly ? 'blur(16px)' : 'blur(4px)',
                       maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 70%)',
                       WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 70%)',
                       filter: 'grayscale(100%)'
                     }}
                   />
                 )}
                 
                 {!isReadOnly && (
                    <div className={`absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-md border z-20 transition-transform group-hover:scale-110 ${isLocked ? 'bg-red-600 border-red-400 text-white' : 'bg-green-600 border-green-400 text-white opacity-40 group-hover:opacity-100'}`} title={isLocked ? "Desbloquear" : "Bloquear"}>
                       {isLocked ? '🔒' : '🔓'}
                    </div>
                 )}
                 
                 <span className={`opacity-0 group-hover:opacity-100 text-base md:text-lg font-bold px-4 py-2 rounded-xl drop-shadow-xl whitespace-nowrap pointer-events-none transform scale-75 group-hover:scale-100 transition-all border shadow-2xl z-10 ${
                   isLocked && isReadOnly ? 'bg-neutral-800 text-neutral-400 border-neutral-600' :
                   isAvailable ? 'bg-black/90 text-amber-400 border-amber-600' : 'bg-black/90 text-red-400 border-red-600'
                 }`}>
                    {isLocked && isReadOnly ? 'Zona Desconocida' : isAvailable ? `Explorar Reino ${region.id}` : `Reino ${region.id} (No disponible)`}
                 </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
