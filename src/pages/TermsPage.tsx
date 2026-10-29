import { useSearchParams } from 'react-router-dom'
import { LegalPage, type LegalSection } from '../components/LegalPage'
import { usePageMeta } from '../lib/usePageMeta'
import {
  LEGAL_LAST_UPDATED,
  legalAlternates,
  legalPath,
} from '../lib/legal'

const termsSectionsAr: LegalSection[] = [
  {
    id: 'terms-introduction',
    title: 'مقدمة وقبول الشروط',
    content: (
      <>
        <p>
          مرحبًا بكم في TECH VISION DZ. تنظّم هذه الشروط والأحكام استخدامكم
          لموقع TECH VISION DZ على الويب، وتوضّح حقوقكم ومسؤولياتكم عند استخدام
          الموقع أو أي من خدماته.
        </p>
        <p>
          باستخدامكم للموقع، أو إنشاء حساب، أو إرسال تعليق أو رسالة، أو الاشتراك
          في النشرة البريدية، فإنكم تقرّون بأنكم قرأتم هذه الشروط وفهمتموها
          ووافقتم على الالتزام بها. إذا لم توافقوا عليها، يُرجى عدم استخدام
          الموقع.
        </p>
        <p>
          يُشار إلى TECH VISION DZ في هذه الشروط بعبارة «نحن» أو «الموقع»،
          ويُقصد بلفظ «المستخدم» أو «أنت» كل شخص يزور الموقع أو يستخدم خدماته.
        </p>
      </>
    ),
  },
  {
    id: 'terms-scope',
    title: 'نطاق الموقع والخدمات',
    content: (
      <>
        <p>
          TECH VISION DZ منصة إعلامية متخصصة في أخبار التكنولوجيا والذكاء
          الاصطناعي والأجهزة والبرمجيات والابتكارات. يعرض الموقع مقالات وأخبارًا
          ومحتوى تحريريًا، ويتيح ميزات مثل البحث والتعليقات والدردشة والنشرة
          البريدية ونموذج الاتصال.
        </p>
        <p>
          يُقدَّم المحتوى لأغراض المعلومات العامة. وهو ليس استشارة قانونية أو
          مالية أو طبية أو تقنية متخصصة، ولا ينبغي الاعتماد عليه بديلًا عن
          استشارة مختص مؤهل.
        </p>
        <p>
          قد نضيف خدمات أو نعدّلها أو نوقفها من وقت لآخر، وفقًا لما تقتضيه طبيعة
          المنصة أو المتطلبات التقنية والقانونية.
        </p>
      </>
    ),
  },
  {
    id: 'terms-intellectual-property',
    title: 'الملكية الفكرية',
    content: (
      <>
        <p>
          المحتوى الأصلي الذي ينتجه فريق TECH VISION DZ، بما في ذلك النصوص
          والتحليلات والتصميمات والعناصر البصرية والبرمجيات التي نطوّرها، محمي
          بحقوق الملكية الفكرية. كما تشمل الحماية اسم الموقع وشعاره وهويته
          البصرية، ولا يجوز استخدامها دون إذن مسبق، باستثناء الإشارات الوصفية
          العادلة التي لا تسبب لبسًا.
        </p>
        <p>
          قد يتضمن الموقع محتوى مملوكًا لأطراف ثالثة، مثل الصور أو الفيديوهات
          المضمّنة أو العلامات التجارية أو الأخبار المنقولة. تبقى حقوق هذا
          المحتوى لأصحابها، ولا ندّعي ملكيتها. ويُنشر أي محتوى من هذا النوع
          لأغراض التوثيق أو الاقتباس أو الإشارة إلى المصدر، وفق ما تسمح به
          القوانين المعمول بها.
        </p>
        <p>
          تحتفظون بملكية المحتوى الذي ترسلونه إلى الموقع، مثل التعليقات ورسائل
          الدردشة. وبإرسالكم هذا المحتوى، تمنحوننا ترخيصًا غير حصري وعالميًا
          ومجانيًا لتخزينه وعرضه وتوزيعه بالقدر اللازم لتشغيل الموقع وخدماته.
          وتبقون مسؤولين عن امتلاككم الحقوق اللازمة لمشاركته.
        </p>
      </>
    ),
  },
  {
    id: 'terms-permitted-use',
    title: 'الاستخدام المسموح',
    content: (
      <>
        <p>
          يُسمح لكم باستخدام الموقع للأغراض الشخصية وغير التجارية، وبما يتوافق
          مع هذه الشروط والقوانين المعمول بها. ويشمل ذلك:
        </p>
        <ul>
          <li>تصفح الموقع وقراءة محتواه.</li>
          <li>مشاركة روابط الصفحات مع الآخرين.</li>
          <li>
            اقتباس مقاطع قصيرة مع ذكر واضح لـ TECH VISION DZ ورابط إلى الصفحة
            الأصلية، في الحدود التي يسمح بها القانون.
          </li>
          <li>طباعة نسخة واحدة أو حفظها للاستخدام الشخصي غير التجاري.</li>
        </ul>
        <p>
          لا تمنحكم هذه الشروط أي حق ملكية على الموقع أو محتواه. وأي استخدام غير
          مسموح به صراحةً يتطلب إذنًا كتابيًا مسبقًا منا.
        </p>
      </>
    ),
  },
  {
    id: 'terms-prohibited-use',
    title: 'الاستخدامات المحظورة',
    content: (
      <>
        <p>عند استخدام الموقع، يُحظر عليكم، على سبيل المثال لا الحصر:</p>
        <ul>
          <li>
            نسخ أو إعادة نشر أجزاء جوهرية من المحتوى، أو استخراجه أو جمعه بكميات
            كبيرة، دون إذن.
          </li>
          <li>
            تعديل المحتوى أو ترجمته أو إنشاء أعمال مشتقة منه للاستخدام التجاري
            دون إذن.
          </li>
          <li>
            بيع المحتوى أو ترخيصه أو توزيعه أو إتاحته للغير، أو إزالة إشعارات
            حقوق النشر أو الملكية.
          </li>
          <li>
            تضمين الموقع أو محتواه داخل إطار (Frame) أو نسخه (Mirror) أو انتحال
            هويته.
          </li>
          <li>
            استخدام أدوات آلية لجمع المحتوى أو إجراء طلبات مكثفة من شأنها الإضرار
            بالموقع أو تجاوز القيود التقنية.
          </li>
          <li>
            رفع فيروسات أو برمجيات ضارة أو محتوى احتيالي، أو نشر مواد غير قانونية
            أو مسيئة أو تمييزية أو تشهيرية.
          </li>
          <li>
            انتحال شخصية شخص آخر أو جهة أخرى، أو الإدلاء بتمثيل كاذب عن ارتباطكم
            بأي جهة.
          </li>
          <li>
            محاولة الوصول غير المصرح به إلى الأنظمة أو الحسابات أو البيانات، أو
            تعطيل عمل الموقع.
          </li>
        </ul>
        <p>
          وقد نعلّق أو نقيّد وصولكم إلى الموقع إذا خالفتم هذه الأحكام، دون الإخلال
          بأي حق آخر لنا.
        </p>
      </>
    ),
  },
  {
    id: 'terms-user-responsibilities',
    title: 'مسؤوليات المستخدم',
    content: (
      <>
        <ul>
          <li>
            تقديم معلومات دقيقة ومحدثة عند إنشاء حساب أو استخدام نماذج التواصل أو
            الاشتراك في النشرة البريدية.
          </li>
          <li>
            الحفاظ على سرية بيانات الدخول، وعدم مشاركة حسابكم مع الآخرين، وإبلاغنا
            فورًا عن أي استخدام غير مصرح به.
          </li>
          <li>تحمّل مسؤولية النشاط الذي يجري عبر حسابكم.</li>
          <li>
            ضمان أن المحتوى الذي ترسلونه قانوني، ولا ينتهك حقوق الملكية الفكرية
            أو الخصوصية أو أي حقوق أخرى لأي شخص.
          </li>
          <li>
            احترام المستخدمين الآخرين، وعدم نشر معلومات شخصية حساسة عن أنفسكم أو
            عن غيركم في التعليقات أو الدردشة.
          </li>
          <li>الالتزام بالقوانين المعمول بها وبحقوق الأطراف الثالثة.</li>
        </ul>
        <p>
          نحتفظ بالحق في مراجعة المحتوى الذي ينشره المستخدمون وإزالة ما يخالف هذه
          الشروط أو القوانين، أو تقييد الوصول إليه، وذلك ضمن الحدود التي يسمح بها
          القانون.
        </p>
        <p>
          إذا كنتم تستخدمون الموقع نيابة عن جهة أو منظمة، فإنكم تؤكدون أن لديكم
          الصلاحية لإلزامها بهذه الشروط.
        </p>
      </>
    ),
  },
  {
    id: 'terms-third-parties',
    title: 'روابط وخدمات الأطراف الثالثة',
    content: (
      <>
        <p>
          قد يتضمن الموقع روابط إلى مواقع أو خدمات خارجية، بالإضافة إلى محتوى
          مضمّن مثل مقاطع الفيديو أو المنشورات الاجتماعية، وإعلانات أو روابط
          تابعة (Affiliate).
        </p>
        <p>
          لا نتحكم في هذه المواقع أو الخدمات ولا نضمن محتواها أو دقتها أو
          توافرها، ولا يعني وجود الرابط أو الإعلان تأييدًا لها. وتخضع زيارتكم لها
          لشروطها وسياسات الخصوصية الخاصة بها.
        </p>
        <p>
          ننصحكم بمراجعة شروط وسياسات أي موقع خارجي قبل استخدامه. وإذا لاحظتم
          رابطًا معطلًا أو محتوى غير مناسب، يمكنكم إبلاغنا عبر صفحة الاتصال.
        </p>
      </>
    ),
  },
  {
    id: 'terms-disclaimer',
    title: 'إخلاء المسؤولية وحدودها',
    content: (
      <>
        <p>
          يُقدَّم الموقع ومحتواه «كما هو» و«حسب التوافر»، إلى الحد الذي يسمح به
          القانون. ونعمل على تقديم معلومات دقيقة ومحدثة، لكننا لا نضمن اكتمال
          المحتوى أو دقته أو حداثته في كل الأوقات، وقد يحتوي على أخطاء أو معلومات
          أصبحت قديمة.
        </p>
        <p>
          لا نتحمل مسؤولية أي ضرر مباشر أو غير مباشر أو عرضي أو تبعي ينتج عن
          استخدام الموقع أو الاعتماد على محتواه، أو عدم القدرة على استخدامه، أو
          أي محتوى أو خدمة تابعة لطرف ثالث، وذلك إلى الحد الذي يسمح به القانون.
        </p>
        <p>
          لا شيء في هذه الشروط يستبعد أو يحدّ من أي مسؤولية لا يمكن استبعادها أو
          الحد منها بموجب القانون الواجب التطبيق، بما في ذلك حقوق المستهلك
          الإلزامية إن وُجدت.
        </p>
      </>
    ),
  },
  {
    id: 'terms-availability',
    title: 'توافر الموقع وتعديل الخدمات',
    content: (
      <>
        <p>
          نسعى إلى إبقاء الموقع متاحًا، لكننا لا نضمن أن يكون الوصول إليه
          متواصلًا أو خاليًا من الأخطاء أو الانقطاعات. قد تتأثر الخدمة بأعمال
          الصيانة أو التحديثات الأمنية أو أعطال مزوّدي الخدمة أو أسباب خارجة عن
          إرادتنا.
        </p>
        <p>
          يجوز لنا تعديل الموقع أو ميزاته أو إيقاف بعضها مؤقتًا أو نهائيًا، أو
          إزالة محتوى، متى رأينا ذلك مناسبًا لأسباب تقنية أو تحريرية أو قانونية.
          وسنعمل، حيثما أمكن، على إبلاغ المستخدمين بالتغييرات الجوهرية.
        </p>
        <p>
          لا نتحمل مسؤولية أي خسارة ناتجة عن تعديل الخدمة أو تعليقها أو إيقافها،
          مع مراعاة الحقوق الإلزامية التي يمنحها القانون.
        </p>
      </>
    ),
  },
  {
    id: 'terms-changes',
    title: 'التغييرات على هذه الشروط',
    content: (
      <>
        <p>
          قد نحدّث هذه الشروط من وقت لآخر لتعكس تغييرات في الموقع أو خدماته أو
          المتطلبات القانونية. وسننشر النسخة المحدثة على هذه الصفحة مع بيان تاريخ
          آخر تحديث.
        </p>
        <p>
          تُصبح التغييرات سارية من تاريخ نشرها، ما لم يُذكر خلاف ذلك. ويُعدّ
          استمراركم في استخدام الموقع بعد سريان التغييرات موافقة على النسخة
          المحدثة. وإذا لم توافقوا على التغييرات، يُرجى التوقف عن استخدام الموقع.
        </p>
        <p>نشجعكم على مراجعة هذه الصفحة دوريًا للاطلاع على أحدث نسخة.</p>
      </>
    ),
  },
  {
    id: 'terms-law',
    title: 'القانون الواجب التطبيق والاختصاص',
    content: (
      <>
        <p>
          تخضع هذه الشروط، في حدود ما يسمح به القانون، لقوانين الجمهورية الجزائرية
          الديمقراطية الشعبية، دون تطبيق قواعد تنازع القوانين.
        </p>
        <p>
          تختص المحاكم المختصة في الجزائر بالنظر في أي نزاع ينشأ عن هذه الشروط أو
          يتصل باستخدام الموقع، ما لم تفرض قواعد إلزامية، مثل قواعد حماية
          المستهلك، جهة قضائية أخرى.
        </p>
        <p>
          إذا اعتُبر أي حكم من هذه الشروط غير صالح أو غير قابل للتنفيذ، يبقى باقي
          الشروط ساري المفعول. ولا يُعد تأخرنا في تطبيق أي حكم تنازلًا عن حق لنا.
        </p>
        <p>
          تشكّل هذه الشروط، إلى جانب سياسة الخصوصية وسياسة حقوق النشر، الاتفاق
          الكامل بينكم وبيننا بشأن استخدام الموقع.
        </p>
      </>
    ),
  },
  {
    id: 'terms-contact',
    title: 'التواصل معنا',
    content: (
      <>
        <p>
          لأي استفسار أو ملاحظة بشأن هذه الشروط، يمكنكم مراسلتنا على:
        </p>
        <p>
          <a href="mailto:contact@techvisiondz.com">
            contact@techvisiondz.com
          </a>
        </p>
        <p>
          يمكنكم أيضًا استخدام نموذج التواصل المتاح في صفحة «اتصل بنا». وسنعمل
          على الرد في أقرب وقت ممكن.
        </p>
      </>
    ),
  },
]

