import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Camera, CircleDot, Download, Expand, Minimize2, RefreshCw, Square, X } from 'lucide-react';
import type { BlazeFaceModel } from '@tensorflow-models/blazeface';
import GlassButton from './GlassButton';

interface WebcamCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

type Effect = 'none' | 'blur' | 'mosaic' | 'sharpen' | 'background';
type Target = 'manual' | 'face';
type MosaicStrength = 'low' | 'medium' | 'high';
type FacePadding = 'tight' | 'normal' | 'wide';
type MaskShape = 'rectangle' | 'ellipse';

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

interface TrackedFace {
  box: PixelRegion;
  velocity: PixelRegion;
  time: number;
}

interface ScratchCanvases {
  mosaicSample: HTMLCanvasElement;
  mosaicOutput: HTMLCanvasElement;
  effectBuffer: HTMLCanvasElement;
}

interface WebcamPerfStats {
  frames: number;
  renderTotalMs: number;
  effectTotalMs: number;
  detects: number;
  detectTotalMs: number;
  lastLogTime: number;
}

const BLUR_PX = 36;
const FACE_DETECT_INTERVAL_MS = 50;
const FACE_LOST_GRACE_MS = 280;
const FACE_TRACKING_BLEND = 0.9;
const FACE_PREDICTION_LIMIT_MS = 180;
const PERF_LOG_INTERVAL_MS = 2500;
const SHARPEN_KERNEL = [0, -1, 0, -1, 5, -1, 0, -1, 0];

const MOSAIC_BLOCK_SIZE_BY_STRENGTH: Record<MosaicStrength, number> = {
  low: 10,
  medium: 18,
  high: 26,
};

const FACE_PADDING_BY_LEVEL: Record<FacePadding, { x: number; top: number; bottom: number }> = {
  tight: { x: 0.15, top: 0.35, bottom: 0.35 },
  normal: { x: 0.35, top: 0.7, bottom: 0.5 },
  wide: { x: 0.5, top: 0.9, bottom: 0.7 },
};

const EFFECT_LABELS: Record<Effect, string> = {
  none: 'Tắt',
  blur: 'Làm mờ',
  mosaic: 'Mosaic',
  sharpen: 'Làm nét',
  background: 'Làm mờ nền',
};

const TARGET_LABELS: Record<Target, string> = {
  manual: 'Chọn thủ công',
  face: 'Theo khuôn mặt (chân dung)',
};

const MOSAIC_STRENGTH_LABELS: Record<MosaicStrength, string> = {
  low: 'Thấp',
  medium: 'Vừa',
  high: 'Cao',
};

const FACE_PADDING_LABELS: Record<FacePadding, string> = {
  tight: 'Sát',
  normal: 'Vừa',
  wide: 'Rộng',
};

const MASK_SHAPE_LABELS: Record<MaskShape, string> = {
  rectangle: 'Chữ nhật',
  ellipse: 'Hình elip',
};

function toPixelRegion(roi: RoiPercent, canvas: HTMLCanvasElement): PixelRegion {
  return {
    x: roi.x * canvas.width,
    y: roi.y * canvas.height,
    width: roi.width * canvas.width,
    height: roi.height * canvas.height,
  };
}

function clampRegion(region: PixelRegion, canvas: HTMLCanvasElement): PixelRegion | null {
  const x = Math.max(0, Math.floor(region.x));
  const y = Math.max(0, Math.floor(region.y));
  const width = Math.min(canvas.width - x, Math.ceil(region.width));
  const height = Math.min(canvas.height - y, Math.ceil(region.height));

  if (width <= 2 || height <= 2) return null;

  return { x, y, width, height };
}

function drawMirroredVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
) {
  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function clampToCanvas(region: PixelRegion, canvas: HTMLCanvasElement): PixelRegion {
  const x = Math.max(0, Math.min(canvas.width - 1, region.x));
  const y = Math.max(0, Math.min(canvas.height - 1, region.y));
  return {
    x,
    y,
    width: Math.max(1, Math.min(canvas.width - x, region.width)),
    height: Math.max(1, Math.min(canvas.height - y, region.height)),
  };
}

function predictFaceBox(tracked: TrackedFace, now: number, canvas: HTMLCanvasElement): PixelRegion {
  const elapsed = Math.min(now - tracked.time, FACE_PREDICTION_LIMIT_MS);
  return clampToCanvas({
    x: tracked.box.x + tracked.velocity.x * elapsed,
    y: tracked.box.y + tracked.velocity.y * elapsed,
    width: tracked.box.width + tracked.velocity.width * elapsed,
    height: tracked.box.height + tracked.velocity.height * elapsed,
  }, canvas);
}

function blendFaceBox(previous: PixelRegion, measured: PixelRegion): PixelRegion {
  const previousWeight = 1 - FACE_TRACKING_BLEND;
  return {
    x: previous.x * previousWeight + measured.x * FACE_TRACKING_BLEND,
    y: previous.y * previousWeight + measured.y * FACE_TRACKING_BLEND,
    width: previous.width * previousWeight + measured.width * FACE_TRACKING_BLEND,
    height: previous.height * previousWeight + measured.height * FACE_TRACKING_BLEND,
  };
}

function createScratchCanvases(): ScratchCanvases {
  return {
    mosaicSample: document.createElement('canvas'),
    mosaicOutput: document.createElement('canvas'),
    effectBuffer: document.createElement('canvas'),
  };
}

function resetPerfStats(now: number): WebcamPerfStats {
  return {
    frames: 0,
    renderTotalMs: 0,
    effectTotalMs: 0,
    detects: 0,
    detectTotalMs: 0,
    lastLogTime: now,
  };
}

function recordWebcamPerf(stats: WebcamPerfStats, now: number) {
  if (now - stats.lastLogTime < PERF_LOG_INTERVAL_MS) return;

  if (import.meta.env.DEV && (stats.frames > 0 || stats.detects > 0)) {
    console.debug('[FocusEdit webcam pipeline]', {
      avgRenderMs: stats.frames ? Number((stats.renderTotalMs / stats.frames).toFixed(2)) : 0,
      avgEffectMs: stats.frames ? Number((stats.effectTotalMs / stats.frames).toFixed(2)) : 0,
      avgDetectMs: stats.detects ? Number((stats.detectTotalMs / stats.detects).toFixed(2)) : 0,
      frames: stats.frames,
      detects: stats.detects,
    });
  }

  const nextStats = resetPerfStats(now);
  stats.frames = nextStats.frames;
  stats.renderTotalMs = nextStats.renderTotalMs;
  stats.effectTotalMs = nextStats.effectTotalMs;
  stats.detects = nextStats.detects;
  stats.detectTotalMs = nextStats.detectTotalMs;
  stats.lastLogTime = nextStats.lastLogTime;
}

function addMaskPath(ctx: CanvasRenderingContext2D, region: PixelRegion, maskShape: MaskShape) {
  const { x, y, width, height } = region;

  if (maskShape === 'ellipse') {
    ctx.ellipse(
      x + width / 2,
      y + height / 2,
      width / 2,
      height / 2,
      0,
      0,
      Math.PI * 2,
    );
  } else {
    ctx.rect(x, y, width, height);
  }
}

function sharpenRegion(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  region: PixelRegion,
  maskShape: MaskShape,
  scratch: ScratchCanvases,
) {
  const bounded = clampRegion(region, canvas);
  if (!bounded) return;

  const { x, y, width, height } = bounded;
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

  if (maskShape === 'rectangle') {
    ctx.putImageData(imageData, x, y);
    return;
  }

  const tempCanvas = scratch.effectBuffer;
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) return;

  tempCanvas.width = width;
  tempCanvas.height = height;
  tempCtx.putImageData(imageData, 0, 0);

  ctx.save();
  ctx.beginPath();
  addMaskPath(ctx, bounded, maskShape);
  ctx.clip();
  ctx.drawImage(tempCanvas, x, y);
  ctx.restore();
}

