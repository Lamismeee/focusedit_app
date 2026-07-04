import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Camera, CircleDot, Download, RefreshCw, Square, X } from 'lucide-react';
import type { BlazeFaceModel } from '@tensorflow-models/blazeface';
import GlassButton from './GlassButton';

interface WebcamCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

type Effect = 'none' | 'blur' | 'sharpen' | 'background';
type Target = 'manual' | 'face';

interface PixelRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface RoiPercent {
  x: number;
  y: number;
  width: number;
  height: number;
}

const BLUR_PX = 18;
const FACE_DETECT_INTERVAL_MS = 150;
const SHARPEN_KERNEL = [0, -1, 0, -1, 5, -1, 0, -1, 0];

const EFFECT_LABELS: Record<Effect, string> = {
  none: 'Off',
  blur: 'Blur',
  sharpen: 'Sharpen',
  background: 'Blur Background',
};

const TARGET_LABELS: Record<Target, string> = {
  manual: 'Manual selection',
  face: 'Follow face (portrait)',
};

function toPixelRegion(roi: RoiPercent, canvas: HTMLCanvasElement): PixelRegion {
  return {
    x: roi.x * canvas.width,
    y: roi.y * canvas.height,
    width: roi.width * canvas.width,
    height: roi.height * canvas.height,
  };
}

function sharpenRegion(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, region: PixelRegion) {
  const x = Math.max(0, Math.floor(region.x));
  const y = Math.max(0, Math.floor(region.y));
  const width = Math.min(canvas.width - x, Math.ceil(region.width));
  const height = Math.min(canvas.height - y, Math.ceil(region.height));
  if (width <= 2 || height <= 2) return;

  const imageData = ctx.getImageData(x, y, width, height);
  const src = imageData.data;
  const out = new Uint8ClampedArray(src.length);

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      for (let channel = 0; channel < 3; channel++) {
        let sum = 0;
        let k = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const sx = Math.min(width - 1, Math.max(0, px + kx));
            const sy = Math.min(height - 1, Math.max(0, py + ky));
            sum += src[(sy * width + sx) * 4 + channel] * SHARPEN_KERNEL[k];
            k++;
          }
        }
        out[(py * width + px) * 4 + channel] = sum;
      }
      out[(py * width + px) * 4 + 3] = src[(py * width + px) * 4 + 3];
    }
  }

  imageData.data.set(out);
  ctx.putImageData(imageData, x, y);
}

function applyEffect(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  effect: Effect,
  region: PixelRegion,
) {
  const { x: rx, y: ry, width: rw, height: rh } = region;
  if (effect === 'blur') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    ctx.filter = `blur(${BLUR_PX}px)`;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  } else if (effect === 'background') {
    ctx.save();
    ctx.filter = `blur(${BLUR_PX}px)`;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';
    ctx.drawImage(video, rx, ry, rw, rh, rx, ry, rw, rh);
    ctx.restore();
  } else if (effect === 'sharpen') {
    sharpenRegion(ctx, canvas, region);
  }
}

