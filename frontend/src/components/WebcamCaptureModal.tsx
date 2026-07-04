import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Camera, RefreshCw, X } from 'lucide-react';
import GlassButton from './GlassButton';

interface WebcamCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

type LiveMode = 'none' | 'blur' | 'background';

interface RoiPercent {
  x: number;
  y: number;
  width: number;
  height: number;
}

const BLUR_PX = 18;
const LIVE_MODE_LABELS: Record<LiveMode, string> = {
  none: 'Off',
  blur: 'Blur Selected',
  background: 'Blur Background',
};

export default function WebcamCaptureModal({ open, onClose, onCapture }: WebcamCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const roiRef = useRef<RoiPercent | null>(null);
  const liveModeRef = useRef<LiveMode>('none');
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [isStarting, setIsStarting] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [liveMode, setLiveMode] = useState<LiveMode>('none');
  const [roi, setRoi] = useState<RoiPercent | null>(null);

  useEffect(() => {
    liveModeRef.current = liveMode;
  }, [liveMode]);

  useEffect(() => {
    roiRef.current = roi;
  }, [roi]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsReady(false);
  }, []);

  const drawFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState >= 2) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.filter = 'none';
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const mode = liveModeRef.current;
        const region = roiRef.current;
        if (mode !== 'none' && region && region.width > 0.01 && region.height > 0.01) {
          const rx = region.x * canvas.width;
          const ry = region.y * canvas.height;
          const rw = region.width * canvas.width;
          const rh = region.height * canvas.height;

          if (mode === 'blur') {
            ctx.save();
            ctx.beginPath();
            ctx.rect(rx, ry, rw, rh);
            ctx.clip();
            ctx.filter = `blur(${BLUR_PX}px)`;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            ctx.restore();
          } else {
            ctx.save();
            ctx.filter = `blur(${BLUR_PX}px)`;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            ctx.filter = 'none';
            ctx.drawImage(video, rx, ry, rw, rh, rx, ry, rw, rh);
            ctx.restore();
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(drawFrame);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setIsStarting(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('This browser does not support webcam access.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsReady(true);
      rafRef.current = requestAnimationFrame(drawFrame);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Unable to access the webcam.');
    } finally {
      setIsStarting(false);
    }
  }, [drawFrame]);

  useEffect(() => {
    if (open) {
      setRoi(null);
      setLiveMode('none');
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pointFromEvent = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
    return { x, y };
  };

  const handlePointerDown = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (liveMode === 'none') return;
    dragStartRef.current = pointFromEvent(event);
    setRoi(null);
  };

  const handlePointerMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current) return;
    const current = pointFromEvent(event);
    const start = dragStartRef.current;
    setRoi({
      x: Math.min(start.x, current.x),
      y: Math.min(start.y, current.y),
      width: Math.abs(current.x - start.x),
      height: Math.abs(current.y - start.y),
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleCapture = () => {
    const canvas = canvasRef.current;
    if (!canvas || !isReady) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `webcam_${Date.now()}.png`, { type: 'image/png' });
      onCapture(file);
    }, 'image/png');
  };

  if (!open) return null;

  return createPortal(
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal-panel max-w-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="webcam-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">FocusEdit</p>
            <h2 id="webcam-title" className="text-xl font-semibold text-white">Capture from Webcam</h2>
          </div>
          <button
            className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            onClick={onClose}
            aria-label="Close webcam"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-300">
          Take a photo directly from your camera. Turn on live blur to preview blurring in real time before you capture, then keep editing with the usual tools after upload.
        </p>

        <div className="relative mt-5 min-h-[240px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50">
          <video ref={videoRef} className="hidden" muted playsInline />
          <canvas
            ref={canvasRef}
            className={`block w-full ${liveMode !== 'none' ? 'cursor-crosshair' : ''}`}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
          />
          {!isReady && (
            <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-slate-300">
              {isStarting ? 'Starting camera...' : cameraError || 'Camera preview will appear here.'}
            </div>
          )}
        </div>

        {cameraError && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
            <span>{cameraError}</span>
            <GlassButton icon={RefreshCw} onClick={startCamera}>Retry</GlassButton>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Live blur:</span>
          {(Object.keys(LIVE_MODE_LABELS) as LiveMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setLiveMode(mode);
                if (mode === 'none') setRoi(null);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                liveMode === mode
                  ? 'border-cyan-300/40 bg-cyan-300/15 text-cyan-100'
                  : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
              }`}
            >
              {LIVE_MODE_LABELS[mode]}
            </button>
          ))}
          {liveMode !== 'none' && !roi && <span className="text-xs text-slate-400">Drag on the preview to select a region.</span>}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <GlassButton onClick={onClose}>Cancel</GlassButton>
          <GlassButton icon={Camera} variant="primary" onClick={handleCapture} disabled={!isReady}>
            Capture Photo
          </GlassButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
