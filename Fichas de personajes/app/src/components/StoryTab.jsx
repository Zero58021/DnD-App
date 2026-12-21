import { useState, useRef, useEffect } from 'react';
import { LocalInput, LocalTextarea } from './SharedInputs';
import { compressAndUploadImage } from '../utils/imageUtils';
import { getTheme } from '../utils/themeConfig';

const DND_ALIGNMENTS = [
  'Legal Bueno',
  'Neutral Bueno',
  'Caótico Bueno',
  'Legal Neutral',
  'Neutral Auténtico',
  'Caótico Neutral',
  'Legal Malvado',
  'Neutral Malvado',
  'Caótico Malvado'
];

const PHYSICAL_PERSONAL_FIELDS = [
  { key: 'alineamiento', label: 'Alineamiento', placeholder: 'Ej. Caótico Bueno', useAlignmentList: true },
  { key: 'edad', label: 'Edad', placeholder: 'Ej. 24 años' },
  { key: 'altura', label: 'Altura', placeholder: 'Ej. 1,78 m' },
  { key: 'peso', label: 'Peso', placeholder: 'Ej. 72 kg' },
  { key: 'ojos', label: 'Ojos', placeholder: 'Ej. Ámbar' },
  { key: 'pelo', label: 'Pelo', placeholder: 'Ej. Negro azabache' },
  { key: 'piel', label: 'Piel', placeholder: 'Ej. Morena' },
  { key: 'cumple', label: 'Cumple', placeholder: 'Ej. 14 de Mirtul' },
  { key: 'signo', label: 'Signo', placeholder: 'Ej. El Dragón' }
];

const ROLEPLAY_TRAIT_FIELDS = [
  { key: 'personalidad', label: 'Personalidad', placeholder: 'Rasgos de personalidad, forma de hablar o actuar...' },
  { key: 'ideales', label: 'Ideales', placeholder: 'Principios, creencias o ética que guían al personaje...' },
  { key: 'vinculos', label: 'Vínculos', placeholder: 'Personas, lugares u objetos importantes...' },
  { key: 'defectos', label: 'Defectos', placeholder: 'Debilidades de carácter, vicios o secretos...' }
];

const PSYCHOLOGY_ASPIRATION_FIELDS = [
  { key: 'virtudes', label: 'Virtudes', placeholder: 'Cualidades morales o fortalezas...' },
  { key: 'debilidades', label: 'Debilidades', placeholder: 'Puntos flacos emocionales o físicos...' },
  { key: 'aficiones', label: 'Aficiones', placeholder: 'Pasatiempos, hobbies, entretenimiento...' },
  { key: 'habilidad', label: 'Habilidad', placeholder: 'Destrezas peculiares o talentos cotidianos...' },
  { key: 'gustos', label: 'Gustos', placeholder: 'Comidas, climas, objetos o situaciones favoritas...' },
  { key: 'desagrado', label: 'Desagrado', placeholder: 'Cosas que detesta o no soporta...' },
  { key: 'miedos', label: 'Miedos', placeholder: 'Fobias, temores profundos...' },
  { key: 'suenos', label: 'Sueños', placeholder: 'Anhelos o deseos del corazón...' },
  { key: 'metas', label: 'Metas', placeholder: 'Objetivos concretos a corto o largo plazo...' },
  { key: 'datos_extra', label: 'Datos extra', placeholder: 'Curiosidades, manías, cicatrices u otros detalles...' }
];

const ALL_DETAIL_KEYS = [
  ...PHYSICAL_PERSONAL_FIELDS,
  ...ROLEPLAY_TRAIT_FIELDS,
  ...PSYCHOLOGY_ASPIRATION_FIELDS
].map(f => f.key);

