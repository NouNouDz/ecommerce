import { Ionicons } from '@expo/vector-icons';
import {
  calculateDiscountPercent,
  formatDzd,
  pickLocalized,
  type ProductDTO,
} from '@store/shared';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMobileCart } from '../context/CartContext';
import { useMobileLanguage } from '../context/LanguageContext';
import { resolveMobileImageUrl } from '../lib/api';

export function MobileProductCard({
  product,
  compact = false,
}: {
  product: ProductDTO;
  compact?: boolean;
}) {
  const router = useRouter();
  const { locale, isRTL, t } = useMobileLanguage();
  const { addItem } = useMobileCart();

  const title = pickLocalized(product.nameFr, product.nameAr, locale);
  const discount = calculateDiscountPercent(product.priceDzd, product.compareAtPriceDzd);
  const outOfStock = product.totalStock <= 0;
  const imgUrl = resolveMobileImageUrl(product.images[0]);

  return (
    <Pressable
      onPress={() => router.push(`/product/${product.slug}`)}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        pressed && { opacity: 0.9 },
      ]}
    >
      <View style={styles.imageStage}>
        {imgUrl ? (
          <Image source={{ uri: imgUrl }} style={styles.image} resizeMode="contain" />
        ) : null}
        {discount ? (
          <View style={[styles.badge, isRTL ? { right: 8 } : { left: 8 }]}>
            <Text style={styles.badgeText}>-{discount}%</Text>
          </View>
        ) : null}
        {outOfStock ? (
          <View style={[styles.badge, styles.outBadge, isRTL ? { right: 8 } : { left: 8 }]}>
            <Text style={styles.badgeText}>{t.product.outOfStock}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <Text style={[styles.brand, isRTL && styles.rtlText]} numberOfLines={1}>
          {product.brand?.name || ''}
        </Text>
        <Text style={[styles.title, isRTL && styles.rtlText]} numberOfLines={2}>
          {title}
        </Text>

        <View style={[styles.footerRow, isRTL && styles.rowReverse]}>
          <View>
            <Text style={styles.price}>{formatDzd(product.priceDzd, locale)}</Text>
            {product.compareAtPriceDzd && product.compareAtPriceDzd > product.priceDzd ? (
              <Text style={styles.comparePrice}>
                {formatDzd(product.compareAtPriceDzd, locale)}
              </Text>
            ) : null}
          </View>

          <Pressable
            disabled={outOfStock}
            onPress={(e) => {
              e.stopPropagation?.();
              addItem(product, 1);
            }}
            style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
            accessibilityLabel={t.product.addToCart}
          >
            <Ionicons name="bag-add-outline" size={16} color={outOfStock ? '#9CA3AF' : '#1D1D1F'} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    padding: 10,
  },
  compactCard: {
    width: 174,
    flex: 0,
  },
  imageStage: {
    aspectRatio: 1,
    backgroundColor: '#F5F5F7',
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '86%',
    height: '86%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    backgroundColor: '#1D1D1F',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  outBadge: {
    backgroundColor: '#DC2626',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  info: {
    marginTop: 10,
    gap: 4,
  },
  brand: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6E6E73',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1D1D1F',
    lineHeight: 18,
    minHeight: 36,
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  footerRow: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F7',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  price: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D1D1F',
  },
  comparePrice: {
    fontSize: 11,
    color: '#6E6E73',
    textDecorationLine: 'line-through',
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    opacity: 0.45,
  },
});
