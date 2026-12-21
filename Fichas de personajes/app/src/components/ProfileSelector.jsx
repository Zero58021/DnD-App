import { useState, useEffect } from 'react';

export default function ProfileSelector({ players, loginUser, loginGroup, onSelect, onLogout, onPlayersRefresh }) {
  // Mouse position for reactive background
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newChar, setNewChar] = useState({ name: '', clase: 'Aventurero', raza: '' });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      setMousePos({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const isOwnedByMe = (p) => Boolean(loginUser && p.owner && p.owner.toLowerCase() === loginUser.toLowerCase());

  const activePlayers = players
    .filter(p => !p.inBench)
    .sort((a, b) => (isOwnedByMe(b) ? 1 : 0) - (isOwnedByMe(a) ? 1 : 0));

  const benchPlayers = players.filter(p => p.inBench);

  const handleClaim = async (e, playerId) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/players/${playerId}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      if (res.ok && onPlayersRefresh) {
        onPlayersRefresh();
      }
    } catch (err) {
      console.error('Error claiming player:', err);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newChar.name.trim()) {
      setCreateError('Escribe un nombre para tu personaje.');
      return;
    }
    setCreating(true);
    setCreateError('');
    try {
      const res = await fetch('/api/players', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newChar.name.trim(),
          clase: newChar.clase.trim() || 'Aventurero',
          raza: newChar.raza.trim() || '',
          hp_current: 10,
          hp_max: 10
        })
      });
      const data = await res.json();
      if (res.ok && data.player) {
        if (onPlayersRefresh) await onPlayersRefresh();
        setShowCreateModal(false);
        setNewChar({ name: '', clase: 'Aventurero', raza: '' });
        onSelect(data.player.id);
      } else {
        setCreateError(data.error || 'No se pudo crear el personaje.');
      }
    } catch {
      setCreateError('Error de conexión con el servidor.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-start min-h-screen bg-neutral-950 text-white font-sans w-full py-12 overflow-y-auto custom-scrollbar">
      
      {/* Reactive Magma/Waves Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#1a0b02]">
        <div 
          className="absolute inset-0 opacity-60 transition-transform duration-1000 ease-out"
          style={{
            background: `radial-gradient(circle at ${mousePos.x}% ${mousePos.y}%, rgba(180, 83, 9, 0.4) 0%, rgba(61, 27, 4, 0.8) 40%, #0a0a0a 100%)`
          }}
        ></div>
        {/* Animated CSS Waves */}
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-radial-gradient(circle at center, transparent 0, transparent 40px, rgba(245, 158, 11, 0.1) 40px, rgba(245, 158, 11, 0.1) 80px)', backgroundSize: '100px 100px', animation: 'pulse 8s infinite alternate' }}></div>
        <div 
          className="absolute inset-0 opacity-30 mix-blend-screen transition-transform duration-75 ease-out"
          style={{
            transform: `translate(${(mousePos.x - 50) * -0.2}px, ${(mousePos.y - 50) * -0.2}px)`,
            backgroundImage: 'radial-gradient(ellipse at center, rgba(217, 119, 6, 0.2) 0%, transparent 70%)',
            backgroundSize: '200% 200%',
            backgroundPosition: `${mousePos.x}% ${mousePos.y}%`
          }}
        ></div>
      </div>

      <div className="relative z-10 w-full flex flex-col items-center px-6">
        {/* Top bar user & group info */}
        <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-3 mb-8 bg-neutral-900/70 border border-neutral-800 rounded-xl px-4 py-3 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {loginUser && (
              <span className="px-3 py-1 rounded-full bg-amber-900/30 border border-amber-500/40 text-amber-300 font-bold">
                👤 {loginUser}
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-300 font-medium">
              🛡️ Grupo: {loginGroup || 'Grupo Principal'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
            >
              + Crear Nuevo Personaje (Al Banquillo)
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/80 border border-red-700/50 text-red-300 hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Cerrar Sesión
              </button>
            )}
          </div>
        </div>

        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-amber-600 font-serif tracking-wider mb-3">
            ¿Quién Eres?
          </h1>
          <p className="text-neutral-400 text-base md:text-lg">
            Selecciona tu personaje del grupo o prepara uno nuevo en el banquillo
          </p>
        </div>

        <div className="w-full max-w-5xl space-y-10">
          {/* Personajes Activos */}
          <div className="bg-neutral-900/45 p-6 rounded-2xl border border-neutral-800">
            <h2 className="text-xl md:text-2xl font-serif text-amber-500 mb-6 border-b border-neutral-800 pb-2 flex items-center gap-2">
              <span>⚔️</span> Personajes Activos en el Grupo
            </h2>
            {activePlayers.length === 0 ? (
              <div className="text-neutral-500 italic py-6 text-center">
                No hay personajes activos en este grupo todavía.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {activePlayers.map(player => {
                  const mine = isOwnedByMe(player);
                  return (
                    <div
                      key={player.id}
                      onClick={() => onSelect(player.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(player.id); }}
                      className={`group relative flex flex-col items-center p-6 bg-neutral-900 border rounded-2xl hover:bg-neutral-800 transition-all duration-300 shadow-lg hover:shadow-[0_0_20px_rgba(245,158,11,0.15)] overflow-hidden cursor-pointer ${mine ? 'border-amber-500/60 ring-1 ring-amber-500/30' : 'border-neutral-800 hover:border-amber-500/50'}`}
                    >
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-amber-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                      {mine && (
                        <span className="mb-2 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                          ⭐ Tu Personaje
                        </span>
                      )}

                      <div className="w-16 h-16 rounded-full bg-neutral-800 border-2 border-neutral-700 group-hover:border-amber-500/50 mb-4 flex items-center justify-center shadow-inner transition-colors overflow-hidden">
                        {player.avatar ? (
                          <img src={player.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-2xl font-serif text-amber-500/70 group-hover:text-amber-400 transition-colors">
                            {player.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <h2 className="text-xl font-bold text-neutral-200 group-hover:text-amber-400 transition-colors mb-1 truncate w-full text-center">
                        {player.name}
                      </h2>
                      <p className="text-sm text-neutral-500 group-hover:text-neutral-400 transition-colors text-center">
                        Lv {player.nivel || 1} • {player.clase || 'Aventurero'}
                      </p>
                      {player.owner && !mine && (
                        <span className="mt-1 text-[11px] text-neutral-500">Jugador: {player.owner}</span>
                      )}
                      {loginUser && !player.owner && (
                        <button
                          type="button"
                          onClick={(e) => handleClaim(e, player.id)}
                          className="relative z-10 mt-3 px-2.5 py-1 rounded-lg bg-amber-900/30 hover:bg-amber-700/50 border border-amber-500/30 text-amber-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          🔗 Vincular a mi usuario
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mi Banquillo */}
          <div className="bg-neutral-900/45 p-6 rounded-2xl border border-emerald-900/40">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6 border-b border-neutral-800 pb-2">
              <h2 className="text-xl md:text-2xl font-serif text-emerald-400 flex items-center gap-2">
                <span>🪑</span> Mi Banquillo (En Reserva / Pendientes del DM)
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="text-xs px-3 py-1.5 rounded-lg bg-emerald-800/40 hover:bg-emerald-700/60 border border-emerald-500/40 text-emerald-200 font-bold transition-colors cursor-pointer"
              >
                + Nuevo Personaje
              </button>
            </div>
            {benchPlayers.length === 0 ? (
              <div className="text-neutral-500 italic py-4 text-center text-sm">
                {loginUser
                  ? 'No tienes personajes en el banquillo. Crea uno nuevo y rellena su ficha mientras el DM lo aprueba.'
                  : 'Inicia sesión con tu usuario y contraseña para crear y gestionar tus personajes en el banquillo.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {benchPlayers.map(player => (
                  <div
                    key={player.id}
                    onClick={() => onSelect(player.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(player.id); }}
                    className="group relative flex flex-col items-center p-6 bg-neutral-900/80 border border-emerald-700/40 rounded-2xl hover:border-emerald-400 hover:bg-neutral-800 transition-all duration-300 shadow-lg cursor-pointer"
                  >
                    <span className={`mb-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      player.benchStatus === 'pending'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}>
                      {player.benchStatus === 'pending' ? '⏳ Pendiente de aprobación' : '🪑 En Reserva'}
                    </span>
                    <div className="w-16 h-16 rounded-full bg-neutral-800 border-2 border-emerald-600/40 mb-4 flex items-center justify-center overflow-hidden">
                      {player.avatar ? (
                        <img src={player.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-2xl font-serif text-emerald-400/80">
                          {player.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-neutral-200 group-hover:text-emerald-300 transition-colors mb-1 truncate w-full text-center">
                      {player.name}
                    </h2>
                    <p className="text-sm text-neutral-500 text-center">
                      Lv {player.nivel || 1} • {player.clase || 'Aventurero'}
                    </p>
                    <span className="mt-2 text-[11px] text-emerald-400/80">Clic para editar su ficha</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Crear Personaje al Banquillo */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setShowCreateModal(false)}>
          <div className="bg-neutral-900 border-2 border-emerald-600/60 rounded-2xl w-full max-w-md p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4 border-b border-neutral-800 pb-3">
              <h3 className="text-xl font-bold font-serif text-emerald-400">🪑 Nuevo Personaje al Banquillo</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-neutral-400 hover:text-white text-xl">✕</button>
            </div>
            <p className="text-xs text-neutral-400 mb-4">
              Tu personaje entrará al banquillo de <strong className="text-amber-400">{loginGroup || 'tu grupo'}</strong>. Podrás rellenar su ficha mientras el Dungeon Master decide cuándo activarlo en la partida.
            </p>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1">Nombre *</label>
                <input
                  type="text"
                  value={newChar.name}
                  onChange={(e) => setNewChar({ ...newChar, name: e.target.value })}
                  placeholder="Ej: Kaelen Sombrío"
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-neutral-700 text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1">Clase</label>
                <input
                  type="text"
                  value={newChar.clase}
                  onChange={(e) => setNewChar({ ...newChar, clase: e.target.value })}
                  placeholder="Guerrero, Mago, Bardo..."
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-neutral-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1">Raza</label>
                <input
                  type="text"
                  value={newChar.raza}
                  onChange={(e) => setNewChar({ ...newChar, raza: e.target.value })}
                  placeholder="Elfo, Enano, Humano..."
                  className="w-full px-3 py-2 rounded-lg bg-black/50 border border-neutral-700 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              {createError && (
                <div className="text-xs text-red-400 bg-red-950/40 border border-red-800 rounded p-2">
                  {createError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold uppercase"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider shadow-md disabled:opacity-50"
                >
                  {creating ? 'Creando...' : 'Crear y Abrir Ficha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
