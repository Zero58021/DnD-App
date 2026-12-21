import React, { useState, useEffect, useMemo } from 'react';
import CasinoRoulette from './dice/CasinoRoulette';
import { safeJsonFetch } from '../utils/notificationUtils';

const GAME_CATALOG = [
  {
    id: 'tictactoe',
    name: '3 en Raya',
    icon: '❌⭕',
    desc: 'Clásico duelo táctico. Tablero adaptable 3x3 (2 jug.), 4x4 (3 jug.) o 5x5 (4+ jug.).',
  },
  {
    id: 'connect4',
    name: 'Conecta 4',
    icon: '🔴🟡',
    desc: 'Deja caer fichas por columnas para alinear 4 seguidas antes que tus rivales.',
  },
  {
    id: 'rps',
    name: 'Piedra, Papel o Tijera',
    icon: '🪨📄✂️',
    desc: 'Duelo simultáneo secreto. El primero en alcanzar 3 puntos gana la partida.',
  },
  {
    id: 'deathroll',
    name: 'Dado de la Muerte',
    icon: '💀🎲',
    desc: 'Tira d100 y reduce el límite con cada resultado. ¡Quien saque un 1 pierde!',
  },
  {
    id: 'memory',
    name: 'Parejas Arcanas',
    icon: '🃏✨',
    desc: 'Encuentra las 8 parejas de reliquias ocultas. Acertar te permite repetir turno.',
  },
];

const TOKEN_COLORS = [
  { bg: 'bg-rose-500', ring: 'ring-rose-300', text: 'text-rose-300', dot: '🔴', label: 'Rojo' },
  { bg: 'bg-amber-400', ring: 'ring-amber-200', text: 'text-amber-300', dot: '🟡', label: 'Amarillo' },
  { bg: 'bg-emerald-500', ring: 'ring-emerald-300', text: 'text-emerald-300', dot: '🟢', label: 'Verde' },
  { bg: 'bg-violet-500', ring: 'ring-violet-300', text: 'text-violet-300', dot: '🟣', label: 'Violeta' },
  { bg: 'bg-cyan-400', ring: 'ring-cyan-200', text: 'text-cyan-300', dot: '🔵', label: 'Cian' },
  { bg: 'bg-orange-500', ring: 'ring-orange-300', text: 'text-orange-300', dot: '🟠', label: 'Naranja' },
];

const RPS_OPTIONS = [
  { id: 'rock', icon: '🪨', label: 'Piedra' },
  { id: 'paper', icon: '📄', label: 'Papel' },
  { id: 'scissors', icon: '✂️', label: 'Tijera' },
];

