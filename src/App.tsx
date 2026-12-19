import { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginHome } from './components/LoginHome';
import { BuilderWorkspace } from './components/BuilderWorkspace';

type ViewMode = 'home' | 'workspace';

export default function App() {
  const [view, setView] = useState<ViewMode>('home');

  return (
    <ErrorBoundary>
      {view === 'home' ? (
        <LoginHome onOpenApp={() => setView('workspace')} />
      ) : (
        <BuilderWorkspace onBackHome={() => setView('home')} />
      )}
    </ErrorBoundary>
  );
}
