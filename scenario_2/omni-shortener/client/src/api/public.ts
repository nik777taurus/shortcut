import { request } from './client';
import type {
  ApiResponse,
  PublicLinkData,
  UrlSafetyData,
  QrCodeData,
} from './types';

export const createPublicShortcut = async (
  url: string
): Promise<PublicLinkData> => {
  const res = await request<ApiResponse<PublicLinkData>>(
    '/public/shortcut/',
    { method: 'POST', body: { url } }
  );
  return res.data[0];
};

export const checkUrlSafety = async (
  url: string
): Promise<UrlSafetyData> => {
  const res = await request<ApiResponse<UrlSafetyData>>(
    '/public/check-url/',
    { method: 'POST', body: { url } }
  );
  return res.data[0];
};

export const getQrCode = async (
  shortcutCode: string
): Promise<QrCodeData> => {
  const res = await request<ApiResponse<QrCodeData>>(
    `/public/qr/${shortcutCode}`
  );
  return res.data[0];
};