import React from 'react';

export default function DeviceSelectorScreen({ onSelectDevice }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-neutral-950 text-white p-6 relative overflow-y-auto overflow-x-hidden font-sans">
      {/* Background decoration */}
      <div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500 rounded-full blur-[100px]"></div>
      </div>

      <div className="z-10 bg-neutral-900/80 backdrop-blur-md p-8 md:p-12 rounded-2xl border border-neutral-700 shadow-2xl max-w-2xl w-full text-center">
        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-amber-600 mb-6 font-serif">
          Selecciona tu Dispositivo
        </h1>
        <p className="text-neutral-400 text-lg mb-12">
          Elige desde dónde estás jugando para adaptar la interfaz a tu pantalla y ofrecerte la mejor experiencia posible.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            onClick={() => onSelectDevice('pc')}
            className="group relative flex flex-col items-center justify-center p-8 bg-black/40 hover:bg-amber-900/20 border border-neutral-700 hover:border-amber-500/50 rounded-xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(245,158,11,0.15)]"
          >
            <div className="w-20 h-20 flex items-center justify-center rounded-full bg-neutral-800 group-hover:bg-amber-900/40 text-4xl mb-4 transition-colors">
              💻
            </div>
            <h2 className="text-2xl font-bold text-white group-hover:text-amber-400 transition-colors mb-2">Ordenador / PC</h2>
            <p className="text-neutral-500 text-sm">Interfaz expandida con vista simultánea de lista y ficha.</p>
          </button>

          <button
            onClick={() => onSelectDevice('mobile')}
            className="group relative flex flex-col items-center justify-center p-8 bg-black/40 hover:bg-indigo-900/20 border border-neutral-700 hover:border-indigo-500/50 rounded-xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(99,102,241,0.15)]"
          >
            <div className="w-20 h-20 flex items-center justify-center rounded-full bg-neutral-800 group-hover:bg-indigo-900/40 text-4xl mb-4 transition-colors">
              📱
            </div>
            <h2 className="text-2xl font-bold text-white group-hover:text-indigo-400 transition-colors mb-2">Dispositivo Móvil</h2>
            <p className="text-neutral-500 text-sm">Interfaz compacta y optimizada para pantallas táctiles.</p>
          </button>
        </div>
      </div>
    </div>
  );
}
