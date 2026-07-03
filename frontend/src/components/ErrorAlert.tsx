import { AlertTriangle } from 'lucide-react';

export default function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-rose-300/20 bg-rose-400/10 p-4 text-sm text-rose-100" role="alert">
      <AlertTriangle className="mt-0.5 shrink-0 text-rose-300" size={18} />
      <span>{message}</span>
    </div>
  );
}
