// Localized Notey privacy policy. Every statement mirrors the verified Notey
// 2.1.1 Android implementation: no INTERNET permission, a local Room database,
// private attachments, SharedPreferences, disabled Android backup and in-app
// ZIP export/restore.

import type { NoteyLanguage } from './notey-content'

export interface NoteyPolicySection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
  after?: string[]
}

export interface NoteyPrivacyContent {
  metaTitle: string
  metaDescription: string
  title: string
  versionTemplate: string
  tocTitle: string
  backLabel: string
  sections: NoteyPolicySection[]
}

const ar: NoteyPrivacyContent = {
  metaTitle: 'سياسة خصوصية Notey',
  metaDescription:
    'سياسة خصوصية تطبيق Notey لأندرويد 2.1.1: البيانات المحفوظة محليًا، والأذونات، والنسخ الاحتياطي والاستعادة، والجهات الخارجية، وحذف البيانات.',
  title: 'سياسة خصوصية Notey',
  versionTemplate:
    'تنطبق على تطبيق Notey لأندرويد، الإصدار {version} (رقم النسخة {versionCode})، الحد الأدنى {minAndroid} / API {minSdk}. تاريخ النفاذ: {date}.',
  tocTitle: 'المحتويات',
  backLabel: 'العودة إلى صفحة Notey',
  sections: [
    {
      id: 'introduction',
      title: 'المقدمة',
      paragraphs: [
        'تنطبق هذه السياسة على تطبيق Notey لأندرويد فقط، باسم الحزمة `com.techvisiondz.notey`، الإصدار 2.1.1. المطوّر الرسمي هو TECH VISION DZ، وقد أُعدّت هذه السياسة بالاعتماد على الشيفرة المصدرية وملف AndroidManifest لهذا الإصدار.',
        'لا تنطبق هذه السياسة على موقع TECH VISION DZ الإلكتروني ولا على تطبيق TECH VISION DZ لأندرويد ولا على تطبيق NOOR، ولكل منها سياسة منفصلة.',
      ],
    },
    {
      id: 'collect',
      title: 'البيانات التي نجمعها',
      paragraphs: [
        'لا يجمع Notey أي بيانات شخصية ولا يرسلها إلى TECH VISION DZ أو إلى أي جهة أخرى. لا يوجد في التطبيق حساب ولا تسجيل دخول ولا خادم، ولا يطلب اسمك أو بريدك الإلكتروني أو رقم هاتفك.',
        'لا يعلن التطبيق إذن `android.permission.INTERNET`، لذلك لا يستطيع فتح اتصال شبكي أو رفع ملاحظة أو إرسال تقرير. لا توجد حزم تحليلات أو إعلانات أو تقارير أعطال أو معرفات إعلانية أو تتبّع سلوكي، ولا يعتمد التطبيق على خدمات Google Play.',
      ],
    },
    {
      id: 'local',
      title: 'البيانات المحفوظة محليًا',
      paragraphs: [
        'تُحفظ كل بياناتك داخل مساحة التطبيق الخاصة على جهازك، ولا يمكن لتطبيق آخر قراءتها دون صلاحية الجذر:',
      ],
      bullets: [
        'الملاحظات والمجلدات والوسوم والمرفقات وبياناتها الوصفية في قاعدة بيانات Room باسم `notey_database` داخل مجلد `databases/`.',
        'الصور وملفات PDF المضافة كمرفقات في مجلد `files/attachments/` داخل مساحة التطبيق.',
        'السمة واللغة المختارتان في ملف التفضيلات `shared_prefs/notey_settings.xml`.',
        'جدولة التذكيرات في WorkManager، مع حفظ وقت التذكير داخل قاعدة البيانات المحلية.',
      ],
      after: [
        'لا يضيف التطبيق طبقة تشفير خاصة به على هذه البيانات؛ فهي محمية بعزل تطبيقات Android وتشفير الجهاز، ولا تُخزَّن أي بيانات اعتماد داخله.',
      ],
    },
    {
      id: 'permissions',
      title: 'الأذونات وأغراضها',
      paragraphs: [
        'يعلن التطبيق الأذونات التالية، ولا يُستخدم أي منها إلا للغرض المذكور. بعضها يأتي من مكتبة AndroidX WorkManager التي تُشغّل التذكيرات:',
      ],
      bullets: [
        '`POST_NOTIFICATIONS`: لإظهار تذكيرات الملاحظات التي تُجدولها بنفسك. إذا رفضته، يبقى التذكير محفوظًا لكن لا تظهر الإشعارات.',
        '`WAKE_LOCK`: لإبقاء الجهاز مستيقظًا أثناء تنفيذ مهمة مجدولة.',
        '`RECEIVE_BOOT_COMPLETED`: لإعادة تسجيل التذكيرات المجدولة بعد إعادة تشغيل الجهاز.',
        '`FOREGROUND_SERVICE`: لدعم المهام الطويلة في WorkManager.',
        '`ACCESS_NETWORK_STATE`: لقراءة حالة الاتصال فقط، ولا يمنح القدرة على إرسال بيانات.',
      ],
      after: [
        'لا يطلب Notey إذن الكاميرا أو الميكروفون أو الموقع أو جهات الاتصال أو الرسائل أو التخزين الخارجي الواسع. تختار الصور وملفات PDF عبر منتقي النظام أو إطار الوصول إلى التخزين (SAF)، فأنت تحدد الملفات التي يتلقاها التطبيق فقط.',
      ],
    },
    {
      id: 'backup',
      title: 'النسخ الاحتياطي والاستعادة',
      paragraphs: [
        'النسخ الاحتياطي في Android معطّل لهذا التطبيق: يضبط الملف `android:allowBackup="false"`، وتستثني قواعد `data_extraction_rules.xml` كل النطاقات من النسخ السحابي ومن النقل بين الأجهزة. لذلك لا ينسخ Android ملاحظاتك تلقائيًا إلى Google Drive أو إلى هاتف جديد.',
        'الطريقة الوحيدة للنقل هي التصدير اليدوي من داخل التطبيق: ملف ZIP واحد يحتوي `manifest.json` و`data.json` والمرفقات. تكتبه أنت في المكان الذي تختاره عبر منتقي ملفات النظام، ولا يحتفظ التطبيق بنسخة ولا يرفع شيئًا.',
        'عند الاستعادة تختار استراتيجية «دمج» تضيف العناصر إلى مكتبتك، أو «استبدال» تحذف المكتبة الحالية أولًا. تُعاد جدولة التذكيرات المستقبلية بعد الاستعادة. ملفات النسخ الاحتياطي غير مشفّرة، وقد تُرفض النسخ الأحدث من صيغة يتعرّف عليها التطبيق.',
      ],
    },
    {
      id: 'sharing',
      title: 'مشاركة البيانات والجهات الخارجية',
      paragraphs: [
        'لا يشارك Notey أي بيانات مع TECH VISION DZ أو مع أي طرف ثالث، لأنه لا يجمع بيانات ولا يملك اتصالًا شبكيًا. لا توجد خدمات تحليلات أو إعلانات أو تخزين سحابي أو مزوّدو خدمات خارجيون داخل التطبيق.',
        'عند فتح مرفق في تطبيق آخر، يشاركه Notey عبر `FileProvider` غير مُصدَّر ومحدود بمجلد `attachments/`، وبموافقتك فقط. وعند تصدير نسخة احتياطية أو اختيار ملف، تتولى واجهات نظام Android عملية الاختيار وتخضع لسياسة النظام.',
      ],
    },
    {
      id: 'retention',
      title: 'الاحتفاظ بالبيانات وحذفها',
      paragraphs: [
        'تبقى بياناتك على جهازك حتى تقرّر حذفها. لا يحتفظ المطوّر بأي نسخة على الخوادم، ولا يفرض سياسة حذف مركزية.',
        'حذف الملاحظة يبدأ بنقلها إلى سلة المحذوفات (حذف مؤقت) حيث يمكنك استعادتها. الحذف النهائي يزيلها من قاعدة البيانات، وإفراغ السلة يحذف كل محتواها. حذف المجلد يُبقي الملاحظات دونه، وحذف الوسم يفصله عن الملاحظات دون مسحها.',
        'إلغاء تثبيت Notey يحذف مساحة التطبيق الخاصة وكل ملاحظاتك ومرفقاتك نهائيًا. تأكد من تصدير نسخة احتياطية قبل الإلغاء. لا يستطيع TECH VISION DZ استعادة بياناتك المحذوفة لأنها لا تُرسل إلى أي خادم.',
      ],
    },
    {
      id: 'security',
      title: 'أمان البيانات والمرفقات',
      paragraphs: [
        'تُخزن المرفقات (صور وPDF) حصريًا في مساحة التطبيق الداخلية `files/attachments/` ولا يمكن لتطبيق آخر الوصول إليها. لا توجد معالجة سحابية للمرفقات.',
        'التطبيق محمي بعزل تطبيقات Android وتشفير الجهاز. يُنصح بقفل الشاشة (برمز أو بصمة) لحماية جهازك وبياناتك.',
        'ملفات النسخ الاحتياطي بصيغة ZIP غير مشفّرة افتراضيًا، وتبقى حمايتها مسؤوليتك عند نقلها أو حفظها خارج الجهاز.',
      ],
    },
    {
      id: 'children',
      title: 'خصوصية الأطفال',
      paragraphs: [
        'Notey تطبيق عام ولا يستهدف الأطفال دون سن 13 عامًا بشكل خاص. ونظراً لعدم جمع أي بيانات وعدم الاتصال بالإنترنت، فهو لا يجمع معلومات عن أي مستخدم بغض النظر عن عمره.',
      ],
    },
    {
      id: 'changes',
      title: 'تغييرات سياسة الخصوصية',
      paragraphs: [
        'قد نحدث هذه السياسة عند صدور تحديثات رئيسية للتطبيق تؤثر على الميزات المذكورة. يُنشر تاريخ النفاذ الجديد أعلى هذه الصفحة، وتكون النسخة المحدثة سارية فور نشرها على الموقع الرسمي.',
      ],
    },
    {
      id: 'contact',
      title: 'الاتصال بالمطوّر',
      paragraphs: [
        'لأي استفسارات حول سياسة الخصوصية أو تطبيق Notey، يمكنك مراسلتنا عبر البريد الإلكتروني المخصص للخصوصية:',
      ],
      after: ['`privacy@techvisiondz.com`'],
    },
  ],
}

