import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LocalTextarea } from './SharedInputs';
import { resolveItemImageUrl } from '../utils/imageUtils';
import { getTheme } from '../utils/themeConfig';
import { cleanHtmlText } from '../utils/textUtils';

const DescriptionModal = ({ isOpen, onClose, title, description, image, onChange, isReadOnly, theme }) => {
  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tConf = getTheme(theme);
  const isLight = tConf.isLight;

  return createPortal(
    <div 
      className="fixed inset-0 z-[99999] bg-black/75 flex justify-center items-center backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-3xl h-[70vh] flex flex-col rounded-2xl border-2 ${tConf.modalClass} ${tConf.accentBorder} shadow-xl animate-in zoom-in-95 duration-200 overflow-hidden`}
        onClick={e => e.stopPropagation()}
      >
        <div className={`flex justify-between items-center px-6 py-4 border-b ${tConf.accentBorderSubtle} ${tConf.panelClass}`}>
          <h2 className={`text-2xl font-bold font-serif ${tConf.accentText} flex items-center gap-3`}>
            📝 {title}
          </h2>
          <button 
            onClick={onClose} 
            className="transition-opacity opacity-65 hover:opacity-100 text-3xl leading-none focus:outline-none w-10 h-10 rounded-full flex items-center justify-center"
          >
            ×
          </button>
        </div>
        
        <div className="flex-1 overflow-hidden p-6 flex flex-col">
          {image && (
            <div className="w-full flex justify-center mb-6 shrink-0">
              <img 
                src={resolveItemImageUrl(image)} 
                alt={title} 
                className={`max-h-64 object-contain rounded-lg border shadow-sm ${tConf.accentBorderSubtle}`} 
              />
            </div>
          )}
          {isReadOnly ? (
            <div className={`flex-1 overflow-y-auto custom-scrollbar p-6 rounded-xl text-base leading-relaxed whitespace-pre-wrap border ${tConf.subPanelClass}`}>
              {cleanHtmlText(description) || <span className="italic opacity-50">Sin descripción...</span>}
            </div>
          ) : (
            <LocalTextarea
              value={description || ''}
              onChange={(e) => onChange?.(e.target.value)}
              placeholder="Escribe aquí la descripción detallada del objeto o conjuro..."
              className={`w-full flex-1 p-6 rounded-xl border text-base resize-none focus:outline-none focus:ring-2 custom-scrollbar leading-[32px] ${tConf.inputBgClass}`}
              style={{
                backgroundImage: isLight
                  ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(0,0,0,0.05) 32px)'
                  : 'repeating-linear-gradient(transparent, transparent 31px, rgba(255,255,255,0.05) 32px)',
                backgroundAttachment: 'local'
              }}
            />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DescriptionModal;
