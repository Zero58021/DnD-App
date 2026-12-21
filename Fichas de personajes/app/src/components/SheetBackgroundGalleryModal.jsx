import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getTheme, THEMES } from '../utils/themeConfig';
import { BUILTIN_SHEET_PRESETS, formatFriendlySheetName, getBaseSheetPreset } from '../utils/sheetTemplatePresets';

export default function SheetBackgroundGalleryModal({
  isOpen,
  onClose,
  backgrounds = [],
  customPresets = {},
  currentBackground = null,
  currentTheme = 'dark',
  onSelectBackground,
  onRefresh,
  isRefreshing = false
}) {
  const [syncTheme, setSyncTheme] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tConf = getTheme(currentTheme);

  const handlePick = (filenameOrNull) => {
    if (!filenameOrNull) {
      onSelectBackground(null, null);
      onClose();
      return;
    }
    const basePreset = getBaseSheetPreset(filenameOrNull);
    const serverPreset = customPresets?.[filenameOrNull];
    const suggested = syncTheme ? (serverPreset?.suggestedTheme || basePreset?.suggestedTheme || null) : null;
    onSelectBackground(filenameOrNull, suggested);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99990] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border-2 shadow-2xl overflow-hidden ${tConf.modalClass} ${tConf.accentBorder}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b ${tConf.accentBorderSubtle} ${tConf.panelClass}`}>
          <div>
            <h2 className={`text-lg sm:text-xl font-serif font-bold uppercase tracking-wider flex items-center gap-2 ${tConf.accentText}`}>
              <span>🖼️</span>
              <span>Galería de Fondos de Ficha</span>
            </h2>
            <p className="text-xs opacity-75 mt-0.5">
              Elige una hoja ilustrada de la carpeta <code className="px-1 py-0.5 rounded bg-black/20">Fondos fichas</code> o vuelve al diseño digital clásico.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${tConf.accentSoftBg}`}
                title="Volver a leer la carpeta Fondos fichas"
              >
                {isRefreshing ? '⏳ Cargando...' : '🔄 Actualizar carpeta'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`w-8 h-8 rounded-full border flex items-center justify-center text-sm font-bold opacity-75 hover:opacity-100 cursor-pointer ${tConf.subPanelClass}`}
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Opción sincronizar tema */}
        <div className={`px-5 py-2.5 border-b ${tConf.accentBorderSubtle} flex flex-wrap items-center justify-between gap-2 text-xs`}>
          <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium">
            <input
              type="checkbox"
              checked={syncTheme}
              onChange={(e) => setSyncTheme(e.target.checked)}
              className="rounded cursor-pointer"
            />
            <span>Aplicar también tema de color a juego en el resto de pestañas (Hechizos, Equipo, Historia...)</span>
          </label>
          <span className="opacity-65 font-mono">
            {backgrounds.length} {backgrounds.length === 1 ? 'ilustración disponible' : 'ilustraciones disponibles'}
          </span>
        </div>

        {/* Cuadrícula de miniaturas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scrollbar">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {/* Tarjeta: Diseño Clásico */}
            <button
              type="button"
              onClick={() => handlePick(null)}
              className={`group relative flex flex-col rounded-xl border-2 overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer ${
                !currentBackground
                  ? `${tConf.accentBorder} ring-2 ring-amber-400/40 ${tConf.subPanelClass}`
                  : `${tConf.accentBorderSubtle} ${tConf.subPanelClass} opacity-90 hover:opacity-100`
              }`}
            >
              <div className="aspect-[0.72] w-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-neutral-800/70 via-neutral-900/80 to-black/80 text-neutral-100 relative">
                <div className="text-4xl mb-2 transition-transform group-hover:scale-110">⚔️</div>
                <div className="text-xs font-bold uppercase tracking-widest text-center">Diseño Clásico</div>
                <div className="text-[10px] opacity-70 text-center mt-1">3 Columnas Digitales</div>
                <div className="mt-3 grid grid-cols-3 gap-1 w-full max-w-[110px] opacity-40">
                  <div className="h-10 rounded bg-white/25" />
                  <div className="h-10 rounded bg-white/35" />
                  <div className="h-10 rounded bg-white/25" />
                </div>
                {!currentBackground && (
                  <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold shadow ${tConf.accentBg}`}>
                    Activo
                  </span>
                )}
              </div>
              <div className="p-2.5 flex flex-col gap-0.5">
                <div className="font-bold text-xs truncate">Diseño Clásico (Digital)</div>
                <div className="text-[10px] opacity-65 truncate">Sin imagen de fondo</div>
              </div>
            </button>

            {/* Tarjetas de imágenes en Fondos fichas */}
            {backgrounds.map((bg) => {
              const isSelected = currentBackground === bg.filename;
              const isBuiltin = Boolean(BUILTIN_SHEET_PRESETS[bg.filename]);
              const hasCustom = Boolean(customPresets?.[bg.filename]);
              const title = customPresets?.[bg.filename]?.title || formatFriendlySheetName(bg.filename);
              const suggestedThemeKey = customPresets?.[bg.filename]?.suggestedTheme || getBaseSheetPreset(bg.filename)?.suggestedTheme;
              const suggestedThemeName = suggestedThemeKey && THEMES[suggestedThemeKey]?.name;

              return (
                <button
                  key={bg.filename}
                  type="button"
                  onClick={() => handlePick(bg.filename)}
                  className={`group relative flex flex-col rounded-xl border-2 overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl cursor-pointer ${
                    isSelected
                      ? `${tConf.accentBorder} ring-2 ring-amber-400/40 ${tConf.subPanelClass}`
                      : `${tConf.accentBorderSubtle} ${tConf.subPanelClass} ${tConf.accentHoverBorder}`
                  }`}
                >
                  <div className="aspect-[0.72] w-full bg-black/20 relative overflow-hidden">
                    <img
                      src={bg.url}
                      alt={title}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" />
                    <div className="absolute bottom-1.5 left-1.5 flex flex-wrap gap-1">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shadow ${
                          isBuiltin || hasCustom
                            ? 'bg-emerald-600/90 text-white'
                            : 'bg-amber-600/90 text-white'
                        }`}
                      >
                        {hasCustom ? 'Editada' : (isBuiltin ? 'Preajustada' : 'Personalizable')}
                      </span>
                    </div>
                    {isSelected && (
                      <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold shadow ${tConf.accentBg}`}>
                        Activo
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 flex flex-col gap-0.5">
                    <div className="font-bold text-xs truncate" title={bg.filename}>{title}</div>
                    <div className="text-[10px] opacity-65 truncate">
                      {suggestedThemeName ? `Tema: ${suggestedThemeName}` : bg.filename}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
