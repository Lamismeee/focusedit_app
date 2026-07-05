import { Focus, Grid3X3, ScanLine, Waves } from 'lucide-react';
import type { ToolType } from '../types/image';
import GlassCard from './GlassCard';
import ToolActionCard from './ToolActionCard';

interface ProcessingToolsCardProps {
  disabled: boolean;
  processingTool: ToolType | null;
  onTool: (tool: ToolType) => void;
}

export default function ProcessingToolsCard({ disabled, processingTool, onTool }: ProcessingToolsCardProps) {
  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="section-icon"><Waves size={20} /></span>
        <div><h2 className="section-title">Công cụ xử lý</h2><p className="section-subtitle">Chọn một hiệu ứng cho vùng đã chọn</p></div>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <ToolActionCard icon={Waves} title="Làm mờ vùng chọn" description="Chỉ làm mềm chi tiết bên trong vùng đã chọn." accent="cyan" disabled={disabled} loading={processingTool === 'blur'} onClick={() => onTool('blur')} />
        <ToolActionCard icon={ScanLine} title="Làm nét vùng chọn" description="Tăng độ tương phản biên bên trong vùng đã chọn." accent="violet" disabled={disabled} loading={processingTool === 'sharpen'} onClick={() => onTool('sharpen')} />
        <ToolActionCard icon={Grid3X3} title="Mosaic vùng chọn" description="Tạo hiệu ứng ô pixel chỉ trong vùng đã chọn." accent="amber" disabled={disabled} loading={processingTool === 'mosaic'} onClick={() => onTool('mosaic')} />
        <ToolActionCard icon={Focus} title="Làm mờ nền" description="Giữ vùng chọn rõ nét và làm mờ toàn bộ phần xung quanh." accent="blue" disabled={disabled} loading={processingTool === 'background'} onClick={() => onTool('background')} />
      </div>
    </GlassCard>
  );
}