const termsSectionsEn: LegalSection[] = [
  {
    id: 'terms-introduction',
    title: 'Introduction and acceptance',
    content: (
      <>
        <p>
          Welcome to TECH VISION DZ. These Terms and Conditions govern your use
          of the TECH VISION DZ website and explain your rights and
          responsibilities when you use the site or any of its features.
        </p>
        <p>
          By using the website, creating an account, submitting a comment or
          message, or subscribing to the newsletter, you confirm that you have
          read and understood these Terms and agree to be bound by them. If you
          do not agree, please do not use the website.
        </p>
        <p>
          In these Terms, “TECH VISION DZ”, “we”, “us” and “our” refer to the
          operator of this website. “You” and “your” refer to any person who
          visits or uses the website.
        </p>
      </>
    ),
  },
  {
    id: 'terms-scope',
    title: 'Website purpose and scope of services',
    content: (
      <>
        <p>
          TECH VISION DZ is a news and media platform focused on technology,
          artificial intelligence, devices, software and innovation. The website
          publishes articles, news and editorial content, and offers features
          such as search, comments, chat, a newsletter and a contact form.
        </p>
        <p>
          Content is provided for general information only. It is not legal,
          financial, medical or specialist technical advice, and should not be
          relied on as a substitute for advice from a qualified professional.
        </p>
        <p>
          We may add, change or discontinue services from time to time as
          required by the nature of the platform or by technical and legal
          requirements.
        </p>
      </>
    ),
  },
  {
    id: 'terms-intellectual-property',
    title: 'Intellectual property',
    content: (
      <>
        <p>
          Original content produced by the TECH VISION DZ team, including its
          text, analysis, designs, visual elements and the software we develop,
          is protected by intellectual property rights. The website name, logo
          and visual identity are also protected and may not be used without
          prior permission, except for fair descriptive references that do not
          cause confusion.
        </p>
        <p>
          The website may include content owned by third parties, such as
          embedded images or videos, trademarks, or material quoted from other
          sources. Rights in that content remain with their respective owners,
          and we do not claim ownership of it. Such content is used for
          identification, quotation, commentary or attribution purposes in
          accordance with applicable law.
        </p>
        <p>
          You retain ownership of content you submit to the website, such as
          comments and chat messages. By submitting that content, you grant us a
          non-exclusive, worldwide, royalty-free licence to store, display and
          distribute it as necessary to operate the website and its features.
          You remain responsible for holding the rights required to share it.
        </p>
      </>
    ),
  },
  {
    id: 'terms-permitted-use',
    title: 'Permitted use',
    content: (
      <>
        <p>
          You may use the website for personal, non-commercial purposes in
          accordance with these Terms and applicable law. This includes:
        </p>
        <ul>
          <li>Browsing the website and reading its content.</li>
          <li>Sharing links to pages with others.</li>
          <li>
            Quoting short excerpts with clear attribution to TECH VISION DZ and
            a link to the original page, within the limits permitted by law.
          </li>
          <li>
            Printing or saving a single copy for personal, non-commercial use.
          </li>
        </ul>
        <p>
          These Terms do not grant you any ownership rights in the website or
          its content. Any use not expressly permitted requires our prior
          written permission.
        </p>
      </>
    ),
  },
  {
    id: 'terms-prohibited-use',
    title: 'Prohibited uses',
    content: (
      <>
        <p>
          When using the website, you must not, including but not limited to:
        </p>
        <ul>
          <li>
            Copy, republish or extract substantial parts of the content, or
            collect it in bulk, without permission.
          </li>
          <li>
            Modify, translate or create derivative works from the content for
            commercial use without permission.
          </li>
          <li>
            Sell, license, distribute or otherwise make the content available to
            others, or remove copyright or ownership notices.
          </li>
          <li>
            Frame or mirror the website or its content, or misrepresent the
            website as your own.
          </li>
          <li>
            Use automated tools to collect content or make excessive requests
            that may harm the website or bypass technical restrictions.
          </li>
          <li>
            Upload viruses or malicious software, publish fraudulent content, or
            post unlawful, abusive, discriminatory or defamatory material.
          </li>
          <li>
            Impersonate another person or organisation, or falsely claim an
            affiliation with any entity.
          </li>
          <li>
            Attempt unauthorised access to systems, accounts or data, or
            interfere with the operation of the website.
          </li>
        </ul>
        <p>
          We may suspend or restrict your access to the website if you breach
          these Terms, without prejudice to any other rights we may have.
        </p>
      </>
    ),
  },
  {
    id: 'terms-user-responsibilities',
    title: 'User responsibilities',
    content: (
      <>
        <ul>
          <li>
            Provide accurate and up-to-date information when creating an
            account or using the contact form or newsletter subscription.
          </li>
          <li>
            Keep your login details confidential, do not share your account with
            others, and notify us promptly of any unauthorised use.
          </li>
          <li>
            Take responsibility for activity carried out through your account.
          </li>
          <li>
            Ensure that content you submit is lawful and does not infringe the
            intellectual property, privacy or other rights of any person.
          </li>
          <li>
            Respect other users and avoid posting sensitive personal information
            about yourself or others in comments or chat.
          </li>
          <li>Comply with applicable laws and the rights of third parties.</li>
        </ul>
        <p>
          We reserve the right to review content posted by users and to remove
          or restrict access to content that breaches these Terms or the law,
          within the limits permitted by law.
        </p>
        <p>
          If you use the website on behalf of an organisation, you confirm that
          you have authority to bind that organisation to these Terms.
        </p>
      </>
    ),
  },
  {
    id: 'terms-third-parties',
    title: 'Third-party websites and services',
    content: (
      <>
        <p>
          The website may contain links to external websites or services, as
          well as embedded content such as videos or social media posts,
          advertising and affiliate links.
        </p>
        <p>
          We do not control those websites or services and do not guarantee
          their content, accuracy or availability. The presence of a link or
          advertisement does not imply endorsement. Your use of them is subject
          to their own terms and privacy policies.
        </p>
        <p>
          We encourage you to review the terms and policies of any external
          website before using it. If you notice a broken link or inappropriate
          content, you can report it through our contact page.
        </p>
      </>
    ),
  },
  {
    id: 'terms-disclaimer',
    title: 'Disclaimer and limitation of liability',
    content: (
      <>
        <p>
          The website and its content are provided “as is” and “as available”,
          to the extent permitted by law. We work to provide accurate and
          up-to-date information, but we do not guarantee that content is
          complete, accurate or current at all times, and it may contain errors
          or become outdated.
        </p>
        <p>
          To the extent permitted by law, we are not liable for any direct,
          indirect, incidental or consequential loss arising from your use of,
          or reliance on, the website or its content, your inability to use the
          website, or any third-party content or service.
        </p>
        <p>
          Nothing in these Terms excludes or limits any liability that cannot be
          excluded or limited under applicable law, including mandatory consumer
          rights where they apply.
        </p>
      </>
    ),
  },
  {
    id: 'terms-availability',
    title: 'Availability and changes to the service',
    content: (
      <>
        <p>
          We aim to keep the website available, but we do not guarantee
          uninterrupted, error-free access. The service may be affected by
          maintenance, security updates, failures of service providers, or
          events beyond our control.
        </p>
        <p>
          We may modify, suspend or discontinue the website or any of its
          features, or remove content, where we consider this appropriate for
          technical, editorial or legal reasons. Where reasonably possible, we
          will inform users of material changes.
        </p>
        <p>
          Subject to mandatory legal rights, we are not liable for any loss
          resulting from changes to, suspension of, or discontinuation of the
          service.
        </p>
      </>
    ),
  },
  {
    id: 'terms-changes',
    title: 'Changes to these Terms',
    content: (
      <>
        <p>
          We may update these Terms from time to time to reflect changes to the
          website, its services or legal requirements. We will publish the
          updated version on this page and indicate the date of the last update.
        </p>
        <p>
          Changes take effect when published, unless stated otherwise. Continued
          use of the website after the changes take effect constitutes
          acceptance of the updated Terms. If you do not agree with the changes,
          please stop using the website.
        </p>
        <p>
          We encourage you to review this page periodically to stay informed of
          the current version.
        </p>
      </>
    ),
  },
  {
    id: 'terms-law',
    title: 'Applicable law and jurisdiction',
    content: (
      <>
        <p>
          To the extent permitted by law, these Terms are governed by the laws of
          the People's Democratic Republic of Algeria, without regard to
          conflict-of-law rules.
        </p>
        <p>
          The competent courts in Algeria have jurisdiction over any dispute
          arising out of or relating to these Terms or your use of the website,
          unless mandatory rules, such as consumer protection rules, require
          another forum.
        </p>
        <p>
          If any provision of these Terms is found to be invalid or
          unenforceable, the remaining provisions will continue in effect. Our
          failure to enforce a provision is not a waiver of our right to do so.
        </p>
        <p>
          These Terms, together with the Privacy Policy and Copyright Policy,
          constitute the entire agreement between you and us regarding your use
          of the website.
        </p>
      </>
    ),
  },
  {
    id: 'terms-contact',
    title: 'Contact us',
    content: (
      <>
        <p>
          If you have any questions or comments about these Terms, please
          contact us at:
        </p>
        <p>
          <a href="mailto:contact@techvisiondz.com">
            contact@techvisiondz.com
          </a>
        </p>
        <p>
          You can also use the contact form on our Contact page. We will aim to
          respond as soon as possible.
        </p>
      </>
    ),
  },
]

