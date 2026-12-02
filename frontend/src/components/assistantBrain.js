// Multilingual site knowledge, page context, and step-by-step guided tours
// for the PlayGrid EG Store Assistant (en, ar, tr, fr, de, es).

const PAGE_LABELS = {
  home: {
    en: { title: 'Home Page', summary: 'Use the Smart Game Finder, inspect featured EGP products, or jump straight to serial verification.' },
    ar: { title: 'الصفحة الرئيسية', summary: 'هنا نقطة البداية: استخدم الباحث الذكي للألعاب فوراً، شاهد المنتجات المميزة، أو ابدأ فحص أي جهاز مستعمل.' },
    tr: { title: 'Ana Sayfa', summary: 'Akıllı Oyun Bulucu’yu kullan, öne çıkan EGP ürünlerini incele veya ikinci el seri numarası doğrulamaya geç.' },
    fr: { title: 'Accueil', summary: 'Utilisez l’assistant de recherche de jeux, parcourez la sélection EGP ou vérifiez un numéro de série.' },
    de: { title: 'Startseite', summary: 'Nutze den Smart Game Finder, sieh dir Top-Angebote in EGP an oder prüfe Seriennummern.' },
    es: { title: 'Inicio', summary: 'Usa el buscador inteligente, explora destacados en EGP o verifica una consola usada.' },
  },
  store: {
    en: { title: 'Storefront Catalog', summary: 'Search in English or Arabic, filter by condition/platform/budget, compare 2 items, or use the Smart Game Finder.' },
    ar: { title: 'المتجر (Storefront)', summary: 'ابحث بالعربي أو الإنجليزي، فلتر حسب الجديد/المستعمل والسعر والمنصة، قارن منتجين، أو استخدم الباحث الذكي.' },
    tr: { title: 'Mağaza Kataloğu', summary: 'İngilizce/Arapça ara, durum/platform/bütçeye göre filtrele, 2 ürünü karşılaştır veya Akıllı Bulucu’yu kullan.' },
    fr: { title: 'Boutique', summary: 'Recherchez, filtrez par état/plateforme/budget, comparez 2 produits ou utilisez le Smart Game Finder.' },
    de: { title: 'Shop-Katalog', summary: 'Suche nach Spielen, filtere nach Zustand/Plattform/Budget oder vergleiche 2 Artikel direkt.' },
    es: { title: 'Catálogo', summary: 'Busca en inglés o árabe, filtra por estado/plataforma/presupuesto y compara 2 productos.' },
  },
  product: {
    en: { title: 'Product Details', summary: 'Inspect the interactive 3D showcase, check Serial Vault / Gamepad Lab badges, read reviews, and add to cart.' },
    ar: { title: 'تفاصيل المنتج', summary: 'شاهد المنتج بزاوية 3D تفاعلية، راجع شارات الأمان للمستعمل، اقرأ التقييمات، وأضفه للسلة.' },
    tr: { title: 'Ürün Detayı', summary: '3D modeli döndürerek incele, Kasa/Gamepad rozetlerini kontrol et, yorumları oku ve sepete ekle.' },
    fr: { title: 'Fiche Produit', summary: 'Inspectez le modèle 3D, vérifiez les badges de confiance, lisez les avis et ajoutez au panier.' },
    de: { title: 'Produktdetails', summary: 'Untersuche das 3D-Modell, prüfe Vertrauenssiegel, lies Bewertungen und lege den Artikel in den Warenkorb.' },
    es: { title: 'Detalle del Producto', summary: 'Inspecciona en 3D, revisa insignias de seguridad, lee reseñas y añade al carrito.' },
  },
  squads: {
    en: { title: 'Squad Split Bundles', summary: 'Team up with 2–4 players for automatic 8% / 12% / 15% tiered discounts and share a join link.' },
    ar: { title: 'باقات الأصدقاء (Squads)', summary: 'اعمل باقة لـ 2–4 لاعبين واحصل على خصم 8% أو 12% أو 15% وشارك الرابط مع أصحابك.' },
    tr: { title: 'Grup Paketleri (Squads)', summary: '2–4 arkadaşınla birleşerek %8 / %12 / %15 indirim kazan ve davet linkini paylaş.' },
    fr: { title: 'Packs Squad', summary: 'Créez un pack de 2 à 4 joueurs pour économiser 8% à 15% et partagez le lien.' },
    de: { title: 'Squad-Bundles', summary: 'Teile ein Bundle mit 2–4 Spielern für 8%–15% Rabatt und teile den Einladungslink.' },
    es: { title: 'Packs Squad', summary: 'Únete con 2–4 jugadores para descuentos automáticos del 8% al 15%.' },
  },
  tradein: {
    en: { title: 'Instant EGP Trade-In', summary: 'Estimate your console or controller value in EGP (+15% bonus with a Grade A Gamepad Lab certificate).' },
    ar: { title: 'الاستبدال الفوري (Trade-In)', summary: 'احسب قيمة جهازك أو ذراعك القديم بالجنيه، ومع شهادة Grade A تحصل على بونص +15%.' },
    tr: { title: 'Anında Takas Hesaplayıcı', summary: 'Konsol veya kol değerini EGP olarak hesapla (Grade A Gamepad sertifikasıyla +%15 bonus).' },
    fr: { title: 'Reprise Instantanée', summary: 'Estimez votre console ou manette en EGP (+15% avec un certificat Gamepad Grade A).' },
    de: { title: 'Sofort-Eintausch', summary: 'Schätze den EGP-Wert deiner Konsole oder deines Controllers (+15% mit Grade-A-Zertifikat).' },
    es: { title: 'Canje Instantáneo', summary: 'Calcula el valor en EGP de tu equipo (+15% con certificado Grade A).' },
  },
  serial: {
    en: { title: 'Public Serial Checker', summary: 'Verify any PS5/PS4 serial against our SHA-256 anti-theft ledger before buying used (try PS5-EG-2024-99104).' },
    ar: { title: 'فاحص السيريال العام', summary: 'تحقق من سيريال أي PS5/PS4 ضد السرقة قبل الشراء مستعمل (جرب: PS5-EG-2024-99104 أو PS5-EG-2025-88412).' },
    tr: { title: 'Seri No Sorgulama', summary: 'İkinci el almadan önce PS5/PS4 seri numarasını SHA-256 kaydında sorgula (örnek: PS5-EG-2024-99104).' },
    fr: { title: 'Vérificateur de Série', summary: 'Vérifiez tout numéro de série PS5/PS4 avant d’acheter d’occasion (ex: PS5-EG-2024-99104).' },
    de: { title: 'Seriennummern-Check', summary: 'Prüfe PS5/PS4-Seriennummern im SHA-256-Register vor Gebrauchtkauf (Test: PS5-EG-2024-99104).' },
    es: { title: 'Verificador de Serie', summary: 'Verifica cualquier serie PS5/PS4 contra robo antes de comprar usado (prueba PS5-EG-2024-99104).' },
  },
  vault: {
    en: { title: 'My Console Vault', summary: 'Register serials, log maintenance, toggle stolen alerts, and safely transfer ownership via 6-digit OTP.' },
    ar: { title: 'خزنة أجهزتي (My Vault)', summary: 'سجّل أجهزتك بالسيريال، وثّق الصيانة، بلّغ عن سرقة، أو انقل الملكية بكود OTP من 6 أرقام.' },
    tr: { title: 'Konsol Kasam', summary: 'Seri numaralarını kaydet, bakım ekle, çalıntı bildir veya 6 haneli OTP ile mülkiyeti devret.' },
    fr: { title: 'Mon Coffre Console', summary: 'Enregistrez vos appareils, suivez les réparations et transférez la propriété par OTP.' },
    de: { title: 'Mein Konsolen-Tresor', summary: 'Registriere Seriennummern, protokolliere Wartung und übertrage Eigentum per 6-stelligem OTP.' },
    es: { title: 'Mi Bóveda de Consolas', summary: 'Registra series, anota mantenimiento y transfiere propiedad con código OTP.' },
  },
  gamepad: {
    en: { title: 'Live Gamepad Lab', summary: 'Connect a controller or use Simulation Mode for a 3-second stick-drift test and verifiable QR certificate.' },
    ar: { title: 'مختبر فحص الدراعات', summary: 'وصّل ذراعك أو استخدم Simulation Mode لفحص الانحراف في 3 ثواني واستخراج شهادة QR موثقة.' },
    tr: { title: 'Canlı Gamepad Laboratuvarı', summary: 'Kontrolcüyü bağla veya Simulation Mode ile 3 saniyede drift testi yapıp QR sertifikası al.' },
    fr: { title: 'Labo Manettes Live', summary: 'Testez le drift des joysticks en 3s (ou Simulation Mode) et obtenez un certificat QR.' },
    de: { title: 'Live Gamepad-Labor', summary: 'Teste Stick-Drift in 3 Sekunden (oder im Simulationsmodus) mit QR-Zertifikat.' },
    es: { title: 'Lab de Mandos', summary: 'Mide el drift en 3 segundos (o usa el modo simulación) y genera certificado QR.' },
  },
  checkout: {
    en: { title: 'Cart & Checkout', summary: 'Review your cart draft and trade-in credit. Full COD / InstaPay / Vodafone Cash & QR PDF checkout (Role 3) plugs in here.' },
    ar: { title: 'السلة والدفع (Checkout)', summary: 'راجع منتجات السلة ورصيد الاستبدال. وحدة الدفع الكاملة (COD / InstaPay / Vodafone Cash / PDF) ترتبط هنا.' },
    tr: { title: 'Sepet & Ödeme', summary: 'Sepetini ve takas kredini incele. COD / InstaPay / Vodafone Cash ödeme modülü (Role 3) buraya bağlanır.' },
    fr: { title: 'Panier & Paiement', summary: 'Vérifiez votre panier et crédit reprise. Le paiement complet COD / InstaPay / Vodafone Cash s’intègre ici.' },
    de: { title: 'Warenkorb & Kasse', summary: 'Prüfe deinen Warenkorb und Eintausch-Guthaben. Checkout & PDF-Rechnung (Role 3) docken hier an.' },
    es: { title: 'Carrito y Pago', summary: 'Revisa tu carrito y crédito de canje. El flujo completo de pago (Role 3) va aquí.' },
  },
  settings: {
    en: { title: 'Site Settings', summary: 'Switch between 6 languages, toggle assistant auto-sync, set your preferred console, or clear your local cart.' },
    ar: { title: 'الإعدادات', summary: 'غيّر لغة الموقع بين 6 لغات، فعّل مزامنة المساعد تلقائياً، اختر منصتك المفضلة، أو أفرغ السلة.' },
    tr: { title: 'Ayarlar', summary: '6 dil arasında geçiş yap, asistan senkronizasyonunu yönet, platform tercihini seç veya sepeti temizle.' },
    fr: { title: 'Paramètres', summary: 'Changez de langue parmi 6 choix, synchronisez l’assistant ou gérez votre panier local.' },
    de: { title: 'Einstellungen', summary: 'Wähle aus 6 Sprachen, synchronisiere den Assistenten oder verwalte deinen lokalen Warenkorb.' },
    es: { title: 'Ajustes', summary: 'Cambia entre 6 idiomas, sincroniza el asistente o gestiona tu carrito local.' },
  },
  admin_bi: {
    en: { title: 'Admin BI Dashboard', summary: 'Monitor GMV & revenue charts, low-stock alerts, orders + CSV export, return approvals, search-gap radar, and recommendation logs.' },
    ar: { title: 'لوحة تحليلات الإدارة (BI)', summary: 'تابع المبيعات والـ GMV، تنبيهات المخزون، الطلبات وتصدير CSV، المرتجعات، رادار البحث، وسجل التوصيات.' },
    tr: { title: 'Yönetici BI Paneli', summary: 'GMV grafikleri, düşük stok uyarıları, siparişler + CSV dışa aktarma, iadeler ve arama boşluğu radarı.' },
    fr: { title: 'Tableau de Bord BI', summary: 'Suivez le GMV, alertes de stock, commandes + CSV, retours et radar des recherches manquantes.' },
    de: { title: 'Admin BI Dashboard', summary: 'Überwache GMV, niedrige Bestände, Bestellungen + CSV-Export, Retouren und Such-Lücken.' },
    es: { title: 'Panel Admin BI', summary: 'Monitorea ventas GMV, stock bajo, pedidos + CSV, devoluciones y radar de búsquedas.' },
  },
  admin_sec: {
    en: { title: 'Security & Audit Center', summary: 'Verify SHA-256 hash-chain integrity, run the live tamper simulation lab, and inspect/export the audit trail.' },
    ar: { title: 'مركز الأمان والتدقيق', summary: 'افحص سلامة سلسلة SHA-256، جرّب محاكاة التلاعب، وراجع سجل التدقيق وتصدير CSV.' },
    tr: { title: 'Güvenlik ve Denetim Merkezi', summary: 'SHA-256 bütünlüğünü doğrula, canlı kurcalama laboratuvarını dene ve denetim kayıtlarını incele.' },
    fr: { title: 'Centre Sécurité & Audit', summary: 'Vérifiez l’intégrité SHA-256, testez la simulation de falsification et exportez l’audit.' },
    de: { title: 'Sicherheits- & Audit-Center', summary: 'Prüfe die SHA-256-Kette, teste das Tamper-Lab und exportiere Audit-Logs.' },
    es: { title: 'Centro de Seguridad', summary: 'Verifica la cadena SHA-256, prueba la simulación de manipulación y exporta auditoría.' },
  },
};

