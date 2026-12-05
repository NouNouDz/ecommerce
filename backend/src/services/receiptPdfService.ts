import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import type { IOrder, IStoreSettings } from '../models';

const SATIM_LOGO_PATH = path.resolve(__dirname, '../../assets/satim/logo-interoperabilite-final.png');
const SATIM_3020_PATH = path.resolve(__dirname, '../../assets/satim/3020.png');

function formatAmount(dzd: number): string {
  const num = Number.isFinite(dzd) ? dzd : 0;
  return `${num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

function formatAlgeriaDateTime(date: Date): string {
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(safeDate);
}

/**
 * Generates an official SATIM-compliant payment receipt PDF buffer.
 */
export function generateSatimReceiptPdf(
  order: IOrder | Record<string, any>,
  store: IStoreSettings | Record<string, any>,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const receipt = order.satimReceipt || {};
    const txDate = new Date(receipt.verifiedAt || order.updatedAt || order.createdAt);

    // Header
    const headerY = doc.y;
    doc.fontSize(20).font('Helvetica-Bold').fillColor('#1D1D1F').text(store.storeNameFr || 'GSF Simou', 48, headerY, { width: 390 });
    doc
      .fontSize(9.5)
      .font('Helvetica')
      .fillColor('#6E6E73')
      .text(`${store.addressFr || ''}  |  Tel: ${store.phone || ''}  |  Email: ${store.email || ''}`, { width: 390 });
    if (fs.existsSync(SATIM_LOGO_PATH)) {
      doc.image(SATIM_LOGO_PATH, 452, headerY, { width: 95 });
    }
    doc.moveDown(0.8);
    doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#E5E5E7').stroke();
    doc.moveDown(1);

    // Title
    doc
      .fontSize(15)
      .font('Helvetica-Bold')
      .fillColor('#1D1D1F')
      .text('RECU DE PAIEMENT ELECTRONIQUE / PAYMENT RECEIPT');
    doc.moveDown(0.3);

    const statusLine =
      order.paymentStatus === 'paid'
        ? receipt.respCodeDesc || 'Paiement accepte / Payment Accepted'
        : receipt.respCodeDesc || receipt.actionCodeDescription || 'Transaction non aboutie';
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#0071E3').text(statusLine);
    doc.moveDown(1);

    // Receipt Required Fields Table
    const rows: Array<[string, string]> = [
      ['Numero de commande (orderNumber)', String(order.orderNumber || '-')],
      ['Identifiant de transaction (orderId)', String(receipt.orderId || order.satimOrderId || '-')],
      ['Numero d\'autorisation (approvalCode)', String(receipt.approvalCode || '-')],
      ['Reponse (respCode_desc)', String(receipt.respCodeDesc || receipt.actionCodeDescription || '-')],
      ['Date et heure de la transaction', formatAlgeriaDateTime(txDate)],
      ['Mode de paiement', 'Carte CIB / EDAHABIA'],
      ['Montant du paiement', formatAmount(order.totalDzd)],
    ];

    rows.push(['Client', `${order.customerName} (${order.phone})`]);
    rows.push([
      'Adresse de livraison',
      `${order.wilayaCode} - ${order.wilayaNameFr}, ${order.commune}, ${order.address}`,
    ]);

    for (const [label, value] of rows) {
      const y = doc.y;
      doc.fontSize(9.5).font('Helvetica-Bold').fillColor('#6E6E73').text(label, 48, y, { width: 220 });
      doc.fontSize(10).font('Helvetica').fillColor('#1D1D1F').text(value, 275, y, { width: 272 });
      doc.moveDown(0.55);
    }

    doc.moveDown(0.8);
    doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#E5E5E7').stroke();
    doc.moveDown(0.8);

    // Items
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#1D1D1F').text('Articles commandes / Ordered Items');
    doc.moveDown(0.4);

    for (const item of order.items || []) {
      const title = `${item.quantity} x ${item.productNameFr}${item.variantName ? ` (${item.variantName})` : ''}`;
      const y = doc.y;
      doc.fontSize(9.5).font('Helvetica').fillColor('#1D1D1F').text(title, 48, y, { width: 360 });
      doc
        .fontSize(9.5)
        .font('Helvetica-Bold')
        .text(formatAmount(item.lineTotalDzd), 415, y, { width: 132, align: 'right' });
      doc.moveDown(0.45);
    }

    doc.moveDown(0.3);
    const subY = doc.y;
    doc.fontSize(9.5).font('Helvetica').fillColor('#6E6E73').text('Sous-total', 48, subY);
    doc.text(formatAmount(order.subtotalDzd), 415, subY, { width: 132, align: 'right' });
    doc.moveDown(0.35);

    const delY = doc.y;
    doc.fontSize(9.5).font('Helvetica').fillColor('#6E6E73').text('Frais de livraison', 48, delY);
    doc.text(formatAmount(order.deliveryFeeDzd), 415, delY, { width: 132, align: 'right' });
    doc.moveDown(0.45);

    const totY = doc.y;
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#1D1D1F').text('Total paye', 48, totY);
    doc.text(formatAmount(order.totalDzd), 415, totY, { width: 132, align: 'right' });

    // SATIM 3020 Helpline Footer
    doc.moveDown(2);
    const footerY = doc.y;
    doc.roundedRect(48, footerY, 499, 50, 6).fillAndStroke('#F5F5F7', '#E5E5E7');
    if (fs.existsSync(SATIM_3020_PATH)) {
      doc.image(SATIM_3020_PATH, 60, footerY + 9, { height: 32 });
    }
    doc
      .fontSize(9.5)
      .font('Helvetica-Bold')
      .fillColor('#1D1D1F')
      .text(
        'En cas de probleme de paiement, veuillez contacter le numero vert : 3020',
        130,
        footerY + 18,
        { width: 405, align: 'left' },
      );

    doc.end();
  });
}
