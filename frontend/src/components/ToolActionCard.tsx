import { LoaderCircle, type LucideIcon } from 'lucide-react';

interface ToolActionCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
  accent: 'cyan' | 'violet' | 'amber' | 'blue';
}

export default function ToolActionCard({ icon: Icon, title, description, disabled, loading, onClick, accent }: ToolActionCardProps) {
  const accents = {
    cyan: 'from-cyan-300/20 to-blue-400/10 text-cyan-200 group-hover:border-cyan-300/40',
    violet: 'from-violet-300/20 to-fuchsia-400/10 text-violet-200 group-hover:border-violet-300/40',
    amber: 'from-amber-300/20 to-orange-400/10 text-amber-200 group-hover:border-amber-300/40',
    blue: 'from-blue-300/20 to-cyan-400/10 text-blue-200 group-hover:border-blue-300/40',
  };
  return (
    <button className="group flex min-h-40 w-full flex-col items-start rounded-2xl border border-white/10 bg-white/5 p-5 text-left transition hover:-translate-y-0.5 hover:bg-white/[0.08] hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none" disabled={disabled} onClick={onClick}>
      <span className={`grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-gradient-to-br ${accents[accent]}`}>
        {loading ? <LoaderCircle size={21} className="animate-spin" /> : <Icon size={21} />}
      </span>
      <h3 className="mt-4 text-sm font-semibold text-white">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
    </button>
  );
}
