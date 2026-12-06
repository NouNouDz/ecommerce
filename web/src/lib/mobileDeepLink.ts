export type MobileDeepLinkTarget =
  | { screen: 'verify'; orderId: string }
  | { screen: 'checkout' };

export function buildMobileAppDeepLink(target: MobileDeepLinkTarget): string {
  const path =
    target.screen === 'verify'
      ? `order/satim-verify?orderId=${encodeURIComponent(target.orderId)}`
      : 'checkout';

  return `gsfsimou://${path}`;
}