const en: NoteyPrivacyContent = {
  metaTitle: 'Notey Privacy Policy',
  metaDescription:
    'Privacy policy for the Notey 2.1.1 Android app: local data, permissions, backup and restore, third parties, data retention and security.',
  title: 'Notey Privacy Policy',
  versionTemplate:
    'Applies to the Notey Android app, version {version} (version code {versionCode}), minimum {minAndroid} / API {minSdk}. Effective date: {date}.',
  tocTitle: 'Contents',
  backLabel: 'Back to Notey page',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      paragraphs: [
        'This policy applies only to the Notey Android app, package name `com.techvisiondz.notey`, version 2.1.1. The official developer is TECH VISION DZ, and this policy was prepared based on the source code and AndroidManifest of this release.',
        'This policy does not apply to the TECH VISION DZ website, the TECH VISION DZ Android app or the NOOR app, each of which has its own separate policy.',
      ],
    },
    {
      id: 'collect',
      title: 'Data we collect',
      paragraphs: [
        'Notey does not collect any personal data and does not send any data to TECH VISION DZ or any other party. The app contains no account, no sign-in and no server, and does not ask for your name, email address or phone number.',
        'The app does not declare `android.permission.INTERNET`, so it cannot open network connections, upload notes or send reports. There are no analytics, advertising, crash-reporting, advertising identifiers or behavioural tracking SDKs, and the app does not rely on Google Play services.',
      ],
    },
    {
      id: 'local',
      title: 'Locally stored data',
      paragraphs: [
        'All your data stays within the app private storage on your device and cannot be read by another app without root access:',
      ],
      bullets: [
        'Notes, folders, tags, attachments and metadata in a Room database named `notey_database` inside `databases/`.',
        'Images and PDFs added as attachments in `files/attachments/` inside app storage.',
        'Theme and language choices in the SharedPreferences file `notey_settings.xml`.',
        'Reminder schedules in WorkManager, with reminder times saved in the local database.',
      ],
      after: [
        'The app does not add its own encryption layer on top of these files; they are protected by Android app isolation and device encryption. No credentials are stored inside the app.',
      ],
    },
    {
      id: 'permissions',
      title: 'Permissions and their purposes',
      paragraphs: [
        'The app declares the following permissions, used strictly for their stated purposes. Some come from the AndroidX WorkManager library that powers reminders:',
      ],
      bullets: [
        '`POST_NOTIFICATIONS`: to show note reminders you schedule yourself. If declined, reminders remain saved but notifications will not appear.',
        '`WAKE_LOCK`: to keep the device awake while executing a scheduled task.',
        '`RECEIVE_BOOT_COMPLETED`: to re-register scheduled reminders after device reboot.',
        '`FOREGROUND_SERVICE`: to support long-running WorkManager tasks.',
        '`ACCESS_NETWORK_STATE`: to read connection state only, without granting data transmission capability.',
      ],
      after: [
        'Notey does not request camera, microphone, location, contacts, messaging, phone or broad external storage permissions. Images and PDFs are selected via system pickers or the Storage Access Framework (SAF), so you choose precisely which files the app receives.',
      ],
    },
    {
      id: 'backup',
      title: 'Backup and restore',
      paragraphs: [
        'Android backup is disabled for this app: `android:allowBackup="false"` is set, and `data_extraction_rules.xml` excludes all scopes from cloud backup and device transfer. Android therefore does not automatically back up your notes to Google Drive or a new phone.',
        'The only transfer method is manual export from within the app: a single ZIP file containing `manifest.json`, `data.json` and attachments. You write it to a location of your choice via the system file picker; the app keeps no copy and uploads nothing.',
        'When restoring, you choose a "merge" strategy that adds items to your library or a "replace" strategy that clears the current library first. Future reminders are rescheduled after restore. Backup files are unencrypted, and newer backup formats may be rejected if unrecognised.',
      ],
    },
    {
      id: 'sharing',
      title: 'Data sharing and third parties',
      paragraphs: [
        'Notey shares no data with TECH VISION DZ or any third party because it collects no data and has no network connection. There are no analytics, advertising, cloud storage or third-party service providers inside the app.',
        'When opening an attachment in another app, Notey shares it via a non-exported `FileProvider` restricted to `attachments/`, and only upon your action. When exporting a backup or picking a file, Android system UI handles the selection under system policy.',
      ],
    },
    {
      id: 'retention',
      title: 'Data retention and deletion',
      paragraphs: [
        'Your data remains on your device until you delete it. We keep no copies on servers, and TECH VISION DZ sets no retention schedule.',
        'Deleting a note moves it to trash (soft delete) where it can be restored. Permanent deletion removes it from the database, and emptying the trash deletes all its contents. Deleting a folder leaves its notes unfiled, and deleting a tag detaches it from notes without deleting them.',
        'Uninstalling Notey permanently deletes the private app storage with all notes, attachments and settings. Be sure to export a backup first. TECH VISION DZ cannot recover your deleted data as it is never transmitted.',
      ],
    },
    {
      id: 'security',
      title: 'Data and attachment security',
      paragraphs: [
        'Attachments (images and PDFs) are stored exclusively in the internal `files/attachments/` directory and are inaccessible to other apps. There is no cloud processing.',
        'The app is protected by Android app isolation and device encryption. Device screen lock (PIN, password or biometric) is recommended to protect all your stored data.',
        'Exported ZIP backup files are unencrypted by default; their security is your responsibility when stored or transferred off the device.',
      ],
    },
    {
      id: 'children',
      title: 'Children’s privacy',
      paragraphs: [
        'Notey is a general utility app and is not specifically directed at children under 13. Because it collects no data and connects to the internet not at all, it gathers no information from any user regardless of age.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      paragraphs: [
        'We may update this policy when major app updates affect the features described. The new effective date will be posted at the top of this page, and the updated version takes effect immediately upon publication on the official website.',
      ],
    },
    {
      id: 'contact',
      title: 'Contacting the developer',
      paragraphs: [
        'For any questions about this privacy policy or Notey, contact our privacy email address:',
      ],
      after: ['`privacy@techvisiondz.com`'],
    },
  ],
}