function resolvePageKey(pathname) {
  if (pathname === '/') return 'home';
  if (pathname === '/store') return 'store';
  if (pathname.startsWith('/store/')) return 'product';
  if (pathname.startsWith('/squad-bundles')) return 'squads';
  if (pathname === '/trade-in') return 'tradein';
  if (pathname === '/vault/check') return 'serial';
  if (pathname === '/vault/my-devices') return 'vault';
  if (pathname === '/gamepad-lab' || pathname.startsWith('/verify-cert/')) return 'gamepad';
  if (pathname === '/checkout') return 'checkout';
  if (pathname === '/settings') return 'settings';
  if (pathname === '/admin/bi') return 'admin_bi';
  if (pathname === '/admin/security') return 'admin_sec';
  return 'home';
}

const ACTION_LABELS = {
  en: { store: 'Open Storefront', serial: 'Verify Serial', gamepad: 'Gamepad Lab', vault: 'My Vault', squads: 'Squads', tradein: 'Trade-In', checkout: 'Checkout' },
  ar: { store: 'افتح المتجر', serial: 'افحص السيريال', gamepad: 'مختبر الدراعات', vault: 'خزنتي', squads: 'باقات الأصدقاء', tradein: 'الاستبدال', checkout: 'السلة' },
  tr: { store: 'Mağazayı Aç', serial: 'Seri No Sorgula', gamepad: 'Gamepad Lab', vault: 'Kasam', squads: 'Grup Paketleri', tradein: 'Takas', checkout: 'Sepet' },
  fr: { store: 'Boutique', serial: 'Vérifier Série', gamepad: 'Labo Manettes', vault: 'Mon Coffre', squads: 'Squads', tradein: 'Reprise', checkout: 'Panier' },
  de: { store: 'Zum Shop', serial: 'Seriennummer', gamepad: 'Gamepad-Labor', vault: 'Mein Tresor', squads: 'Squads', tradein: 'Eintausch', checkout: 'Kasse' },
  es: { store: 'Abrir Tienda', serial: 'Verificar Serie', gamepad: 'Lab Mandos', vault: 'Mi Bóveda', squads: 'Squads', tradein: 'Canje', checkout: 'Carrito' },
};

