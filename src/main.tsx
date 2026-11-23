import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ReservationProvider } from './context/ReservationContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ReservationProvider>
    <App />
  </ReservationProvider>
);