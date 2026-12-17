// French and Russian translations for the two Android privacy policies.
// Arabic and English live in their page components; these arrays add the two
// remaining supported languages and mirror the same provisions section by
// section.

export interface PolicyTextSection {
  id: string
  title: string
  paragraphs: string[]
  bullets?: string[]
  after?: string[]
}

export const appPrivacyFr: PolicyTextSection[] = [
  {
    id: 'scope',
    title: "Champ d'application",
    paragraphs: [
      "Cette politique s'applique uniquement à l'application Android TECH VISION DZ (nom de package, version, code de version et version minimale indiqués en haut de la page). Le développeur officiel est TECH VISION DZ, et cette politique a été préparée à partir du code source de cette version.",
      "L'application est en lecture seule : elle n'a ni compte ni connexion, ne demande jamais de mot de passe et ne crée aucune session utilisateur. Cette politique ne s'applique pas au site TECH VISION DZ, qui conserve les comptes utilisateurs et possède sa propre politique de confidentialité, ni à aucun autre produit ou application. Les pratiques peuvent évoluer dans les versions suivantes, et nous mettrons cette page à jour si nécessaire.",
    ],
  },
  {
    id: 'device',
    title: 'Données stockées sur votre appareil',
    paragraphs: [
      "Une partie de l'application fonctionne localement sans transmettre de données supplémentaires. L'application stocke les éléments suivants dans son espace privé :",
    ],
    bullets: [
      "Les réglages d'apparence et de langue dans le fichier SharedPreferences techvision_settings_prefs : thème (clair, sombre ou système) et langue de l'interface (arabe, anglais, français ou russe).",
      "Les préférences de notification : commutateur principal, canaux actualités, annonces et alertes urgentes, et indication que l'autorisation a déjà été demandée.",
    ],
    after: [
      "L'application ne stocke aucune session de connexion, aucune donnée de compte et aucun mot de passe. La bibliothèque Firebase Cloud Messaging gère le jeton d'enregistrement de l'installation dans son propre stockage ; l'application ne l'affiche pas et ne l'envoie pas à nos serveurs.",
      "L'application ne conserve aucune copie permanente des articles dans une base locale et aucun historique des pages ou articles ouverts. La sauvegarde Android et le transfert entre appareils sont désactivés : les données de l'application ne sont pas copiées par le cloud ni lors d'un changement de téléphone.",
    ],
  },
  {
    id: 'our-services',
    title: 'Données envoyées aux services TECH VISION DZ',
    paragraphs: [
      "Vous pouvez consulter les articles publiés, rechercher et parcourir les catégories, auteurs et étiquettes sans compte. Les requêtes de contenu, en lecture seule, sont envoyées au projet Supabase de TECH VISION DZ via PostgREST, avec la requête elle-même et les critères de recherche ou de filtre choisis. Les serveurs reçoivent nécessairement des données techniques, comme l'adresse IP et l'heure de la requête.",
      "Les images des articles et les médias pris en charge sont chargés depuis le stockage public du projet (Supabase Storage) par des URL HTTPS.",
      "L'application n'utilise que la clé publique (anon/publishable), n'inclut jamais la clé secrète de service, ne crée aucune session d'authentification et n'effectue aucune écriture propre à l'utilisateur dans la base. Elle ne contient ni comptes, ni profils, ni avatars, ni demandes de suppression de compte, ni articles enregistrés ou favoris, ni commentaires, mentions J'aime, sondages, votes ou autre interaction sociale.",
      "Nous ne vendons pas vos données personnelles, ne les utilisons pas pour la publicité et ne créons pas de profils publicitaires.",
    ],
  },
  {
    id: 'third-parties',
    title: 'Tiers',
    paragraphs: [
      "L'application utilise un seul service tiers pour les notifications : Firebase Cloud Messaging de Google. Si vous autorisez les notifications, l'application obtient un jeton d'enregistrement pour cette installation et s'abonne au sujet FCM public news, afin qu'un message atteigne tous les abonnés. Le jeton reste sur votre appareil et n'est envoyé à aucun serveur TECH VISION DZ. Firebase et Google reçoivent le jeton et les données de livraison dans le cadre du service de messagerie et les traitent selon leurs propres politiques.",
      "Les images des articles sont chargées par la bibliothèque Coil depuis les URL HTTPS du stockage du projet. Les liens vidéo et les téléchargements de logiciels s'ouvrent dans votre navigateur ou une application adaptée, hors de l'application. L'application ouvre aussi les liens externes et les articles publiés sur techvisiondz.com/article/ ; les articles s'ouvrent dans l'application, qui ne garde aucun historique.",
      "Lorsque vous ouvrez un lien externe, le site ou l'application de destination reçoit des données techniques, comme l'adresse IP et l'heure de la requête, selon ses propres politiques. Nous ne contrôlons ni ses journaux ni ses durées de conservation, et cette politique ne définit pas ce qu'il collecte de son côté. Cela vaut aussi pour le téléchargement de l'APK depuis la page officielle des versions sur GitHub.",
      "Le code source de cette version ne contient aucun SDK d'analyse, de publicité, de rapport de plantage ou de réseau social, et nous n'utilisons aucun service de suivi dans l'application.",
    ],
  },
  {
    id: 'permissions',
    title: 'Autorisations',
    paragraphs: ["Le manifeste de l'application déclare les autorisations suivantes :"],
    bullets: [
      "android.permission.INTERNET : autorisation normale accordée par le système, utilisée pour joindre le backend Supabase de TECH VISION DZ et charger les articles et les images.",
      "android.permission.POST_NOTIFICATIONS : autorisation de notification sur Android 13 et versions ultérieures. Elle est demandée au besoin ; aucune notification n'apparaît sans votre accord, et vous pouvez la retirer dans Android à tout moment.",
      "android.permission.ACCESS_NETWORK_STATE : permet à l'application de connaître l'état de la connexion réseau au besoin, par exemple pour vérifier la connectivité avant de charger du contenu ou de recevoir des notifications.",
      "android.permission.WAKE_LOCK : permet à l'application de garder l'appareil éveillé brièvement pendant un traitement en arrière-plan, par exemple pour gérer une notification entrante ou terminer un téléchargement.",
    ],
    after: [
      "La bibliothèque Firebase Cloud Messaging exige ces deux dernières autorisations pour que les notifications fonctionnent. Aucune ne collecte ni ne transmet de données personnelles par elle-même.",
      "L'application ne déclare pas l'autorisation d'installation de paquets et ne contient ni installateur d'APK intégré ni mécanisme de mise à jour automatique d'APK. Vous obtenez les mises à jour officielles de l'APK depuis les sources officielles et vous les installez vous-même via Android.",
      "L'application ne déclare aucune autorisation de localisation, caméra, microphone, contacts, messages ou stockage externe, et n'accède ni à vos fichiers ni à vos photos.",
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications',
    paragraphs: [
      "Les notifications sont facultatives. Au premier lancement, la bibliothèque Firebase enregistre cette installation auprès de Google et reçoit un jeton propre à l'appareil, et l'application s'abonne au sujet FCM public news. Le jeton n'est envoyé à aucun serveur TECH VISION DZ ; Firebase et Google le reçoivent pour acheminer les messages. Google traite ces données selon sa propre politique de confidentialité : https://policies.google.com/privacy.",
      "Sur Android 13 et versions ultérieures, l'application demande une fois l'autorisation de notification, et elle fonctionne pleinement si vous la refusez. Elle crée trois canaux Android locaux : actualités et articles, annonces et mises à jour de l'application, et alertes technologiques urgentes. Vous pouvez désactiver le commutateur principal ou un canal depuis l'écran de l'application ou Android, et l'application continue de fonctionner sans eux.",
      "Les notifications ne contiennent aucune donnée sur votre comportement dans l'application ; elles affichent un titre et un texte, et un appui ouvre l'article ou l'écran concerné. L'application ne conserve pas le contenu des notifications.",
    ],
  },
  {
    id: 'security',
    title: 'Sécurité et protections techniques',
    paragraphs: [
      "Toutes les communications réseau utilisent HTTPS uniquement, et l'application bloque les connexions en clair non chiffrées. Elle lit le contenu public directement depuis le projet Supabase de TECH VISION DZ, ne contient que la clé publique (anon/publishable) et n'inclut jamais la clé secrète de service. Elle ne crée aucune session de connexion et n'écrit aucune donnée dans la base.",
      "Nous prenons des mesures raisonnables pour protéger les données, mais aucun système ne garantit une sécurité absolue. N'installez pas de versions modifiées de l'application et vérifiez l'empreinte SHA-256 publiée avant l'installation.",
    ],
  },
  {
    id: 'updates',
    title: "Mises à jour de l'application",
    paragraphs: [
      "Le centre de mises à jour interne et le centre de thèmes ont été définitivement retirés, et l'application ne contient plus de système de mise à jour automatique ni de boutique de thèmes. Les versions officielles sont publiées manuellement sur la page officielle des versions GitHub, et vous téléchargez et installez l'APK vous-même.",
      "Cette version ne vérifie pas les mises à jour, ne télécharge aucun APK et n'installe jamais de mise à jour automatiquement ou silencieusement. Avant l'installation, vérifiez le nom du package et l'empreinte SHA-256 publiés sur la page de l'application.",
    ],
  },
  {
    id: 'retention',
    title: 'Conservation et suppression',
    paragraphs: [
      "Les données locales restent sur votre appareil jusqu'à ce que vous effaciez les données de l'application ou la désinstalliez. Android peut supprimer des fichiers temporaires ou le cache à tout moment. Comme la sauvegarde est désactivée, Android ne conserve aucune copie des données de l'application.",
      "L'application ne crée aucun compte et ne stocke aucune donnée personnelle sur nos serveurs : il n'y a donc aucune donnée de compte d'application à supprimer. Un compte du site TECH VISION DZ est distinct de l'application et peut être géré ou supprimé sur le site selon la politique de confidentialité du site. Pour effacer toutes les données locales, effacez les données de l'application ou désinstallez-la.",
    ],
  },
  {
    id: 'choices',
    title: 'Vos choix',
    paragraphs: [],
    bullets: [
      "Utiliser l'application directement : elle ne demande ni compte ni connexion.",
      "Désactiver les notifications ou un canal dans l'application ou Android.",
      "Changer la langue ou le thème dans les réglages de l'application à tout moment.",
      "Effacer les données de l'application ou la désinstaller pour supprimer les données locales.",
      "Éviter d'ouvrir des liens externes si vous ne voulez pas partager de données de requête avec eux.",
      "Consulter la politique de confidentialité de Google pour savoir comment Firebase traite les données de notification.",
      "Pour toute question de confidentialité, écrivez à privacy@techvisiondz.com.",
    ],
  },
  {
    id: 'changes',
    title: 'Modifications de cette politique',
    paragraphs: [
      "Nous pouvons mettre à jour cette politique lorsque l'application ou nos pratiques changent. La version mise à jour est publiée sur cette page avec sa date de mise à jour. Dernière mise à jour : 15 décembre 2026.",
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    paragraphs: [
      "Pour les questions de confidentialité ou au sujet de cette politique : privacy@techvisiondz.com. Pour les détails officiels de la version actuelle, consultez la page de l'application.",
    ],
  },
]

export const appPrivacyRu: PolicyTextSection[] = [
  {
    id: 'scope',
    title: 'Область действия',
    paragraphs: [
      'Эта политика относится только к приложению TECH VISION DZ для Android (имя пакета, версия, код версии и минимальная версия указаны вверху страницы). Официальный разработчик — TECH VISION DZ, политика составлена по исходному коду этой версии.',
      'Приложение работает только на чтение: в нём нет аккаунтов и входа, оно никогда не запрашивает пароль и не создаёт сессию пользователя. Она не относится к сайту TECH VISION DZ, который сохраняет аккаунты пользователей и имеет свою политику конфиденциальности, и к другим продуктам или приложениям. Практики могут меняться в следующих версиях, и мы обновим эту страницу при необходимости.',
    ],
  },
  {
    id: 'device',
    title: 'Данные на устройстве',
    paragraphs: [
      'Часть приложения работает локально и не передаёт дополнительные данные. Приложение хранит следующее в приватном хранилище:',
    ],
    bullets: [
      'Настройки оформления и языка в файле SharedPreferences techvision_settings_prefs: тема (светлая, тёмная или системная) и язык интерфейса (арабский, английский, французский или русский).',
      'Параметры уведомлений: главный переключатель, каналы новостей, объявлений и срочных оповещений, а также признак запроса разрешения.',
    ],
    after: [
      'Приложение не хранит сессию входа, данные аккаунта и пароль. Библиотека Firebase Cloud Messaging управляет регистрационным токеном установки в своём хранилище; приложение не показывает его и не отправляет на наши серверы.',
      'Приложение не хранит постоянную копию статей в локальной базе и историю открытых страниц или статей. Резервное копирование Android и перенос между устройствами отключены: данные приложения не копируются в облако и на новый телефон.',
    ],
  },
  {
    id: 'our-services',
    title: 'Данные, отправляемые сервисам TECH VISION DZ',
    paragraphs: [
      'Вы можете просматривать опубликованные статьи, искать и открывать категории, авторов и теги без аккаунта. Запросы только на чтение отправляются в проект Supabase TECH VISION DZ через PostgREST, включая сам запрос и выбранные критерии поиска или фильтра. Серверы получают технические данные, например IP-адрес и время запроса.',
      'Изображения статей и поддерживаемые медиа загружаются из публичного хранилища проекта (Supabase Storage) по HTTPS-ссылкам.',
      'Приложение использует только публичный ключ (anon/publishable), никогда не включает секретный служебный ключ, не создаёт сессию аутентификации и не выполняет пользовательских операций записи в базу. В приложении нет аккаунтов, профилей, аватаров и запросов на удаление аккаунта, нет сохранённых статей и закладок, а также комментариев, лайков, опросов, голосований и других социальных взаимодействий.',
      'Мы не продаём персональные данные, не используем их для рекламы и не создаём рекламные профили.',
    ],
  },
  {
    id: 'third-parties',
    title: 'Третьи стороны',
    paragraphs: [
      'Для уведомлений используется один сторонний сервис: Firebase Cloud Messaging от Google. Если вы разрешите уведомления, приложение получает регистрационный токен этой установки и подписывается на публичный топик FCM news, чтобы одно сообщение доходило до всех подписчиков. Токен остаётся на устройстве и не отправляется ни на один сервер TECH VISION DZ. Firebase и Google получают токен и данные доставки в рамках службы сообщений и обрабатывают их по своим политикам.',
      'Изображения статей загружаются библиотекой Coil по HTTPS-ссылкам хранилища проекта. Ссылки на видео и загрузки программ открываются в браузере или подходящем приложении вне приложения. Приложение также открывает внешние ссылки и статьи на techvisiondz.com/article/; статьи открываются внутри приложения, которое не ведёт историю.',
      'При открытии внешней ссылки сайт или приложение получает технические данные, например IP-адрес и время запроса, по своим политикам. Мы не контролируем их журналы и сроки хранения, и эта политика не определяет, что они собирают самостоятельно. Это относится и к загрузке APK со страницы официальных версий на GitHub.',
      'Исходный код этой версии не содержит SDK аналитики, рекламы, отчётов о сбоях и социальных сетей, и мы не используем отслеживание внутри приложения.',
    ],
  },
  {
    id: 'permissions',
    title: 'Разрешения',
    paragraphs: ['Манифест приложения объявляет следующие разрешения:'],
    bullets: [
      'android.permission.INTERNET: обычное разрешение системы для подключения к серверу Supabase TECH VISION DZ и загрузки статей и изображений.',
      'android.permission.POST_NOTIFICATIONS: разрешение на уведомления в Android 13 и новее. Оно запрашивается при необходимости; без согласия уведомления не показываются, и его можно отозвать в настройках Android.',
      'android.permission.ACCESS_NETWORK_STATE: позволяет приложению знать состояние сетевого подключения при необходимости, например проверять доступность сети перед загрузкой контента или получением уведомлений.',
      'android.permission.WAKE_LOCK: позволяет приложению кратковременно удерживать устройство в активном состоянии во время фоновой работы, например при обработке входящего уведомления или завершении загрузки.',
    ],
    after: [
      'Библиотека Firebase Cloud Messaging требует эти два последних разрешения для работы уведомлений. Ни одно из них само по себе не собирает и не передаёт персональную информацию.',
      'Приложение не объявляет разрешение на установку пакетов и не содержит встроенного установщика APK или механизма автоматического обновления APK. Вы получаете официальные обновления APK из официальных источников и устанавливаете их сами через Android.',
      'Приложение не объявляет разрешения на геолокацию, камеру, микрофон, контакты, сообщения или внешнее хранилище и не получает доступ к файлам и фотографиям.',
    ],
  },
  {
    id: 'notifications',
    title: 'Уведомления',
    paragraphs: [
      'Уведомления необязательны. При первом запуске библиотека Firebase регистрирует установку у Google и получает токен, связанный с устройством, а приложение подписывается на публичный топик FCM news. Токен не отправляется ни на один сервер TECH VISION DZ; Firebase и Google получают его для доставки сообщений. Google обрабатывает эти данные по своей политике конфиденциальности: https://policies.google.com/privacy.',
      'В Android 13 и новее приложение один раз запрашивает разрешение на уведомления и полностью работает, если вы откажете. Оно создаёт три локальных канала Android: новости и статьи, объявления и обновления приложения, срочные технические оповещения. Главный переключатель и любой канал можно отключить в приложении или Android, и приложение продолжит работать.',
      'Уведомления не содержат данных о вашем поведении в приложении; они показывают заголовок и текст, а нажатие открывает связанную статью или экран. Приложение не хранит содержимое уведомлений.',
    ],
  },
  {
    id: 'security',
    title: 'Безопасность и технические меры',
    paragraphs: [
      'Все сетевые соединения используют только HTTPS, незашифрованные соединения блокируются. Приложение читает публичный контент напрямую из проекта Supabase TECH VISION DZ, содержит только публичный ключ (anon/publishable) и никогда не включает секретный служебный ключ. Оно не создаёт сессию входа и не записывает данные в базу.',
      'Мы принимаем разумные меры защиты, но ни одна система не гарантирует абсолютную безопасность. Не устанавливайте изменённые сборки приложения и проверяйте опубликованный отпечаток SHA-256 перед установкой.',
    ],
  },
  {
    id: 'updates',
    title: 'Обновления приложения',
    paragraphs: [
      'Встроенный центр обновлений и центр тем окончательно удалены; автоматического обновления и магазина тем больше нет. Официальные версии публикуются вручную на странице версий GitHub, и вы сами скачиваете и устанавливаете APK.',
      'Эта версия не проверяет обновления, не скачивает APK и никогда не устанавливает обновления автоматически или тихо. Перед установкой проверьте имя пакета и отпечаток SHA-256 на странице приложения.',
    ],
  },
  {
    id: 'retention',
    title: 'Хранение и удаление',
    paragraphs: [
      'Локальные данные остаются на устройстве, пока вы не очистите данные приложения или не удалите его. Android может удалить временные файлы или кэш в любое время. Поскольку резервное копирование отключено, Android не хранит копию данных приложения.',
      'Приложение не создаёт аккаунт и не хранит персональные данные на наших серверах, поэтому данных аккаунта приложения для удаления нет. Аккаунт сайта TECH VISION DZ отделён от приложения, и им можно управлять или удалить его на сайте по политике конфиденциальности сайта. Чтобы стереть все локальные данные, очистите данные приложения или удалите его.',
    ],
  },
  {
    id: 'choices',
    title: 'Ваши возможности',
    paragraphs: [],
    bullets: [
      'Пользоваться приложением сразу: аккаунт и вход не нужны.',
      'Отключить уведомления или отдельный канал в приложении или Android.',
      'Изменить язык или тему в настройках приложения в любое время.',
      'Очистить данные приложения или удалить его, чтобы стереть локальные данные.',
      'Не открывать внешние ссылки, если не хотите передавать им данные запроса.',
      'Прочитать политику конфиденциальности Google, чтобы узнать, как Firebase обрабатывает данные уведомлений.',
      'По вопросам конфиденциальности напишите на privacy@techvisiondz.com.',
    ],
  },
  {
    id: 'changes',
    title: 'Изменения политики',
    paragraphs: [
      'Мы можем обновлять политику при изменении приложения или практик. Обновлённая версия публикуется на этой странице с датой обновления. Последнее обновление: 15 декабря 2026 года.',
    ],
  },
  {
    id: 'contact',
    title: 'Контакты',
    paragraphs: [
      'По вопросам конфиденциальности и об этой политике: privacy@techvisiondz.com. Официальные сведения о текущей версии — на странице приложения.',
    ],
  },
]

export const noorPrivacyFr: PolicyTextSection[] = [
  {
    id: 'scope',
    title: 'Introduction et champ',
    paragraphs: [
      "Cette politique s'applique uniquement à l'application Android NOOR (package dz.techvision.noor, version et code indiqués en haut de la page). Le développeur officiel est TECH VISION DZ, et cette politique repose sur le code source et le manifeste Android de cette version. Date d'entrée en vigueur : 7 décembre 2026.",
      "Elle ne s'applique pas au site TECH VISION DZ, qui a sa propre politique, ni à l'application TECH VISION DZ ni à aucun autre produit. Les pratiques peuvent évoluer, et nous mettrons cette page à jour si nécessaire.",
    ],
  },
  {
    id: 'not-requested',
    title: "Données que l'application ne demande pas",
    paragraphs: [
      "NOOR ne comporte ni système de compte ni connexion, et ne demande ni nom, ni e-mail, ni numéro de téléphone, ni date de naissance. Cette version ne contient aucun SDK d'analyse, de publicité, de rapport de plantage ou de réseau social, ni aucun service de suivi.",
      "L'application ne demande pas les autorisations de caméra, microphone, contacts, messages ou stockage externe, et n'accède ni à vos photos ni à vos fichiers. Elle n'utilise pas Google Sign-In, ne demande aucune autorisation OAuth Google, n'accède pas à Gmail et ne crée pas de sauvegarde Google Drive.",
      "Cela ne signifie pas que les fournisseurs ci-dessous ne reçoivent aucune donnée technique sur les requêtes qu'ils traitent lorsque certaines fonctions sont utilisées, comme décrit dans les sections concernées.",
    ],
  },
  {
    id: 'local-data',
    title: 'Données stockées localement',
    paragraphs: ["NOOR stocke les données suivantes uniquement sur votre appareil, dans l'espace privé de l'application :"],
    bullets: [
      "Les réglages dans le fichier DataStore noor_settings : langue, thème, état de l'accueil, méthode de calcul des prières, école Asr, mode de localisation, coordonnées manuelles, interrupteur des notifications, rappels de prière et interrupteurs d'Adhan par prière.",
      "Les réglages de récitation dans le fichier DataStore noor_quran_audio : récitateur, répétition de la sourate, et position de reprise (sourate, verset, temps).",
      "Les signets du Coran et la progression de lecture dans la base quran_user_state.db.",
      "Les compteurs d'Athkar et la session de Tasbih dans la base noor_practice_state.db.",
      "Le texte du Coran dans quran_reader.db, créé à partir d'une copie intégrée à l'application et utilisable hors ligne.",
      "Un cache des horaires de prière dans noor.db, indexé par un hachage SHA-256 de la date, du lieu, de la méthode et de l'école ; les coordonnées brutes n'y sont pas stockées en clair, et les entrées sont supprimées après 30 jours.",
    ],
    after: [
      "L'application n'ajoute pas de couche de chiffrement propre : les données sont protégées par l'isolation applicative Android et le chiffrement de l'appareil, et aucun identifiant sensible n'est stocké.",
    ],
  },
  {
    id: 'location',
    title: 'Localisation',
    paragraphs: [
      "La localisation automatique est facultative. L'application n'accède pas à votre position avant l'octroi de l'autorisation (approximative ou précise) et n'y accède pas en arrière-plan. En mode automatique, NOOR utilise Play Services Fused Location Provider pour obtenir une position actuelle ou la dernière connue, et l'utilise temporairement pour calculer les horaires et la Qibla. Les coordonnées automatiques ne sont pas stockées sur l'appareil.",
      "Vous pouvez aussi saisir la latitude et la longitude manuellement. Ces coordonnées sont stockées dans DataStore sous file/datastore/ et peuvent être remplacées ou effacées dans les réglages. Si vous refusez ou retirez l'autorisation, la saisie manuelle et le reste de l'application restent disponibles.",
    ],
  },
  {
    id: 'prayer-times',
    title: 'Horaires de prière et services externes',
    paragraphs: [
      "Pour calculer les horaires, l'application envoie une requête HTTPS à api.aladhan.com avec la date, les coordonnées, la méthode de calcul et l'école Asr. Les coordonnées sont transmises parce qu'elles sont nécessaires au calcul ; c'est la principale transmission externe de l'application. Aladhan traite la requête selon ses politiques et peut journaliser des données techniques comme l'adresse IP et l'heure.",
      "Les horaires sont calculés et mis en cache sur l'appareil, et le cache est purgé après 30 jours. L'application n'envoie pas vos coordonnées aux serveurs TECH VISION DZ, et NOOR n'a pas de serveur de comptes.",
    ],
  },
  {
    id: 'audio',
    title: 'Diffusion de la récitation',
    paragraphs: [
      "L'audio est diffusé à la demande depuis everyayah.com sous forme de MP3 par verset en HTTPS. La requête contient le chemin du récitateur, la sourate et le numéro du verset, et le serveur reçoit des données techniques comme l'adresse IP et l'heure. L'audio n'est pas hors ligne et l'application ne conserve pas les fichiers pour une écoute ultérieure.",
      "Pendant la lecture, la diffusion passe par un service de premier plan multimédia avec une notification de contrôle, et l'application mémorise localement la position de reprise.",
    ],
  },
  {
    id: 'qibla',
    title: 'Qibla et capteurs',
    paragraphs: [
      "NOOR calcule la direction de la Qibla à partir de votre position (un azimut vers la Kaaba) avec le capteur de vecteur de rotation. L'application n'utilise que les lectures de capteurs et la position nécessaires au calcul, ne conserve aucun historique et ne téléverse rien.",
      "Android peut utiliser un service Geocoder pour déduire un nom de ville à partir des coordonnées ; ce service dépend du fournisseur du système, peut utiliser le réseau et relève de ses politiques.",
    ],
  },
  {
    id: 'notifications',
    title: 'Notifications et alarmes',
    paragraphs: ["L'application déclare les autorisations suivantes, chacune utilisée uniquement pour la finalité indiquée :"],
    bullets: [
      "INTERNET : joindre le service d'horaires et le flux de récitation.",
      "ACCESS_COARSE_LOCATION et ACCESS_FINE_LOCATION : calculer les horaires et la Qibla en localisation automatique.",
      "POST_NOTIFICATIONS : afficher l'alerte de prière et la notification de lecture pour la récitation et l'Adhan.",
      "SCHEDULE_EXACT_ALARM et USE_EXACT_ALARM : programmer chaque alerte de prière à l'heure exacte.",
      "RECEIVE_BOOT_COMPLETED : restaurer les alertes après un redémarrage ou un changement de fuseau horaire.",
      "FOREGROUND_SERVICE et FOREGROUND_SERVICE_MEDIA_PLAYBACK : lire l'Adhan et la récitation avec une notification de contrôle.",
    ],
    after: [
      "Deux canaux Android sont utilisés : noor_prayer_reminders pour les alertes de prière et noor_media_playback pour les contrôles de lecture. Les alertes sont calculées et programmées sur l'appareil, sans envoi à nos serveurs. Si vous désactivez les notifications ou l'autorisation d'alarmes et rappels, une alerte peut être retardée ou s'arrêter, et le reste de l'application continue.",
      "La bibliothèque Media3 ajoute aussi des autorisations standard comme WAKE_LOCK, utilisée uniquement pendant la lecture.",
    ],
  },
  {
    id: 'network',
    title: 'Communications réseau',
    paragraphs: [
      "La lecture du Coran, les Athkar, les signets, la progression, les compteurs de Tasbih et les réglages d'alerte fonctionnent hors ligne. Seules deux fonctions ont besoin du réseau : les horaires de prière (Aladhan) et la récitation (EveryAyah), plus la localisation automatique via Google Play services.",
      "Cette version ne vérifie aucune mise à jour, ne télécharge aucun package et n'installe aucun package. L'ancien système de mise à jour interne a été entièrement supprimé, et l'application ne contacte plus les serveurs GitHub et n'expose aucune interface de mise à jour. Vous obtenez les nouvelles versions sur la page officielle NOOR ou la page des versions et les installez vous-même via Android.",
      "Lorsque vous téléchargez un APK depuis notre site ou GitHub, le site ou GitHub reçoit des données techniques selon ses politiques ; cela est distinct de ce qui se passe dans l'application.",
    ],
  },
  {
    id: 'third-parties',
    title: 'Prestataires tiers',
    paragraphs: ["Les fournisseurs suivants sont les seuls impliqués dans les fonctions de l'application :"],
    bullets: [
      "Aladhan (api.aladhan.com) : calcul des horaires à partir de la date, des coordonnées, de la méthode et de l'école.",
      "EveryAyah (everyayah.com) : diffusion de la récitation par verset pour le récitateur choisi.",
      "Google Play services : localisation via Fused Location Provider en mode automatique, et Geocoder du système pour un nom de ville.",
    ],
    after: [
      "Nous ne contrôlons ni les journaux ni les durées de conservation de ces fournisseurs, et cette politique ne définit pas ce qu'ils collectent de leur côté. Consultez la politique de chaque fournisseur. L'application ne contient aucun fournisseur de publicité, d'analyse ou de rapport de plantage.",
    ],
  },
  {
    id: 'retention',
    title: 'Conservation et suppression',
    paragraphs: [
      "Les données locales restent sur l'appareil jusqu'à l'effacement des données de l'application ou la désinstallation. Le cache des horaires est purgé après 30 jours. Les coordonnées manuelles disparaissent lorsque vous les effacez, ou lorsque vous effacez les données ou désinstallez l'application.",
      "NOOR n'a aucun serveur de comptes contenant des données personnelles, et nous ne conservons aucune copie de vos signets, de votre progression, de vos compteurs ou de votre position. Pour supprimer toutes les données locales, effacez les données de l'application dans Android ou désinstallez-la.",
    ],
  },
  {
    id: 'backup',
    title: 'Sauvegarde Android',
    paragraphs: [
      "L'application autorise une sauvegarde Android limitée. Seuls ces chemins sont autorisés : la base quran_user_state.db, la base noor_practice_state.db et le dossier file/datastore/. Tout le reste est exclu, notamment le cache des horaires noor.db et la copie intégrée du Coran quran_reader.db.",
      "Les coordonnées manuelles résidant dans DataStore, elles peuvent voyager avec une sauvegarde ou un transfert d'appareil si cette option est active. Ces sauvegardes sont gérées par Android ou votre compte Google ; nous n'y avons ni contrôle ni accès, et vous pouvez désactiver la sauvegarde ou la supprimer de votre compte.",
    ],
  },
  {
    id: 'choices',
    title: 'Vos contrôles de confidentialité',
    paragraphs: [],
    bullets: [
      "Refuser ou retirer l'autorisation de localisation dans Android ; la saisie manuelle reste possible.",
      "Remplacer ou effacer les coordonnées manuelles dans les réglages de l'application.",
      "Retirer l'autorisation de notification dans Android ; elle sert aux alertes de prière et aux contrôles de lecture, et son retrait ne supprime pas vos données locales.",
      "Désactiver ou retirer l'autorisation d'alarmes et rappels ; une alerte peut être retardée ou s'arrêter, et le reste de l'application continue.",
      "Désactiver les rappels de prière ou l'Adhan d'une prière dans l'application.",
      "Effacer les données de l'application ou la désinstaller pour supprimer toutes les données locales. Si la sauvegarde est active, supprimez aussi la copie de votre compte Google.",
      "Le partage d'application ne s'exécute que si vous le choisissez et utilise la feuille de partage Android pour envoyer le lien officiel de NOOR à l'application choisie.",
      "NOOR n'a aucun compte à désactiver ou supprimer.",
    ],
  },
  {
    id: 'security',
    title: 'Pratiques de sécurité',
    paragraphs: [
      "L'application joint les services externes en HTTPS uniquement et n'envoie aucune donnée personnelle à nos serveurs, car ces serveurs n'existent pas. Les données restent dans l'espace privé de l'application, protégé par le bac à sable Android et le chiffrement de l'appareil.",
      "La journalisation réseau peut contenir des données techniques pendant le développement ; elle est désactivée par défaut dans les versions normales et, si activée, masque les coordonnées et les en-têtes d'identification. Les versions officielles sont signées avec un certificat de production stable, et les empreintes du certificat et de l'APK sont publiées sur la page NOOR.",
      "Aucun système ne garantit une sécurité absolue. N'installez pas de versions modifiées ou de sources non fiables, et vérifiez l'empreinte du fichier après le téléchargement.",
    ],
  },
  {
    id: 'children',
    title: 'Confidentialité des enfants',
    paragraphs: [
      "NOOR est une application générale de Coran et d'Athkar, non destinée spécifiquement aux enfants, sans compte, publicité ni achat intégré. Comme elle ne collecte aucune donnée personnelle, elle ne collecte pas de données auprès des enfants.",
    ],
  },
  {
    id: 'changes',
    title: 'Mises à jour de la politique',
    paragraphs: [
      "Nous pouvons mettre à jour cette politique lorsque l'application ou ses pratiques changent. La version mise à jour est publiée sur cette page avec sa date d'entrée en vigueur. Cette version concerne NOOR 2.0.0 et entre en vigueur le 7 décembre 2026.",
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    paragraphs: [
      "Pour les questions de confidentialité ou cette politique : noor@techvisiondz.com. Pour les détails officiels de la version actuelle, consultez la page NOOR.",
    ],
  },
]

export const noorPrivacyRu: PolicyTextSection[] = [
  {
    id: 'scope',
    title: 'Введение и область',
    paragraphs: [
      'Эта политика относится только к приложению NOOR для Android (пакет dz.techvision.noor, версия и код указаны вверху страницы). Официальный разработчик — TECH VISION DZ, политика составлена по исходному коду и AndroidManifest этой версии. Дата вступления в силу: 7 декабря 2026 года.',
      'Она не относится к сайту TECH VISION DZ со своей политикой, к приложению TECH VISION DZ и другим продуктам. Практики могут меняться, и мы обновим страницу при необходимости.',
    ],
  },
  {
    id: 'not-requested',
    title: 'Данные, которые приложение не запрашивает',
    paragraphs: [
      'В NOOR нет аккаунтов и входа, приложение не запрашивает имя, почту, номер телефона или дату рождения. В этой версии нет SDK аналитики, рекламы, отчётов о сбоях и социальных сетей, а также отслеживания.',
      'Приложение не запрашивает разрешения на камеру, микрофон, контакты, сообщения и внешнее хранилище и не получает доступ к фото и файлам. Оно не использует Google Sign-In, не запрашивает разрешения Google OAuth, не обращается к Gmail и не создаёт резервные копии Google Drive.',
      'Это не означает, что перечисленные ниже провайдеры не получают технические данные о запросах при использовании отдельных функций, как описано в соответствующих разделах.',
    ],
  },
  {
    id: 'local-data',
    title: 'Данные, хранящиеся локально',
    paragraphs: ['NOOR хранит следующие данные только на устройстве, в приватном хранилище приложения:'],
    bullets: [
      'Настройки в DataStore noor_settings: язык, тема, состояние знакомства, метод расчёта молитв, мазхаб Аср, режим геолокации, ручные координаты, переключатель уведомлений, напоминания о молитвах и переключатели азана по молитвам.',
      'Настройки чтения в DataStore noor_quran_audio: чтец, повтор текущей суры и позиция продолжения (сура, аят, время).',
      'Закладки Корана и прогресс чтения в базе quran_user_state.db.',
      'Счётчики азкаров и сессия тасбиха в базе noor_practice_state.db.',
      'Текст Корана в quran_reader.db, созданный из встроенной копии и работающий без интернета.',
      'Кэш времени молитв в noor.db с ключом SHA-256 от даты, места, метода и мазхаба; исходные координаты в нём не хранятся открыто, записи удаляются через 30 дней.',
    ],
    after: [
      'Приложение не добавляет собственный слой шифрования: данные защищены изоляцией приложений Android и шифрованием устройства, чувствительные учётные данные не хранятся.',
    ],
  },
  {
    id: 'location',
    title: 'Геолокация',
    paragraphs: [
      'Автоматическая геолокация необязательна. Приложение не обращается к местоположению до выдачи разрешения (приблизительного или точного) и не делает этого в фоне. В автоматическом режиме NOOR использует Play Services Fused Location Provider для получения текущего или последнего известного местоположения и применяет его временно для расчёта времени молитв и киблы. Автоматические координаты на устройстве не сохраняются.',
      'Можно ввести широту и долготу вручную. Эти координаты хранятся в DataStore в file/datastore/ и могут быть заменены или удалены в настройках. Если отказать в разрешении или отозвать его, ручной ввод и остальные функции останутся доступны.',
    ],
  },
  {
    id: 'prayer-times',
    title: 'Время молитв и внешние сервисы',
    paragraphs: [
      'Для расчёта времени приложение отправляет HTTPS-запрос на api.aladhan.com с датой, координатами, методом расчёта и мазхабом Аср. Координаты передаются потому, что нужны для расчёта; это основная внешняя передача приложения. Aladhan обрабатывает запрос по своим политикам и может журналировать технические данные, например IP-адрес и время запроса.',
      'Время рассчитывается и кэшируется на устройстве, кэш очищается через 30 дней. Приложение не отправляет координаты на серверы TECH VISION DZ, и у NOOR нет сервера аккаунтов.',
    ],
  },
  {
    id: 'audio',
    title: 'Потоковое чтение Корана',
    paragraphs: [
      'Аудио передаётся по запросу с everyayah.com в виде MP3 по аятам через HTTPS. Запрос содержит путь чтеца, суру и номер аята, а сервер получает технические данные, например IP-адрес и время. Аудио не является офлайн-контентом, и приложение не хранит файлы для последующего прослушивания.',
      'Во время воспроизведения поток работает в медиа-сервисе переднего плана с уведомлением управления, а позиция продолжения сохраняется локально.',
    ],
  },
  {
    id: 'qibla',
    title: 'Кибла и датчики',
    paragraphs: [
      'NOOR рассчитывает направление киблы по вашему местоположению (азимут к Каабе) с помощью датчика вектора вращения. Приложение использует только показания датчиков и местоположение, необходимые для расчёта, не хранит историю и ничего не загружает.',
      'Android может использовать сервис Geocoder для определения названия города по координатам; он зависит от поставщика системы, может использовать сеть и подчиняется его политикам.',
    ],
  },
  {
    id: 'notifications',
    title: 'Уведомления и будильники',
    paragraphs: ['Приложение объявляет следующие разрешения, каждое используется только по указанному назначению:'],
    bullets: [
      'INTERNET: доступ к сервису времени молитв и потоку чтения.',
      'ACCESS_COARSE_LOCATION и ACCESS_FINE_LOCATION: расчёт времени молитв и киблы при автоматической геолокации.',
      'POST_NOTIFICATIONS: показ оповещения о молитве и уведомления управления воспроизведением для чтения и азана.',
      'SCHEDULE_EXACT_ALARM и USE_EXACT_ALARM: планирование каждого оповещения точно ко времени.',
      'RECEIVE_BOOT_COMPLETED: восстановление оповещений после перезагрузки или смены часового пояса.',
      'FOREGROUND_SERVICE и FOREGROUND_SERVICE_MEDIA_PLAYBACK: воспроизведение азана и чтения с уведомлением управления.',
    ],
    after: [
      'Используются два канала Android: noor_prayer_reminders для оповещений о молитвах и noor_media_playback для управления воспроизведением. Оповещения рассчитываются и планируются на устройстве и не отправляются на наши серверы. Если отключить уведомления или разрешение на будильники и напоминания, оповещение может задержаться или не сработать, а остальное приложение продолжит работать.',
      'Библиотека Media3 добавляет стандартные разрешения, например WAKE_LOCK, используемое только во время воспроизведения.',
    ],
  },
  {
    id: 'network',
    title: 'Сетевые соединения',
    paragraphs: [
      'Чтение Корана, азкары, закладки, прогресс, счётчики тасбиха и настройки оповещений работают без интернета. Сеть нужна только для времени молитв (Aladhan), чтения (EveryAyah) и автоматической геолокации через Google Play services.',
      'Эта версия не проверяет обновления, не скачивает и не устанавливает пакеты. Прежняя встроенная система обновлений полностью удалена, приложение больше не обращается к серверам GitHub и не показывает интерфейс обновления. Новые версии вы получаете на официальной странице NOOR или странице версий и устанавливаете сами через Android.',
      'При загрузке APK с нашего сайта или GitHub сайт получает технические данные по своим политикам; это отдельно от того, что происходит в приложении.',
    ],
  },
  {
    id: 'third-parties',
    title: 'Третьи стороны',
    paragraphs: ['Только следующие провайдеры участвуют в функциях приложения:'],
    bullets: [
      'Aladhan (api.aladhan.com): расчёт времени молитв по дате, координатам, методу и мазхабу.',
      'EveryAyah (everyayah.com): потоковое чтение по аятам для выбранного чтеца.',
      'Google Play services: геолокация через Fused Location Provider в автоматическом режиме и системный Geocoder для названия города.',
    ],
    after: [
      'Мы не контролируем журналы и сроки хранения этих провайдеров, и политика не определяет, что они собирают самостоятельно. Изучайте политику каждого провайдера. В приложении нет провайдеров рекламы, аналитики и отчётов о сбоях.',
    ],
  },
  {
    id: 'retention',
    title: 'Хранение и удаление',
    paragraphs: [
      'Локальные данные остаются на устройстве до очистки данных приложения или удаления приложения. Кэш времени молитв очищается через 30 дней. Ручные координаты удаляются при их очистке, а также при очистке данных или удалении приложения.',
      'У NOOR нет сервера аккаунтов с персональными данными, и мы не храним копии закладок, прогресса, счётчиков или местоположения. Чтобы удалить все локальные данные, очистите данные приложения в Android или удалите его.',
    ],
  },
  {
    id: 'backup',
    title: 'Резервное копирование Android',
    paragraphs: [
      'Приложение разрешает ограниченное резервное копирование Android. Разрешены только база quran_user_state.db, база noor_practice_state.db и папка file/datastore/. Остальное исключено, включая кэш времени молитв noor.db и встроенную копию Корана quran_reader.db.',
      'Ручные координаты находятся в DataStore и могут попасть в резервную копию или перенос устройства, если эта функция включена. Такими копиями управляет Android или ваш аккаунт Google; мы не контролируем и не имеем к ним доступа, и вы можете отключить копирование или удалить копию из аккаунта.',
    ],
  },
  {
    id: 'choices',
    title: 'Ваши настройки конфиденциальности',
    paragraphs: [],
    bullets: [
      'Отказать в разрешении на геолокацию или отозвать его в Android; ручной ввод координат остаётся доступен.',
      'Заменить или удалить ручные координаты в настройках приложения.',
      'Отозвать разрешение на уведомления в Android; оно нужно для оповещений о молитвах и управления воспроизведением, и его отзыв не удаляет локальные данные.',
      'Отключить или отозвать разрешение на будильники и напоминания; оповещение может задержаться или не сработать, а остальное приложение продолжит работать.',
      'Отключить напоминания о молитвах или азан для отдельной молитвы в приложении.',
      'Очистить данные приложения или удалить его, чтобы стереть все локальные данные. Если копирование включено, удалите копию из аккаунта Google.',
      'Функция «Поделиться» запускается только по вашему выбору и через системное меню Android отправляет ссылку на официальную страницу NOOR выбранному приложению.',
      'У NOOR нет аккаунтов для отключения или удаления.',
    ],
  },
  {
    id: 'security',
    title: 'Практика безопасности',
    paragraphs: [
      'Приложение обращается к внешним сервисам только по HTTPS и не отправляет персональные данные на наши серверы, поскольку таких серверов нет. Данные находятся в приватном хранилище приложения, защищённом песочницей Android и шифрованием устройства.',
      'Сетевое журналирование может содержать технические данные во время разработки; в обычных сборках оно отключено по умолчанию, а при включении скрывает координаты и заголовки учётных данных. Официальные версии подписаны стабильным производственным сертификатом, а отпечатки сертификата и APK опубликованы на странице NOOR.',
      'Ни одна система не гарантирует абсолютную безопасность. Не устанавливайте изменённые сборки или сборки из недоверенных источников и проверяйте отпечаток файла после загрузки.',
    ],
  },
  {
    id: 'children',
    title: 'Конфиденциальность детей',
    paragraphs: [
      'NOOR — приложение общего назначения для Корана и азкаров, не адресованное специально детям, без аккаунтов, рекламы и встроенных покупок. Поскольку оно не собирает персональные данные, оно не собирает данные детей.',
    ],
  },
  {
    id: 'changes',
    title: 'Обновления политики',
    paragraphs: [
      'Мы можем обновлять политику при изменении приложения или практик. Обновлённая версия публикуется на этой странице с датой вступления в силу. Эта версия относится к NOOR 2.0.0 и вступает в силу 7 декабря 2026 года.',
    ],
  },
  {
    id: 'contact',
    title: 'Контакты',
    paragraphs: [
      'По вопросам конфиденциальности и этой политики: noor@techvisiondz.com. Официальные сведения о текущей версии — на странице NOOR.',
    ],
  },
]