export function getPageContext(pathname, lang = 'en') {
  const key = resolvePageKey(pathname);
  const entry = PAGE_LABELS[key]?.[lang] || PAGE_LABELS[key]?.en || PAGE_LABELS.home.en;
  const act = ACTION_LABELS[lang] || ACTION_LABELS.en;
  const actionsByKey = {
    home: [{ label: act.store, to: '/store' }, { label: act.serial, to: '/vault/check' }],
    store: [{ label: act.squads, to: '/squad-bundles' }, { label: act.tradein, to: '/trade-in' }],
    product: [{ label: act.store, to: '/store' }, { label: act.checkout, to: '/checkout' }],
    squads: [{ label: act.store, to: '/store' }, { label: act.checkout, to: '/checkout' }],
    tradein: [{ label: act.gamepad, to: '/gamepad-lab' }, { label: act.store, to: '/store' }],
    serial: [{ label: act.vault, to: '/vault/my-devices' }, { label: act.gamepad, to: '/gamepad-lab' }],
    vault: [{ label: act.serial, to: '/vault/check' }, { label: act.store, to: '/store' }],
    gamepad: [{ label: act.tradein, to: '/trade-in' }, { label: act.serial, to: '/vault/check' }],
    checkout: [{ label: act.store, to: '/store' }, { label: act.tradein, to: '/trade-in' }],
    settings: [{ label: act.store, to: '/store' }, { label: act.serial, to: '/vault/check' }],
    admin_bi: [{ label: act.store, to: '/store' }],
    admin_sec: [{ label: act.store, to: '/store' }],
  };
  return { ...entry, actions: actionsByKey[key] || actionsByKey.home };
}

