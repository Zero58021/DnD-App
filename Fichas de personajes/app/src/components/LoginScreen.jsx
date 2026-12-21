import { useState, useEffect } from 'react';

export default function LoginScreen({ onLoginDM, onLoginPlayer, groups }) {
  const [activeTab, setActiveTab] = useState('jugador'); // 'dm' or 'jugador'
  const [playerMode, setPlayerMode] = useState('login'); // 'login' | 'register' | 'group'
  const [dmMode, setDmMode] = useState('login'); // 'login' | 'register'
  const [dmMasterPassword, setDmMasterPassword] = useState('');
  const [dmMasterVerified, setDmMasterVerified] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [groupPassword, setGroupPassword] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(groups && groups.length > 0 ? groups[0] : '');
  const [error, setError] = useState('');
  
  // Mouse position for reactive background
  const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (groups && groups.length > 0 && (!selectedGroup || !groups.includes(selectedGroup))) {
      setSelectedGroup(groups[0]);
    }
  }, [groups, selectedGroup]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      setMousePos({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (activeTab === 'dm') {
      if (dmMode === 'login') {
        if (!username.trim() || !password) {
          setError('Introduce tu usuario y contraseña de DM.');
          return;
        }
        try {
          const res = await fetch('/api/dm/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: username.trim(), password })
          });
          const data = await res.json();
          if (data.success) {
            if (data.token) localStorage.setItem('authToken', data.token);
            document.cookie = "player_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
            document.cookie = "dm_token=" + data.token + "; path=/; SameSite=Lax";
            onLoginDM(data.username);
          } else {
            setError(data.error || 'Usuario de DM o contraseña incorrectos.');
          }
        } catch {
          setError('Los dioses no responden (Error de servidor).');
        }
      } else if (!dmMasterVerified) {
        if (!dmMasterPassword) {
          setError('Introduce la contraseña maestra actual.');
          return;
        }
        try {
          const res = await fetch('/api/dm/verify-master', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: dmMasterPassword })
          });
          const data = await res.json();
          if (data.success) {
            setDmMasterVerified(true);
            setUsername('');
            setPassword('');
            setError('');
          } else {
            setError(data.error || 'El conjuro falló: Contraseña maestra incorrecta.');
          }
        } catch {
          setError('Los dioses no responden (Error de servidor).');
        }
      } else {
        if (username.trim().length < 2) {
          setError('El nombre de usuario DM debe tener al menos 2 caracteres.');
          return;
        }
        if (!password) {
          setError('Debes elegir una contraseña para tu perfil de DM.');
          return;
        }
        try {
          const res = await fetch('/api/dm/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              masterPassword: dmMasterPassword,
              username: username.trim(),
              password
            })
          });
          const data = await res.json();
          if (data.success) {
            if (data.token) localStorage.setItem('authToken', data.token);
            document.cookie = "player_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
            document.cookie = "dm_token=" + data.token + "; path=/; SameSite=Lax";
            onLoginDM(data.username);
          } else {
            setError(data.error || 'No se pudo crear el perfil de DM.');
          }
        } catch {
          setError('Los dioses no responden (Error de servidor).');
        }
      }
    } else if (playerMode === 'login') {
      if (!username.trim() || !password) {
        setError('Introduce tu nombre de usuario y contraseña.');
        return;
      }
      try {
        const res = await fetch('/api/users/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.trim(), password })
        });
        const data = await res.json();
        if (data.success) {
          if (data.token) localStorage.setItem('authToken', data.token);
          if (data.role === 'DM') {
            document.cookie = "player_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
            document.cookie = "dm_token=" + data.token + "; path=/; SameSite=Lax";
            onLoginDM(data.username);
          } else {
            document.cookie = "dm_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
            document.cookie = "player_token=" + data.token + "; path=/; SameSite=Lax";
            onLoginPlayer(data.group, data.username);
          }
        } else {
          setError(data.error || 'Usuario o contraseña incorrectos.');
        }
      } catch {
        setError('Los dioses no responden (Error de servidor).');
      }
    } else if (playerMode === 'register') {
      if (username.trim().length < 2) {
        setError('El usuario debe tener al menos 2 caracteres.');
        return;
      }
      if (!password) {
        setError('Debes elegir una contraseña para tu cuenta.');
        return;
      }
      if (!selectedGroup) {
        setError('Debes elegir a qué grupo pertenece tu cuenta.');
        return;
      }
      try {
        const res = await fetch('/api/users/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: username.trim(),
            password,
            group: selectedGroup,
            groupPassword
          })
        });
        const data = await res.json();
        if (data.success) {
          if (data.token) localStorage.setItem('authToken', data.token);
          document.cookie = "dm_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
          document.cookie = "player_token=" + data.token + "; path=/; SameSite=Lax";
          onLoginPlayer(data.group, data.username);
        } else {
          setError(data.error || 'No se pudo crear la cuenta.');
        }
      } catch {
        setError('Los dioses no responden (Error de servidor).');
      }
    } else {
      if (!selectedGroup) {
        setError('Debes elegir a qué grupo de aventureros perteneces.');
        return;
      }
      try {
        const res = await fetch('/api/groups/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ group: selectedGroup, password })
        });

        const data = await res.json();
        if (data.success) {
          if (data.token) localStorage.setItem('authToken', data.token);
          document.cookie = "dm_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
          document.cookie = "player_token=" + data.token + "; path=/; SameSite=Lax";
          onLoginPlayer(selectedGroup, null);
        } else {
          setError(data.error || 'Palabra de paso incorrecta.');
        }
      } catch {
        setError('Los dioses no responden (Error de servidor).');
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#0a0a0a] text-neutral-300 font-sans relative overflow-hidden selection:bg-amber-900 selection:text-amber-100">

      {/* Reactive Magma/Waves Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-[#1a0b02]">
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

      {/* Subtle Grid Overlay for "map" texture feel */}
      <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: 'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      </div>

      <div className="relative z-10 w-full max-w-md p-10 bg-[#12100e]/95 backdrop-blur-md border-y-2 border-x border-y-amber-700/50 border-x-amber-900/30 rounded-lg shadow-[0_0_40px_rgba(180,83,9,0.15)]">

        {/* Ornate Header */}
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <svg className="w-12 h-12 text-amber-600 opacity-80" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-amber-200 via-amber-500 to-amber-700 font-serif tracking-widest uppercase drop-shadow-sm">
            La Taberna
          </h1>
          <p className="text-amber-700/80 font-serif italic mt-2 text-lg">Muestra tu blasón o di la palabra</p>
          <div className="flex items-center justify-center mt-4 opacity-50">
            <div className="h-px bg-gradient-to-r from-transparent via-amber-600 to-transparent w-full"></div>
            <div className="w-2 h-2 rotate-45 bg-amber-600 mx-2"></div>
            <div className="h-px bg-gradient-to-r from-transparent via-amber-600 to-transparent w-full"></div>
          </div>
        </div>

        {/* Role Tabs */}
        <div className="flex gap-3 mb-8">
          <button
            type="button"
            className={`flex-1 py-3 rounded text-sm font-serif tracking-wider uppercase transition-all duration-300 border-b-2 ${activeTab === 'jugador'
              ? 'bg-amber-900/20 text-amber-400 border-amber-500 shadow-[inset_0_0_20px_rgba(245,158,11,0.05)]'
              : 'text-neutral-500 border-transparent hover:text-amber-600 hover:bg-white/5'
              }`}
            onClick={() => {
              setActiveTab('jugador');
              setError('');
              setPassword('');
              setDmMasterPassword('');
              setDmMasterVerified(false);
            }}
          >
            Aventurero
          </button>
          <button
            type="button"
            className={`flex-1 py-3 rounded text-sm font-serif tracking-wider uppercase transition-all duration-300 border-b-2 ${activeTab === 'dm'
              ? 'bg-indigo-900/20 text-indigo-400 border-indigo-500 shadow-[inset_0_0_20px_rgba(99,102,241,0.05)]'
              : 'text-neutral-500 border-transparent hover:text-indigo-600 hover:bg-white/5'
              }`}
            onClick={() => {
              setActiveTab('dm');
              setError('');
              setPassword('');
              setDmMasterPassword('');
              setDmMasterVerified(false);
            }}
          >
            Dungeon Master
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {activeTab === 'dm' && (
            <div className="grid grid-cols-2 gap-1.5 bg-[#0a0a0a] p-1 rounded-lg border border-indigo-900/30 text-xs font-serif">
              <button
                type="button"
                onClick={() => {
                  setDmMode('login');
                  setError('');
                  setPassword('');
                  setDmMasterVerified(false);
                  setDmMasterPassword('');
                }}
                className={`py-2 px-2 rounded transition-all uppercase tracking-wider ${dmMode === 'login' ? 'bg-indigo-800/40 text-indigo-300 font-bold border border-indigo-500/40' : 'text-neutral-500 hover:text-indigo-400'}`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setDmMode('register');
                  setError('');
                  setPassword('');
                  setDmMasterVerified(false);
                  setDmMasterPassword('');
                }}
                className={`py-2 px-2 rounded transition-all uppercase tracking-wider ${dmMode === 'register' ? 'bg-indigo-800/40 text-indigo-300 font-bold border border-indigo-500/40' : 'text-neutral-500 hover:text-indigo-400'}`}
              >
                Crear Perfil DM
              </button>
            </div>
          )}

          {activeTab === 'dm' && dmMode === 'login' && (
            <>
              <div className="space-y-2">
                <label className="block text-sm font-serif text-indigo-400/90 uppercase tracking-widest">Usuario DM</label>
                <input
                  key="dm-login-user"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nombre de Dungeon Master..."
                  className="w-full bg-[#0a0a0a] border border-indigo-900/40 text-neutral-200 rounded p-3.5 font-serif focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/50 transition-all shadow-inner"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-serif text-indigo-400/90 uppercase tracking-widest">Contraseña de DM</label>
                <input
                  key="dm-login-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0a0a0a] border border-indigo-900/40 text-neutral-200 rounded p-3.5 font-serif tracking-[0.2em] focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/50 transition-all shadow-inner"
                />
              </div>
            </>
          )}

          {activeTab === 'dm' && dmMode === 'register' && !dmMasterVerified && (
            <div className="space-y-3">
              <div className="bg-indigo-950/30 border border-indigo-800/40 rounded p-3 text-xs text-indigo-200/80 font-serif leading-relaxed">
                Para crear una cuenta de Dungeon Master primero debes validar la contraseña maestra actual. Todos los DMs tienen acceso a todos los grupos.
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-serif text-indigo-400/90 uppercase tracking-widest">Contraseña Maestra Actual</label>
                <input
                  key="dm-master-pw"
                  type="password"
                  value={dmMasterPassword}
                  onChange={(e) => setDmMasterPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0a0a0a] border border-indigo-900/40 text-neutral-200 rounded p-3.5 font-serif tracking-[0.2em] focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/50 transition-all shadow-inner"
                />
              </div>
            </div>
          )}

          {activeTab === 'dm' && dmMode === 'register' && dmMasterVerified && (
            <>
              <div className="bg-emerald-950/30 border border-emerald-700/40 rounded p-3 text-xs text-emerald-300 font-serif flex items-center justify-between gap-2">
                <span>✓ Contraseña maestra verificada. Crea tu perfil de DM.</span>
                <button
                  type="button"
                  onClick={() => {
                    setDmMasterVerified(false);
                    setDmMasterPassword('');
                    setError('');
                  }}
                  className="text-indigo-300 hover:text-white underline text-[11px] flex-shrink-0"
                >
                  Cambiar
                </button>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-serif text-indigo-400/90 uppercase tracking-widest">Nombre de Usuario (Perfil DM)</label>
                <input
                  key="dm-reg-user"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Tu nombre de DM..."
                  className="w-full bg-[#0a0a0a] border border-indigo-900/40 text-neutral-200 rounded p-3.5 font-serif focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/50 transition-all shadow-inner"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-serif text-indigo-400/90 uppercase tracking-widest">Contraseña para tu cuenta de DM</label>
                <input
                  key="dm-reg-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0a0a0a] border border-indigo-900/40 text-neutral-200 rounded p-3.5 font-serif tracking-[0.2em] focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/50 transition-all shadow-inner"
                />
              </div>
            </>
          )}

          {activeTab === 'jugador' && (
            <div className="grid grid-cols-3 gap-1.5 bg-[#0a0a0a] p-1 rounded-lg border border-amber-900/30 text-xs font-serif">
              <button
                type="button"
                onClick={() => { setPlayerMode('login'); setError(''); }}
                className={`py-2 px-1 rounded transition-all uppercase tracking-wider ${playerMode === 'login' ? 'bg-amber-800/40 text-amber-300 font-bold border border-amber-500/40' : 'text-neutral-500 hover:text-amber-500'}`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => { setPlayerMode('register'); setError(''); }}
                className={`py-2 px-1 rounded transition-all uppercase tracking-wider ${playerMode === 'register' ? 'bg-amber-800/40 text-amber-300 font-bold border border-amber-500/40' : 'text-neutral-500 hover:text-amber-500'}`}
              >
                Crear Cuenta
              </button>
              <button
                type="button"
                onClick={() => { setPlayerMode('group'); setError(''); }}
                className={`py-2 px-1 rounded transition-all uppercase tracking-wider ${playerMode === 'group' ? 'bg-amber-800/40 text-amber-300 font-bold border border-amber-500/40' : 'text-neutral-500 hover:text-amber-500'}`}
              >
                Solo Grupo
              </button>
            </div>
          )}

          {activeTab === 'jugador' && (playerMode === 'login' || playerMode === 'register') && (
            <div className="space-y-2">
              <label className="block text-sm font-serif text-amber-500/80 uppercase tracking-widest">Usuario</label>
              <input
                key="player-user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nombre de aventurero..."
                className="w-full bg-[#0a0a0a] border border-amber-900/40 text-neutral-200 rounded p-3.5 font-serif focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all shadow-inner"
              />
            </div>
          )}

          {activeTab === 'jugador' && (playerMode === 'register' || playerMode === 'group') && (
            <div className="space-y-2">
              <label className="block text-sm font-serif text-amber-500/80 uppercase tracking-widest">Grupo</label>
              <div className="relative group">
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="w-full appearance-none bg-[#0a0a0a] border border-amber-900/40 text-neutral-200 rounded p-3.5 font-serif focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all shadow-inner"
                >
                  {groups && groups.length > 0 ? (
                    groups.map(g => <option key={g} value={g} style={{ backgroundColor: '#18181b', color: '#f4f4f5' }} className="bg-neutral-900 text-neutral-100">{g}</option>)
                  ) : (
                    <option value="" disabled style={{ backgroundColor: '#18181b', color: '#f4f4f5' }} className="bg-neutral-900 text-neutral-100">No hay gremios disponibles</option>
                  )}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-amber-700 group-hover:text-amber-500 transition-colors">
                  ▼
                </div>
              </div>
            </div>
          )}

          {activeTab === 'jugador' && (
            <div className="space-y-2">
              <label className="block text-sm font-serif text-amber-500/80 uppercase tracking-widest">
                {playerMode === 'group' ? 'Palabra de Paso' : 'Contraseña de Usuario'}
              </label>
              <input
                key="player-pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0a0a0a] border border-amber-900/40 text-neutral-200 rounded p-3.5 font-serif tracking-[0.2em] focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all shadow-inner"
              />
            </div>
          )}

          {activeTab === 'jugador' && playerMode === 'register' && (
            <div className="space-y-2">
              <label className="block text-xs font-serif text-amber-500/70 uppercase tracking-widest">
                Palabra de Paso del Grupo (si tiene)
              </label>
              <input
                key="player-group-pw"
                type="password"
                value={groupPassword}
                onChange={(e) => setGroupPassword(e.target.value)}
                placeholder="Contraseña del grupo..."
                className="w-full bg-[#0a0a0a] border border-amber-900/40 text-neutral-200 rounded p-3.5 font-serif tracking-[0.2em] focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50 transition-all shadow-inner"
              />
            </div>
          )}

          {error && (
            <div className="bg-red-950/40 border border-red-900 text-red-400 text-sm p-4 rounded flex items-start gap-3 font-serif">
              <span className="text-lg leading-none mt-0.5">⚠️</span>
              <p>{error}</p>
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-4 mt-2 rounded text-white font-serif tracking-widest uppercase text-sm font-bold transition-all duration-300 relative overflow-hidden group ${activeTab === 'dm'
              ? 'bg-gradient-to-r from-indigo-900 to-indigo-700 hover:from-indigo-800 hover:to-indigo-600 border border-indigo-500/30'
              : 'bg-gradient-to-r from-amber-900 to-amber-700 hover:from-amber-800 hover:to-amber-600 border border-amber-500/30'
              }`}
          >
            <span className="relative z-10">
              {activeTab === 'dm'
                ? dmMode === 'login'
                  ? 'Tomar el Control'
                  : !dmMasterVerified
                    ? 'Verificar Contraseña Maestra'
                    : 'Crear Perfil DM y Entrar'
                : playerMode === 'register'
                  ? 'Registrarse y Entrar'
                  : 'Entrar a la Partida'}
            </span>
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-300 ${activeTab === 'dm' ? 'bg-white' : 'bg-yellow-200'}`}></div>
          </button>
        </form>

        {/* Bottom decoration */}
        <div className="mt-8 flex justify-center opacity-30">
          <svg className="w-24 h-4 text-amber-600" viewBox="0 0 100 20" fill="none" stroke="currentColor">
            <path d="M0 10 Q 25 0, 50 10 T 100 10" strokeWidth="1" />
            <circle cx="50" cy="10" r="3" fill="currentColor" />
          </svg>
        </div>
      </div>
    </div>
  );
}
