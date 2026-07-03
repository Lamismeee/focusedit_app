import { Focus, ScanLine, Waves } from 'lucide-react';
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
        <div><h2 className="section-title">Processing tools</h2><p className="section-subtitle">Pick one effect for the selected area</p></div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <ToolActionCard icon={Waves} title="Blur Selected Area" description="Soften details only inside your selection." accent="cyan" disabled={disabled} loading={processingTool === 'blur'} onClick={() => onTool('blur')} />
        <ToolActionCard icon={ScanLine} title="Sharpen Selected Area" description="Increase edge contrast inside your selection." accent="violet" disabled={disabled} loading={processingTool === 'sharpen'} onClick={() => onTool('sharpen')} />
        <ToolActionCard icon={Focus} title="Blur Background" description="Keep the selection clear and soften everything around it." accent="blue" disabled={disabled} loading={processingTool === 'background'} onClick={() => onTool('background')} />
      </div>
    </GlassCard>
  );
}
