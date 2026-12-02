// Bilingual site knowledge, page context, and step-by-step guided tours
// for the PlayGrid EG Store Assistant.

export const PAGE_CONTEXTS = [
  {
    match: (p) => p === '/',
    ar: {
      title: 'الصفحة الرئيسية',
      summary: 'هنا نقطة البداية: تقدر تستخدم الباحث الذكي للألعاب فوراً، تشوف المنتجات المميزة، أو تبدأ فحص أي جهاز مستعمل.',
      actions: [
        { label: 'تصفح المتجر', to: '/store' },
        { label: 'فحص سيريال مستعمل', to: '/vault/check' },
      ],
    },
    en: {
      title: 'Home Page',
      summary: 'Your starting point: use the Smart Game Finder, browse featured EGP gear, or jump straight into hardware verification.',
      actions: [
        { label: 'Browse Storefront', to: '/store' },
        { label: 'Verify a Serial', to: '/vault/check' },
      ],
    },
  },
  {
    match: (p) => p === '/store',
    ar: {
      title: 'المتجر (Storefront)',
      summary: 'تقدر تبحث بالعربي أو الإنجليزي، تفلتر حسب الجديد/المستعمل المفحوص والسعر والمنصة، وتقارن بين منتجين أو تستخدم Smart Game Finder فوق.',
      actions: [
        { label: 'عروض الأصدقاء (Squads)', to: '/squad-bundles' },
        { label: 'الاستبدال الفوري', to: '/trade-in' },
      ],
    },
    en: {
      title: 'Storefront Catalog',
      summary: 'Search in English or Arabic, filter by condition/platform/budget, compare 2 items side-by-side, or use the Smart Game Finder.',
      actions: [
        { label: 'Squad Bundles', to: '/squad-bundles' },
        { label: 'Instant Trade-In', to: '/trade-in' },
      ],
    },
  },
  {
    match: (p) => p.startsWith('/store/'),
    ar: {
      title: 'صفحة تفاصيل المنتج',
      summary: 'هنا تقدر تلف وتشوف المنتج بزاوية 3D، تراجع شارات الفحص والأمان للمستعمل، تقرأ التقييمات، وتضيفه للسلة.',
      actions: [
        { label: 'العودة للمتجر', to: '/store' },
        { label: 'الذهاب للسلة', to: '/checkout' },
      ],
    },
    en: {
      title: 'Product Details',
      summary: 'Inspect the interactive 3D showcase, check Serial Vault / Gamepad Lab trust badges, read verified reviews, and add to cart.',
      actions: [
        { label: 'Back to Store', to: '/store' },
        { label: 'Go to Checkout', to: '/checkout' },
      ],
    },
  },
  {
    match: (p) => p.startsWith('/squad-bundles'),
    ar: {
      title: 'باقات الأصدقاء (Squad Split Bundles)',
      summary: 'تقدر تعمل باقة لـ 2 أو 3 أو 4 لاعبين وتاخد خصم تلقائي 8% أو 12% أو 15% وتبعت رابط الدعوة لأصحابك.',
      actions: [
        { label: 'تصفح الألعاب', to: '/store' },
        { label: 'الذهاب للسلة', to: '/checkout' },
      ],
    },
    en: {
      title: 'Squad Split Bundles',
      summary: 'Team up with 2–4 players for automatic 8% / 12% / 15% tiered discounts and share a join link.',
      actions: [
        { label: 'Browse Catalog', to: '/store' },
        { label: 'Go to Checkout', to: '/checkout' },
      ],
    },
  },
  {
    match: (p) => p === '/trade-in',
    ar: {
      title: 'حاسبة الاستبدال الفوري (Trade-In)',
      summary: 'اختر جهازك أو ذراعك القديم واحصل على تقييم فوري بالجنيه، ولو معاه شهادة Gamepad Lab Grade A بتاخد +15% زيادة.',
      actions: [
        { label: 'افحص ذراعك أولاً', to: '/gamepad-lab' },
        { label: 'تصفح المتجر', to: '/store' },
      ],
    },
    en: {
      title: 'Instant EGP Trade-In',
      summary: 'Estimate your console or controller value in EGP, with a +15% bonus if paired with a Grade A Gamepad Lab certificate.',
      actions: [
        { label: 'Test Controller First', to: '/gamepad-lab' },
        { label: 'Browse Storefront', to: '/store' },
      ],
    },
  },
  {
    match: (p) => p === '/vault/check',
    ar: {
      title: 'فاحص السيريال العام (Serial Checker)',
      summary: 'اكتب رقم سيريال أي PS5 أو PS4 أو DualSense قبل ما تشتريه مستعمل عشان تتأكد إنه نظيف ومش مبلّغ عنه مسروق (جرب: PS5-EG-2024-99104 أو PS5-EG-2025-88412).',
      actions: [
        { label: 'خزنتي (My Vault)', to: '/vault/my-devices' },
        { label: 'مختبر الدراعات', to: '/gamepad-lab' },
      ],
    },
    en: {
      title: 'Public Serial Checker',
      summary: 'Verify any PS5/PS4 or DualSense serial against our SHA-256 anti-theft ledger before buying used (try: PS5-EG-2024-99104 or PS5-EG-2025-88412).',
      actions: [
        { label: 'My Console Vault', to: '/vault/my-devices' },
        { label: 'Gamepad Lab', to: '/gamepad-lab' },
      ],
    },
  },
  {
    match: (p) => p === '/vault/my-devices',
    ar: {
      title: 'خزنة أجهزتي (My Console Vault)',
      summary: 'سجّل أجهزتك بالسيريال، وثّق الصيانة، بلّغ عن سرقة لا قدر الله، أو انقل الملكية لمشتري جديد بكود OTP من 6 أرقام.',
      actions: [
        { label: 'فاحص السيريال العام', to: '/vault/check' },
        { label: 'تصفح المتجر', to: '/store' },
      ],
    },
    en: {
      title: 'My Console Vault',
      summary: 'Register serials, log maintenance, toggle stolen alerts, and safely transfer device ownership using a 6-digit OTP.',
      actions: [
        { label: 'Public Serial Checker', to: '/vault/check' },
        { label: 'Browse Storefront', to: '/store' },
      ],
    },
  },
  {
    match: (p) => p === '/gamepad-lab' || p.startsWith('/verify-cert/'),
    ar: {
      title: 'مختبر فحص الدراعات (Gamepad Lab)',
      summary: 'وصّل ذراع PS5/PS4 بالكمبيوتر أو فعّل Simulation Mode لفحص انحراف الأنالوج (Stick Drift) في 3 ثواني واستخراج شهادة QR موثقة.',
      actions: [
        { label: 'استبدال الذراع (Trade-In)', to: '/trade-in' },
        { label: 'فاحص السيريال', to: '/vault/check' },
      ],
    },
    en: {
      title: 'Live Gamepad Lab',
      summary: 'Connect a controller or use Simulation Mode to run a 3-second stick-drift test and generate a verifiable QR health certificate.',
      actions: [
        { label: 'Estimate Trade-In', to: '/trade-in' },
        { label: 'Serial Checker', to: '/vault/check' },
      ],
    },
  },
  {
    match: (p) => p === '/checkout',
    ar: {
      title: 'السلة والدفع (Checkout)',
      summary: 'هنا بتراجع المنتجات اللي أضفتها ورصيد الاستبدال. وحدة الدفع الكاملة (Role 3: COD / InstaPay / Vodafone Cash / PDF) قيد الربط النهائي.',
      actions: [
        { label: 'العودة للمتجر', to: '/store' },
        { label: 'حساب الاستبدال', to: '/trade-in' },
      ],
    },
    en: {
      title: 'Cart & Checkout',
      summary: 'Review your cart draft and trade-in credit. Full COD / InstaPay / Vodafone Cash & QR PDF checkout (Role 3) plugs in here.',
      actions: [
        { label: 'Back to Storefront', to: '/store' },
        { label: 'Trade-In Calculator', to: '/trade-in' },
      ],
    },
  },
  {
    match: (p) => p === '/admin/bi',
    ar: {
      title: 'لوحة ذكاء الأعمال للإدارة (Admin BI)',
      summary: 'متابعة المبيعات والـ GMV، تنبيهات المخزون المنخفض، إدارة الطلبات وتصدير CSV، المرتجعات، رادار الألعاب الناقصة، وتجربة التوصيات.',
      actions: [
        { label: 'عرض المتجر', to: '/store' },
      ],
    },
    en: {
      title: 'Admin BI Dashboard',
      summary: 'Monitor GMV & revenue charts, low-stock alerts, orders + CSV export, return approvals, search-gap radar, and recommendation logs.',
      actions: [
        { label: 'View Storefront', to: '/store' },
      ],
    },
  },
  {
    match: (p) => p === '/admin/security',
    ar: {
      title: 'مركز الأمان والتدقيق (Security Center)',
      summary: 'فحص سلامة سلسلة SHA-256 للخزنة، محاكاة اكتشاف التلاعب في قاعدة البيانات، ومراجعة سجل التدقيق وتصدير CSV.',
      actions: [
        { label: 'لوحة الـ BI', to: '/admin/bi' },
      ],
    },
    en: {
      title: 'Admin Security & Audit Center',
      summary: 'Verify SHA-256 hash-chain integrity, run the live tamper simulation lab, and inspect/export the audit trail.',
      actions: [
        { label: 'Open Admin BI', to: '/admin/bi' },
      ],
    },
  },
];