export const GUIDED_TOURS = {
  buy_new: {
    id: 'buy_new',
    title: {
      en: 'Tour: Buy a Game or Console',
      ar: 'جولة: شراء لعبة أو جهاز',
      tr: 'Tur: Oyun veya Konsol Satın Al',
      fr: 'Parcours : Acheter un Jeu',
      de: 'Tour: Spiel oder Konsole kaufen',
      es: 'Tour: Comprar Juego o Consola',
    },
    steps: [
      {
        to: '/store',
        title: {
          en: '1) Browse & Filter Catalog',
          ar: '1) تصفح المتجر والفلترة',
          tr: '1) Kataloğu İncele & Filtrele',
          fr: '1) Parcourir le Catalogue',
          de: '1) Katalog durchsuchen',
          es: '1) Explorar el Catálogo',
        },
        text: {
          en: 'We are on the Storefront. Search in English or Arabic, filter by PS5/PS4 and budget, or use the Smart Game Finder above.',
          ar: 'وصلناك للمتجر. ابحث بالعربي أو الإنجليزي، فلتر حسب المنصة والميزانية، أو استخدم Smart Game Finder فوق.',
          tr: 'Mağaza sayfasındayız. İngilizce veya Arapça ara, platform ve bütçeye göre filtrele ya da yukarıdaki Akıllı Bulucu’yu kullan.',
          fr: 'Nous sommes sur la boutique. Recherchez, filtrez par PS5/PS4 et budget, ou utilisez le Smart Game Finder.',
          de: 'Wir sind im Shop. Suche nach Titeln, filtere nach PS5/PS4 und Budget oder nutze den Smart Game Finder.',
          es: 'Estamos en la tienda. Busca, filtra por PS5/PS4 y presupuesto, o usa el buscador inteligente.',
        },
      },
      {
        to: '/squad-bundles',
        title: {
          en: '2) Save 8%–15% with Squad Bundles',
          ar: '2) وفّر لحد 15% مع باقات الأصدقاء',
          tr: '2) Grup Paketleriyle %8–%15 Tasarruf Et',
          fr: '2) Économisez 8%–15% en Squad',
          de: '2) Mit Squad-Bundles 8%–15% sparen',
          es: '2) Ahorra 8%–15% con Squads',
        },
        text: {
          en: 'Buying with friends? Create a 2–4 player Squad Bundle here for automatic discounts and share the invite code.',
          ar: 'لو هتشتري مع أصحابك، اعمل باقة من هنا لـ 2–4 لاعبين وخد خصم تلقائي وابعتلهم الكود.',
          tr: 'Arkadaşlarınla mı alıyorsun? 2–4 kişilik Grup Paketi oluşturup otomatik indirim kazanabilirsin.',
          fr: 'Vous achetez à plusieurs ? Créez un pack 2–4 joueurs pour profiter d’une remise automatique.',
          de: 'Kaufst du mit Freunden? Erstelle hier ein 2–4-Spieler-Bundle für automatischen Rabatt.',
          es: '¿Compras con amigos? Crea un pack de 2–4 jugadores con descuento automático.',
        },
      },
      {
        to: '/trade-in',
        title: {
          en: '3) Apply Instant Trade-In Credit',
          ar: '3) اخصم قيمة جهازك القديم',
          tr: '3) Anında Takas Kredisi Ekle',
          fr: '3) Appliquer un Crédit Reprise',
          de: '3) Eintausch-Guthaben anrechnen',
          es: '3) Aplicar Crédito de Canje',
        },
        text: {
          en: 'Estimate your old console or controller value in EGP here and apply the credit straight to your cart.',
          ar: 'احسب قيمة جهازك أو ذراعك القديم بالجنيه هنا واخصمه فوراً من السلة.',
          tr: 'Eski konsol veya kolunun EGP değerini burada hesaplayıp doğrudan sepetine indirim olarak ekle.',
          fr: 'Estimez votre ancien matériel en EGP ici et appliquez le crédit à votre panier.',
          de: 'Berechne hier den EGP-Wert deiner alten Hardware und rechne ihn direkt im Warenkorb an.',
          es: 'Calcula el valor en EGP de tu equipo viejo y aplica el crédito directo al carrito.',
        },
      },
      {
        to: '/checkout',
        title: {
          en: '4) Review Cart & Checkout',
          ar: '4) مراجعة السلة والدفع',
          tr: '4) Sepeti İncele & Ödeme',
          fr: '4) Vérifier le Panier',
          de: '4) Warenkorb prüfen',
          es: '4) Revisar Carrito',
        },
        text: {
          en: 'Review your cart items and applied credit here before placing your order.',
          ar: 'هنا بتراجع كل منتجاتك ورصيد الخصم قبل تأكيد الطلب.',
          tr: 'Siparişini onaylamadan önce ürünlerini ve indirim kredini buradan kontrol edebilirsin.',
          fr: 'Vérifiez vos articles et votre crédit ici avant de finaliser.',
          de: 'Prüfe hier deine Artikel und dein Guthaben vor dem Abschluss.',
          es: 'Revisa tus artículos y crédito aplicado aquí.',
        },
      },
    ],
  },
  buy_used: {
    id: 'buy_used',
    title: {
      en: 'Tour: Buy Used Hardware Safely',
      ar: 'جولة: شراء مستعمل بأمان 100%',
      tr: 'Tur: İkinci Eli Güvenle Al',
      fr: 'Parcours : Occasion Sécurisée',
      de: 'Tour: Gebraucht sicher kaufen',
      es: 'Tour: Comprar Usado Seguro',
    },
    steps: [
      {
        to: '/vault/check',
        title: {
          en: '1) Check Serial Against Theft',
          ar: '1) افحص السيريال ضد السرقة',
          tr: '1) Seri No ile Hırsızlık Kontrolü',
          fr: '1) Vérifier le Numéro de Série',
          de: '1) Seriennummer gegen Diebstahl prüfen',
          es: '1) Verificar Serie Antirrobo',
        },
        text: {
          en: 'Before paying: enter the console serial here. Try PS5-EG-2024-99104 (stolen alert) vs PS5-EG-2025-88412 (clean).',
          ar: 'قبل ما تدفع: اكتب سيريال الجهاز هنا. جرب PS5-EG-2024-99104 (مسروق) أو PS5-EG-2025-88412 (سليم).',
          tr: 'Ödemeden önce seri numarasını sorgula. Örnek: PS5-EG-2024-99104 (çalıntı) vs PS5-EG-2025-88412 (temiz).',
          fr: 'Avant de payer : entrez le numéro de série ici (ex: PS5-EG-2024-99104 vs PS5-EG-2025-88412).',
          de: 'Vor dem Kauf Seriennummer prüfen: z. B. PS5-EG-2024-99104 (gestohlen) vs. PS5-EG-2025-88412 (sauber).',
          es: 'Antes de pagar: ingresa el serial aquí (prueba PS5-EG-2024-99104 vs PS5-EG-2025-88412).',
        },
      },
      {
        to: '/gamepad-lab',
        title: {
          en: '2) Test Controller Drift in 3s',
          ar: '2) افحص الذراع في 3 ثواني',
          tr: '2) 3 Saniyede Kol Drift Testi',
          fr: '2) Tester le Drift en 3s',
          de: '2) Stick-Drift in 3s testen',
          es: '2) Probar Drift en 3s',
        },
        text: {
          en: 'Run a live stick-drift & button test (or click Simulation Mode) to get a verifiable Grade A–FAIL QR certificate.',
          ar: 'اختبر انحراف الأنالوج والأزرار مباشرة (أو اضغط Simulation Mode) واطلع بشهادة QR موثقة.',
          tr: 'Canlı drift ve tuş testi yap (veya Simulation Mode’a bas) ve doğrulanabilir A–FAIL QR sertifikası al.',
          fr: 'Lancez un test de drift en direct (ou Simulation Mode) pour obtenir un certificat QR noté A à FAIL.',
          de: 'Starte den Drift-Test (oder Simulation Mode) für ein verifizierbares QR-Zertifikat.',
          es: 'Ejecuta la prueba en vivo (o modo simulación) para obtener un certificado QR.',
        },
      },
      {
        to: '/store',
        title: {
          en: '3) Browse Verified Pre-Owned',
          ar: '3) تصفح المستعمل المفحوص',
          tr: '3) Onaylı İkinci El Ürünlere Bak',
          fr: '3) Voir l’Occasion Vérifiée',
          de: '3) Geprüfte Gebrauchtware ansehen',
          es: '3) Ver Seminuevos Verificados',
        },
        text: {
          en: 'Click the "Verified Pre-Owned" tab to inspect used gear with live Vault & Lab trust badges and 3D views.',
          ar: 'اضغط على تبويب "Verified Pre-Owned" في المتجر عشان تشوف الأجهزة المفحوصة وشاراتها وبزاوية 3D.',
          tr: 'Kasa ve Lab rozetli ikinci el ürünleri 3D incelemek için "Verified Pre-Owned" sekmesine tıkla.',
          fr: 'Cliquez sur "Verified Pre-Owned" pour inspecter les articles d’occasion certifiés en 3D.',
          de: 'Klicke auf "Verified Pre-Owned", um geprüfte Gebrauchtware mit Trust-Badges in 3D zu sehen.',
          es: 'Elige "Verified Pre-Owned" para ver equipos con insignias verificadas y vista 3D.',
        },
      },
      {
        to: '/vault/my-devices',
        title: {
          en: '4) Transfer Ownership via OTP',
          ar: '4) انقل الملكية بكود OTP',
          tr: '4) OTP ile Mülkiyeti Devret',
          fr: '4) Transfert de Propriété OTP',
          de: '4) Eigentum per OTP übertragen',
          es: '4) Transferir Propiedad por OTP',
        },
        text: {
          en: 'After purchase, the seller creates a 6-digit OTP in My Vault so ownership transfers permanently on the SHA-256 chain.',
          ar: 'بعد الشراء، البائع يطلع كود OTP من 6 أرقام من خزنته عشان الملكية تتسجل باسمك للأبد.',
          tr: 'Satın alma sonrası satıcı Kasam’dan 6 haneli OTP üretir ve cihaz kalıcı olarak senin adına geçer.',
          fr: 'Après l’achat, le vendeur génère un OTP à 6 chiffres pour transférer l’appareil à votre nom.',
          de: 'Nach dem Kauf erstellt der Verkäufer einen 6-stelligen OTP zur dauerhaften Übertragung.',
          es: 'Tras la compra, el vendedor genera un OTP de 6 dígitos para transferir la propiedad.',
        },
      },
    ],
  },
  owner_tools: {
    id: 'owner_tools',
    title: {
      en: 'Tour: Protect & Certify Gear',
      ar: 'جولة: حماية أجهزتك وفحصها',
      tr: 'Tur: Cihazını Koru & Sertifikala',
      fr: 'Parcours : Protéger ses Appareils',
      de: 'Tour: Hardware schützen',
      es: 'Tour: Proteger tu Equipo',
    },
    steps: [
      {
        to: '/login',
        title: {
          en: '1) Sign In or Pick Demo Account',
          ar: '1) تسجيل الدخول أو حساب تجريبي',
          tr: '1) Giriş Yap veya Demo Seç',
          fr: '1) Connexion ou Compte Démo',
          de: '1) Anmelden oder Demo wählen',
          es: '1) Iniciar Sesión o Demo',
        },
        text: {
          en: 'Sign in or click a 1-click Demo Account (like Ahmed) to unlock your Console Vault.',
          ar: 'سجل الدخول أو اضغط بضغطة واحدة على حساب Ahmed من درج الحسابات التجريبية.',
          tr: 'Konsol Kasanı açmak için giriş yap veya tek tıkla Ahmed demo hesabını seç.',
          fr: 'Connectez-vous ou cliquez sur le compte démo Ahmed pour accéder à votre coffre.',
          de: 'Melde dich an oder wähle per Klick das Demo-Konto Ahmed.',
          es: 'Inicia sesión o usa la cuenta demo de Ahmed con un clic.',
        },
      },
      {
        to: '/vault/my-devices',
        title: {
          en: '2) Manage Vault & Maintenance',
          ar: '2) خزنة الأجهزة وسجل الصيانة',
          tr: '2) Kasa & Bakım Kaydı',
          fr: '2) Gérer le Coffre',
          de: '2) Tresor & Wartung',
          es: '2) Gestionar Bóveda',
        },
        text: {
          en: 'Register your serials, log authorized repairs, or trigger an OTP transfer anytime.',
          ar: 'سجّل أجهزتك، وثّق الصيانة، أو انقل الملكية بكود OTP في أي وقت.',
          tr: 'Seri numaralarını kaydet, bakım geçmişi ekle veya istediğin zaman OTP devri başlat.',
          fr: 'Enregistrez vos séries, notez les réparations ou lancez un transfert OTP.',
          de: 'Registriere Seriennummern, speichere Reparaturen oder starte einen OTP-Transfer.',
          es: 'Registra tus series, anota reparaciones o inicia una transferencia OTP.',
        },
      },
      {
        to: '/gamepad-lab',
        title: {
          en: '3) Certify Your Controller',
          ar: '3) شهادة فحص لذراعك',
          tr: '3) Koluna QR Sertifikası Al',
          fr: '3) Certifier votre Manette',
          de: '3) Controller zertifizieren',
          es: '3) Certificar tu Mando',
        },
        text: {
          en: 'Run a 3-second test and link the QR certificate to boost trade-in value by +15%.',
          ar: 'اعمل فحص 3 ثواني واربط الشهادة بالخزنة عشان ترفع قيمة الاستبدال +15%.',
          tr: '3 saniyelik test yap, sertifikayı kasana bağla ve takas değerini +%15 artır.',
          fr: 'Faites un test de 3s pour obtenir un certificat QR (+15% en reprise).',
          de: 'Teste 3s lang und verknüpfe das QR-Zertifikat für +15% Eintausch-Bonus.',
          es: 'Haz la prueba de 3s y vincula el certificado QR (+15% en canje).',
        },
      },
    ],
  },
};

