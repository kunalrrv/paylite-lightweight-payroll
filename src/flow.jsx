import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import FlowDiagram from './components/FlowDiagram';
import './flow.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FlowDiagram />
  </StrictMode>,
);