function pixelateRegion(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  region: PixelRegion,
  blockSize: number,
  maskShape: MaskShape,
  scratch: ScratchCanvases,
) {
  const bounded = clampRegion(region, canvas);
  if (!bounded) return;

  const { x, y, width, height } = bounded;
  const smallWidth = Math.max(1, Math.floor(width / blockSize));
  const smallHeight = Math.max(1, Math.floor(height / blockSize));

  const sampleCanvas = scratch.mosaicSample;
  const sampleCtx = sampleCanvas.getContext('2d');
  if (!sampleCtx) return;

  sampleCanvas.width = smallWidth;
  sampleCanvas.height = smallHeight;

  sampleCtx.drawImage(
    canvas,
    x,
    y,
    width,
    height,
    0,
    0,
    smallWidth,
    smallHeight,
  );

  const mosaicCanvas = scratch.mosaicOutput;
  const mosaicCtx = mosaicCanvas.getContext('2d');
  if (!mosaicCtx) return;

  mosaicCanvas.width = width;
  mosaicCanvas.height = height;
  mosaicCtx.imageSmoothingEnabled = false;

  mosaicCtx.drawImage(
    sampleCanvas,
    0,
    0,
    smallWidth,
    smallHeight,
    0,
    0,
    width,
    height,
  );

  ctx.save();
  ctx.beginPath();
  addMaskPath(ctx, bounded, maskShape);
  ctx.clip();
  ctx.drawImage(mosaicCanvas, x, y);
  ctx.restore();
}