export function getPageContext(pathname, lang = 'ar') {
  const found = PAGE_CONTEXTS.find((c) => c.match(pathname)) || PAGE_CONTEXTS[0];
  return found[lang] || found.en;
}

export const GUIDED_TOURS = {
  buy_new: {
    id: 'buy_new',
    title: { ar: 'جولة: شراء لعبة أو جهاز', en: 'Tour: Buy a Game or Console' },
    steps: [
      {
        to: '/store',
        title: { ar: '1) تصفح المتجر والفلترة', en: '1) Browse & Filter the Catalog' },
        text: {
          ar: 'وصلناك لصفحة المتجر. جرّب تكتب اسم اللعبة بالعربي أو الإنجليزي (أو افتح Smart Game Finder فوق)، وفلتر حسب المنصة PS5/PS4 والميزانية.',
          en: 'We are on the Storefront. Search in English or Arabic, filter by PS5/PS4 and budget, or use the Smart Game Finder above.',
        },
      },
      {
        to: '/squad-bundles',
        title: { ar: '2) وفّر مع أصحابك (Squad Bundles)', en: '2) Save up to 15% with Squad Bundles' },
        text: {
          ar: 'لو هتشتري مع صحابك، اعمل باقة جماعية من هنا وخد خصم تلقائي لحد 15% وابعتلهم رابط المشاركة.',
          en: 'Buying with friends? Create a 2–4 player Squad Bundle here for 8%–15% off and share the slot link.',
        },
      },
      {
        to: '/trade-in',
        title: { ar: '3) اخصم قيمة جهازك القديم', en: '3) Apply Instant Trade-In Credit' },
        text: {
          ar: 'لو عندك جهاز أو ذراع قديم، احسب قيمته بالجنيه هنا وطبّق الرصيد على طلبك فوراً.',
          en: 'Have old gear? Estimate its EGP value here and apply the trade-in credit straight to your order.',
        },
      },
      {
        to: '/checkout',
        title: { ar: '4) مراجعة السلة وإتمام الطلب', en: '4) Review Cart & Checkout' },
        text: {
          ar: 'هنا بتشوف ملخص السلة والخصم النهائي. تقدر ترجع في أي وقت للمتجر لإضافة منتجات أخرى.',
          en: 'Here you review your cart summary and trade-in credit before placing your order.',
        },
      },
    ],
  },
  buy_used: {
    id: 'buy_used',
    title: { ar: 'جولة: شراء مستعمل بأمان 100%', en: 'Tour: Buy Used Hardware Safely' },
    steps: [
      {
        to: '/vault/check',
        title: { ar: '1) افحص السيريال ضد السرقة', en: '1) Check Serial Against Theft' },
        text: {
          ar: 'أول خطوة قبل ما تدفع جنيه: اكتب سيريال الجهاز هنا. جرب تدخل PS5-EG-2024-99104 (مسروق) أو PS5-EG-2025-88412 (نظيف).',
          en: 'Before paying: enter the console serial here. Try PS5-EG-2024-99104 (stolen alert) vs PS5-EG-2025-88412 (clean).',
        },
      },
      {
        to: '/gamepad-lab',
        title: { ar: '2) افحص الذراع في 3 ثواني', en: '2) Test Controller Drift in 3s' },
        text: {
          ar: 'هنا بنقيس انحراف الأنالوج والأزرار مباشرة من المتصفح (أو عبر Simulation Mode) ونطلع شهادة QR بدرجة A إلى FAIL.',
          en: 'Test stick drift & buttons live (or click Simulation Mode) to get a verified Grade A–FAIL QR certificate.',
        },
      },
      {
        to: '/store',
        title: { ar: '3) شوف الأجهزة المستعملة المفحوصة', en: '3) Browse Verified Pre-Owned' },
        text: {
          ar: 'اضغط على تبويب "Verified Pre-Owned" في المتجر عشان تشوف الأجهزة اللي ليها شارات أمان وفحص حية، وشوفها بـ 3D.',
          en: 'Select the "Verified Pre-Owned" tab in the Storefront to inspect pre-owned gear with live Vault & Lab trust badges.',
        },
      },
      {
        to: '/vault/my-devices',
        title: { ar: '4) انقل الملكية بكود OTP', en: '4) Transfer Ownership via OTP' },
        text: {
          ar: 'بعد الشراء، البائع بيبعتلك كود OTP من 6 أرقام من خزنته عشان الجهاز يتسجل باسمك في سلسلة SHA-256 للأبد.',
          en: 'After purchase, the seller generates a 6-digit OTP in My Vault so ownership transfers permanently to your account.',
        },
      },
    ],
  },
  owner_tools: {
    id: 'owner_tools',
    title: { ar: 'جولة: حماية أجهزتك وفحصها', en: 'Tour: Protect & Test Your Gear' },
    steps: [
      {
        to: '/login',
        title: { ar: '1) سجّل الدخول (أو استخدم حساب تجريبي)', en: '1) Sign In (or Use Demo Account)' },
        text: {
          ar: 'عشان توصل لخزنة أجهزتك، سجل الدخول أو اضغط بضغطة واحدة على حساب Ahmed في درج الحسابات التجريبية.',
          en: 'Sign in or click a 1-click Demo Account (like Ahmed) to access your personal Console Vault.',
        },
      },
      {
        to: '/vault/my-devices',
        title: { ar: '2) خزنة الأجهزة وسجل الصيانة', en: '2) Manage Devices & Maintenance' },
        text: {
          ar: 'هنا تشوف أجهزتك المسجلة، تضيف سيريال جديد، تسجل صيانة، أو تعمل نقل ملكية بكود OTP.',
          en: 'View your registered serials, add a new console, log maintenance, or initiate an OTP ownership transfer.',
        },
      },
      {
        to: '/gamepad-lab',
        title: { ar: '3) اصنع شهادة فحص لذراعك', en: '3) Certify Your Controller' },
        text: {
          ar: 'اعمل اختبار 3 ثواني لذراعك واربط الشهادة بالخزنة، ولو حبيت تبيعه أو تستبدله هترفع قيمته +15%.',
          en: 'Run a 3-second drift test, link the QR certificate to your vault, and unlock a +15% Grade A trade-in bonus.',
        },
      },
    ],
  },
};

