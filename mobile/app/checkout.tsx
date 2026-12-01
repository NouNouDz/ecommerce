import { Ionicons } from '@expo/vector-icons';
import {
  ApiError,
  formatDzd,
  pickLocalized,
  validateCheckoutFields,
  type CaptchaChallengeDTO,
  type DeliveryWilayaDTO,
  type PaymentMethod,
  type StoreSettingsDTO,
} from '@store/shared';
import { Stack, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMobileCart } from '../src/context/CartContext';
import { useMobileLanguage } from '../src/context/LanguageContext';
import { mobileApiClient } from '../src/lib/api';
import { notifyOrderConfirmed } from '../src/lib/notifications';

export default function MobileCheckoutScreen() {
  const router = useRouter();
  const { locale, isRTL, t } = useMobileLanguage();
  const { items, subtotalDzd, clearCart, toCartInputs } = useMobileCart();

  const [wilayas, setWilayas] = useState<DeliveryWilayaDTO[]>([]);
  const [storeConfig, setStoreConfig] = useState<StoreSettingsDTO | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [commune, setCommune] = useState('');
  const [address, setAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [captcha, setCaptcha] = useState<CaptchaChallengeDTO | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  const [errorText, setErrorText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pickerType, setPickerType] = useState<'wilaya' | 'commune' | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const loadCaptcha = useCallback(() => {
    mobileApiClient
      .getCaptcha()
      .then((c) => {
        setCaptcha(c);
        setCaptchaAnswer('');
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCaptcha();
    Promise.all([
      mobileApiClient.getDeliveryWilayas(),
      mobileApiClient.getStoreConfig().catch(() => null),
    ])
      .then(([wData, cfg]) => {
        setWilayas(wData);
        if (cfg) setStoreConfig(cfg);
        const def = wData.find((w) => w.wilayaCode === '16') || wData[0];
        if (def) {
          setWilayaCode(def.wilayaCode);
          setCommune(def.communes[0]?.nameFr || '');
        }
      })
      .catch(() => {});
  }, [loadCaptcha]);

  const selectedWilaya = wilayas.find((w) => w.wilayaCode === wilayaCode);
  const communes = selectedWilaya?.communes || [];
  const deliveryFee = selectedWilaya?.feeDzd ?? 0;
  const total = subtotalDzd + deliveryFee;
  const satimEnabled = storeConfig?.paymentMethods.satim.enabled ?? false;
  const isAr = locale === 'ar';

  const handleConfirm = async () => {
    setErrorText('');
    const issues = validateCheckoutFields({
      customerName,
      phone,
      wilayaCode,
      commune,
      address,
      paymentMethod,
      itemsCount: items.length,
    });

    if (issues.length > 0) {
      const firstCode = issues[0].code as keyof typeof t.checkout.errors;
      setErrorText(t.checkout.errors[firstCode] || 'Validation error');
      return;
    }

    if (!acceptedTerms) {
      setErrorText(
        isAr
          ? 'يرجى الموافقة على شروط البيع والدفع الإلكتروني.'
          : 'Veuillez accepter les conditions générales de vente et de paiement en ligne.',
      );
      return;
    }

    if (paymentMethod === 'satim' && (!captcha || captchaAnswer.trim().length < 4)) {
      setErrorText(
        isAr
          ? 'يرجى إدخال رمز التحقق Captcha.'
          : 'Veuillez saisir le code anti-robot Captcha.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await mobileApiClient.createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        wilayaCode,
        commune,
        address: address.trim(),
        deliveryInstructions: instructions.trim() || undefined,
        paymentMethod,
        locale,
        acceptedTerms,
        captchaToken: captcha?.token,
        captchaAnswer: captchaAnswer.trim(),
        items: toCartInputs(),
      });

      if (res.redirectUrl && res.order.satimOrderId) {
        // Open SATIM in independent external browser (never WebView)
        await Linking.openURL(res.redirectUrl);
        router.replace({
          pathname: '/order/satim-verify',
          params: {
            orderId: res.order.satimOrderId,
            orderNumber: res.order.orderNumber,
          },
        });
        return;
      }

      clearCart();
      await notifyOrderConfirmed(res.order.orderNumber, locale === 'ar');

      router.replace({
        pathname: '/order/[orderNumber]',
        params: {
          orderNumber: res.order.orderNumber,
          token: res.order.receiptToken || '',
        },
      });
    } catch (err) {
      if (paymentMethod === 'satim') loadCaptcha();
      if (err instanceof ApiError) setErrorText(err.message);
      else setErrorText('Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredWilayas = wilayas.filter((w) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      w.wilayaCode.includes(q) ||
      w.wilayaNameFr.toLowerCase().includes(q) ||
      w.wilayaNameAr.includes(q)
    );
  });

  const filteredCommunes = communes.filter((c) => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return true;
    return c.nameFr.toLowerCase().includes(q) || c.nameAr.includes(q);
  });

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: t.checkout.title }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {errorText ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorText}</Text>
          </View>
        ) : null}

        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.fullName}</Text>
          <TextInput
            value={customerName}
            onChangeText={setCustomerName}
            placeholder={t.checkout.fullNamePh}
            style={[styles.input, isRTL && styles.rtlText]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.phone}</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder={t.checkout.phonePh}
            keyboardType="phone-pad"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.wilaya}</Text>
          <Pressable
            onPress={() => {
              setPickerSearch('');
              setPickerType('wilaya');
            }}
            style={[styles.selector, isRTL && styles.rowReverse]}
          >
            <Text style={styles.selectorText}>
              {selectedWilaya
                ? `${selectedWilaya.wilayaCode} - ${pickLocalized(
                    selectedWilaya.wilayaNameFr,
                    selectedWilaya.wilayaNameAr,
                    locale,
                  )}`
                : t.checkout.selectWilaya}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#6E6E73" />
          </Pressable>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.commune}</Text>
          <Pressable
            onPress={() => {
              setPickerSearch('');
              setPickerType('commune');
            }}
            style={[styles.selector, isRTL && styles.rowReverse]}
          >
            <Text style={styles.selectorText}>
              {commune
                ? pickLocalized(
                    communes.find((c) => c.nameFr === commune)?.nameFr || commune,
                    communes.find((c) => c.nameFr === commune)?.nameAr || commune,
                    locale,
                  )
                : t.checkout.selectCommune}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#6E6E73" />
          </Pressable>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.address}</Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder={t.checkout.addressPh}
            style={[styles.input, isRTL && styles.rtlText]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.instructions}</Text>
          <TextInput
            value={instructions}
            onChangeText={setInstructions}
            placeholder={t.checkout.instructionsPh}
            style={[styles.input, isRTL && styles.rtlText]}
          />
        </View>

        {/* Payment */}
        <View style={styles.field}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{t.checkout.payment}</Text>
          <Pressable
            onPress={() => setPaymentMethod('cod')}
            style={[
              styles.payCard,
              paymentMethod === 'cod' && styles.payCardActive,
              isRTL && styles.rowReverse,
            ]}
          >
            <Ionicons name="cash-outline" size={20} color="#0071E3" />
            <Text style={styles.payTitle}>{t.checkout.cod}</Text>
          </Pressable>

          <Pressable
            disabled={!satimEnabled}
            onPress={() => satimEnabled && setPaymentMethod('satim')}
            style={[
              styles.payCard,
              paymentMethod === 'satim' && styles.payCardActive,
              !satimEnabled && styles.payDisabled,
              isRTL && styles.rowReverse,
            ]}
          >
            <Ionicons
              name="card-outline"
              size={20}
              color={satimEnabled ? '#0071E3' : '#9CA3AF'}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.payTitle}>{t.checkout.satim}</Text>
              <Text style={styles.paySub}>
                {satimEnabled
                  ? isAr
                    ? storeConfig?.paymentMethods.satim.statusNoteAr || 'بطاقة CIB / الذهبية'
                    : storeConfig?.paymentMethods.satim.statusNoteFr || 'Carte CIB / Edahabia'
                  : isAr
                    ? 'قريباً — بانتظار اعتماد SATIM'
                    : 'Bientôt disponible (en attente d’approbation SATIM)'}
              </Text>
            </View>
            <View style={styles.logoPill}>
              <Image
                source={require('../assets/satim/logo-interoperabilite-final.png')}
                style={styles.cibLogoImg}
                resizeMode="contain"
              />
            </View>
          </Pressable>
        </View>

        {/* Highlighted Summary */}
        <View style={styles.summary}>
          <View style={[styles.sumRow, isRTL && styles.rowReverse]}>
            <Text style={styles.sumLabel}>{t.checkout.subtotal}</Text>
            <Text style={styles.sumVal}>{formatDzd(subtotalDzd, locale)}</Text>
          </View>
          <View style={[styles.sumRow, isRTL && styles.rowReverse]}>
            <Text style={styles.sumLabel}>{t.checkout.deliveryFee}</Text>
            <Text style={styles.sumVal}>{formatDzd(deliveryFee, locale)}</Text>
          </View>
          <View style={styles.totalHighlightBox}>
            <Text style={[styles.sumTotalLabel, isRTL && styles.rtlText]}>
              {t.checkout.total}
            </Text>
            <Text style={styles.sumTotalVal}>
              {total.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD
            </Text>
          </View>
        </View>

        {/* Sales & Online Payment Terms */}
        <View style={styles.termsBox}>
          <Text style={[styles.termsTitle, isRTL && styles.rtlText]}>
            {isAr
              ? 'الشروط العامة للبيع والدفع الإلكتروني (CIB / الذهبية)'
              : 'Conditions générales de vente et de paiement en ligne'}
          </Text>
          <Text style={[styles.termsBody, isRTL && styles.rtlText]}>
            {isAr
              ? 'المنتجات المعروضة سلع مادية مسعرة بالدينار الجزائري. يتم الدفع ببطاقة CIB أو الذهبية حصرياً عبر منصة SATIM الآمنة دون حفظ أي بيانات مصرفية. للاستفسار حول الدفع: الرقم الأخضر 3020.'
              : 'Les produits vendus sont des biens physiques facturés en DZD. Le paiement par carte CIB / EDAHABIA s’effectue sur la plateforme sécurisée SATIM. En cas de problème : N° vert SATIM 3020.'}
          </Text>
          <Pressable
            onPress={() => setAcceptedTerms((v) => !v)}
            style={[styles.checkRow, isRTL && styles.rowReverse]}
          >
            <Ionicons
              name={acceptedTerms ? 'checkbox' : 'square-outline'}
              size={22}
              color={acceptedTerms ? '#0071E3' : '#6E6E73'}
            />
            <Text style={[styles.checkLabel, isRTL && styles.rtlText]}>
              {isAr
                ? 'أقر بقراءة والموافقة على شروط البيع وشروط الدفع الإلكتروني.'
                : 'J’ai lu et j’accepte les conditions de vente et de paiement en ligne.'}
            </Text>
          </Pressable>
        </View>

        {/* Captcha */}
        <View style={styles.captchaBox}>
          <View style={[styles.captchaHead, isRTL && styles.rowReverse]}>
            <Text style={styles.label}>
              {isAr ? 'رمز التحقق (Captcha)' : 'Code de sécurité (Captcha)'}
            </Text>
            <Pressable onPress={loadCaptcha}>
              <Text style={styles.refreshLink}>{isAr ? 'تحديث' : 'Actualiser'}</Text>
            </Pressable>
          </View>
          <View style={[styles.captchaRow, isRTL && styles.rowReverse]}>
            {captcha?.imageDataUri ? (
              <Image source={{ uri: captcha.imageDataUri }} style={styles.captchaImg} resizeMode="contain" />
            ) : null}
            <TextInput
              value={captchaAnswer}
              onChangeText={(txt) => setCaptchaAnswer(txt.toUpperCase())}
              placeholder={isAr ? 'الرمز' : 'Code'}
              autoCapitalize="characters"
              style={styles.captchaInput}
            />
          </View>
        </View>

        {paymentMethod === 'satim' ? (
          <Pressable
            disabled={submitting}
            onPress={handleConfirm}
            style={[styles.satimBtn, submitting && { opacity: 0.55 }]}
          >
            <View style={styles.logoPill}>
              <Image
                source={require('../assets/satim/logo-interoperabilite-final.png')}
                style={styles.cibLogoImg}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.confirmText}>
              {submitting
                ? t.checkout.submitting
                : isAr
                  ? 'الدفع عبر SATIM'
                  : 'Payer via SATIM'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            disabled={submitting}
            onPress={handleConfirm}
            style={[styles.confirmBtn, submitting && { opacity: 0.55 }]}
          >
            <Text style={styles.confirmText}>
              {submitting ? t.checkout.submitting : t.checkout.confirmBtn}
            </Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Wilaya / Commune Searchable Modal */}
      <Modal visible={pickerType !== null} animationType="slide" onRequestClose={() => setPickerType(null)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {pickerType === 'wilaya' ? t.checkout.wilaya : t.checkout.commune}
            </Text>
            <Pressable onPress={() => setPickerType(null)}>
              <Ionicons name="close" size={24} color="#1D1D1F" />
            </Pressable>
          </View>
          <TextInput
            value={pickerSearch}
            onChangeText={setPickerSearch}
            placeholder={t.checkout.search}
            style={styles.modalSearch}
          />
          {pickerType === 'wilaya' ? (
            <FlatList
              data={filteredWilayas}
              keyExtractor={(item) => item.wilayaCode}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setWilayaCode(item.wilayaCode);
                    setCommune(item.communes[0]?.nameFr || '');
                    setPickerType(null);
                  }}
                  style={styles.modalRow}
                >
                  <Text style={styles.modalRowText}>
                    {item.wilayaCode} - {pickLocalized(item.wilayaNameFr, item.wilayaNameAr, locale)}
                  </Text>
                  <Text style={styles.modalFee}>{formatDzd(item.feeDzd, locale)}</Text>
                </Pressable>
              )}
            />
          ) : (
            <FlatList
              data={filteredCommunes}
              keyExtractor={(item) => item.nameFr}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setCommune(item.nameFr);
                    setPickerType(null);
                  }}
                  style={styles.modalRow}
                >
                  <Text style={styles.modalRowText}>
                    {pickLocalized(item.nameFr, item.nameAr, locale)}
                  </Text>
                </Pressable>
              )}
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  errorText: { fontSize: 13, color: '#B91C1C', fontWeight: '600' },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: '#1D1D1F' },
  input: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#1D1D1F',
    backgroundColor: '#FFFFFF',
  },
  selector: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  selectorText: { fontSize: 14, color: '#1D1D1F' },
  rowReverse: { flexDirection: 'row-reverse' },
  payCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
  },
  payCardActive: { borderColor: '#0071E3', backgroundColor: '#F0F7FF' },
  payDisabled: { opacity: 0.6, backgroundColor: '#FAFAFA' },
  payTitle: { fontSize: 14, fontWeight: '600', color: '#1D1D1F' },
  paySub: { fontSize: 11, color: '#6E6E73' },
  logoPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#E5E5E7',
  },
  cibLogoImg: { width: 58, height: 24 },
  summary: {
    backgroundColor: '#FAFAFA',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    padding: 16,
    gap: 8,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumLabel: { fontSize: 13, color: '#6E6E73' },
  sumVal: { fontSize: 13, fontWeight: '600', color: '#1D1D1F' },
  totalHighlightBox: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#1D1D1F',
    backgroundColor: '#FFFFFF',
    padding: 12,
    gap: 2,
  },
  sumTotalLabel: { fontSize: 12, fontWeight: '700', color: '#6E6E73' },
  sumTotalVal: { fontSize: 22, fontWeight: '800', color: '#1D1D1F' },
  termsBox: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    backgroundColor: '#FFFFFF',
    padding: 14,
    gap: 8,
  },
  termsTitle: { fontSize: 12, fontWeight: '700', color: '#1D1D1F' },
  termsBody: { fontSize: 11, color: '#6E6E73', lineHeight: 17 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 },
  checkLabel: { flex: 1, fontSize: 12, color: '#1D1D1F', fontWeight: '500' },
  captchaBox: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    backgroundColor: '#FFFFFF',
    padding: 14,
    gap: 8,
  },
  captchaHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refreshLink: { fontSize: 12, fontWeight: '600', color: '#0071E3' },
  captchaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  captchaImg: { width: 150, height: 50, borderRadius: 10, backgroundColor: '#F5F5F7' },
  captchaInput: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 3,
  },
  satimBtn: {
    minHeight: 52,
    borderRadius: 99,
    backgroundColor: '#0055A5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  confirmBtn: {
    height: 50,
    borderRadius: 99,
    backgroundColor: '#1D1D1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  modalContainer: { flex: 1, backgroundColor: '#FFFFFF', paddingTop: 50 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1D1D1F' },
  modalSearch: {
    margin: 14,
    height: 44,
    borderRadius: 99,
    backgroundColor: '#F5F5F7',
    paddingHorizontal: 16,
    fontSize: 14,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F7',
  },
  modalRowText: { fontSize: 15, color: '#1D1D1F' },
  modalFee: { fontSize: 13, fontWeight: '600', color: '#0071E3' },
});
