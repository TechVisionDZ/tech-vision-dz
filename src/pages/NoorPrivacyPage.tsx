import { useEffect, useRef, useState } from 'react'
import { Container } from '../components/Container'
import { noorRelease } from '../lib/noor-release'
import { NOOR_PRIVACY_PATH } from '../lib/noor-routes'
import { breadcrumbSchema } from '../lib/seo'
import { usePageMeta } from '../lib/usePageMeta'

type Language = 'ar' | 'en'

const CONTACT_EMAIL = 'noor@techvisiondz.com'

function NoorPolicyAr() {
  return (
    <>
      <section>
        <h2>نطاق هذه السياسة</h2>
        <p>
          تنطبق هذه السياسة على تطبيق NOOR لأندرويد (اسم الحزمة{' '}
          <code dir="ltr">{noorRelease.packageName}</code>، الإصدار{' '}
          {noorRelease.version}) فقط. لا تنطبق على موقع TECH VISION DZ
          الإلكتروني ولا على أي منتج آخر. تصف السياسة ما ورد في الشيفرة
          المصدرية للإصدار المذكور، وقد تختلف الممارسات في إصدارات لاحقة.
        </p>
      </section>

      <section>
        <h2>لا حسابات ولا إعلانات ولا اتصال بحساب Google</h2>
        <p>
          لا يتضمن NOOR نظام حسابات أو تسجيل دخول. ولا يتضمن حزم تحليلات أو
          إعلانات أو إبلاغ عن الأعطال أو شبكات اجتماعية. لا يستخدم التطبيق
          تسجيل الدخول بحساب Google، ولا يطلب أي إذن OAuth، ولا يصل إلى Gmail،
          ولا ينشئ نسخًا احتياطية على Google Drive. لا توجد فيه وظيفة إبلاغ عبر
          Gmail أو نسخ احتياطي إلى Drive.
        </p>
        <p>
          قد يستخدم Android نفسه نسخًا احتياطية سحابية إلى حساب Google إذا كان
          النسخ الاحتياطي مفعّلًا على جهازك، وذلك إعداد من نظام التشغيل لا
          يتحكم فيه التطبيق؛ انظر قسم الاحتفاظ وحذف البيانات.
        </p>
        <p>
          لا يعني ذلك أن مزوّدي الخدمات الخارجية المذكورين أدناه لا يسجّلون
          بيانات تقنية عن الطلبات التي يتلقونها.
        </p>
      </section>

      <section>
        <h2>البيانات المحفوظة على جهازك</h2>
        <p>يحفظ NOOR البيانات التالية محليًا على جهازك:</p>
        <ul>
          <li>
            إعدادات التطبيق: اللغة، والسمة، وحالة الإعداد الأولي، والقارئ
            الصوتي المختار، وموضع الاستئناف في التلاوة.
          </li>
          <li>
            علامات القرآن وتقدّم القراءة في قاعدة بيانات{' '}
            <code dir="ltr">quran_user_state.db</code>.
          </li>
          <li>
            عدّادات الأذكار والتسبيح في قاعدة بيانات{' '}
            <code dir="ltr">noor_practice_state.db</code>.
          </li>
          <li>
            إعدادات الأذان وتنبيهات الصلاة لكل صلاة، في DataStore على جهازك.
          </li>
          <li>
            الإحداثيات اليدوية التي تدخلها بنفسك، إن اخترت ذلك، في DataStore.
          </li>
          <li>
            ذاكرة مؤقتة لمواقيت الصلاة في قاعدة بيانات{' '}
            <code dir="ltr">noor.db</code>. يُحتفظ بها لمدة 30 يومًا، ومفتاحها
            SHA-256 للتاريخ والموقع وطريقة الحساب والمذهب، ولا تحتوي الإحداثيات
            الخام.
          </li>
          <li>
            حالة داخلية لنظام التحديث في SharedPreferences باسم{' '}
            <code dir="ltr">noor_update_state</code>: وقت آخر فحص، ووسم ETag،
            وبيانات آخر إصدار تم التحقق منه، والحد الأدنى المؤكّد لرقم النسخة.
          </li>
          <li>
            ملف APK للنسخة التي يجري تنزيلها أو تم تنزيلها للتحديث، في مجلد
            خاص بالتطبيق داخل مساحة التخزين الخارجية الخاصة به.
          </li>
        </ul>
        <p>
          لا يطلب NOOR منك اسمًا أو بريدًا إلكترونيًا أو رقم هاتف لاستخدام
          التطبيق. لا يضيف التطبيق طبقة تشفير خاصة به على هذه البيانات؛ فهي
          محمية بعزل التطبيقات في Android وتشفير الجهاز، وبيانات الاعتماد
          الحساسة لا تُخزَّن في التطبيق.
        </p>
      </section>

      <section>
        <h2>إشعارات الصلاة والأذان والأذونات</h2>
        <p>يعلن NOOR عن الأذونات التالية، ولا يُستخدم أي منها إلا للوظيفة المذكورة معه:</p>
        <ul>
          <li>
            <code dir="ltr">INTERNET</code>: للاتصال بخدمات مواقيت الصلاة
            والتلاوة والتحقق من التحديثات وتنزيلها.
          </li>
          <li>
            <code dir="ltr">ACCESS_NETWORK_STATE</code>: لمعرفة ما إذا كان
            الجهاز متصلًا بالشبكة قبل محاولة فحص التحديثات؛ لا يُطلب من المستخدم
            ولا يصل إلى بيانات الشبكة.
          </li>
          <li>
            <code dir="ltr">ACCESS_COARSE_LOCATION</code> و{' '}
            <code dir="ltr">ACCESS_FINE_LOCATION</code>: لحساب مواقيت الصلاة
            واتجاه القبلة عند اختيارك الموقع التلقائي.
          </li>
          <li>
            <code dir="ltr">POST_NOTIFICATIONS</code>: لإظهار تنبيه الصلاة
            وإشعار التحكم بتشغيل التلاوة والأذان.
          </li>
          <li>
            <code dir="ltr">SCHEDULE_EXACT_ALARM</code> و{' '}
            <code dir="ltr">USE_EXACT_ALARM</code>: لجدولة تنبيه الصلاة في
            وقته المحدد بدقة.
          </li>
          <li>
            <code dir="ltr">RECEIVE_BOOT_COMPLETED</code>: لإعادة جدولة تنبيهات
            الصلاة بعد إعادة تشغيل الجهاز أو تغيّر الوقت أو المنطقة الزمنية.
          </li>
          <li>
            <code dir="ltr">FOREGROUND_SERVICE</code> و{' '}
            <code dir="ltr">FOREGROUND_SERVICE_MEDIA_PLAYBACK</code>: لتشغيل
            الأذان والتلاوة مع إشعار تحكم أثناء التشغيل.
          </li>
          <li>
            <code dir="ltr">REQUEST_INSTALL_PACKAGES</code>: لتسليم ملف التحديث
            المنزّل إلى مثبّت Android. لا يسمح هذا الإذن بتثبيت صامت؛ يطلب
            Android منك السماح بالتثبيت من NOOR وتأكيد كل عملية تثبيت.
          </li>
        </ul>
        <p>
          تُحسب مواقيت الصلاة وتُجدول التنبيهات على جهازك، ولا تُرسل إلى
          خوادمنا. وإذا أوقفت الإشعارات أو أذونات المنبهات والتذكيرات من
          إعدادات Android، فقد لا يصل تنبيه الصلاة، ويبقى باقي التطبيق يعمل.
        </p>
      </section>

      <section>
        <h2>الموقع الجغرافي والقبلة</h2>
        <p>
          الموقع التلقائي اختياري. لا يصل التطبيق إلى الموقع إلا بعد منح إذن
          الموقع. يستخدم NOOR خدمة Play Services Fused Location Provider
          للحصول على موقع حالي واحد أو آخر موقع معروف، ويستخدمه لحظيًا لحساب
          مواقيت الصلاة واتجاه القبلة. لا يحفظ التطبيق إحداثيات الموقع التلقائي.
        </p>
        <p>
          يمكنك بدلًا من ذلك إدخال خط العرض وخط الطول يدويًا. تُحفظ هذه
          الإحداثيات اليدوية في DataStore، وتُدرَج ضمن مسارات النسخ الاحتياطي
          والنقل الخاصة بـ Android (<code dir="ltr">file/datastore/</code>).
          إذا كان النسخ الاحتياطي أو نقل الجهاز مفعّلًا، فقد تُنسخ هذه
          الإحداثيات خارج جهازك بواسطة Android أو Google وفق إعداداتك.
        </p>
        <p>
          يستخدم اتجاه القبلة الموقع الجغرافي وقراءات مستشعر الدوران في الجهاز.
          لا يُحفظ سجل لقراءات المستشعر. وقد يستخدم نظام أندرويد خدمة Geocoder
          لاشتقاق اسم المدينة من الإحداثيات؛ قد تعتمد هذه الخدمة على الشبكة
          وتخضع لمزوّد نظام التشغيل.
        </p>
      </section>

      <section>
        <h2>الوظائف التي تستخدم الشبكة والجهات الخارجية</h2>
        <p>
          تعمل بعض الوظائف عبر الإنترنت، وقد تتلقى الجهات التالية بيانات عند
          استخدامها:
        </p>
        <ul>
          <li>
            <strong>api.aladhan.com</strong>: لحساب مواقيت الصلاة. يرسل الطلب
            التاريخ والإحداثيات وطريقة الحساب والمذهب. تعالج Aladhan الطلب وفق
            سياساتها، وقد تسجّل بيانات تقنية مثل عنوان IP ووقت الطلب.
          </li>
          <li>
            <strong>everyayah.com</strong>: لبث ملفات التلاوة الصوتية. يتضمن
            الطلب مسار القارئ والآية. قد يسجّل الخادم بيانات تقنية عن الطلب.
          </li>
          <li>
            <strong>Google Play services</strong>: عند استخدام الموقع التلقائي،
            تمر عملية تحديد الموقع عبر خدمة Fused Location Provider وتخضع
            لممارسات Google.
          </li>
          <li>
            <strong>GitHub</strong> (
            <code dir="ltr">api.github.com</code> و{' '}
            <code dir="ltr">github.com</code>): للتحقق من أحدث إصدار وتنزيل
            ملف التحديث. يتضمن الطلب عنوان IP ووكيل المستخدم (User-Agent)
            واسم الملف المطلوب. لا يستخدم التطبيق حساب GitHub ولا رمز وصول ولا
            بيانات اعتماد، ولا يرسل بياناتك الشخصية أو إعداداتك إلى GitHub.
          </li>
        </ul>
        <p>
          لا نتحكم في سجلات هذه الخدمات أو مدة احتفاظها، ولا تحدد هذه السياسة
          ما تجمعه بشكل مستقل. راجع سياسات كل مزوّد لمزيد من المعلومات.
        </p>
      </section>

      <section>
        <h2>التحديثات وإصدارات التطبيق</h2>
        <p>
          يتحقق NOOR من التحديثات عبر واجهة GitHub Releases العامة، تلقائيًا
          مرة كل ست ساعات على الأكثر أو عند طلبك من شاشة «تحديث التطبيق». يقرأ
          التطبيق بيانات الإصدار وملف البيان <code dir="ltr">noor-update.json</code>{' '}
          المنشور مع الإصدار، ثم ينزّل ملف APK عبر HTTPS فقط.
        </p>
        <p>
          قبل تسليم الملف إلى مثبّت Android، يتحقق التطبيق من بصمة SHA-256،
          واسم الحزمة، ورقم النسخة (دون الرجوع إلى نسخة أقدم)، وشهادة التوقيع
          المطابقة للتطبيق المثبّت. يتطلب التثبيت تأكيدك في نافذة Android، وقد
          يطلب النظام السماح بالتثبيت من NOOR. بعض الإصدارات قد تكون إلزامية
          عندما يعلن الإصدار حدًا أدنى لرقم النسخة، ولا يمكنك متابعة الاستخدام
          قبل تثبيتها. لا يؤدي فشل الشبكة أو تعذّر قراءة البيانات إلى فرض
          تحديث من تلقاء نفسه.
        </p>
        <p>
          يمكنك أيضًا التحقق من الإصدار المثبّت ومن بصمة SHA-256 المنشورة على
          موقعنا، أو تنزيل ملف APK مباشرة من صفحة NOOR.
        </p>
      </section>

      <section>
        <h2>الاحتفاظ وحذف البيانات</h2>
        <p>
          تبقى البيانات المحلية على جهازك حتى تمسح بيانات التطبيق أو تزيله.
          تُقلَّم ذاكرة مواقيت الصلاة بعد 30 يومًا. تبقى حالة التحديث وملف APK
          المنزّل في مساحة التطبيق الخاصة إلى أن تُمسح بيانات التطبيق أو يُزال،
          أو إلى أن يستبدلها التطبيق بتحديث أحدث. قد يحتفظ Android أو Google
          بنسخ احتياطية وفق إعدادات النسخ الاحتياطي على جهازك، ولا نتحكم في تلك
          النسخ؛ مسارات النسخ الاحتياطي المسموح بها هي قواعد بيانات المستخدم
          وإعدادات DataStore فقط. لا يوجد لدى NOOR خادم حسابات يحتفظ ببيانات
          شخصية عنك.
        </p>
      </section>

      <section>
        <h2>خياراتك</h2>
        <ul>
          <li>
            منع أو سحب إذن الموقع من إعدادات Android؛ يبقى بإمكانك إدخال
            الإحداثيات يدويًا.
          </li>
          <li>استبدال الإحداثيات اليدوية بإدخال قيم جديدة وحفظها.</li>
          <li>
            مسح بيانات التطبيق أو إزالته لحذف البيانات المحلية وملفات التحديث.
            إذا كان النسخ الاحتياطي مفعّلًا، فقد تحتاج أيضًا إلى حذف النسخة
            الاحتياطية من حساب Google.
          </li>
          <li>
            سحب إذن الإشعارات من إعدادات Android؛ يُستخدم لإظهار تنبيهات الصلاة
            وإشعار التحكم بتشغيل التلاوة، ولا يؤدي سحبه إلى حذف البيانات المحلية.
          </li>
          <li>
            إيقاف أو سحب إذن المنبهات والتذكيرات من إعدادات Android؛ قد يتأخر
            تنبيه الصلاة أو يتوقف، ويبقى باقي التطبيق يعمل.
          </li>
          <li>
            تجاهل التحديثات الاختيارية؛ أما التحديثات التي يعلنها الإصدار
            إلزامية فيجب تثبيتها لمتابعة الاستخدام.
          </li>
          <li>
            وظيفة «مشاركة التطبيق» لا تعمل إلا عندما تختارها، وتستخدم ورقة
            المشاركة في Android لإرسال رابط التحميل إلى التطبيق الذي تختاره.
          </li>
          <li>لا توجد حسابات لتعطيلها أو حذفها.</li>
        </ul>
      </section>

      <section>
        <h2>تواصل معنا</h2>
        <p>
          لأسئلة الخصوصية:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </>
  )
}

