import { Ionicons } from '@expo/vector-icons';
import type { OrderDTO } from '@store/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMobileCart } from '../../src/context/CartContext';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient } from '../../src/lib/api';
import { notifyOrderConfirmed } from '../../src/lib/notifications';

export default function MobileSatimVerifyScreen() {
  const { orderId, orderNumber } = useLocalSearchParams<{
    orderId: string;
    orderNumber: string;
  }>();
  const router = useRouter();
  const { locale, isRTL } = useMobileLanguage();
  const { clearCart } = useMobileCart();

  const [checking, setChecking] = useState(false);
  const [paidOrder, setPaidOrder] = useState<OrderDTO | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [emailMsg, setEmailMsg] = useState('');

  const isAr = locale === 'ar';

  const verifyNow = useCallback(async () => {
    if (!orderId || checking) return;
    setChecking(true);
    setStatusMessage('');
    try {
      const res = await mobileApiClient.confirmSatimOrder(String(orderId), locale);
      if (res.paid) {
        clearCart();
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
      setStatusMessage(err?.message || 'Erreur lors de la vérification SATIM.');
    } finally {
      setChecking(false);
    }
  }, [orderId, checking, locale, isAr, clearCart]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        verifyNow();
      }
    });
    return () => sub.remove();
  }, [verifyNow]);

  const handleSendEmail = async () => {
    if (!orderId || !emailInput.trim()) return;
    setEmailMsg('');
    try {
      const res = await mobileApiClient.emailSatimReceipt(
        String(orderId),
        emailInput.trim(),
        locale,
      );
      setEmailMsg(res.message);
    } catch (err: any) {
      setEmailMsg(err?.message || 'Erreur');
    }
  };

  if (paidOrder) {
    const receipt = paidOrder.satimReceipt;
    const txId = receipt?.orderId || paidOrder.satimOrderId || String(orderId);
    return (
      <ScrollView contentContainerStyle={styles.paidScroll}>
        <Stack.Screen options={{ title: paidOrder.orderNumber }} />
        <Ionicons name="checkmark-circle" size={56} color="#059669" />
        <Text style={styles.title}>
          {isAr ? 'تم قبول الدفع وتأكيد الطلب' : 'Paiement accepté'}
        </Text>
        <Text style={styles.okMsg}>{statusMessage}</Text>

        <View style={styles.receiptCard}>
          <Text style={[styles.line, isRTL && styles.rtlText]}>
            orderNumber : {paidOrder.orderNumber}
          </Text>
          <Text style={[styles.line, isRTL && styles.rtlText]}>orderId : {txId}</Text>
          <Text style={[styles.line, isRTL && styles.rtlText]}>
            approvalCode : {receipt?.approvalCode || '-'}
          </Text>
          <Text style={[styles.line, isRTL && styles.rtlText]}>
            {isAr ? 'وسيلة الدفع : بطاقة CIB / الذهبية' : 'Mode : Carte CIB / EDAHABIA'}
          </Text>
          <Text style={[styles.line, isRTL && styles.rtlText]}>
            Date : {new Date(receipt?.verifiedAt || paidOrder.updatedAt).toLocaleString('fr-DZ')}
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
                ? 'في حالة وجود مشكلة في الدفع يرجى الاتصال بالرقم الأخضر SATIM : 3020'
                : 'En cas de problème de paiement, contactez le numéro vert SATIM : 3020'}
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
            style={styles.emailInput}
          />
          <Pressable onPress={handleSendEmail} style={styles.secondaryBtn}>
            <Text style={styles.secondaryBtnText}>
              {isAr ? 'إرسال PDF بالبريد' : 'Envoyer PDF par e-mail'}
            </Text>
          </Pressable>
          {emailMsg ? <Text style={styles.infoMsg}>{emailMsg}</Text> : null}
        </View>

        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>
            {isAr ? 'العودة للرئيسية' : 'Retour à l’accueil'}
          </Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{ title: isAr ? 'التحقق من الدفع' : 'Vérification SATIM' }}
      />
      <Ionicons name="card-outline" size={52} color="#0071E3" />
      <Text style={styles.title}>
        {isAr ? 'بوابة الدفع SATIM' : 'Paiement CIB / EDAHABIA'}
      </Text>
      {orderNumber ? <Text style={styles.orderNum}>{orderNumber}</Text> : null}
      <Text style={styles.desc}>
        {isAr
          ? 'بعد إتمام الدفع في المتصفح الخارجي، اضغط أدناه للتحقق من حالة الطلب.'
          : 'Une fois le paiement effectué dans votre navigateur, appuyez ci-dessous pour vérifier le statut.'}
      </Text>

      {statusMessage ? <Text style={styles.statusMsg}>{statusMessage}</Text> : null}

      <Text style={styles.helpline}>
        {isAr ? 'الرقم الأخضر SATIM : 3020' : 'Numéro vert SATIM : 3020'}
      </Text>

      <Pressable onPress={verifyNow} disabled={checking} style={styles.primaryBtn}>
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
  helplineBox: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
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
