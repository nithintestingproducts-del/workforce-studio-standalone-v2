import { StrictMode } from 'react';
import { ToastMessagesProvider } from '@freshworks/dew-components';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';

// The static deploy build (`npm run build:deploy`) uses hash URLs so it works from any folder with no server rewrite rules.
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;
import App from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <ToastMessagesProvider>
        <AppErrorBoundary><App /></AppErrorBoundary>
      </ToastMessagesProvider>
    </Router>
  </StrictMode>,
);
