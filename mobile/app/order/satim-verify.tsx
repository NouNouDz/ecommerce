import { Ionicons } from '@expo/vector-icons';
import type { OrderDTO } from '@store/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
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
import { WebView } from 'react-native-webview';
import { useMobileCart } from '../../src/context/CartContext';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { useAndroidKeyboardPadding } from '../../src/hooks/useAndroidKeyboardPadding';
import { mobileApiClient } from '../../src/lib/api';
import { notifyOrderConfirmed } from '../../src/lib/notifications';

const WEBVIEW_FOCUS_SCROLL_JS = `
  (function() {
    if (window.__gsfFocusScrollAttached) return;
    window.__gsfFocusScrollAttached = true;
    document.addEventListener('focusin', function(e) {
      var el = e.target;
      if (!el || !el.scrollIntoView) return;
      setTimeout(function() {
        try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
      }, 260);
    }, true);
  })();
  true;
`;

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

function isPaymentCallbackUrl(url: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (lower.startsWith('gsfsimou://')) return true;
  const pathOnly = lower.split('#')[0].split('?')[0];
  return (
    pathOnly.endsWith('/order/payment-return') ||
    pathOnly.endsWith('/order/payment-failed')
  );
}

export default function MobileSatimVerifyScreen() {
  const { orderId, paymentUrl } = useLocalSearchParams<{
    orderId: string;
    paymentUrl?: string;
  }>();
  const router = useRouter();
  const { locale, isRTL } = useMobileLanguage();
  const { clearCart } = useMobileCart();
  const insets = useSafeAreaInsets();
  const { keyboardPadding, onContainerLayout } = useAndroidKeyboardPadding();

  const currentOrderId = Array.isArray(orderId) ? orderId[0] : orderId;
  const initialPaymentUrl = Array.isArray(paymentUrl) ? paymentUrl[0] : paymentUrl;

  const [activePaymentUrl, setActivePaymentUrl] = useState(initialPaymentUrl || '');
  const [showWebView, setShowWebView] = useState(Boolean(initialPaymentUrl));
  const [webLoading, setWebLoading] = useState(true);
  const [webError, setWebError] = useState('');
  const [canGoBack, setCanGoBack] = useState(false);

  const [checking, setChecking] = useState(false);
  const [verifiedAttempted, setVerifiedAttempted] = useState(false);
  const [paidOrder, setPaidOrder] = useState<OrderDTO | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState('');

  const webViewRef = useRef<WebView<{}>>(null);
  const lastTxKeyRef = useRef('');
  const callbackHandledRef = useRef(false);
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

  const handleWebViewCallback = useCallback(
    (url: string) => {
      if (callbackHandledRef.current) return;
      callbackHandledRef.current = true;
      setShowWebView(false);
      setActivePaymentUrl('');

      const lower = url.toLowerCase();
      if (lower.startsWith('gsfsimou://checkout')) {
        router.replace('/checkout');
        return;
      }

      const callbackOrderId =
        extractQueryParam(url, 'orderId') ||
        extractQueryParam(url, 'mdOrder') ||
        currentOrderId;
      verifyNowRef.current(callbackOrderId);
    },
    [currentOrderId, router],
  );

  const handleCloseWebView = useCallback(() => {
    if (callbackHandledRef.current) return;
    callbackHandledRef.current = true;
    setShowWebView(false);
    setActivePaymentUrl('');
    verifyNowRef.current(currentOrderId);
  }, [currentOrderId]);

  useEffect(() => {
    const txKey = `${currentOrderId || ''}::${initialPaymentUrl || ''}`;
    if (!txKey || lastTxKeyRef.current === txKey) return;
    lastTxKeyRef.current = txKey;

    callbackHandledRef.current = false;
    paidRef.current = false;
    setPaidOrder(null);
    setVerifiedAttempted(false);
    setStatusMessage('');
    setWebError('');

    if (initialPaymentUrl) {
      setActivePaymentUrl(initialPaymentUrl);
      setShowWebView(true);
      setWebLoading(true);
    } else {
      setActivePaymentUrl('');
      setShowWebView(false);
      if (currentOrderId) {
        verifyNowRef.current(currentOrderId);
      }
    }
  }, [currentOrderId, initialPaymentUrl]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !showWebView && !paidRef.current && currentOrderId) {
        verifyNowRef.current(currentOrderId);
      }
    });
    return () => sub.remove();
  }, [currentOrderId, showWebView]);

  useEffect(() => {
    if (!showWebView) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      handleCloseWebView();
      return true;
    });
    return () => sub.remove();
  }, [showWebView, canGoBack, handleCloseWebView]);

  const handleSendEmail = async () => {
    const cleanEmail = emailInput.trim();
    if (!orderId || sendingEmail) return;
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
        String(orderId),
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

  if (showWebView && activePaymentUrl) {
    return (
      <View
        style={[
          styles.webContainer,
          {
            paddingBottom:
              Platform.OS === 'android'
                ? Math.max(keyboardPadding, insets.bottom)
                : insets.bottom,
          },
        ]}
        onLayout={onContainerLayout}
      >
        <Stack.Screen
          options={{
            title: isAr ? 'الدفع CIB / الذهبية' : 'Paiement CIB / EDAHABIA',
            headerBackVisible: false,
            headerRight: () => (
              <Pressable onPress={handleCloseWebView} style={styles.webCloseBtn}>
                <Text style={styles.webCloseText}>{isAr ? 'إلغاء' : 'Fermer'}</Text>
              </Pressable>
            ),
          }}
        />
        {webLoading && !webError ? (
          <View style={styles.webProgressRow}>
            <ActivityIndicator size="small" color="#0071E3" />
            <Text style={styles.webProgressText}>
              {isAr ? 'جاري تحميل صفحة الدفع الآمنة...' : 'Chargement de la page de paiement...'}
            </Text>
          </View>
        ) : null}

        {webError ? (
          <View style={styles.webErrorBox}>
            <Ionicons name="warning-outline" size={44} color="#B91C1C" />
            <Text style={styles.statusMsg}>{webError}</Text>
            <Pressable
              onPress={() => {
                setWebError('');
                setWebLoading(true);
                webViewRef.current?.reload();
              }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{isAr ? 'إعادة المحاولة' : 'Réessayer'}</Text>
            </Pressable>
            <Pressable onPress={handleCloseWebView} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>
                {isAr ? 'التحقق أو العودة' : 'Vérifier ou revenir'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <WebView<{}>
            ref={webViewRef}
            source={{ uri: activePaymentUrl }}
            style={{ flex: 1 }}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            sharedCookiesEnabled
            setSupportMultipleWindows={false}
            mixedContentMode="compatibility"
            allowsBackForwardNavigationGestures
            injectedJavaScript={WEBVIEW_FOCUS_SCROLL_JS}
            originWhitelist={['https://*', 'http://*', 'gsfsimou://*']}
            onLoadStart={(e) => {
              setWebLoading(true);
              if (isPaymentCallbackUrl(e.nativeEvent.url)) {
                handleWebViewCallback(e.nativeEvent.url);
              }
            }}
            onLoadEnd={() => {
              setWebLoading(false);
              webViewRef.current?.injectJavaScript(WEBVIEW_FOCUS_SCROLL_JS);
            }}
            onError={(e) => {
              setWebLoading(false);
              setWebError(
                e.nativeEvent.description ||
                  (isAr ? 'تعذر تحميل صفحة الدفع.' : 'Impossible de charger la page de paiement.'),
              );
            }}
            onShouldStartLoadWithRequest={(req) => {
              if (isPaymentCallbackUrl(req.url)) {
                handleWebViewCallback(req.url);
                return false;
              }
              return true;
            }}
            onNavigationStateChange={(navState) => {
              setCanGoBack(navState.canGoBack);
              if (isPaymentCallbackUrl(navState.url)) {
                handleWebViewCallback(navState.url);
              }
            }}
            onMessage={(event) => {
              try {
                const payload = JSON.parse(event.nativeEvent.data || '{}') as {
                  type?: string;
                  orderId?: string;
                };
                if (payload.type === 'SATIM_CALLBACK') {
                  if (callbackHandledRef.current) return;
                  callbackHandledRef.current = true;
                  setShowWebView(false);
                  setActivePaymentUrl('');
                  verifyNowRef.current(payload.orderId || currentOrderId);
                }
              } catch {
                // Ignore unrelated postMessages from bank/ACS pages
              }
            }}
          />
        )}
      </View>
    );
  }

  if (paidOrder) {
    const receipt = paidOrder.satimReceipt;
    const txId = receipt?.orderId || paidOrder.satimOrderId || String(orderId);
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
          <Stack.Screen options={{ title: paidOrder.orderNumber }} />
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
            onPress={() => Linking.openURL(mobileApiClient.getSatimReceiptPdfUrl(txId, locale))}
            style={styles.primaryBtn}
          >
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
    <View style={styles.container}>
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
            ? 'اضغط أدناه للتحقق من حالة الدفع أو العودة إلى صفحة الطلب.'
            : 'Appuyez ci-dessous pour vérifier le paiement ou retourner au checkout.'}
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

      <Pressable onPress={() => router.replace('/checkout')} style={styles.secondaryBtn}>
        <Text style={styles.secondaryBtnText}>
          {isAr ? 'العودة إلى الدفع' : 'Retour au checkout'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webCloseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: '#F5F5F7',
  },
  webCloseText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1D1D1F',
  },
  webProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    backgroundColor: '#F5F5F7',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  webProgressText: {
    fontSize: 12,
    color: '#6E6E73',
    fontWeight: '500',
  },
  webErrorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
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
  orderNum: { fontSize: 14, fontWeight: '700', color: '#0071E3' },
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
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
