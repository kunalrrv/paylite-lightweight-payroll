import React from 'react';
import { IconCheck } from './Icons';

export function ToastStack({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone || ''}`}>
          {t.tone === 'success' && <IconCheck size={15} />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