export default function WebcamCaptureModal({ open, onClose, onCapture }: WebcamCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const detectTimeoutRef = useRef<number>(0);
  const modelRef = useRef<BlazeFaceModel | null>(null);
  const faceBoxRef = useRef<PixelRegion | null>(null);
  const roiRef = useRef<RoiPercent | null>(null);
  const effectRef = useRef<Effect>('none');
  const targetRef = useRef<Target>('manual');
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [isStarting, setIsStarting] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [effect, setEffect] = useState<Effect>('none');
  const [target, setTarget] = useState<Target>('manual');
  const [roi, setRoi] = useState<RoiPercent | null>(null);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<{ url: string; size: number } | null>(null);

  useEffect(() => {
    effectRef.current = effect;
  }, [effect]);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  useEffect(() => {
    roiRef.current = roi;
  }, [roi]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
  }, []);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    window.clearTimeout(detectTimeoutRef.current);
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

        const currentEffect = effectRef.current;
        if (currentEffect !== 'none') {
          const region =
            targetRef.current === 'face'
              ? faceBoxRef.current
              : roiRef.current && roiRef.current.width > 0.01 && roiRef.current.height > 0.01
                ? toPixelRegion(roiRef.current, canvas)
                : null;
          if (region && region.width > 4 && region.height > 4) {
            applyEffect(ctx, video, canvas, currentEffect, region);
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(drawFrame);
  }, []);

  const runFaceDetectionLoop = useCallback(async () => {
    const model = modelRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (model && video && canvas && video.readyState >= 2 && targetRef.current === 'face' && effectRef.current !== 'none') {
      try {
        const predictions = await model.estimateFaces(video, false);
        if (predictions.length > 0) {
          const [x1, y1] = predictions[0].topLeft as [number, number];
          const [x2, y2] = predictions[0].bottomRight as [number, number];
          const faceWidth = x2 - x1;
          const faceHeight = y2 - y1;
          const padX = faceWidth * 0.35;
          const padY = faceHeight * 0.5;
          const x = Math.max(0, x1 - padX);
          const y = Math.max(0, y1 - padY * 1.4);
          faceBoxRef.current = {
            x,
            y,
            width: Math.min(canvas.width - x, faceWidth + padX * 2),
            height: Math.min(canvas.height - y, faceHeight + padY * 2.4),
          };
          setFaceDetected(true);
        } else {
          faceBoxRef.current = null;
          setFaceDetected(false);
        }
      } catch {
        // Ignore transient detection failures (e.g. frame not ready yet).
      }
    } else {
      faceBoxRef.current = null;
    }
    detectTimeoutRef.current = window.setTimeout(runFaceDetectionLoop, FACE_DETECT_INTERVAL_MS);
  }, []);

  const loadFaceModel = useCallback(async () => {
    if (modelRef.current || isModelLoading) return;
    setModelError(null);
    setIsModelLoading(true);
    try {
      await import('@tensorflow/tfjs');
      const blazeface = await import('@tensorflow-models/blazeface');
      modelRef.current = await blazeface.load();
    } catch (err) {
      setModelError(err instanceof Error ? err.message : 'Could not load the face-tracking model.');
    } finally {
      setIsModelLoading(false);
    }
  }, [isModelLoading]);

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
      detectTimeoutRef.current = window.setTimeout(runFaceDetectionLoop, FACE_DETECT_INTERVAL_MS);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Unable to access the webcam.');
    } finally {
      setIsStarting(false);
    }
  }, [drawFrame, runFaceDetectionLoop]);

  useEffect(() => {
    if (open) {
      setRoi(null);
      setEffect('none');
      setTarget('manual');
      setFaceDetected(false);
      startCamera();
    } else {
      stopRecording();
      stopCamera();
      setRecordedVideo((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return null;
      });
    }
    return () => {
      stopRecording();
      stopCamera();
    };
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
    if (effect === 'none' || target !== 'manual') return;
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

  const handleSelectTarget = (nextTarget: Target) => {
    setTarget(nextTarget);
    if (nextTarget === 'face') {
      setRoi(null);
      void loadFaceModel();
    }
  };

  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas || !isReady || isRecording) return;
    if (recordedVideo) {
      URL.revokeObjectURL(recordedVideo.url);
      setRecordedVideo(null);
    }
    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    recordedChunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) recordedChunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      setRecordedVideo({ url: URL.createObjectURL(blob), size: blob.size });
    };
    recorder.start();
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
  };

  const handleDownloadRecording = () => {
    if (!recordedVideo) return;
    const link = document.createElement('a');
    link.href = recordedVideo.url;
    link.download = `focusedit_webcam_${Date.now()}.webm`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (!open) return null;

  const showManualHint = effect !== 'none' && target === 'manual' && !roi;
  const showFaceStatus = effect !== 'none' && target === 'face';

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
          Take a photo or record a video directly from your camera. Preview blur or sharpen in real time, optionally tracking your face automatically as you move.
        </p>

        <div className="relative mt-5 min-h-[240px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50">
          <video ref={videoRef} className="hidden" muted playsInline />
          <canvas
            ref={canvasRef}
            className={`block w-full ${effect !== 'none' && target === 'manual' ? 'cursor-crosshair' : ''}`}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
          />
          {isRecording && (
            <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-500/20 px-3 py-1 text-xs font-medium text-rose-100">
              <CircleDot size={13} className="animate-pulse text-rose-300" /> Recording
            </div>
          )}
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
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Effect:</span>
          {(Object.keys(EFFECT_LABELS) as Effect[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setEffect(mode);
                if (mode === 'none') setRoi(null);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                effect === mode
                  ? 'border-cyan-300/40 bg-cyan-300/15 text-cyan-100'
                  : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
              }`}
            >
              {EFFECT_LABELS[mode]}
            </button>
          ))}
        </div>

        {effect !== 'none' && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Apply to:</span>
            {(Object.keys(TARGET_LABELS) as Target[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleSelectTarget(option)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  target === option
                    ? 'border-violet-300/40 bg-violet-400/15 text-violet-100'
                    : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                }`}
              >
                {TARGET_LABELS[option]}
              </button>
            ))}
            {showManualHint && <span className="text-xs text-slate-400">Drag on the preview to select a region.</span>}
            {showFaceStatus && isModelLoading && <span className="text-xs text-slate-400">Loading face-tracking model...</span>}
            {showFaceStatus && modelError && <span className="text-xs text-rose-300">{modelError}</span>}
            {showFaceStatus && !isModelLoading && !modelError && (
              <span className={`text-xs ${faceDetected ? 'text-emerald-300' : 'text-slate-400'}`}>
                {faceDetected ? 'Tracking your face' : 'No face detected — center your face in the frame'}
              </span>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {!isRecording ? (
              <GlassButton icon={CircleDot} onClick={startRecording} disabled={!isReady}>Start Recording</GlassButton>
            ) : (
              <GlassButton icon={Square} variant="danger" onClick={stopRecording}>Stop Recording</GlassButton>
            )}
            {recordedVideo && !isRecording && (
              <GlassButton icon={Download} onClick={handleDownloadRecording}>
                Download Video ({formatBytes(recordedVideo.size)})
              </GlassButton>
            )}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <GlassButton onClick={onClose}>Cancel</GlassButton>
            <GlassButton icon={Camera} variant="primary" onClick={handleCapture} disabled={!isReady}>
              Capture Photo
            </GlassButton>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
