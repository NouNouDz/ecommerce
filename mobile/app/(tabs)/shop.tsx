import { Ionicons } from '@expo/vector-icons';
import {
  pickLocalized,
  type BrandDTO,
  type CategoryDTO,
  type ProductDTO,
} from '@store/shared';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MobileProductCard } from '../../src/components/MobileProductCard';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient } from '../../src/lib/api';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'bestseller';

export default function MobileShopScreen() {
  const params = useLocalSearchParams<{ category?: string; onSale?: string }>();
  const { locale, isRTL, t } = useMobileLanguage();

  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [brands, setBrands] = useState<BrandDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(params.category || '');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [onlyPromos, setOnlyPromos] = useState<boolean>(params.onSale === 'true');
  const [sort, setSort] = useState<SortOption>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.category !== undefined) setSelectedCategory(params.category || '');
    if (params.onSale !== undefined) setOnlyPromos(params.onSale === 'true');
  }, [params.category, params.onSale]);

  useEffect(() => {
    Promise.all([mobileApiClient.getCategories(), mobileApiClient.getBrands()])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
      })
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(() => {
    setLoading(true);
    mobileApiClient
      .getProducts({
        q: searchQuery.trim() || undefined,
        category: selectedCategory || undefined,
        brand: selectedBrand || undefined,
        onSale: onlyPromos || undefined,
        sort,
        limit: 40,
      })
      .then((res) => setProducts(res.items))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [searchQuery, selectedCategory, selectedBrand, onlyPromos, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, isRTL && styles.rtlText]}>{t.shop.title}</Text>
        <View style={[styles.searchBox, isRTL && styles.rowReverse]}>
          <Ionicons name="search-outline" size={18} color="#6E6E73" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t.shop.searchPlaceholder}
            placeholderTextColor="#6E6E73"
            style={[styles.searchInput, isRTL && styles.rtlText]}
            returnKeyType="search"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#6E6E73" />
            </Pressable>
          ) : null}
        </View>

        {/* Categories Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          <Pressable
            onPress={() => setSelectedCategory('')}
            style={[styles.pill, !selectedCategory && styles.pillActive]}
          >
            <Text style={[styles.pillText, !selectedCategory && styles.pillTextActive]}>
              {t.shop.allCategories}
            </Text>
          </Pressable>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(active ? '' : cat.slug)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {pickLocalized(cat.nameFr, cat.nameAr, locale)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Brands + Sort Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
        >
          {(
            [
              { key: 'newest', label: t.shop.sortNewest },
              { key: 'price_asc', label: t.shop.sortPriceAsc },
              { key: 'price_desc', label: t.shop.sortPriceDesc },
              { key: 'bestseller', label: t.shop.sortBest },
            ] as const
          ).map((s) => (
            <Pressable
              key={s.key}
              onPress={() => setSort(s.key)}
              style={[styles.softPill, sort === s.key && styles.softPillActive]}
            >
              <Text style={[styles.softPillText, sort === s.key && styles.softPillTextActive]}>
                {s.label}
              </Text>
            </Pressable>
          ))}

          {brands.map((b) => {
            const active = selectedBrand === b.slug;
            return (
              <Pressable
                key={b.id}
                onPress={() => setSelectedBrand(active ? '' : b.slug)}
                style={[styles.softPill, active && styles.softPillActive]}
              >
                <Text style={[styles.softPillText, active && styles.softPillTextActive]}>
                  {b.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#0071E3" style={{ marginTop: 40 }} />
      ) : products.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>{t.shop.empty}</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          renderItem={({ item }) => <MobileProductCard product={item} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
    gap: 10,
  },
  title: { paddingHorizontal: 16, fontSize: 22, fontWeight: '700', color: '#1D1D1F' },
  searchBox: {
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F5F5F7',
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 14,
    height: 42,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  searchInput: { flex: 1, fontSize: 14, color: '#1D1D1F' },
  pillsRow: { paddingHorizontal: 16, gap: 8 },
  pill: {
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  pillActive: { backgroundColor: '#1D1D1F', borderColor: '#1D1D1F' },
  pillText: { fontSize: 12, fontWeight: '600', color: '#1D1D1F' },
  pillTextActive: { color: '#FFFFFF' },
  softPill: {
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F5F5F7',
  },
  softPillActive: { backgroundColor: '#0071E3' },
  softPillText: { fontSize: 11, fontWeight: '600', color: '#6E6E73' },
  softPillTextActive: { color: '#FFFFFF' },
  grid: { padding: 14, gap: 12 },
  gridRow: { gap: 12 },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { fontSize: 15, color: '#6E6E73' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