function NoorPolicyEn() {
  return (
    <>
      <section>
        <h2>Scope of This Policy</h2>
        <p>
          This policy applies only to the NOOR Android app (package name{' '}
          <code dir="ltr">{noorRelease.packageName}</code>, version{' '}
          {noorRelease.version}). It does not apply to the TECH VISION DZ
          website or any other product. The policy describes what the source
          code of that release contains; practices may change in later releases.
        </p>
      </section>

      <section>
        <h2>No Accounts, No Ads, No Google Account Access</h2>
        <p>
          NOOR has no account system or sign-in. It contains no analytics,
          advertising, crash-reporting or social network SDKs. The app does not
          use Google Sign-In, requests no Google OAuth permission, does not
          access Gmail, and does not create Google Drive backups. There is no
          Gmail reporting or Drive backup feature.
        </p>
        <p>
          Android itself may use cloud backup to your Google account if backup
          is enabled on your device; that is an operating-system setting the app
          does not control. See Retention and Deletion below.
        </p>
        <p>
          This does not mean that the external service providers listed below do
          not log technical data about the requests they receive.
        </p>
      </section>

      <section>
        <h2>Data Stored on Your Device</h2>
        <p>NOOR stores the following data locally on your device:</p>
        <ul>
          <li>
            App settings: language, theme, onboarding state, selected audio
            reciter, and the resume position in recitation.
          </li>
          <li>
            Quran bookmarks and reading progress in the{' '}
            <code dir="ltr">quran_user_state.db</code> database.
          </li>
          <li>
            Athkar and Tasbih counters in the{' '}
            <code dir="ltr">noor_practice_state.db</code> database.
          </li>
          <li>
            Your Adhan and per-prayer alert settings, in DataStore on your
            device.
          </li>
          <li>
            Manual coordinates you enter yourself, if you choose to, in
            DataStore.
          </li>
          <li>
            A prayer-times cache in the <code dir="ltr">noor.db</code> database.
            It is kept for 30 days; its key is a SHA-256 of the date, location,
            calculation method and school, and it does not contain raw
            coordinates.
          </li>
          <li>
            Internal update state in SharedPreferences named{' '}
            <code dir="ltr">noor_update_state</code>: the last check time, the
            ETag, the last verified release metadata, and the confirmed minimum
            version code.
          </li>
          <li>
            The APK file of an update being downloaded or already downloaded, in
            the app's private external files directory.
          </li>
        </ul>
        <p>
          NOOR does not ask for your name, email address or phone number to use
          the app. The app does not add its own encryption layer to this data;
          it is protected by the Android app sandbox and device encryption, and
          no sensitive credentials are stored in the app.
        </p>
      </section>

      <section>
        <h2>Prayer Alerts, Adhan and Permissions</h2>
        <p>NOOR declares the following permissions, and each is used only for the purpose listed with it:</p>
        <ul>
          <li>
            <code dir="ltr">INTERNET</code>: to reach the prayer-times,
            recitation and update-check/download services.
          </li>
          <li>
            <code dir="ltr">ACCESS_NETWORK_STATE</code>: to know whether the
            device is online before an update check; it is never prompted for
            and does not read network data.
          </li>
          <li>
            <code dir="ltr">ACCESS_COARSE_LOCATION</code> and{' '}
            <code dir="ltr">ACCESS_FINE_LOCATION</code>: to calculate prayer
            times and the Qibla direction when you choose automatic location.
          </li>
          <li>
            <code dir="ltr">POST_NOTIFICATIONS</code>: to show the prayer alert
            and the playback-control notification for recitation and Adhan.
          </li>
          <li>
            <code dir="ltr">SCHEDULE_EXACT_ALARM</code> and{' '}
            <code dir="ltr">USE_EXACT_ALARM</code>: to schedule each prayer
            alert at its exact time.
          </li>
          <li>
            <code dir="ltr">RECEIVE_BOOT_COMPLETED</code>: to restore prayer
            alerts after a device restart or a time-zone change.
          </li>
          <li>
            <code dir="ltr">FOREGROUND_SERVICE</code> and{' '}
            <code dir="ltr">FOREGROUND_SERVICE_MEDIA_PLAYBACK</code>: to play
            Adhan and recitation with a control notification while it plays.
          </li>
          <li>
            <code dir="ltr">REQUEST_INSTALL_PACKAGES</code>: to hand a downloaded
            update to Android's installer. It does not allow silent installs;
            Android asks you to allow installs from NOOR and to confirm each
            installation.
          </li>
        </ul>
        <p>
          Prayer times and alert schedules are calculated and kept on your
          device and are not sent to our servers. If you turn off notifications
          or the alarms-and-reminders permission in Android settings, a prayer
          alert may not arrive, and the rest of the app keeps working.
        </p>
      </section>

      <section>
        <h2>Location and Qibla</h2>
        <p>
          Automatic location is optional. The app does not access location
          until you grant the location permission. NOOR uses the Play Services
          Fused Location Provider to obtain one current fix or the last known
          fix, and uses it transiently to calculate prayer times and the Qibla
          direction. The app does not store automatic-location coordinates.
        </p>
        <p>
          Alternatively, you can enter latitude and longitude manually. Those
          manual coordinates are stored in DataStore and are included in the
          Android backup and device-transfer paths (
          <code dir="ltr">file/datastore/</code>). If backup or device transfer
          is enabled, Android or Google may copy those coordinates off your
          device according to your settings.
        </p>
        <p>
          The Qibla direction uses location and the device rotation sensor. No
          history of sensor readings is stored. Android may also use a Geocoder
          service to derive a city name from the coordinates; that service may
          rely on the network and is subject to the operating-system provider.
        </p>
      </section>

      <section>
        <h2>Network Functions and External Providers</h2>
        <p>
          Some features work over the internet, and the following providers may
          receive data when those features are used:
        </p>
        <ul>
          <li>
            <strong>api.aladhan.com</strong>: to calculate prayer times. The
            request includes the date, coordinates, calculation method and
            school. Aladhan processes the request under its own policies and may
            log technical data such as the IP address and request time.
          </li>
          <li>
            <strong>everyayah.com</strong>: to stream recitation audio. The
            request includes the reciter and ayah path. The server may log
            technical data about the request.
          </li>
          <li>
            <strong>Google Play services</strong>: when automatic location is
            used, location determination goes through the Fused Location
            Provider and is subject to Google's practices.
          </li>
          <li>
            <strong>GitHub</strong> (<code dir="ltr">api.github.com</code> and{' '}
            <code dir="ltr">github.com</code>): to check the latest release and
            download the update APK. The request includes the IP address, a
            user agent and the requested asset name. The app uses no GitHub
            account, token or credential, and does not send your personal data
            or settings to GitHub.
          </li>
        </ul>
        <p>
          We do not control these providers' logs or retention periods, and this
          policy does not define what they independently collect. Review each
          provider's policy for more information.
        </p>
      </section>

      <section>
        <h2>Updates and Releases</h2>
        <p>
          NOOR checks for updates through the public GitHub Releases API,
          automatically at most once every six hours or when you ask it to from
          the Update App screen. The app reads the release metadata and the{' '}
          <code dir="ltr">noor-update.json</code> manifest published with the
          release, then downloads the APK over HTTPS only.
        </p>
        <p>
          Before handing the file to Android's installer, the app verifies its
          SHA-256 digest, package name, version code (no downgrades) and the
          signing certificate matching the installed app. Installation requires
          your confirmation in an Android dialog and may require allowing
          installs from NOOR. A release can be mandatory when it declares a
          minimum supported version code, and normal use then requires the
          update. A network failure or unreadable metadata never creates a
          mandatory update by itself.
        </p>
        <p>
          You can also check the installed version and the SHA-256 fingerprint
          published on our website, or download the APK directly from the NOOR
          page.
        </p>
      </section>

      <section>
        <h2>Retention and Deletion</h2>
        <p>
          Local data remains on your device until you clear the app's data or
          uninstall it. The prayer-times cache is pruned after 30 days. Update
          state and a downloaded APK remain in the app's private storage until
          you clear the app's data or uninstall it, or until the app replaces
          them with a newer update. Android or Google may retain backups
          according to the backup settings on your device, and we do not control
          those backups; only user databases and DataStore settings are
          allowlisted for backup. NOOR has no account server that holds personal
          data about you.
        </p>
      </section>

      <section>
        <h2>Your Choices</h2>
        <ul>
          <li>
            Deny or revoke the location permission in Android settings; you can
            still enter coordinates manually.
          </li>
          <li>
            Replace manual coordinates by entering and saving new values.
          </li>
          <li>
            Clear the app's data or uninstall it to delete local data and update
            files. If backup is enabled, you may also need to delete the backup
            from your Google account.
          </li>
          <li>
            Revoke the notification permission in Android settings; it is used
            to show prayer alerts and the recitation playback controls, and
            revoking it does not delete local data.
          </li>
          <li>
            Turn off or revoke the alarms-and-reminders permission in Android
            settings; a prayer alert may then be delayed or stop, and the rest
            of the app keeps working.
          </li>
          <li>
            Decline optional updates; updates the release declares mandatory
            must be installed to continue using the app.
          </li>
          <li>
            Share App only runs when you choose it and uses Android's share
            sheet to send the official download link to the app you pick.
          </li>
          <li>There are no accounts to disable or delete.</li>
        </ul>
      </section>

      <section>
        <h2>Contact Us</h2>
        <p>
          For privacy questions:{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </section>
    </>
  )
}

export function NoorPrivacyPage() {
  const [language, setLanguage] = useState<Language>('ar')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousLanguage = useRef<Language>(language)
  const isArabic = language === 'ar'

  useEffect(() => {
    if (previousLanguage.current === language) {
      return
    }
    previousLanguage.current = language
    headingRef.current?.focus()
  }, [language])

  usePageMeta({
    title: isArabic ? 'سياسة خصوصية NOOR' : 'NOOR Privacy Policy',
    description: isArabic
      ? 'سياسة خصوصية تطبيق NOOR لأندرويد: البيانات المحلية، والموقع الجغرافي، والتحديثات عبر GitHub، والخدمات الخارجية، وحذف البيانات.'
      : 'NOOR Android app privacy policy: local data, location, GitHub update checks, external providers, and data deletion.',
    canonicalPath: NOOR_PRIVACY_PATH,
    ogImage: '/images/noor-app-icon-512.png',
    ogType: 'website',
    twitterCard: 'summary',
    languageCode: language,
    jsonLd: [
      breadcrumbSchema([
        { name: isArabic ? 'الرئيسية' : 'Home', path: '/' },
        { name: 'NOOR', path: '/Noor' },
        {
          name: isArabic ? 'سياسة الخصوصية' : 'Privacy Policy',
          path: NOOR_PRIVACY_PATH,
        },
      ]),
    ],
  })

  return (
    <div className="page-section noor-policy-page">
      <Container>
        <article
          className="static-page noor-policy"
          lang={language}
          dir={isArabic ? 'rtl' : 'ltr'}
        >
          <nav
            className="noor-policy__switch"
            aria-label={
              isArabic
                ? 'اختيار لغة سياسة الخصوصية'
                : 'Choose privacy policy language'
            }
          >
            <button
              type="button"
              className="noor-policy__lang-button"
              lang="ar"
              aria-pressed={isArabic}
              onClick={() => setLanguage('ar')}
            >
              العربية
            </button>
            <button
              type="button"
              className="noor-policy__lang-button"
              lang="en"
              aria-pressed={!isArabic}
              onClick={() => setLanguage('en')}
            >
              English
            </button>
          </nav>

          <h1 ref={headingRef} tabIndex={-1}>
            {isArabic ? 'سياسة خصوصية NOOR' : 'NOOR Privacy Policy'}
          </h1>
          <p className="noor-policy__version">
            {isArabic
              ? `تنطبق على تطبيق NOOR لأندرويد، الإصدار ${noorRelease.version}.`
              : `Applies to the NOOR Android app, version ${noorRelease.version}.`}
          </p>

          <div className="static-page__body noor-policy__body">
            {isArabic ? <NoorPolicyAr /> : <NoorPolicyEn />}
          </div>
        </article>
      </Container>
    </div>
  )
}
