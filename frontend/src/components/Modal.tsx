import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import GlassButton from './GlassButton';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  onClose: () => void;
  onConfirm?: () => void;
}

export default function Modal({
  open,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = 'Huỷ',
  confirmVariant = 'primary',
  onClose,
  onConfirm,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">FocusEdit</p>
            <h2 id="modal-title" className="text-xl font-semibold text-white">{title}</h2>
          </div>
          <button className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white" onClick={onClose} aria-label="Đóng hộp thoại">
            <X size={18} />
          </button>
        </div>
        {description && <p className="mt-3 text-sm leading-6 text-slate-300">{description}</p>}
        {children && <div className="mt-5">{children}</div>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {onConfirm ? (
            <>
              <GlassButton onClick={onClose}>{cancelLabel}</GlassButton>
              <GlassButton variant={confirmVariant} onClick={onConfirm}>{confirmLabel || 'Xác nhận'}</GlassButton>
            </>
          ) : (
            <GlassButton variant="primary" onClick={onClose}>{confirmLabel || 'Đã hiểu'}</GlassButton>
          )}
        </div>
      </div>
    </div>
  );
}
