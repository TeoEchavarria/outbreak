import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { initBotId } from 'botid/client/core';

// Vercel BotID: clasifica el trafico de las rutas de escritura del ranking/comentarios (se omite en desarrollo)
initBotId({ protect: [{ path: '/api/run', method: 'POST' }, { path: '/api/feedback', method: 'POST' }, { path: '/api/nonce', method: 'GET' }] });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
