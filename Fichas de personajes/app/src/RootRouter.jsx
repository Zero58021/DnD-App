import { lazy, Suspense } from 'react';
import App from './App.jsx';

const DmMobileApp = lazy(() => import('./components/dmMobile/DmMobileApp.jsx'));

export default function RootRouter() {
  const isDmMobileRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/dm-mobile') ||
      new URLSearchParams(window.location.search).get('mode') === 'dm-mobile');

  if (!isDmMobileRoute) {
    return <App />;
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-950 text-amber-300 flex items-center justify-center font-semibold">
          Cargando DM Mobile...
        </div>
      }
    >
      <DmMobileApp />
    </Suspense>
  );
}
