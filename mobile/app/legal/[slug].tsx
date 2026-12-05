import {
  formatDzd,
  pickLocalized,
  type DeliveryWilayaDTO,
  type StoreSettingsDTO,
} from '@store/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMobileLanguage } from '../../src/context/LanguageContext';
import { mobileApiClient } from '../../src/lib/api';

const STATIC_LEGAL: Record<
  string,
  { titleFr: string; titleAr: string; bodyFr: string; bodyAr: string }
> = {
  about: {
    titleFr: 'À propos',
    titleAr: 'من نحن',
    bodyFr:
      'Boutique dédiée exclusivement à la vente de smartphones neufs, écouteurs, chargeurs et accessoires physiques en Algérie. Aucun crédit virtuel ou service numérique n’est vendu.',
    bodyAr:
      'متجر مخصص حصرياً لبيع الهواتف الذكية الجديدة والسماعات والشواحن والإكسسوارات المادية في الجزائر دون أي منتجات رقمية أو أرصدة افتراضية.',
  },
  terms: {
    titleFr: 'Conditions Générales d’Utilisation et de Vente (CGU / CGV)',
    titleAr: 'الشروط العامة للاستخدام والبيع (CGU / CGV)',
    bodyFr:
      '1. Conditions Générales d’Utilisation (CGU) : L’utilisateur garantit l’exactitude de ses coordonnées et s’interdit tout usage automatisé.\n\n2. Conditions Générales de Vente (CGV) : Les produits vendus sont des biens physiques électroniques facturés en DZD.\n\n3. Paiement : Règlement à la livraison en espèces ou en ligne par carte CIB / EDAHABIA via la plateforme interbancaire sécurisée dédiée.',
    bodyAr:
      '1. الشروط العامة للاستخدام (CGU): يلتزم المستخدم بتقديم بيانات صحيحة وعدم استخدام أي وسائل آلية.\n\n2. الشروط العامة للبيع (CGV): المنتجات المعروضة سلع إلكترونية مادية مسعرة بالدينار الجزائري (DZD).\n\n3. الدفع: نقداً عند الاستلام أو إلكترونياً عبر بطاقة CIB / الذهبية عبر منصة الدفع البيبنكية المؤمّنة.',
  },
  privacy: {
    titleFr: 'Politique de confidentialité',
    titleAr: 'سياسة الخصوصية',
    bodyFr:
      'Les coordonnées collectées (nom, téléphone, Wilaya, commune, adresse) servent uniquement à préparer et livrer vos commandes physiques.',
    bodyAr:
      'تُستخدم البيانات المقدمة (الاسم، الهاتف، الولاية، البلدية، العنوان) حصرياً لتجهيز وتوصيل طلباتك.',
  },
  returns: {
    titleFr: 'Retours & remboursements',
    titleAr: 'الاسترجاع والاسترداد',
    bodyFr:
      'Vérifiez la conformité de votre colis à la réception. [À personnaliser avec vos délais et conditions exactes de retour avant mise en ligne.]',
    bodyAr:
      'يرجى التأكد من مطابقة الطرد عند الاستلام. [يُستكمل بشروط ومهلة الاسترجاع الفعلية لمتجرك قبل النشر.]',
  },
};

export default function MobileLegalScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { locale, isRTL } = useMobileLanguage();
  const [config, setConfig] = useState<StoreSettingsDTO | null>(null);
  const [wilayas, setWilayas] = useState<DeliveryWilayaDTO[]>([]);

  useEffect(() => {
    if (slug === 'legal') {
      mobileApiClient.getStoreConfig().then(setConfig).catch(() => {});
    } else if (slug === 'delivery') {
      mobileApiClient.getDeliveryWilayas().then(setWilayas).catch(() => {});
    }
  }, [slug]);

  const key = String(slug || 'about');
  const entry = STATIC_LEGAL[key];
  const title =
    key === 'legal'
      ? locale === 'ar'
        ? 'البيانات القانونية'
        : 'Mentions légales'
      : key === 'delivery'
        ? locale === 'ar'
          ? 'سياسة وأسعار التوصيل'
          : 'Politique de livraison'
        : entry
          ? pickLocalized(entry.titleFr, entry.titleAr, locale)
          : '';

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.heading, isRTL && styles.rtlText]}>{title}</Text>

        {key === 'legal' && config ? (
          <View style={styles.card}>
            <Text style={[styles.item, isRTL && styles.rtlText]}>
              {pickLocalized(config.legalEntityPlaceholderFr, config.legalEntityPlaceholderAr, locale)}
            </Text>
            <Text style={styles.item}>RC : {config.rcPlaceholder}</Text>
            <Text style={styles.item}>NIF : {config.nifPlaceholder}</Text>
            <Text style={styles.item}>NIS : {config.nisPlaceholder}</Text>
            <Text style={styles.item}>ART : {config.artPlaceholder}</Text>
            <Text style={[styles.item, isRTL && styles.rtlText]}>
              {pickLocalized(config.addressFr, config.addressAr, locale)}
            </Text>
          </View>
        ) : key === 'delivery' ? (
          <View style={styles.card}>
            {wilayas.map((w) => (
              <View key={w.wilayaCode} style={[styles.row, isRTL && styles.rowReverse]}>
                <Text style={styles.rowName}>
                  {w.wilayaCode} - {pickLocalized(w.wilayaNameFr, w.wilayaNameAr, locale)}
                </Text>
                <Text style={styles.rowFee}>{formatDzd(w.feeDzd, locale)}</Text>
              </View>
            ))}
          </View>
        ) : entry ? (
          <View style={styles.card}>
            <Text style={[styles.body, isRTL && styles.rtlText]}>
              {pickLocalized(entry.bodyFr, entry.bodyAr, locale)}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { padding: 16, gap: 12, paddingBottom: 36 },
  heading: { fontSize: 22, fontWeight: '700', color: '#1D1D1F' },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    padding: 16,
    gap: 10,
  },
  body: { fontSize: 14, color: '#6E6E73', lineHeight: 22 },
  item: { fontSize: 13, color: '#1D1D1F', lineHeight: 20 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F7',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  rowName: { fontSize: 13, color: '#1D1D1F' },
  rowFee: { fontSize: 13, fontWeight: '700', color: '#0071E3' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
});
