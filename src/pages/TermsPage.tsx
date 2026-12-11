import { useSearchParams } from 'react-router-dom'
import { LegalPage, type LegalSection } from '../components/LegalPage'
import { usePageMeta } from '../lib/usePageMeta'
import {
  LEGAL_LAST_UPDATED,
  legalAlternates,
  legalPath,
  resolveLegalLanguage,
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

const termsSectionsFr: LegalSection[] = [
  {
    id: 'terms-introduction',
    title: 'Introduction et acceptation',
    content: (
      <>
        <p>
          Les présentes conditions régissent l’utilisation du site TECH VISION DZ
          et précisent vos droits et responsabilités.
        </p>
        <p>
          En utilisant le site, en créant un compte, en publiant un commentaire ou
          en vous abonnant à la newsletter, vous confirmez avoir lu et accepté ces
          conditions. Sinon, n’utilisez pas le site.
        </p>
        <p>« Nous » désigne TECH VISION DZ ; « vous » désigne toute personne qui utilise le site.</p>
      </>
    ),
  },
  {
    id: 'terms-scope',
    title: 'Objet du site et services',
    content: (
      <>
        <p>
          TECH VISION DZ est une plateforme d’information sur la technologie,
          l’intelligence artificielle, les appareils et les logiciels. Elle propose
          des articles, la recherche, des commentaires, un chat, une newsletter et
          un formulaire de contact.
        </p>
        <p>
          Le contenu est fourni à titre informatif. Il ne constitue pas un conseil
          juridique, financier, médical ou technique spécialisé.
        </p>
        <p>Les services peuvent être ajoutés, modifiés ou interrompus.</p>
      </>
    ),
  },
  {
    id: 'terms-intellectual-property',
    title: 'Propriété intellectuelle',
    content: (
      <>
        <p>
          Le contenu original produit par TECH VISION DZ, y compris les textes,
          analyses, designs, éléments visuels et logiciels, ainsi que le nom, le
          logo et l’identité visuelle du site, sont protégés.
        </p>
        <p>
          Les contenus de tiers restent la propriété de leurs titulaires. Ils sont
          utilisés pour l’identification, la citation ou l’attribution permise par
          la loi.
        </p>
        <p>
          Vous conservez la propriété de vos commentaires et messages. En les
          publiant, vous nous accordez une licence non exclusive et gratuite pour
          les stocker et les afficher afin d’exploiter le site.
        </p>
      </>
    ),
  },
  {
    id: 'terms-permitted-use',
    title: 'Utilisation autorisée',
    content: (
      <>
        <p>L’utilisation personnelle et non commerciale est autorisée, notamment :</p>
        <ul>
          <li>consulter le site et lire son contenu ;</li>
          <li>partager les liens des pages ;</li>
          <li>citer de courts extraits avec mention de TECH VISION DZ et un lien vers la page ;</li>
          <li>imprimer ou conserver une copie pour un usage personnel.</li>
        </ul>
        <p>Aucun droit de propriété ne vous est transféré.</p>
      </>
    ),
  },
  {
    id: 'terms-prohibited-use',
    title: 'Utilisations interdites',
    content: (
      <>
        <p>Il est notamment interdit de :</p>
        <ul>
          <li>copier ou republier des parties substantielles du contenu sans autorisation ;</li>
          <li>modifier ou traduire le contenu à des fins commerciales sans autorisation ;</li>
          <li>vendre, concéder ou distribuer le contenu, ou supprimer les mentions de droits ;</li>
          <li>intégrer le site dans un cadre, le copier ou usurper son identité ;</li>
          <li>utiliser des outils automatisés ou surcharger le site ;</li>
          <li>publier des virus, contenus frauduleux, illégaux, abusifs ou diffamatoires ;</li>
          <li>usurper l’identité d’une personne ou d’une organisation ;</li>
          <li>tenter un accès non autorisé aux systèmes, comptes ou données.</li>
        </ul>
        <p>Nous pouvons suspendre l’accès en cas de violation.</p>
      </>
    ),
  },
  {
    id: 'terms-user-responsibilities',
    title: 'Responsabilités de l’utilisateur',
    content: (
      <>
        <ul>
          <li>Fournir des informations exactes et à jour.</li>
          <li>Garder vos identifiants confidentiels et signaler tout usage non autorisé.</li>
          <li>Assumer la responsabilité de l’activité de votre compte.</li>
          <li>Ne publier que des contenus licites et respectueux des droits de tiers.</li>
          <li>Respecter les autres utilisateurs et éviter les données personnelles sensibles.</li>
          <li>Respecter les lois applicables et les droits des tiers.</li>
        </ul>
        <p>
          Nous pouvons retirer les contenus contraires à ces conditions ou à la
          loi, ou en restreindre l’accès, dans les limites permises. Si vous
          agissez pour une organisation, vous confirmez être autorisé à l’engager.
        </p>
      </>
    ),
  },
  {
    id: 'terms-third-parties',
    title: 'Sites et services tiers',
    content: (
      <>
        <p>
          Le site peut contenir des liens externes, des contenus intégrés, des
          publicités et des liens d’affiliation.
        </p>
        <p>
          Nous ne contrôlons pas ces services et ne garantissons ni leur contenu
          ni leur disponibilité. Leur présence n’implique aucun cautionnement.
          Leur utilisation est soumise à leurs propres conditions.
        </p>
        <p>Signalez-nous tout lien rompu ou contenu inapproprié.</p>
      </>
    ),
  },
  {
    id: 'terms-disclaimer',
    title: 'Exclusion et limitation de responsabilité',
    content: (
      <>
        <p>
          Le site et son contenu sont fournis « en l’état » et « selon
          disponibilité », dans les limites permises par la loi. Nous ne
          garantissons pas que le contenu soit complet, exact ou à jour.
        </p>
        <p>
          Dans les limites permises par la loi, nous ne sommes pas responsables
          des dommages directs ou indirects liés à l’utilisation du site, à son
          indisponibilité ou à un service tiers.
        </p>
        <p>
          Rien ici n’exclut une responsabilité qui ne peut l’être légalement, y
          compris les droits impératifs des consommateurs.
        </p>
      </>
    ),
  },
  {
    id: 'terms-availability',
    title: 'Disponibilité et modification du service',
    content: (
      <>
        <p>
          Nous visons une disponibilité continue, sans garantir un accès sans
          erreur ni interruption. La maintenance, les mises à jour de sécurité ou
          les défaillances de prestataires peuvent affecter le service.
        </p>
        <p>
          Nous pouvons modifier, suspendre ou arrêter le site ou certaines
          fonctionnalités, ou retirer du contenu, pour des raisons techniques,
          éditoriales ou légales, et informer les utilisateurs des changements
          importants lorsque cela est possible.
        </p>
        <p>
          Sous réserve des droits impératifs prévus par la loi, nous ne sommes
          pas responsables d’une perte résultant d’une modification, d’une
          suspension ou d’un arrêt du service.
        </p>
      </>
    ),
  },
  {
    id: 'terms-changes',
    title: 'Modifications des conditions',
    content: (
      <>
        <p>
          Ces conditions peuvent être mises à jour. La nouvelle version est
          publiée sur cette page avec la date de mise à jour.
        </p>
        <p>
          Les changements prennent effet à la publication. L’utilisation continue
          vaut acceptation. En cas de désaccord, cessez d’utiliser le site. Nous
          vous invitons à consulter cette page régulièrement.
        </p>
      </>
    ),
  },
  {
    id: 'terms-law',
    title: 'Droit applicable et compétence',
    content: (
      <>
        <p>
          Dans les limites permises par la loi, ces conditions sont régies par le
          droit de la République algérienne démocratique et populaire.
        </p>
        <p>
          Les tribunaux compétents en Algérie connaissent des litiges, sauf règle
          impérative contraire, notamment en matière de consommation.
        </p>
        <p>
          Si une clause est invalide ou inapplicable, les autres restent en
          vigueur. Notre retard à appliquer une clause ne vaut pas renonciation.
          Ces conditions, avec les politiques de confidentialité et de droits
          d’auteur, forment l’accord complet.
        </p>
      </>
    ),
  },
  {
    id: 'terms-contact',
    title: 'Contact',
    content: (
      <>
        <p>Pour toute question sur ces conditions :</p>
        <p>
          <a href="mailto:contact@techvisiondz.com">contact@techvisiondz.com</a>
        </p>
        <p>Vous pouvez aussi utiliser le formulaire de la page Contact.</p>
      </>
    ),
  },
]

const termsSectionsRu: LegalSection[] = [
  {
    id: 'terms-introduction',
    title: 'Введение и принятие',
    content: (
      <>
        <p>
          Эти условия регулируют использование сайта TECH VISION DZ и
          определяют ваши права и обязанности.
        </p>
        <p>
          Используя сайт, создавая аккаунт, публикуя комментарий или подписываясь
          на рассылку, вы подтверждаете, что прочитали и приняли эти условия.
          Если вы не согласны, не используйте сайт.
        </p>
        <p>«Мы» — TECH VISION DZ; «вы» — любой посетитель сайта.</p>
      </>
    ),
  },
  {
    id: 'terms-scope',
    title: 'Назначение сайта и услуги',
    content: (
      <>
        <p>
          TECH VISION DZ — информационная платформа о технологиях, искусственном
          интеллекте, устройствах и программном обеспечении. Сайт публикует
          статьи и предлагает поиск, комментарии, чат, рассылку и форму связи.
        </p>
        <p>
          Материалы носят информационный характер и не являются юридической,
          финансовой, медицинской или узкоспециальной технической консультацией.
        </p>
        <p>Услуги могут добавляться, изменяться или прекращаться.</p>
      </>
    ),
  },
  {
    id: 'terms-intellectual-property',
    title: 'Интеллектуальная собственность',
    content: (
      <>
        <p>
          Оригинальный контент TECH VISION DZ, включая тексты, аналитику, дизайн,
          визуальные элементы и программное обеспечение, а также название, логотип
          и визуальную идентичность сайта, защищены.
        </p>
        <p>
          Права на контент третьих лиц принадлежат их владельцам. Он используется
          для идентификации, цитирования или указания источника в пределах закона.
        </p>
        <p>
          Вы сохраняете права на свои комментарии и сообщения. Публикуя их, вы
          предоставляете нам неисключительную безвозмездную лицензию на хранение
          и показ в целях работы сайта.
        </p>
      </>
    ),
  },
  {
    id: 'terms-permitted-use',
    title: 'Разрешённое использование',
    content: (
      <>
        <p>Разрешено личное некоммерческое использование, в том числе:</p>
        <ul>
          <li>просмотр сайта и чтение материалов;</li>
          <li>обмен ссылками на страницы;</li>
          <li>краткое цитирование с указанием TECH VISION DZ и ссылкой на страницу;</li>
          <li>печать или сохранение одной копии для личного пользования.</li>
        </ul>
        <p>Права собственности на сайт вам не передаются.</p>
      </>
    ),
  },
  {
    id: 'terms-prohibited-use',
    title: 'Запрещённое использование',
    content: (
      <>
        <p>Запрещается, в частности:</p>
        <ul>
          <li>копировать или перепубликовать существенные части контента без разрешения;</li>
          <li>изменять или переводить контент для коммерции без разрешения;</li>
          <li>продавать, лицензировать или распространять контент, удалять уведомления о правах;</li>
          <li>встраивать сайт в рамку, копировать его или выдавать за свой;</li>
          <li>использовать автоматические средства сбора или создавать чрезмерную нагрузку;</li>
          <li>публиковать вирусы, мошеннический, незаконный, оскорбительный или клеветнический контент;</li>
          <li>выдавать себя за другое лицо или организацию;</li>
          <li>пытаться получить несанкционированный доступ к системам, аккаунтам или данным.</li>
        </ul>
        <p>При нарушении мы можем ограничить доступ.</p>
      </>
    ),
  },
  {
    id: 'terms-user-responsibilities',
    title: 'Обязанности пользователя',
    content: (
      <>
        <ul>
          <li>Указывать точные и актуальные сведения.</li>
          <li>Хранить данные входа в тайне и сообщать о несанкционированном доступе.</li>
          <li>Нести ответственность за действия в своём аккаунте.</li>
          <li>Публиковать только законный контент, не нарушающий права третьих лиц.</li>
          <li>Уважать других пользователей и не публиковать чувствительные личные данные.</li>
          <li>Соблюдать применимые законы и права третьих лиц.</li>
        </ul>
        <p>
          Мы можем удалять контент, нарушающий условия или закон. Если вы
          действуете от имени организации, вы подтверждаете свои полномочия.
        </p>
      </>
    ),
  },
  {
    id: 'terms-third-parties',
    title: 'Сайты и услуги третьих сторон',
    content: (
      <>
        <p>
          Сайт может содержать внешние ссылки, встроенный контент, рекламу и
          партнёрские ссылки.
        </p>
        <p>
          Мы не контролируем такие сервисы и не гарантируем их содержание или
          доступность. Их наличие не означает одобрения. Они регулируются своими
          условиями.
        </p>
        <p>Сообщайте о неработающих ссылках или неуместном контенте.</p>
      </>
    ),
  },
  {
    id: 'terms-disclaimer',
    title: 'Отказ и ограничение ответственности',
    content: (
      <>
        <p>
          Сайт и контент предоставляются «как есть» и «по мере доступности» в
          пределах закона. Мы не гарантируем полноту, точность или актуальность.
        </p>
        <p>
          В пределах закона мы не отвечаем за прямые или косвенные убытки,
          связанные с использованием сайта, его недоступностью или услугами
          третьих лиц.
        </p>
        <p>
          Ничто здесь не исключает ответственность, которую нельзя исключить по
          закону, включая обязательные права потребителей.
        </p>
      </>
    ),
  },
  {
    id: 'terms-availability',
    title: 'Доступность и изменения сервиса',
    content: (
      <>
        <p>
          Мы стремимся поддерживать доступность, но не гарантируем бесперебойную
          работу. Обслуживание, обновления безопасности или сбои провайдеров могут
          влиять на сервис.
        </p>
        <p>
          Мы можем изменять, приостанавливать или прекращать сайт или его функции,
          а также удалять контент по техническим, редакционным или правовым
          причинам, сообщая о важных изменениях, когда это возможно.
        </p>
        <p>
          С учётом обязательных прав, предусмотренных законом, мы не отвечаем за
          убытки из-за изменения, приостановки или прекращения сервиса.
        </p>
      </>
    ),
  },
  {
    id: 'terms-changes',
    title: 'Изменения условий',
    content: (
      <>
        <p>
          Условия могут обновляться. Новая версия публикуется на этой странице с
          датой обновления.
        </p>
        <p>
          Изменения вступают в силу с публикации. Дальнейшее использование означает
          согласие. При несогласии прекратите использование сайта. Периодически
          проверяйте эту страницу.
        </p>
      </>
    ),
  },
  {
    id: 'terms-law',
    title: 'Применимое право и юрисдикция',
    content: (
      <>
        <p>
          В пределах закона эти условия регулируются правом Алжирской Народной
          Демократической Республики.
        </p>
        <p>
          Споры рассматривают компетентные суды Алжира, если обязательные нормы,
          например о защите потребителей, не требуют иного.
        </p>
        <p>
          Если одно положение недействительно или неисполнимо, остальные сохраняют
          силу. Наша задержка с применением положения не является отказом от
          права. Эти условия вместе с политикой конфиденциальности и авторских
          прав составляют полное соглашение.
        </p>
      </>
    ),
  },
  {
    id: 'terms-contact',
    title: 'Контакты',
    content: (
      <>
        <p>По вопросам об условиях:</p>
        <p>
          <a href="mailto:contact@techvisiondz.com">contact@techvisiondz.com</a>
        </p>
        <p>Также можно использовать форму на странице «Контакты».</p>
      </>
    ),
  },
]

export function TermsPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))

  const titles = {
    ar: 'شروط الاستخدام',
    en: 'Terms and Conditions',
    fr: 'Conditions d’utilisation',
    ru: 'Условия использования',
  } as const
  const descriptions = {
    ar: 'شروط استخدام موقع TECH VISION DZ: نطاق الخدمات، الملكية الفكرية، الاستخدام المسموح والمحظور، المسؤوليات، إخلاء المسؤولية، والقانون الواجب التطبيق.',
    en: 'Terms and Conditions for using the TECH VISION DZ website, covering permitted use, intellectual property, user responsibilities, liability and applicable law.',
    fr: 'Conditions d’utilisation du site TECH VISION DZ : usage autorisé, propriété intellectuelle, responsabilités, responsabilité et droit applicable.',
    ru: 'Условия использования сайта TECH VISION DZ: разрешённое использование, интеллектуальная собственность, обязанности, ответственность и применимое право.',
  } as const

  usePageMeta({
    title: titles[language],
    description: descriptions[language],
    canonicalPath: legalPath('/terms', language),
    languageCode: language,
    alternates: legalAlternates('/terms'),
  })

  const sections =
    language === 'fr'
      ? termsSectionsFr
      : language === 'ru'
        ? termsSectionsRu
        : language === 'en'
          ? termsSectionsEn
          : termsSectionsAr

  const copy = {
    ar: {
      title: 'شروط الاستخدام',
      eyebrow: 'معلومات قانونية',
      intro:
        'توضّح هذه الشروط والأحكام القواعد التي تنطبق عند استخدامكم لموقع TECH VISION DZ وميزاته. يُرجى قراءتها بعناية. وباستخدامكم للموقع، فإنكم توافقون على هذه الشروط.',
      updated: 'آخر تحديث',
      toc: 'محتويات الصفحة',
      related: 'صفحات قانونية ذات صلة',
      links: [
        { path: '/copyright-policy', label: 'سياسة حقوق النشر' },
        { path: '/privacy-policy', label: 'سياسة الخصوصية' },
      ],
    },
    en: {
      title: 'Terms and Conditions',
      eyebrow: 'Legal information',
      intro:
        'These Terms and Conditions explain the rules that apply when you use the TECH VISION DZ website and its features. Please read them carefully. By using the website, you agree to these Terms.',
      updated: 'Last updated',
      toc: 'On this page',
      related: 'Related legal pages',
      links: [
        { path: '/copyright-policy', label: 'Copyright Policy' },
        { path: '/privacy-policy', label: 'Privacy Policy' },
      ],
    },
    fr: {
      title: 'Conditions d’utilisation',
      eyebrow: 'Informations légales',
      intro:
        'Ces conditions expliquent les règles applicables à l’utilisation du site TECH VISION DZ et de ses fonctionnalités. Veuillez les lire attentivement. En utilisant le site, vous les acceptez.',
      updated: 'Dernière mise à jour',
      toc: 'Sur cette page',
      related: 'Pages légales associées',
      links: [
        { path: '/copyright-policy', label: 'Droits d’auteur' },
        { path: '/privacy-policy', label: 'Confidentialité' },
      ],
    },
    ru: {
      title: 'Условия использования',
      eyebrow: 'Правовая информация',
      intro:
        'Эти условия описывают правила использования сайта TECH VISION DZ и его функций. Пожалуйста, прочитайте их внимательно. Используя сайт, вы принимаете эти условия.',
      updated: 'Последнее обновление',
      toc: 'На этой странице',
      related: 'Связанные правовые страницы',
      links: [
        { path: '/copyright-policy', label: 'Авторские права' },
        { path: '/privacy-policy', label: 'Конфиденциальность' },
      ],
    },
  } as const
  const labels = copy[language]

  return (
    <LegalPage
      language={language}
      basePath="/terms"
      title={labels.title}
      eyebrow={labels.eyebrow}
      intro={<p>{labels.intro}</p>}
      lastUpdatedLabel={labels.updated}
      lastUpdatedIso={LEGAL_LAST_UPDATED.iso}
      lastUpdatedText={LEGAL_LAST_UPDATED[language]}
      tocLabel={labels.toc}
      relatedTitle={labels.related}
      relatedLinks={[...labels.links]}
      sections={sections}
    />
  )
}
