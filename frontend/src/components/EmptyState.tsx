import type { LucideIcon } from 'lucide-react';

export default function EmptyState({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-white/10 bg-slate-950/25 p-8 text-center">
      <div>
        <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/5 text-slate-400"><Icon size={24} /></span>
        <h3 className="font-medium text-slate-100">{title}</h3>
        <p className="mt-2 text-sm text-slate-400">{description}</p>
      </div>
    </div>
  );
}
