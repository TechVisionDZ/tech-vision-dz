// Localized Notey privacy policy. Every statement mirrors the verified Notey
// 2.0.0 Android implementation: no INTERNET permission, a local Room database,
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
    'سياسة خصوصية تطبيق Notey لأندرويد 2.0.0: البيانات المحفوظة محليًا، والأذونات، والنسخ الاحتياطي والاستعادة، والجهات الخارجية، وحذف البيانات.',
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
        'تنطبق هذه السياسة على تطبيق Notey لأندرويد فقط، باسم الحزمة `com.techvisiondz.notey`، الإصدار 2.0.0. المطوّر الرسمي هو TECH VISION DZ، وقد أُعدّت هذه السياسة بالاعتماد على الشيفرة المصدرية وملف AndroidManifest لهذا الإصدار.',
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
        'تبقى بياناتك على جهازك إلى أن تحذفها أنت. لا نحتفظ بأي نسخة على خوادمنا، ولا توجد فترة احتفاظ تحددها TECH VISION DZ.',
        'الحذف يبدأ بوضع الملاحظة في سلة المحذوفات (حذف مؤقت)، حيث يمكنك استعادتها. الحذف النهائي يزيلها من قاعدة البيانات، وإفراغ السلة يحذف كل ما فيها. حذف مجلد يترك ملاحظاته دون مجلد، وحذف وسم يفصله عن الملاحظات دون حذفها.',
        'إلغاء تثبيت Notey يحذف مساحة التطبيق الخاصة وكل الملاحظات والمرفقات والإعدادات نهائيًا. احتفظ بنسخة احتياطية قبل إلغاء التثبيت. لا يمكن لـ TECH VISION DZ حذف بياناتك عن بُعد أو استعادتها، لأنها ليست بحوزتها.',
      ],
    },
    {
      id: 'security',
      title: 'أمن البيانات',
      paragraphs: [
        'تُحفظ البيانات داخل العزل الخاص بتطبيقات Android وتستفيد من تشفير الجهاز. لا يستخدم التطبيق طبقة تشفير إضافية خاصة به.',
        'النسخ الاحتياطية التي تصدّرها ملفات ZIP غير مشفّرة، وأمانها يعتمد على المكان الذي تحفظها فيه. ننصح بتشفيرها قبل نقلها خارج الجهاز.',
        'قد يظهر عنوان الملاحظة في نص إشعار التذكير وفي معاينة مبدّل التطبيقات، كما في أي تطبيق أندرويد. لا يمكن لأي تطبيق حماية البيانات على جهاز مخترق أو مفتوح، أو من شخص يستطيع فتح قفل شاشتك.',
      ],
    },
    {
      id: 'children',
      title: 'خصوصية الأطفال',
      paragraphs: [
        'Notey تطبيق عام لا يجمع أي معلومات شخصية من أي مستخدم على أي عمر، ولا يحتوي على حسابات أو إعلانات أو عمليات شراء. وبما أنه لا يجمع بيانات ولا يتصل بالشبكة، فإنه لا يجمع بيانات من الأطفال.',
      ],
    },
    {
      id: 'changes',
      title: 'تحديثات السياسة',
      paragraphs: [
        'قد نحدّث هذه السياسة عند تغيّر التطبيق أو ممارساته. ننشر النسخة المحدّثة على هذه الصفحة مع تاريخ نفاذ جديد، ونحدّث رقم الإصدار المذكور في أعلى الصفحة.',
      ],
    },
    {
      id: 'contact',
      title: 'معلومات التواصل',
      paragraphs: [
        'لأسئلة الخصوصية أو أي استفسار عن هذه السياسة: `privacy@techvisiondz.com`. للتفاصيل الرسمية للإصدار الحالي، راجع صفحة Notey على هذا الموقع.',
      ],
    },
  ],
}

