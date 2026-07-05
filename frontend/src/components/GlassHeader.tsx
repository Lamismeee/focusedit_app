import { Aperture, Download, HelpCircle, RotateCcw } from 'lucide-react';
import GlassButton from './GlassButton';

interface GlassHeaderProps {
  hasImage: boolean;
  hasResult: boolean;
  onHelp: () => void;
  onReset: () => void;
  onDownload: () => void;
}

export default function GlassHeader({ hasImage, hasResult, onHelp, onReset, onDownload }: GlassHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/45 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl border border-cyan-300/30 bg-gradient-to-br from-cyan-400/25 to-violet-500/25 shadow-glow">
            <Aperture className="text-cyan-200" size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">FocusEdit</h1>
              <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200">Cục bộ</span>
            </div>
            <p className="text-xs text-slate-300 sm:text-sm">Công cụ làm mờ &amp; làm nét vùng chọn trong ảnh</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <GlassButton icon={HelpCircle} variant="ghost" onClick={onHelp}>Trợ giúp</GlassButton>
          <GlassButton icon={RotateCcw} variant="ghost" disabled={!hasImage} onClick={onReset}>Đặt lại</GlassButton>
          <GlassButton icon={Download} variant="primary" disabled={!hasResult} onClick={onDownload}>Tải xuống</GlassButton>
        </div>
      </div>
    </header>
  );
}
