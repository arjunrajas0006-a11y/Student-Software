import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, children, onClose, wide = false }) {
  const panel = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    panel.current?.focus();
    document.body.classList.add('modal-open');
    return () => { document.body.classList.remove('modal-open'); before?.focus?.(); };
  }, []);
  const onKeyDown = (event) => {
    if (event.key === 'Escape') onClose();
    if (event.key !== 'Tab') return;
    const items = [...panel.current.querySelectorAll('button, input, select, textarea, a[href]')].filter((item) => !item.disabled && item.offsetParent);
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement === edge || document.activeElement === panel.current) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0])?.focus();
    }
  };
  return <div className="modal-backdrop">
    <section ref={panel} tabIndex={-1} onKeyDown={onKeyDown} className={`modal-panel ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button></div>
      {children}
    </section>
  </div>;
}
