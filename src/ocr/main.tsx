import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider } from '@/components/ToastProvider';
import { OcrPage } from '@/pages/OcrPage';
import '@/styles/global.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element not found.');
}

createRoot(container).render(
  <StrictMode>
    <ToastProvider>
      <OcrPage />
    </ToastProvider>
  </StrictMode>,
);