const en: NoteyPrivacyContent = {
  metaTitle: 'Notey Privacy Policy',
  metaDescription:
    'Privacy policy for the Notey 2.0.0 Android app: local data, permissions, backup and restore, third parties, retention and data deletion.',
  title: 'Notey Privacy Policy',
  versionTemplate:
    'Applies to the Notey Android app, version {version} (version code {versionCode}), minimum {minAndroid} / API {minSdk}. Effective date: {date}.',
  tocTitle: 'Contents',
  backLabel: 'Back to the Notey page',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      paragraphs: [
        'This policy applies only to the Notey Android app, package name `com.techvisiondz.notey`, version 2.0.0. The official developer is TECH VISION DZ, and this policy is based on the source code and AndroidManifest of that release.',
        'This policy does not apply to the TECH VISION DZ website, the TECH VISION DZ Android app or the NOOR app; each of those has its own policy.',
      ],
    },
    {
      id: 'collect',
      title: 'Information we collect',
      paragraphs: [
        'Notey collects no personal data and sends none to TECH VISION DZ or anyone else. There is no account, no sign-in and no server, and the app does not ask for your name, email address or phone number.',
        'The app does not declare `android.permission.INTERNET`, so it cannot open a network connection, upload a note or send a report. There are no analytics, advertising, crash-reporting or social SDKs, no advertising identifiers, no behavioural tracking and no Google Play Services dependency.',
      ],
    },
    {
      id: 'local',
      title: 'Information stored locally',
      paragraphs: [
        'All of your data stays in private app storage on your device and cannot be read by another app without root access:',
      ],
      bullets: [
        'Notes, folders, tags, attachments and their metadata in a Room database named `notey_database` under `databases/`.',
        'Attached images and PDF files in `files/attachments/` inside the app sandbox.',
        'The selected theme and language in the preference file `shared_prefs/notey_settings.xml`.',
        'Reminder scheduling in WorkManager, with the reminder time stored in the local database.',
      ],
      after: [
        'The app does not add its own encryption layer to this data. It is protected by Android app isolation and device encryption, and no sensitive credentials are stored in it.',
      ],
    },
    {
      id: 'permissions',
      title: 'Permissions and their purposes',
      paragraphs: [
        'The app declares the following permissions, and each is used only for the purpose listed. Some of them come from the AndroidX WorkManager library that runs reminders:',
      ],
      bullets: [
        '`POST_NOTIFICATIONS`: to show the note reminders you schedule. If you deny it, the reminder is still stored but no notification appears.',
        '`WAKE_LOCK`: to keep the device awake while a scheduled job runs.',
        '`RECEIVE_BOOT_COMPLETED`: to re-register scheduled reminders after a reboot.',
        '`FOREGROUND_SERVICE`: to support long-running WorkManager jobs.',
        '`ACCESS_NETWORK_STATE`: to read connectivity state only; it grants no ability to transmit data.',
      ],
      after: [
        'Notey requests no camera, microphone, location, contacts, messages or broad storage permission. Images and PDFs are chosen through the system picker or the Storage Access Framework, so you decide exactly which files the app receives.',
      ],
    },
    {
      id: 'backup',
      title: 'Backup and restore',
      paragraphs: [
        'Android backup is disabled for this app: the manifest sets `android:allowBackup="false"`, and `data_extraction_rules.xml` excludes every domain from both cloud backup and device-to-device transfer. Android therefore never copies your notes to Google Drive or to a new phone on its own.',
        'The only way to move data is the in-app manual export: a single ZIP file containing `manifest.json`, `data.json` and the attachments. You write it wherever you choose through the system file picker; the app keeps no copy and uploads nothing.',
        'Restoring offers a merge strategy that adds items to your library, or a replace strategy that deletes the current library first. Future reminders are rescheduled after a restore. Backup ZIP files are not encrypted, and a backup written in a newer format than the app supports is rejected rather than partially imported.',
      ],
    },
    {
      id: 'sharing',
      title: 'Data sharing and third parties',
      paragraphs: [
        'Notey shares no data with TECH VISION DZ or any third party, because it collects none and has no network connection. There are no analytics, advertising, cloud storage or external service providers inside the app.',
        'When you open an attachment in another app, Notey shares that file through a non-exported `FileProvider` scoped to `attachments/`, and only with your action. When you export a backup or pick a file, Android system interfaces handle the selection under the system policy.',
      ],
    },
    {
      id: 'retention',
      title: 'Data retention and deletion',
      paragraphs: [
        'Your data stays on your device until you delete it. We keep no copy on our servers, and TECH VISION DZ sets no retention period.',
        'Deletion starts by moving a note to the trash (a soft delete), where it can be restored. Permanent deletion removes it from the database, and emptying the trash deletes everything inside it. Deleting a folder leaves its notes unfiled, and deleting a tag detaches it from notes without deleting them.',
        'Uninstalling Notey permanently removes the private app storage with all notes, attachments and settings. Export a backup before uninstalling. TECH VISION DZ cannot delete or recover your data remotely because it never holds it.',
      ],
    },
    {
      id: 'security',
      title: 'Data security',
      paragraphs: [
        'Data is held inside Android app isolation and benefits from device encryption. The app does not use an additional encryption layer of its own.',
        'The backup ZIP files you export are not encrypted; their safety depends on where you store them. Encrypt them before moving them off the device.',
        'A note title may appear in the reminder notification text and in the app switcher preview, as with any Android app. No app can protect data on a compromised or unlocked device, or from someone who can unlock your screen.',
      ],
    },
    {
      id: 'children',
      title: "Children's privacy",
      paragraphs: [
        'Notey is a general-purpose app that collects no personal information from any user at any age, and it has no accounts, advertising or purchases. Because it collects no data and never connects to the network, it collects no data from children.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      paragraphs: [
        'We may update this policy when the app or its practices change. The updated version is published on this page with a new effective date, and the version shown at the top of the page is updated too.',
      ],
    },
    {
      id: 'contact',
      title: 'Contact information',
      paragraphs: [
        'For privacy questions or any question about this policy: `privacy@techvisiondz.com`. For the official details of the current release, see the Notey page on this site.',
      ],
    },
  ],
}

