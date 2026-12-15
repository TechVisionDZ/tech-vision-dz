import type { TermsCopy } from './terms-content'

export const noteyTermsCopy: TermsCopy = {
  ar: {
    metaTitle: 'شروط استخدام Notey',
    metaDescription:
      'شروط استخدام تطبيق Notey لأندرويد: ملاحظات محلية دون اتصال، وملكية محتواك، والنسخ الاحتياطي والاستعادة عبر ZIP، وحدود مسؤولية فقدان البيانات، ورابط سياسة الخصوصية.',
    title: 'شروط استخدام Notey',
    tocLabel: 'محتويات الشروط',
    contentsLabel: 'المحتويات',
    languageLabel: 'اختيار لغة شروط الاستخدام',
    versionTemplate:
      'تنطبق هذه الشروط على تطبيق {app} لأندرويد، اسم الحزمة {package}، الإصدار {version} (رقم النسخة {versionCode})، الحد الأدنى {minAndroid} / API {minSdk}. تاريخ النفاذ وآخر تحديث: {date}.',
    privacyLead: 'لمعرفة كيف يحفظ Notey بياناتك على جهازك، راجع',
    privacyLink: 'سياسة خصوصية Notey',
    contactLead: 'لأي سؤال عن هذه الشروط أو عن تطبيق Notey، تواصل معنا على',
    backLabel: 'العودة إلى صفحة Notey',
    sections: [
      {
        id: 'acceptance',
        title: 'مقدمة وقبول الشروط',
        paragraphs: [
          'مرحبًا بك في Notey، تطبيق الملاحظات لأندرويد. تنظم هذه الشروط استخدامك لتطبيق Notey وتوضح حقوقك ومسؤولياتك عند تثبيته أو استخدامه. المطوّر الرسمي للتطبيق هو TECH VISION DZ.',
          'بتثبيت Notey أو استخدامه فإنك تقرّ بأنك قرأت هذه الشروط وفهمتها ووافقت على الالتزام بها. إذا لم توافق عليها، يُرجى عدم تثبيت التطبيق أو استخدامه، ويمكنك إزالته في أي وقت.',
          'تنطبق هذه الشروط على تطبيق Notey لأندرويد فقط. ولا تنطبق على موقع TECH VISION DZ الإلكتروني، ولا على تطبيق TECH VISION DZ لأندرويد، ولا على تطبيق NOOR، ولكل منها شروط استخدام مستقلة.',
        ],
      },
      {
        id: 'eligibility',
        title: 'الأهلية والعمر',
        paragraphs: [
          'Notey تطبيق عام لتدوين الملاحظات يعمل على جهازك دون حساب أو خدمة سحابية. يجب أن تكون قادرًا على الالتزام بهذه الشروط وفق القوانين المعمول بها في مكان إقامتك.',
          'إذا كنت قاصرًا دون السن القانونية اللازمة، يُرجى استخدام التطبيق بموافقة وإشراف والديك أو ولي أمرك. لا يحتوي Notey على حسابات ولا يطلب منك اسمك أو عمرك أو أي بيانات شخصية للاستخدام.',
        ],
      },
      {
        id: 'service',
        title: 'وصف التطبيق والاستخدام المسموح',
        paragraphs: [
          'يتيح Notey إنشاء الملاحظات وتحريرها وتنظيمها في مجلدات ووسوم، وإضافة الصور وملفات PDF كمرفقات، وتثبيت الملاحظات وتفضيلها وأرشفتها ونقلها إلى سلة المحذوفات، والبحث في العناوين والمحتوى والمجلدات والوسوم، وجدولة تذكيرات محلية للملاحظات.',
          'يعمل Notey دون اتصال بالإنترنت ولا يعلن إذن android.permission.INTERNET. تُحفظ الملاحظات والمجلدات والوسوم والمرفقات في قاعدة بيانات Room ومجلدات خاصة داخل مساحة التطبيق على جهازك، ولا يوجد حساب ولا خادم ولا مزامنة سحابية.',
          'يتيح التطبيق تصدير نسخة احتياطية يدوية في ملف ZIP واحد واستعادتها لاحقًا عبر منتقي ملفات النظام، مع خيار الدمج أو الاستبدال. النسخ الاحتياطية غير مشفّرة. التطبيق لا يتضمن إعلانات ولا تحليلات ولا مشتريات داخل التطبيق.',
        ],
      },
      {
        id: 'responsibilities',
        title: 'مسؤوليات المستخدم',
        paragraphs: [
          'أنت مسؤول عن جهازك وأمانه وقفل شاشته، وعن المحتوى الذي تكتبه أو تضيفه كمرفقات، وعن التأكد من امتلاكك الحقوق اللازمة لمشاركة أي ملف أو نص.',
          'أنت مسؤول عن نسخ ملاحظاتك احتياطيًا. يُنصح بتصدير نسخة احتياطية قبل تحديث التطبيق أو إلغاء تثبيته أو نقل الجهاز أو إعادة ضبطه، وبحفظ ملف ZIP في مكان آمن وتشفيره قبل نقله خارج الجهاز لأنه غير مشفّر.',
          'ننصحك بتثبيت الإصدارات الرسمية فقط من صفحة Notey أو صفحة الإصدارات الرسمية على GitHub، والتحقق من اسم الحزمة وبصمة SHA-256 قبل التثبيت. لا تثبّت نسخًا معدّلة أو من مصادر غير موثوقة.',
        ],
      },
      {
        id: 'prohibited',
        title: 'الاستخدامات المحظورة',
        paragraphs: ['عند استخدام Notey، يُحظر عليك، على سبيل المثال لا الحصر:'],
        bullets: [
          'تعديل التطبيق أو إعادة نشره أو توزيع نسخ معدّلة أو منتحلة أو التصرف به خلافًا لهذه الشروط، إلى الحد الذي يسمح به القانون.',
          'محاولة تجاوز الحمايات التقنية أو الوصول غير المصرح به إلى أنظمة TECH VISION DZ أو بياناتها.',
          'استخدام التطبيق لتخزين أو مشاركة محتوى غير قانوني أو ينتهك حقوق الملكية الفكرية أو الخصوصية أو أي حقوق أخرى للغير.',
          'انتحال هوية TECH VISION DZ أو أي شخص أو جهة أخرى، أو الإدلاء بتمثيل كاذب عن ارتباطك بها.',
        ],
        after: [
          'قد نمنع الوصول إلى التطبيق أو إلى خدماته إذا خالف استخدامك هذه الشروط، دون الإخلال بأي حق آخر لنا.',
        ],
      },
      {
        id: 'ip',
        title: 'الملكية الفكرية ومحتوى المستخدم',
        paragraphs: [
          'تحتفظ بملكية الملاحظات والنصوص والصور وملفات PDF والمرفقات التي تنشئها أو تضيفها في Notey. لا ندّعي أي ملكية لمحتواك، ولا يمنحنا التطبيق أي صلاحية للوصول إليه عن بُعد لأنه لا يتصل بالشبكة ولا يرسل بياناتك إلينا.',
          'برمجيات تطبيق Notey وتصميمه وهويته البصرية واسم Notey وشعاره محمية بحقوق الملكية الفكرية وتبقى ملكًا لـ TECH VISION DZ أو لأصحاب الحقوق المرخّصين لها.',
          'نمنحك ترخيصًا محدودًا وغير حصري وغير قابل للتحويل لاستخدام التطبيق لأغراض شخصية وغير تجارية وفق هذه الشروط. لا ينقل هذا الترخيص إليك أي حق ملكية في التطبيق نفسه أو تصميمه.',
        ],
      },
      {
        id: 'third-parties',
        title: 'الجهات الخارجية والخدمات المرتبطة',
        paragraphs: [
          'لا يتضمن Notey أي مزوّد خدمات خارجي أو خدمة سحابية أو تحليلات أو إعلانات أو تقارير أعطال، ولا يتصل بأي خادم. لا تُرسل ملاحظاتك أو مرفقاتك إلى TECH VISION DZ أو إلى أي طرف ثالث.',
          'عند فتح مرفق في تطبيق آخر، يشاركه Notey عبر FileProvider داخلي غير مُصدَّر ومحدود بمجلد المرفقات، وبفعل منك فقط، ويخضع التطبيق المستقبل لشروطه وسياساته. وعند اختيار ملف أو تصدير نسخة احتياطية، تتولى واجهات نظام Android عملية الاختيار وفق سياسة النظام.',
          'عند تنزيل ملف APK من GitHub أو من موقع TECH VISION DZ، يتلقى الموقع أو GitHub بيانات تقنية عن الطلب وفق سياساته، ولا علاقة لذلك بالممارسات داخل التطبيق. وجود رابط خارجي لا يعني بالضرورة تأييدنا له.',
        ],
      },
      {
        id: 'availability',
        title: 'التوافر والصيانة والتحديثات وحدود الخدمة',
        paragraphs: [
          'يُقدَّم Notey «كما هو» و«حسب التوافر» إلى الحد الذي يسمح به القانون. التطبيق محلي بالكامل ولا يعتمد على خوادم نملكها، لذلك لا نقدم أي التزام بتوافر خدمة سحابية أو استمرارها.',
          'تُحفظ بياناتك على جهازك، وقد تفقد الملاحظات أو المرفقات أو الإعدادات إذا أزلت التطبيق أو مسحت بياناته أو أعدت ضبط جهازك أو فُقد الجهاز أو تعرّض لعطل أو إذا حذفتها أنت أو استبدلت مكتبتك عند الاستعادة. أنت مسؤول عن الاحتفاظ بنسخ احتياطية.',
          'تُنشر تحديثات Notey الرسمية يدويًا عبر صفحة الإصدارات الرسمية، وأنت من ينزّل التحديث ويثبّته. لنقل بياناتك إلى إصدار أحدث أو جهاز جديد، صدّر نسخة احتياطية أولًا. لا نلتزم بتوفير تحديثات أو دعم مستمر إلى الحد الذي يسمح به القانون.',
        ],
      },
      {
        id: 'accounts',
        title: 'الحسابات',
        paragraphs: [
          'لا يحتوي Notey على حسابات ولا تسجيل دخول ولا كلمات مرور ولا جلسات مستخدم، ولا يوجد خادم يحفظ بياناتك. لا يمكن إنشاء حساب في التطبيق ولا تعليقه أو حذفه، ولا يمكن لـ TECH VISION DZ إعادة تعيين كلمة مرور أو استعادة ملاحظاتك عن بُعد.',
          'حساب موقع TECH VISION DZ الإلكتروني منفصل تمامًا عن Notey ولا يمنحك التطبيق الوصول إليه. لحذف بياناتك المحلية، احذف الملاحظات أو امسح بيانات التطبيق أو أزل التطبيق وفق سياسة الخصوصية.',
        ],
      },
      {
        id: 'privacy',
        title: 'الخصوصية ومعالجة البيانات',
        paragraphs: [
          'نحترم خصوصيتك. توضح سياسة خصوصية Notey البيانات المحفوظة محليًا، والأذونات وأغراضها، والنسخ الاحتياطي والاستعادة، وعدم مشاركة البيانات مع أي طرف ثالث، ومدد الاحتفاظ وحذف البيانات، وحقوقك وخياراتك.',
          'باستخدامك Notey فإنك تقرّ بأنك اطّلعت على سياسة خصوصية Notey. لا يجمع Notey أي بيانات شخصية ولا يرسلها إلى TECH VISION DZ أو إلى أي جهة أخرى.',
        ],
      },
      {
        id: 'liability',
        title: 'إخلاء المسؤولية وحدودها',
        paragraphs: [
          'إلى الحد الذي يسمح به القانون، لا نتحمل مسؤولية أي خسارة مباشرة أو غير مباشرة أو عرضية أو تبعية تنتج عن استخدامك لـ Notey أو عن عدم قدرتك على استخدامه، أو عن فقدان الملاحظات أو المرفقات أو الإعدادات، أو عن فشل جهازك، أو عن ملفات ZIP غير مشفّرة تحفظها أو تنقلها، أو عن فتح مرفق في تطبيق آخر.',
          'لا نضمن أن يخلو التطبيق من الأخطاء أو أن يعمل على كل جهاز أو إصدار من Android، ولا نضمن استعادة أي بيانات محذوفة أو تالفة. يُنصح بالاحتفاظ بنسخ احتياطية دورية والتحقق منها.',
          'لا شيء في هذه الشروط يستبعد أو يحدّ من أي مسؤولية لا يمكن استبعادها أو الحد منها بموجب القانون الواجب التطبيق، بما في ذلك حقوق المستهلك الإلزامية إن وُجدت.',
        ],
      },
      {
        id: 'termination',
        title: 'التعليق والإنهاء',
        paragraphs: [
          'تسري هذه الشروط ما دمت تستخدم Notey. يمكنك التوقف عن استخدامه في أي وقت وإزالته من جهازك، وسيؤدي إلغاء التثبيت إلى حذف مساحة التطبيق الخاصة وكل الملاحظات والمرفقات والإعدادات نهائيًا وفق سياسة الخصوصية.',
          'يجوز لنا تعديل Notey أو إيقاف توفيره أو إيقاف ميزة معيّنة، كليًا أو جزئيًا، إلى الحد الذي يسمح به القانون. وبما أن Notey لا يحتوي على حسابات، فلا يوجد حساب لتعليقه أو إنهائه.',
        ],
      },
      {
        id: 'changes',
        title: 'التغييرات على هذه الشروط',
        paragraphs: [
          'قد نحدّث هذه الشروط من وقت لآخر لتعكس تغييرات في Notey أو ميزاته أو المتطلبات القانونية. سننشر النسخة المحدثة على هذه الصفحة مع بيان تاريخ آخر تحديث.',
          'تصبح التغييرات سارية من تاريخ نشرها ما لم يُذكر خلاف ذلك. ويُعدّ استمرارك في استخدام Notey بعد سريان التغييرات موافقة على النسخة المحدثة. إذا لم توافق على التغييرات، يُرجى التوقف عن استخدام التطبيق.',
        ],
      },
      {
        id: 'contact',
        title: 'التواصل والدعم',
        paragraphs: [
          'لأي سؤال أو ملاحظة أو طلب دعم بشأن هذه الشروط أو تطبيق Notey، يمكنك مراسلتنا على privacy@techvisiondz.com. سنعمل على الرد في أقرب وقت ممكن.',
          'يمكنك أيضًا الاطلاع على صفحة Notey الرسمية للحصول على تفاصيل الإصدار الحالي وصفحة سياسة خصوصية Notey.',
        ],
      },
    ],
  },
  en: {
    metaTitle: 'Notey Terms of Service',
    metaDescription:
      'Terms of Service for the Notey Android app: offline local notes, ownership of your content, ZIP backup and restore, data-loss limitations and a link to the Privacy Policy.',
    title: 'Notey Terms of Service',
    tocLabel: 'Terms contents',
    contentsLabel: 'Contents',
    languageLabel: 'Choose Terms language',
    versionTemplate:
      'These Terms apply to the {app} Android app, package name {package}, version {version} (version code {versionCode}), minimum {minAndroid} / API {minSdk}. Effective and last updated: {date}.',
    privacyLead: 'To see how Notey keeps your data on your device, read the',
    privacyLink: 'Notey Privacy Policy',
    contactLead: 'For any question about these Terms or the Notey app, contact us at',
    backLabel: 'Back to the Notey page',
    sections: [
      {
        id: 'acceptance',
        title: 'Introduction and acceptance',
        paragraphs: [
          'Welcome to Notey, the Android notes app. These Terms govern your use of the Notey app and explain your rights and responsibilities when you install or use it. The official developer of the app is TECH VISION DZ.',
          'By installing or using Notey, you confirm that you have read and understood these Terms and agree to be bound by them. If you do not agree, please do not install or use the app, and you may remove it at any time.',
          'These Terms apply only to the Notey Android app. They do not apply to the TECH VISION DZ website, the TECH VISION DZ Android app or the NOOR app, each of which has separate terms of service.',
        ],
      },
      {
        id: 'eligibility',
        title: 'Eligibility and age',
        paragraphs: [
          'Notey is a general-purpose notes app that works on your device without an account or cloud service. To use it, you must be able to agree to these Terms under the laws that apply where you live.',
          'If you are a minor without the required legal capacity, please use the app with the consent and supervision of your parent or guardian. Notey has no accounts and does not ask for your name, age or any personal data to be used.',
        ],
      },
      {
        id: 'service',
        title: 'Description of the app and permitted use',
        paragraphs: [
          'Notey lets you create and edit notes, organise them in folders and tags, add images and PDF files as attachments, pin, favourite, archive and move notes to the trash, search titles, content, folders and tags, and schedule local reminders for notes.',
          'Notey works offline and does not declare the android.permission.INTERNET permission. Notes, folders, tags and attachments are stored in a Room database and private folders inside the app storage on your device. There is no account, server or cloud sync.',
          'The app provides manual backup export as a single ZIP file and later restore through the system file picker, with a merge or replace option. Backup files are not encrypted. The app contains no advertising, analytics or in-app purchases.',
        ],
      },
      {
        id: 'responsibilities',
        title: 'User responsibilities',
        paragraphs: [
          'You are responsible for your device, its security and screen lock, for the content you write or add as attachments, and for making sure you hold the rights needed to share any file or text.',
          'You are responsible for backing up your notes. We recommend exporting a backup before updating the app, uninstalling it, moving to a new device or resetting your device, and keeping the ZIP file in a safe place and encrypting it before moving it off the device because it is not encrypted.',
          'We recommend installing only official releases from the Notey page or the official releases page on GitHub, and checking the package name and SHA-256 fingerprint before you install. Do not install modified builds or builds from untrusted sources.',
        ],
      },
      {
        id: 'prohibited',
        title: 'Prohibited activities',
        paragraphs: ['When using Notey, you must not, including but not limited to:'],
        bullets: [
          'Modify, republish or distribute the app, or distribute modified or impersonating builds, or use it contrary to these Terms, to the extent permitted by law.',
          'Attempt to bypass technical protections or gain unauthorised access to TECH VISION DZ systems or data.',
          'Use the app to store or share unlawful content or content that infringes the intellectual property, privacy or other rights of others.',
          'Impersonate TECH VISION DZ or any other person or organisation, or falsely claim an affiliation with them.',
        ],
        after: [
          'We may block access to the app or its services if your use breaches these Terms, without prejudice to any other rights we may have.',
        ],
      },
      {
        id: 'ip',
        title: 'Intellectual property and user content',
        paragraphs: [
          'You retain ownership of the notes, text, images, PDF files and attachments you create or add in Notey. We claim no ownership of your content, and the app gives us no ability to access it remotely because it does not connect to the network or transmit your data to us.',
          'The Notey software, design and visual identity, and the Notey name and logo, are protected by intellectual property rights and remain the property of TECH VISION DZ or its licensors.',
          'We grant you a limited, non-exclusive, non-transferable licence to use the app for personal, non-commercial purposes under these Terms. This licence does not transfer to you any ownership right in the app itself or its design.',
        ],
      },
      {
        id: 'third-parties',
        title: 'Third-party services and external links',
        paragraphs: [
          'Notey contains no external service provider, cloud service, analytics, advertising or crash reporting, and does not connect to any server. Your notes and attachments are not sent to TECH VISION DZ or any third party.',
          'When you open an attachment in another app, Notey shares it through a non-exported internal FileProvider scoped to the attachments folder, and only by your action; the receiving app is subject to its own terms and policies. When you pick a file or export a backup, Android system interfaces handle the selection under the system policy.',
          'When you download an APK from GitHub or the TECH VISION DZ website, the site or GitHub receives technical request data under its own policies, which is separate from what happens inside the app. The presence of an external link does not necessarily imply our endorsement.',
        ],
      },
      {
        id: 'availability',
        title: 'Availability, maintenance, updates and service limits',
        paragraphs: [
          'Notey is provided “as is” and “as available” to the extent permitted by law. The app is fully local and does not rely on servers we own, so we make no commitment to the availability or continuity of a cloud service.',
          'Your data is stored on your device, and notes, attachments or settings may be lost if you uninstall the app, clear its data, reset your device, lose your device, experience a device failure, delete them yourself, or replace your library during a restore. You are responsible for keeping backups.',
          'Official Notey updates are published manually through the official releases page, and you download and install them yourself. To move your data to a newer version or a new device, export a backup first. We do not undertake to provide updates or continuous support beyond what applicable law requires.',
        ],
      },
      {
        id: 'accounts',
        title: 'Accounts',
        paragraphs: [
          'Notey has no accounts, sign-in, passwords or user sessions, and no server holds your data. No account can be created, suspended or deleted in the app, and TECH VISION DZ cannot reset a password or recover your notes remotely.',
          'A TECH VISION DZ website account is completely separate from Notey and the app gives you no access to it. To delete your local data, delete notes, clear the app data or uninstall the app as described in the Privacy Policy.',
        ],
      },
      {
        id: 'privacy',
        title: 'Privacy and personal data',
        paragraphs: [
          'We respect your privacy. The Notey Privacy Policy explains the data stored locally, permissions and their purposes, backup and restore, the absence of data sharing with third parties, retention and deletion, and your rights and choices.',
          'By using Notey, you confirm that you have reviewed the Notey Privacy Policy. Notey collects no personal data and sends none to TECH VISION DZ or anyone else.',
        ],
      },
      {
        id: 'liability',
        title: 'Disclaimer and limitation of liability',
        paragraphs: [
          'To the extent permitted by law, we are not liable for any direct, indirect, incidental or consequential loss arising from your use of Notey, your inability to use it, the loss of notes, attachments or settings, device failure, unencrypted ZIP files you store or move, or opening an attachment in another app.',
          'We do not guarantee that the app is free of errors or that it works on every device or Android version, and we do not guarantee recovery of any deleted or corrupted data. We recommend keeping regular backups and verifying them.',
          'Nothing in these Terms excludes or limits any liability that cannot be excluded or limited under applicable law, including mandatory consumer rights where they apply.',
        ],
      },
      {
        id: 'termination',
        title: 'Suspension and termination',
        paragraphs: [
          'These Terms apply while you use Notey. You may stop using it at any time and remove it from your device; uninstalling permanently removes the private app storage together with all notes, attachments and settings as described in the Privacy Policy.',
          'We may modify Notey, stop providing it, or discontinue a feature, in whole or in part, to the extent permitted by law. Because Notey has no accounts, there is no account to suspend or terminate.',
        ],
      },
      {
        id: 'changes',
        title: 'Changes to these Terms',
        paragraphs: [
          'We may update these Terms from time to time to reflect changes to Notey, its features or legal requirements. We will publish the updated version on this page and state the date of the last update.',
          'Changes take effect when published unless stated otherwise. Continued use of Notey after the changes take effect constitutes acceptance of the updated Terms. If you do not agree with the changes, please stop using the app.',
        ],
      },
      {
        id: 'contact',
        title: 'Contact and support',
        paragraphs: [
          'For any question, comment or support request about these Terms or the Notey app, contact us at privacy@techvisiondz.com. We will aim to respond as soon as possible.',
          'You can also visit the official Notey page for details of the current release and the Notey Privacy Policy page.',
        ],
      },
    ],
  },
  fr: {
    metaTitle: 'Conditions d’utilisation de Notey',
    metaDescription:
      'Conditions d’utilisation de l’application Android Notey : notes locales hors ligne, propriété de votre contenu, sauvegarde et restauration ZIP, limites en cas de perte de données et lien vers la politique de confidentialité.',
    title: 'Conditions d’utilisation de Notey',
    tocLabel: 'Sommaire des conditions',
    contentsLabel: 'Sommaire',
    languageLabel: 'Choisir la langue des conditions',
    versionTemplate:
      'Ces conditions s’appliquent à l’application Android {app}, package {package}, version {version} (code {versionCode}), minimum {minAndroid} / API {minSdk}. Date d’entrée en vigueur et dernière mise à jour : {date}.',
    privacyLead: 'Pour savoir comment Notey conserve vos données sur votre appareil, consultez la',
    privacyLink: 'politique de confidentialité de Notey',
    contactLead: 'Pour toute question sur ces conditions ou sur l’application Notey, contactez-nous à',
    backLabel: 'Retour à la page Notey',
    sections: [
      {
        id: 'acceptance',
        title: 'Introduction et acceptation',
        paragraphs: [
          'Bienvenue dans Notey, l’application de notes pour Android. Les présentes conditions régissent votre utilisation de Notey et précisent vos droits et responsabilités lors de son installation ou de son utilisation. Le développeur officiel de l’application est TECH VISION DZ.',
          'En installant ou en utilisant Notey, vous confirmez avoir lu et compris ces conditions et acceptez d’être lié par elles. Si vous n’êtes pas d’accord, veuillez ne pas installer ni utiliser l’application ; vous pouvez la supprimer à tout moment.',
          'Ces conditions s’appliquent uniquement à l’application Android Notey. Elles ne s’appliquent ni au site TECH VISION DZ, ni à l’application TECH VISION DZ pour Android, ni à l’application NOOR, qui disposent chacune de conditions d’utilisation distinctes.',
        ],
      },
      {
        id: 'eligibility',
        title: 'Éligibilité et âge',
        paragraphs: [
          'Notey est une application de prise de notes grand public qui fonctionne sur votre appareil sans compte ni service cloud. Pour l’utiliser, vous devez être capable d’accepter ces conditions selon les lois applicables là où vous résidez.',
          'Si vous êtes mineur sans la capacité juridique requise, veuillez utiliser l’application avec le consentement et la supervision de votre parent ou tuteur. Notey ne comporte aucun compte et ne demande ni votre nom, ni votre âge, ni aucune donnée personnelle pour être utilisé.',
        ],
      },
      {
        id: 'service',
        title: 'Description de l’application et utilisation autorisée',
        paragraphs: [
          'Notey permet de créer et modifier des notes, de les organiser en dossiers et étiquettes, d’ajouter des images et des PDF comme pièces jointes, d’épingler, de mettre en favori, d’archiver et de déplacer les notes vers la corbeille, de rechercher dans les titres, le contenu, les dossiers et les étiquettes, et de planifier des rappels locaux.',
          'Notey fonctionne hors ligne et ne déclare pas la permission android.permission.INTERNET. Les notes, dossiers, étiquettes et pièces jointes sont stockés dans une base de données Room et des dossiers privés dans le stockage de l’application sur votre appareil. Il n’y a ni compte, ni serveur, ni synchronisation cloud.',
          'L’application permet un export manuel de sauvegarde dans un unique fichier ZIP et sa restauration ultérieure via le sélecteur de fichiers du système, avec une option de fusion ou de remplacement. Les fichiers de sauvegarde ne sont pas chiffrés. L’application ne comporte ni publicité, ni analyse, ni achat intégré.',
        ],
      },
      {
        id: 'responsibilities',
        title: 'Responsabilités de l’utilisateur',
        paragraphs: [
          'Vous êtes responsable de votre appareil, de sa sécurité et de son verrouillage, du contenu que vous rédigez ou ajoutez comme pièces jointes, et de vous assurer que vous détenez les droits nécessaires pour partager tout fichier ou texte.',
          'Vous êtes responsable de la sauvegarde de vos notes. Nous vous recommandons d’exporter une sauvegarde avant de mettre à jour l’application, de la désinstaller, de changer d’appareil ou de réinitialiser votre appareil, et de conserver le fichier ZIP dans un endroit sûr en le chiffrant avant de le déplacer hors de l’appareil, car il n’est pas chiffré.',
          'Nous vous recommandons d’installer uniquement les versions officielles depuis la page Notey ou la page des versions officielles sur GitHub, et de vérifier le nom du package et l’empreinte SHA-256 avant l’installation. N’installez pas de versions modifiées ni provenant de sources non fiables.',
        ],
      },
      {
        id: 'prohibited',
        title: 'Activités interdites',
        paragraphs: ['Lors de l’utilisation de Notey, il vous est notamment interdit de :'],
        bullets: [
          'Modifier, republier ou distribuer l’application, diffuser des versions modifiées ou usurpant son identité, ou l’utiliser contrairement à ces conditions, dans les limites permises par la loi.',
          'Tenter de contourner les protections techniques ou d’accéder sans autorisation aux systèmes ou données de TECH VISION DZ.',
          'Utiliser l’application pour stocker ou partager un contenu illicite ou portant atteinte aux droits de propriété intellectuelle, à la vie privée ou aux autres droits d’autrui.',
          'Usurper l’identité de TECH VISION DZ ou de toute autre personne ou organisation, ou déclarer faussement une affiliation avec elle.',
        ],
        after: [
          'Nous pouvons bloquer l’accès à l’application ou à ses services en cas de violation de ces conditions, sans préjudice de tout autre droit.',
        ],
      },
      {
        id: 'ip',
        title: 'Propriété intellectuelle et contenu utilisateur',
        paragraphs: [
          'Vous conservez la propriété des notes, textes, images, PDF et pièces jointes que vous créez ou ajoutez dans Notey. Nous ne revendiquons aucun droit sur votre contenu, et l’application ne nous donne aucun moyen d’y accéder à distance car elle ne se connecte pas au réseau et ne transmet pas vos données.',
          'Le logiciel, le design et l’identité visuelle de Notey, ainsi que le nom et le logo Notey, sont protégés par les droits de propriété intellectuelle et restent la propriété de TECH VISION DZ ou de ses concédants.',
          'Nous vous accordons une licence limitée, non exclusive et non transférable d’utiliser l’application à des fins personnelles et non commerciales selon ces conditions. Cette licence ne vous transfère aucun droit de propriété sur l’application elle-même ou son design.',
        ],
      },
      {
        id: 'third-parties',
        title: 'Services tiers et liens externes',
        paragraphs: [
          'Notey ne comporte aucun prestataire externe, service cloud, analyse, publicité ou rapport de plantage, et ne se connecte à aucun serveur. Vos notes et pièces jointes ne sont envoyées ni à TECH VISION DZ ni à un tiers.',
          'Lorsque vous ouvrez une pièce jointe dans une autre application, Notey la partage via un FileProvider interne non exporté limité au dossier des pièces jointes, et uniquement à votre demande ; l’application destinataire est soumise à ses propres conditions et politiques. Lors d’un choix de fichier ou d’un export, les interfaces du système Android gèrent la sélection selon la politique du système.',
          'Lorsque vous téléchargez un APK depuis GitHub ou le site TECH VISION DZ, le site ou GitHub reçoit des données techniques de requête selon ses propres politiques, indépendamment de ce qui se passe dans l’application. La présence d’un lien externe n’implique pas nécessairement notre approbation.',
        ],
      },
      {
        id: 'availability',
        title: 'Disponibilité, maintenance, mises à jour et limites du service',
        paragraphs: [
          'Notey est fourni « en l’état » et « selon disponibilité » dans les limites permises par la loi. L’application est entièrement locale et ne dépend pas de serveurs qui nous appartiennent ; nous ne prenons donc aucun engagement de disponibilité ou de continuité d’un service cloud.',
          'Vos données sont stockées sur votre appareil, et des notes, pièces jointes ou réglages peuvent être perdus si vous désinstallez l’application, effacez ses données, réinitialisez votre appareil, perdez votre appareil, subissez une panne, les supprimez vous-même ou remplacez votre bibliothèque lors d’une restauration. Vous êtes responsable de la conservation des sauvegardes.',
          'Les mises à jour officielles de Notey sont publiées manuellement sur la page des versions officielles, et vous les téléchargez et les installez vous-même. Pour déplacer vos données vers une version plus récente ou un nouvel appareil, exportez d’abord une sauvegarde. Nous ne nous engageons pas à fournir des mises à jour ou un support continu au-delà de ce qu’exige la loi applicable.',
        ],
      },
      {
        id: 'accounts',
        title: 'Comptes',
        paragraphs: [
          'Notey ne comporte ni compte, ni connexion, ni mot de passe, ni session utilisateur, et aucun serveur ne conserve vos données. Aucun compte ne peut être créé, suspendu ou supprimé dans l’application, et TECH VISION DZ ne peut ni réinitialiser un mot de passe ni récupérer vos notes à distance.',
          'Un compte du site TECH VISION DZ est entièrement distinct de Notey et l’application ne vous y donne aucun accès. Pour supprimer vos données locales, supprimez des notes, effacez les données de l’application ou désinstallez-la comme décrit dans la politique de confidentialité.',
        ],
      },
      {
        id: 'privacy',
        title: 'Confidentialité et données personnelles',
        paragraphs: [
          'Nous respectons votre vie privée. La politique de confidentialité de Notey explique les données stockées localement, les permissions et leurs finalités, la sauvegarde et la restauration, l’absence de partage de données avec des tiers, la conservation et la suppression, ainsi que vos droits et choix.',
          'En utilisant Notey, vous confirmez avoir pris connaissance de la politique de confidentialité de Notey. Notey ne collecte aucune donnée personnelle et n’en envoie ni à TECH VISION DZ ni à personne d’autre.',
        ],
      },
      {
        id: 'liability',
        title: 'Exclusion et limitation de responsabilité',
        paragraphs: [
          'Dans les limites permises par la loi, nous ne sommes pas responsables des pertes directes, indirectes, accessoires ou consécutives résultant de votre utilisation de Notey, de votre impossibilité de l’utiliser, de la perte de notes, de pièces jointes ou de réglages, d’une panne d’appareil, de fichiers ZIP non chiffrés que vous conservez ou déplacez, ou de l’ouverture d’une pièce jointe dans une autre application.',
          'Nous ne garantissons pas que l’application soit exempte d’erreurs ou qu’elle fonctionne sur tous les appareils ou versions d’Android, et nous ne garantissons pas la récupération de données supprimées ou corrompues. Nous recommandons des sauvegardes régulières et leur vérification.',
          'Rien dans ces conditions n’exclut ni ne limite une responsabilité qui ne peut être exclue ou limitée en vertu de la loi applicable, y compris les droits impératifs des consommateurs lorsqu’ils s’appliquent.',
        ],
      },
      {
        id: 'termination',
        title: 'Suspension et résiliation',
        paragraphs: [
          'Ces conditions s’appliquent tant que vous utilisez Notey. Vous pouvez cesser de l’utiliser à tout moment et le supprimer de votre appareil ; la désinstallation efface définitivement le stockage privé de l’application avec toutes les notes, pièces jointes et réglages, comme décrit dans la politique de confidentialité.',
          'Nous pouvons modifier Notey, cesser de le fournir ou arrêter une fonctionnalité, en tout ou en partie, dans les limites permises par la loi. Notey ne comportant aucun compte, il n’y a aucun compte à suspendre ou à résilier.',
        ],
      },
      {
        id: 'changes',
        title: 'Modifications des conditions',
        paragraphs: [
          'Nous pouvons mettre à jour ces conditions pour refléter des changements dans Notey, ses fonctionnalités ou les exigences légales. La version mise à jour sera publiée sur cette page avec la date de dernière mise à jour.',
          'Les changements prennent effet à leur publication, sauf indication contraire. La poursuite de l’utilisation de Notey après leur entrée en vigueur vaut acceptation des conditions mises à jour. En cas de désaccord, cessez d’utiliser l’application.',
        ],
      },
      {
        id: 'contact',
        title: 'Contact et support',
        paragraphs: [
          'Pour toute question, remarque ou demande de support concernant ces conditions ou l’application Notey, écrivez-nous à privacy@techvisiondz.com. Nous nous efforcerons de répondre dès que possible.',
          'Vous pouvez également consulter la page officielle Notey pour les détails de la version actuelle et la page de la politique de confidentialité de Notey.',
        ],
      },
    ],
  },
  ru: {
    metaTitle: 'Условия использования Notey',
    metaDescription:
      'Условия использования приложения Notey для Android: локальные заметки без интернета, права на ваш контент, резервное копирование и восстановление ZIP, ограничения при потере данных и ссылка на политику конфиденциальности.',
    title: 'Условия использования Notey',
    tocLabel: 'Содержание условий',
    contentsLabel: 'Содержание',
    languageLabel: 'Выберите язык условий',
    versionTemplate:
      'Эти условия относятся к приложению {app} для Android, пакет {package}, версия {version} (код версии {versionCode}), минимум {minAndroid} / API {minSdk}. Дата вступления в силу и последнего обновления: {date}.',
    privacyLead: 'Чтобы узнать, как Notey хранит ваши данные на устройстве, прочитайте',
    privacyLink: 'политику конфиденциальности Notey',
    contactLead: 'По любым вопросам об этих условиях или приложении Notey обращайтесь по адресу',
    backLabel: 'Вернуться на страницу Notey',
    sections: [
      {
        id: 'acceptance',
        title: 'Введение и принятие условий',
        paragraphs: [
          'Добро пожаловать в Notey — приложение для заметок на Android. Эти условия регулируют использование приложения Notey и определяют ваши права и обязанности при его установке или использовании. Официальный разработчик приложения — TECH VISION DZ.',
          'Устанавливая или используя Notey, вы подтверждаете, что прочитали и поняли эти условия и соглашаетесь их соблюдать. Если вы не согласны, не устанавливайте и не используйте приложение; вы можете удалить его в любое время.',
          'Эти условия относятся только к приложению Notey для Android. Они не распространяются на сайт TECH VISION DZ, приложение TECH VISION DZ для Android и приложение NOOR, у каждого из которых отдельные условия использования.',
        ],
      },
      {
        id: 'eligibility',
        title: 'Допуск и возраст',
        paragraphs: [
          'Notey — универсальное приложение для заметок, работающее на вашем устройстве без аккаунта и облачного сервиса. Чтобы использовать его, вы должны иметь возможность принять эти условия в соответствии с законами, действующими по месту вашего проживания.',
          'Если вы несовершеннолетний и не обладаете необходимой дееспособностью, используйте приложение с согласия и под присмотром родителей или опекуна. В Notey нет аккаунтов, и приложение не запрашивает имя, возраст или персональные данные для использования.',
        ],
      },
      {
        id: 'service',
        title: 'Описание приложения и разрешённое использование',
        paragraphs: [
          'Notey позволяет создавать и редактировать заметки, организовывать их в папки и теги, добавлять изображения и файлы PDF как вложения, закреплять, добавлять в избранное, архивировать и перемещать заметки в корзину, искать по заголовкам, содержимому, папкам и тегам, а также планировать локальные напоминания.',
          'Notey работает без интернета и не объявляет разрешение android.permission.INTERNET. Заметки, папки, теги и вложения хранятся в базе Room и приватных папках внутри хранилища приложения на вашем устройстве. Аккаунта, сервера и облачной синхронизации нет.',
          'Приложение позволяет вручную экспортировать резервную копию в один ZIP-файл и позже восстановить её через системный выбор файлов с вариантом объединения или замены. Файлы резервных копий не зашифрованы. В приложении нет рекламы, аналитики и встроенных покупок.',
        ],
      },
      {
        id: 'responsibilities',
        title: 'Обязанности пользователя',
        paragraphs: [
          'Вы отвечаете за своё устройство, его безопасность и блокировку экрана, за создаваемый вами контент и добавляемые вложения, а также за наличие прав, необходимых для передачи любого файла или текста.',
          'Вы отвечаете за резервное копирование заметок. Рекомендуем экспортировать копию перед обновлением приложения, его удалением, сменой или сбросом устройства, хранить ZIP-файл в надёжном месте и зашифровать его перед переносом с устройства, поскольку он не зашифрован.',
          'Рекомендуем устанавливать только официальные релизы со страницы Notey или страницы официальных релизов на GitHub и проверять имя пакета и отпечаток SHA-256 перед установкой. Не устанавливайте изменённые сборки или сборки из ненадёжных источников.',
        ],
      },
      {
        id: 'prohibited',
        title: 'Запрещённые действия',
        paragraphs: ['При использовании Notey запрещается, в том числе:'],
        bullets: [
          'Изменять, повторно публиковать или распространять приложение, распространять изменённые или выдающие себя за него сборки либо использовать его вопреки этим условиям в пределах, допускаемых законом.',
          'Пытаться обойти технические защиты или получить несанкционированный доступ к системам или данным TECH VISION DZ.',
          'Использовать приложение для хранения или передачи незаконного содержимого либо материалов, нарушающих права интеллектуальной собственности, приватность или иные права других лиц.',
          'Выдавать себя за TECH VISION DZ или любое другое лицо или организацию либо ложно заявлять о связи с ними.',
        ],
        after: [
          'Мы можем ограничить доступ к приложению или его сервисам при нарушении этих условий, не отказываясь от иных наших прав.',
        ],
      },
      {
        id: 'ip',
        title: 'Интеллектуальная собственность и контент пользователя',
        paragraphs: [
          'Вы сохраняете право собственности на заметки, тексты, изображения, PDF-файлы и вложения, создаваемые или добавляемые в Notey. Мы не заявляем прав на ваш контент, и приложение не даёт нам возможности доступа к нему удалённо, поскольку оно не подключается к сети и не передаёт ваши данные.',
          'Программное обеспечение, дизайн и визуальная идентичность Notey, а также название и логотип Notey защищены правами интеллектуальной собственности и принадлежат TECH VISION DZ или её правообладателям.',
          'Мы предоставляем вам ограниченную, неисключительную и непередаваемую лицензию на использование приложения в личных некоммерческих целях согласно этим условиям. Эта лицензия не передаёт вам прав собственности на само приложение или его дизайн.',
        ],
      },
      {
        id: 'third-parties',
        title: 'Сторонние сервисы и внешние ссылки',
        paragraphs: [
          'В Notey нет внешних поставщиков, облачных сервисов, аналитики, рекламы и отчётов о сбоях, и он не подключается ни к одному серверу. Ваши заметки и вложения не отправляются TECH VISION DZ или третьим лицам.',
          'Когда вы открываете вложение в другом приложении, Notey передаёт его через неэкспортируемый внутренний FileProvider, ограниченный папкой вложений, и только по вашему действию; принимающее приложение подчиняется его собственным условиям и политикам. При выборе файла или экспорте подбор выполняют системные интерфейсы Android по правилам системы.',
          'Когда вы скачиваете APK с GitHub или с сайта TECH VISION DZ, сайт или GitHub получает технические данные запроса согласно своим политикам, что не связано с происходящим внутри приложения. Наличие внешней ссылки не обязательно означает наше одобрение.',
        ],
      },
      {
        id: 'availability',
        title: 'Доступность, обслуживание, обновления и ограничения сервиса',
        paragraphs: [
          'Notey предоставляется «как есть» и «по мере доступности» в пределах, допускаемых законом. Приложение полностью локально и не зависит от принадлежащих нам серверов, поэтому мы не принимаем обязательств по доступности или непрерывности облачного сервиса.',
          'Ваши данные хранятся на устройстве, и заметки, вложения или настройки могут быть утрачены при удалении приложения, очистке его данных, сбросе устройства, потере устройства, его поломке, удалении данных вами или замене библиотеки при восстановлении. Вы отвечаете за хранение резервных копий.',
          'Официальные обновления Notey публикуются вручную на странице официальных релизов, и вы скачиваете и устанавливаете их сами. Для переноса данных в более новую версию или на новое устройство сначала экспортируйте резервную копию. Мы не обязаны предоставлять обновления или постоянную поддержку сверх требований применимого закона.',
        ],
      },
      {
        id: 'accounts',
        title: 'Аккаунты',
        paragraphs: [
          'В Notey нет аккаунтов, входа, паролей и пользовательских сессий, и ни один сервер не хранит ваши данные. В приложении нельзя создать, приостановить или удалить аккаунт, а TECH VISION DZ не может сбросить пароль или восстановить ваши заметки удалённо.',
          'Аккаунт на сайте TECH VISION DZ полностью отделён от Notey, и приложение не даёт к нему доступа. Чтобы удалить локальные данные, удалите заметки, очистите данные приложения или удалите приложение, как описано в политике конфиденциальности.',
        ],
      },
      {
        id: 'privacy',
        title: 'Конфиденциальность и персональные данные',
        paragraphs: [
          'Мы уважаем вашу приватность. Политика конфиденциальности Notey описывает локально хранимые данные, разрешения и их назначение, резервное копирование и восстановление, отсутствие передачи данных третьим сторонам, хранение и удаление, а также ваши права и возможности.',
          'Используя Notey, вы подтверждаете, что ознакомились с политикой конфиденциальности Notey. Notey не собирает персональные данные и не отправляет их TECH VISION DZ или кому-либо ещё.',
        ],
      },
      {
        id: 'liability',
        title: 'Отказ от гарантий и ограничение ответственности',
        paragraphs: [
          'В пределах, допускаемых законом, мы не несём ответственности за прямые, косвенные, случайные или последующие убытки, возникшие из-за использования Notey, невозможности его использования, утраты заметок, вложений или настроек, поломки устройства, незашифрованных ZIP-файлов, которые вы храните или переносите, либо открытия вложения в другом приложении.',
          'Мы не гарантируем, что приложение не содержит ошибок или работает на любом устройстве и версии Android, а также не гарантируем восстановление удалённых или повреждённых данных. Рекомендуем регулярно создавать резервные копии и проверять их.',
          'Ничто в этих условиях не исключает и не ограничивает ответственность, которую нельзя исключить или ограничить по применимому закону, включая обязательные права потребителей, где они применяются.',
        ],
      },
      {
        id: 'termination',
        title: 'Приостановка и прекращение',
        paragraphs: [
          'Эти условия действуют, пока вы используете Notey. Вы можете в любой момент прекратить использование и удалить приложение с устройства; удаление окончательно стирает приватное хранилище приложения со всеми заметками, вложениями и настройками, как описано в политике конфиденциальности.',
          'Мы можем изменять Notey, прекращать его предоставление или отдельную функцию полностью или частично в пределах, допускаемых законом. Поскольку в Notey нет аккаунтов, приостанавливать или прекращать нечего.',
        ],
      },
      {
        id: 'changes',
        title: 'Изменения условий',
        paragraphs: [
          'Мы можем периодически обновлять эти условия, отражая изменения в Notey, его функциях или правовых требованиях. Обновлённая версия будет опубликована на этой странице с указанием даты последнего обновления.',
          'Изменения вступают в силу с момента публикации, если не указано иное. Продолжение использования Notey после вступления изменений в силу означает согласие с обновлёнными условиями. Если вы не согласны с изменениями, прекратите использование приложения.',
        ],
      },
      {
        id: 'contact',
        title: 'Контакты и поддержка',
        paragraphs: [
          'По любым вопросам, замечаниям или запросам поддержки об этих условиях или приложении Notey пишите на privacy@techvisiondz.com. Мы постараемся ответить как можно скорее.',
          'Вы также можете открыть официальную страницу Notey, чтобы узнать сведения о текущем релизе, и страницу политики конфиденциальности Notey.',
        ],
      },
    ],
  },
}
