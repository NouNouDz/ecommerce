import type { Locale, OrderDTO, StoreSettingsDTO } from '@store/shared';

function escapeHtml(raw: string | undefined | null): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(dzd: number): string {
  const n = Number.isFinite(dzd) ? dzd : 0;
  return `${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

export function buildPrintableReceiptHtml(params: {
  order: OrderDTO;
  txId: string;
  respDesc: string;
  txDateTime: string;
  locale: Locale;
  storeConfig: StoreSettingsDTO | null;
}): string {
  const { order, txId, respDesc, txDateTime, locale, storeConfig } = params;
  const isAr = locale === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const storeName = escapeHtml(
    isAr ? storeConfig?.storeNameAr || 'جي اس اف سيمو' : storeConfig?.storeNameFr || 'GSF Simou',
  );
  const storeMeta = [
    storeConfig ? (isAr ? storeConfig.addressAr : storeConfig.addressFr) : '',
    storeConfig?.phone || '',
    storeConfig?.email || '',
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join(' · ');

  const itemsHtml = order.items
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(`${item.quantity} × ${isAr ? item.productNameAr : item.productNameFr}${item.variantName ? ` (${item.variantName})` : ''}`)}</td>
        <td style="text-align:${isAr ? 'left' : 'right'};font-weight:600;">${escapeHtml(formatMoney(item.lineTotalDzd))}</td>
      </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'fr'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1D1D1F; margin: 28px; font-size: 13px; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E5E5E7; padding-bottom: 14px; margin-bottom: 18px; }
    .store-name { font-size: 20px; font-weight: 800; }
    .store-meta { font-size: 11px; color: #6E6E73; margin-top: 4px; }
    .title { font-size: 16px; font-weight: 700; margin: 0 0 4px 0; }
    .status { font-size: 13px; font-weight: 700; color: #059669; margin: 0 0 16px 0; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    td { padding: 7px 6px; border-bottom: 1px solid #F0F0F2; vertical-align: top; }
    .label { color: #6E6E73; font-weight: 600; width: 46%; }
    .val { font-weight: 600; font-family: monospace; }
    .totals td { border-bottom: none; padding: 4px 6px; }
    .grand td { font-size: 15px; font-weight: 800; border-top: 1px solid #E5E5E7; padding-top: 8px; }
    .helpline { margin-top: 18px; padding: 12px; border: 1px solid #E5E5E7; background: #F5F5F7; border-radius: 8px; font-weight: 700; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="store-name">${storeName}</div>
      ${storeMeta ? `<div class="store-meta">${storeMeta}</div>` : ''}
    </div>
    <img src="https://gsfsimou.com.dz/images/satim/logo-interoperabilite-final.png" alt="CIB / EDAHABIA" style="height:38px;object-fit:contain;" onerror="this.style.display='none'" />
  </div>

  <p class="title">${isAr ? 'وصل الدفع الإلكتروني' : 'Reçu de paiement électronique'}</p>
  <p class="status">${escapeHtml(respDesc)}</p>

  <table>
    <tr><td class="label">${isAr ? 'رقم الطلب (orderNumber)' : 'Numéro de commande (orderNumber)'}</td><td class="val" dir="ltr">${escapeHtml(order.orderNumber)}</td></tr>
    <tr><td class="label">${isAr ? 'معرّف المعاملة (orderId)' : 'Identifiant de transaction (orderId)'}</td><td class="val" dir="ltr">${escapeHtml(txId)}</td></tr>
    <tr><td class="label">${isAr ? 'رقم التفويض (approvalCode)' : 'Numéro d’autorisation (approvalCode)'}</td><td class="val" dir="ltr">${escapeHtml(order.satimReceipt?.approvalCode || '-')}</td></tr>
    <tr><td class="label">${isAr ? 'رسالة الاستجابة (respCode_desc)' : 'Réponse (respCode_desc)'}</td><td>${escapeHtml(respDesc || '-')}</td></tr>
    <tr><td class="label">${isAr ? 'تاريخ وتوقيت المعاملة' : 'Date et heure de la transaction'}</td><td dir="ltr">${escapeHtml(txDateTime)}</td></tr>
    <tr><td class="label">${isAr ? 'وسيلة الدفع' : 'Mode de paiement'}</td><td>${isAr ? 'بطاقة CIB / الذهبية' : 'Carte CIB / EDAHABIA'}</td></tr>
    <tr><td class="label">${isAr ? 'مبلغ الدفع' : 'Montant du paiement'}</td><td class="val" dir="ltr">${escapeHtml(formatMoney(order.totalDzd))}</td></tr>
    <tr><td class="label">${isAr ? 'العميل' : 'Client'}</td><td>${escapeHtml(order.customerName)} (${escapeHtml(order.phone)})</td></tr>
    <tr><td class="label">${isAr ? 'عنوان التوصيل' : 'Adresse de livraison'}</td><td>${escapeHtml(`${order.wilayaCode} - ${isAr ? order.wilayaNameAr : order.wilayaNameFr}, ${order.commune}, ${order.address}`)}</td></tr>
  </table>

  <table>
    ${itemsHtml}
    <tr class="totals"><td>${isAr ? 'المجموع الفرعي' : 'Sous-total'}</td><td style="text-align:${isAr ? 'left' : 'right'};">${escapeHtml(formatMoney(order.subtotalDzd))}</td></tr>
    <tr class="totals"><td>${isAr ? 'رسوم التوصيل' : 'Frais de livraison'}</td><td style="text-align:${isAr ? 'left' : 'right'};">${escapeHtml(formatMoney(order.deliveryFeeDzd))}</td></tr>
    <tr class="totals grand"><td>${isAr ? 'المبلغ الإجمالي المدفوع' : 'Total payé'}</td><td style="text-align:${isAr ? 'left' : 'right'};">${escapeHtml(formatMoney(order.totalDzd))}</td></tr>
  </table>

  <div class="helpline" style="display:flex;align-items:center;gap:10px;">
    <img src="https://gsfsimou.com.dz/images/satim/3020.png" alt="3020" style="height:26px;object-fit:contain;" onerror="this.style.display='none'" />
    <span>${isAr ? 'في حالة وجود مشكلة في الدفع، يرجى الاتصال بالرقم الأخضر : 3020' : 'En cas de problème de paiement, veuillez contacter le numéro vert : 3020'}</span>
  </div>
</body>
</html>`;
}
