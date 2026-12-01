import { Ionicons } from '@expo/vector-icons';
import {
  calculateDiscountPercent,
  formatDzd,
  pickLocalized,
  type ProductDTO,
} from '@store/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MobileProductCard } from '../../src/components/MobileProductCard';
import { useMobileCart } from '../../src/context/CartContext';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient, resolveMobileImageUrl } from '../../src/lib/api';

export default function MobileProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { locale, isRTL, t } = useMobileLanguage();
  const { addItem } = useMobileCart();

  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [related, setRelated] = useState<ProductDTO[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    mobileApiClient
      .getProductBySlug(String(slug))
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        const firstAvail =
          res.product.variants.find((v) => v.stock > 0) || res.product.variants[0];
        setSelectedVariant(firstAvail?.name);
        setQuantity(1);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0071E3" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>{t.shop.empty}</Text>
      </View>
    );
  }

  const title = pickLocalized(product.nameFr, product.nameAr, locale);
  const shortDesc = pickLocalized(product.shortDescriptionFr, product.shortDescriptionAr, locale);
  const fullDesc = pickLocalized(product.descriptionFr, product.descriptionAr, locale);
  const specs = locale === 'ar' && product.specsAr.length > 0 ? product.specsAr : product.specsFr;
  const variant = product.variants.find((v) => v.name === selectedVariant);
  const availableStock = variant ? variant.stock : product.totalStock;
  const discount = calculateDiscountPercent(product.priceDzd, product.compareAtPriceDzd);
  const imgUrl = resolveMobileImageUrl(variant?.image || product.images[0]);

  const handleAdd = () => {
    if (availableStock <= 0) return;
    addItem(product, quantity, variant?.name);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: product.brand?.name || title }} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.stage}>
          {imgUrl ? (
            <Image source={{ uri: imgUrl }} style={styles.image} resizeMode="contain" />
          ) : null}
          {discount ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discount}%</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text style={[styles.brand, isRTL && styles.rtlText]}>{product.brand?.name || ''}</Text>
          <Text style={[styles.title, isRTL && styles.rtlText]}>{title}</Text>
          <Text style={[styles.shortDesc, isRTL && styles.rtlText]}>{shortDesc}</Text>

          <View style={[styles.priceRow, isRTL && styles.rowReverse]}>
            <Text style={styles.price}>{formatDzd(product.priceDzd, locale)}</Text>
            {product.compareAtPriceDzd && product.compareAtPriceDzd > product.priceDzd ? (
              <Text style={styles.comparePrice}>
                {formatDzd(product.compareAtPriceDzd, locale)}
              </Text>
            ) : null}
          </View>

          <Text
            style={[
              styles.stockText,
              { color: availableStock > 0 ? '#059669' : '#DC2626' },
              isRTL && styles.rtlText,
            ]}
          >
            {availableStock > 0
              ? `${t.product.inStock} (${availableStock})`
              : t.product.outOfStock}
          </Text>

          {product.variants.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.secLabel, isRTL && styles.rtlText]}>
                {t.product.color}: {variant?.name}
              </Text>
              <View style={[styles.variantsRow, isRTL && styles.rowReverse]}>
                {product.variants.map((v) => {
                  const active = v.name === variant?.name;
                  return (
                    <Pressable
                      key={v.sku}
                      onPress={() => {
                        setSelectedVariant(v.name);
                        setQuantity(1);
                      }}
                      style={[styles.variantChip, active && styles.variantChipActive]}
                    >
                      <View style={[styles.swatch, { backgroundColor: v.colorHex }]} />
                      <Text style={[styles.variantText, active && { color: '#FFFFFF' }]}>
                        {v.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Quantity & Add */}
          <View style={[styles.buyRow, isRTL && styles.rowReverse]}>
            <View style={styles.stepper}>
              <Pressable
                disabled={quantity <= 1}
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={18} color="#1D1D1F" />
              </Pressable>
              <Text style={styles.qtyVal}>{quantity}</Text>
              <Pressable
                disabled={quantity >= availableStock}
                onPress={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={18} color="#1D1D1F" />
              </Pressable>
            </View>

            <Pressable
              disabled={availableStock <= 0}
              onPress={handleAdd}
              style={[
                styles.addBtn,
                availableStock <= 0 && { backgroundColor: '#E5E5E7' },
                added && { backgroundColor: '#059669' },
              ]}
            >
              <Ionicons
                name={added ? 'checkmark' : 'bag-add-outline'}
                size={18}
                color={availableStock <= 0 ? '#6E6E73' : '#FFFFFF'}
              />
              <Text style={[styles.addBtnText, availableStock <= 0 && { color: '#6E6E73' }]}>
                {added ? t.product.added : t.product.addToCart}
              </Text>
            </Pressable>
          </View>

          {added && (
            <Pressable
              onPress={() => router.push('/(tabs)/cart')}
              style={styles.viewCartBtn}
            >
              <Text style={styles.viewCartText}>{t.tabs.cart} →</Text>
            </Pressable>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, isRTL && styles.rtlText]}>{t.product.description}</Text>
            <Text style={[styles.descText, isRTL && styles.rtlText]}>{fullDesc}</Text>
          </View>

          {/* Specs */}
          {specs.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.secTitle, isRTL && styles.rtlText]}>{t.product.specs}</Text>
              <View style={styles.specsTable}>
                {specs.map((s, idx) => (
                  <View key={idx} style={[styles.specRow, isRTL && styles.rowReverse]}>
                    <Text style={styles.specLabel}>{s.label}</Text>
                    <Text style={styles.specVal}>{s.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Delivery & Warranty */}
          <View style={styles.infoCards}>
            <View style={styles.infoBox}>
              <Text style={[styles.infoBoxTitle, isRTL && styles.rtlText]}>
                {t.product.delivery}
              </Text>
              <Text style={[styles.infoBoxBody, isRTL && styles.rtlText]}>
                {pickLocalized(product.deliveryNoteFr, product.deliveryNoteAr, locale) ||
                  t.product.defaultDelivery}
              </Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={[styles.infoBoxTitle, isRTL && styles.rtlText]}>
                {t.product.warranty}
              </Text>
              <Text style={[styles.infoBoxBody, isRTL && styles.rtlText]}>
                {pickLocalized(product.warrantyFr, product.warrantyAr, locale) ||
                  t.product.defaultWarranty}
              </Text>
            </View>
          </View>

          {/* Related */}
          {related.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.secTitle, isRTL && styles.rtlText]}>{t.product.related}</Text>
              <FlatList
                horizontal
                inverted={isRTL}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingTop: 8 }}
                data={related}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => <MobileProductCard product={item} compact />}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  notFound: { fontSize: 16, color: '#6E6E73' },
  scroll: { paddingBottom: 40 },
  stage: {
    margin: 16,
    height: 300,
    borderRadius: 24,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E7',
    position: 'relative',
  },
  image: { width: '82%', height: '82%' },
  discountBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: '#1D1D1F',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  discountText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  body: { paddingHorizontal: 16, gap: 12 },
  brand: { fontSize: 12, fontWeight: '700', color: '#0071E3', textTransform: 'uppercase' },
  title: { fontSize: 22, fontWeight: '700', color: '#1D1D1F' },
  shortDesc: { fontSize: 14, color: '#6E6E73', lineHeight: 20 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  rowReverse: { flexDirection: 'row-reverse' },
  price: { fontSize: 24, fontWeight: '800', color: '#1D1D1F' },
  comparePrice: { fontSize: 15, color: '#6E6E73', textDecorationLine: 'line-through' },
  stockText: { fontSize: 13, fontWeight: '600' },
  section: { marginTop: 8, gap: 8 },
  secLabel: { fontSize: 13, fontWeight: '600', color: '#1D1D1F' },
  variantsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  variantChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  variantChipActive: { backgroundColor: '#1D1D1F', borderColor: '#1D1D1F' },
  swatch: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: '#D1D5DB' },
  variantText: { fontSize: 12, fontWeight: '600', color: '#1D1D1F' },
  buyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
    borderRadius: 99,
    height: 48,
    paddingHorizontal: 8,
    gap: 12,
  },
  stepBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qtyVal: { fontSize: 15, fontWeight: '700', color: '#1D1D1F' },
  addBtn: {
    flex: 1,
    height: 48,
    borderRadius: 99,
    backgroundColor: '#0071E3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  viewCartBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#1D1D1F',
  },
  viewCartText: { fontSize: 13, fontWeight: '700', color: '#1D1D1F' },
  secTitle: { fontSize: 16, fontWeight: '700', color: '#1D1D1F' },
  descText: { fontSize: 14, color: '#6E6E73', lineHeight: 21 },
  specsTable: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    overflow: 'hidden',
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F7',
  },
  specLabel: { fontSize: 13, fontWeight: '600', color: '#6E6E73', flex: 1 },
  specVal: { fontSize: 13, color: '#1D1D1F', flex: 2 },
  infoCards: { gap: 10, marginTop: 6 },
  infoBox: {
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    padding: 14,
    gap: 4,
  },
  infoBoxTitle: { fontSize: 13, fontWeight: '700', color: '#1D1D1F' },
  infoBoxBody: { fontSize: 12, color: '#6E6E73', lineHeight: 18 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
