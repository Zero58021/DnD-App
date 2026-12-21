import React, { useEffect, useRef } from 'react';
import StickerLayer from './StickerLayer';
import { getTheme } from '../utils/themeConfig';

const formatNotesHtml = (unsafe) => {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br/>');
};

const extractNotesText = (el) => {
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

export default function NotesModal({ isOpen, onClose, title, content, onSave, theme, isReadOnly, tBorder, tText, stickers, onUpdateStickers }) {
  const editorRef = useRef(null);
  const isDirtyRef = useRef(false);
  const inputTimerRef = useRef(null);
  const latestContentRef = useRef(content || '');
  const latestOnSaveRef = useRef(onSave);

  useEffect(() => {
    latestContentRef.current = content || '';
    latestOnSaveRef.current = onSave;
  }, [content, onSave]);

  const commitContent = (text) => {
    if (inputTimerRef.current) {
      clearTimeout(inputTimerRef.current);
      inputTimerRef.current = null;
    }
    isDirtyRef.current = false;
    if (text !== latestContentRef.current && typeof latestOnSaveRef.current === 'function') {
      latestOnSaveRef.current(text);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    if (editorRef.current && document.activeElement !== editorRef.current) {
      const targetHtml = formatNotesHtml(content);
      if (editorRef.current.innerHTML !== targetHtml) {
        editorRef.current.innerHTML = targetHtml;
      }
    }
  }, [isOpen, content, title]);

  useEffect(() => {
    const el = editorRef.current;
    return () => {
      if (inputTimerRef.current) {
        clearTimeout(inputTimerRef.current);
        inputTimerRef.current = null;
      }
      if (isDirtyRef.current && el) {
        const text = extractNotesText(el);
        isDirtyRef.current = false;
        if (text !== latestContentRef.current && typeof latestOnSaveRef.current === 'function') {
          latestOnSaveRef.current(text);
        }
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const tConf = getTheme(theme);
  const isLightTheme = tConf.isLight;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.execCommand('insertLineBreak');
    }
  };

  const handleInput = (e) => {
    if (isReadOnly) return;
    isDirtyRef.current = true;
    const targetEl = e.currentTarget;
    if (inputTimerRef.current) {
      clearTimeout(inputTimerRef.current);
    }
    inputTimerRef.current = setTimeout(() => {
      commitContent(extractNotesText(targetEl));
    }, 400);
  };

  const handleBlur = (e) => {
    if (isReadOnly) return;
    commitContent(extractNotesText(e.currentTarget));
  };

  const handleClose = () => {
    if (!isReadOnly && isDirtyRef.current && editorRef.current) {
      commitContent(extractNotesText(editorRef.current));
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className={`relative w-full max-w-4xl max-h-[90vh] h-[80vh] flex flex-col rounded-xl border-2 ${tBorder || tConf.accentBorder} shadow-xl ${tConf.modalClass} overflow-hidden`}>
        {/* Header */}
        <div className={`flex justify-between items-center p-4 border-b ${tConf.accentBorderSubtle} ${tConf.panelClass}`}>
          <h2 className={`text-xl font-bold font-serif uppercase tracking-widest ${tText || tConf.accentText}`}>{title}</h2>
          <button
            onClick={handleClose}
            className={`w-8 h-8 flex items-center justify-center rounded-full border transition-opacity opacity-75 hover:opacity-100 ${tConf.subPanelClass}`}
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="relative min-h-full p-6 md:p-10">
            <style>{`
              .notes-editor:empty:before {
                content: attr(data-placeholder);
                color: inherit;
                opacity: 0.4;
                pointer-events: none;
                font-style: italic;
              }
            `}</style>

            <div
              ref={editorRef}
              contentEditable={!isReadOnly}
              suppressContentEditableWarning={true}
              onKeyDown={handleKeyDown}
              onPaste={(e) => {
                e.preventDefault();
                const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
                document.execCommand('insertText', false, text);
              }}
              onInput={handleInput}
              onBlur={handleBlur}
              data-placeholder={isReadOnly ? "No hay notas escritas." : "Escribe tus notas aquí..."}
              className={`notes-editor min-h-full focus:outline-none text-base md:text-lg leading-relaxed whitespace-pre-wrap relative z-10 ${isReadOnly ? 'pointer-events-none' : ''}`}
              style={{
                backgroundImage: isLightTheme
                  ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(0,0,0,0.05) 32px)'
                  : 'repeating-linear-gradient(transparent, transparent 31px, rgba(255,255,255,0.05) 32px)',
                backgroundAttachment: 'local',
                lineHeight: '32px'
              }}
            />

            <StickerLayer stickers={stickers} onUpdate={onUpdateStickers} menuClass="top-4 right-4" isReadOnly={isReadOnly} />
          </div>
        </div>
      </div>
    </div>
  );
}
