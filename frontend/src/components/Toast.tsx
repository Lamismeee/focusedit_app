import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastState } from '../types/image';

export default function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;
  const color = toast.type === 'success' ? 'text-emerald-300' : toast.type === 'error' ? 'text-rose-300' : 'text-cyan-300';
  return (
    <div className="fixed bottom-5 right-5 z-[70] flex max-w-[calc(100vw-2.5rem)] animate-toast items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/90 px-4 py-3 shadow-glass backdrop-blur-2xl" role="status">
      <Icon className={color} size={20} />
      <p className="text-sm text-slate-100">{toast.message}</p>
      <button className="ml-2 text-slate-500 hover:text-white" onClick={onClose} aria-label="Dismiss notification"><X size={16} /></button>
    </div>
  );
}
