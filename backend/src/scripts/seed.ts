import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { DEFAULT_WILAYA_DELIVERY_FEES } from '../config/deliveryFees';
import { env } from '../config/env';
import { DEFAULT_MERCHANT_SETTINGS } from '../config/merchantDefaults';
import {
  AdminUser,
  Brand,
  Category,
  DeliveryConfig,
  Product,
  StoreSettings,
} from '../models';

const CATEGORIES = [
  {
    nameFr: 'Smartphones',
    nameAr: 'الهواتف الذكية',
    slug: 'smartphones',
    descriptionFr: 'Smartphones neufs et scellés de grandes marques.',
    descriptionAr: 'هواتف ذكية جديدة ومختومة من أشهر العلامات.',
    image: '/uploads/catalog/iphone-pro.jpg',
    sortOrder: 1,
  },
  {
    nameFr: 'Coques',
    nameAr: 'أغطية الحماية',
    slug: 'cases',
    descriptionFr: 'Coques antichocs, silicone et compatibilité magnétique.',
    descriptionAr: 'أغطية مقاومة للصدمات وسيليكون متوافقة مع الشحن المغناطيسي.',
    image: '/uploads/catalog/magsafe-case.jpg',
    sortOrder: 2,
  },
  {
    nameFr: 'Protection d’écran',
    nameAr: 'واقيات الشاشة',
    slug: 'screen-protectors',
    descriptionFr: 'Verres trempés haute transparence et anti-rayures.',
    descriptionAr: 'زجاج مقوّى عالي الشفافية ومقاوم للخدوش.',
    image: '/uploads/catalog/screen-protector.jpg',
    sortOrder: 3,
  },
  {
    nameFr: 'Chargeurs',
    nameAr: 'الشواحن',
    slug: 'chargers',
    descriptionFr: 'Adaptateurs secteur USB-C GaN et charge rapide.',
    descriptionAr: 'شواحن جدارية سريعة بتقنية GaN ومنفذ USB-C.',
    image: '/uploads/catalog/gan-charger.jpg',
    sortOrder: 4,
  },
  {
    nameFr: 'Câbles',
    nameAr: 'كابلات الشحن',
    slug: 'cables',
    descriptionFr: 'Câbles tressés USB-C haute puissance et transfert rapide.',
    descriptionAr: 'كابلات USB-C مضفّرة عالية التحمل للشحن السريع ونقل البيانات.',
    image: '/uploads/catalog/usbc-cable.jpg',
    sortOrder: 5,
  },
  {
    nameFr: 'Batteries externes',
    nameAr: 'البطاريات المحمولة',
    slug: 'power-banks',
    descriptionFr: 'Batteries portables haute capacité avec Power Delivery.',
    descriptionAr: 'بطاريات شحن محمولة بسعة كبيرة وتقنية الشحن السريع.',
    image: '/uploads/catalog/power-bank.jpg',
    sortOrder: 6,
  },
  {
    nameFr: 'Écouteurs',
    nameAr: 'سماعات الأذن',
    slug: 'earphones',
    descriptionFr: 'Écouteurs sans fil avec réduction active du bruit.',
    descriptionAr: 'سماعات أذن لاسلكية مع ميزة إلغاء الضوضاء النشط.',
    image: '/uploads/catalog/wireless-earbuds.jpg',
    sortOrder: 7,
  },
  {
    nameFr: 'Casques audio',
    nameAr: 'سماعات الرأس',
    slug: 'headphones',
    descriptionFr: 'Casques Bluetooth haute fidélité et confort longue durée.',
    descriptionAr: 'سماعات رأس بلوتوث عالية الدقة ومريحة للاستخدام الطويل.',
    image: '/uploads/catalog/studio-headphones.jpg',
    sortOrder: 8,
  },
  {
    nameFr: 'Montres connectées',
    nameAr: 'الساعات الذكية',
    slug: 'smartwatches',
    descriptionFr: 'Montres connectées sport, suivi santé et appels Bluetooth.',
    descriptionAr: 'ساعات ذكية لمتابعة اللياقة والصحة وإجراء المكالمات.',
    image: '/uploads/catalog/smartwatch.jpg',
    sortOrder: 9,
  },
  {
    nameFr: 'Enceintes Bluetooth',
    nameAr: 'مكبرات الصوت',
    slug: 'speakers',
    descriptionFr: 'Enceintes portables résistantes à l’eau avec son puissant.',
    descriptionAr: 'مكبرات صوت محمولة مقاومة للماء بصوت قوي ونقي.',
    image: '/uploads/catalog/bluetooth-speaker.jpg',
    sortOrder: 10,
  },
  {
    nameFr: 'Tablettes',
    nameAr: 'الأجهزة اللوحية',
    slug: 'tablets',
    descriptionFr: 'Tablettes tactiles pour productivité, études et multimédia.',
    descriptionAr: 'أجهزة لوحية للعمل والدراسة والترفيه.',
    image: '/uploads/catalog/pro-tablet.jpg',
    sortOrder: 11,
  },
  {
    nameFr: 'Accessoires',
    nameAr: 'إكسسوارات أخرى',
    slug: 'accessories',
    descriptionFr: 'Supports magnétiques, stations de charge et accessoires physiques.',
    descriptionAr: 'حوامل مغناطيسية ومنصات شحن وإكسسوارات إلكترونية.',
    image: '/uploads/catalog/magsafe-case.jpg',
    sortOrder: 12,
  },
];

