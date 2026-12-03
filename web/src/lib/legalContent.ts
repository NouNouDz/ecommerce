import type { LegalSection } from '@/components/LegalPageLayout';

/**
 * Editable store legal & informational content templates.
 * Customize any bracketed sections with your actual commercial policies before launch.
 * No company registrations, warranties, or delivery guarantees are fabricated here.
 */
export const ABOUT_SECTIONS: LegalSection[] = [
  {
    headingFr: 'Notre activité',
    headingAr: 'نشاطنا التجاري',
    bodyFr:
      'Notre boutique est dédiée exclusivement à la vente de produits électroniques physiques en Algérie : smartphones neufs, tablettes, écouteurs, casques audio, montres connectées, chargeurs rapides, câbles, batteries externes, coques et protections d’écran.\n\n[À personnaliser : présentez ici l’histoire de votre boutique et votre équipe.]',
    bodyAr:
      'يختص متجرنا حصرياً ببيع المنتجات الإلكترونية المادية في الجزائر: الهواتف الذكية الجديدة، الأجهزة اللوحية، السماعات، الساعات الذكية، الشواحن السريعة، الكابلات، البطاريات المحمولة، الأغطية وواقيات الشاشة.\n\n[يُستكمل: أضف هنا نبذة عن متجرك وفريق العمل.]',
  },
  {
    headingFr: 'Uniquement des biens physiques',
    headingAr: 'منتجات مادية ملموسة فقط',
    bodyFr:
      'Nous ne commercialisons aucun produit numérique, crédit virtuel, recharge mobile ou portefeuille électronique. Chaque commande correspond à un colis matériel vérifiable et expédié vers votre adresse.',
    bodyAr:
      'لا نبيع أي منتجات رقمية أو أرصدة افتراضية أو تعبئة رصيد أو محافظ مالية. كل طلب يمثل طرداً مادياً حقيقياً يتم شحنه إلى عنوانك.',
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    headingFr: '1. Conditions Générales d’Utilisation (CGU)',
    headingAr: '1. الشروط العامة للاستخدام (CGU)',
    bodyFr:
      'L’accès et l’utilisation de notre site web et de notre application mobile impliquent l’acceptation pleine et entière des présentes Conditions Générales d’Utilisation.\n\nL’utilisateur s’engage à fournir des informations exactes et à jour lors de ses commandes, à respecter la finalité d’achat légitime de biens physiques et à ne pas tenter de contourner les mécanismes de sécurité (dont le contrôle anti-robot Captcha).',
    bodyAr:
      'يخضع استخدام موقعنا الإلكتروني وتطبيق الهاتف المحمول للموافقة الكاملة على شروط الاستخدام العامة هذه.\n\nيلتزم المستخدم بتقديم معلومات دقيقة وصحيحة عند الطلب، واستخدام المنصة بغرض شراء المنتجات المادية فقط، وعدم محاولة تجاوز أنظمة الحماية والتحقق الأمني.',
  },
  {
    headingFr: '2. Objet et champ d’application des ventes (CGV)',
    headingAr: '2. موضوع شروط البيع ونطاق التطبيق (CGV)',
    bodyFr:
      'Les présentes Conditions Générales de Vente régissent les achats de produits physiques électroniques effectués via notre site web et notre application Android auprès de clients résidant en Algérie.\n\n[À adapter selon vos conditions commerciales particulières.]',
    bodyAr:
      'تنظم شروط البيع العامة هذه عمليات شراء المنتجات الإلكترونية المادية عبر موقعنا الإلكتروني وتطبيق أندرويد للزبائن المقيمين في الجزائر.\n\n[تُعدل هذه البنود بما يتوافق مع شروط نشاطك التجاري الفعلية.]',
  },
  {
    headingFr: '3. Produits et prix en DZD',
    headingAr: '3. المنتجات والأسعار بالدينار الجزائري',
    bodyFr:
      'Tous les prix sont affichés en Dinars Algériens (DZD). Les frais de livraison applicables selon la Wilaya sélectionnée sont clairement affichés avant la confirmation de la commande.',
    bodyAr:
      'تُعرض جميع الأسعار بالدينار الجزائري (DZD). تظهر رسوم التوصيل المطبقة حسب الولاية المختارة بوضوح قبل تأكيد الطلب.',
  },
  {
    headingFr: '4. Validation des commandes et disponibilité',
    headingAr: '4. تأكيد الطلبات والتوفر',
    bodyFr:
      'Toute commande est soumise à la vérification de la disponibilité du stock physique et à la confirmation téléphonique éventuelle par notre service client avant expédition.',
    bodyAr:
      'يخضع كل طلب للتحقق من توفر المخزون الفعلي وقد يتم التواصل هاتفياً من طرف خدمة الزبائن لتأكيد عنوان التوصيل قبل الشحن.',
  },
  {
    headingFr: '5. Modalités et conditions générales du paiement en ligne',
    headingAr: '5. وسائل وشروط الدفع الإلكتروني',
    bodyFr:
      'Le client peut régler ses achats soit à la livraison en espèces (DZD), soit en ligne par carte interbancaire CIB ou EDAHABIA via la plateforme de paiement sécurisée dédiée.\n\nLors d’un paiement en ligne, le client est redirigé vers un navigateur indépendant hébergeant l’interface de paiement bancaire sécurisée. Le site marchand ne collecte ni ne stocke aucune coordonnée bancaire. La commande n’est confirmée qu’après retour d’autorisation bancaire validée et émission du reçu électronique.',
    bodyAr:
      'يمكن للزبون الدفع إما نقداً عند الاستلام (DZD) أو إلكترونياً عبر بطاقة CIB أو الذهبية من خلال منصة الدفع الإلكتروني البيبنكية المؤمّنة.\n\nعند اختيار الدفع الإلكتروني، يتم تحويل الزبون إلى متصفح مستقل لصفحة الدفع المؤمّنة ولا يحتفظ المتجر بأي بيانات مصرفية. يتم تأكيد الطلب فقط بعد مصادقة البنك على العملية وإصدار وصل الدفع الإلكتروني.',
  },
];

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    headingFr: '1. Données collectées',
    headingAr: '1. البيانات التي يتم جمعها',
    bodyFr:
      'Lors d’une commande, nous collectons uniquement les données nécessaires à son traitement et à la livraison : nom complet, numéro de téléphone, Wilaya, commune, adresse de livraison et instructions éventuelles.',
    bodyAr:
      'عند إتمام الطلب، نجمع فقط المعلومات اللازمة لمعالجته وتوصيله: الاسم الكامل، رقم الهاتف، الولاية، البلدية، عنوان التوصيل وملاحظات التسليم.',
  },
  {
    headingFr: '2. Utilisation des données',
    headingAr: '2. استخدام البيانات',
    bodyFr:
      'Vos informations sont utilisées exclusivement pour confirmer votre commande, organiser l’expédition avec nos partenaires de livraison et assurer le suivi après-vente. Elles ne sont ni vendues ni cédées à des tiers commerciaux.',
    bodyAr:
      'تُستخدم بياناتك حصرياً لتأكيد طلبك، وتنظيم عملية الشحن مع شركة التوصيل، ومتابعة خدمة ما بعد البيع. لا يتم بيع بياناتك أو مشاركتها لأغراض تسويقية خارجية.',
  },
  {
    headingFr: '3. Vos droits',
    headingAr: '3. حقوقك',
    bodyFr:
      'Vous pouvez demander la mise à jour ou la suppression de vos coordonnées de contact en écrivant à l’adresse e-mail indiquée sur la page Contact.',
    bodyAr:
      'يمكنك طلب تحديث أو حذف بيانات التواصل الخاصة بك عبر مراسلتنا على البريد الإلكتروني الموضح في صفحة اتصل بنا.',
  },
];

