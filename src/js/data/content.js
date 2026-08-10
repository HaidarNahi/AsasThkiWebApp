/**
 * Bilingual content for the site.
 *
 * Every user-facing string lives here so EN <-> AR is a single swap. Markup
 * references these via `data-i18n="key"`; structured lists (capabilities,
 * process, stack, work) are rendered from the arrays below.
 */

export const LANGS = ['en', 'ar'];

export const strings = {
  en: {
    'meta.title': 'Asas Thaki — The Smart Foundation',
    'meta.desc':
      'Asas Thaki is an elite software engineering studio. Web & mobile apps, AI integration, and enterprise ERP systems — engineered to scale.',

    'brand.name': 'Asas Thaki',
    'footer.word': 'ASAS THAKI',
    'a11y.skip': 'Skip to content',

    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.capabilities': 'Capabilities',
    'nav.stack': 'Stack',
    'nav.work': 'Work',
    'nav.contact': 'Contact',
    'nav.cta': 'Start a Project',
    'nav.menu': 'Menu',
    'nav.close': 'Close',
    'nav.langLabel': 'العربية',

    'hero.badge': 'Now accepting new enterprise clients',
    'hero.title.1': 'Building the',
    'hero.title.2': 'Smart Foundation',
    'hero.title.3': "of tomorrow's tech.",
    'hero.desc':
      'We are an elite software engineering agency. From high-performance web apps to massive ERP systems and AI tools, we engineer solutions that scale.',
    'hero.cta1': 'View Our Work',
    'hero.cta2': 'Explore the Stack',
    'hero.scroll': 'Scroll',
    'hero.hint': 'Move your cursor — the foundation responds',

    'ticker.item': 'Smart Foundation',

    'about.eyebrow': 'Who We Are',
    'about.title': 'Builders, problem solvers, architects of the digital age.',
    'about.desc':
      "Asas Thaki translates to 'The Smart Foundation' — which is exactly what we provide for modern businesses. We are builders, problem solvers, and architects of the digital age.",
    'about.missionLabel': 'Our Mission',
    'about.mission':
      'To deliver zero-BS, high-performance software solutions that actually solve real business problems without the bloat.',
    'about.stat1': 'Systems shipped to production',
    'about.stat2': 'Average uptime across deployments',
    'about.stat3': 'Client response time, business days',
    'about.stat4': 'Engineering, design & delivery in-house',

    'cap.eyebrow': 'Core Capabilities',
    'cap.title': 'What we engineer.',
    'cap.desc':
      'Three disciplines at the core, backed by the infrastructure work that keeps them running in production.',
    'cap.explore': 'Details',

    'lab.eyebrow': 'Interactive',
    'lab.title': 'Take the system apart.',
    'lab.desc':
      'Every object here is one of the disciplines above, rebuilt as a cloud of points. Drag to turn it over, push the field around with your cursor, and pick another to watch it reassemble.',
    'lab.hint': 'Drag to rotate',
    'lab.points': 'points',
    'lab.fallback': 'Your browser doesn’t support WebGL, so the 3D view is unavailable.',

    'process.eyebrow': 'How We Work',
    'process.title': 'Four phases. No surprises.',
    'process.desc':
      'A predictable delivery rhythm — you always know what is being built, why, and when it ships.',

    'stack.eyebrow': 'The Architecture',
    'stack.title': 'We build on modern ground.',
    'stack.desc':
      "We don't use legacy junk. We build on the most modern, scalable, and secure technologies available today.",

    'work.eyebrow': 'Featured Builds',
    'work.title': 'Intelligent systems we have architected.',
    'work.desc': 'A look at the platforms and products behind our clients’ operations.',
    'work.view': 'View',
    'work.sector': 'Sector',
    'work.stack': 'Stack',
    'work.year': 'Shipped',

    'contact.eyebrow': "Let's Build",
    'contact.title': 'Ready to scale? Let’s talk architecture.',
    'contact.desc': 'Drop us a line and tell us what you are building. We reply within one business day.',
    'contact.name': 'Name',
    'contact.email': 'Email',
    'contact.company': 'Company (optional)',
    'contact.message': 'Message',
    'contact.messagePh': 'Tell us about the system you want built…',
    'contact.submit': 'Send Message',
    'contact.sending': 'Sending…',
    'contact.success': 'Message received. We will be in touch within one business day.',
    'contact.errName': 'Please enter your name.',
    'contact.errEmail': 'Please enter a valid email address.',
    'contact.errMessage': 'Please tell us a little about the project.',
    'contact.errSend': 'That didn’t send. Please email us directly:',
    'contact.emailLabel': 'Email us',
    'contact.responseLabel': 'Response time',
    'contact.response': 'Within 1 business day',
    'contact.basedLabel': 'Working',
    'contact.based': 'Remote-first — worldwide',

    'footer.tagline': 'The Smart Foundation',
    'footer.copy': '© {year} Asas Thaki Software Solutions.',
    'footer.built': 'Engineered in-house',
    'footer.top': 'Back to top',

    'loader.label': 'Laying the foundation',
  },

  ar: {
    'meta.title': 'أساس ذكي — الأساس الذكي لتقنيات الغد',
    'meta.desc':
      'أساس ذكي وكالة هندسة برمجيات نخبوية. تطبيقات ويب وموبايل، ودمج الذكاء الاصطناعي، وأنظمة ERP للشركات — مهندسة للتوسع.',

    'brand.name': 'أساس ذكي',
    'footer.word': 'أساس ذكي',
    'a11y.skip': 'تخطَّ إلى المحتوى',

    'nav.home': 'الرئيسية',
    'nav.about': 'من نحن',
    'nav.capabilities': 'قدراتنا',
    'nav.stack': 'التقنيات',
    'nav.work': 'أعمالنا',
    'nav.contact': 'تواصل معنا',
    'nav.cta': 'ابدأ مشروعك',
    'nav.menu': 'القائمة',
    'nav.close': 'إغلاق',
    'nav.langLabel': 'English',

    'hero.badge': 'نستقبل الآن عملاء جدد للشركات',
    'hero.title.1': 'نبني',
    'hero.title.2': 'الأساس الذكي',
    'hero.title.3': 'لتقنيات الغد.',
    'hero.desc':
      'نحن وكالة هندسة برمجيات نخبوية. من تطبيقات الويب عالية الأداء إلى أنظمة ERP وأدوات الذكاء الاصطناعي، نحن نبني حلولاً تتوسع وتنمو.',
    'hero.cta1': 'شاهد أعمالنا',
    'hero.cta2': 'التقنيات المستخدمة',
    'hero.scroll': 'انزل',
    'hero.hint': 'حرّك المؤشر — الأساس يستجيب',

    'ticker.item': 'الأساس الذكي',

    'about.eyebrow': 'من نحن',
    'about.title': 'بُناة، وحلّالو مشاكل، ومهندسو العصر الرقمي.',
    'about.desc':
      'اسمنا «أساس ذكي» يعكس بالضبط ما نقدمه للشركات الحديثة. نحن بُناة، وحلّالو مشاكل، ومهندسو العصر الرقمي.',
    'about.missionLabel': 'مهمتنا',
    'about.mission':
      'تقديم حلول برمجية عالية الأداء وبدون تعقيدات فارغة، لحل مشاكل الأعمال الحقيقية من الجذور.',
    'about.stat1': 'نظاماً تم إطلاقه للإنتاج',
    'about.stat2': 'متوسط الجاهزية عبر عمليات النشر',
    'about.stat3': 'زمن الرد على العملاء بأيام العمل',
    'about.stat4': 'الهندسة والتصميم والتسليم داخلياً',

    'cap.eyebrow': 'قدراتنا الأساسية',
    'cap.title': 'ما الذي نهندسه.',
    'cap.desc': 'ثلاثة تخصصات في القلب، تسندها أعمال البنية التحتية التي تُبقيها تعمل في الإنتاج.',
    'cap.explore': 'التفاصيل',

    'lab.eyebrow': 'تفاعلي',
    'lab.title': 'فكّك النظام.',
    'lab.desc':
      'كل مجسم هنا هو أحد التخصصات أعلاه، أُعيد بناؤه كسحابة من النقاط. اسحب لتدويره، وحرّك المؤشر لتزيح النقاط، واختر مجسماً آخر لتشاهده يُعيد تشكيل نفسه.',
    'lab.hint': 'اسحب للتدوير',
    'lab.points': 'نقطة',
    'lab.fallback': 'متصفحك لا يدعم WebGL، لذا العرض ثلاثي الأبعاد غير متاح.',

    'process.eyebrow': 'كيف نعمل',
    'process.title': 'أربع مراحل. بلا مفاجآت.',
    'process.desc': 'إيقاع تسليم واضح — تعرف دائماً ما يُبنى، ولماذا، ومتى يُطلق.',

    'stack.eyebrow': 'البنية التحتية',
    'stack.title': 'نبني على أرض حديثة.',
    'stack.desc': 'نحن لا نستخدم التقنيات القديمة. نبني باستخدام أحدث الأنظمة القابلة للتوسع والآمنة.',

    'work.eyebrow': 'أبرز الأنظمة',
    'work.title': 'أنظمة ذكية قمنا بهندستها.',
    'work.desc': 'نظرة على المنصات والمنتجات التي تدير عمليات عملائنا.',
    'work.view': 'عرض',
    'work.sector': 'القطاع',
    'work.stack': 'التقنيات',
    'work.year': 'سنة الإطلاق',

    'contact.eyebrow': 'لنبنِ معاً',
    'contact.title': 'جاهز للتوسع؟ لنناقش بنية مشروعك.',
    'contact.desc': 'راسلنا وأخبرنا بما تبنيه. نرد خلال يوم عمل واحد.',
    'contact.name': 'الاسم',
    'contact.email': 'البريد الإلكتروني',
    'contact.company': 'الشركة (اختياري)',
    'contact.message': 'الرسالة',
    'contact.messagePh': 'حدّثنا عن النظام الذي تريد بناءه…',
    'contact.submit': 'إرسال',
    'contact.sending': 'جارٍ الإرسال…',
    'contact.success': 'تم استلام رسالتك. سنتواصل معك خلال يوم عمل واحد.',
    'contact.errName': 'الرجاء إدخال اسمك.',
    'contact.errEmail': 'الرجاء إدخال بريد إلكتروني صحيح.',
    'contact.errMessage': 'أخبرنا قليلاً عن المشروع.',
    'contact.errSend': 'تعذّر الإرسال. راسلنا مباشرة على:',
    'contact.emailLabel': 'راسلنا',
    'contact.responseLabel': 'زمن الرد',
    'contact.response': 'خلال يوم عمل واحد',
    'contact.basedLabel': 'نعمل',
    'contact.based': 'عن بُعد — حول العالم',

    'footer.tagline': 'الأساس الذكي',
    'footer.copy': '© {year} حلول أساس ذكي البرمجية.',
    'footer.built': 'هندسة داخلية بالكامل',
    'footer.top': 'العودة للأعلى',

    'loader.label': 'نضع الأساس',
  },
};

