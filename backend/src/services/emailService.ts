import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export function isEmailConfigured(): boolean {
  const host = (process.env.SMTP_HOST ?? env.SMTP_HOST).trim();
  const user = (process.env.SMTP_USER ?? env.SMTP_USER).trim();
  const pass = (process.env.SMTP_PASS ?? env.SMTP_PASS).trim();
  return Boolean(host && user && pass);
}

export async function sendSatimReceiptPdfEmail(params: {
  to: string;
  orderNumber: string;
  storeName: string;
  pdfBuffer: Buffer;
  locale: 'fr' | 'ar';
}): Promise<void> {
  if (!isEmailConfigured()) {
    throw new AppError(
      'SMTP email server is not configured in backend/.env (SMTP_HOST, SMTP_USER, SMTP_PASS).',
      503,
      'SMTP_NOT_CONFIGURED',
    );
  }

  const host = (process.env.SMTP_HOST ?? env.SMTP_HOST).trim();
  const port = Number(process.env.SMTP_PORT || env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : env.SMTP_SECURE;
  const user = (process.env.SMTP_USER ?? env.SMTP_USER).trim();
  const pass = (process.env.SMTP_PASS ?? env.SMTP_PASS).trim();
  const from = (process.env.SMTP_FROM ?? env.SMTP_FROM).trim() || user;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  const subject =
    params.locale === 'ar'
      ? `${params.storeName} — وصل الدفع الإلكتروني ${params.orderNumber}`
      : `${params.storeName} — Reçu de paiement SATIM ${params.orderNumber}`;

  const text =
    params.locale === 'ar'
      ? `تجدون رفقة هذا البريد وصل الدفع الإلكتروني للطلب رقم ${params.orderNumber} بصيغة PDF.\nفي حال وجود أي إشكال بخصوص الدفع يرجى الاتصال بالرقم الأخضر SATIM: 3020.`
      : `Veuillez trouver ci-joint votre reçu de paiement électronique SATIM au format PDF pour la commande ${params.orderNumber}.\nEn cas de problème de paiement, veuillez contacter le numéro vert de la SATIM : 3020.`;

  await transporter.sendMail({
    from,
    to: params.to,
    subject,
    text,
    attachments: [
      {
        filename: `recu-${params.orderNumber}.pdf`,
        content: params.pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
}