const FAQ_TOPICS = [
  {
    keywords: ['شرح', 'الموقع', 'البرنامج', 'بيعمل', 'ايه ده', 'ازاي', 'ابدأ', 'مساعدة', 'ساعدني', 'explain', 'what is', 'how does', 'help', 'guide', 'overview', 'start'],
    ar: 'أهلاً بك في PlayGrid EG! أنا مساعدك الشخصي داخل المتجر. الموقع بيجمع حاجتين: (1) متجر ألعاب وبلايستيشن بالأسعار المصرية مع باقات الأصدقاء والاستبدال، و(2) نظام أمان وفحص للمستعمل (فحص السيريال ضد السرقة + مختبر فحص الدراعات + خزنة نقل الملكية بـ OTP). اختار أي جولة تحت وأنا همشي معاك خطوة بخطوة!',
    en: 'Welcome to PlayGrid EG! I am your store specialist. PlayGrid combines: (1) an EGP gaming store with Squad Split discounts and Instant Trade-In, and (2) anti-theft hardware verification (Serial Checker, Live Gamepad Lab, and OTP Vault). Pick a guided tour below and I will walk you through step by step!',
    links: [
      { label: { ar: 'افتح المتجر', en: 'Open Storefront' }, to: '/store' },
      { label: { ar: 'افحص سيريال', en: 'Check a Serial' }, to: '/vault/check' },
    ],
  },
  {
    keywords: ['سيريال', 'مسروق', 'مستعمل', 'خزنة', 'نقل', 'ملكية', 'otp', 'serial', 'stolen', 'vault', 'transfer', 'used', 'secondhand'],
    ar: 'عشان تشتري مستعمل بأمان: افتح "Public Serial Checker" واكتب السيريال عشان تتأكد إنه مش مسروق وسجلّه سليم بـ SHA-256. ولو إنت البائع أو المشتري وعندك حساب، من "My Console Vault" تقدر تنقل الملكية بكود OTP من 6 أرقام.',
    en: 'To verify used hardware: open Public Serial Checker and enter the console serial to confirm it is clean on our SHA-256 ledger. In My Console Vault, owners can log repairs, report theft, or transfer ownership via a 6-digit OTP.',
    links: [
      { label: { ar: 'فاحص السيريال العام', en: 'Public Serial Checker' }, to: '/vault/check' },
      { label: { ar: 'خزنة أجهزتي', en: 'My Console Vault' }, to: '/vault/my-devices' },
    ],
  },
  {
    keywords: ['دراع', 'ذراع', 'انحراف', 'درفت', 'فحص', 'شهادة', 'qr', 'gamepad', 'controller', 'drift', 'dualsense', 'cert'],
    ar: 'مختبر الدراعات (Gamepad Lab) بيفحص الأنالوج والأزرار مباشرة في متصفحك خلال 3 ثواني! ولو معكش ذراع متوصل دلوقتي تقدر تجرب "Simulation Mode" وتشوف شهادة الفحص بالـ QR ودرجة الحالة (Grade A إلى FAIL).',
    en: 'The Live Gamepad Lab reads stick drift and buttons directly in your browser in 3 seconds (or via Simulation Mode) and issues a verifiable QR certificate graded A to FAIL.',
    links: [{ label: { ar: 'افتح مختبر الدراعات', en: 'Launch Gamepad Lab' }, to: '/gamepad-lab' }],
  },
  {
    keywords: ['استبدال', 'تبديل', 'ابدل', 'سعر جهازي', 'trade', 'swap', 'credit'],
    ar: 'في صفحة "Instant Trade-In" بتختار جهازك أو ذراعك وحالته وتاخد تقييم فوري بالجنيه المصري، ولو معاه شهادة فحص Grade A بتاخد بونص +15% على السعر وتتخصم من مشترياتك في المتجر.',
    en: 'In Instant Trade-In, pick your console or controller and condition to get an instant EGP quote (+15% bonus with a Grade A Gamepad Lab certificate) and apply the credit to your cart.',
    links: [{ label: { ar: 'حاسبة الاستبدال', en: 'Open Trade-In' }, to: '/trade-in' }],
  },
  {
    keywords: ['اصحاب', 'صحاب', 'شلة', 'خصم', 'توفير', 'باقة', 'سكواد', 'squad', 'bundle', 'friends', 'split', 'discount'],
    ar: 'باقات الأصدقاء (Squad Split Bundles) بتخليك تقسم شراء نسخ أو باقة بين 2 أو 3 أو 4 لاعبين بخصم تلقائي 8% أو 12% أو 15% وتبعت رابط لأصحابك يحجزوا دورهم!',
    en: 'Squad Split Bundles let 2, 3, or 4 players team up on bundles for automatic 8%, 12%, or 15% discounts with a shareable join link.',
    links: [{ label: { ar: 'باقات الأصدقاء', en: 'Squad Bundles' }, to: '/squad-bundles' }],
  },
  {
    keywords: ['دفع', 'سلة', 'شراء', 'فودافون', 'انستاباي', 'كاش', 'اوردر', 'checkout', 'cart', 'pay', 'cod', 'instapay', 'vodafone'],
    ar: 'تقدر تضيف أي منتج للسلة من المتجر (+ Cart) وتلاقي العداد فوق عند "Checkout". المنصة مجهزة للدفع عند الاستلام (COD) وInstaPay وVodafone Cash (وحدة Checkout الكاملة من Role 3 جاهزة للربط).',
    en: 'Add any item from the Storefront (+ Cart) and watch your live badge on Checkout. The platform supports COD, InstaPay, and Vodafone Cash (Role 3 full checkout flow is ready for handoff).',
    links: [
      { label: { ar: 'افتح المتجر', en: 'Go to Storefront' }, to: '/store' },
      { label: { ar: 'السلة والدفع', en: 'Open Checkout' }, to: '/checkout' },
    ],
  },
  {
    keywords: ['حساب', 'دخول', 'تسجيل', 'باسورد', 'ادمن', 'bi', 'تحليلات', 'login', 'account', 'admin', 'register', 'demo'],
    ar: 'من صفحة Sign In تقدر تسجل دخول بضغطة واحدة باستخدام الحسابات التجريبية (مثل أحمد للعميل، أو admin@playgrid.eg للإدارة لمشاهدة لوحة Admin BI ومركز الأمان).',
    en: 'On the Sign In page, you can log in with 1 click using the Demo Accounts drawer (Ahmed for customer flows, or admin@playgrid.eg for Admin BI & Security Center).',
    links: [{ label: { ar: 'صفحة تسجيل الدخول', en: 'Sign In / Demo' }, to: '/login' }],
  },
];

