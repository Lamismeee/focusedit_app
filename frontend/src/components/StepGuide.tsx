import { Check, Download, MousePointer2, Sparkles, Upload } from 'lucide-react';

const steps = [
  { label: 'Tải ảnh lên', icon: Upload },
  { label: 'Chọn vùng', icon: MousePointer2 },
  { label: 'Áp dụng công cụ', icon: Sparkles },
  { label: 'Tải kết quả', icon: Download },
];

export default function StepGuide({ activeStep }: { activeStep: number }) {
  return (
    <nav aria-label="Tiến trình chỉnh sửa" className="glass-card p-3 sm:p-4">
      <ol className="grid grid-cols-4 gap-2">
        {steps.map(({ label, icon: Icon }, index) => {
          const number = index + 1;
          const complete = number < activeStep;
          const active = number === activeStep;
          return (
            <li key={label} className="relative flex min-w-0 flex-col items-center gap-2 text-center">
              {index > 0 && <span className={`absolute right-1/2 top-5 -z-0 hidden h-px w-full sm:block ${number <= activeStep ? 'bg-cyan-300/60' : 'bg-white/10'}`} />}
              <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-xl border transition ${active ? 'border-cyan-200/60 bg-cyan-300/20 text-cyan-100 shadow-glow' : complete ? 'border-emerald-300/40 bg-emerald-300/15 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-500'}`}>
                {complete ? <Check size={18} /> : <Icon size={18} />}
              </span>
              <span className={`truncate text-[10px] font-medium sm:text-xs ${active ? 'text-white' : complete ? 'text-slate-300' : 'text-slate-500'}`}>{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
