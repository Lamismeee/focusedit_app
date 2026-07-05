import { Crop, Trash2 } from 'lucide-react';
import type { SelectedRegion } from '../types/image';
import GlassButton from './GlassButton';

const FIELD_LABELS: Record<string, string> = {
  x: 'X',
  y: 'Y',
  width: 'Chiều rộng',
  height: 'Chiều cao',
};

export default function SelectedRegionInfoCard({ region, onClear }: { region: SelectedRegion | null; onClear: () => void }) {
  return (
    <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/25 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-200"><Crop size={16} className="text-cyan-300" />Vùng đã chọn</p>
        {region && <GlassButton className="!px-3 !py-1.5 !text-xs" variant="ghost" icon={Trash2} onClick={onClear}>Xoá</GlassButton>}
      </div>
      {!region ? (
        <div><p className="text-sm text-slate-300">Chưa chọn vùng nào</p><p className="mt-1 text-xs text-slate-500">Chọn một vùng trên ảnh trước khi áp dụng công cụ.</p></div>
      ) : (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Object.entries(region).map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/5 bg-white/5 p-2.5">
              <dt className="text-[10px] uppercase tracking-wider text-slate-500">{FIELD_LABELS[label] ?? label}</dt>
              <dd className="mt-1 font-mono text-xs text-cyan-100">{value} px</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
