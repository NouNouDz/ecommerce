import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export function isEmailConfigured(): boolean {
  const host = (process.env.SMTP_HOST ?? env.SMTP_HOST).trim();
  const user = (process.env.SMTP_USER ?? env.SMTP_USER).trim();
  const pass = (process.env.SMTP_PASS ?? env.SMTP_PASS).trim();
  return Boolean(host && (!user || pass));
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
      params.locale === 'ar'
        ? 'خدمة إرسال البريد الإلكتروني (SMTP) غير مهيأة على الخادم.'
        : 'Le serveur e-mail SMTP n’est pas configuré sur le serveur (SMTP_HOST, SMTP_USER, SMTP_PASS).',
      503,
      'SMTP_NOT_CONFIGURED',
    );
  }

  const host = (process.env.SMTP_HOST ?? env.SMTP_HOST).trim();
  const port = Number(process.env.SMTP_PORT || env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465 || env.SMTP_SECURE;
  const user = (process.env.SMTP_USER ?? env.SMTP_USER).trim();
  const pass = (process.env.SMTP_PASS ?? env.SMTP_PASS).trim();
  const from = (process.env.SMTP_FROM ?? env.SMTP_FROM).trim() || user || 'noreply@gsfsimou.com.dz';

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    ...(user ? { auth: { user, pass } } : {}),
  });

  const subject =
    params.locale === 'ar'
      ? `${params.storeName} — وصل الدفع الإلكتروني ${params.orderNumber}`
      : `${params.storeName} — Reçu de paiement électronique ${params.orderNumber}`;

  const text =
    params.locale === 'ar'
      ? `تجدون رفقة هذا البريد وصل الدفع الإلكتروني للطلب رقم ${params.orderNumber} بصيغة PDF.\nفي حال وجود أي إشكال بخصوص الدفع يرجى الاتصال بالرقم الأخضر : 3020.`
      : `Veuillez trouver ci-joint votre reçu de paiement électronique au format PDF pour la commande ${params.orderNumber}.\nEn cas de problème de paiement, veuillez contacter le numéro vert : 3020.`;

  try {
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
  } catch (err: any) {
    console.error('[EmailService] Failed to send receipt PDF:', err?.message || err);
    throw new AppError(
      params.locale === 'ar'
        ? 'تعذر إرسال البريد الإلكتروني عبر خادم SMTP.'
        : `Échec de l’envoi de l’e-mail : ${err?.message || 'erreur SMTP'}`,
      502,
      'EMAIL_SEND_FAILED',
    );
  }
}