export const ASSISTANT_UI_TEXT = {
  en: {
    buttonTitle: 'Store Specialist',
    buttonSub: 'Guided help & game finder',
    headerTitle: 'PlayGrid Store Specialist',
    currentPage: 'Current page',
    explainHere: 'Explain here',
    back: 'Back',
    next: 'Next Step',
    finish: 'Finish',
    searching: 'Searching catalog…',
    placeholder: 'Ask how a feature works or request a game…',
    welcome: 'Welcome! I am your PlayGrid EG specialist. I can explain any page, guide you step by step, or recommend games in EGP.',
    reset: 'Fresh start! Tell me what you need or pick a guided tour below.',
    tourDone: 'All done with this tour! Let me know anytime if you need help.',
    foundPrefix: (n, budget) => `Found ${n} matching picks${budget ? ` within ${budget}` : ''}:`,
    noMatch: 'No exact match in stock right now — we logged your request for our team. Want to browse the storefront or take a guided tour?',
    browseStore: 'Browse Storefront',
    searchErr: 'Search is temporarily unavailable, but you can browse the Storefront or pick a guided tour below.',
  },
  ar: {
    buttonTitle: 'مساعد المتجر',
    buttonSub: 'امشي معي خطوة بخطوة',
    headerTitle: 'مساعد PlayGrid الشخصي',
    currentPage: 'مكانك الحالي',
    explainHere: 'اشرحلي هنا؟',
    back: 'السابق',
    next: 'الخطوة التالية',
    finish: 'إنهاء',
    searching: 'بدورلك في المتجر…',
    placeholder: 'اسألني عن أي ميزة أو اطلب لعبة بميزانيتك…',
    welcome: 'أهلاً بك! أنا موظف خدمة العملاء ومُرشدك جوه PlayGrid EG. أقدر أشرحلك كل صفحة، أمشي معاك خطوة بخطوة، أو أرشحلك ألعاب بميزانيتك بالجنيه.',
    reset: 'تم تجديد المحادثة! قولي محتاج مساعدة في إيه أو اختار جولة أمشي فيها معاك.',
    tourDone: 'مبروك! خلصنا الجولة دي مع بعض. لو محتاج مساعدة تانية أنا موجود دايماً.',
    foundPrefix: (n, budget) => `لقيت لك ${n} ترشيحات مناسبة${budget ? ` في حدود ${budget}` : ''}:`,
    noMatch: 'ما لقيناش نفس الطلب في المخزون حالياً، وسجّلنا طلبك للإدارة عشان نوفره. تحب تتصفح المتجر أو تبدأ جولة إرشادية؟',
    browseStore: 'تصفح كل المنتجات',
    searchErr: 'حصلت مشكلة مؤقتة في البحث، بس تقدر تتصفح المتجر مباشرة أو تختار جولة إرشادية تحت.',
  },
  tr: {
    buttonTitle: 'Mağaza Uzmanı',
    buttonSub: 'Adım adım rehber & arama',
    headerTitle: 'PlayGrid Mağaza Uzmanı',
    currentPage: 'Şu anki sayfa',
    explainHere: 'Burayı anlat',
    back: 'Geri',
    next: 'Sonraki Adım',
    finish: 'Bitir',
    searching: 'Katalogda aranıyor…',
    placeholder: 'Özellikleri sor veya bütçene göre oyun iste…',
    welcome: 'Hoş geldin! Ben PlayGrid EG mağaza uzmanıyım. Her sayfayı anlatabilir, adım adım rehberlik edebilir veya EGP bütçene göre oyun önerebilirim.',
    reset: 'Sohbet yenilendi! Ne aradığını yaz veya aşağıdan bir rehber tur seç.',
    tourDone: 'Bu turu tamamladık! Başka bir konuda yardıma ihtiyacın olursa buradayım.',
    foundPrefix: (n, budget) => `${budget ? `${budget} bütçesi içinde ` : ''}${n} uygun ürün buldum:`,
    noMatch: 'Şu an stokta birebir eşleşme yok — talebini ekibimize kaydettik. Mağazaya bakmak veya rehber tur başlatmak ister misin?',
    browseStore: 'Mağazayı Gör',
    searchErr: 'Arama geçici olarak kullanılamıyor; ancak mağazayı gezebilir veya tur başlatabilirsin.',
  },
  fr: {
    buttonTitle: 'Conseiller Boutique',
    buttonSub: 'Guide & recherche de jeux',
    headerTitle: 'Conseiller PlayGrid',
    currentPage: 'Page actuelle',
    explainHere: 'Expliquer ici',
    back: 'Retour',
    next: 'Étape suivante',
    finish: 'Terminer',
    searching: 'Recherche en cours…',
    placeholder: 'Posez une question ou cherchez un jeu…',
    welcome: 'Bienvenue ! Je suis votre conseiller PlayGrid EG. Je peux expliquer chaque page, vous guider étape par étape ou recommander des jeux en EGP.',
    reset: 'Nouvelle conversation ! Dites-moi ce dont vous avez besoin ou lancez un parcours.',
    tourDone: 'Parcours terminé ! N’hésitez pas si vous avez besoin d’aide.',
    foundPrefix: (n, budget) => `${n} suggestions trouvées${budget ? ` jusqu’à ${budget}` : ''} :`,
    noMatch: 'Aucun article exact en stock pour le moment — demande enregistrée pour notre équipe.',
    browseStore: 'Voir la Boutique',
    searchErr: 'Recherche momentanément indisponible, vous pouvez ouvrir la boutique directement.',
  },
  de: {
    buttonTitle: 'Shop-Assistent',
    buttonSub: 'Hilfe & Spiele-Finder',
    headerTitle: 'PlayGrid Shop-Assistent',
    currentPage: 'Aktuelle Seite',
    explainHere: 'Hier erklären',
    back: 'Zurück',
    next: 'Nächster Schritt',
    finish: 'Fertig',
    searching: 'Katalog wird durchsucht…',
    placeholder: 'Frage zu Funktionen oder Spielwunsch eingeben…',
    welcome: 'Willkommen! Ich bin dein PlayGrid EG Shop-Assistent. Ich erkläre jede Seite, führe dich Schritt für Schritt oder empfehle Spiele in EGP.',
    reset: 'Neu gestartet! Sag mir, wobei ich helfen kann, oder wähle eine Tour.',
    tourDone: 'Tour abgeschlossen! Melde dich jederzeit, wenn du weitere Hilfe brauchst.',
    foundPrefix: (n, budget) => `${n} passende Treffer${budget ? ` bis ${budget}` : ''} gefunden:`,
    noMatch: 'Aktuell kein genauer Treffer auf Lager — wir haben deinen Wunsch notiert.',
    browseStore: 'Shop öffnen',
    searchErr: 'Suche vorübergehend nicht verfügbar. Öffne direkt den Shop oder starte eine Tour.',
  },
  es: {
    buttonTitle: 'Asistente de Tienda',
    buttonSub: 'Guía paso a paso',
    headerTitle: 'Especialista PlayGrid',
    currentPage: 'Página actual',
    explainHere: 'Explicar aquí',
    back: 'Atrás',
    next: 'Siguiente paso',
    finish: 'Finalizar',
    searching: 'Buscando en catálogo…',
    placeholder: 'Pregunta cómo funciona o pide un juego…',
    welcome: '¡Bienvenido! Soy tu especialista de PlayGrid EG. Puedo explicarte cada página, guiarte paso a paso o recomendar juegos en EGP.',
    reset: '¡Conversación reiniciada! Dime qué necesitas o elige un tour.',
    tourDone: '¡Tour completado! Avísame cuando necesites más ayuda.',
    foundPrefix: (n, budget) => `Encontré ${n} opciones${budget ? ` hasta ${budget}` : ''}:`,
    noMatch: 'Sin coincidencia exacta en stock — registramos tu solicitud para nuestro equipo.',
    browseStore: 'Explorar Tienda',
    searchErr: 'Búsqueda temporalmente no disponible, puedes explorar la tienda directamente.',
  },
};

