import { Ionicons } from '@expo/vector-icons';
import type { OrderDTO, StoreSettingsDTO } from '@store/shared';
import * as Print from 'expo-print';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMobileCart } from '../../src/context/CartContext';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { useAndroidKeyboardPadding } from '../../src/hooks/useAndroidKeyboardPadding';
import { mobileApiClient } from '../../src/lib/api';
import { notifyOrderConfirmed } from '../../src/lib/notifications';
import { buildPrintableReceiptHtml } from '../../src/lib/receiptPrint';

function formatAlgeriaDateTime(isoOrDate: string | Date): string {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return '-';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Algiers',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    const dz = new Date(date.getTime() + 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(dz.getUTCDate())}/${pad(dz.getUTCMonth() + 1)}/${dz.getUTCFullYear()} ${pad(dz.getUTCHours())}:${pad(dz.getUTCMinutes())}:${pad(dz.getUTCSeconds())}`;
  }
}

function extractQueryParam(url: string, key: string): string | undefined {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = url.match(new RegExp(`[?&]${escaped}=([^&#]+)`, 'i'));
  if (!match?.[1]) return undefined;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export default function MobileSatimVerifyScreen() {
  const { orderId, paymentUrl, awaitReturn } = useLocalSearchParams<{
    orderId: string;
    paymentUrl?: string;
    awaitReturn?: string;
  }>();
  const router = useRouter();
  const { locale, isRTL } = useMobileLanguage();
  const { clearCart } = useMobileCart();
  const insets = useSafeAreaInsets();
  const { keyboardPadding, onContainerLayout } = useAndroidKeyboardPadding();

  const currentOrderId = Array.isArray(orderId) ? orderId[0] : orderId;
  const externalPaymentUrl = Array.isArray(paymentUrl) ? paymentUrl[0] : paymentUrl;
  const shouldAwaitReturn = (Array.isArray(awaitReturn) ? awaitReturn[0] : awaitReturn) === '1';

  const [checking, setChecking] = useState(false);
  const [verifiedAttempted, setVerifiedAttempted] = useState(false);
  const [paidOrder, setPaidOrder] = useState<OrderDTO | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [storeConfig, setStoreConfig] = useState<StoreSettingsDTO | null>(null);
  const [printing, setPrinting] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState('');

  const lastTxKeyRef = useRef('');
  const wasBackgroundRef = useRef(false);
  const checkingRef = useRef(false);
  const paidRef = useRef(false);
  const clearCartRef = useRef(clearCart);
  clearCartRef.current = clearCart;
  const isAr = locale === 'ar';

  const verifyNow = useCallback(
    async (overrideOrderId?: string) => {
      const targetOrderId = overrideOrderId || currentOrderId;
      if (!targetOrderId || checkingRef.current || paidRef.current) return;
      checkingRef.current = true;
      setChecking(true);
      setStatusMessage('');
      try {
        const res = await mobileApiClient.confirmSatimOrder(String(targetOrderId), locale);
        setVerifiedAttempted(true);
        if (res.paid) {
          paidRef.current = true;
          clearCartRef.current();
          setPaidOrder(res.order);
          setStatusMessage(res.satimMessage);
          await notifyOrderConfirmed(res.order.orderNumber, isAr);
          return;
        }
        setStatusMessage(
          res.satimMessage ||
            (isAr ? 'لم يتم تأكيد الدفع بعد أو تم رفضه.' : 'Paiement non confirmé ou refusé.'),
        );
      } catch (err: any) {
        setVerifiedAttempted(true);
        setStatusMessage(err?.message || 'Erreur lors de la vérification du paiement.');
      } finally {
        checkingRef.current = false;
        setChecking(false);
      }
    },
    [currentOrderId, locale, isAr],
  );

  const verifyNowRef = useRef(verifyNow);
  verifyNowRef.current = verifyNow;

  useEffect(() => {
    const txKey = `${currentOrderId || ''}::${shouldAwaitReturn ? 'wait' : 'direct'}`;
    if (!currentOrderId) return;

    if (lastTxKeyRef.current !== `${currentOrderId}`) {
      lastTxKeyRef.current = `${currentOrderId}`;
      wasBackgroundRef.current = false;
      paidRef.current = false;
      setPaidOrder(null);
      setVerifiedAttempted(false);
      setStatusMessage('');
    }

    // Only auto-verify immediately when opened via deep link callback (not before external browser opens)
    if (!shouldAwaitReturn && !paidRef.current) {
      verifyNowRef.current(currentOrderId);
    }
    void txKey;
  }, [currentOrderId, shouldAwaitReturn]);

  useEffect(() => {
    const handleDeepLinkUrl = ({ url }: { url: string }) => {
      if (!url) return;
      const lower = url.toLowerCase();
      if (!lower.startsWith('gsfsimou://')) return;
      if (lower.startsWith('gsfsimou://checkout')) {
        router.replace('/checkout');
        return;
      }
      const deepOrderId =
        extractQueryParam(url, 'orderId') ||
        extractQueryParam(url, 'mdOrder') ||
        currentOrderId;
      if (deepOrderId && !paidRef.current) {
        verifyNowRef.current(deepOrderId);
      }
    };

    const linkSub = Linking.addEventListener('url', handleDeepLinkUrl);
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        wasBackgroundRef.current = true;
        return;
      }
      if (state === 'active' && wasBackgroundRef.current && !paidRef.current && currentOrderId) {
        wasBackgroundRef.current = false;
        verifyNowRef.current(currentOrderId);
      }
    });

    return () => {
      linkSub.remove();
      appSub.remove();
    };
  }, [currentOrderId, router]);

  useEffect(() => {
    mobileApiClient.getStoreConfig().then(setStoreConfig).catch(() => {});
  }, []);

  const handlePrintReceipt = async () => {
    if (!paidOrder || printing) return;
    setPrinting(true);
    try {
      const receipt = paidOrder.satimReceipt;
      const txId = receipt?.orderId || paidOrder.satimOrderId || String(currentOrderId);
      const respDesc =
        receipt?.respCodeDesc || receipt?.actionCodeDescription || statusMessage;
      const txDateTime = formatAlgeriaDateTime(receipt?.verifiedAt || paidOrder.updatedAt);
      const html = buildPrintableReceiptHtml({
        order: paidOrder,
        txId,
        respDesc,
        txDateTime,
        locale,
        storeConfig,
      });
      await Print.printAsync({ html });
    } catch (err: any) {
      Alert.alert(
        isAr ? 'خطأ' : 'Impression',
        err?.message || (isAr ? 'تعذر فتح شاشة الطباعة.' : 'Impossible d’ouvrir l’impression.'),
      );
    } finally {
      setPrinting(false);
    }
  };

  const handleSendEmail = async () => {
    const cleanEmail = emailInput.trim();
    const targetOrderId = paidOrder?.satimOrderId || paidOrder?.satimReceipt?.orderId || currentOrderId;
    if (!targetOrderId || sendingEmail) return;
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailMsg(
        isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Veuillez saisir une adresse e-mail valide.',
      );
      return;
    }
    setSendingEmail(true);
    setEmailMsg('');
    try {
      const res = await mobileApiClient.emailSatimReceipt(
        String(targetOrderId),
        cleanEmail,
        locale,
      );
      setEmailMsg(res.message);
      setEmailInput('');
    } catch (err: any) {
      setEmailMsg(err?.message || 'Erreur lors de l’envoi de l’e-mail.');
    } finally {
      setSendingEmail(false);
    }
  };

  if (paidOrder) {
    const receipt = paidOrder.satimReceipt;
    const txId = receipt?.orderId || paidOrder.satimOrderId || String(currentOrderId);
    const respDesc =
      receipt?.respCodeDesc || receipt?.actionCodeDescription || statusMessage;
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#FFFFFF',
          paddingBottom:
            Platform.OS === 'android'
              ? Math.max(keyboardPadding, insets.bottom)
              : 0,
        }}
        onLayout={onContainerLayout}
      >
        <KeyboardAvoidingView
          style={{ flex: 1, backgroundColor: '#FFFFFF' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.paidScroll}
            keyboardShouldPersistTaps="handled"
          >
            <Stack.Screen options={{ title: paidOrder.orderNumber, headerBackVisible: false }} />
            <Ionicons name="checkmark-circle" size={56} color="#059669" />
            <Text style={styles.title}>
              {isAr ? 'تم قبول الدفع وتأكيد الطلب' : 'Paiement accepté'}
            </Text>
            <Text style={styles.okMsg}>{respDesc}</Text>

            <View style={styles.receiptCard}>
              <Text style={[styles.line, isRTL && styles.rtlText]}>
                orderNumber : {paidOrder.orderNumber}
              </Text>
              <Text style={[styles.line, isRTL && styles.rtlText]}>orderId : {txId}</Text>
              <Text style={[styles.line, isRTL && styles.rtlText]}>
                approvalCode : {receipt?.approvalCode || '-'}
              </Text>
              <Text style={[styles.line, isRTL && styles.rtlText]}>
                respCode_desc : {respDesc || '-'}
              </Text>
              <Text style={[styles.line, isRTL && styles.rtlText]}>
                {isAr ? 'وسيلة الدفع : بطاقة CIB / الذهبية' : 'Mode : Carte CIB / EDAHABIA'}
              </Text>
              <Text style={[styles.line, isRTL && styles.rtlText]}>
                Date : {formatAlgeriaDateTime(receipt?.verifiedAt || paidOrder.updatedAt)}
              </Text>
              <Text style={[styles.line, isRTL && styles.rtlText]}>
                Montant : {paidOrder.totalDzd.toFixed(2)} DZD
              </Text>
              <View style={styles.helplineBox}>
                <Image
                  source={require('../../assets/satim/3020.png')}
                  style={styles.logo3020}
                  resizeMode="contain"
                />
                <Text style={styles.helpline}>
                  {isAr
                    ? 'في حالة وجود مشكلة في الدفع يرجى الاتصال بالرقم الأخضر : 3020'
                    : 'En cas de problème de paiement, veuillez contacter le numéro vert : 3020'}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handlePrintReceipt}
              disabled={printing}
              style={[styles.secondaryBtn, styles.actionRow, printing && { opacity: 0.6 }]}
            >
              {printing ? (
                <ActivityIndicator color="#1D1D1F" />
              ) : (
                <>
                  <Ionicons name="print-outline" size={18} color="#1D1D1F" />
                  <Text style={styles.secondaryBtnText}>
                    {isAr ? 'طباعة الوصل' : 'Imprimer le reçu'}
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => Linking.openURL(mobileApiClient.getSatimReceiptPdfUrl(txId, locale))}
              style={[styles.primaryBtn, styles.actionRow]}
            >
              <Ionicons name="download-outline" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {isAr ? 'تحميل الوصل PDF' : 'Télécharger le reçu PDF'}
              </Text>
            </Pressable>

            <View style={styles.emailBox}>
              <TextInput
                value={emailInput}
                onChangeText={setEmailInput}
                placeholder="email@exemple.dz"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.emailInput}
              />
              <Pressable
                onPress={handleSendEmail}
                disabled={sendingEmail}
                style={[styles.secondaryBtn, sendingEmail && { opacity: 0.6 }]}
              >
                {sendingEmail ? (
                  <ActivityIndicator color="#1D1D1F" />
                ) : (
                  <Text style={styles.secondaryBtnText}>
                    {isAr ? 'إرسال PDF بالبريد' : 'Envoyer PDF par e-mail'}
                  </Text>
                )}
              </Pressable>
              {emailMsg ? <Text style={styles.infoMsg}>{emailMsg}</Text> : null}
            </View>

            <Pressable onPress={() => router.replace('/(tabs)')} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>
                {isAr ? 'العودة للرئيسية' : 'Retour à l’accueil'}
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingBottom: Math.max(24, insets.bottom) }]}>
      <Stack.Screen
        options={{
          title: isAr ? 'التحقق من الدفع' : 'Paiement CIB / EDAHABIA',
          headerBackVisible: false,
        }}
      />
      <Ionicons name={checking ? 'sync-outline' : 'card-outline'} size={52} color="#0071E3" />
      <Text style={styles.title}>
        {isAr ? 'الدفع الإلكتروني (CIB / الذهبية)' : 'Paiement CIB / EDAHABIA'}
      </Text>
      <Text style={styles.desc}>
        {checking
          ? isAr
            ? 'جاري التحقق من حالة الدفع...'
            : 'Vérification du statut de votre paiement en cours...'
          : isAr
            ? 'بعد إتمام الدفع في المتصفح الخارجي، سيتم تأكيد الطلب تلقائياً أو يمكنك التحقق أدناه.'
            : 'Une fois le paiement effectué dans votre navigateur externe, la confirmation s’affiche automatiquement ou en appuyant ci-dessous.'}
      </Text>

      {statusMessage ? <Text style={styles.statusMsg}>{statusMessage}</Text> : null}

      {verifiedAttempted && statusMessage ? (
        <View style={styles.helplineBox}>
          <Image
            source={require('../../assets/satim/3020.png')}
            style={styles.logo3020}
            resizeMode="contain"
          />
          <Text style={styles.helpline}>
            {isAr
              ? 'في حالة وجود مشكلة في الدفع يرجى الاتصال بالرقم الأخضر : 3020'
              : 'En cas de problème de paiement, veuillez contacter le numéro vert : 3020'}
          </Text>
        </View>
      ) : null}

      <Pressable onPress={() => verifyNow()} disabled={checking} style={styles.primaryBtn}>
        {checking ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryBtnText}>
            {isAr ? 'التحقق من الدفع' : 'Vérifier le paiement'}
          </Text>
        )}
      </Pressable>

      {!verifiedAttempted && externalPaymentUrl ? (
        <Pressable
          onPress={() => Linking.openURL(externalPaymentUrl)}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryBtnText}>
            {isAr ? 'فتح صفحة الدفع في المتصفح' : 'Ouvrir dans le navigateur'}
          </Text>
        </Pressable>
      ) : null}

      <Pressable onPress={() => router.replace('/checkout')} style={styles.secondaryBtn}>
        <Text style={styles.secondaryBtnText}>
          {isAr ? 'العودة إلى الدفع' : 'Retour au checkout'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  paidScroll: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1D1D1F', textAlign: 'center' },
  desc: { fontSize: 14, color: '#6E6E73', textAlign: 'center', lineHeight: 20 },
  okMsg: { fontSize: 14, color: '#059669', fontWeight: '600', textAlign: 'center' },
  statusMsg: { fontSize: 13, color: '#B91C1C', fontWeight: '600', textAlign: 'center' },
  receiptCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    backgroundColor: '#FAFAFA',
    padding: 16,
    gap: 6,
  },
  line: { fontSize: 13, color: '#1D1D1F', fontWeight: '500' },
  helplineBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, width: '100%' },
  logo3020: { width: 52, height: 28 },
  helpline: { flex: 1, fontSize: 12, color: '#0071E3', fontWeight: '700' },
  emailBox: { width: '100%', gap: 8 },
  emailInput: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 14,
    fontSize: 14,
  },
  infoMsg: { fontSize: 12, color: '#1D1D1F', textAlign: 'center' },
  primaryBtn: {
    marginTop: 6,
    width: '100%',
    height: 48,
    borderRadius: 99,
    backgroundColor: '#1D1D1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: '#1D1D1F', fontSize: 14, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 8 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