/* -------------------------------------------------------------------------- */

export const capabilities = [
  {
    id: 'web',
    num: '01',
    tags: ['React', 'Next.js', 'React Native'],
    en: {
      name: 'Web & Mobile Apps',
      desc: 'High-performance, responsive applications engineered for scale and speed.',
      detail:
        'Product engineering end to end — design system, front end, API layer, and the release pipeline that ships it. Built to stay fast as the user count grows.',
      points: ['Design systems & UI engineering', 'Cross-platform mobile', 'Performance budgets from day one'],
    },
    ar: {
      name: 'تطبيقات الويب والموبايل',
      desc: 'تطبيقات عالية الأداء وسريعة الاستجابة مصممة للتوسع والسرعة المطلقة.',
      detail:
        'هندسة منتج متكاملة — نظام تصميم، وواجهة أمامية، وطبقة API، وخط الإطلاق الذي ينشرها. مبنية لتبقى سريعة مع نمو عدد المستخدمين.',
      points: ['أنظمة تصميم وهندسة واجهات', 'تطبيقات موبايل متعددة المنصات', 'ميزانية أداء منذ اليوم الأول'],
    },
  },
  {
    id: 'ai',
    num: '02',
    tags: ['LLMs', 'Agents', 'Vector DB'],
    en: {
      name: 'AI Integration',
      desc: 'Implementing LLMs, custom agents, and automated workflows into your logic.',
      detail:
        'Practical AI wired into the systems you already run — retrieval over your own data, agents that take real actions, and evaluation so quality is measured, not assumed.',
      points: ['Retrieval over private data', 'Custom agents & tool use', 'Evaluation and guardrails'],
    },
    ar: {
      name: 'دمج الذكاء الاصطناعي',
      desc: 'تنفيذ نماذج اللغة الكبيرة ووكلاء الذكاء الاصطناعي وسير العمل الآلي.',
      detail:
        'ذكاء اصطناعي عملي مدمج في أنظمتك الحالية — استرجاع من بياناتك الخاصة، ووكلاء ينفذون إجراءات حقيقية، وتقييم يقيس الجودة بدل افتراضها.',
      points: ['الاسترجاع من البيانات الخاصة', 'وكلاء مخصصون واستخدام الأدوات', 'التقييم وضوابط الأمان'],
    },
  },
  {
    id: 'erp',
    num: '03',
    tags: ['Payroll', 'Inventory', 'Logistics'],
    en: {
      name: 'ERP Systems',
      desc: 'Custom enterprise resource planning tools tailored to operational needs.',
      detail:
        'Resource planning built around how your business actually runs — payroll, inventory, logistics and reporting in one system instead of five spreadsheets.',
      points: ['Payroll & HR modules', 'Inventory and logistics', 'Reporting leadership trusts'],
    },
    ar: {
      name: 'أنظمة ERP',
      desc: 'أدوات وأنظمة مخصصة بالكامل لتناسب احتياجاتك التشغيلية الدقيقة.',
      detail:
        'تخطيط موارد مبني حول طريقة عمل شركتك فعلياً — الرواتب والمخزون والخدمات اللوجستية والتقارير في نظام واحد بدل خمسة جداول.',
      points: ['وحدات الرواتب والموارد البشرية', 'المخزون والخدمات اللوجستية', 'تقارير تثق بها الإدارة'],
    },
  },
  {
    id: 'cloud',
    num: '04',
    tags: ['AWS', 'Docker', 'CI/CD'],
    en: {
      name: 'Cloud & DevOps',
      desc: 'Infrastructure-as-code, containers, and pipelines that release without drama.',
      detail:
        'The layer under everything else: reproducible environments, automated deploys, and observability so a problem is visible before a customer reports it.',
      points: ['Infrastructure as code', 'Automated deployment pipelines', 'Monitoring & alerting'],
    },
    ar: {
      name: 'السحابة و DevOps',
      desc: 'بنية تحتية ككود، وحاويات، وخطوط إطلاق تنشر بلا متاعب.',
      detail:
        'الطبقة تحت كل شيء آخر: بيئات قابلة لإعادة الإنتاج، ونشر آلي، ومراقبة تكشف المشكلة قبل أن يبلّغ عنها العميل.',
      points: ['البنية التحتية ككود', 'خطوط نشر آلية', 'المراقبة والتنبيهات'],
    },
  },
  {
    id: 'data',
    num: '05',
    tags: ['PostgreSQL', 'Redis', 'Python'],
    en: {
      name: 'Data & Integrations',
      desc: 'Pipelines, APIs, and migrations that connect systems that were never meant to talk.',
      detail:
        'Moving data safely between the tools a business already depends on — clean schemas, resilient sync, and migrations that do not lose a row.',
      points: ['API design & integration', 'Data migration', 'Analytics pipelines'],
    },
    ar: {
      name: 'البيانات والتكاملات',
      desc: 'خطوط بيانات وواجهات برمجية وعمليات ترحيل تربط أنظمة لم تُصمم للتحدث معاً.',
      detail:
        'نقل البيانات بأمان بين الأدوات التي يعتمد عليها العمل — مخططات نظيفة، ومزامنة صامدة، وترحيل لا يفقد سجلاً واحداً.',
      points: ['تصميم وتكامل واجهات API', 'ترحيل البيانات', 'خطوط التحليلات'],
    },
  },
  {
    id: 'security',
    num: '06',
    tags: ['Hardening', 'Access', 'Backups'],
    en: {
      name: 'Security & Reliability',
      desc: 'Hardening, access control, and backups built in rather than bolted on.',
      detail:
        'Threat modeling at design time, least-privilege access, encrypted data at rest and in transit, and a recovery plan that has actually been tested.',
      points: ['Least-privilege access', 'Encryption in transit & at rest', 'Tested backup and recovery'],
    },
    ar: {
      name: 'الأمن والموثوقية',
      desc: 'تحصين وضبط صلاحيات ونسخ احتياطي مدمجة من الأساس لا مضافة لاحقاً.',
      detail:
        'نمذجة التهديدات وقت التصميم، وصلاحيات بأقل امتياز، وتشفير البيانات أثناء النقل والتخزين، وخطة تعافٍ تم اختبارها فعلياً.',
      points: ['صلاحيات بأقل امتياز', 'تشفير أثناء النقل والتخزين', 'نسخ احتياطي وتعافٍ مُختبر'],
    },
  },
];

