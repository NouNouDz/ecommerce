import { StoreApiClient } from '@store/shared';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const PROD_API_URL = 'https://gsfsimou.com.dz';

function isLocalDevUrl(url: string): boolean {
  return /^https?:\/\/(10\.0\.2\.2|localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
}

function resolveDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    if (!__DEV__ && isLocalDevUrl(envUrl)) {
      return PROD_API_URL;
    }
    return envUrl;
  }

  if (!__DEV__) {
    return PROD_API_URL;
  }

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
