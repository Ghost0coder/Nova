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

  const isCompactWorkspace = activePage === 'studio' || activePage === 'mixing';

  return (
    <div className="nova-app-shell">
      <TopNav />
      <main
        className={`mx-auto max-w-[1440px] px-4 sm:px-6 transition-[padding] duration-300 ${
          isCompactWorkspace ? 'pt-3.5 pb-16 sm:pt-4 md:pb-14' : 'pt-6 pb-32 sm:pt-8 md:pb-28'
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