export const process = [
  {
    num: '01',
    en: { name: 'Discover', desc: 'We map the real problem, the constraints, and what success actually looks like — before a line of code.' },
    ar: { name: 'الاستكشاف', desc: 'نرسم المشكلة الحقيقية والقيود وشكل النجاح فعلياً — قبل كتابة أي سطر برمجي.' },
  },
  {
    num: '02',
    en: { name: 'Architect', desc: 'System design, data model, and stack decisions written down and agreed, so nothing is improvised later.' },
    ar: { name: 'الهندسة', desc: 'تصميم النظام ونموذج البيانات وقرارات التقنيات موثّقة ومتفق عليها، فلا شيء يُرتجل لاحقاً.' },
  },
  {
    num: '03',
    en: { name: 'Build', desc: 'Short cycles with something working at the end of each one. You see progress weekly, not at the end.' },
    ar: { name: 'البناء', desc: 'دورات قصيرة ينتج عن كل منها شيء يعمل. ترى التقدم أسبوعياً، لا في النهاية فقط.' },
  },
  {
    num: '04',
    en: { name: 'Scale', desc: 'Launch, monitor, tune. We stay on it after go-live, because that is when the real load arrives.' },
    ar: { name: 'التوسع', desc: 'إطلاق ومراقبة وضبط. نبقى معك بعد الإطلاق، لأن الحمل الحقيقي يبدأ حينها.' },
  },
];

