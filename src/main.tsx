import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { useGovernanceStore } from '@/store/useGovernanceStore';

document.documentElement.classList.toggle('dark', useGovernanceStore.getState().theme === 'dark');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
