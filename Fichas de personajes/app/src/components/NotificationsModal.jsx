import React, { useState, useEffect, useMemo } from 'react';
import {
  getViewerId,
  isNotificationForViewer,
  isNotificationUnread,
  safeJsonFetch,
} from '../utils/notificationUtils';

const MESSAGE_TAGS = [
  { id: '📩 Mensaje del DM', label: '📩 Mensaje del DM' },
  { id: '🤫 Susurro Secreto', label: '🤫 Susurro Secreto' },
  { id: '👁️ Visión / Percepción', label: '👁️ Visión / Percepción' },
  { id: '⚠️ Aviso Importante', label: '⚠️ Aviso Importante' },
];

export default function NotificationsModal({
  isOpen,
  onClose,
  notifications = [],
  loginRole,
  loginUser,
  selectedProfileId,
  players = [],
  selectedGroup,
  initialTab = 'inbox',
  preselectedTargetId = null,
  onOpenGame,
  pendingSellRequests = [],
  onApproveSellRequest,
  onRejectSellRequest,
}) {
  const isDM = loginRole === 'DM';
  const viewerId = getViewerId(loginRole, selectedProfileId);
  const currentPlayer = useMemo(
    () => players.find((p) => p.id === selectedProfileId) || null,
    [players, selectedProfileId]
  );

  const [activeTab, setActiveTab] = useState(initialTab);
  const [showAllGroups, setShowAllGroups] = useState(false);
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [sendToAll, setSendToAll] = useState(false);
  const [msgTag, setMsgTag] = useState(MESSAGE_TAGS[0].id);
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [replyOpenId, setReplyOpenId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [sellEdits, setSellEdits] = useState({});
  const [sellBusyId, setSellBusyId] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    if (isDM && preselectedTargetId) {
      setActiveTab('compose');
      setSendToAll(false);
      setSelectedTargets([preselectedTargetId]);
    } else if (isDM && initialTab) {
      setActiveTab(initialTab);
      setSelectedTargets([]);
    } else {
      setActiveTab('inbox');
      setSelectedTargets([]);
    }
    setFeedback(null);
    setReplyOpenId(null);
    setReplyText('');
  }, [isOpen, isDM, initialTab, preselectedTargetId]);

  useEffect(() => {
    if (!showAllGroups && selectedGroup && selectedGroup !== 'Nuevo Grupo...') {
      setSelectedTargets((prev) =>
        prev.filter((id) => {
          const found = players.find((p) => p.id === id);
          return found && !found.inBench && (found.group || 'Grupo Principal') === selectedGroup;
        })
      );
    }
  }, [showAllGroups, selectedGroup, players]);

  const inboxNotifications = useMemo(() => {
    return notifications.filter((n) =>
      isNotificationForViewer(n, { loginRole, selectedProfileId, loginUser })
    );
  }, [notifications, loginRole, selectedProfileId, loginUser]);

  const sentNotifications = useMemo(() => {
    if (!isDM) return [];
    return notifications.filter((n) => n.senderRole === 'DM');
  }, [notifications, isDM]);

  const unreadCount = useMemo(() => {
    return inboxNotifications.filter((n) => isNotificationUnread(n, viewerId)).length;
  }, [inboxNotifications, viewerId]);

  const selectablePlayers = useMemo(() => {
    const list = players.filter((p) => !p.inBench);
    if (showAllGroups || !selectedGroup || selectedGroup === 'Nuevo Grupo...') {
      return list;
    }
    return list.filter((p) => (p.group || 'Grupo Principal') === selectedGroup);
  }, [players, showAllGroups, selectedGroup]);

  if (!isOpen) return null;

  const formatTime = (ts) => {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const handleMarkRead = async (notificationId) => {
    if (!viewerId) return;
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ viewerId, notificationId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback({ type: 'error', text: data.error || 'No se pudo marcar como leída.' });
      }
    } catch (err) {
      console.error('Error marcando notificación como leída:', err);
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      const qs = isDM ? '' : `?viewerId=${encodeURIComponent(viewerId)}`;
      const res = await fetch(`/api/notifications/${id}${qs}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFeedback({ type: 'error', text: data.error || 'No se pudo eliminar la notificación.' });
      }
    } catch (err) {
      console.error('Error eliminando notificación:', err);
    }
  };

  const toggleTarget = (playerId) => {
    setSendToAll(false);
    setSelectedTargets((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  };

  const handleSendDmMessage = async (e) => {
    e.preventDefault();
    if (!msgBody.trim()) {
      setFeedback({ type: 'error', text: 'Escribe el contenido del mensaje.' });
      return;
    }
    if (!sendToAll && selectedTargets.length === 0) {
      setFeedback({ type: 'error', text: 'Selecciona al menos un jugador o marca "Todos".' });
      return;
    }

    setSending(true);
    setFeedback(null);
    try {
      const targetPlayerIds = sendToAll ? ['ALL'] : selectedTargets;
      const res = await fetch('/api/notifications/message', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPlayerIds,
          tag: msgTag,
          title: msgTitle.trim(),
          message: msgBody.trim(),
        }),
      });
      await safeJsonFetch(res, 'No se pudo enviar el mensaje.');
      setMsgTitle('');
      setMsgBody('');
      if (!sendToAll && !preselectedTargetId) {
        setSelectedTargets([]);
      }
      setFeedback({
        type: 'success',
        text: sendToAll
          ? '¡Mensaje enviado a todos los jugadores!'
          : `¡Notificación enviada a ${selectedTargets.length} jugador(es)!`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSending(false);
    }
  };

  const handleSendPlayerReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch('/api/notifications/message', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPlayerIds: ['DM'],
          senderName: currentPlayer?.name || loginUser || 'Jugador',
          senderPlayerId: selectedProfileId || null,
          tag: '💬 Respuesta al DM',
          title: `Mensaje de ${currentPlayer?.name || loginUser || 'Jugador'}`,
          message: replyText.trim(),
        }),
      });
      await safeJsonFetch(res, 'No se pudo enviar la respuesta.');
      setReplyText('');
      setReplyOpenId(null);
      setFeedback({ type: 'success', text: 'Respuesta enviada al DM.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSendingReply(false);
    }
  };

  const resolveRecipientsLabel = (notif) => {
    const targets = notif.targetPlayerIds || [];
    if (targets.includes('ALL')) return 'Todos los jugadores';
    if (targets.includes('DM')) return 'Dungeon Master';
    const names = targets.map((id) => players.find((p) => p.id === id)?.name || id);
    return names.join(', ') || 'Destinatario';
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-neutral-900 border-2 border-amber-500/80 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-[0_0_40px_rgba(245,158,11,0.28)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-3 p-4 border-b border-amber-500/30 bg-black/45">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🔔</span>
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-bold text-amber-400 tracking-wide">
                {isDM ? 'Centro de Avisos y Mensajes del DM' : 'Notificaciones y Mensajes'}
              </h2>
              <p className="text-xs text-neutral-400">
                {unreadCount > 0
                  ? `Tienes ${unreadCount} notificación${unreadCount === 1 ? '' : 'es'} sin leer`
                  : 'Todo al día'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-red-500/20 text-neutral-400 hover:text-white flex items-center justify-center text-xl transition-colors cursor-pointer"
            title="Cerrar"
          >
            ✕
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-neutral-950/70 border-b border-neutral-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('inbox')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'inbox'
                ? 'bg-amber-500 text-black'
                : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-700'
                }`}
            >
              <span>🔔 Bandeja</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-black">
                  {unreadCount}
                </span>
              )}
            </button>

            {isDM && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'compose'
                    ? 'bg-amber-500 text-black'
                    : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-700'
                    }`}
                >
                  <span>✉️ Enviar Mensaje a Jugador</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sent')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'sent'
                    ? 'bg-amber-500 text-black'
                    : 'bg-neutral-800/80 text-neutral-300 hover:bg-neutral-700'
                    }`}
                >
                  <span>📤 Enviados ({sentNotifications.length})</span>
                </button>
              </>
            )}
          </div>

          {activeTab === 'inbox' && unreadCount > 0 && (
            <button
              type="button"
              onClick={() => handleMarkRead('ALL')}
              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition-colors cursor-pointer"
            >
              ✓ Marcar todo leído
            </button>
          )}
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${feedback.type === 'error'
                ? 'bg-red-950/60 border-red-500/50 text-red-200'
                : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="ml-2 opacity-70 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {activeTab === 'inbox' && (
            <>
              {inboxNotifications.length === 0 ? (
                <div className="text-center py-12 text-neutral-500">
                  <div className="text-4xl mb-2 opacity-40">🔕</div>
                  <p className="text-sm italic">No tienes notificaciones ni mensajes aún.</p>
                  {!isDM && (
                    <button
                      type="button"
                      onClick={() => setReplyOpenId('new_dm_msg')}
                      className="mt-4 px-4 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
                    >
                      💬 Enviar un mensaje al DM
                    </button>
                  )}
                </div>
              ) : (
                inboxNotifications.map((notif) => {
                  const unread = isNotificationUnread(notif, viewerId);
                  const isInvite = notif.type === 'game_invite' && notif.gameId;
                  return (
                    <div
                      key={notif.id}
                      onClick={() => unread && handleMarkRead(notif.id)}
                      className={`p-3.5 rounded-xl border transition-all ${unread
                        ? 'bg-amber-950/25 border-amber-500/70 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                        : 'bg-black/35 border-neutral-800 hover:border-neutral-700'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300">
                            {notif.tag || '📩 Notificación'}
                          </span>
                          {unread && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-600 text-white animate-pulse">
                              Nuevo
                            </span>
                          )}
                          <span className="text-xs text-neutral-400">
                            De: <strong className="text-neutral-200">{notif.senderName || 'DM'}</strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-[11px] font-mono text-neutral-500">
                            {formatTime(notif.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNotification(notif.id);
                            }}
                            className="text-neutral-500 hover:text-red-400 text-xs px-1 cursor-pointer"
                            title="Descartar notificación"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      {notif.title && (
                        <h4 className="font-bold text-sm text-amber-200 mb-1">{notif.title}</h4>
                      )}
                      <p className="text-sm text-neutral-200 whitespace-pre-wrap leading-relaxed">
                        {notif.message}
                      </p>

                      {notif.type === 'sell_request' && (() => {
                        const liveReq = pendingSellRequests.find((r) => r.id === notif.sellRequestId);
                        const status = liveReq ? liveReq.status : (notif.sellRequestStatus || 'pending');
                        const basePriceNum = liveReq ? liveReq.priceNum : (notif.sellRequestData?.priceNum ?? 0);
                        const basePriceCoin = liveReq ? liveReq.priceCoin : (notif.sellRequestData?.priceCoin || 'po');
                        const edit = sellEdits[notif.sellRequestId] || {
                          priceNum: basePriceNum,
                          priceCoin: basePriceCoin,
                        };
                        const busy = sellBusyId === notif.sellRequestId;

                        if (status !== 'pending') {
                          return (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`mt-2.5 px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 ${status === 'approved'
                                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                                : status === 'rejected'
                                  ? 'bg-red-950/60 border-red-500/50 text-red-300'
                                  : 'bg-neutral-800/80 border-neutral-600 text-neutral-300'
                                }`}
                            >
                              {status === 'approved'
                                ? `✅ Venta aceptada${notif.resolvedPriceFormatted ? ` (${notif.resolvedPriceFormatted})` : ''}`
                                : status === 'rejected'
                                  ? `❌ Venta rechazada${notif.rejectReason ? `: ${notif.rejectReason}` : ''}`
                                  : '🚫 Cancelada por el jugador'}
                            </div>
                          );
                        }

                        if (!isDM || !notif.sellRequestId) return null;

                        return (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-3 p-2.5 rounded-lg bg-black/50 border border-amber-500/40 flex flex-wrap items-center gap-2"
                          >
                            <span className="text-[11px] text-neutral-300 font-semibold">Precio final:</span>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={edit.priceNum}
                              onChange={(e) =>
                                setSellEdits((prev) => ({
                                  ...prev,
                                  [notif.sellRequestId]: { ...edit, priceNum: e.target.value },
                                }))
                              }
                              className="w-20 px-2 py-1 rounded-md bg-neutral-900 border border-neutral-700 text-xs text-white text-center"
                            />
                            <select
                              value={edit.priceCoin}
                              onChange={(e) =>
                                setSellEdits((prev) => ({
                                  ...prev,
                                  [notif.sellRequestId]: { ...edit, priceCoin: e.target.value },
                                }))
                              }
                              className="px-2 py-1 rounded-md bg-neutral-900 border border-neutral-700 text-xs text-white uppercase"
                            >
                              {['po', 'pp', 'pe', 'pc', 'ppt'].map((c) => (
                                <option key={c} value={c}>{c.toUpperCase()}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                if (!onApproveSellRequest) return;
                                setSellBusyId(notif.sellRequestId);
                                setFeedback(null);
                                try {
                                  const res = await onApproveSellRequest(notif.sellRequestId, {
                                    priceNum: Number(edit.priceNum),
                                    priceCoin: edit.priceCoin,
                                  });
                                  setFeedback({
                                    type: 'success',
                                    text: `Venta aceptada (+${res?.earnedFormatted || `${edit.priceNum} ${edit.priceCoin.toUpperCase()}`}).`,
                                  });
                                } catch (err) {
                                  setFeedback({ type: 'error', text: err.message || 'No se pudo aceptar la venta.' });
                                } finally {
                                  setSellBusyId(null);
                                }
                              }}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              ✅ Aceptar Venta
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                if (!onRejectSellRequest) return;
                                setSellBusyId(notif.sellRequestId);
                                setFeedback(null);
                                try {
                                  await onRejectSellRequest(notif.sellRequestId, '');
                                  setFeedback({ type: 'success', text: 'Venta rechazada.' });
                                } catch (err) {
                                  setFeedback({ type: 'error', text: err.message || 'No se pudo rechazar la venta.' });
                                } finally {
                                  setSellBusyId(null);
                                }
                              }}
                              className="px-3 py-1 rounded-lg bg-red-600/80 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              ❌ Rechazar
                            </button>
                          </div>
                        );
                      })()}

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {isInvite && onOpenGame && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (unread) handleMarkRead(notif.id);
                              onOpenGame(notif.gameId);
                              onClose();
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>🎮</span> Entrar al Juego
                          </button>
                        )}

                        {!isDM && notif.senderRole === 'DM' && !isInvite && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReplyOpenId(replyOpenId === notif.id ? null : notif.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            ↩️ Responder al DM
                          </button>
                        )}

                        {unread && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkRead(notif.id);
                            }}
                            className="ml-auto text-[11px] text-amber-400 hover:underline cursor-pointer"
                          >
                            Marcar como leída
                          </button>
                        )}
                      </div>

                      {replyOpenId === notif.id && (
                        <form
                          onSubmit={handleSendPlayerReply}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-3 pt-3 border-t border-neutral-800 flex gap-2"
                        >
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Escribe tu respuesta privada al DM..."
                            className="flex-1 px-3 py-1.5 rounded-lg bg-black/60 border border-neutral-700 text-xs text-white focus:outline-none focus:border-amber-500"
                            autoFocus
                          />
                          <button
                            type="submit"
                            disabled={sendingReply}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Enviar
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })
              )}

              {!isDM && replyOpenId === 'new_dm_msg' && (
                <form
                  onSubmit={handleSendPlayerReply}
                  className="p-3.5 rounded-xl bg-black/50 border border-amber-500/40 flex gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Escribe un susurro privado para el DM..."
                    className="flex-1 px-3 py-2 rounded-lg bg-neutral-950 border border-neutral-700 text-xs text-white focus:outline-none focus:border-amber-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    Enviar al DM
                  </button>
                </form>
              )}

              {!isDM && inboxNotifications.length > 0 && replyOpenId !== 'new_dm_msg' && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setReplyOpenId('new_dm_msg')}
                    className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-amber-300 text-xs font-semibold cursor-pointer"
                  >
                    💬 Susurrar mensaje al DM
                  </button>
                </div>
              )}
            </>
          )}

          {isDM && activeTab === 'compose' && (
            <form onSubmit={handleSendDmMessage} className="space-y-4">
              {/* Destinatarios */}
              <div className="bg-black/40 border border-neutral-800 rounded-xl p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    1. Elige el jugador destinatario
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowAllGroups((v) => !v)}
                      className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-300 cursor-pointer"
                    >
                      {showAllGroups ? 'Ver solo grupo actual' : 'Ver todos los grupos'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSendToAll((prev) => !prev);
                        setSelectedTargets([]);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer ${sendToAll
                        ? 'bg-amber-500 text-black border-amber-300'
                        : 'bg-neutral-800 text-amber-300 border-amber-600/40 hover:bg-neutral-700'
                        }`}
                    >
                      📢 A TODOS
                    </button>
                  </div>
                </div>

                {selectablePlayers.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic py-2">
                    No hay personajes activos en este grupo. Prueba a activar "Ver todos los grupos".
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                    {selectablePlayers.map((p) => {
                      const isSelected = !sendToAll && selectedTargets.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleTarget(p.id)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                            ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                            : 'bg-neutral-900/80 border-neutral-800 hover:border-neutral-600'
                            }`}
                        >
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-neutral-800 border border-neutral-700 flex items-center justify-center flex-shrink-0">
                            {p.avatar ? (
                              <img src={p.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-bold text-amber-400">
                                {(p.name || '?').charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">{p.name}</div>
                            <div className="text-[10px] text-neutral-400 truncate">
                              {p.group || 'Grupo Principal'}
                              {p.owner ? ` • 👤 ${p.owner}` : ''}
                            </div>
                          </div>
                          {isSelected && <span className="text-amber-400 text-sm font-bold">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tipo de mensaje */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                  2. Tipo de aviso
                </label>
                <div className="flex flex-wrap gap-2">
                  {MESSAGE_TAGS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setMsgTag(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${msgTag === t.id
                        ? 'bg-amber-500 text-black border-amber-300'
                        : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:border-neutral-500'
                        }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Título y cuerpo */}
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={msgTitle}
                  onChange={(e) => setMsgTitle(e.target.value)}
                  placeholder="Título opcional (ej: Lo que ves entre las sombras...)"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-neutral-700 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                />
                <textarea
                  rows="4"
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Escribe el mensaje secreto o aviso que llegará a la campanita del jugador..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-neutral-700 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-500 resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-sm uppercase tracking-wider shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                {sending ? 'Enviando...' : '📨 Enviar Notificación al Jugador'}
              </button>
            </form>
          )}

          {isDM && activeTab === 'sent' && (
            <div className="space-y-2.5">
              {sentNotifications.length === 0 ? (
                <div className="text-center py-10 text-neutral-500 italic text-sm">
                  Aún no has enviado mensajes directos o invitaciones.
                </div>
              ) : (
                sentNotifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-xl bg-black/40 border border-neutral-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-amber-400">{n.tag}</span>
                      <span className="text-neutral-500 font-mono">{formatTime(n.createdAt)}</span>
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      Para: <strong className="text-neutral-200">{resolveRecipientsLabel(n)}</strong>
                    </div>
                    {n.title && <div className="text-xs font-bold text-white">{n.title}</div>}
                    <p className="text-xs text-neutral-300 whitespace-pre-wrap">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