export const stack = [
  {
    key: 'frontend',
    en: 'Frontend & UI',
    ar: 'الواجهات الأمامية',
    items: ['React', 'Next.js', 'TypeScript', 'TailwindCSS', 'React Native', 'WebGL'],
  },
  {
    key: 'backend',
    en: 'Backend & Cloud',
    ar: 'الخوادم والسحابة',
    items: ['Node.js', 'Python', 'AWS', 'Docker', 'PostgreSQL', 'Redis'],
  },
  {
    key: 'data',
    en: 'Data & AI',
    ar: 'البيانات والذكاء',
    items: ['LLMs', 'OpenAI APIs', 'Vector DB', 'RAG Pipelines', 'ETL', 'Analytics'],
  },
];

export const work = [
  {
    id: 'erp',
    num: '01',
    year: '2025',
    stack: 'Node.js · PostgreSQL · React',
    art: 'grid',
    en: {
      name: 'Enterprise ERP System',
      desc: 'A full-scale resource planning tool handling payroll, inventory, and logistics.',
      sector: 'Enterprise',
      metric: 'One system, three departments',
    },
    ar: {
      name: 'نظام ERP للشركات',
      desc: 'أداة تخطيط موارد متكاملة تدير الرواتب والمخزون والخدمات اللوجستية.',
      sector: 'الشركات',
      metric: 'نظام واحد، ثلاث إدارات',
    },
  },
  {
    id: 'agent',
    num: '02',
    year: '2025',
    stack: 'LLM · Vector DB · Python',
    art: 'orbit',
    en: {
      name: 'AI Support Agent',
      desc: 'Custom LLM implementation that reduced customer support ticket times by 70%.',
      sector: 'Customer Ops',
      metric: '−70% ticket handling time',
    },
    ar: {
      name: 'وكيل دعم ذكي',
      desc: 'تنفيذ مخصص للذكاء الاصطناعي قلّل أوقات تذاكر دعم العملاء بنسبة 70٪.',
      sector: 'خدمة العملاء',
      metric: '−70٪ في زمن معالجة التذاكر',
    },
  },
  {
    id: 'commerce',
    num: '03',
    year: '2024',
    stack: 'Next.js · GraphQL · Stripe',
    art: 'wave',
    en: {
      name: 'Headless Commerce Platform',
      desc: 'A composable commerce stack scaling a regional retailer across new markets.',
      sector: 'Retail',
      metric: 'Multi-market rollout',
    },
    ar: {
      name: 'منصة تجارة إلكترونية مرنة',
      desc: 'بنية تجارة قابلة للتركيب وسّعت تاجر تجزئة إقليمي إلى أسواق جديدة.',
      sector: 'التجزئة',
      metric: 'إطلاق متعدد الأسواق',
    },
  },
  {
    id: 'ops',
    num: '04',
    year: '2024',
    stack: 'Kubernetes · React · PostGIS',
    art: 'pulse',
    en: {
      name: 'Real-Time Operations Dashboard',
      desc: 'Live dispatch and tracking across regions, built on a cloud-native backbone.',
      sector: 'Logistics',
      metric: 'Live across regions',
    },
    ar: {
      name: 'لوحة عمليات لحظية',
      desc: 'إرسال وتتبع لحظي عبر المناطق، مبني على بنية سحابية أصيلة.',
      sector: 'الخدمات اللوجستية',
      metric: 'تشغيل لحظي عبر المناطق',
    },
  },
];

export const stats = [
  { value: 40, suffix: '+', key: 'about.stat1' },
  { value: 99.9, suffix: '%', key: 'about.stat2', decimals: 1 },
  { value: 1, suffix: '', key: 'about.stat3' },
  { value: 100, suffix: '%', key: 'about.stat4' },
];

export const contactInfo = {
  email: 'sales@asasthaki.dev',
};
