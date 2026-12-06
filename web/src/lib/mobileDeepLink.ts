export type MobileDeepLinkTarget =
  | { screen: 'verify'; orderId: string }
  | { screen: 'checkout' };

const ANDROID_PACKAGE = 'dz.gsfsimou.store';

export function buildMobileAppDeepLink(
  target: MobileDeepLinkTarget,
  fallbackUrl?: string,
): string {
  const path =
    target.screen === 'verify'
      ? `order/satim-verify?orderId=${encodeURIComponent(target.orderId)}`
      : 'checkout';

  const customSchemeUrl = `gsfsimou://${path}`;

  if (typeof navigator === 'undefined') {
    return customSchemeUrl;
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const supportsIntentUri = /Chrome|CriOS|EdgA|SamsungBrowser|OPR/i.test(ua);

  if (isAndroid && supportsIntentUri) {
    const fallbackPart = fallbackUrl
      ? `S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};`
      : '';
    return `intent://${path}#Intent;scheme=gsfsimou;package=${ANDROID_PACKAGE};${fallbackPart}end`;
  }

  return customSchemeUrl;
}
