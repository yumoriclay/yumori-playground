import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useApp, type Toast } from '../context/AppContext';
import { ArtIcon } from '../assets/art/art';

function ToastItem({ toast }: { toast: Toast }) {
  const { dropToast } = useApp();
  useEffect(() => {
    const id = window.setTimeout(() => dropToast(toast.id), toast.kind === 'badge' ? 3800 : 2400);
    return () => window.clearTimeout(id);
  }, [toast, dropToast]);
  return (
    <motion.div
      layout
      className={`toast toast-${toast.kind}`}
      initial={{ y: -40, opacity: 0, scale: 0.8 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: -30, opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      onClick={() => dropToast(toast.id)}
      role="status"
    >
      {toast.art && (
        <span className="toast-art">
          <ArtIcon id={toast.art} size={36} />
        </span>
      )}
      <span className="toast-text">
        <strong>{toast.text}</strong>
        {toast.sub && <span>{toast.sub}</span>}
      </span>
    </motion.div>
  );
}

export default function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
