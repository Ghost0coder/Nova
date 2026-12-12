import { useEffect } from 'react';
import { DownloadOptionsModal } from './components/common/DownloadOptionsModal';
import { PlaylistModal } from './components/common/PlaylistModal';
import { BottomPlayer } from './components/layout/BottomPlayer';
import { FullScreenPlayer } from './components/layout/FullScreenPlayer';
import { TopNav } from './components/layout/TopNav';
import { TuneWaveProvider, useTuneWave } from './context/TuneWaveContext';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { MixingPage } from './pages/MixingPage';
import { ProfilePage } from './pages/ProfilePage';
import { StudioPage } from './pages/StudioPage';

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
    <div className="nova-app-shell">
      <TopNav />
      <main
        className={`mx-auto ${
          isMixingWorkspace
            ? 'w-full max-w-[1920px] px-2.5 pt-2.5 pb-16 sm:px-4 sm:pt-3 md:pb-16'
            : 'max-w-[1440px] px-4 pt-6 pb-24 sm:px-6 sm:pt-8 md:pb-20'
        }`}
      >
        {renderPage()}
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
