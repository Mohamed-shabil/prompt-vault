import { ToastProvider } from '@/components/ToastProvider';
import { VaultPage } from '@/pages/VaultPage';

export function App() {
  return (
    <ToastProvider>
      <VaultPage />
    </ToastProvider>
  );
}
