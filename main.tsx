import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initPWAInstallListener } from './hooks/usePWAInstall';
import './index.css';

// Register global install prompt listener immediately before SplashScreen finishes
initPWAInstallListener();

createRoot(document.getElementById('root')!).render(<App />);
