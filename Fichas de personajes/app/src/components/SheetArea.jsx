import { lazy, Suspense } from 'react';
import CharacterSheet from './CharacterSheet';
import { getTheme } from '../utils/themeConfig';

const MapTab = lazy(() => import('./MapTab'));

export default function SheetArea({ players, mapPlayers, openTabs, activeTab, setActiveTab, closePlayer, updatePlayer, deletePlayer, isReadOnly, loginUser, groups, mapData, setMapData, showGlobalMap, selectedProfileId, deviceMode, onBackToMenu, onPlayersRefresh, onOpenGames, onOpenNotifications, onOpenShop, onOpenAssignEquipment, dmRollsPublic = false, onToggleDmRollsPublic, unreadNotificationsCount = 0, activeGamesCount = 0 }) {
  const activePlayerData = players.find(p => p.id === activeTab);
  const tConf = getTheme(activePlayerData?.theme || 'dark');

  if (showGlobalMap) {
    return (
      <div className="flex-1 flex flex-col h-full bg-neutral-950 p-4">
        {deviceMode === 'mobile' && (
          <button onClick={onBackToMenu} className={`mb-4 self-start flex items-center px-4 py-2 rounded-lg border shadow-sm transition-colors ${tConf.accentText} ${tConf.subPanelClass}`}>
            <span className="mr-2">←</span> Volver al Menú
          </button>
        )}
        <Suspense fallback={<div className="flex-1 flex items-center justify-center text-neutral-400 text-sm">Cargando mapa...</div>}>
          <MapTab
            player={players.find(p => p.id === selectedProfileId) || activePlayerData}
            isReadOnly={isReadOnly}
            mapData={mapData}
            setMapData={setMapData}
            allPlayers={mapPlayers || players}
            inputBgClass={tConf.inputBgClass}
            tBg={tConf.accentBg}
            tBorder={tConf.accentBorder}
            bgClass={`${tConf.modalClass} ${tConf.accentBorderSubtle}`}
          />
        </Suspense>
      </div>
    );
  }

  if (openTabs.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-neutral-900/50">
        <div className="text-center text-neutral-500">
          <div className="text-6xl mb-4 opacity-20">⚔️</div>
          <p className="text-lg">Selecciona un jugador para abrir su ficha</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-neutral-950">
      {deviceMode === 'mobile' && (
        <div className={`${tConf.sidebarBg} border-b ${tConf.accentBorderSubtle} p-2 flex items-center justify-between gap-2`}>
          <button onClick={onBackToMenu} className={`flex items-center px-4 py-2 rounded-lg border shadow-sm transition-colors ${tConf.accentText} ${tConf.subPanelClass}`}>
            <span className="mr-2">←</span> Volver al Menú
          </button>
          <div className="flex items-center gap-2">
            {onOpenGames && (
              <button
                type="button"
                onClick={() => onOpenGames()}
                className={`relative px-3 py-2 rounded-lg border text-sm font-bold flex items-center gap-1 cursor-pointer ${tConf.subPanelClass} ${tConf.accentText}`}
                title="Juegos de Taberna"
              >
                <span>🎮</span>
                {activeGamesCount > 0 && (
                  <span className="px-1.5 rounded-full bg-emerald-500 text-black text-[10px] font-black">{activeGamesCount}</span>
                )}
              </button>
            )}
            {onOpenNotifications && (
              <button
                type="button"
                onClick={() => onOpenNotifications('inbox')}
                className={`relative px-3 py-2 rounded-lg border text-sm font-bold flex items-center gap-1 cursor-pointer ${unreadNotificationsCount > 0
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : `${tConf.subPanelClass} ${tConf.accentText}`
                  }`}
                title="Notificaciones y Mensajes"
              >
                <span>🔔</span>
                {unreadNotificationsCount > 0 && (
                  <span className="px-1.5 rounded-full bg-red-600 text-white text-[10px] font-black">{unreadNotificationsCount}</span>
                )}
              </button>
            )}
          </div>
        </div>
      )}
      {/* Top Tabs */}
      {!isReadOnly && (
        <div className={`flex ${tConf.sidebarBg} ${tConf.sidebarText} border-b ${tConf.accentBorderSubtle} overflow-x-auto pt-2 px-2 gap-1 custom-scrollbar transition-colors duration-300`}>
          {openTabs.map(tabId => {
            const player = players.find(p => p.id === tabId);
            if (!player) return null;

            const isActive = tabId === activeTab;
            const tabTheme = getTheme(player.theme || 'dark');

            return (
              <div
                key={tabId}
                className={`flex items-center min-w-40 px-4 py-2 rounded-t-lg transition-colors ${isActive
                  ? `${tabTheme.sidebarTabBg} ${tabTheme.accentText} border-t-2 ${tabTheme.accentBorder} shadow-sm`
                  : `${tConf.subPanelClass} opacity-65 hover:opacity-100`
                  } cursor-pointer`}
                onClick={() => setActiveTab(tabId)}
              >
                <span className="flex-1 truncate font-medium text-sm">{player.name}</span>
                <button
                  className="ml-2 w-5 h-5 flex items-center justify-center rounded-full hover:bg-white/10 text-xs transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    closePlayer(tabId);
                  }}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Sheet Content */}
      <div className="flex-1 overflow-y-auto relative">
        {activePlayerData ? (
          <div className="min-h-full flex flex-col">
            <CharacterSheet
              key={activePlayerData.id}
              player={activePlayerData}
              updatePlayer={updatePlayer}
              deletePlayer={deletePlayer}
              isReadOnly={isReadOnly}
              loginUser={loginUser}
              groups={groups}
              mapData={mapData}
              setMapData={setMapData}
              allPlayers={players}
              mapPlayers={mapPlayers}
              isForeignProfile={
                isReadOnly &&
                activeTab !== selectedProfileId &&
                !(activePlayerData.inBench && (!activePlayerData.owner || (loginUser && activePlayerData.owner.toLowerCase() === loginUser.toLowerCase())))
              }
              onPlayersRefresh={onPlayersRefresh}
              onOpenGames={onOpenGames}
              onOpenNotifications={onOpenNotifications}
              onOpenShop={onOpenShop}
              onOpenAssignEquipment={onOpenAssignEquipment}
              dmRollsPublic={dmRollsPublic}
              onToggleDmRollsPublic={onToggleDmRollsPublic}
              unreadNotificationsCount={unreadNotificationsCount}
              activeGamesCount={activeGamesCount}
            />
          </div>
        ) : (
          <div className="p-8 text-neutral-500">Jugador no encontrado.</div>
        )}
      </div>
    </div>
  );
}