const fr: NoteyPrivacyContent = {
  metaTitle: 'Politique de confidentialité de Notey',
  metaDescription:
    'Politique de confidentialité de l’application Android Notey 2.1.1 : données locales, permissions, sauvegarde, tiers, conservation et sécurité.',
  title: 'Politique de confidentialité de Notey',
  versionTemplate:
    'S’applique à l’application Android Notey, version {version} (code {versionCode}), minimum {minAndroid} / API {minSdk}. Date d’entrée en vigueur : {date}.',
  tocTitle: 'Sommaire',
  backLabel: 'Retour à la page Notey',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      paragraphs: [
        'Cette politique s’applique uniquement à l’application Android Notey, package `com.techvisiondz.notey`, version 2.1.1. Le développeur officiel est TECH VISION DZ, et cette politique a été préparée sur la base du code source et du fichier AndroidManifest de cette version.',
        'Cette politique ne s’applique ni au site web de TECH VISION DZ, ni à l’application Android TECH VISION DZ, ni à l’application NOOR, qui ont chacune leur propre politique.',
      ],
    },
    {
      id: 'collect',
      title: 'Données que nous collectons',
      paragraphs: [
        'Notey ne collecte aucune donnée personnelle et n’envoie rien à TECH VISION DZ ni à aucun tiers. L’application ne contient ni compte, ni connexion, ni serveur, et ne demande ni nom, ni e-mail, ni numéro de téléphone.',
        'L’application ne déclare pas la permission `android.permission.INTERNET` ; elle ne peut donc pas ouvrir de connexion réseau, téléverser de note ou envoyer de rapport. Aucun kit d’analyse, de publicité, de rapport de plantage ou de suivi n’est inclus, et l’application ne dépend pas des services Google Play.',
      ],
    },
    {
      id: 'local',
      title: 'Données stockées localement',
      paragraphs: [
        'Toutes vos données restent dans le stockage privé de l’application sur votre appareil et ne peuvent être lues par une autre application sans accès root :',
      ],
      bullets: [
        'Notes, dossiers, étiquettes, pièces jointes et métadonnées dans une base Room nommée `notey_database` dans `databases/`.',
        'Images et PDF ajoutés comme pièces jointes dans `files/attachments/` dans le stockage de l’application.',
        'Choix de thème et de langue dans le fichier SharedPreferences `notey_settings.xml`.',
        'Planification des rappels dans WorkManager, avec les heures de rappel enregistrées localement.',
      ],
      after: [
        'L’application n’ajoute pas de couche de chiffrement spécifique par-dessus ces fichiers ; ils sont protégés par l’isolation des applications Android et le chiffrement de l’appareil. Aucun identifiant n’est stocké.',
      ],
    },
    {
      id: 'permissions',
      title: 'Permissions et finalités',
      paragraphs: [
        'L’application déclare les permissions suivantes, utilisées strictement pour leur finalité. Certaines proviennent de la bibliothèque AndroidX WorkManager :',
      ],
      bullets: [
        '`POST_NOTIFICATIONS` : pour afficher les rappels de notes que vous planifiez. En cas de refus, les rappels restent enregistrés mais aucune notification n’apparaît.',
        '`WAKE_LOCK` : pour maintenir l’appareil éveillé pendant l’exécution d’une tâche planifiée.',
        '`RECEIVE_BOOT_COMPLETED` : pour réenregistrer les rappels planifiés après redémarrage.',
        '`FOREGROUND_SERVICE` : pour prendre en charge les tâches de fond WorkManager.',
        '`ACCESS_NETWORK_STATE` : pour lire l’état de la connexion uniquement, sans capacité de transmission de données.',
      ],
      after: [
        'Notey ne demande pas l’accès à la caméra, au micro, à la localisation, aux contacts, aux messages ou au stockage externe étendu. Les images et PDF sont sélectionnés via les sélecteurs du système ou le framework SAF.',
      ],
    },
    {
      id: 'backup',
      title: 'Sauvegarde et restauration',
      paragraphs: [
        'La sauvegarde Android est désactivée pour cette application : `android:allowBackup="false"` est défini, et `data_extraction_rules.xml` exclut toutes les données de la sauvegarde cloud et du transfert. Android ne sauvegarde donc pas automatiquement vos notes.',
        'La seule méthode de transfert est l’export manuel depuis l’application : un fichier ZIP unique contenant `manifest.json`, `data.json` et les pièces jointes. Vous l’enregistrez où vous voulez via le sélecteur système ; l’application ne garde pas de copie.',
        'Lors de la restauration, vous choisissez une stratégie de « fusion » ou de « remplacement ». Les rappels futurs sont replanifiés. Les fichiers de sauvegarde ne sont pas chiffrés.',
      ],
    },
    {
      id: 'sharing',
      title: 'Partage de données et tiers',
      paragraphs: [
        'Notey ne partage aucune donnée avec TECH VISION DZ ni avec aucun tiers, car elle ne collecte aucune donnée et n’a pas accès au réseau. Aucun service cloud ou tiers n’est présent.',
        'Lors de l’ouverture d’une pièce jointe dans une autre application, Notey la partage via un `FileProvider` non exporté et limité à `attachments/`, uniquement sur votre action. L’export d’une sauvegarde ou le choix d’un fichier utilise l’interface du système Android.',
      ],
    },
    {
      id: 'retention',
      title: 'Conservation et suppression des données',
      paragraphs: [
        'Vos données restent sur votre appareil jusqu’à ce que vous les supprimiez. Aucune copie n’est conservée sur un serveur.',
        'La suppression déplace la note vers la corbeille, d’où elle peut être restaurée. La suppression définitive l’efface de la base. Supprimer un dossier laisse les notes sans dossier.',
        'La désinstallation efface définitivement le stockage privé. Pensez à exporter une sauvegarde.',
      ],
    },
    {
      id: 'security',
      title: 'Sécurité et protection des pièces jointes',
      paragraphs: [
        'Les pièces jointes sont stockées exclusivement dans `files/attachments/`. L’application est protégée par l’isolation Android.',
        'Les fichiers ZIP exportés ne sont pas chiffrés par défaut ; leur sécurité hors de l’appareil relève de votre responsabilité.',
      ],
    },
    {
      id: 'children',
      title: 'Confidentialité des enfants',
      paragraphs: [
        'Notey est une application utilitaire générale et ne cible pas spécifiquement les enfants de moins de 13 ans. Ne collectant aucune donnée, elle ne recueille aucune information sur les enfants.',
      ],
    },
    {
      id: 'changes',
      title: 'Modifications de cette politique',
      paragraphs: [
        'Nous pourrions mettre à jour cette politique lors de modifications majeures des fonctionnalités. La nouvelle date d’entrée en vigueur sera publiée en haut de cette page.',
      ],
    },
    {
      id: 'contact',
      title: 'Contactez le développeur',
      paragraphs: [
        'Pour toute question concernant cette politique de confidentialité ou Notey, écrivez-nous à l’adresse e-mail dédiée :',
      ],
      after: ['`privacy@techvisiondz.com`'],
    },
  ],
}

