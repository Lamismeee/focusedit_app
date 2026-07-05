import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { blurBackground, blurRegion, getApiErrorMessage, mosaicRegion, sharpenRegion, uploadImage } from '../api/imageApi';
import ErrorAlert from '../components/ErrorAlert';
import Footer from '../components/Footer';
import FullscreenImageModal from '../components/FullscreenImageModal';
import GlassHeader from '../components/GlassHeader';
import ImageUploaderCard from '../components/ImageUploaderCard';
import LiquidBackground from '../components/LiquidBackground';
import Modal from '../components/Modal';
import OriginalImageCard from '../components/OriginalImageCard';
import ProcessedImageCard from '../components/ProcessedImageCard';
import ProcessingToolsCard from '../components/ProcessingToolsCard';
import ResultActionsCard from '../components/ResultActionsCard';
import SelectedRegionInfoCard from '../components/SelectedRegionInfoCard';
import StepGuide from '../components/StepGuide';
import Toast from '../components/Toast';
import type { ModalType, ProcessedImage, SelectedRegion, ToastState, ToolType, UploadedImage } from '../types/image';
import { downloadImage } from '../utils/download';

export default function HomePage() {
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<SelectedRegion | null>(null);
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingTool, setProcessingTool] = useState<ToolType | null>(null);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const closeModal = useCallback(() => setActiveModal(null), []);
  const activeStep = useMemo(() => {
    if (!uploadedImage) return 1;
    if (!selectedRegion) return 2;
    if (!processedImage) return 3;
    return 4;
  }, [uploadedImage, selectedRegion, processedImage]);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    setError(null);
    try {
      const response = await uploadImage(file);
      setUploadedImage({ ...response, originalName: file.name, size: file.size });
      setSelectedRegion(null);
      setProcessedImage(null);
      setToast({ type: 'success', message: 'Tải ảnh lên thành công' });
    } catch (uploadError) {
      const message = getApiErrorMessage(uploadError, 'File ảnh không hợp lệ');
      setError(message);
      setToast({ type: 'error', message });
    } finally {
      setIsUploading(false);
    }
  };

  const handleInvalidFile = (message: string) => {
    setError(message);
    setToast({ type: 'error', message: 'File ảnh không hợp lệ' });
  };

  const askForTool = (tool: ToolType) => {
    if (!uploadedImage) {
      setToast({ type: 'error', message: 'Vui lòng tải ảnh lên trước' });
      return;
    }
    if (!selectedRegion) {
      setToast({ type: 'error', message: 'Vui lòng chọn một vùng trước khi xử lý' });
      return;
    }
    setActiveModal(tool);
  };

  const processImage = async (tool: ToolType) => {
    closeModal();
    if (!uploadedImage || !selectedRegion) return;
    setIsProcessing(true);
    setProcessingTool(tool);
    setError(null);
    const payload = { filename: uploadedImage.filename, ...selectedRegion };
    try {
      const processor =
        tool === 'blur'
          ? blurRegion
          : tool === 'sharpen'
            ? sharpenRegion
            : tool === 'mosaic'
              ? mosaicRegion
              : blurBackground;
      const result = await processor(payload);
      setProcessedImage(result);
      setToast({ type: 'success', message: 'Xử lý ảnh thành công' });
    } catch (processingError) {
      const message = getApiErrorMessage(processingError, 'Đã xảy ra lỗi khi xử lý ảnh');
      setError(message);
      setToast({ type: 'error', message: 'Đã xảy ra lỗi khi xử lý ảnh' });
    } finally {
      setIsProcessing(false);
      setProcessingTool(null);
    }
  };

  const handleDownload = async () => {
    if (!processedImage) return;
    setToast({ type: 'info', message: 'Đang chuẩn bị tải xuống...' });
    try {
      await downloadImage(processedImage.resultUrl, processedImage.resultFilename);
      setToast({ type: 'success', message: 'Tải kết quả xuống thành công' });
    } catch {
      setToast({ type: 'error', message: 'Không thể tải ảnh đã xử lý xuống' });
    }
  };

  const resetResult = () => {
    setProcessedImage(null);
    setSelectedRegion(null);
    setError(null);
    closeModal();
    setToast({ type: 'info', message: 'Đã đặt lại về ảnh gốc' });
  };

  const clearEverything = () => {
    setUploadedImage(null);
    setSelectedRegion(null);
    setProcessedImage(null);
    setError(null);
    closeModal();
  };

  const clearSelection = () => {
    setSelectedRegion(null);
    setProcessedImage(null);
    closeModal();
  };

  return (
    <LiquidBackground>
      <GlassHeader hasImage={Boolean(uploadedImage)} hasResult={Boolean(processedImage)} onHelp={() => setActiveModal('help')} onReset={() => setActiveModal('reset')} onDownload={handleDownload} />
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <StepGuide activeStep={activeStep} />
        {error && <ErrorAlert message={error} />}
        <ImageUploaderCard image={uploadedImage} isUploading={isUploading} onUpload={handleUpload} onRemove={() => setActiveModal('remove')} onInvalid={handleInvalidFile} />
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div>
            <OriginalImageCard image={uploadedImage} selectedRegion={selectedRegion} onFullscreen={() => setActiveModal('originalFullscreen')} onRegionChange={(region) => { setSelectedRegion(region); setProcessedImage(null); setError(null); }} />
            <SelectedRegionInfoCard region={selectedRegion} onClear={() => setActiveModal('clear')} />
          </div>
          <ProcessedImageCard image={processedImage} isProcessing={isProcessing} onPreview={() => setActiveModal('processedFullscreen')} onDownload={handleDownload} />
        </div>
        <ProcessingToolsCard disabled={!uploadedImage || !selectedRegion || isProcessing} processingTool={processingTool} onTool={askForTool} />
        <ResultActionsCard hasImage={Boolean(uploadedImage)} hasResult={Boolean(processedImage)} onDownload={handleDownload} onReset={() => setActiveModal('reset')} onAnother={() => setActiveModal('another')} />
      </main>
      <Footer />
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}

      <Modal open={activeModal === 'help'} title="Cách sử dụng FocusEdit" onClose={closeModal} confirmLabel="Đã hiểu">
        <ol className="space-y-3">
          {['Tải ảnh lên từ máy tính của bạn.', 'Kéo trên ảnh để chọn một vùng hình chữ nhật.', 'Chọn Blur (làm mờ), Sharpen (làm nét) hoặc Blur Background (làm mờ nền).', 'Xem trước ảnh đã xử lý.', 'Tải xuống kết quả cuối cùng.'].map((text, index) => (
            <li key={text} className="flex items-center gap-3 text-sm text-slate-300"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-cyan-300/10 text-xs font-semibold text-cyan-200">{index + 1}</span>{text}</li>
          ))}
        </ol>
      </Modal>
      <Modal open={activeModal === 'reset'} title="Đặt lại ảnh?" description="Thao tác này sẽ xoá kết quả đã xử lý và quay về ảnh gốc." confirmLabel="Đặt lại ảnh" onClose={closeModal} onConfirm={resetResult} />
      <Modal open={activeModal === 'remove'} title="Xoá ảnh đã tải lên?" description="Thao tác này sẽ xoá ảnh hiện tại và toàn bộ kết quả liên quan." confirmLabel="Xoá ảnh" confirmVariant="danger" onClose={closeModal} onConfirm={clearEverything} />
      <Modal open={activeModal === 'clear'} title="Xoá vùng đã chọn?" description="Bạn có thể chọn vùng khác sau khi xoá vùng này." confirmLabel="Xoá" onClose={closeModal} onConfirm={clearSelection} />
      <Modal open={activeModal === 'blur'} title="Làm mờ vùng đã chọn?" description="Chỉ vùng đã chọn sẽ bị làm mờ. Phần còn lại của ảnh sẽ giữ nguyên." confirmLabel="Áp dụng làm mờ" onClose={closeModal} onConfirm={() => processImage('blur')} />
      <Modal open={activeModal === 'sharpen'} title="Làm nét vùng đã chọn?" description="Vùng đã chọn sẽ rõ nét hơn trong khi phần còn lại của ảnh giữ nguyên." confirmLabel="Áp dụng làm nét" onClose={closeModal} onConfirm={() => processImage('sharpen')} />
      <Modal open={activeModal === 'mosaic'} title="Mosaic vùng đã chọn?" description="Chỉ vùng đã chọn sẽ được chuyển thành các ô pixel. Phần còn lại của ảnh giữ nguyên." confirmLabel="Áp dụng mosaic" onClose={closeModal} onConfirm={() => processImage('mosaic')} />
      <Modal open={activeModal === 'background'} title="Làm mờ nền?" description="Vùng đã chọn sẽ giữ rõ nét, trong khi phần nền xung quanh sẽ bị làm mờ." confirmLabel="Áp dụng làm mờ nền" onClose={closeModal} onConfirm={() => processImage('background')} />
      <Modal open={activeModal === 'another'} title="Bắt đầu với ảnh khác?" description="Thao tác này sẽ xoá ảnh hiện tại, vùng đã chọn và kết quả đã xử lý." confirmLabel="Bắt đầu mới" confirmVariant="danger" onClose={closeModal} onConfirm={clearEverything} />
      <Modal open={activeModal === 'preview'} title="Xem trước ảnh đã xử lý" cancelLabel="Đóng" confirmLabel="Tải kết quả" onClose={closeModal} onConfirm={handleDownload}>
        {processedImage ? <img src={processedImage.resultUrl} alt="Xem trước ảnh đã xử lý cỡ lớn" className="max-h-[65vh] w-full rounded-2xl border border-white/10 bg-slate-950/40 object-contain" /> : <div className="grid min-h-48 place-items-center text-slate-400"><ImageIcon size={32} /></div>}
      </Modal>
      <FullscreenImageModal open={activeModal === 'originalFullscreen'} imageUrl={uploadedImage?.imageUrl} alt="Ảnh gốc toàn màn hình" onClose={closeModal} />
      <FullscreenImageModal open={activeModal === 'processedFullscreen'} imageUrl={processedImage?.resultUrl} alt="Ảnh đã xử lý toàn màn hình" onClose={closeModal} onDownload={handleDownload} />
    </LiquidBackground>
  );
}
