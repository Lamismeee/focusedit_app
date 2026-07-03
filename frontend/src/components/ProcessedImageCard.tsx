import { Download, Expand, ImageOff, Sparkles } from 'lucide-react';
import type { ProcessedImage } from '../types/image';
import EmptyState from './EmptyState';
import GlassButton from './GlassButton';
import GlassCard from './GlassCard';
import LoadingOverlay from './LoadingOverlay';

interface ProcessedImageCardProps {
  image: ProcessedImage | null;
  isProcessing: boolean;
  onPreview: () => void;
  onDownload: () => void;
}

export default function ProcessedImageCard({ image, isProcessing, onPreview, onDownload }: ProcessedImageCardProps) {
  return (
    <GlassCard className="relative p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="section-icon"><Sparkles size={20} /></span>
        <div><h2 className="section-title">Processed image</h2><p className="section-subtitle">Your edit appears here</p></div>
      </div>
      <div className="relative min-h-64">
        {isProcessing && <LoadingOverlay label="Processing image..." />}
        {!image ? (
          <EmptyState icon={ImageOff} title="No result yet" description="Apply a tool to preview the processed image." />
        ) : (
          <div>
            <div className="relative grid min-h-64 place-items-center overflow-hidden rounded-2xl border border-white/10 bg-slate-950/45 p-2">
              <img src={image.resultUrl} alt={`Result: ${image.operation}`} className="max-h-[520px] max-w-full rounded-xl object-contain" />
              <span className="absolute left-4 top-4 rounded-full border border-emerald-300/20 bg-emerald-950/70 px-3 py-1.5 text-[11px] font-medium text-emerald-200 backdrop-blur-xl">{image.operation}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <GlassButton icon={Expand} onClick={onPreview}>View Larger</GlassButton>
              <GlassButton icon={Download} variant="primary" onClick={onDownload}>Download</GlassButton>
            </div>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