const fr: NoteyPrivacyContent = {
  metaTitle: 'Politique de confidentialité de Notey',
  metaDescription:
    'Politique de confidentialité de l’application Android Notey 2.0.0 : données locales, permissions, sauvegarde et restauration, tiers, conservation et suppression.',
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
        'Cette politique s’applique uniquement à l’application Android Notey, package `com.techvisiondz.notey`, version 2.0.0. Le développeur officiel est TECH VISION DZ, et cette politique repose sur le code source et le manifeste Android de cette version.',
        'Elle ne s’applique ni au site TECH VISION DZ, ni à l’application Android TECH VISION DZ, ni à l’application NOOR ; chacun possède sa propre politique.',
      ],
    },
    {
      id: 'collect',
      title: 'Informations que nous collectons',
      paragraphs: [
        'Notey ne collecte aucune donnée personnelle et n’en envoie à TECH VISION DZ ni à personne. Il n’y a ni compte, ni connexion, ni serveur, et l’application ne demande ni nom, ni adresse e-mail, ni numéro de téléphone.',
        'L’application ne déclare pas `android.permission.INTERNET` : elle ne peut donc pas ouvrir de connexion, envoyer une note ou transmettre un rapport. Aucun SDK d’analyse, de publicité, de rapport de plantage ou de réseau social, aucun identifiant publicitaire, aucun suivi comportemental et aucune dépendance aux services Google Play.',
      ],
    },
    {
      id: 'local',
      title: 'Informations stockées localement',
      paragraphs: [
        'Toutes vos données restent dans le stockage privé de l’application et ne peuvent pas être lues par une autre application sans accès root :',
      ],
      bullets: [
        'Notes, dossiers, étiquettes, pièces jointes et métadonnées dans une base Room nommée `notey_database`, sous `databases/`.',
        'Images et PDF joints dans `files/attachments/`, à l’intérieur du bac à sable de l’application.',
        'Thème et langue choisis dans le fichier de préférences `shared_prefs/notey_settings.xml`.',
        'Planification des rappels dans WorkManager, l’heure du rappel étant stockée dans la base locale.',
      ],
      after: [
        'L’application n’ajoute pas sa propre couche de chiffrement : les données sont protégées par l’isolation des applications Android et le chiffrement de l’appareil, et aucun identifiant sensible n’y est stocké.',
      ],
    },
    {
      id: 'permissions',
      title: 'Permissions et finalités',
      paragraphs: [
        'L’application déclare les permissions suivantes, chacune utilisée uniquement pour la finalité indiquée. Certaines proviennent de la bibliothèque AndroidX WorkManager qui exécute les rappels :',
      ],
      bullets: [
        '`POST_NOTIFICATIONS` : afficher les rappels de notes que vous planifiez. Si vous la refusez, le rappel reste stocké mais aucune notification n’apparaît.',
        '`WAKE_LOCK` : garder l’appareil éveillé pendant l’exécution d’une tâche planifiée.',
        '`RECEIVE_BOOT_COMPLETED` : réenregistrer les rappels planifiés après un redémarrage.',
        '`FOREGROUND_SERVICE` : prendre en charge les tâches WorkManager longues.',
        '`ACCESS_NETWORK_STATE` : lire l’état de la connexion uniquement ; aucune capacité de transmission.',
      ],
      after: [
        'Notey ne demande ni caméra, ni microphone, ni localisation, ni contacts, ni messages, ni accès large au stockage. Les images et PDF sont choisis avec le sélecteur du système ou le Storage Access Framework : vous décidez quels fichiers l’application reçoit.',
      ],
    },
    {
      id: 'backup',
      title: 'Sauvegarde et restauration',
      paragraphs: [
        'La sauvegarde Android est désactivée : le manifeste définit `android:allowBackup="false"` et `data_extraction_rules.xml` exclut tous les domaines de la sauvegarde cloud et du transfert entre appareils. Android ne copie donc jamais vos notes vers Google Drive ou un nouveau téléphone.',
        'Le seul moyen de transférer les données est l’export manuel intégré : un unique fichier ZIP contenant `manifest.json`, `data.json` et les pièces jointes. Vous l’enregistrez où vous voulez avec le sélecteur du système ; l’application ne garde aucune copie et ne téléverse rien.',
        'La restauration propose une fusion qui ajoute les éléments à votre bibliothèque, ou un remplacement qui efface d’abord la bibliothèque actuelle. Les rappels futurs sont replanifiés. Les fichiers ZIP ne sont pas chiffrés et une sauvegarde d’un format plus récent est refusée plutôt qu’importée partiellement.',
      ],
    },
    {
      id: 'sharing',
      title: 'Partage des données et tiers',
      paragraphs: [
        'Notey ne partage aucune donnée avec TECH VISION DZ ni avec un tiers, car elle n’en collecte aucune et n’a pas de connexion réseau. Aucun service d’analyse, de publicité, de stockage cloud ou prestataire externe n’est intégré.',
        'Lorsque vous ouvrez une pièce jointe dans une autre application, Notey la partage via un `FileProvider` non exporté limité à `attachments/`, et uniquement à votre demande. Lors d’un export ou d’un choix de fichier, les interfaces du système Android gèrent la sélection selon la politique du système.',
      ],
    },
    {
      id: 'retention',
      title: 'Conservation et suppression',
      paragraphs: [
        'Vos données restent sur votre appareil jusqu’à ce que vous les supprimiez. Nous n’en conservons aucune copie sur nos serveurs et TECH VISION DZ ne fixe aucune durée de conservation.',
        'La suppression commence par la mise à la corbeille (suppression douce), d’où la note peut être restaurée. La suppression définitive l’efface de la base, et vider la corbeille supprime tout son contenu. Supprimer un dossier laisse ses notes sans dossier, et supprimer une étiquette la détache des notes sans les supprimer.',
        'La désinstallation de Notey efface définitivement le stockage privé avec toutes les notes, pièces jointes et réglages. Exportez une sauvegarde avant. TECH VISION DZ ne peut ni supprimer ni récupérer vos données à distance, car elle ne les détient jamais.',
      ],
    },
    {
      id: 'security',
      title: 'Sécurité des données',
      paragraphs: [
        'Les données restent dans l’isolation applicative Android et bénéficient du chiffrement de l’appareil. L’application n’ajoute pas de couche de chiffrement propre.',
        'Les fichiers ZIP que vous exportez ne sont pas chiffrés ; leur sécurité dépend de l’endroit où vous les conservez. Chiffrez-les avant de les déplacer hors de l’appareil.',
        'Le titre d’une note peut apparaître dans le texte d’un rappel et dans l’aperçu du sélecteur d’applications, comme dans toute application Android. Aucune application ne peut protéger les données sur un appareil compromis ou déverrouillé, ni contre une personne qui peut déverrouiller votre écran.',
      ],
    },
    {
      id: 'children',
      title: 'Confidentialité des enfants',
      paragraphs: [
        'Notey est une application grand public qui ne collecte aucune information personnelle, quel que soit l’âge de l’utilisateur, et ne propose ni compte, ni publicité, ni achat. Comme elle ne collecte rien et ne se connecte jamais au réseau, elle ne collecte aucune donnée auprès des enfants.',
      ],
    },
    {
      id: 'changes',
      title: 'Modifications de cette politique',
      paragraphs: [
        'Nous pouvons mettre à jour cette politique lorsque l’application ou ses pratiques changent. La version mise à jour est publiée sur cette page avec une nouvelle date d’entrée en vigueur, et la version indiquée en haut de page est actualisée.',
      ],
    },
    {
      id: 'contact',
      title: 'Coordonnées',
      paragraphs: [
        'Pour les questions de confidentialité ou toute question sur cette politique : `privacy@techvisiondz.com`. Pour les détails officiels de la version actuelle, consultez la page Notey de ce site.',
      ],
    },
  ],
}

