import type { PaymentMethod, PaymentStatus, SatimReceiptDTO } from '@store/shared';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';

export interface PaymentInitContext {
  orderNumber: string;
  amountDzd: number;
  customerName: string;
  phone: string;
  locale?: 'fr' | 'ar';
}

export interface PaymentInitResult {
  paymentStatus: PaymentStatus;
  redirectUrl: string | null;
  providerOrderId?: string;
}

export interface SatimVerifyResult {
  paid: boolean;
  satimMessage: string;
  receipt: SatimReceiptDTO;
}

export interface IPaymentProvider {
  readonly method: PaymentMethod;
  isEnabled(): boolean;
  initiatePayment(ctx: PaymentInitContext): Promise<PaymentInitResult>;
}

export class CashOnDeliveryProvider implements IPaymentProvider {
  readonly method: PaymentMethod = 'cod';

  isEnabled(): boolean {
    return true;
  }

  async initiatePayment(): Promise<PaymentInitResult> {
    return {
      paymentStatus: 'pending',
      redirectUrl: null,
    };
  }
}

/**
 * Modular SATIM (CIB / Edahabia) payment adapter.
 * Connects to SATIM's REST API (/register.do and /confirmOrder.do).
 * Strictly gated behind SATIM_ENABLED=true and valid credentials.
 * Never simulates or fabricates payment confirmations.
 */
export class SatimPaymentProvider implements IPaymentProvider {
  readonly method: PaymentMethod = 'satim';

  private getConfig() {
    const enabled =
      process.env.SATIM_ENABLED !== undefined
        ? process.env.SATIM_ENABLED === 'true'
        : env.SATIM_ENABLED;

    return {
      enabled,
      apiUrl: (process.env.SATIM_API_URL ?? env.SATIM_API_URL).trim().replace(/\/+$/, ''),
      userName: (process.env.SATIM_USERNAME ?? env.SATIM_USERNAME).trim(),
      password: (process.env.SATIM_PASSWORD ?? env.SATIM_PASSWORD).trim(),
      terminalId: (process.env.SATIM_TERMINAL_ID ?? env.SATIM_TERMINAL_ID).trim(),
      returnUrl: (process.env.SATIM_RETURN_URL ?? env.SATIM_RETURN_URL).trim(),
      failUrl: (process.env.SATIM_FAIL_URL ?? env.SATIM_FAIL_URL).trim(),
    };
  }

  isEnabled(): boolean {
    const cfg = this.getConfig();
    return Boolean(
      cfg.enabled &&
        cfg.apiUrl &&
        cfg.userName &&
        cfg.password &&
        cfg.returnUrl &&
        cfg.failUrl,
    );
  }

