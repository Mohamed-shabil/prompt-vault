import { useState } from 'react';
import { Modal } from './Modal';

interface ConfirmDeleteModalProps {
  promptTitle: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

/** Confirmation step before a destructive delete. */
export function ConfirmDeleteModal({
  promptTitle,
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  const [working, setWorking] = useState(false);

  async function handleConfirm() {
    setWorking(true);
    try {
      await onConfirm();
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal title="Delete prompt" onClose={onCancel}>
      <div className="confirm">
        <h2 className="confirm__title">Delete this prompt?</h2>
        <p className="confirm__text">
          “{promptTitle}” will be removed from your vault. This can’t be undone.
        </p>
        <div className="confirm__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onCancel}
            disabled={working}
          >
            Keep it
          </button>
          <button
            type="button"
            className="btn btn--solid-danger"
            onClick={handleConfirm}
            disabled={working}
          >
            {working ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