const ru: NoteyPrivacyContent = {
  metaTitle: 'Политика конфиденциальности Notey',
  metaDescription:
    'Политика конфиденциальности приложения Notey 2.0.0 для Android: локальные данные, разрешения, резервное копирование и восстановление, третьи стороны, хранение и удаление.',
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
        'Эта политика относится только к приложению Notey для Android, пакет `com.techvisiondz.notey`, версия 2.0.0. Официальный разработчик — TECH VISION DZ, политика составлена по исходному коду и AndroidManifest этой версии.',
        'Она не относится к сайту TECH VISION DZ, приложению TECH VISION DZ для Android или приложению NOOR: у каждого из них своя политика.',
      ],
    },
    {
      id: 'collect',
      title: 'Какие данные мы собираем',
      paragraphs: [
        'Notey не собирает персональные данные и не отправляет их TECH VISION DZ или кому-либо ещё. В приложении нет аккаунта, входа и сервера, оно не запрашивает имя, адрес почты или номер телефона.',
        'Приложение не объявляет `android.permission.INTERNET`, поэтому не может открыть сетевое соединение, загрузить заметку или отправить отчёт. Нет SDK аналитики, рекламы, отчётов о сбоях и социальных сетей, нет рекламных идентификаторов, поведенческого отслеживания и зависимости от сервисов Google Play.',
      ],
    },
    {
      id: 'local',
      title: 'Данные, хранящиеся локально',
      paragraphs: [
        'Все ваши данные находятся в приватном хранилище приложения и недоступны другим приложениям без root-доступа:',
      ],
      bullets: [
        'Заметки, папки, теги, вложения и метаданные в базе Room `notey_database` в папке `databases/`.',
        'Изображения и PDF во вложениях в `files/attachments/` внутри песочницы приложения.',
        'Выбранная тема и язык в файле настроек `shared_prefs/notey_settings.xml`.',
        'Планирование напоминаний в WorkManager; время напоминания хранится в локальной базе.',
      ],
      after: [
        'Приложение не добавляет собственный слой шифрования: данные защищены изоляцией приложений Android и шифрованием устройства, чувствительные учётные данные в них не хранятся.',
      ],
    },
    {
      id: 'permissions',
      title: 'Разрешения и их назначение',
      paragraphs: [
        'Приложение объявляет следующие разрешения, и каждое используется только по указанному назначению. Часть из них добавляет библиотека AndroidX WorkManager, которая выполняет напоминания:',
      ],
      bullets: [
        '`POST_NOTIFICATIONS`: показывать напоминания, которые вы планируете. Если запретить, напоминание сохранится, но уведомление не появится.',
        '`WAKE_LOCK`: не давать устройству засыпать во время запланированной задачи.',
        '`RECEIVE_BOOT_COMPLETED`: заново регистрировать напоминания после перезагрузки.',
        '`FOREGROUND_SERVICE`: поддерживать длительные задачи WorkManager.',
        '`ACCESS_NETWORK_STATE`: только читать состояние подключения; передавать данные не позволяет.',
      ],
      after: [
        'Notey не запрашивает камеру, микрофон, геолокацию, контакты, сообщения или широкий доступ к хранилищу. Изображения и PDF выбираются через системный селектор или Storage Access Framework, поэтому вы сами решаете, какие файлы получит приложение.',
      ],
    },
    {
      id: 'backup',
      title: 'Резервное копирование и восстановление',
      paragraphs: [
        'Резервное копирование Android для приложения отключено: в манифесте указано `android:allowBackup="false"`, а `data_extraction_rules.xml` исключает все домены из облачной копии и переноса между устройствами. Android не копирует заметки в Google Drive или на новый телефон.',
        'Единственный способ переноса — ручной экспорт в приложении: один ZIP-файл с `manifest.json`, `data.json` и вложениями. Вы сохраняете его куда хотите через системный выбор файлов; приложение не хранит копию и ничего не загружает.',
        'При восстановлении доступно объединение, добавляющее элементы в библиотеку, или замена, которая сначала удаляет текущую библиотеку. Будущие напоминания планируются заново. ZIP-файлы не зашифрованы, а копия более нового формата отклоняется, а не импортируется частично.',
      ],
    },
    {
      id: 'sharing',
      title: 'Передача данных и третьи стороны',
      paragraphs: [
        'Notey не передаёт данные TECH VISION DZ или третьим сторонам, потому что не собирает их и не имеет сетевого подключения. В приложении нет сервисов аналитики, рекламы, облачного хранения и внешних поставщиков.',
        'Когда вы открываете вложение в другом приложении, Notey передаёт файл через неэкспортируемый `FileProvider`, ограниченный папкой `attachments/`, и только по вашему действию. При экспорте или выборе файла подбор выполняют системные интерфейсы Android по правилам системы.',
      ],
    },
    {
      id: 'retention',
      title: 'Хранение и удаление данных',
      paragraphs: [
        'Данные остаются на устройстве, пока вы их не удалите. Мы не храним копии на своих серверах, и TECH VISION DZ не устанавливает срок хранения.',
        'Удаление начинается с перемещения заметки в корзину (мягкое удаление), откуда её можно восстановить. Окончательное удаление убирает её из базы, а очистка корзины удаляет всё её содержимое. Удаление папки оставляет заметки без папки, а удаление тега отвязывает его от заметок, не удаляя их.',
        'Удаление Notey окончательно стирает приватное хранилище со всеми заметками, вложениями и настройками. Перед удалением сделайте резервную копию. TECH VISION DZ не может удалить или восстановить ваши данные удалённо, потому что никогда их не хранит.',
      ],
    },
    {
      id: 'security',
      title: 'Безопасность данных',
      paragraphs: [
        'Данные находятся внутри изоляции приложений Android и защищены шифрованием устройства. Приложение не использует собственный дополнительный слой шифрования.',
        'Экспортированные ZIP-файлы не зашифрованы, их безопасность зависит от места хранения. Зашифруйте их перед переносом с устройства.',
        'Название заметки может появиться в тексте напоминания и в предпросмотре переключателя приложений, как в любом приложении Android. Ни одно приложение не защитит данные на скомпрометированном или разблокированном устройстве и от того, кто может разблокировать экран.',
      ],
    },
    {
      id: 'children',
      title: 'Конфиденциальность детей',
      paragraphs: [
        'Notey — приложение общего назначения, которое не собирает персональные данные пользователей любого возраста и не имеет аккаунтов, рекламы и покупок. Поскольку оно ничего не собирает и не подключается к сети, оно не собирает данные детей.',
      ],
    },
    {
      id: 'changes',
      title: 'Изменения политики',
      paragraphs: [
        'Мы можем обновлять политику при изменении приложения или его практик. Обновлённая версия публикуется на этой странице с новой датой вступления в силу, а версия в верхней части страницы обновляется.',
      ],
    },
    {
      id: 'contact',
      title: 'Контакты',
      paragraphs: [
        'По вопросам конфиденциальности и этой политики: `privacy@techvisiondz.com`. Официальные сведения о текущей версии — на странице Notey этого сайта.',
      ],
    },
  ],
}

export const noteyPrivacyCopy: Record<NoteyLanguage, NoteyPrivacyContent> = {
  ar,
  en,
  fr,
  ru,
}
