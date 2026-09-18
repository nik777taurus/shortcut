import { request } from './client';
import type {
  ApiResponse,
  PaginatedResponse,
  ShortcutFullBody,
  ShortcutCreateBody,
  ShortcutUpdateBody,
  ShortcutListParams,
} from './types';

// GET /shortcuts/
export const getShortcuts = async (
  params: ShortcutListParams = {}
): Promise<PaginatedResponse<ShortcutFullBody>> => {
  return request<PaginatedResponse<ShortcutFullBody>>('/shortcuts/', {
    method: 'GET',
    auth: true,
    params: {
      page: params.page,
      per_page: params.per_page,
      search: params.search,
      created_after: params.created_after,
      created_before: params.created_before,
      status_filter: params.status_filter,
      sort_by: params.sort_by,
      sort_order: params.sort_order,
    },
  });
};

// GET /shortcut/{id}
export const getShortcut = async (
  id: string
): Promise<ShortcutFullBody> => {
  const res = await request<ApiResponse<ShortcutFullBody>>(
    `/shortcut/${id}`,
    { method: 'GET', auth: true }
  );
  return res.data[0];
};

// POST /shortcut/
export const createShortcut = async (
  body: ShortcutCreateBody
): Promise<unknown> => {
  const res = await request<ApiResponse<unknown>>('/shortcut/', {
    method: 'POST',
    auth: true,
    body,
  });
  return res.data[0];
};

// PATCH /shortcut/{id}
export const updateShortcut = async (
  id: string,
  body: ShortcutUpdateBody
): Promise<unknown> => {
  const res = await request<ApiResponse<unknown>>(`/shortcut/${id}`, {
    method: 'PATCH',
    auth: true,
    body,
  });
  return res.data?.[0];
};

// DELETE /shortcut/{id}
export const deleteShortcut = async (id: string): Promise<void> => {
  await request<void>(`/shortcut/${id}`, {
    method: 'DELETE',
    auth: true,
  });
};

// POST /shortcut/{code}/claim
export const claimShortcut = async (
  shortcutCode: string
): Promise<void> => {
  await request<void>(`/shortcut/${shortcutCode}/claim`, {
    method: 'POST',
    auth: true,
  });
};