function applyEffect(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  effect: Effect,
  region: PixelRegion,
  options: {
    mosaicBlockSize: number;
    maskShape: MaskShape;
    scratch: ScratchCanvases;
  },
) {
  const bounded = clampRegion(region, canvas);
  if (!bounded) return;

  const { mosaicBlockSize, maskShape, scratch } = options;

  if (effect === 'blur') {
    ctx.save();
    ctx.beginPath();
    addMaskPath(ctx, bounded, maskShape);
    ctx.clip();
    ctx.filter = `blur(${BLUR_PX}px)`;
    drawMirroredVideo(ctx, video, canvas);
    ctx.restore();
  } else if (effect === 'mosaic') {
    pixelateRegion(ctx, canvas, bounded, mosaicBlockSize, maskShape, scratch);
  } else if (effect === 'background') {
    ctx.save();
    ctx.filter = `blur(${BLUR_PX}px)`;
    drawMirroredVideo(ctx, video, canvas);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    addMaskPath(ctx, bounded, maskShape);
    ctx.clip();
    ctx.filter = 'none';
    drawMirroredVideo(ctx, video, canvas);
    ctx.restore();
  } else if (effect === 'sharpen') {
    sharpenRegion(ctx, canvas, bounded, maskShape, scratch);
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
  const trackedFaceRef = useRef<TrackedFace | null>(null);
  const isFaceDetectingRef = useRef(false);
  const scratchRef = useRef<ScratchCanvases | null>(null);
  const perfStatsRef = useRef<WebcamPerfStats>(resetPerfStats(performance.now()));
  const faceDetectedRef = useRef(false);
  const roiRef = useRef<RoiPercent | null>(null);
  const effectRef = useRef<Effect>('none');
  const targetRef = useRef<Target>('manual');
  const mosaicStrengthRef = useRef<MosaicStrength>('medium');
  const facePaddingRef = useRef<FacePadding>('normal');
  const maskShapeRef = useRef<MaskShape>('ellipse');
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [isStarting, setIsStarting] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [effect, setEffect] = useState<Effect>('none');
  const [target, setTarget] = useState<Target>('manual');
  const [roi, setRoi] = useState<RoiPercent | null>(null);
  const [mosaicStrength, setMosaicStrength] = useState<MosaicStrength>('medium');
  const [facePadding, setFacePadding] = useState<FacePadding>('normal');
  const [maskShape, setMaskShape] = useState<MaskShape>('ellipse');
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<{ url: string; size: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    effectRef.current = effect;
  }, [effect]);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  useEffect(() => {
    roiRef.current = roi;
  }, [roi]);

  useEffect(() => {
    mosaicStrengthRef.current = mosaicStrength;
  }, [mosaicStrength]);

  useEffect(() => {
    facePaddingRef.current = facePadding;
  }, [facePadding]);

  useEffect(() => {
    maskShapeRef.current = maskShape;
  }, [maskShape]);

  const updateFaceDetected = useCallback((nextDetected: boolean) => {
    if (faceDetectedRef.current === nextDetected) return;

    faceDetectedRef.current = nextDetected;
    setFaceDetected(nextDetected);
  }, []);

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
    trackedFaceRef.current = null;
    faceBoxRef.current = null;
    scratchRef.current = null;
    isFaceDetectingRef.current = false;
    faceDetectedRef.current = false;
    perfStatsRef.current = resetPerfStats(performance.now());
    setIsReady(false);
  }, []);

  const drawFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const frameStart = performance.now();

    if (video && canvas && video.readyState >= 2) {
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.filter = 'none';
        drawMirroredVideo(ctx, video, canvas);

        const currentEffect = effectRef.current;
        let effectMs = 0;

        if (currentEffect !== 'none') {
          const trackedFace = trackedFaceRef.current;
          if (targetRef.current === 'face' && trackedFace) {
            const now = performance.now();
            if (now - trackedFace.time <= FACE_LOST_GRACE_MS) {
              faceBoxRef.current = predictFaceBox(trackedFace, now, canvas);
            }
          }

          const region =
            targetRef.current === 'face'
              ? faceBoxRef.current
              : roiRef.current && roiRef.current.width > 0.01 && roiRef.current.height > 0.01
                ? toPixelRegion(roiRef.current, canvas)
                : null;

          if (region && region.width > 4 && region.height > 4) {
            const effectStart = performance.now();
            if (!scratchRef.current) scratchRef.current = createScratchCanvases();
            applyEffect(ctx, video, canvas, currentEffect, region, {
              mosaicBlockSize: MOSAIC_BLOCK_SIZE_BY_STRENGTH[mosaicStrengthRef.current],
              maskShape: maskShapeRef.current,
              scratch: scratchRef.current,
            });
            effectMs = performance.now() - effectStart;
          }
        }

        const stats = perfStatsRef.current;
        const frameEnd = performance.now();
        stats.frames += 1;
        stats.renderTotalMs += frameEnd - frameStart;
        stats.effectTotalMs += effectMs;
        recordWebcamPerf(stats, frameEnd);
      }
    }

    rafRef.current = requestAnimationFrame(drawFrame);
  }, []);

  const runFaceDetectionLoop = useCallback(async () => {
    const model = modelRef.current;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (isFaceDetectingRef.current) {
      detectTimeoutRef.current = window.setTimeout(runFaceDetectionLoop, FACE_DETECT_INTERVAL_MS);
      return;
    }

    if (model && video && canvas && video.readyState >= 2 && targetRef.current === 'face' && effectRef.current !== 'none') {
      isFaceDetectingRef.current = true;
      const detectStart = performance.now();
      try {
        const predictions = await model.estimateFaces(video, false);
        const detectEnd = performance.now();
        const stats = perfStatsRef.current;
        stats.detects += 1;
        stats.detectTotalMs += detectEnd - detectStart;

        if (predictions.length > 0) {
          const now = detectEnd;
          const [x1, y1] = predictions[0].topLeft as [number, number];
          const [x2, y2] = predictions[0].bottomRight as [number, number];

          const faceWidth = x2 - x1;
          const faceHeight = y2 - y1;
          const padding = FACE_PADDING_BY_LEVEL[facePaddingRef.current];

          const padX = faceWidth * padding.x;
          const padTop = faceHeight * padding.top;
          const padBottom = faceHeight * padding.bottom;

          const rawWidth = faceWidth + padX * 2;
          const rawX = Math.max(0, x1 - padX);
          const measured = clampToCanvas({
            x: canvas.width - rawX - rawWidth,
            y: Math.max(0, y1 - padTop),
            width: rawWidth,
            height: faceHeight + padTop + padBottom,
          }, canvas);

          const previous = trackedFaceRef.current;
          const baseline = previous ? predictFaceBox(previous, now, canvas) : measured;
          const nextBox = previous ? clampToCanvas(blendFaceBox(baseline, measured), canvas) : measured;
          const elapsed = previous ? Math.max(1, now - previous.time) : 1;
          const velocity = previous
            ? {
                x: (nextBox.x - previous.box.x) / elapsed,
                y: (nextBox.y - previous.box.y) / elapsed,
                width: (nextBox.width - previous.box.width) / elapsed,
                height: (nextBox.height - previous.box.height) / elapsed,
              }
            : { x: 0, y: 0, width: 0, height: 0 };

          trackedFaceRef.current = { box: nextBox, velocity, time: now };
          faceBoxRef.current = nextBox;

          updateFaceDetected(true);
        } else {
          if (!trackedFaceRef.current || performance.now() - trackedFaceRef.current.time > FACE_LOST_GRACE_MS) {
            trackedFaceRef.current = null;
            faceBoxRef.current = null;
          }
          updateFaceDetected(false);
        }
      } catch {
        // Ignore transient detection failures, for example when a video frame is not ready yet.
      } finally {
        isFaceDetectingRef.current = false;
      }
    } else {
      trackedFaceRef.current = null;
      faceBoxRef.current = null;
      updateFaceDetected(false);
    }

    detectTimeoutRef.current = window.setTimeout(runFaceDetectionLoop, FACE_DETECT_INTERVAL_MS);
  }, [updateFaceDetected]);

  const loadFaceModel = useCallback(async () => {
    if (modelRef.current || isModelLoading) return;

    setModelError(null);
    setIsModelLoading(true);

    try {
      await import('@tensorflow/tfjs');
      const blazeface = await import('@tensorflow-models/blazeface');
      modelRef.current = await blazeface.load();
    } catch (err) {
      setModelError(err instanceof Error ? err.message : 'Không thể tải mô hình nhận diện khuôn mặt.');
    } finally {
      setIsModelLoading(false);
    }
  }, [isModelLoading]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setIsStarting(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Trình duyệt này không hỗ trợ truy cập webcam.');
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
      setCameraError(err instanceof Error ? err.message : 'Không thể truy cập webcam.');
    } finally {
      setIsStarting(false);
    }
  }, [drawFrame, runFaceDetectionLoop]);

  useEffect(() => {
    if (open) {
      setRoi(null);
      setEffect('none');
      setTarget('manual');
      setMosaicStrength('medium');
      setFacePadding('normal');
      setMaskShape('ellipse');
      faceDetectedRef.current = false;
      setFaceDetected(false);
      setIsFullscreen(false);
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
    } else {
      trackedFaceRef.current = null;
      faceBoxRef.current = null;
      updateFaceDetected(false);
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
    <div className={isFullscreen ? 'fixed inset-0 z-[70] bg-slate-950/95 p-3 sm:p-5' : 'modal-backdrop'} role="presentation" onMouseDown={onClose}>
      <div
        className={isFullscreen ? 'flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 p-4 shadow-glass' : 'modal-panel max-w-2xl'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="webcam-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">FocusEdit</p>
            <h2 id="webcam-title" className="text-xl font-semibold text-white">Chụp ảnh từ Webcam</h2>
          </div>

          <div className="flex gap-2">
            <button
              className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              onClick={() => setIsFullscreen((value) => !value)}
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Mở toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 size={18} /> : <Expand size={18} />}
            </button>

            <button
              className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              onClick={onClose}
              aria-label="Đóng webcam"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <p className={`${isFullscreen ? 'hidden' : 'mt-3'} text-sm leading-6 text-slate-300`}>
          Chụp ảnh hoặc quay video trực tiếp từ camera của bạn. Xem trước hiệu ứng làm mờ, mosaic hoặc làm nét theo
          thời gian thực, có thể tự động theo dõi khuôn mặt khi bạn di chuyển.
        </p>

        <div className={`relative mt-5 min-h-[240px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50 ${isFullscreen ? 'grid flex-1 place-items-center' : ''}`}>
          <video ref={videoRef} className="hidden" muted playsInline />

          <canvas
            ref={canvasRef}
            className={`block w-full ${isFullscreen ? 'h-auto max-h-full max-w-full' : ''} ${effect !== 'none' && target === 'manual' ? 'cursor-crosshair' : ''}`}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
          />

          <button
            type="button"
            className="absolute left-3 top-3 rounded-xl border border-white/10 bg-slate-950/60 p-2 text-slate-200 backdrop-blur transition hover:bg-white/10 hover:text-white"
            onClick={() => setIsFullscreen((value) => !value)}
            aria-label={isFullscreen ? 'Thoát toàn màn hình webcam' : 'Mở webcam toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Expand size={18} />}
          </button>

          {isRecording && (
            <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-500/20 px-3 py-1 text-xs font-medium text-rose-100">
              <CircleDot size={13} className="animate-pulse text-rose-300" /> Đang quay
            </div>
          )}

          {!isReady && (
            <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-slate-300">
              {isStarting ? 'Đang khởi động camera...' : cameraError || 'Hình ảnh từ camera sẽ hiện ở đây.'}
            </div>
          )}
        </div>

        {cameraError && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
            <span>{cameraError}</span>
            <GlassButton icon={RefreshCw} onClick={startCamera}>Thử lại</GlassButton>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Hiệu ứng:</span>

          {(Object.keys(EFFECT_LABELS) as Effect[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setEffect(mode);
                if (mode === 'none') setRoi(null);
                if (mode !== 'none' && target === 'face') void loadFaceModel();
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
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Áp dụng cho:</span>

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

              {showManualHint && <span className="text-xs text-slate-400">Kéo chuột trên khung hình để chọn một vùng.</span>}
              {showFaceStatus && isModelLoading && <span className="text-xs text-slate-400">Đang tải mô hình nhận diện khuôn mặt...</span>}
              {showFaceStatus && modelError && <span className="text-xs text-rose-300">{modelError}</span>}

              {showFaceStatus && !isModelLoading && !modelError && (
                <span className={`text-xs ${faceDetected ? 'text-emerald-300' : 'text-slate-400'}`}>
                  {faceDetected ? 'Đang theo dõi khuôn mặt của bạn' : 'Không phát hiện khuôn mặt — hãy đưa khuôn mặt vào giữa khung hình'}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Hình dạng vùng che:</span>

              {(Object.keys(MASK_SHAPE_LABELS) as MaskShape[]).map((shape) => (
                <button
                  key={shape}
                  type="button"
                  onClick={() => setMaskShape(shape)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    maskShape === shape
                      ? 'border-emerald-300/40 bg-emerald-400/15 text-emerald-100'
                      : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                  }`}
                >
                  {MASK_SHAPE_LABELS[shape]}
                </button>
              ))}
            </div>

            {effect === 'mosaic' && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Mức độ mosaic:</span>

                {(Object.keys(MOSAIC_STRENGTH_LABELS) as MosaicStrength[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setMosaicStrength(level)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      mosaicStrength === level
                        ? 'border-amber-300/40 bg-amber-400/15 text-amber-100'
                        : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                    }`}
                  >
                    {MOSAIC_STRENGTH_LABELS[level]}
                  </button>
                ))}
              </div>
            )}

            {target === 'face' && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Đệm biên khuôn mặt:</span>

                {(Object.keys(FACE_PADDING_LABELS) as FacePadding[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFacePadding(level)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      facePadding === level
                        ? 'border-fuchsia-300/40 bg-fuchsia-400/15 text-fuchsia-100'
                        : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                    }`}
                  >
                    {FACE_PADDING_LABELS[level]}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {!isRecording ? (
              <GlassButton icon={CircleDot} onClick={startRecording} disabled={!isReady}>Bắt đầu quay</GlassButton>
            ) : (
              <GlassButton icon={Square} variant="danger" onClick={stopRecording}>Dừng quay</GlassButton>
            )}

            {recordedVideo && !isRecording && (
              <GlassButton icon={Download} onClick={handleDownloadRecording}>
                Tải video ({formatBytes(recordedVideo.size)})
              </GlassButton>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <GlassButton onClick={onClose}>Huỷ</GlassButton>

            <GlassButton icon={Camera} variant="primary" onClick={handleCapture} disabled={!isReady}>
              Chụp ảnh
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