export const RETURN_SECTIONS: LegalSection[] = [
  {
    headingFr: '1. Vérification à la réception',
    headingAr: '1. التحقق عند الاستلام',
    bodyFr:
      'Nous invitons chaque client à vérifier la conformité du colis (référence produit, couleur, intégrité de l’emballage scellé) lors de la remise par le livreur.',
    bodyAr:
      'ندعو كل زبون إلى التأكد من مطابقة الطرد (اسم المنتج، اللون، وسلامة الغلاف المختوم) عند الاستلام من مندوب التوصيل.',
  },
  {
    headingFr: '2. Conditions de retour et d’échange',
    headingAr: '2. شروط الإرجاع والاستبدال',
    bodyFr:
      '[À personnaliser selon votre politique commerciale : précisez ici le délai exact d’acceptation des retours, l’état requis du scellé d’usine et les modalités de prise en charge en cas de produit défectueux ou non conforme.]',
    bodyAr:
      '[يُستكمل حسب سياسة متجرك الفعلية: حدد هنا المهلة المقبولة للإرجاع، حالة الغلاف الأصلي، وإجراءات الاستبدال أو استرداد المبلغ في حال وجود خلل مصنعي أو عدم مطابقة.]',
  },
  {
    headingFr: '3. Remboursements',
    headingAr: '3. استرداد المبالغ',
    bodyFr:
      'En cas de retour approuvé, le remboursement ou l’échange est effectué selon la méthode convenue avec le client (aucun crédit virtuel ou portefeuille interne n’est utilisé).',
    bodyAr:
      'في حال قبول طلب الإرجاع، يتم الاستبدال أو رد المبلغ بالطريقة المتفق عليها مع الزبون (دون استخدام أي أرصدة افتراضية أو محافظ إلكترونية).',
  },
];

export const FAQ_SECTIONS: LegalSection[] = [
  {
    headingFr: 'Comment passer une commande ?',
    headingAr: 'كيف أطلب منتجاً؟',
    bodyFr:
      'Ajoutez les produits souhaités à votre panier, sélectionnez votre Wilaya et votre commune, saisissez votre numéro de téléphone algérien (+213 ou 05/06/07) puis validez votre commande.',
    bodyAr:
      'أضف المنتجات المطلوبة إلى السلة، اختر ولايتك وبلديتك، أدخل رقم هاتفك الجزائري (+213 أو 05/06/07) ثم أكّد الطلب.',
  },
  {
    headingFr: 'Livrez-vous dans toutes les Wilayas ?',
    headingAr: 'هل التوصيل متاح لجميع الولايات؟',
    bodyFr:
      'Oui, la configuration de livraison couvre les 58 Wilayas d’Algérie. Les frais exacts de chaque Wilaya sont affichés sur la page Politique de livraison et au moment du passage à la caisse.',
    bodyAr:
      'نعم، تغطي إعدادات التوصيل 58 ولاية في الجزائر. تظهر الرسوم الخاصة بكل ولاية في صفحة سياسة التوصيل وعند إتمام الطلب.',
  },
  {
    headingFr: 'Quels modes de paiement acceptez-vous ?',
    headingAr: 'ما هي طرق الدفع المتاحة؟',
    bodyFr:
      'Le paiement à la livraison en espèces (DZD) et le paiement en ligne par carte CIB / EDAHABIA sont disponibles sur la boutique.',
    bodyAr:
      'الدفع نقداً عند الاستلام (DZD) والدفع الإلكتروني ببطاقة CIB / الذهبية متاحان على المتجر.',
  },
];
