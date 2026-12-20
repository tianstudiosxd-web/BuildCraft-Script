import { useCallback, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginHome } from './components/LoginHome';
import { BuilderWorkspace } from './components/BuilderWorkspace';

type ViewMode = 'home' | 'workspace';

const SHOW_FPS_KEY = 'bedrockcraft_show_fps_v2';

function readInitialShowFps(): boolean {
  try {
    const raw = window.localStorage.getItem(SHOW_FPS_KEY);
    if (raw === null) return false;
    return raw === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [showFps, setShowFps] = useState<boolean>(readInitialShowFps);

  const toggleShowFps = useCallback(() => {
    setShowFps((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SHOW_FPS_KEY, String(next));
      } catch {
        // Ignore storage errors gracefully
      }
      return next;
    });
  }, []);

  return (
    <ErrorBoundary>
      {view === 'home' ? (
        <LoginHome onOpenApp={() => setView('workspace')} />
      ) : (
        <BuilderWorkspace
          onBackHome={() => setView('home')}
          showFps={showFps}
          onToggleShowFps={toggleShowFps}
        />
      )}
    </ErrorBoundary>
  );
}
