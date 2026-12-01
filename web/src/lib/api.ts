import { StoreApiClient } from '@store/shared';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const apiClient = new StoreApiClient({
  baseUrl: API_BASE_URL,
});

export function resolveImageUrl(path?: string | null): string {
  return apiClient.resolveAssetUrl(path);
}