export function detectArabic(text) {
  return /[\u0600-\u06FF]/.test(text || '');
}

/**
 * Match site-guide / FAQ questions locally before hitting the product recommender,
 * so general questions don't pollute search_gaps telemetry.
 */
export function matchAssistantFaq(text, preferredLang = 'ar') {
  const clean = (text || '').trim().toLowerCase();
  const lang = detectArabic(clean) ? 'ar' : preferredLang;

  // Greetings
  if (/^(hi|hello|hey|salam|اهلا|أهلا|السلام|مرحبا|هاي|ازيك|صباح|مساء)[\s!؟?]*$/i.test(clean)) {
    return {
      lang,
      text:
        lang === 'ar'
          ? 'أهلاً بك يا فندم في PlayGrid EG! تحب أشرحلك الموقع، نمشي في جولة خطوة بخطوة، ولا تدور على لعبة بميزانية معينة؟'
          : 'Welcome to PlayGrid EG! Would you like a quick explanation of the site, a step-by-step guided tour, or a game recommendation in EGP?',
      links: [
        { label: lang === 'ar' ? 'افتح المتجر' : 'Open Storefront', to: '/store' },
      ],
    };
  }

  for (const topic of FAQ_TOPICS) {
    if (topic.keywords.some((kw) => clean.includes(kw))) {
      return {
        lang,
        text: topic[lang],
        links: (topic.links || []).map((l) => ({ label: l.label[lang], to: l.to })),
      };
    }
  }
  return null;
}
