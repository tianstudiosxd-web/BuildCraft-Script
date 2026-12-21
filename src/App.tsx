import { useCallback, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginHome } from './components/LoginHome';
import { ToolsMenu } from './components/ToolsMenu';
import { BuilderWorkspace } from './components/BuilderWorkspace';
import { JsonUiWorkspace } from './components/JsonUiWorkspace';

type ViewMode = 'home' | 'tools' | 'workspace' | 'json-ui';

const SHOW_FPS_KEY = 'bedrockcraft_show_fps_v2';
const SHOW_GRID_KEY = 'bedrockcraft_show_grid_v1';

function readInitialShowFps(): boolean {
  try {
    const raw = window.localStorage.getItem(SHOW_FPS_KEY);
    if (raw === null) return false;
    return raw === 'true';
  } catch {
    return false;
  }
}

function readInitialShowGrid(): boolean {
  try {
    const raw = window.localStorage.getItem(SHOW_GRID_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [showFps, setShowFps] = useState<boolean>(readInitialShowFps);
  const [showGrid, setShowGrid] = useState<boolean>(readInitialShowGrid);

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

  const toggleShowGrid = useCallback(() => {
    setShowGrid((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SHOW_GRID_KEY, String(next));
      } catch {
        // Ignore storage errors gracefully
      }
      return next;
    });
  }, []);

  return (
    <ErrorBoundary>
      {view === 'home' ? (
        <LoginHome onOpenApp={() => setView('tools')} />
      ) : view === 'tools' ? (
        <ToolsMenu
          onSelectBuildToScript={() => setView('workspace')}
          onSelectJsonUiBuilder={() => setView('json-ui')}
          onBackHome={() => setView('home')}
        />
      ) : view === 'json-ui' ? (
        <JsonUiWorkspace onBackToTools={() => setView('tools')} />
      ) : (
        <BuilderWorkspace
          onBackHome={() => setView('tools')}
          showFps={showFps}
          onToggleShowFps={toggleShowFps}
          showGrid={showGrid}
          onToggleShowGrid={toggleShowGrid}
        />
      )}
    </ErrorBoundary>
  );
}