  async initiatePayment(ctx: PaymentInitContext): Promise<PaymentInitResult> {
    const cfg = this.getConfig();
    if (!this.isEnabled()) {
      throw new AppError(
        'Electronic card payment (CIB / EDAHABIA) is not yet active. Please use Cash on Delivery.',
        400,
        'SATIM_NOT_ENABLED',
      );
    }

    const amountCentimes = Math.round(ctx.amountDzd * 100);
    if (amountCentimes < 5000) {
      throw new AppError(
        'Le montant minimum pour le paiement par carte est de 50 DZD.',
        400,
        'SATIM_MIN_AMOUNT',
      );
    }

    const cleanOrderNumber = String(ctx.orderNumber || '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 10);

    const jsonParams: Record<string, string> = {
      udf1: cleanOrderNumber,
    };
    if (cfg.terminalId) {
      jsonParams.force_terminal_id = cfg.terminalId;
    }

    const params = new URLSearchParams({
      userName: cfg.userName,
      password: cfg.password,
      orderNumber: cleanOrderNumber,
      amount: String(amountCentimes),
      currency: '012', // ISO 4217 numeric code for DZD
      returnUrl: cfg.returnUrl,
      failUrl: cfg.failUrl,
      language: ctx.locale === 'ar' ? 'ar' : 'fr',
      description: `Cmd ${cleanOrderNumber}`,
      jsonParams: JSON.stringify(jsonParams),
    });

    const response = await fetch(`${cfg.apiUrl}/register.do`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      throw new AppError('Unable to reach SATIM payment gateway', 502, 'SATIM_GATEWAY_ERROR');
    }

    const payload = (await response.json()) as Record<string, any>;
    const errorCode =
      payload.errorCode !== undefined
        ? String(payload.errorCode)
        : payload.ErrorCode !== undefined
          ? String(payload.ErrorCode)
          : '';
    const errorMessage = payload.errorMessage || payload.ErrorMessage || '';

    if (errorCode && errorCode !== '0') {
      throw new AppError(
        errorMessage || 'SATIM payment registration rejected',
        502,
        'SATIM_REGISTRATION_REJECTED',
      );
    }

    if (!payload.formUrl || !payload.orderId) {
      throw new AppError('Invalid response from SATIM gateway', 502, 'SATIM_INVALID_RESPONSE');
    }

    return {
      paymentStatus: 'pending',
      redirectUrl: String(payload.formUrl),
      providerOrderId: String(payload.orderId),
    };
  }

  async confirmOrder(satimOrderId: string, locale: 'fr' | 'ar' = 'fr'): Promise<SatimVerifyResult> {
    const cfg = this.getConfig();
    if (!this.isEnabled()) {
      throw new AppError('SATIM gateway is not enabled', 400, 'SATIM_NOT_ENABLED');
    }

    const params = new URLSearchParams({
      userName: cfg.userName,
      password: cfg.password,
      orderId: satimOrderId,
      language: locale,
    });

    const response = await fetch(`${cfg.apiUrl}/confirmOrder.do`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      throw new AppError('Unable to verify SATIM order status', 502, 'SATIM_GATEWAY_ERROR');
    }

    const payload = (await response.json()) as Record<string, any>;
    const errorCode = String(payload.ErrorCode ?? payload.errorCode ?? '');
    const orderStatusRaw = payload.OrderStatus ?? payload.orderStatus;
    const orderStatus = orderStatusRaw !== undefined ? Number(orderStatusRaw) : -1;
    const actionCode =
      payload.actionCode !== undefined ? Number(payload.actionCode) : undefined;
    const actionCodeDescription = String(
      payload.actionCodeDescription || payload.ErrorMessage || payload.errorMessage || '',
    ).trim();
    const respCode =
      payload.params?.respCode !== undefined ? String(payload.params.respCode) : undefined;
    const respCodeDesc = String(payload.params?.respCode_desc || '').trim();
    const approvalCode = String(payload.approvalCode || payload.authRefNum || '').trim();
    const rawAmount = payload.depositAmount ?? payload.Amount ?? payload.amount;
    const depositAmountDzd =
      rawAmount !== undefined && Number.isFinite(Number(rawAmount))
        ? Number(rawAmount) / 100
        : undefined;

    const paid =
      errorCode === '0' &&
      orderStatus === 2 &&
      (respCode === '00' ||
        (respCode === undefined && (actionCode === undefined || actionCode === 0)));

    let satimMessage = '';
    if (paid) {
      satimMessage =
        respCodeDesc ||
        actionCodeDescription ||
        (locale === 'ar'
          ? 'تم قبول معاملتك بنجاح.'
          : 'Votre transaction a été acceptée.');
    } else if (respCode === '00' && errorCode === '0' && orderStatus === 3) {
      satimMessage =
        'Votre transaction a été rejetée / Your transaction was rejected / تم رفض معاملتك';
    } else {
      satimMessage =
        respCodeDesc ||
        actionCodeDescription ||
        (locale === 'ar' ? 'تم رفض المعاملة.' : 'Votre transaction a été refusée.');
    }

    return {
      paid,
      satimMessage,
      receipt: {
        orderId: satimOrderId,
        errorCode,
        orderStatus,
        actionCode,
        actionCodeDescription: actionCodeDescription || undefined,
        respCode,
        respCodeDesc: respCodeDesc || undefined,
        approvalCode: approvalCode || undefined,
        depositAmountDzd,
        verifiedAt: new Date().toISOString(),
      },
    };
  }
}

export const satimProvider = new SatimPaymentProvider();

const providers: Record<PaymentMethod, IPaymentProvider> = {
  cod: new CashOnDeliveryProvider(),
  satim: satimProvider,
};

export function getPaymentProvider(method: PaymentMethod): IPaymentProvider {
  const provider = providers[method];
  if (!provider) {
    throw new AppError('Unsupported payment method', 400, 'UNSUPPORTED_PAYMENT_METHOD');
  }
  return provider;
}

export function getPublicPaymentMethodsStatus() {
  return {
    cod: {
      enabled: providers.cod.isEnabled(),
    },
    satim: {
      enabled: providers.satim.isEnabled(),
      statusNoteFr: providers.satim.isEnabled()
        ? 'Paiement en ligne sécurisé par carte CIB et EDAHABIA.'
        : 'Bientôt disponible — paiement en ligne par carte CIB et EDAHABIA.',
      statusNoteAr: providers.satim.isEnabled()
        ? 'الدفع الإلكتروني الآمن عبر بطاقة CIB والذهبية.'
        : 'قريباً — الدفع الإلكتروني عبر بطاقة CIB والذهبية.',
    },
  };
}
