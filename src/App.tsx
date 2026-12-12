import { lazy, Suspense, useEffect } from 'react';
import { DownloadOptionsModal } from './components/common/DownloadOptionsModal';
import { PlaylistModal } from './components/common/PlaylistModal';
import { BottomPlayer } from './components/layout/BottomPlayer';
import { FullScreenPlayer } from './components/layout/FullScreenPlayer';
import { TopNav } from './components/layout/TopNav';
import { TuneWaveProvider, useTuneWave } from './context/TuneWaveContext';
import { HomePage } from './pages/HomePage';

const LibraryPage = lazy(() =>
  import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage }))
);
const StudioPage = lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const MixingPage = lazy(() =>
  import('./pages/MixingPage').then((m) => ({ default: m.MixingPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

function NovaShell() {
  const { activePage } = useTuneWave();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activePage]);

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage />;
      case 'library':
        return <LibraryPage />;
      case 'studio':
        return <StudioPage />;
      case 'mixing':
        return <MixingPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <HomePage />;
    }
  };

  const isMixingWorkspace = activePage === 'mixing';

  return (
    <div className={isMixingWorkspace ? 'min-h-screen bg-[#0F1013] text-[#E5E7EB]' : 'nova-app-shell'}>
      {!isMixingWorkspace && <TopNav />}
      <main
        className={
          isMixingWorkspace
            ? 'w-full h-[calc(100vh-67px)] md:h-[calc(100vh-49px)] overflow-hidden p-0'
            : 'mx-auto max-w-[1440px] px-4 pt-6 pb-24 sm:px-6 sm:pt-8 md:pb-20'
        }
      >
        <Suspense
          fallback={
            <div className="flex min-h-[260px] items-center justify-center text-xs font-medium text-[#8EB2BE]">
              Loading workspace...
            </div>
          }
        >
          {renderPage()}
        </Suspense>
      </main>
      <BottomPlayer />
      <FullScreenPlayer />
      <DownloadOptionsModal />
      <PlaylistModal />
    </div>
  );
}

export function App() {
  return (
    <TuneWaveProvider>
      <NovaShell />
    </TuneWaveProvider>
  );
}

export default App;
