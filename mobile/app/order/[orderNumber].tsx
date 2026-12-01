import { Ionicons } from '@expo/vector-icons';
import {
  formatDzd,
  ORDER_STATUS_META,
  pickLocalized,
  type OrderDTO,
  type StoreSettingsDTO,
} from '@store/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient, resolveMobileImageUrl } from '../../src/lib/api';

export default function MobileOrderConfirmationScreen() {
  const { orderNumber, token, phone } = useLocalSearchParams<{
    orderNumber: string;
    token?: string;
    phone?: string;
  }>();
  const router = useRouter();
  const { locale, isRTL, t } = useMobileLanguage();

  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [config, setConfig] = useState<StoreSettingsDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) return;
    Promise.all([
      mobileApiClient.getOrder(String(orderNumber), {
        token: token ? String(token) : undefined,
        phone: phone ? String(phone) : undefined,
      }),
      mobileApiClient.getStoreConfig().catch(() => null),
    ])
      .then(([ord, cfg]) => {
        setOrder(ord);
        if (cfg) setConfig(cfg);
      })
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderNumber, token, phone]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0071E3" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Commande introuvable</Text>
        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.homeBtn}>
          <Text style={styles.homeBtnText}>{t.order.backHome}</Text>
        </Pressable>
      </View>
    );
  }

  const statusMeta = ORDER_STATUS_META[order.orderStatus];

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: order.orderNumber }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroBox}>
          <Ionicons name="checkmark-circle" size={52} color="#059669" />
          <Text style={styles.title}>{t.order.title}</Text>
          <Text style={styles.subtitle}>{t.order.subtitle}</Text>
          <View style={styles.orderPill}>
            <Text style={styles.orderNum}>{order.orderNumber}</Text>
            <Text style={styles.statusText}>
              {pickLocalized(statusMeta.labelFr, statusMeta.labelAr, locale)}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={[styles.cardTitle, isRTL && styles.rtlText]}>{t.order.customer}</Text>
          <Text style={[styles.line, isRTL && styles.rtlText]}>{order.customerName}</Text>
          <Text style={styles.muted}>{order.phone}</Text>
          <Text style={[styles.line, isRTL && styles.rtlText]}>
            {order.wilayaCode} - {pickLocalized(order.wilayaNameFr, order.wilayaNameAr, locale)},{' '}
            {order.commune}
          </Text>
          <Text style={[styles.muted, isRTL && styles.rtlText]}>{order.address}</Text>
        </View>

        <View style={styles.card}>
          <Text style={[styles.cardTitle, isRTL && styles.rtlText]}>{t.order.products}</Text>
          {order.items.map((item, idx) => (
            <View key={idx} style={[styles.itemRow, isRTL && styles.rowReverse]}>
              <Image
                source={{ uri: resolveMobileImageUrl(item.productImage) }}
                style={styles.itemImg}
                resizeMode="contain"
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, isRTL && styles.rtlText]}>
                  {pickLocalized(item.productNameFr, item.productNameAr, locale)}
                </Text>
                <Text style={styles.muted}>
                  {item.variantName ? `${item.variantName} · ` : ''}
                  {formatDzd(item.unitPriceDzd, locale)} × {item.quantity}
                </Text>
              </View>
              <Text style={styles.itemTotal}>{formatDzd(item.lineTotalDzd, locale)}</Text>
            </View>
          ))}

          <View style={styles.totals}>
            <View style={[styles.totRow, isRTL && styles.rowReverse]}>
              <Text style={styles.muted}>{t.order.subtotal}</Text>
              <Text style={styles.line}>{formatDzd(order.subtotalDzd, locale)}</Text>
            </View>
            <View style={[styles.totRow, isRTL && styles.rowReverse]}>
              <Text style={styles.muted}>{t.order.deliveryFee}</Text>
              <Text style={styles.line}>{formatDzd(order.deliveryFeeDzd, locale)}</Text>
            </View>
            <View style={[styles.totRow, styles.totFinal, isRTL && styles.rowReverse]}>
              <Text style={styles.totLabel}>{t.order.total}</Text>
              <Text style={styles.totVal}>{formatDzd(order.totalDzd, locale)}</Text>
            </View>
          </View>
        </View>

        {config && (
          <View style={styles.card}>
            <Text style={[styles.cardTitle, isRTL && styles.rtlText]}>{t.order.contactHelp}</Text>
            <Text style={styles.muted}>{config.phone}</Text>
            <Text style={styles.muted}>{config.email}</Text>
          </View>
        )}

        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.homeBtn}>
          <Text style={styles.homeBtnText}>{t.order.backHome}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  errorTitle: { fontSize: 18, fontWeight: '700', color: '#DC2626' },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  heroBox: {
    borderRadius: 24,
    backgroundColor: '#F5F5F7',
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E5E7',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#1D1D1F', textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#6E6E73', textAlign: 'center' },
  orderPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5E5E7',
  },
  orderNum: { fontSize: 14, fontWeight: '700', color: '#1D1D1F' },
  statusText: { fontSize: 12, fontWeight: '700', color: '#0071E3' },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    padding: 16,
    gap: 6,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1D1D1F', marginBottom: 4 },
  line: { fontSize: 13, fontWeight: '600', color: '#1D1D1F' },
  muted: { fontSize: 12, color: '#6E6E73' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F7',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  itemImg: { width: 48, height: 48, borderRadius: 10, backgroundColor: '#F5F5F7' },
  itemName: { fontSize: 13, fontWeight: '600', color: '#1D1D1F' },
  itemTotal: { fontSize: 13, fontWeight: '700', color: '#1D1D1F' },
  totals: { marginTop: 8, gap: 6 },
  totRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totFinal: { borderTopWidth: 1, borderTopColor: '#E5E5E7', paddingTop: 8, marginTop: 4 },
  totLabel: { fontSize: 15, fontWeight: '700', color: '#1D1D1F' },
  totVal: { fontSize: 16, fontWeight: '800', color: '#1D1D1F' },
  homeBtn: {
    backgroundColor: '#1D1D1F',
    borderRadius: 99,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  homeBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
