import { Image as ImageIcon, MousePointer2 } from 'lucide-react';
import type { SelectedRegion, UploadedImage } from '../types/image';
import EmptyState from './EmptyState';
import GlassCard from './GlassCard';
import ImageCropSelector from './ImageCropSelector';

interface OriginalImageCardProps {
  image: UploadedImage | null;
  selectedRegion: SelectedRegion | null;
  onRegionChange: (region: SelectedRegion) => void;
}

export default function OriginalImageCard({ image, selectedRegion, onRegionChange }: OriginalImageCardProps) {
  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="section-icon"><ImageIcon size={20} /></span>
          <div><h2 className="section-title">Original image</h2><p className="section-subtitle">Choose a rectangular area</p></div>
        </div>
        {image && <span className="hidden items-center gap-1.5 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-[11px] text-cyan-200 sm:flex"><MousePointer2 size={12} />Drag to select</span>}
      </div>
      {!image ? (
        <EmptyState icon={ImageIcon} title="No image uploaded yet" description="Upload an image to start editing" />
      ) : (
        <>
          <ImageCropSelector key={image.filename} imageUrl={image.imageUrl} selectedRegion={selectedRegion} onRegionChange={onRegionChange} />
          <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-400"><MousePointer2 size={13} />Click and drag to select a region</p>
        </>
      )}
    </GlassCard>
  );
}