export function TermsPage() {
  const [searchParams] = useSearchParams()
  const isEnglish = searchParams.get('lang') === 'en'
  const language = isEnglish ? 'en' : 'ar'

  usePageMeta({
    title: isEnglish ? 'Terms and Conditions' : 'شروط الاستخدام',
    description: isEnglish
      ? 'Terms and Conditions for using the TECH VISION DZ website, covering permitted use, intellectual property, user responsibilities, liability and applicable law.'
      : 'شروط استخدام موقع TECH VISION DZ: نطاق الخدمات، الملكية الفكرية، الاستخدام المسموح والمحظور، المسؤوليات، إخلاء المسؤولية، والقانون الواجب التطبيق.',
    canonicalPath: legalPath('/terms', language),
    languageCode: language,
    alternates: legalAlternates('/terms'),
  })

  return (
    <LegalPage
      language={language}
      basePath="/terms"
      title={isEnglish ? 'Terms and Conditions' : 'شروط الاستخدام'}
      eyebrow={isEnglish ? 'Legal information' : 'معلومات قانونية'}
      intro={
        isEnglish ? (
          <>
            <p>
              These Terms and Conditions explain the rules that apply when you
              use the TECH VISION DZ website and its features.
            </p>
            <p>
              Please read them carefully. By using the website, you agree to
              these Terms.
            </p>
          </>
        ) : (
          <>
            <p>
              توضّح هذه الشروط والأحكام القواعد التي تنطبق عند استخدامكم لموقع
              TECH VISION DZ وميزاته.
            </p>
            <p>
              يُرجى قراءتها بعناية. وباستخدامكم للموقع، فإنكم توافقون على هذه
              الشروط.
            </p>
          </>
        )
      }
      lastUpdatedLabel={isEnglish ? 'Last updated' : 'آخر تحديث'}
      lastUpdatedIso={LEGAL_LAST_UPDATED.iso}
      lastUpdatedText={
        isEnglish ? LEGAL_LAST_UPDATED.en : LEGAL_LAST_UPDATED.ar
      }
      tocLabel={isEnglish ? 'On this page' : 'محتويات الصفحة'}
      relatedTitle={isEnglish ? 'Related legal pages' : 'صفحات قانونية ذات صلة'}
      relatedLinks={
        isEnglish
          ? [
              { path: '/copyright-policy', label: 'Copyright Policy' },
              { path: '/privacy-policy', label: 'Privacy Policy' },
            ]
          : [
              { path: '/copyright-policy', label: 'سياسة حقوق النشر' },
              { path: '/privacy-policy', label: 'سياسة الخصوصية' },
            ]
      }
      sections={isEnglish ? termsSectionsEn : termsSectionsAr}
    />
  )
}