const ru: NoteyPrivacyContent = {
  metaTitle: 'Политика конфиденциальности Notey',
  metaDescription:
    'Политика конфиденциальности приложения Notey 2.1.1 для Android: локальные данные, разрешения, резервное копирование, третьи стороны, хранение и безопасность.',
  title: 'Политика конфиденциальности Notey',
  versionTemplate:
    'Относится к приложению Notey для Android, версия {version} (код версии {versionCode}), минимум {minAndroid} / API {minSdk}. Дата вступления в силу: {date}.',
  tocTitle: 'Содержание',
  backLabel: 'Вернуться на страницу Notey',
  sections: [
    {
      id: 'introduction',
      title: 'Введение',
      paragraphs: [
        'Эта политика относится только к приложению Notey для Android, пакет `com.techvisiondz.notey`, версия 2.1.1. Официальным разработчиком является TECH VISION DZ, и политика подготовлена на основе исходного кода и AndroidManifest данного релиза.',
        'Эта политика не распространяется на сайт TECH VISION DZ, приложение TECH VISION DZ для Android и приложение NOOR, каждое из которых имеет собственную политику.',
      ],
    },
    {
      id: 'collect',
      title: 'Собираемые данные',
      paragraphs: [
        'Notey не собирает никаких личных данных и не передает их TECH VISION DZ или другим сторонам. В приложении нет аккаунта, входа или сервера, оно не запрашивает имя, email или номер телефона.',
        'Приложение не объявляет разрешение `android.permission.INTERNET`, поэтому оно не может открывать сетевые соединения, выгружать заметки или отправлять отчёты. Нет аналитики, рекламы, отчётов о сбоях и трекинга, приложение не зависит от Google Play services.',
      ],
    },
    {
      id: 'local',
      title: 'Локально хранимые данные',
      paragraphs: [
        'Все ваши данные находятся в приватном хранилище приложения на устройстве и не могут быть прочитаны другими приложениями без root-прав:',
      ],
      bullets: [
        'Заметки, папки, теги, вложения и метаданные в базе данных Room `notey_database` в папке `databases/`.',
        'Изображения и PDF-файлы в папке `files/attachments/` в хранилище приложения.',
        'Настройки темы и языка в файле SharedPreferences `notey_settings.xml`.',
        'Расписание напоминаний в WorkManager, время сохраняется в локальной базе данных.',
      ],
      after: [
        'Приложение не добавляет отдельный слой шифрования поверх этих файлов; они защищены изоляцией приложений Android и шифрованием устройства. Учётные данные внутри приложения не хранятся.',
      ],
    },
    {
      id: 'permissions',
      title: 'Разрешения и их назначение',
      paragraphs: [
        'Приложение объявляет следующие разрешения исключительно для указанных целей. Некоторые используются библиотекой AndroidX WorkManager:',
      ],
      bullets: [
        '`POST_NOTIFICATIONS`: показ созданных вами напоминаний. При отказе напоминания сохраняются, но уведомления не выводятся.',
        '`WAKE_LOCK`: удержание активности устройства при выполнении запланированной задачи.',
        '`RECEIVE_BOOT_COMPLETED`: перерегистрация напоминаний после перезагрузки устройства.',
        '`FOREGROUND_SERVICE`: поддержка фоновых задач WorkManager.',
        '`ACCESS_NETWORK_STATE`: только читать состояние подключения без возможности передачи данных.',
      ],
      after: [
        'Notey не запрашивает доступ к камере, микрофону, геолокации, контактам или внешнему хранилищу. Изображения и PDF выбираются через системный селектор или Storage Access Framework (SAF).',
      ],
    },
    {
      id: 'backup',
      title: 'Резервное копирование и восстановление',
      paragraphs: [
        'Резервное копирование Android отключено (`android:allowBackup="false"`), правила `data_extraction_rules.xml` исключают все области из облачного бэкапа и переноса. Android не копирует заметки в Google Drive.',
        'Единственный способ переноса — ручной экспорт из приложения: единый ZIP-файл с `manifest.json`, `data.json` и вложениями. Вы сохраняете его через системный выбор файлов; приложение не хранит копий и ничего не передаёт.',
        'При восстановлении вы выбираете слияние или замену библиотеки. Напоминания перепланируются. Файлы бэкапа не зашифрованы.',
      ],
    },
    {
      id: 'sharing',
      title: 'Передача данных и третьи стороны',
      paragraphs: [
        'Notey не передает данные TECH VISION DZ или третьим сторонам, так как не собирает их и не имеет сети. Внутри приложения нет сторонних сервисов.',
        'При открытии вложения в другом приложении Notey передает его через неэкспортированный `FileProvider`, ограниченный папкой `attachments/`, и только по вашему действию. Экспорт бэкапа и выбор файлов выполняются через системный UI.',
      ],
    },
    {
      id: 'retention',
      title: 'Хранение и удаление данных',
      paragraphs: [
        'Данные остаются на устройстве, пока вы их не удалите. Копии на серверах не хранятся.',
        'Удаление перемещает заметку в корзину с возможностью восстановления. Окончательное удаление стирает её из базы.',
        'Удаление Notey полностью стирает приватное хранилище.',
      ],
    },
    {
      id: 'security',
      title: 'Безопасность данных и вложений',
      paragraphs: [
        'Вложения хранятся во внутренней папке `files/attachments/`. Приложение защищено изоляцией Android.',
        'Экспортированные ZIP-файлы не зашифрованы по умолчанию; их безопасность вне устройства — ваша ответственность.',
      ],
    },
    {
      id: 'children',
      title: 'Конфиденциальность детей',
      paragraphs: [
        'Notey — приложение общего назначения и не направлено на детей младше 13 лет. Поскольку оно не собирает данные, информация о пользователях не собирается.',
      ],
    },
    {
      id: 'changes',
      title: 'Изменения политики конфиденциальности',
      paragraphs: [
        'Мы можем обновлять эту политику при значительных изменениях функций. Новая дата вступления в силу публикуется вверху страницы.',
      ],
    },
    {
      id: 'contact',
      title: 'Контакты разработчика',
      paragraphs: [
        'По любым вопросам о политике конфиденциальности или Notey пишите на наш email:',
      ],
      after: ['`privacy@techvisiondz.com`'],
    },
  ],
}

export const noteyPrivacyCopy: Record<NoteyLanguage, NoteyPrivacyContent> = {
  ar,
  en,
  fr,
  ru,
}
