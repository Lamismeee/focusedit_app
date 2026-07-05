import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';
import GlassButton from './GlassButton';

interface FullscreenImageModalProps {
  open: boolean;
  imageUrl?: string;
  alt: string;
  onClose: () => void;
  onDownload?: () => void;
}

export default function FullscreenImageModal({ open, imageUrl, alt, onClose, onDownload }: FullscreenImageModalProps) {
  if (!open || !imageUrl) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-slate-950/95 p-3 sm:p-5" role="dialog" aria-modal="true">
      <div className="absolute right-3 top-3 z-10 flex gap-2 sm:right-5 sm:top-5">
        {onDownload && (
          <GlassButton icon={Download} variant="primary" onClick={onDownload}>
            Tải xuống
          </GlassButton>
        )}
        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/10 text-slate-200 transition hover:bg-white/15 hover:text-white"
          onClick={onClose}
          aria-label="Đóng toàn màn hình"
        >
          <X size={20} />
        </button>
      </div>

      <div className="h-full w-full overflow-auto pt-14">
        <div className="grid min-h-full place-items-center">
          <img src={imageUrl} alt={alt} className="max-h-[calc(100vh-6rem)] max-w-full object-contain" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
