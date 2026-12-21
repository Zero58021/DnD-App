import React, { useState, useEffect, useMemo, useRef } from 'react';

const formatTime = (secs) => {
  if (isNaN(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function MusicSelector({
  isOpen,
  onClose,
  currentSongTitle,
  isPlaying,
  currentTime = 0,
  duration = 0,
  onPlay,
  onPause,
  onResume,
  onSeek,
  onSkip,
  onStop
}) {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  // Seeking slider internal state to avoid jitter during drag
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);
  const [fetchError, setFetchError] = useState('');
  const sliderValueRef = useRef(0);

  useEffect(() => {
    if (!isDraggingSlider) {
      setSliderValue(currentTime || 0);
      sliderValueRef.current = currentTime || 0;
    }
  }, [currentTime, isDraggingSlider]);

  useEffect(() => {
    if (!isDraggingSlider) return undefined;
    const finishDrag = () => {
      setIsDraggingSlider(false);
      if (onSeek) onSeek(sliderValueRef.current);
    };
    window.addEventListener('mouseup', finishDrag);
    window.addEventListener('touchend', finishDrag);
    window.addEventListener('touchcancel', finishDrag);
    return () => {
      window.removeEventListener('mouseup', finishDrag);
      window.removeEventListener('touchend', finishDrag);
      window.removeEventListener('touchcancel', finishDrag);
    };
  }, [isDraggingSlider, onSeek]);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      setFetchError('');
      fetch('/api/music-list', { credentials: 'include' })
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then(data => {
          setSongs(Array.isArray(data) ? data : []);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching music list', err);
          setFetchError('No se pudo cargar la lista de música.');
          setSongs([]);
          setLoading(false);
        });
    }
  }, [isOpen]);

  const folders = useMemo(() => {
    const folderSet = new Set();
    songs.forEach(song => {
      if (song.includes('/')) {
        folderSet.add(song.split('/')[0]);
      } else {
        folderSet.add('Raíz');
      }
    });
    return ['Todas', ...Array.from(folderSet).sort()];
  }, [songs]);

  const filteredSongs = useMemo(() => {
    return songs.filter(song => {
      const matchesFolder = selectedFolder === 'Todas' ||
        (selectedFolder === 'Raíz' ? !song.includes('/') : song.startsWith(selectedFolder + '/'));
      const matchesSearch = !searchQuery || song.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFolder && matchesSearch;
    });
  }, [songs, selectedFolder, searchQuery]);

  if (!isOpen) return null;

  const handleSliderChange = (e) => {
    const v = parseFloat(e.target.value);
    setSliderValue(v);
    sliderValueRef.current = v;
  };

  const handleSliderCommit = (e) => {
    const val = parseFloat(e.target.value);
    setIsDraggingSlider(false);
    if (onSeek) onSeek(val);
  };

  const handleSliderKeyUp = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
      if (onSeek) onSeek(parseFloat(e.target.value));
    }
  };

  // Clean title for display
  const cleanTitle = (raw) => {
    if (!raw) return '';
    const parts = raw.split('/');
    const filename = parts[parts.length - 1];
    return filename.replace(/\.mp3$/i, '');
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-3 sm:p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-neutral-900 rounded-xl border border-amber-500/50 shadow-[0_0_30px_rgba(245,158,11,0.25)] overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-amber-500/30 bg-black/50 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl">🎵</span>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold font-serif uppercase tracking-widest text-amber-500 leading-tight">
                Control de Música Global
              </h2>
              <p className="text-xs text-neutral-400">
                La música sigue sonando en segundo plano mientras usas fichas, mapas o tienda
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/40 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer"
              title="Minimizar ventana y seguir usando la app con música en segundo plano"
            >
              🗕 2º plano
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors border border-red-500/50 text-lg leading-none cursor-pointer"
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Active Player Deck (Always visible at the top) */}
        <div className="p-4 bg-gradient-to-b from-amber-950/40 to-neutral-950 border-b border-amber-500/30">
          {currentSongTitle ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-ping' : 'bg-amber-500'}`} />
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      {isPlaying ? 'Reproduciendo en directo' : 'En pausa'}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white truncate drop-shadow" title={currentSongTitle}>
                    {cleanTitle(currentSongTitle)}
                  </h3>
                  {currentSongTitle.includes('/') && (
                    <span className="text-xs text-amber-400/70">
                      📁 {currentSongTitle.split('/')[0]}
                    </span>
                  )}
                </div>

                <div className="text-right font-mono text-sm text-neutral-300 flex-shrink-0">
                  <span className="text-amber-300 font-bold">{formatTime(sliderValue)}</span>
                  <span className="text-neutral-500"> / {duration > 0 ? formatTime(duration) : '--:--'}</span>
                </div>
              </div>

              {/* Progress / Seek bar */}
              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={duration > 0 ? duration : Math.max(100, Math.ceil((sliderValue || 0) + 60))}
                  step="0.5"
                  value={sliderValue}
                  onMouseDown={() => setIsDraggingSlider(true)}
                  onTouchStart={() => setIsDraggingSlider(true)}
                  onChange={handleSliderChange}
                  onMouseUp={handleSliderCommit}
                  onTouchEnd={handleSliderCommit}
                  onKeyUp={handleSliderKeyUp}
                  className="w-full h-2.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500 hover:accent-amber-400 transition-all shadow-inner"
                  title="Arrastra para avanzar o retroceder"
                />
              </div>

              {/* Controls bar: Skip backward, Play/Pause, Skip forward, Stop */}
              <div className="flex items-center justify-center gap-2 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onSkip && onSkip(-10)}
                  className="px-3 py-1.5 bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 border border-neutral-600/70 rounded-lg text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shadow-sm hover:border-amber-500/50"
                  title="Retroceder 10 segundos"
                >
                  ⏪ -10s
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) {
                      if (onPause) onPause();
                    } else {
                      if (onResume) onResume();
                    }
                  }}
                  className={`px-5 py-2 font-bold rounded-lg text-sm transition-all flex items-center gap-1.5 active:scale-95 shadow-[0_0_15px_rgba(245,158,11,0.3)] ${
                    isPlaying 
                      ? 'bg-amber-600 hover:bg-amber-500 text-black' 
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                  title={isPlaying ? 'Pausar música' : 'Reanudar música'}
                >
                  {isPlaying ? '⏸ Pausar' : '▶ Reanudar'}
                </button>

                <button
                  type="button"
                  onClick={() => onSkip && onSkip(10)}
                  className="px-3 py-1.5 bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 border border-neutral-600/70 rounded-lg text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shadow-sm hover:border-amber-500/50"
                  title="Adelantar 10 segundos"
                >
                  +10s ⏩
                </button>

                <button
                  type="button"
                  onClick={() => onStop && onStop()}
                  className="px-3 py-1.5 bg-red-950/60 hover:bg-red-900/80 text-red-300 hover:text-white border border-red-700/60 rounded-lg text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shadow-sm"
                  title="Detener música global"
                >
                  ⏹ Detener
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 py-1 text-center sm:text-left">
              <div>
                <span className="text-sm font-semibold text-neutral-400">Ninguna pista en reproducción</span>
                <p className="text-xs text-neutral-500">Selecciona una pista abajo para iniciar la ambientación musical.</p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 bg-neutral-800 text-neutral-400 rounded-full border border-neutral-700">
                Pistas totales: {songs.length}
              </span>
            </div>
          )}
        </div>

        {/* Filters: Search & Folders */}
        <div className="p-3 bg-black/40 border-b border-amber-500/20 space-y-2">
          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="🔍 Buscar canción o carpeta..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-3 py-1.5 text-sm text-neutral-200 placeholder-neutral-500 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Folder Category Pills */}
          {folders.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-xs">
              {folders.map(folder => (
                <button
                  key={folder}
                  onClick={() => setSelectedFolder(folder)}
                  className={`px-2.5 py-1 rounded-full whitespace-nowrap transition-all ${
                    selectedFolder === folder
                      ? 'bg-amber-600 text-black font-bold shadow-[0_0_8px_rgba(245,158,11,0.4)]'
                      : 'bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700 border border-neutral-700/60'
                  }`}
                >
                  {folder === 'Todas' ? '📂 Todas' : `📁 ${folder}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Songs List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 custom-scrollbar">
          {loading ? (
            <div className="text-neutral-500 italic text-center py-10 flex flex-col items-center gap-2">
              <span className="text-2xl animate-spin">⏳</span>
              <span>Cargando pistas de audio...</span>
            </div>
          ) : fetchError ? (
            <div className="text-red-400 italic text-center py-10">
              ⚠️ {fetchError}
            </div>
          ) : filteredSongs.length === 0 ? (
            <div className="text-neutral-500 italic text-center py-10">
              No se encontraron canciones que coincidan con la búsqueda.
            </div>
          ) : (
            filteredSongs.map((song, idx) => {
              const isActive = currentSongTitle === song;
              const title = cleanTitle(song);
              const folder = song.includes('/') ? song.split('/')[0] : null;

              return (
                <div 
                  key={idx} 
                  className={`flex items-center justify-between p-2.5 sm:p-3 rounded-lg border transition-all ${
                    isActive 
                      ? 'bg-amber-950/40 border-amber-500/70 shadow-[0_0_12px_rgba(245,158,11,0.2)]' 
                      : 'bg-black/30 border-white/5 hover:bg-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="min-w-0 pr-3 flex-1">
                    <div className="flex items-center gap-2">
                      {isActive ? (
                        <span className={`text-base ${isPlaying ? 'text-amber-400 animate-pulse' : 'text-amber-500'}`}>
                          {isPlaying ? '🔊' : '⏸'}
                        </span>
                      ) : (
                        <span className="text-neutral-500 text-sm">🎵</span>
                      )}
                      <span className={`font-medium truncate text-sm sm:text-base ${isActive ? 'text-amber-300 font-bold' : 'text-neutral-200'}`}>
                        {title}
                      </span>
                    </div>
                    {folder && (
                      <span className="text-[11px] text-neutral-500 ml-6 block truncate">
                        📁 {folder}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (isPlaying) {
                            if (onPause) onPause();
                          } else {
                            if (onResume) onResume();
                          }
                        }}
                        className={`px-3 py-1.5 font-bold rounded-md text-xs sm:text-sm transition-all flex items-center gap-1 active:scale-95 ${
                          isPlaying 
                            ? 'bg-amber-600 hover:bg-amber-500 text-black shadow-[0_0_8px_rgba(245,158,11,0.3)]' 
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {isPlaying ? '⏸ Pausar' : '▶ Reanudar'}
                      </button>
                    ) : (
                      <button 
                        type="button"
                        onClick={() => onPlay && onPlay(song)}
                        className="px-3.5 py-1.5 bg-neutral-800 hover:bg-amber-600 text-neutral-300 hover:text-black font-semibold rounded-md text-xs sm:text-sm transition-colors border border-neutral-700 hover:border-amber-500 shadow-sm"
                      >
                        ▶ Reproducir
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}
