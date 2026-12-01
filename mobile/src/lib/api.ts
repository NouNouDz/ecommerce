import { StoreApiClient } from '@store/shared';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl;

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) return `http://${host}:4000`;
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
}

export const MOBILE_API_BASE_URL = resolveDefaultApiUrl();

export const mobileApiClient = new StoreApiClient({
  baseUrl: MOBILE_API_BASE_URL,
});

export function resolveMobileImageUrl(path?: string | null): string {
  return mobileApiClient.resolveAssetUrl(path);
}
