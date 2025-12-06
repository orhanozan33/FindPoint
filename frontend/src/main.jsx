import React from 'react';
import ReactDOM from 'react-dom/client';
import AppRouter from './AppRouter';
import { LanguageProvider } from './contexts/LanguageContext';
import './index.css';

// Eruda - Mobil konsol (sadece mobil cihazlarda veya development modunda)
if (typeof window !== 'undefined') {
  // Mobil cihaz kontrolü veya development modu
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const isDevelopment = import.meta.env.DEV || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isMobile || isDevelopment) {
    import('eruda').then((eruda) => {
      eruda.default.init();
      console.log('Eruda initialized for mobile debugging');
    }).catch((err) => {
      console.error('Eruda initialization error:', err);
    });
  }
}

// Hata yakalama
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

try {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <LanguageProvider>
      <AppRouter />
      </LanguageProvider>
    </React.StrictMode>,
  );
} catch (error) {
  console.error('React render error:', error);
  document.getElementById('root').innerHTML = `
    <div style="padding: 20px; font-family: Arial;">
      <h1>Hata Oluştu</h1>
      <p>${error.message}</p>
      <pre>${error.stack}</pre>
    </div>
  `;
}
