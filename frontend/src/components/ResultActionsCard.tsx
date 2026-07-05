import { Download, ImagePlus, RotateCcw } from 'lucide-react';
import GlassButton from './GlassButton';
import GlassCard from './GlassCard';

interface ResultActionsCardProps {
  hasImage: boolean;
  hasResult: boolean;
  onDownload: () => void;
  onReset: () => void;
  onAnother: () => void;
}

export default function ResultActionsCard({ hasImage, hasResult, onDownload, onReset, onAnother }: ResultActionsCardProps) {
  return (
    <GlassCard className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div><h2 className="section-title">Sẵn sàng khi bạn cần</h2><p className="section-subtitle mt-1">Tải kết quả xuống hoặc bắt đầu chỉnh sửa mới.</p></div>
      <div className="grid gap-2 sm:grid-cols-3">
        <GlassButton icon={Download} variant="primary" disabled={!hasResult} onClick={onDownload}>Tải kết quả</GlassButton>
        <GlassButton icon={RotateCcw} disabled={!hasImage} onClick={onReset}>Đặt lại ảnh</GlassButton>
        <GlassButton icon={ImagePlus} disabled={!hasImage} onClick={onAnother}>Xử lý ảnh khác</GlassButton>
      </div>
    </GlassCard>
  );
}
