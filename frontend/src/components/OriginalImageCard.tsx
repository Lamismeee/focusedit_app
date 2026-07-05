import { Expand, Image as ImageIcon, MousePointer2 } from 'lucide-react';
import type { SelectedRegion, UploadedImage } from '../types/image';
import EmptyState from './EmptyState';
import GlassButton from './GlassButton';
import GlassCard from './GlassCard';
import ImageCropSelector from './ImageCropSelector';

interface OriginalImageCardProps {
  image: UploadedImage | null;
  selectedRegion: SelectedRegion | null;
  onRegionChange: (region: SelectedRegion) => void;
  onFullscreen: () => void;
}

export default function OriginalImageCard({ image, selectedRegion, onRegionChange, onFullscreen }: OriginalImageCardProps) {
  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="section-icon"><ImageIcon size={20} /></span>
          <div><h2 className="section-title">Ảnh gốc</h2><p className="section-subtitle">Chọn một vùng hình chữ nhật</p></div>
        </div>
        {image && (
          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-[11px] text-cyan-200"><MousePointer2 size={12} />Kéo để chọn</span>
            <GlassButton className="!min-h-8 !px-3 !py-1 !text-xs" variant="ghost" icon={Expand} onClick={onFullscreen}>Fullscreen</GlassButton>
          </div>
        )}
      </div>
      {!image ? (
        <EmptyState icon={ImageIcon} title="Chưa có ảnh nào được tải lên" description="Tải ảnh lên để bắt đầu chỉnh sửa" />
      ) : (
        <>
          <ImageCropSelector key={image.filename} imageUrl={image.imageUrl} selectedRegion={selectedRegion} onRegionChange={onRegionChange} />
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2"><MousePointer2 size={13} />Nhấn và kéo để chọn một vùng</span>
            <GlassButton className="!min-h-8 !px-3 !py-1 !text-xs sm:hidden" variant="ghost" icon={Expand} onClick={onFullscreen}>Fullscreen</GlassButton>
          </div>
        </>
      )}
    </GlassCard>
  );
}
