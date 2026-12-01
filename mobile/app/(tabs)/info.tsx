import { Ionicons } from '@expo/vector-icons';
import { pickLocalized, type StoreSettingsDTO } from '@store/shared';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient } from '../../src/lib/api';

export default function MobileInfoScreen() {
  const router = useRouter();
  const { locale, isRTL, toggleLocale, t } = useMobileLanguage();
  const [config, setConfig] = useState<StoreSettingsDTO | null>(null);

  useEffect(() => {
    mobileApiClient.getStoreConfig().then(setConfig).catch(() => {});
  }, []);

  const legalLinks = [
    { slug: 'about', label: t.info.about },
    { slug: 'delivery', label: t.info.delivery },
    { slug: 'returns', label: t.info.returns },
    { slug: 'terms', label: t.info.terms },
    { slug: 'privacy', label: t.info.privacy },
    { slug: 'legal', label: t.info.legal },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, isRTL && styles.rtlText]}>{t.info.title}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={[styles.cardTitle, isRTL && styles.rtlText]}>{t.info.language}</Text>
          <Pressable onPress={toggleLocale} style={styles.langBtn}>
            <Ionicons name="globe-outline" size={18} color="#0071E3" />
            <Text style={styles.langBtnText}>
              {locale === 'fr' ? t.info.switchToAr : t.info.switchToFr}
            </Text>
          </Pressable>
        </View>

        {config && (
          <View style={styles.card}>
            <Text style={[styles.cardTitle, isRTL && styles.rtlText]}>{t.info.contactTitle}</Text>
            <Text style={[styles.infoLine, isRTL && styles.rtlText]}>
              {pickLocalized(config.storeNameFr, config.storeNameAr, locale)}
            </Text>
            <Text style={styles.mutedLine}>{config.phone}</Text>
            <Text style={styles.mutedLine}>{config.email}</Text>
            <Text style={[styles.mutedLine, isRTL && styles.rtlText]}>
              {pickLocalized(config.addressFr, config.addressAr, locale)}
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={[styles.cardTitle, isRTL && styles.rtlText]}>{t.info.legalTitle}</Text>
          {legalLinks.map((item) => (
            <Pressable
              key={item.slug}
              onPress={() => router.push(`/legal/${item.slug}`)}
              style={[styles.linkRow, isRTL && styles.rowReverse]}
            >
              <Text style={styles.linkText}>{item.label}</Text>
              <Ionicons
                name={isRTL ? 'chevron-back' : 'chevron-forward'}
                size={18}
                color="#6E6E73"
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#1D1D1F' },
  content: { padding: 16, gap: 14 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 10,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1D1D1F' },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F5F5F7',
    borderRadius: 12,
    paddingVertical: 12,
  },
  langBtnText: { fontSize: 14, fontWeight: '600', color: '#1D1D1F' },
  infoLine: { fontSize: 14, fontWeight: '600', color: '#1D1D1F' },
  mutedLine: { fontSize: 13, color: '#6E6E73' },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F7',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  linkText: { fontSize: 14, color: '#1D1D1F' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
