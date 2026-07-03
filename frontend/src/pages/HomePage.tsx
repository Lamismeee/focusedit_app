import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { blurBackground, blurRegion, getApiErrorMessage, sharpenRegion, uploadImage } from '../api/imageApi';
import ErrorAlert from '../components/ErrorAlert';
import Footer from '../components/Footer';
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
      setToast({ type: 'success', message: 'Image uploaded successfully' });
    } catch (uploadError) {
      const message = getApiErrorMessage(uploadError, 'Invalid image file');
      setError(message);
      setToast({ type: 'error', message });
    } finally {
      setIsUploading(false);
    }
  };

  const handleInvalidFile = (message: string) => {
    setError(message);
    setToast({ type: 'error', message: 'Invalid image file' });
  };

  const askForTool = (tool: ToolType) => {
    if (!uploadedImage) {
      setToast({ type: 'error', message: 'Please upload an image first' });
      return;
    }
    if (!selectedRegion) {
      setToast({ type: 'error', message: 'Please select a region before processing' });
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
      const processor = tool === 'blur' ? blurRegion : tool === 'sharpen' ? sharpenRegion : blurBackground;
      const result = await processor(payload);
      setProcessedImage(result);
      setToast({ type: 'success', message: 'Image processed successfully' });
    } catch (processingError) {
      const message = getApiErrorMessage(processingError, 'Something went wrong while processing the image');
      setError(message);
      setToast({ type: 'error', message: 'Something went wrong while processing the image' });
    } finally {
      setIsProcessing(false);
      setProcessingTool(null);
    }
  };

  const handleDownload = async () => {
    if (!processedImage) return;
    setToast({ type: 'info', message: 'Preparing download...' });
    try {
      await downloadImage(processedImage.resultUrl, processedImage.resultFilename);
      setToast({ type: 'success', message: 'Result downloaded successfully' });
    } catch {
      setToast({ type: 'error', message: 'Unable to download the processed image' });
    }
  };

  const resetResult = () => {
    setProcessedImage(null);
    setSelectedRegion(null);
    setError(null);
    closeModal();
    setToast({ type: 'info', message: 'Image reset to original' });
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
            <OriginalImageCard image={uploadedImage} selectedRegion={selectedRegion} onRegionChange={(region) => { setSelectedRegion(region); setProcessedImage(null); setError(null); }} />
            <SelectedRegionInfoCard region={selectedRegion} onClear={() => setActiveModal('clear')} />
          </div>
          <ProcessedImageCard image={processedImage} isProcessing={isProcessing} onPreview={() => setActiveModal('preview')} onDownload={handleDownload} />
        </div>
        <ProcessingToolsCard disabled={!uploadedImage || !selectedRegion || isProcessing} processingTool={processingTool} onTool={askForTool} />
        <ResultActionsCard hasImage={Boolean(uploadedImage)} hasResult={Boolean(processedImage)} onDownload={handleDownload} onReset={() => setActiveModal('reset')} onAnother={() => setActiveModal('another')} />
      </main>
      <Footer />
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}

      <Modal open={activeModal === 'help'} title="How to use FocusEdit" onClose={closeModal} confirmLabel="Got it">
        <ol className="space-y-3">
          {['Upload an image from your computer.', 'Drag on the image to select a rectangular region.', 'Choose Blur, Sharpen, or Blur Background.', 'Preview the processed image.', 'Download the final result.'].map((text, index) => (
            <li key={text} className="flex items-center gap-3 text-sm text-slate-300"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-cyan-300/10 text-xs font-semibold text-cyan-200">{index + 1}</span>{text}</li>
          ))}
        </ol>
      </Modal>
      <Modal open={activeModal === 'reset'} title="Reset image?" description="This will clear the processed result and return to the original image." confirmLabel="Reset Image" onClose={closeModal} onConfirm={resetResult} />
      <Modal open={activeModal === 'remove'} title="Remove uploaded image?" description="This action will remove the current image and clear all results." confirmLabel="Remove Image" confirmVariant="danger" onClose={closeModal} onConfirm={clearEverything} />
      <Modal open={activeModal === 'clear'} title="Clear selected region?" description="You can select another region after clearing this one." confirmLabel="Clear" onClose={closeModal} onConfirm={clearSelection} />
      <Modal open={activeModal === 'blur'} title="Blur selected area?" description="Only the selected region will be blurred. The rest of the image will remain unchanged." confirmLabel="Apply Blur" onClose={closeModal} onConfirm={() => processImage('blur')} />
      <Modal open={activeModal === 'sharpen'} title="Sharpen selected area?" description="The selected region will become clearer and sharper while the rest of the image stays unchanged." confirmLabel="Apply Sharpen" onClose={closeModal} onConfirm={() => processImage('sharpen')} />
      <Modal open={activeModal === 'background'} title="Blur background?" description="The selected region will stay clear, while the surrounding background will be blurred." confirmLabel="Apply Background Blur" onClose={closeModal} onConfirm={() => processImage('background')} />
      <Modal open={activeModal === 'another'} title="Start with another image?" description="This will remove the current image, selected region, and processed result." confirmLabel="Start New" confirmVariant="danger" onClose={closeModal} onConfirm={clearEverything} />
      <Modal open={activeModal === 'preview'} title="Processed Image Preview" cancelLabel="Close" confirmLabel="Download Result" onClose={closeModal} onConfirm={handleDownload}>
        {processedImage ? <img src={processedImage.resultUrl} alt="Large processed preview" className="max-h-[65vh] w-full rounded-2xl border border-white/10 bg-slate-950/40 object-contain" /> : <div className="grid min-h-48 place-items-center text-slate-400"><ImageIcon size={32} /></div>}
      </Modal>
    </LiquidBackground>
  );
}
