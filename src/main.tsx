import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PlausErrorBoundary } from './components/PlausErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <PlausErrorBoundary>
    <App />
  </PlausErrorBoundary>
);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
