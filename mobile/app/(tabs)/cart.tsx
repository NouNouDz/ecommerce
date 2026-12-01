import { Ionicons } from '@expo/vector-icons';
import {
  formatDzd,
  pickLocalized,
  type CartValidationResult,
} from '@store/shared';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileCart } from '../../src/context/CartContext';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient, resolveMobileImageUrl } from '../../src/lib/api';

export default function MobileCartScreen() {
  const router = useRouter();
  const { locale, isRTL, t } = useMobileLanguage();
  const { items, subtotalDzd, updateQuantity, removeItem, toCartInputs } = useMobileCart();
  const [validation, setValidation] = useState<CartValidationResult | null>(null);

  useEffect(() => {
    if (items.length === 0) {
      setValidation(null);
      return;
    }
    mobileApiClient
      .validateCart(toCartInputs())
      .then(setValidation)
      .catch(() => {});
  }, [items]);

  const effectiveSubtotal = validation ? validation.subtotalDzd : subtotalDzd;
  const hasStockIssues = Boolean(validation && !validation.valid);

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.emptySafe}>
        <Ionicons name="bag-outline" size={52} color="#1D1D1F" />
        <Text style={styles.emptyTitle}>{t.cart.emptyTitle}</Text>
        <Text style={styles.emptySub}>{t.cart.emptySub}</Text>
        <Pressable
          onPress={() => router.push('/(tabs)/shop')}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>{t.cart.browseBtn}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, isRTL && styles.rtlText]}>{t.cart.title}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {hasStockIssues && (
          <View style={styles.warnBanner}>
            <Text style={styles.warnText}>{t.cart.stockIssue}</Text>
          </View>
        )}

        {items.map((item) => {
          const line = validation?.items.find(
            (v) =>
              v.productId === item.productId &&
              (v.variantName || '') === (item.variantName || ''),
          );
          const liveMax = line ? line.availableStock : item.maxStock;
          const livePrice = line ? line.unitPriceDzd : item.priceDzd;

          return (
            <View
              key={`${item.productId}-${item.variantName || 'std'}`}
              style={[styles.card, isRTL && styles.rowReverse]}
            >
              <Image
                source={{ uri: resolveMobileImageUrl(item.image) }}
                style={styles.thumb}
                resizeMode="contain"
              />
              <View style={styles.details}>
                <Text style={[styles.name, isRTL && styles.rtlText]} numberOfLines={2}>
                  {pickLocalized(item.nameFr, item.nameAr, locale)}
                </Text>
                {item.variantName ? (
                  <Text style={[styles.variant, isRTL && styles.rtlText]}>
                    {item.variantName}
                  </Text>
                ) : null}
                <Text style={styles.price}>{formatDzd(livePrice, locale)}</Text>

                <View style={[styles.controls, isRTL && styles.rowReverse]}>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() =>
                        updateQuantity(item.productId, item.variantName, item.quantity - 1)
                      }
                      style={styles.stepBtn}
                    >
                      <Ionicons name="remove" size={16} color="#1D1D1F" />
                    </Pressable>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <Pressable
                      disabled={item.quantity >= liveMax}
                      onPress={() =>
                        updateQuantity(item.productId, item.variantName, item.quantity + 1)
                      }
                      style={styles.stepBtn}
                    >
                      <Ionicons name="add" size={16} color="#1D1D1F" />
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={() => removeItem(item.productId, item.variantName)}
                    style={styles.removeBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color="#DC2626" />
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={[styles.totalRow, isRTL && styles.rowReverse]}>
          <Text style={styles.totalLabel}>{t.cart.subtotal}</Text>
          <Text style={styles.totalVal}>{formatDzd(effectiveSubtotal, locale)}</Text>
        </View>
        <Pressable
          disabled={hasStockIssues}
          onPress={() => router.push('/checkout')}
          style={[styles.checkoutBtn, hasStockIssues && { opacity: 0.5 }]}
        >
          <Text style={styles.checkoutText}>{t.cart.checkoutBtn}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  emptySafe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#1D1D1F' },
  emptySub: { fontSize: 14, color: '#6E6E73', textAlign: 'center' },
  primaryBtn: {
    marginTop: 10,
    backgroundColor: '#1D1D1F',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 99,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1D1D1F' },
  list: { padding: 16, gap: 12 },
  warnBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  warnText: { fontSize: 12, color: '#92400E', fontWeight: '600' },
  card: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    borderRadius: 18,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  thumb: { width: 82, height: 82, borderRadius: 12, backgroundColor: '#F5F5F7' },
  details: { flex: 1, gap: 4 },
  name: { fontSize: 14, fontWeight: '600', color: '#1D1D1F' },
  variant: { fontSize: 12, color: '#6E6E73' },
  price: { fontSize: 14, fontWeight: '700', color: '#1D1D1F' },
  controls: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
    borderRadius: 99,
    paddingHorizontal: 6,
    height: 34,
    gap: 10,
  },
  stepBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 13, fontWeight: '700', color: '#1D1D1F' },
  removeBtn: { padding: 6 },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5E7',
    backgroundColor: '#FAFAFA',
    padding: 16,
    gap: 12,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 14, color: '#6E6E73' },
  totalVal: { fontSize: 18, fontWeight: '700', color: '#1D1D1F' },
  checkoutBtn: {
    backgroundColor: '#0071E3',
    borderRadius: 99,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
