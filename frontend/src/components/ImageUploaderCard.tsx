import { useRef, useState, type DragEvent } from 'react';
import { Camera, FileImage, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import type { UploadedImage } from '../types/image';
import GlassButton from './GlassButton';
import GlassCard from './GlassCard';
import LoadingOverlay from './LoadingOverlay';
import WebcamCaptureModal from './WebcamCaptureModal';

interface ImageUploaderCardProps {
  image: UploadedImage | null;
  isUploading: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onInvalid: (message: string) => void;
}

const MAX_SIZE = 10 * 1024 * 1024;
const VALID_TYPES = ['image/jpeg', 'image/png'];

export default function ImageUploaderCard({ image, isUploading, onUpload, onRemove, onInvalid }: ImageUploaderCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isWebcamOpen, setIsWebcamOpen] = useState(false);

  const chooseFile = (file?: File) => {
    if (!file) return;
    if (!VALID_TYPES.includes(file.type)) {
      onInvalid('File ảnh không hợp lệ. Vui lòng chọn ảnh JPG, JPEG hoặc PNG.');
      return;
    }
    if (file.size > MAX_SIZE) {
      onInvalid('Ảnh phải nhỏ hơn hoặc bằng 10 MB.');
      return;
    }
    onUpload(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  };

  return (
    <GlassCard className="relative overflow-hidden p-5 sm:p-6">
      {isUploading && <LoadingOverlay label="Đang tải ảnh lên..." />}
      <div className="mb-5 flex items-center gap-3">
        <span className="section-icon"><ImagePlus size={20} /></span>
        <div>
          <h2 className="section-title">Tải ảnh lên</h2>
          <p className="section-subtitle">JPG hoặc PNG, tối đa 10 MB</p>
        </div>
      </div>
      <input
        ref={inputRef}
        className="hidden"
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={(event) => {
          chooseFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {!image ? (
        <div
          className={`group grid min-h-44 cursor-pointer place-items-center rounded-2xl border border-dashed p-6 text-center transition ${isDragging ? 'border-cyan-300/70 bg-cyan-300/10 shadow-glow' : 'border-white/15 bg-slate-950/25 hover:border-cyan-300/40 hover:bg-cyan-300/5'}`}
          onClick={() => inputRef.current?.click()}
          onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && inputRef.current?.click()}
        >
          <div>
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan-300/20 to-violet-400/20 text-cyan-200 transition group-hover:scale-105"><UploadCloud size={23} /></span>
            <p className="font-medium text-slate-100">Kéo thả ảnh vào đây</p>
            <p className="my-2 text-xs text-slate-500">hoặc</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <GlassButton variant="primary" icon={ImagePlus} type="button">Chọn ảnh</GlassButton>
              <GlassButton
                icon={Camera}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setIsWebcamOpen(true);
                }}
              >
                Dùng Webcam
              </GlassButton>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center">
          <img src={image.imageUrl} alt="Ảnh thu nhỏ đã tải lên" className="h-20 w-20 rounded-xl border border-white/10 object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-medium text-white"><FileImage size={16} className="text-cyan-300" /><span className="truncate">{image.originalName || image.filename}</span></div>
            <p className="mt-2 text-xs text-slate-400">{formatBytes(image.size || 0)} · Sẵn sàng chỉnh sửa</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <GlassButton icon={ImagePlus} onClick={() => inputRef.current?.click()}>Đổi ảnh</GlassButton>
            <GlassButton icon={Camera} onClick={() => setIsWebcamOpen(true)}>Webcam</GlassButton>
            <GlassButton icon={Trash2} variant="danger" onClick={onRemove}>Xoá</GlassButton>
          </div>
        </div>
      )}
      <WebcamCaptureModal
        open={isWebcamOpen}
        onClose={() => setIsWebcamOpen(false)}
        onCapture={(file) => {
          setIsWebcamOpen(false);
          onUpload(file);
        }}
      />
    </GlassCard>
  );
}

function formatBytes(bytes: number): string {
  if (!bytes) return 'Không rõ dung lượng';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
