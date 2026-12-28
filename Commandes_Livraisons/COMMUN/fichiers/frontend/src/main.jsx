import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import SprintApp from './sprint/SprintApp.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SprintApp />
  </StrictMode>
);