export default function StoryTab({ player, updatePlayer, theme, tBorder, isForeignProfile }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const editorRef = useRef(null);
  const latestPlayerRef = useRef(player);
  const latestUpdatePlayerRef = useRef(updatePlayer);
  const isStoryDirtyRef = useRef(false);
  const storyInputTimerRef = useRef(null);

  useEffect(() => {
    latestPlayerRef.current = player;
    latestUpdatePlayerRef.current = updatePlayer;
  }, [player, updatePlayer]);

  const handleChange = (field, value) => {
    updatePlayer({ ...player, [field]: value });
  };

  const storyDetails = (player.story_details && typeof player.story_details === 'object') ? player.story_details : {};

  const handleDetailChange = (key, value) => {
    handleChange('story_details', {
      ...(player.story_details && typeof player.story_details === 'object' ? player.story_details : {}),
      [key]: value
    });
  };

  const tConf = getTheme(theme);
  const isLightTheme = tConf.isLight;
  const bgClass = isLightTheme ? 'bg-white/30' : 'bg-black/20';
  const filledCount = ALL_DETAIL_KEYS.filter(k => String(storyDetails[k] || '').trim() !== '').length;
  const hasStoryImagesArray = Array.isArray(player.story_images) && player.story_images.length > 0;

  // Obtener array de imágenes
  let images = [];
  if (hasStoryImagesArray) {
    images = player.story_images;
  } else if (player.story_image) {
    images = [player.story_image];
  } else if (player.avatar) {
    images = [player.avatar];
  }

  // Asegurar que el índice actual sea válido
  const safeIndex = Math.min(currentImageIndex, Math.max(0, images.length - 1));

  const handleAddImage = (newImage) => {
    const latest = latestPlayerRef.current || player;
    const latestHasArr = Array.isArray(latest.story_images) && latest.story_images.length > 0;
    const latestImages = latestHasArr
      ? latest.story_images
      : (latest.story_image ? [latest.story_image] : (latest.avatar ? [latest.avatar] : []));
    const newImages = [...latestImages, newImage];
    // Evitar duplicar el avatar si era la única imagen
    if (latestImages.length === 1 && latestImages[0] === latest.avatar && !latest.story_image && !latestHasArr) {
      updatePlayer({ ...latest, story_images: [newImage] });
      setCurrentImageIndex(0);
    } else {
      updatePlayer({ ...latest, story_images: newImages });
      setCurrentImageIndex(newImages.length - 1); // Ir a la nueva imagen
    }
  };

  const handleRemoveImage = (indexToRemove) => {
    // Si solo hay una imagen y es el story_image original, lo borramos
    if (images.length === 1 && player.story_image && !hasStoryImagesArray) {
      handleChange('story_image', null);
      setCurrentImageIndex(0);
      return;
    }
    
    // Si es el avatar, no podemos borrarlo desde aquí directamente a menos que sea story_images
    if (images.length === 1 && images[0] === player.avatar && !hasStoryImagesArray) {
      return; // No hacer nada, el avatar se cambia en la principal
    }

    const newImages = images.filter((_, idx) => idx !== indexToRemove);
    updatePlayer({
      ...player,
      story_images: newImages,
      ...(newImages.length === 0 ? { story_image: null } : {})
    });
    if (currentImageIndex >= newImages.length) {
      setCurrentImageIndex(Math.max(0, newImages.length - 1));
    }
  };

  // Formatear texto a HTML con soporte completo para saltos de línea
  const formatStoryHtml = (unsafe) => {
    if (!unsafe) return '';
    return (unsafe || '')
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;")
      .replace(/\n/g, "<br/>");
  };

  const extractStoryText = (el) => {
    if (!el) return '';
    const html = el.innerHTML || '';
    return html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/div><div>/gi, '\n')
      .replace(/<div>/gi, '\n')
      .replace(/<\/div>/gi, '')
      .replace(/<p>/gi, '')
      .replace(/<\/p>/gi, '\n')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&amp;/g, '&');
  };

  const commitHistoria = (text) => {
    if (storyInputTimerRef.current) {
      clearTimeout(storyInputTimerRef.current);
      storyInputTimerRef.current = null;
    }
    isStoryDirtyRef.current = false;
    const latestPlayer = latestPlayerRef.current;
    if (latestPlayer && text !== (latestPlayer.historia || '')) {
      latestUpdatePlayerRef.current({ ...latestPlayer, historia: text });
    }
  };

  useEffect(() => {
    if (editorRef.current && document.activeElement !== editorRef.current) {
      const targetHtml = formatStoryHtml(player.historia);
      if (editorRef.current.innerHTML !== targetHtml) {
        editorRef.current.innerHTML = targetHtml;
      }
    }
  }, [player.id, player.historia]);

  useEffect(() => {
    const editorEl = editorRef.current;
    return () => {
      if (storyInputTimerRef.current) {
        clearTimeout(storyInputTimerRef.current);
        storyInputTimerRef.current = null;
      }
      if (isStoryDirtyRef.current && editorEl) {
        commitHistoria(extractStoryText(editorEl));
      }
    };
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.execCommand('insertLineBreak');
    }
  };

  const handleInput = (e) => {
    if (isForeignProfile) return;
    isStoryDirtyRef.current = true;
    const targetEl = e.currentTarget;
    if (storyInputTimerRef.current) {
      clearTimeout(storyInputTimerRef.current);
    }
    storyInputTimerRef.current = setTimeout(() => {
      commitHistoria(extractStoryText(targetEl));
    }, 400);
  };

  const handleBlur = (e) => {
    if (isForeignProfile) return;
    commitHistoria(extractStoryText(e.currentTarget));
  };

  const renderTextareaSection = (sectionTitle, fields) => (
    <div>
      <h4 className={`text-[11px] font-bold uppercase tracking-widest mb-2.5 ${tConf.accentText}`}>
        {sectionTitle}
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {fields.map((field) => (
          <div key={field.key} className="flex flex-col">
            <label className="text-[11px] font-bold uppercase tracking-wider opacity-75 mb-1">
              {field.label}
            </label>
            <LocalTextarea
              rows={2}
              value={storyDetails[field.key] || ''}
              onChange={(e) => handleDetailChange(field.key, e.target.value)}
              readOnly={Boolean(isForeignProfile)}
              placeholder={isForeignProfile ? '—' : field.placeholder}
              className={`w-full px-2.5 py-1.5 text-sm rounded-lg border resize-y focus:outline-none focus:ring-1 custom-scrollbar ${tConf.inputBgClass} ${isForeignProfile ? 'cursor-default opacity-85' : ''}`}
            />
          </div>
        ))}
      </div>
    </div>
  );

  // Removed stickers logic from here as it's now handled by StickerLayer in CharacterSheet.jsx

  return (
    <div className={`mt-6 p-6 md:p-10 rounded-xl border backdrop-blur-sm min-h-[600px] w-full relative ${bgClass}`}>
      <style>{`
        .story-editor:empty:before {
          content: attr(data-placeholder);
          color: inherit;
          opacity: 0.4;
          pointer-events: none;
          font-style: italic;
        }
      `}</style>

      {/* Desplegable de detalles biográficos y de rol (solo visible en Historia) */}
      <div className={`mb-6 rounded-xl border transition-colors ${tConf.panelClass} ${tConf.accentBorderSubtle}`}>
        <button
          type="button"
          onClick={() => setIsDetailsOpen((prev) => !prev)}
          aria-expanded={isDetailsOpen}
          className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer focus:outline-none hover:opacity-90 transition-opacity"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className={`text-sm font-bold uppercase tracking-wider font-serif ${tConf.accentText}`}>
              Detalles del Personaje
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${tConf.accentSoftBg}`}>
              {filledCount} / {ALL_DETAIL_KEYS.length}
            </span>
            {['alineamiento', 'edad', 'signo'].map((summaryKey) => {
              const val = String(storyDetails[summaryKey] || '').trim();
              if (!val) return null;
              return (
                <span
                  key={summaryKey}
                  className={`text-[11px] px-2 py-0.5 rounded border truncate max-w-[180px] ${tConf.subPanelClass} ${tConf.accentBorderSubtle}`}
                >
                  {val}
                </span>
              );
            })}
          </div>
          <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 ${tConf.accentText}`}>
            {isDetailsOpen ? '▲ Ocultar' : '▼ Ver detalles'}
          </span>
        </button>

        {isDetailsOpen && (
          <div className={`p-4 md:p-5 border-t space-y-5 rounded-b-xl ${tConf.accentBorderSubtle} ${tConf.subPanelClass}`}>
            <div>
              <h4 className={`text-[11px] font-bold uppercase tracking-widest mb-2.5 ${tConf.accentText}`}>
                Datos Físicos y Personales
              </h4>
              <datalist id={`alignments-list-${player.id || 'default'}`}>
                {DND_ALIGNMENTS.map((align) => (
                  <option key={align} value={align} />
                ))}
              </datalist>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {PHYSICAL_PERSONAL_FIELDS.map((field) => (
                  <div
                    key={field.key}
                    className={`flex flex-col ${field.key === 'alineamiento' ? 'col-span-2 sm:col-span-2 md:col-span-2' : ''}`}
                  >
                    <label className="text-[11px] font-bold uppercase tracking-wider opacity-75 mb-1">
                      {field.label}
                    </label>
                    <LocalInput
                      type="text"
                      list={field.useAlignmentList && !isForeignProfile ? `alignments-list-${player.id || 'default'}` : undefined}
                      value={storyDetails[field.key] || ''}
                      onChange={(e) => handleDetailChange(field.key, e.target.value)}
                      readOnly={Boolean(isForeignProfile)}
                      placeholder={isForeignProfile ? '—' : field.placeholder}
                      className={`w-full px-2.5 py-1.5 text-sm rounded-lg border focus:outline-none focus:ring-1 ${tConf.inputBgClass} ${isForeignProfile ? 'cursor-default opacity-85' : ''}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {renderTextareaSection('Rasgos de Rol (D&D)', ROLEPLAY_TRAIT_FIELDS)}
            {renderTextareaSection('Psicología, Gustos y Aspiraciones', PSYCHOLOGY_ASPIRATION_FIELDS)}
          </div>
        )}
      </div>

      {/* Columna Izquierda: Foto (Flotada) con Carrusel */}
      <div className={`float-left w-[45%] md:w-[35%] max-w-[320px] ${images.length === 0 ? 'aspect-[3/4]' : ''} mr-8 mb-6 rounded-lg overflow-hidden border-2 group pointer-events-auto relative ${tBorder} ${isLightTheme ? 'bg-white/50' : 'bg-black/40'} shadow-[0_4px_20px_rgba(0,0,0,0.3)] z-10`}>
        
        {images.length > 0 ? (
          <div className="relative w-full flex items-center justify-center bg-black/80">
            <img src={images[safeIndex]} alt={`Imagen ${safeIndex + 1}`} className="w-full h-auto block" />
            
            {/* Controles del Carrusel */}
            {images.length > 1 && (
              <>
                <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1)); }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/50 text-white rounded-full hover:bg-black/80 z-30 transition-colors"
                >
                  &#10094;
                </button>
                <button 
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0)); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/50 text-white rounded-full hover:bg-black/80 z-30 transition-colors"
                >
                  &#10095;
                </button>
                
                {/* Dots */}
                <div className="absolute bottom-3 left-0 w-full flex justify-center gap-1.5 z-30">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setCurrentImageIndex(idx); }}
                      className={`w-2 h-2 rounded-full transition-colors shadow-sm ${idx === safeIndex ? 'bg-white' : 'bg-white/40 hover:bg-white/70'}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-4xl font-bold opacity-30 absolute inset-0">
            <span>👤</span>
            <span className="text-xs mt-2 font-normal text-center px-4 uppercase tracking-widest">Foto</span>
          </div>
        )}
        
        {!isForeignProfile && (
        <>
          <div className="absolute inset-0 bg-black/60 hidden group-hover:flex flex-col items-center justify-center pointer-events-none transition-all z-20">
            <span className="text-white text-xs font-bold text-center px-4 drop-shadow-md mb-2">Añadir o eliminar foto</span>
            
            <div className="flex gap-2 pointer-events-auto">
              <label className="text-[10px] text-white bg-blue-600/80 hover:bg-blue-500 uppercase tracking-widest font-bold px-3 py-1.5 rounded transition-colors cursor-pointer">
                + Añadir
                <LocalInput 
                  type="file" 
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (file) {
                      try {
                        const url = await compressAndUploadImage(file, { maxWidth: 1280, maxHeight: 1280, quality: 0.85, prefix: `${player.id}_story` });
                        handleAddImage(url);
                      } catch (err) {
                        console.error("Error subiendo foto de historia:", err);
                      }
                    }
                    e.target.value = null; // reset
                  }}
                  className="hidden"
                />
              </label>

              {images.length > 0 && !(images.length === 1 && images[0] === player.avatar && !player.story_image && !hasStoryImagesArray) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(safeIndex);
                  }}
                  className="text-[10px] text-white bg-red-600/80 hover:bg-red-500 uppercase tracking-widest font-bold px-3 py-1.5 rounded transition-colors cursor-pointer"
                >
                  Quitar Actual
                </button>
              )}
            </div>
          </div>
        </>
        )}
      </div>

      {/* TEXTO: Historia (Se envuelve alrededor de la foto) */}
      <div
        ref={editorRef}
        contentEditable={!isForeignProfile}
        suppressContentEditableWarning={true}
        onKeyDown={handleKeyDown}
        onPaste={(e) => {
          e.preventDefault();
          const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
          document.execCommand('insertText', false, text);
        }}
        onInput={handleInput}
        onBlur={handleBlur}
        data-placeholder="Escribe aquí el trasfondo, los orígenes y la historia de tu personaje..."
        className={`story-editor min-h-[500px] focus:outline-none text-base md:text-lg leading-relaxed whitespace-pre-wrap pt-1 relative z-0 ${isLightTheme ? 'text-black/90' : 'text-neutral-100'}`}
        style={{
          backgroundImage: isLightTheme
            ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(0,0,0,0.05) 32px)'
            : 'repeating-linear-gradient(transparent, transparent 31px, rgba(255,255,255,0.05) 32px)',
          backgroundAttachment: 'local',
          lineHeight: '32px'
        }}
      />

      {/* Clear both to ensure container wraps the float */}
      <div className="clear-both"></div>
    </div>
  );
}