const FAQ_TOPICS = [
  {
    keywords: [
      'شرح', 'الموقع', 'البرنامج', 'بيعمل', 'ايه ده', 'ازاي', 'ابدأ', 'مساعدة', 'ساعدني',
      'explain', 'what is', 'how does', 'help', 'guide', 'overview', 'start',
      'anlat', 'nedir', 'nasıl', 'yardım', 'site', 'başla',
      'expliquer', 'comment', 'aide', 'erklären', 'wie funktioniert', 'hilfe', 'explica', 'ayuda', 'cómo',
    ],
    text: {
      en: 'Welcome to PlayGrid EG! It combines: (1) an EGP gaming store with Squad Split discounts and Instant Trade-In, and (2) anti-theft hardware verification (Serial Checker, Live Gamepad Lab, and OTP Vault). Pick a guided tour below and I will walk you through step by step!',
      ar: 'أهلاً بك في PlayGrid EG! الموقع بيجمع حاجتين: (1) متجر ألعاب وبلايستيشن بالأسعار المصرية مع باقات الأصدقاء والاستبدال، و(2) نظام أمان وفحص للمستعمل (فحص السيريال ضد السرقة + مختبر فحص الدراعات + خزنة نقل الملكية بـ OTP). اختار أي جولة تحت وأنا همشي معاك خطوة بخطوة!',
      tr: 'PlayGrid EG’ye hoş geldin! Burada iki ana sistem var: (1) EGP fiyatlı oyun mağazası, grup paketleri ve takas; (2) hırsızlık önleyici seri no kontrolü, canlı Gamepad test laboratuvarı ve OTP devir kasası. Aşağıdan bir tur seç, adım adım birlikte gezelim!',
      fr: 'Bienvenue sur PlayGrid EG ! Il combine une boutique EGP (avec packs Squad et reprise) et un système antivol/diagnostic (vérification de série, labo manettes et coffre OTP).',
      de: 'Willkommen bei PlayGrid EG! Die Plattform vereint einen EGP-Shop (mit Squad-Bundles & Eintausch) und Hardware-Sicherheit (Seriennummern-Check, Gamepad-Labor & OTP-Tresor).',
      es: '¡Bienvenido a PlayGrid EG! Combina tienda en EGP (con Squads y canje) y verificación de hardware (chequeo de serie, lab de mandos y bóveda OTP).',
    },
    links: [
      { key: 'store', to: '/store' },
      { key: 'serial', to: '/vault/check' },
    ],
  },
  {
    keywords: [
      'سيريال', 'مسروق', 'مستعمل', 'خزنة', 'نقل', 'ملكية', 'otp',
      'serial', 'stolen', 'vault', 'transfer', 'used', 'secondhand',
      'seri', 'çalıntı', 'ikinci el', 'kasa', 'devir',
      'série', 'volé', 'coffre', 'occasion', 'seriennummer', 'gestohlen', 'tresor', 'robado', 'bóveda', 'usado',
    ],
    text: {
      en: 'To verify used hardware: open Public Serial Checker and enter the console serial to confirm it is clean on our SHA-256 ledger. In My Console Vault, owners can log repairs, report theft, or transfer ownership via a 6-digit OTP.',
      ar: 'عشان تشتري مستعمل بأمان: افتح "Public Serial Checker" واكتب السيريال عشان تتأكد إنه مش مسروق وسجلّه سليم بـ SHA-256. ومن "My Console Vault" تقدر تنقل الملكية بكود OTP من 6 أرقام.',
      tr: 'İkinci el doğrulamak için "Seri No Sorgulama"ya girip seri numarasını SHA-256 kaydında kontrol edebilirsin. "Konsol Kasam"da ise cihaz kaydedip 6 haneli OTP ile devredebilirsin.',
      fr: 'Ouvrez le Vérificateur de Série pour vérifier le statut antivol SHA-256 avant achat, et utilisez Mon Coffre pour transférer la propriété via OTP.',
      de: 'Prüfe gebrauchte Konsolen im Seriennummern-Check auf der SHA-256-Liste und nutze Mein Tresor für den 6-stelligen OTP-Eigentumstransfer.',
      es: 'Abre el Verificador de Serie para revisar el historial antirrobo SHA-256, y usa Mi Bóveda para transferir propiedad con OTP.',
    },
    links: [
      { key: 'serial', to: '/vault/check' },
      { key: 'vault', to: '/vault/my-devices' },
    ],
  },
  {
    keywords: [
      'دراع', 'ذراع', 'انحراف', 'درفت', 'فحص', 'شهادة', 'qr',
      'gamepad', 'controller', 'drift', 'dualsense', 'cert',
      'kol', 'kumanda', 'test', 'sertifika',
      'manette', 'test', 'certificat', 'lenkrad', 'mando',
    ],
    text: {
      en: 'The Live Gamepad Lab reads stick drift and buttons directly in your browser in 3 seconds (or via Simulation Mode) and issues a verifiable QR certificate graded A to FAIL.',
      ar: 'مختبر الدراعات (Gamepad Lab) بيفحص الأنالوج والأزرار مباشرة في متصفحك خلال 3 ثواني (أو عبر Simulation Mode) ويطلع شهادة فحص QR بدرجة A إلى FAIL.',
      tr: 'Canlı Gamepad Laboratuvarı 3 saniyede stick drift ve tuş testi yapar (istersen Simulation Mode ile) ve A–FAIL arası QR sertifikası üretir.',
      fr: 'Le Labo Manettes teste le drift en 3 secondes (ou via Simulation Mode) et délivre un certificat QR noté A à FAIL.',
      de: 'Das Gamepad-Labor misst Stick-Drift in 3 Sekunden (oder im Simulationsmodus) und erstellt ein QR-Zertifikat (A bis FAIL).',
      es: 'El Lab de Mandos mide el drift en 3 segundos (o en modo simulación) y genera un certificado QR grado A–FAIL.',
    },
    links: [{ key: 'gamepad', to: '/gamepad-lab' }],
  },
  {
    keywords: [
      'استبدال', 'تبديل', 'ابدل', 'سعر جهازي', 'trade', 'swap', 'credit',
      'takas', 'kredi', 'reprise', 'eintausch', 'canje',
    ],
    text: {
      en: 'In Instant Trade-In, pick your console or controller and condition to get an instant EGP quote (+15% bonus with a Grade A Gamepad Lab certificate) and apply the credit to your cart.',
      ar: 'في صفحة "Instant Trade-In" بتختار جهازك أو ذراعك وحالته وتاخد تقييم فوري بالجنيه، ولو معاه شهادة فحص Grade A بتاخد +15% زيادة تتخصم من السلة.',
      tr: 'Anında Takas sayfasında cihazını ve durumunu seçip EGP teklifi alabilirsin (Grade A sertifikayla +%15 bonus) ve krediyi sepetine uygulayabilirsin.',
      fr: 'Dans Reprise Instantanée, estimez votre appareil en EGP (+15% avec certificat Grade A) et déduisez le crédit du panier.',
      de: 'Im Sofort-Eintausch erhältst du einen direkten EGP-Wert (+15% mit Grade-A-Zertifikat) als Guthaben für den Warenkorb.',
      es: 'En Canje Instantáneo obtienes una cotización en EGP (+15% con certificado Grade A) aplicable al carrito.',
    },
    links: [{ key: 'tradein', to: '/trade-in' }],
  },
  {
    keywords: [
      'اصحاب', 'صحاب', 'شلة', 'خصم', 'توفير', 'باقة', 'سكواد',
      'squad', 'bundle', 'friends', 'split', 'discount',
      'grup', 'arkadaş', 'paket', 'indirim',
      'groupe', 'amis', 'rabatt', 'freunde', 'amigos', 'descuento',
    ],
    text: {
      en: 'Squad Split Bundles let 2, 3, or 4 players team up on bundles for automatic 8%, 12%, or 15% discounts with a shareable join link.',
      ar: 'باقات الأصدقاء (Squad Split Bundles) بتخليك تقسم شراء باقة بين 2 أو 3 أو 4 لاعبين بخصم تلقائي 8% أو 12% أو 15% وتبعت رابط لأصحابك!',
      tr: 'Grup Paketleri ile 2, 3 veya 4 oyuncu birleşip %8, %12 veya %15 otomatik indirim alabilir ve katılım linki paylaşabilir.',
      fr: 'Les Packs Squad permettent à 2–4 joueurs d’obtenir 8%, 12% ou 15% de réduction avec un lien de partage.',
      de: 'Mit Squad-Bundles sparen 2–4 Spieler automatisch 8%, 12% oder 15% über einen gemeinsamen Einladungslink.',
      es: 'Con Squad Split Bundles de 2 a 4 jugadores ahorran 8%, 12% o 15% automáticamente.',
    },
    links: [{ key: 'squads', to: '/squad-bundles' }],
  },
  {
    keywords: [
      'دفع', 'سلة', 'شراء', 'فودافون', 'انستاباي', 'كاش', 'اوردر',
      'checkout', 'cart', 'pay', 'cod', 'instapay', 'vodafone',
      'sepet', 'ödeme', 'satın al', 'panier', 'warenkorb', 'carrito', 'pago',
    ],
    text: {
      en: 'Add any item from the Storefront (+ Cart) and watch your live badge on Checkout. The platform supports COD, InstaPay, and Vodafone Cash.',
      ar: 'أضف أي منتج للسلة من المتجر (+ Cart) وشاهد العداد فوق عند السلة. المنصة مجهزة للدفع عند الاستلام (COD) وInstaPay وVodafone Cash.',
      tr: 'Mağazadan istediğin ürünü sepete (+ Cart) ekle. Platform COD, InstaPay ve Vodafone Cash ödemelerini destekler.',
      fr: 'Ajoutez un article depuis la boutique (+ Cart). La plateforme supporte COD, InstaPay et Vodafone Cash.',
      de: 'Füge Artikel im Shop hinzu (+ Cart). Unterstützt werden COD, InstaPay und Vodafone Cash.',
      es: 'Añade artículos desde la tienda (+ Cart). Soporta COD, InstaPay y Vodafone Cash.',
    },
    links: [
      { key: 'store', to: '/store' },
      { key: 'checkout', to: '/checkout' },
    ],
  },
  {
    keywords: [
      'اعدادات', 'سيتنج', 'لغة', 'settings', 'language', 'ayarlar', 'dil', 'paramètres', 'langue', 'einstellungen', 'sprache', 'ajustes', 'idioma',
    ],
    text: {
      en: 'You can change the site language (6 languages) anytime from the top bar or on the Settings page, and I will automatically switch with you!',
      ar: 'تقدر تغير لغة الموقع بين 6 لغات من فوق أو من صفحة الإعدادات، وأنا هتحول معاك تلقائياً لنفس اللغة!',
      tr: 'Üst menüden veya Ayarlar sayfasından 6 dil arasında geçiş yapabilirsin; ben de otomatik olarak aynı dile geçerim!',
      fr: 'Vous pouvez changer de langue (6 choix) dans la barre supérieure ou dans Paramètres, et je m’adapterai automatiquement !',
      de: 'Du kannst oben oder in den Einstellungen zwischen 6 Sprachen wechseln – ich passe mich automatisch an!',
      es: 'Puedes cambiar entre 6 idiomas arriba o en Ajustes, ¡y yo cambiaré automáticamente contigo!',
    },
    links: [{ key: 'store', to: '/store' }],
  },
];

