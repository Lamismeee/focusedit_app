import axios from 'axios';
import type { ProcessPayload, ProcessedImage } from '../types/image';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const client = axios.create({
  baseURL: API_URL,
  timeout: 30_000,
});

export interface UploadResponse {
  success: boolean;
  filename: string;
  imageUrl: string;
}

export async function uploadImage(file: File): Promise<UploadResponse> {
  const data = new FormData();
  data.append('image', file);
  const response = await client.post<UploadResponse>('/api/images/upload', data);
  return response.data;
}

export async function blurRegion(payload: ProcessPayload): Promise<ProcessedImage> {
  const response = await client.post<ProcessedImage>('/api/images/blur-region', payload);
  return response.data;
}

export async function sharpenRegion(payload: ProcessPayload): Promise<ProcessedImage> {
  const response = await client.post<ProcessedImage>('/api/images/sharpen-region', payload);
  return response.data;
}

export async function mosaicRegion(payload: ProcessPayload): Promise<ProcessedImage> {
  const response = await client.post<ProcessedImage>('/api/images/mosaic-region', payload);
  return response.data;
}

export async function blurBackground(payload: ProcessPayload): Promise<ProcessedImage> {
  const response = await client.post<ProcessedImage>('/api/images/blur-background', payload);
  return response.data;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (!error.response) return 'Không thể kết nối tới backend của FocusEdit';
    return error.response.data?.message || fallback;
  }
  return fallback;
}
