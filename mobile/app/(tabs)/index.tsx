import { Ionicons } from '@expo/vector-icons';
import {
  pickLocalized,
  type CategoryDTO,
  type ProductDTO,
  type StoreSettingsDTO,
} from '@store/shared';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MobileProductCard } from '../../src/components/MobileProductCard';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient, resolveMobileImageUrl } from '../../src/lib/api';

export default function MobileHomeScreen() {
  const router = useRouter();
  const { locale, isRTL, toggleLocale, t } = useMobileLanguage();

  const [storeConfig, setStoreConfig] = useState<StoreSettingsDTO | null>(null);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [featuredPhones, setFeaturedPhones] = useState<ProductDTO[]>([]);
  const [newArrivals, setNewArrivals] = useState<ProductDTO[]>([]);
  const [promos, setPromos] = useState<ProductDTO[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [cfg, cats, phones, fresh, onSale, best] = await Promise.all([
        mobileApiClient.getStoreConfig().catch(() => null),
        mobileApiClient.getCategories(),
        mobileApiClient.getProducts({ category: 'smartphones', limit: 6 }),
        mobileApiClient.getProducts({ newArrival: true, limit: 6 }),
        mobileApiClient.getProducts({ onSale: true, limit: 6 }),
        mobileApiClient.getProducts({ bestSeller: true, limit: 6 }),
      ]);
      if (cfg) setStoreConfig(cfg);
      setCategories(cats);
      setFeaturedPhones(phones.items);
      setNewArrivals(fresh.items);
      setPromos(onSale.items);
      setBestSellers(best.items);
    } catch (err) {
      console.warn('Home load failed:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const storeName = storeConfig
    ? pickLocalized(storeConfig.storeNameFr, storeConfig.storeNameAr, locale)
    : 'GSF Simou';

  const renderSection = (title: string, items: ProductDTO[], filterParams?: Record<string, string>) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.section}>
        <View style={[styles.sectionHead, isRTL && styles.rowReverse]}>
          <Text style={[styles.sectionTitle, isRTL && styles.rtlText]}>{title}</Text>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/(tabs)/shop', params: filterParams || {} })
            }
          >
            <Text style={styles.seeAll}>{t.home.seeAll}</Text>
          </Pressable>
        </View>
        <FlatList
          horizontal
          inverted={isRTL}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MobileProductCard product={item} compact />}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, isRTL && styles.rowReverse]}>
        <View style={[styles.logoRow, isRTL && styles.rowReverse]}>
          <View style={styles.logoMark}>
            <Ionicons name="phone-portrait-outline" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.logoText}>{storeName}</Text>
        </View>

        <View style={[styles.topActions, isRTL && styles.rowReverse]}>
          <Pressable
            onPress={() => router.push('/(tabs)/shop')}
            style={styles.iconPill}
            accessibilityLabel="Search"
          >
            <Ionicons name="search-outline" size={18} color="#1D1D1F" />
          </Pressable>
          <Pressable onPress={toggleLocale} style={styles.langPill}>
            <Text style={styles.langText}>{locale === 'fr' ? 'العربية' : 'FR'}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
          />
        }
      >
        {/* Hero Banner */}
        <View style={styles.heroCard}>
          <Image
            source={{ uri: resolveMobileImageUrl('/uploads/catalog/hero-banner.jpg') }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.heroBody}>
            <Text style={[styles.eyebrow, isRTL && styles.rtlText]}>{t.home.eyebrow}</Text>
            <Text style={[styles.heroTitle, isRTL && styles.rtlText]}>{t.home.heroTitle}</Text>
            <Text style={[styles.heroSub, isRTL && styles.rtlText]}>{t.home.heroSub}</Text>
            <Pressable
              onPress={() => router.push('/(tabs)/shop')}
              style={styles.heroBtn}
            >
              <Text style={styles.heroBtnText}>{t.home.exploreBtn}</Text>
            </Pressable>
          </View>
        </View>

        {/* Categories */}
        {categories.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, styles.sectionPad, isRTL && styles.rtlText]}>
              {t.home.categories}
            </Text>
            <FlatList
              horizontal
              inverted={isRTL}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              data={categories}
              keyExtractor={(c) => c.id}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/(tabs)/shop', params: { category: item.slug } })
                  }
                  style={styles.catTile}
                >
                  <View style={styles.catImgWrap}>
                    {item.image ? (
                      <Image
                        source={{ uri: resolveMobileImageUrl(item.image) }}
                        style={styles.catImg}
                        resizeMode="contain"
                      />
                    ) : null}
                  </View>
                  <Text style={styles.catLabel} numberOfLines={2}>
                    {pickLocalized(item.nameFr, item.nameAr, locale)}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color="#0071E3" style={{ marginVertical: 40 }} />
        ) : (
          <>
            {renderSection(t.home.featured, featuredPhones, { category: 'smartphones' })}
            {renderSection(t.home.promos, promos, { onSale: 'true' })}
            {renderSection(t.home.newArrivals, newArrivals)}
            {renderSection(t.home.bestSellers, bestSellers)}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
    backgroundColor: '#FFFFFF',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#1D1D1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 15, fontWeight: '700', color: '#1D1D1F' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPill: {
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  langText: { fontSize: 12, fontWeight: '600', color: '#1D1D1F' },
  scrollContent: { paddingBottom: 28 },
  heroCard: {
    margin: 16,
    borderRadius: 24,
    backgroundColor: '#F5F5F7',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E5E7',
  },
  heroImage: { width: '100%', height: 190 },
  heroBody: { padding: 18, gap: 8 },
  eyebrow: { fontSize: 11, fontWeight: '600', color: '#0071E3', textTransform: 'uppercase' },
  heroTitle: { fontSize: 22, fontWeight: '700', color: '#1D1D1F', lineHeight: 28 },
  heroSub: { fontSize: 13, color: '#6E6E73', lineHeight: 19 },
  heroBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#1D1D1F',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 99,
  },
  heroBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  section: { marginTop: 18 },
  sectionPad: { paddingHorizontal: 16, marginBottom: 10 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1D1D1F' },
  seeAll: { fontSize: 13, fontWeight: '600', color: '#0071E3' },
  horizontalList: { paddingHorizontal: 16, gap: 12 },
  catTile: {
    width: 92,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    padding: 8,
    gap: 6,
  },
  catImgWrap: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F5F5F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catImg: { width: 46, height: 46 },
  catLabel: { fontSize: 11, fontWeight: '600', color: '#1D1D1F', textAlign: 'center' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