export function detectMessageLanguage(text, fallbackLang = 'en') {
  const s = (text || '').trim();
  if (/[\u0600-\u06FF]/.test(s)) return 'ar';
  if (/[çğıöşüÇĞİÖŞÜ]/.test(s) || /\b(merhaba|selam|oyun|nasıl|yardım|sepet|seri|takas)\b/i.test(s)) return 'tr';
  return fallbackLang;
}

const GREETINGS = {
  en: 'Welcome to PlayGrid EG! Would you like a quick explanation of the site, a guided tour, or a game recommendation in EGP?',
  ar: 'أهلاً بك يا فندم في PlayGrid EG! تحب أشرحلك الموقع، نمشي في جولة خطوة بخطوة، ولا تدور على لعبة بميزانية معينة؟',
  tr: 'PlayGrid EG’ye hoş geldin! Siteyi anlatmamı mı, adım adım tur yapmamızı mı yoksa EGP bütçene göre oyun önermemi mi istersin?',
  fr: 'Bienvenue sur PlayGrid EG ! Voulez-vous une visite guidée ou une recommandation de jeu en EGP ?',
  de: 'Willkommen bei PlayGrid EG! Möchtest du eine geführte Tour oder eine Spiele-Empfehlung in EGP?',
  es: '¡Bienvenido a PlayGrid EG! ¿Quieres un tour guiado o una recomendación de juego en EGP?',
};

export function matchAssistantFaq(text, preferredLang = 'en') {
  const clean = (text || '').trim().toLowerCase();
  const lang = detectMessageLanguage(clean, preferredLang);
  const labels = ACTION_LABELS[lang] || ACTION_LABELS.en;

  if (/^(hi|hello|hey|salam|merhaba|selam|bonjour|hallo|hola|اهلا|أهلا|السلام|مرحبا|هاي|ازيك)[\s!؟?]*$/i.test(clean)) {
    return {
      lang,
      text: GREETINGS[lang] || GREETINGS.en,
      links: [{ label: labels.store, to: '/store' }],
    };
  }

  for (const topic of FAQ_TOPICS) {
    if (topic.keywords.some((kw) => clean.includes(kw))) {
      return {
        lang,
        text: topic.text[lang] || topic.text.en,
        links: (topic.links || []).map((l) => ({ label: labels[l.key] || l.key, to: l.to })),
      };
    }
  }
  return null;
}