export default function GamesModal({
  isOpen,
  onClose,
  games = [],
  activeGameId,
  setActiveGameId,
  loginRole,
  loginUser,
  selectedProfileId,
  players = [],
  selectedGroup,
  initialSection = null,
  dmRollsPublic = false,
  onToggleDmRollsPublic,
}) {
  const isDM = loginRole === 'DM';
  const myParticipantId = isDM ? 'DM' : selectedProfileId;
  const currentPlayer = useMemo(
    () => players.find((p) => p.id === selectedProfileId) || null,
    [players, selectedProfileId]
  );

  const [section, setSection] = useState('play'); // 'play' | 'create' | 'roulette'
  const [selectedGameType, setSelectedGameType] = useState('tictactoe');
  const [includeDM, setIncludeDM] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([]);
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [deathRollStart, setDeathRollStart] = useState(100);
  const [rpsTargetScore, setRpsTargetScore] = useState(3);
  const [creating, setCreating] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [localRpsChoice, setLocalRpsChoice] = useState({}); // { `${gameId}_${round}`: choice }

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (initialSection) {
      setSection(initialSection);
    } else if (activeGameId && games.some((g) => g.id === activeGameId)) {
      setSection('play');
    } else if (games.length > 0) {
      setSection('play');
      const myGame = games.find((g) =>
        g.participants?.some((p) => p.id === myParticipantId)
      );
      setActiveGameId((myGame || games[0]).id);
    } else {
      setSection('create');
    }
    // Only initialize section when the modal opens or initialSection changes — never kick users out on live game_updated events
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialSection]);

  useEffect(() => {
    if (!showAllGroups && !isDM && selectedGroup) {
      setSelectedPlayerIds((prev) =>
        prev.filter((id) => {
          const found = players.find((p) => p.id === id);
          return !found || (found.group || 'Grupo Principal') === selectedGroup;
        })
      );
    } else if (!showAllGroups && isDM && selectedGroup && selectedGroup !== 'Nuevo Grupo...') {
      setSelectedPlayerIds((prev) =>
        prev.filter((id) => {
          const found = players.find((p) => p.id === id);
          return !found || (found.group || 'Grupo Principal') === selectedGroup;
        })
      );
    }
  }, [showAllGroups, isDM, selectedGroup, players]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isDM && selectedProfileId) {
      setSelectedPlayerIds((prev) =>
        prev.includes(selectedProfileId) ? prev : [selectedProfileId, ...prev]
      );
    }
  }, [isOpen, isDM, selectedProfileId]);

  const activeGame = useMemo(() => {
    if (!games.length) return null;
    return games.find((g) => g.id === activeGameId) || games[0];
  }, [games, activeGameId]);

  const candidatePlayers = useMemo(() => {
    const active = players.filter((p) => !p.inBench);
    if (isDM && !showAllGroups && selectedGroup && selectedGroup !== 'Nuevo Grupo...') {
      return active.filter((p) => (p.group || 'Grupo Principal') === selectedGroup);
    }
    return active;
  }, [players, isDM, showAllGroups, selectedGroup]);

  if (!isOpen) return null;

  const togglePlayerPick = (pid) => {
    if (!isDM && pid === selectedProfileId) return; // el jugador creador siempre participa
    setSelectedPlayerIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const buildParticipantsList = () => {
    const picked = selectedPlayerIds
      .map((pid) => players.find((p) => p.id === pid))
      .filter(Boolean)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar || null,
        owner: p.owner || null,
        isDM: false,
      }));

    if (isDM && includeDM) {
      picked.unshift({
        id: 'DM',
        name: loginUser ? `DM (${loginUser})` : 'Dungeon Master',
        avatar: null,
        owner: loginUser || 'DM',
        isDM: true,
      });
    }
    return picked;
  };

  const totalSelectedCount = selectedPlayerIds.length + (isDM && includeDM ? 1 : 0);

  const handleCreateGame = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const participants = buildParticipantsList();
    if (participants.length < 2) {
      setErrorMsg('Debes seleccionar al menos 2 participantes (o activar "Meterme yo como DM" + 1 jugador).');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameType: selectedGameType,
          participants,
          createdBy: isDM
            ? loginUser || 'Dungeon Master'
            : currentPlayer?.name || loginUser || 'Jugador',
          creatorId: myParticipantId,
          options: {
            initialMax: deathRollStart,
            targetScore: rpsTargetScore,
          },
        }),
      });
      const data = await safeJsonFetch(res, 'No se pudo crear la partida.');
      setActiveGameId(data.game.id);
      setSection('play');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setCreating(false);
    }
  };

  const sendGameAction = async (gameId, payload) => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/games/${gameId}/action`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: myParticipantId,
          payload,
        }),
      });
      const targetGameBefore = games.find((g) => g.id === gameId);
      const roundBefore = targetGameBefore?.state?.round;
      const data = await safeJsonFetch(res, 'Jugada no válida.');
      if (data.myChoice && data.game?.gameType === 'rps') {
        // Store under the round submitted, clearing it if the server already advanced the round
        const resolvedRound = roundBefore ?? data.game.state.round;
        if (data.game.state.round === resolvedRound) {
          const key = `${data.game.id}_${resolvedRound}`;
          setLocalRpsChoice((prev) => ({ ...prev, [key]: data.myChoice }));
        } else {
          setLocalRpsChoice((prev) => {
            const next = { ...prev };
            delete next[`${data.game.id}_${resolvedRound}`];
            return next;
          });
        }
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRematch = async (gameId) => {
    if (actionBusy) return;
    setActionBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/games/${gameId}/rematch`, {
        method: 'POST',
        credentials: 'include',
      });
      await safeJsonFetch(res, 'No se pudo reiniciar la partida.');
      setLocalRpsChoice((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          if (k.startsWith(`${gameId}_`)) delete next[k];
        });
        return next;
      });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteGame = async (gameId) => {
    try {
      const res = await fetch(`/api/games/${gameId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      await safeJsonFetch(res, 'No se pudo cerrar la partida.');
      if (games.length <= 1) {
        setActiveGameId(null);
      }
    } catch (err) {
      console.error('Error cerrando partida:', err);
      setErrorMsg(err.message || 'No se pudo cerrar la partida.');
    }
  };

  const getParticipantById = (game, pid) =>
    game?.participants?.find((p) => p.id === pid) || null;

  const renderGameBoard = (game) => {
    if (!game) return null;
    const isFinished = game.status === 'finished';
    const currentTurnParticipant = game.participants[game.turnIndex];
    const isParticipant = game.participants.some((p) => p.id === myParticipantId);
    const isMyTurn =
      !isFinished &&
      isParticipant &&
      (game.gameType === 'rps' || currentTurnParticipant?.id === myParticipantId);

    const winners = (game.winnerIds || [])
      .map((wid) => getParticipantById(game, wid))
      .filter(Boolean);

    return (
      <div className="space-y-4">
        {/* Info de Participantes y Turno */}
        <div className="bg-black/45 border border-amber-500/35 rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">
                {GAME_CATALOG.find((c) => c.id === game.gameType)?.icon || '🎮'}
              </span>
              <div>
                <h3 className="font-serif font-bold text-base sm:text-lg text-amber-400">
                  {game.gameTitle}
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Creada por {game.createdBy}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isFinished ? (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    isMyTurn
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 animate-pulse'
                      : 'bg-neutral-800 border-neutral-700 text-neutral-300'
                  }`}
                >
                  {game.gameType === 'rps'
                    ? isParticipant && !game.state.chosenBy?.[myParticipantId]
                      ? '🟢 ¡Elige tu jugada!'
                      : '⏳ Esperando jugadas...'
                    : isMyTurn
                    ? '🟢 ¡Tu Turno!'
                    : `⏳ Turno de ${currentTurnParticipant?.name || '?'}`}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 border border-amber-400 text-amber-300">
                  🏁 Partida Finalizada
                </span>
              )}

              {(isDM || game.creatorId === myParticipantId) && (
                <button
                  type="button"
                  onClick={() => handleDeleteGame(game.id)}
                  className="px-2.5 py-1 rounded-lg bg-red-950/60 hover:bg-red-800/70 border border-red-600/40 text-red-300 text-xs font-semibold cursor-pointer"
                  title="Cerrar y eliminar mesa"
                >
                  🗑️ Cerrar
                </button>
              )}
            </div>
          </div>

          {/* Lista de jugadores */}
          <div className="flex flex-wrap gap-2">
            {game.participants.map((p, idx) => {
              const color = TOKEN_COLORS[idx % TOKEN_COLORS.length];
              const isTurn =
                !isFinished &&
                game.gameType !== 'rps' &&
                currentTurnParticipant?.id === p.id;
              const isWinner = game.winnerIds?.includes(p.id);
              const score = game.state?.scores?.[p.id];

              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-all ${
                    isWinner
                      ? 'bg-amber-500/25 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                      : isTurn
                      ? 'bg-emerald-950/50 border-emerald-400/80 ring-1 ring-emerald-400/40'
                      : 'bg-neutral-900/80 border-neutral-800'
                  }`}
                >
                  <span className="text-sm">
                    {game.gameType === 'tictactoe' ? p.symbol : color.dot}
                  </span>
                  <span className="font-bold text-neutral-100">
                    {p.name}
                    {p.id === myParticipantId && (
                      <span className="ml-1 text-[10px] text-amber-400">(Tú)</span>
                    )}
                  </span>
                  {typeof score === 'number' && (
                    <span className="px-1.5 py-0.2 rounded bg-black/50 font-mono font-bold text-amber-300">
                      {score} pts
                    </span>
                  )}
                  {game.gameType === 'rps' && !isFinished && (
                    <span className="text-[10px]">
                      {game.state?.chosenBy?.[p.id] ? '✅' : '🤔'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Banner de Ganador / Empate */}
        {isFinished && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-900/40 via-yellow-900/30 to-amber-900/40 border-2 border-amber-400/80 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div>
              <div className="text-sm sm:text-base font-black text-amber-300">
                {game.state?.isDraw && winners.length === 0
                  ? '🤝 ¡Empate! Nadie cedió terreno.'
                  : game.gameType === 'deathroll'
                  ? `💀 ¡${getParticipantById(game, game.state.loserId)?.name || 'Alguien'} sacó un 1! Ganan: ${winners.map((w) => w.name).join(', ')}`
                  : game.state?.isDraw && winners.length > 1
                  ? `🤝 ¡Empate en cabeza entre ${winners.map((w) => w.name).join(' y ')}!`
                  : `🏆 ¡Victoria para ${winners.map((w) => w.name).join(', ')}!`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleRematch(game.id)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider shadow cursor-pointer"
            >
              🔄 Jugar Revancha
            </button>
          </div>
        )}

        {/* TABLERO 1: 3 EN RAYA */}
        {game.gameType === 'tictactoe' && (
          <div className="flex flex-col items-center justify-center py-2">
            <div
              className="grid gap-2.5 bg-neutral-950/90 p-4 rounded-2xl border-2 border-amber-600/50 shadow-inner"
              style={{
                gridTemplateColumns: `repeat(${game.state.size}, minmax(0, 1fr))`,
              }}
            >
              {game.state.board.map((cellPid, idx) => {
                const owner = cellPid ? getParticipantById(game, cellPid) : null;
                const isWinCell = game.state.winningCells?.includes(idx);
                const canClick = !isFinished && isMyTurn && cellPid === null;
                const cellSize =
                  game.state.size === 3
                    ? 'w-20 h-20 sm:w-24 sm:h-24 text-4xl'
                    : game.state.size === 4
                    ? 'w-16 h-16 sm:w-20 sm:h-20 text-3xl'
                    : 'w-12 h-12 sm:w-16 sm:h-16 text-2xl';

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!canClick || actionBusy}
                    onClick={() => sendGameAction(game.id, { index: idx })}
                    className={`${cellSize} rounded-xl border-2 flex items-center justify-center font-bold transition-all ${
                      isWinCell
                        ? 'bg-emerald-500/30 border-emerald-400 scale-105 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                        : cellPid
                        ? 'bg-neutral-900 border-neutral-700'
                        : canClick
                        ? 'bg-neutral-900/70 border-amber-500/40 hover:border-amber-400 hover:bg-amber-500/10 cursor-pointer'
                        : 'bg-neutral-900/40 border-neutral-800 cursor-default'
                    }`}
                  >
                    {owner ? owner.symbol : ''}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-neutral-400 mt-2">
              Alinea {game.state.winLength} símbolos seguidos (horizontal, vertical o diagonal) para ganar.
            </p>
          </div>
        )}

        {/* TABLERO 2: CONECTA 4 */}
        {game.gameType === 'connect4' && (
          <div className="flex flex-col items-center justify-center overflow-x-auto py-1">
            <div className="bg-blue-950/90 border-4 border-blue-700/80 rounded-2xl p-3 shadow-[0_10px_30px_rgba(0,0,0,0.7)]">
              {/* Cabecera de columnas para soltar ficha */}
              <div
                className="grid gap-1.5 mb-2"
                style={{ gridTemplateColumns: `repeat(${game.state.cols}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: game.state.cols }, (_, col) => {
                  const colHasSpace = game.state.board[col] === null;
                  const canDrop = !isFinished && isMyTurn && colHasSpace;
                  return (
                    <button
                      key={col}
                      type="button"
                      disabled={!canDrop || actionBusy}
                      onClick={() => sendGameAction(game.id, { col })}
                      className={`h-7 rounded-lg text-xs font-black flex items-center justify-center transition-all ${
                        canDrop
                          ? 'bg-amber-500/80 hover:bg-amber-400 text-black cursor-pointer shadow'
                          : 'bg-blue-900/40 text-blue-300/30 cursor-default'
                      }`}
                    >
                      ↓
                    </button>
                  );
                })}
              </div>

              {/* Celdas del tablero */}
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${game.state.cols}, minmax(0, 1fr))` }}
              >
                {game.state.board.map((cellPid, idx) => {
                  const row = Math.floor(idx / game.state.cols);
                  const col = idx % game.state.cols;
                  const pIdx = cellPid
                    ? game.participants.findIndex((p) => p.id === cellPid)
                    : -1;
                  const color = pIdx >= 0 ? TOKEN_COLORS[pIdx % TOKEN_COLORS.length] : null;
                  const isWin = game.state.winningCells?.includes(idx);
                  const isLast =
                    game.state.lastMove?.row === row && game.state.lastMove?.col === col;
                  const canDropCol =
                    !isFinished && isMyTurn && game.state.board[col] === null;

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canDropCol || actionBusy}
                      onClick={() => canDropCol && sendGameAction(game.id, { col })}
                      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 flex items-center justify-center transition-all ${
                        color
                          ? `${color.bg} ${
                              isWin
                                ? 'border-white ring-4 ring-amber-300 scale-105'
                                : isLast
                                ? 'border-white/90 ring-2 ring-white/50'
                                : 'border-black/40'
                            } shadow-inner`
                          : `bg-neutral-950/90 border-blue-800/70 ${
                              canDropCol ? 'hover:border-amber-400/70 cursor-pointer' : 'cursor-default'
                            }`
                      }`}
                    />
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-neutral-400 mt-2">
              Conecta 4 fichas de tu color en cualquier dirección.
            </p>
          </div>
        )}

        {/* TABLERO 3: PIEDRA, PAPEL O TIJERA */}
        {game.gameType === 'rps' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-black/40 border border-neutral-800 rounded-xl px-4 py-2 text-xs">
              <span className="font-bold text-amber-400">
                Ronda {game.state.round}
              </span>
              <span className="text-neutral-300">
                Meta: <strong className="text-white">{game.state.targetScore} puntos</strong>
              </span>
            </div>

            {!isFinished && isParticipant && (
              <div className="bg-neutral-950/80 border border-amber-600/40 rounded-2xl p-4 text-center">
                {game.state.chosenBy?.[myParticipantId] ? (
                  <div className="py-3 space-y-1">
                    <div className="text-emerald-400 font-bold text-sm">
                      ✅ ¡Jugada secreta registrada!
                    </div>
                    {localRpsChoice[`${game.id}_${game.state.round}`] && (
                      <div className="text-xs text-neutral-300">
                        Elegiste:{' '}
                        <strong className="text-amber-300">
                          {
                            RPS_OPTIONS.find(
                              (o) => o.id === localRpsChoice[`${game.id}_${game.state.round}`]
                            )?.icon
                          }{' '}
                          {
                            RPS_OPTIONS.find(
                              (o) => o.id === localRpsChoice[`${game.id}_${game.state.round}`]
                            )?.label
                          }
                        </strong>
                      </div>
                    )}
                    <div className="text-xs text-neutral-500">
                      Esperando a que los demás participantes elijan...
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-3">
                      Elige tu jugada secreta
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      {RPS_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={actionBusy}
                          onClick={() => sendGameAction(game.id, { choice: opt.id })}
                          className="px-5 py-3.5 rounded-2xl bg-neutral-900 hover:bg-amber-500/20 border-2 border-neutral-700 hover:border-amber-400 flex flex-col items-center gap-1 min-w-[100px] transition-all active:scale-95 cursor-pointer"
                        >
                          <span className="text-3xl">{opt.icon}</span>
                          <span className="text-xs font-bold text-white">{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Historial de Rondas */}
            {game.state.roundsHistory?.length > 0 && (
              <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
                {[...game.state.roundsHistory].reverse().map((rh) => (
                  <div
                    key={rh.round}
                    className="p-3 rounded-xl bg-black/45 border border-neutral-800 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-bold text-amber-400">Ronda {rh.round}:</span>
                    <div className="flex flex-wrap gap-2">
                      {game.participants.map((p) => {
                        const c = rh.choices[p.id];
                        const opt = RPS_OPTIONS.find((o) => o.id === c);
                        const wonRound = rh.roundWinners?.includes(p.id);
                        return (
                          <span
                            key={p.id}
                            className={`px-2 py-1 rounded-lg border ${
                              wonRound
                                ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-200'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                            }`}
                          >
                            {p.name}: {opt?.icon} (+{rh.roundPoints[p.id] || 0})
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TABLERO 4: DADO DE LA MUERTE (DEATH ROLL) */}
        {game.gameType === 'deathroll' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-b from-red-950/40 to-black/70 border-2 border-red-600/40 rounded-2xl p-5 text-center">
              <div className="text-xs uppercase tracking-widest text-red-300/80 font-bold">
                Rango Actual del Dado
              </div>
              <div className="text-4xl sm:text-5xl font-black text-amber-400 my-2 font-mono">
                1 — {game.state.currentMax}
              </div>
              {!isFinished && (
                <button
                  type="button"
                  disabled={!isMyTurn || actionBusy}
                  onClick={() => sendGameAction(game.id, {})}
                  className={`mt-2 px-7 py-3 rounded-full font-black text-sm uppercase tracking-wider border-2 transition-all ${
                    isMyTurn
                      ? 'bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white border-amber-200 shadow-[0_0_20px_rgba(239,68,68,0.5)] cursor-pointer active:scale-95'
                      : 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                  }`}
                >
                  {isMyTurn
                    ? `🎲 ¡Tirar 1d${game.state.currentMax}!`
                    : `Esperando a ${currentTurnParticipant?.name || '...'}`}
                </button>
              )}
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
              {[...game.state.rolls].reverse().map((r, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                    r.rolled === 1
                      ? 'bg-red-950/70 border-red-500 text-red-200'
                      : 'bg-black/40 border-neutral-800 text-neutral-300'
                  }`}
                >
                  <span>
                    <strong className="text-white">{r.participantName}</strong> tiró{' '}
                    <span className="font-mono text-neutral-400">1d{r.fromMax}</span>
                  </span>
                  <span
                    className={`font-black font-mono text-base ${
                      r.rolled === 1 ? 'text-red-400' : 'text-amber-400'
                    }`}
                  >
                    {r.rolled === 1 ? '💀 1' : r.rolled}
                  </span>
                </div>
              ))}
              {game.state.rolls.length === 0 && (
                <p className="text-center text-xs text-neutral-500 italic py-2">
                  ¡Empieza la ronda! Nadie ha tirado aún.
                </p>
              )}
            </div>
          </div>
        )}

        {/* TABLERO 5: PAREJAS ARCANAS (MEMORY) */}
        {game.gameType === 'memory' && (
          <div className="flex flex-col items-center space-y-3">
            <div className="grid grid-cols-4 gap-2.5 bg-black/50 p-3.5 rounded-2xl border border-amber-600/40">
              {game.state.cards.map((card) => {
                const isRevealed = card.icon !== null;
                const isMatched = card.matchedBy !== null;
                const isMismatch = game.state.lastMismatch?.includes(card.index);
                const canFlip =
                  !isFinished &&
                  isMyTurn &&
                  !isMatched &&
                  !game.state.flipped?.includes(card.index);

                return (
                  <button
                    key={card.index}
                    type="button"
                    disabled={!canFlip || actionBusy}
                    onClick={() => sendGameAction(game.id, { cardIndex: card.index })}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 flex items-center justify-center text-3xl transition-all ${
                      isMatched
                        ? 'bg-emerald-950/60 border-emerald-500/70 shadow-inner'
                        : isMismatch
                        ? 'bg-rose-950/60 border-rose-400'
                        : isRevealed
                        ? 'bg-amber-950/60 border-amber-400'
                        : canFlip
                        ? 'bg-gradient-to-br from-neutral-800 to-neutral-900 border-amber-600/50 hover:border-amber-400 hover:scale-105 cursor-pointer'
                        : 'bg-neutral-900 border-neutral-800 cursor-default'
                    }`}
                  >
                    {isRevealed ? card.icon : <span className="text-lg opacity-40">✦</span>}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-neutral-400">
              {game.state.lastMismatch
                ? '❌ La última pareja no coincidió. ¡Sigue el siguiente turno!'
                : 'Encuentra una pareja para sumar 1 punto y seguir jugando.'}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 border-2 border-amber-500/80 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-[0_0_45px_rgba(245,158,11,0.3)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-b border-amber-500/30 bg-black/50">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🎮</span>
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-bold text-amber-400 tracking-wider uppercase">
                Juegos de Taberna y Casino
              </h2>
              <p className="text-xs text-neutral-400">
                Mini-juegos multijugador en tiempo real y Ruleta de Casino para cualquier dado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500/20 text-neutral-400 hover:text-white flex items-center justify-center text-xl transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Pestañas principales */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-neutral-950/80 border-b border-neutral-800">
          <button
            type="button"
            onClick={() => setSection('play')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
              section === 'play'
                ? 'bg-amber-500 text-black'
                : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
            }`}
          >
            <span>🕹️ Sala de Juego</span>
            {games.length > 0 && (
              <span className="px-1.5 rounded-full bg-black/30 text-[10px] font-black">
                {games.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSection('create')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
              section === 'create'
                ? 'bg-amber-500 text-black'
                : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
            }`}
          >
            <span>➕ Nueva Partida</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('roulette')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
              section === 'roulette'
                ? 'bg-amber-500 text-black'
                : 'bg-neutral-800 text-amber-300 hover:bg-neutral-700'
            }`}
          >
            <span>🎡 Ruleta de Casino</span>
          </button>
        </div>

        {/* Contenido Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs font-semibold flex items-center justify-between">
              <span>⚠️ {errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
                ✕
              </button>
            </div>
          )}

          {section === 'play' && (
            <>
              {games.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="text-5xl opacity-30">🎲</div>
                  <p className="text-sm text-neutral-400">
                    No hay partidas activas ahora mismo.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSection('create')}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    ➕ Crear una Partida Ahora
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Selector de partidas activas */}
                  {games.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {games.map((g) => {
                        const isSel = activeGame?.id === g.id;
                        const isMine = g.participants?.some((p) => p.id === myParticipantId);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setActiveGameId(g.id)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                              isSel
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-black/40 border-neutral-800 text-neutral-400 hover:border-neutral-600'
                            }`}
                          >
                            <span>{GAME_CATALOG.find((c) => c.id === g.gameType)?.icon}</span>
                            <span>{g.gameTitle}</span>
                            {isMine && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400" title="Participas aquí" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {renderGameBoard(activeGame)}
                </div>
              )}
            </>
          )}

          {section === 'create' && (
            <form onSubmit={handleCreateGame} className="space-y-5">
              {/* Paso 1: Elegir juego */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2.5">
                  1. Elige el juego
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {GAME_CATALOG.map((g) => {
                    const selected = selectedGameType === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGameType(g.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                            : 'bg-black/40 border-neutral-800 hover:border-neutral-600'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{g.icon}</span>
                          <span className="font-bold text-sm text-white">{g.name}</span>
                        </div>
                        <p className="text-[11px] text-neutral-400 leading-snug">{g.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opciones extra según juego */}
              {selectedGameType === 'deathroll' && (
                <div className="flex flex-wrap items-center gap-3 bg-black/40 border border-neutral-800 rounded-xl p-3">
                  <span className="text-xs font-bold text-amber-300">Dado inicial:</span>
                  {[50, 100, 200, 500, 1000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDeathRollStart(val)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        deathRollStart === val
                          ? 'bg-amber-500 text-black border-amber-300'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700'
                      }`}
                    >
                      1d{val}
                    </button>
                  ))}
                </div>
              )}

              {selectedGameType === 'rps' && (
                <div className="flex flex-wrap items-center gap-3 bg-black/40 border border-neutral-800 rounded-xl p-3">
                  <span className="text-xs font-bold text-amber-300">Puntos para ganar:</span>
                  {[1, 2, 3, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRpsTargetScore(val)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        rpsTargetScore === val
                          ? 'bg-amber-500 text-black border-amber-300'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-700'
                      }`}
                    >
                      {val} {val === 1 ? 'punto' : 'puntos'}
                    </button>
                  ))}
                </div>
              )}

              {/* Paso 2: Opción DM + Selección de 2 o más jugadores */}
              <div className="bg-black/40 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      2. Elige 2 o más jugadores (recibirán notificación en su campanita 🔔)
                    </h3>
                    <p className="text-[11px] text-neutral-400">
                      Seleccionados: <strong className="text-white">{totalSelectedCount}</strong> / mínimo 2
                    </p>
                  </div>

                  {isDM && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAllGroups((v) => !v)}
                        className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 cursor-pointer"
                      >
                        {showAllGroups ? 'Solo grupo actual' : 'Todos los grupos'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Interruptor automático para meter al DM */}
                {isDM && (
                  <button
                    type="button"
                    onClick={() => setIncludeDM((v) => !v)}
                    className={`w-full p-3 rounded-xl border-2 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      includeDM
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                        : 'bg-neutral-900/80 border-neutral-700 text-neutral-300 hover:border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-left">
                      <span className="text-2xl">👑</span>
                      <div>
                        <div className="text-xs sm:text-sm font-bold">
                          Meterme yo automáticamente (DM)
                        </div>
                        <div className="text-[11px] opacity-75">
                          Entrarás en la partida como jugador junto con los personajes que elijas abajo.
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                        includeDM ? 'bg-amber-500 text-black' : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {includeDM ? '✓ Incluido' : 'Activar'}
                    </span>
                  </button>
                )}

                {candidatePlayers.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic py-3 text-center">
                    No hay personajes activos disponibles en este grupo.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                    {candidatePlayers.map((p) => {
                      const picked = selectedPlayerIds.includes(p.id);
                      const isSelf = !isDM && p.id === selectedProfileId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePlayerPick(p.id)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            picked
                              ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/40'
                              : 'bg-neutral-900/75 border-neutral-800 hover:border-neutral-600'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-full overflow-hidden bg-neutral-800 border border-neutral-700 flex items-center justify-center flex-shrink-0">
                            {p.avatar ? (
                              <img src={p.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-bold text-amber-400">
                                {(p.name || '?').charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              {p.name}
                              {isSelf && <span className="ml-1 text-amber-400">(Tú)</span>}
                            </div>
                            <div className="text-[10px] text-neutral-400 truncate">
                              Lv {p.nivel || 1} • {p.clase || 'Aventurero'}
                            </div>
                          </div>
                          <span className="text-sm font-bold text-emerald-400">
                            {picked ? '✓' : '+'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creating || totalSelectedCount < 2}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-sm uppercase tracking-wider shadow-lg transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {creating
                  ? 'Iniciando Mesa...'
                  : '🚀 Iniciar Partida y Enviar Notificación a los Jugadores'}
              </button>
            </form>
          )}

          {section === 'roulette' && (
            <>
              {isDM && onToggleDmRollsPublic && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onToggleDmRollsPublic}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      dmRollsPublic
                        ? 'bg-emerald-900/40 hover:bg-emerald-800/60 border-emerald-500/60 text-emerald-300'
                        : 'bg-neutral-800/90 hover:bg-neutral-700 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    {dmRollsPublic ? '👁️ Tiradas DM: Públicas' : '🙈 Tiradas DM: Ocultas'}
                  </button>
                </div>
              )}
              <CasinoRoulette
                player={
                  isDM
                    ? { name: loginUser || 'Dungeon Master', avatar: null, group: selectedGroup }
                    : currentPlayer || { name: loginUser || 'Jugador', avatar: null, group: selectedGroup }
                }
                compact
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
