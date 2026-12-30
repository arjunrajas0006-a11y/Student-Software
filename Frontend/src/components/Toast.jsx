import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(onClose, toast.type === 'error' ? 8000 : 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onClose]);
  if (!toast) return null;
  const Icon = toast.type === 'error' ? AlertCircle : CheckCircle2;
  return <div className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`} role="status">
    <Icon size={18} /><span>{toast.message}</span><button className="icon-button" onClick={onClose} aria-label="Close notification"><X size={16} /></button>
  </div>;
}