const BRANDS = [
  { name: 'Apple', slug: 'apple' },
  { name: 'Samsung', slug: 'samsung' },
  { name: 'Xiaomi', slug: 'xiaomi' },
  { name: 'Anker', slug: 'anker' },
  { name: 'JBL', slug: 'jbl' },
  { name: 'Sony', slug: 'sony' },
  { name: 'Spigen', slug: 'spigen' },
  { name: 'Belkin', slug: 'belkin' },
];

export async function runSeed() {
  console.log('[Seed] Seeding Algerian Wilaya delivery configs...');
  for (const cfg of DEFAULT_WILAYA_DELIVERY_FEES) {
    await DeliveryConfig.updateOne(
      { wilayaCode: cfg.wilayaCode },
      { $setOnInsert: cfg },
      { upsert: true },
    );
  }

  console.log('[Seed] Syncing store settings...');
  await StoreSettings.updateOne(
    { singletonKey: 'default' },
    { $set: DEFAULT_MERCHANT_SETTINGS },
    { upsert: true },
  );

  console.log('[Seed] Ensuring admin user...');
  const existingAdmin = await AdminUser.findOne({ email: env.ADMIN_EMAIL.toLowerCase() });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
    await AdminUser.create({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL.toLowerCase(),
      passwordHash,
      role: 'admin',
      isActive: true,
    });
  }

  console.log('[Seed] Upserting categories and brands...');
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: { ...cat, isActive: true } },
      { upsert: true, new: true },
    );
    categoryMap.set(cat.slug, String(doc._id));
  }

  const brandMap = new Map<string, string>();
  for (const b of BRANDS) {
    const doc = await Brand.findOneAndUpdate(
      { slug: b.slug },
      { $set: { ...b, isActive: true } },
      { upsert: true, new: true },
    );
    brandMap.set(b.slug, String(doc._id));
  }

  const products = [
    {
      nameFr: 'iPhone 16 Pro 256 Go',
      nameAr: 'آيفون 16 برو سعة 256 جيجابايت',
      slug: 'iphone-16-pro-256gb',
      brandSlug: 'apple',
      categorySlug: 'smartphones',
      priceDzd: 218000,
      compareAtPriceDzd: 232000,
      shortDescriptionFr: 'Châssis en titane, écran OLED 120 Hz et triple capteur Pro 48 Mpx.',
      shortDescriptionAr: 'هيكل من التيتانيوم، شاشة OLED بتردد 120 هرتز وكاميرا ثلاثية بدقة 48 ميجابكسل.',
      descriptionFr:
        'Produit physique neuf, boîte scellée d’origine. Écran Super Retina XDR 6,3 pouces avec ProMotion, puce haute performance, port USB-C et capture vidéo 4K Dolby Vision.',
      descriptionAr:
        'منتج أصلي جديد في علبته المختومة. شاشة Super Retina XDR قياس 6.3 بوصة بتقنية ProMotion، معالج فائق الأداء، منفذ USB-C وتصوير فيديو بدقة 4K.',
      specsFr: [
        { label: 'Écran', value: '6,3" OLED Super Retina XDR 120 Hz' },
        { label: 'Stockage', value: '256 Go' },
        { label: 'Connectivité', value: '5G, Wi-Fi 7, USB-C' },
        { label: 'Caméra', value: 'Triple capteur 48 Mpx + Téléobjectif 5x' },
      ],
      specsAr: [
        { label: 'الشاشة', value: '6.3 بوصة OLED بمعدل 120 هرتز' },
        { label: 'التخزين', value: '256 جيجابايت' },
        { label: 'الاتصال', value: '5G، Wi-Fi 7، منفذ USB-C' },
        { label: 'الكاميرا', value: 'ثلاثية 48 ميجابكسل مع تقريب بصري 5x' },
      ],
      images: ['/uploads/catalog/iphone-pro.jpg'],
      variants: [
        { name: 'Titane Naturel', colorHex: '#8E8B82', sku: 'IP16P-NAT-256', stock: 8 },
        { name: 'Titane Noir', colorHex: '#1D1D1F', sku: 'IP16P-BLK-256', stock: 6 },
      ],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      warrantyFr: 'Garantie constructeur selon les conditions du fabricant et politique de retour de la boutique.',
      warrantyAr: 'ضمان المصنّع وفق شروط الشركة المصنّعة وسياسة الاسترجاع الخاصة بالمتجر.',
      deliveryNoteFr: 'Expédition sécurisée vers les 58 Wilayas avec paiement à la livraison.',
      deliveryNoteAr: 'توصيل مؤمّن إلى 58 ولاية مع إمكانية الدفع عند الاستلام.',
    },
    {
      nameFr: 'Samsung Galaxy S24 Ultra 256 Go',
      nameAr: 'سامسونج جالاكسي S24 ألترا 256 جيجابايت',
      slug: 'samsung-galaxy-s24-ultra-256gb',
      brandSlug: 'samsung',
      categorySlug: 'smartphones',
      priceDzd: 194000,
      compareAtPriceDzd: 205000,
      shortDescriptionFr: 'Écran Dynamic AMOLED 6,8", S Pen intégré et appareil photo 200 Mpx.',
      shortDescriptionAr: 'شاشة Dynamic AMOLED قياس 6.8 بوصة، قلم S Pen مدمج وكاميرا 200 ميجابكسل.',
      descriptionFr:
        'Smartphone neuf en boîte scellée avec cadre en titane, stylet S Pen intégré, batterie 5000 mAh et charge rapide USB-C.',
      descriptionAr:
        'هاتف جديد بعلبة أصلية مختومة، إطار من التيتانيوم، قلم S Pen مدمج، بطارية 5000 مللي أمبير ودعم الشحن السريع.',
      specsFr: [
        { label: 'Écran', value: '6,8" QHD+ Dynamic AMOLED 2X' },
        { label: 'Mémoire', value: '12 Go RAM / 256 Go' },
        { label: 'Batterie', value: '5000 mAh' },
        { label: 'Accessoire inclus', value: 'Stylet S Pen intégré' },
      ],
      specsAr: [
        { label: 'الشاشة', value: '6.8 بوصة QHD+ Dynamic AMOLED 2X' },
        { label: 'الذاكرة', value: '12 جيجابايت رام / 256 جيجابايت' },
        { label: 'البطارية', value: '5000 مللي أمبير' },
        { label: 'ملحق مدمج', value: 'قلم S Pen' },
      ],
      images: ['/uploads/catalog/galaxy-ultra.jpg'],
      variants: [
        { name: 'Noir Titane', colorHex: '#232325', sku: 'S24U-BLK-256', stock: 10 },
        { name: 'Gris Titane', colorHex: '#9A9893', sku: 'S24U-GRY-256', stock: 5 },
      ],
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      warrantyFr: 'Produit neuf scellé — vérifiable à la réception selon la politique de livraison.',
      warrantyAr: 'منتج جديد مختوم — قابل للتحقق عند الاستلام وفق سياسة التوصيل.',
      deliveryNoteFr: 'Livraison disponible dans les 58 Wilayas.',
      deliveryNoteAr: 'التوصيل متوفر إلى جميع الولايات الـ 58.',
    },
    {
      nameFr: 'Xiaomi Redmi Note 13 Pro 256 Go',
      nameAr: 'شاومي ريدمي نوت 13 برو 256 جيجابايت',
      slug: 'xiaomi-redmi-note-13-pro-256gb',
      brandSlug: 'xiaomi',
      categorySlug: 'smartphones',
      priceDzd: 54500,
      compareAtPriceDzd: 59000,
      shortDescriptionFr: 'Écran AMOLED 120 Hz, capteur 200 Mpx OIS et charge turbo 67 W.',
      shortDescriptionAr: 'شاشة AMOLED بتردد 120 هرتز، كاميرا 200 ميجابكسل وشحن سريع 67 واط.',
      descriptionFr:
        'Excellent rapport performance-prix avec écran AMOLED lumineux, double haut-parleur stéréo et chargeur 67 W inclus dans la boîte.',
      descriptionAr:
        'أداء متوازن بسعر مناسب مع شاشة AMOLED ساطعة، مكبرات صوت ستيريو وشاحن 67 واط داخل العلبة.',
      specsFr: [
        { label: 'Écran', value: '6,67" AMOLED 120 Hz' },
        { label: 'Mémoire', value: '8 Go RAM / 256 Go' },
        { label: 'Charge', value: '67 W Turbo' },
        { label: 'Batterie', value: '5000 mAh' },
      ],
      specsAr: [
        { label: 'الشاشة', value: '6.67 بوصة AMOLED 120 هرتز' },
        { label: 'الذاكرة', value: '8 جيجابايت رام / 256 جيجابايت' },
        { label: 'الشحن', value: 'شحن سريع 67 واط' },
        { label: 'البطارية', value: '5000 مللي أمبير' },
      ],
      images: ['/uploads/catalog/xiaomi-phone.jpg'],
      variants: [
        { name: 'Bleu Nuit', colorHex: '#1F3A5F', sku: 'RN13P-BLU-256', stock: 16 },
        { name: 'Noir Minuit', colorHex: '#18181B', sku: 'RN13P-BLK-256', stock: 12 },
      ],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      warrantyFr: 'Boîte complète scellée avec accessoires d’origine.',
      warrantyAr: 'علبة أصلية كاملة مع الملحقات الرسمية.',
      deliveryNoteFr: 'Expédition sous colis protégé vers votre Wilaya.',
      deliveryNoteAr: 'توصيل في طرد محمي إلى ولايتك.',
    },
    {
      nameFr: 'Coque Magnétique Silicone Pro',
      nameAr: 'غطاء حماية سيليكون مغناطيسي برو',
      slug: 'spigen-magsafe-silicone-case',
      brandSlug: 'spigen',
      categorySlug: 'cases',
      priceDzd: 3200,
      compareAtPriceDzd: 3900,
      shortDescriptionFr: 'Coque fine en silicone doux avec anneau magnétique intégré et doublure microfibre.',
      shortDescriptionAr: 'غطاء سيليكون ناعم بحلقة مغناطيسية مدمجة وبطانة داخلية من الميكروفايبر.',
      descriptionFr:
        'Protection renforcée contre les chocs du quotidien avec rebords surélevés pour l’écran et les lentilles photo.',
      descriptionAr:
        'حماية فعّالة ضد الصدمات اليومية مع حواف مرتفعة لحماية الشاشة وعدسات الكاميرا.',
      specsFr: [
        { label: 'Matériau', value: 'Silicone liquide + PC rigide' },
        { label: 'Compatibilité', value: 'Charge sans fil magnétique' },
      ],
      specsAr: [
        { label: 'المادة', value: 'سيليكون ناعم + هيكل مقوّى' },
        { label: 'التوافق', value: 'متوافق مع الشحن اللاسلكي المغناطيسي' },
      ],
      images: ['/uploads/catalog/magsafe-case.jpg'],
      variants: [
        { name: 'Bleu Ardoise', colorHex: '#2C4257', sku: 'CASE-MAG-NVY', stock: 30 },
        { name: 'Noir Mat', colorHex: '#1C1C1E', sku: 'CASE-MAG-BLK', stock: 25 },
      ],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
      warrantyFr: 'Échange possible si non ouvert et compatible selon la politique de retour.',
      warrantyAr: 'إمكانية الاستبدال في حال عدم فتح العبوة وفق سياسة الاسترجاع.',
      deliveryNoteFr: 'Livraison rapide partout en Algérie.',
      deliveryNoteAr: 'توصيل سريع إلى كافة ولايات الجزائر.',
    },
    {
      nameFr: 'Verre Trempé 9H avec Cadre de Pose',
      nameAr: 'زجاج حماية للشاشة 9H مع إطار تركيب',
      slug: 'spigen-tempered-glass-9h',
      brandSlug: 'spigen',
      categorySlug: 'screen-protectors',
      priceDzd: 1800,
      compareAtPriceDzd: null,
      shortDescriptionFr: 'Protection écran haute clarté avec guide d’alignement sans bulles.',
      shortDescriptionAr: 'واقي شاشة زجاجي فائق الوضوح مع إطار تثبيت سهل دون فقاعات.',
      descriptionFr:
        'Verre trempé dureté 9H résistant aux rayures avec revêtement oléophobe anti-traces de doigts.',
      descriptionAr:
        'زجاج مقوّى بصلابة 9H مقاوم للخدوش مع طبقة مقاومة لبصمات الأصابع.',
      specsFr: [
        { label: 'Dureté', value: '9H' },
        { label: 'Épaisseur', value: '0,33 mm' },
        { label: 'Contenu', value: '2 verres + cadre d’alignement' },
      ],
      specsAr: [
        { label: 'الصلابة', value: '9H' },
        { label: 'السماكة', value: '0.33 ملم' },
        { label: 'المحتوى', value: 'قطعتا زجاج + إطار تركيب' },
      ],
      images: ['/uploads/catalog/screen-protector.jpg'],
      variants: [{ name: 'Transparent HD', colorHex: '#D1D5DB', sku: 'GLS-9H-CLR', stock: 45 }],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
      warrantyFr: 'Vérifiez l’état du colis à la livraison.',
      warrantyAr: 'يرجى التحقق من سلامة الطرد عند الاستلام.',
      deliveryNoteFr: 'Emballage rigide anti-casse.',
      deliveryNoteAr: 'تغليف صلب مقاوم للكسر.',
    },
    {
      nameFr: 'Chargeur Rapide Anker GaN 65W Double USB-C',
      nameAr: 'شاحن سريع Anker GaN بقوة 65 واط بمنفذي USB-C',
      slug: 'anker-gan-65w-dual-usbc-charger',
      brandSlug: 'anker',
      categorySlug: 'chargers',
      priceDzd: 7800,
      compareAtPriceDzd: 8900,
      shortDescriptionFr: 'Adaptateur secteur compact GaN 65W (prise EU/DZ) pour smartphones et tablettes.',
      shortDescriptionAr: 'شاحن مدمج بتقنية GaN بقوة 65 واط (قابس أوروبي/جزائري) للهواتف والأجهزة اللوحية.',
      descriptionFr:
        'Chargez jusqu’à deux appareils simultanément grâce à la technologie GaN haute efficacité et protection thermique intégrée.',
      descriptionAr:
        'اشحن جهازين في الوقت نفسه بفضل تقنية GaN عالية الكفاءة وحماية ذكية من الحرارة.',
      specsFr: [
        { label: 'Puissance max', value: '65 W USB-C Power Delivery' },
        { label: 'Ports', value: '2 × USB-C' },
        { label: 'Prise', value: 'EU / Algérie (Type C)' },
      ],
      specsAr: [
        { label: 'القدرة القصوى', value: '65 واط USB-C PD' },
        { label: 'المنافذ', value: 'منفذا USB-C' },
        { label: 'القابس', value: 'أوروبي / جزائري' },
      ],
      images: ['/uploads/catalog/gan-charger.jpg'],
      variants: [
        { name: 'Blanc Studio', colorHex: '#F3F4F6', sku: 'ANK-65W-WHT', stock: 22 },
        { name: 'Noir Graphite', colorHex: '#27272A', sku: 'ANK-65W-BLK', stock: 18 },
      ],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
      warrantyFr: 'Produit original Anker.',
      warrantyAr: 'منتج Anker أصلي.',
      deliveryNoteFr: 'Expédition vers toutes les Wilayas.',
      deliveryNoteAr: 'الشحن متاح لجميع الولايات.',
    },
    {
      nameFr: 'Câble Tressé Belkin USB-C vers USB-C 100W (2m)',
      nameAr: 'كابل Belkin مضفّر USB-C إلى USB-C بقوة 100 واط (2 متر)',
      slug: 'belkin-braided-usbc-100w-cable',
      brandSlug: 'belkin',
      categorySlug: 'cables',
      priceDzd: 2600,
      compareAtPriceDzd: null,
      shortDescriptionFr: 'Câble nylon renforcé 2 mètres compatible charge ultra-rapide jusqu’à 100W.',
      shortDescriptionAr: 'كابل نايلون مضفّر بطول 2 متر يدعم الشحن فائق السرعة حتى 100 واط.',
      descriptionFr:
        'Conçu pour résister à plus de 25 000 pliages avec embouts en aluminium anodisé.',
      descriptionAr:
        'مصمم لتحمّل أكثر من 25,000 انحناءة مع رؤوس من الألمنيوم المؤكسد.',
      specsFr: [
        { label: 'Longueur', value: '2 mètres' },
        { label: 'Puissance', value: 'Jusqu’à 100 W (5A)' },
        { label: 'Connecteurs', value: 'USB-C vers USB-C' },
      ],
      specsAr: [
        { label: 'الطول', value: '2 متر' },
        { label: 'القدرة', value: 'حتى 100 واط' },
        { label: 'الموصلات', value: 'USB-C إلى USB-C' },
      ],
      images: ['/uploads/catalog/usbc-cable.jpg'],
      variants: [
        { name: 'Gris Sidéral', colorHex: '#4B5563', sku: 'BEL-CBL-GRY', stock: 35 },
      ],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: false,
      warrantyFr: 'Accessoire original neuf.',
      warrantyAr: 'ملحق أصلي جديد.',
      deliveryNoteFr: 'Livraison disponible partout en Algérie.',
      deliveryNoteAr: 'التوصيل متاح في جميع أنحاء الجزائر.',
    },
    {
      nameFr: 'Batterie Externe Anker 20 000 mAh PD 30W',
      nameAr: 'بطارية شحن محمولة Anker بسعة 20000 مللي أمبير وقوة 30 واط',
      slug: 'anker-powercore-20000-30w',
      brandSlug: 'anker',
      categorySlug: 'power-banks',
      priceDzd: 9500,
      compareAtPriceDzd: 10800,
      shortDescriptionFr: 'Grande capacité 20 000 mAh avec affichage LED et double port USB-C/USB-A.',
      shortDescriptionAr: 'سعة كبيرة 20,000 مللي أمبير مع مؤشر شحن LED ومنفذي USB-C وUSB-A.',
      descriptionFr:
        'Idéale pour les déplacements : recharge un smartphone jusqu’à 4 fois avec charge rapide Power Delivery 30 W.',
      descriptionAr:
        'مثالية للتنقل والسفر: تشحن الهاتف حتى 4 مرات مع دعم الشحن السريع بقدرة 30 واط.',
      specsFr: [
        { label: 'Capacité', value: '20 000 mAh' },
        { label: 'Sortie max', value: '30 W USB-C PD' },
        { label: 'Ports', value: '2 × USB-C + 1 × USB-A' },
      ],
      specsAr: [
        { label: 'السعة', value: '20,000 مللي أمبير' },
        { label: 'الخرج الأقصى', value: '30 واط USB-C PD' },
        { label: 'المنافذ', value: 'منفذا USB-C + منفذ USB-A' },
      ],
      images: ['/uploads/catalog/power-bank.jpg'],
      variants: [{ name: 'Gris Titane', colorHex: '#52525B', sku: 'ANK-PB20-GRY', stock: 19 }],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: true,
      warrantyFr: 'Produit neuf scellé.',
      warrantyAr: 'منتج جديد مختوم.',
      deliveryNoteFr: 'Expédition vers les 58 Wilayas.',
      deliveryNoteAr: 'توصيل إلى 58 ولاية.',
    },
    {
      nameFr: 'Écouteurs Sans Fil AirPods Pro (2e génération USB-C)',
      nameAr: 'سماعات أذن لاسلكية AirPods Pro الجيل الثاني (USB-C)',
      slug: 'apple-airpods-pro-2-usbc',
      brandSlug: 'apple',
      categorySlug: 'earphones',
      priceDzd: 44500,
      compareAtPriceDzd: 48000,
      shortDescriptionFr: 'Réduction active du bruit, Audio Spatial et boîtier de charge MagSafe USB-C.',
      shortDescriptionAr: 'إلغاء الضوضاء النشط، الصوت المكاني وعلبة شحن MagSafe بمنفذ USB-C.',
      descriptionFr:
        'Écouteurs intra-auriculaires Apple authentiques avec mode Transparence adaptatif et jusqu’à 30 heures d’autonomie totale avec le boîtier.',
      descriptionAr:
        'سماعات أبل الأصلية داخل الأذن مع وضع الشفافية التكيفي وبطارية تدوم حتى 30 ساعة مع العلبة.',
      specsFr: [
        { label: 'Réduction de bruit', value: 'Active (ANC)' },
        { label: 'Boîtier', value: 'MagSafe USB-C + haut-parleur localisateur' },
        { label: 'Autonomie', value: 'Jusqu’à 6 h (30 h avec boîtier)' },
      ],
      specsAr: [
        { label: 'إلغاء الضوضاء', value: 'نشط (ANC)' },
        { label: 'العلبة', value: 'MagSafe USB-C' },
        { label: 'البطارية', value: 'حتى 6 ساعات (30 ساعة مع العلبة)' },
      ],
      images: ['/uploads/catalog/wireless-earbuds.jpg'],
      variants: [{ name: 'Blanc', colorHex: '#F9FAFB', sku: 'APP-PRO2-WHT', stock: 14 }],
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      warrantyFr: 'Numéro de série vérifiable — boîte scellée.',
      warrantyAr: 'رقم تسلسلي قابل للتحقق — علبة مختومة.',
      deliveryNoteFr: 'Livraison sécurisée à domicile ou en point relais.',
      deliveryNoteAr: 'توصيل مؤمّن إلى باب المنزل.',
    },
    {
      nameFr: 'Casque Audio Sony WH-1000XM5 Bluetooth',
      nameAr: 'سماعة رأس لاسلكية Sony WH-1000XM5',
      slug: 'sony-wh-1000xm5-wireless',
      brandSlug: 'sony',
      categorySlug: 'headphones',
      priceDzd: 64000,
      compareAtPriceDzd: 69500,
      shortDescriptionFr: 'Casque sans fil à réduction de bruit de référence et autonomie 30 heures.',
      shortDescriptionAr: 'سماعة رأس لاسلكية بعزل ضوضاء احترافي وبطارية تدوم 30 ساعة.',
      descriptionFr:
        'Son haute résolution, 8 microphones pour des appels cristallins, connexion multipoint Bluetooth et étui de transport rigide inclus.',
      descriptionAr:
        'صوت عالي الدقة، 8 ميكروفونات لمكالمات واضحة، اتصال متعدد الأجهزة وحقيبة حمل صلبة مرفقة.',
      specsFr: [
        { label: 'Autonomie', value: 'Jusqu’à 30 heures (ANC activé)' },
        { label: 'Connexion', value: 'Bluetooth 5.2 Multipoint + Jack 3,5 mm' },
        { label: 'Charge rapide', value: '3 min = 3 h d’écoute (USB-C PD)' },
      ],
      specsAr: [
        { label: 'البطارية', value: 'حتى 30 ساعة مع تفعيل العزل' },
        { label: 'الاتصال', value: 'Bluetooth 5.2 + منفذ 3.5 ملم' },
        { label: 'الشحن السريع', value: '3 دقائق شحن = 3 ساعات استماع' },
      ],
      images: ['/uploads/catalog/studio-headphones.jpg'],
      variants: [
        { name: 'Argent Platine', colorHex: '#D4D4D8', sku: 'SONY-XM5-SLV', stock: 7 },
        { name: 'Noir Minuit', colorHex: '#18181B', sku: 'SONY-XM5-BLK', stock: 9 },
      ],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      warrantyFr: 'Produit neuf sous scellé d’usine.',
      warrantyAr: 'منتج جديد بختم المصنع.',
      deliveryNoteFr: 'Expédition assurée dans les 58 Wilayas.',
      deliveryNoteAr: 'توصيل مؤمّن إلى 58 ولاية.',
    },
    {
      nameFr: 'Montre Connectée Samsung Galaxy Watch7 44mm',
      nameAr: 'ساعة ذكية Samsung Galaxy Watch7 مقاس 44 ملم',
      slug: 'samsung-galaxy-watch-7-44mm',
      brandSlug: 'samsung',
      categorySlug: 'smartwatches',
      priceDzd: 46500,
      compareAtPriceDzd: null,
      shortDescriptionFr: 'Écran Super AMOLED saphir, GPS double fréquence et suivi sportif avancé.',
      shortDescriptionAr: 'شاشة Super AMOLED بزجاج ياقوتي، نظام GPS مزدوج التردد ومتابعة رياضية متقدمة.',
      descriptionFr:
        'Suivi complet du sommeil, fréquence cardiaque, entraînements automatiques et notifications directement au poignet.',
      descriptionAr:
        'تتبع متكامل للنوم ومعدل ضربات القلب والتمارين الرياضية مع استلام الإشعارات مباشرة على معصمك.',
      specsFr: [
        { label: 'Boîtier', value: '44 mm Aluminium' },
        { label: 'Étanchéité', value: '5 ATM / IP68' },
        { label: 'Capteurs', value: 'GPS double bande, BioActive' },
      ],
      specsAr: [
        { label: 'الهيكل', value: '44 ملم من الألمنيوم' },
        { label: 'مقاومة الماء', value: '5 ATM / IP68' },
        { label: 'المستشعرات', value: 'GPS مزدوج، مستشعر BioActive' },
      ],
      images: ['/uploads/catalog/smartwatch.jpg'],
      variants: [
        { name: 'Gris Graphite', colorHex: '#3F3F46', sku: 'GW7-44-GRY', stock: 11 },
      ],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      warrantyFr: 'Boîte d’origine scellée.',
      warrantyAr: 'علبة أصلية مختومة.',
      deliveryNoteFr: 'Livraison disponible partout en Algérie.',
      deliveryNoteAr: 'التوصيل متاح إلى كافة الولايات.',
    },
    {
      nameFr: 'Enceinte Portable JBL Flip 6 Bluetooth',
      nameAr: 'مكبر صوت محمول JBL Flip 6 بلوتوث',
      slug: 'jbl-flip-6-portable-speaker',
      brandSlug: 'jbl',
      categorySlug: 'speakers',
      priceDzd: 21900,
      compareAtPriceDzd: 24500,
      shortDescriptionFr: 'Son JBL Original Pro puissant, étanche IP67 et 12 heures d’autonomie.',
      shortDescriptionAr: 'صوت JBL القوي، مقاومة للماء والغبار IP67 وبطارية حتى 12 ساعة.',
      descriptionFr:
        'Système de haut-parleurs 2 voies avec radiateurs passifs doubles pour des basses profondes en intérieur comme en extérieur.',
      descriptionAr:
        'نظام مكبرات ثنائي الاتجاه لبث صوت نقي وجهير عميق داخل المنزل وفي الهواء الطلق.',
      specsFr: [
        { label: 'Étanchéité', value: 'IP67 eau et poussière' },
        { label: 'Autonomie', value: 'Jusqu’à 12 heures' },
        { label: 'Recharge', value: 'USB-C' },
      ],
      specsAr: [
        { label: 'الحماية', value: 'IP67 مقاوم للماء والغبار' },
        { label: 'البطارية', value: 'حتى 12 ساعة' },
        { label: 'الشحن', value: 'USB-C' },
      ],
      images: ['/uploads/catalog/bluetooth-speaker.jpg'],
      variants: [
        { name: 'Noir Charbon', colorHex: '#1F2937', sku: 'JBL-F6-BLK', stock: 15 },
        { name: 'Bleu Océan', colorHex: '#1D4ED8', sku: 'JBL-F6-BLU', stock: 8 },
      ],
      isFeatured: false,
      isNewArrival: false,
      isBestSeller: true,
      warrantyFr: 'Produit authentique neuf.',
      warrantyAr: 'منتج أصلي جديد.',
      deliveryNoteFr: 'Paiement à la livraison dans les 58 Wilayas.',
      deliveryNoteAr: 'الدفع عند الاستلام في 58 ولاية.',
    },
    {
      nameFr: 'Tablette Xiaomi Pad 6 11" 256 Go',
      nameAr: 'جهاز لوحي شاومي باد 6 شاشة 11 بوصة 256 جيجابايت',
      slug: 'xiaomi-pad-6-11-256gb',
      brandSlug: 'xiaomi',
      categorySlug: 'tablets',
      priceDzd: 68500,
      compareAtPriceDzd: 73000,
      shortDescriptionFr: 'Écran 2.8K 144 Hz, châssis unibody en aluminium et 4 haut-parleurs Dolby Atmos.',
      shortDescriptionAr: 'شاشة 2.8K بمعدل 144 هرتز، هيكل معدني موحد و4 مكبرات صوت Dolby Atmos.',
      descriptionFr:
        'Tablette fluide et fine idéale pour les études, la prise de notes, le travail bureautique et les contenus multimédias.',
      descriptionAr:
        'جهاز لوحي نحيف وسريع مثالي للدراسة وتدوين الملاحظات والعمل ومشاهدة المحتوى.',
      specsFr: [
        { label: 'Écran', value: '11" WQHD+ 144 Hz' },
        { label: 'Stockage', value: '8 Go RAM / 256 Go' },
        { label: 'Batterie', value: '8840 mAh + charge 33 W' },
      ],
      specsAr: [
        { label: 'الشاشة', value: '11 بوصة WQHD+ بمعدل 144 هرتز' },
        { label: 'التخزين', value: '8 جيجابايت رام / 256 جيجابايت' },
        { label: 'البطارية', value: '8840 مللي أمبير + شحن 33 واط' },
      ],
      images: ['/uploads/catalog/pro-tablet.jpg'],
      variants: [
        { name: 'Gris Gravité', colorHex: '#52525B', sku: 'XPAD6-GRY-256', stock: 10 },
      ],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      warrantyFr: 'Boîte scellée d’origine.',
      warrantyAr: 'علبة أصلية مختومة.',
      deliveryNoteFr: 'Livraison sécurisée vers toutes les Wilayas.',
      deliveryNoteAr: 'توصيل مؤمّن إلى جميع الولايات.',
    },
    {
      nameFr: 'Station de Charge Sans Fil 3-en-1 Belkin',
      nameAr: 'منصة شحن لاسلكي 3 في 1 من Belkin',
      slug: 'belkin-3in1-magnetic-charging-stand',
      brandSlug: 'belkin',
      categorySlug: 'accessories',
      priceDzd: 14900,
      compareAtPriceDzd: null,
      shortDescriptionFr: 'Charge simultanément smartphone compatible magnétique, montre et écouteurs.',
      shortDescriptionAr: 'تشحن الهاتف المتوافق مغناطيسياً والساعة الذكية وسماعات الأذن في وقت واحد.',
      descriptionFr:
        'Support de bureau minimaliste avec base lestée et alimentation secteur incluse pour garder votre espace ordonné.',
      descriptionAr:
        'حامل مكتبي أنيق بقاعدة ثابتة مع محوّل طاقة مرفق لتنظيم مكتبك.',
      specsFr: [
        { label: 'Sorties', value: 'Smartphone 15W + Montre + Écouteurs' },
        { label: 'Alimentation', value: 'Adaptateur secteur inclus' },
      ],
      specsAr: [
        { label: 'المخارج', value: 'هاتف 15 واط + ساعة + سماعات' },
        { label: 'التغذية', value: 'محوّل كهربائي مرفق' },
      ],
      images: ['/uploads/catalog/gan-charger.jpg'],
      variants: [
        { name: 'Blanc Minimal', colorHex: '#F3F4F6', sku: 'BEL-3IN1-WHT', stock: 12 },
      ],
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      warrantyFr: 'Produit neuf en coffret.',
      warrantyAr: 'منتج جديد في علبته الأصلية.',
      deliveryNoteFr: 'Expédition vers les 58 Wilayas.',
      deliveryNoteAr: 'توصيل إلى 58 ولاية.',
    },
  ];

  console.log('[Seed] Upserting physical product catalog...');
  for (const item of products) {
    const brandId = brandMap.get(item.brandSlug);
    const categoryId = categoryMap.get(item.categorySlug);
    if (!brandId || !categoryId) continue;

    const totalStock = item.variants.reduce((sum, v) => sum + v.stock, 0);
    await Product.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          nameFr: item.nameFr,
          nameAr: item.nameAr,
          slug: item.slug,
          brand: brandId,
          category: categoryId,
          priceDzd: item.priceDzd,
          compareAtPriceDzd: item.compareAtPriceDzd,
          shortDescriptionFr: item.shortDescriptionFr,
          shortDescriptionAr: item.shortDescriptionAr,
          descriptionFr: item.descriptionFr,
          descriptionAr: item.descriptionAr,
          specsFr: item.specsFr,
          specsAr: item.specsAr,
          images: item.images,
          variants: item.variants,
          totalStock,
          isFeatured: item.isFeatured,
          isNewArrival: item.isNewArrival,
          isBestSeller: item.isBestSeller,
          warrantyFr: item.warrantyFr,
          warrantyAr: item.warrantyAr,
          deliveryNoteFr: item.deliveryNoteFr,
          deliveryNoteAr: item.deliveryNoteAr,
          isActive: true,
        },
      },
      { upsert: true, new: true },
    );
  }

  console.log(`[Seed] Completed successfully: ${CATEGORIES.length} categories, ${BRANDS.length} brands, ${products.length} physical products, ${DEFAULT_WILAYA_DELIVERY_FEES.length} Wilayas.`);
}

if (require.main === module) {
  connectDatabase(env.MONGODB_URI)
    .then(() => runSeed())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]', err);
      process.exit(1);
    });
}
