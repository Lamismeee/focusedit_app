export interface UploadedImage {
  filename: string;
  imageUrl: string;
  originalName?: string;
  size?: number;
}

export interface SelectedRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProcessedImage {
  resultUrl: string;
  resultFilename: string;
  operation: string;
}

export interface ProcessPayload extends SelectedRegion {
  filename: string;
}

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

export type ToolType = 'blur' | 'sharpen' | 'mosaic' | 'background';

export type ModalType =
  | 'help'
  | 'reset'
  | 'remove'
  | 'clear'
  | 'blur'
  | 'sharpen'
  | 'mosaic'
  | 'background'
  | 'originalFullscreen'
  | 'processedFullscreen'
  | 'another'
  | 'preview'
  | null;
