import type { ReactNode } from 'react';

export default function LiquidBackground({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,#0e749055,transparent_36%),radial-gradient(circle_at_bottom_right,#6d28d955,transparent_38%),linear-gradient(145deg,#020617_0%,#0f172a_50%,#172554_100%)]" />
      <div className="liquid-blob -left-28 -top-28 h-96 w-96 bg-cyan-400/25" />
      <div className="liquid-blob -bottom-32 -right-28 h-[30rem] w-[30rem] bg-violet-500/25 [animation-delay:-5s]" />
      <div className="liquid-blob left-[45%] top-[38%] h-80 w-80 bg-blue-500/20 [animation-delay:-9s]" />
      <div className="noise-overlay pointer-events-none fixed inset-0 opacity-[0.035]" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
