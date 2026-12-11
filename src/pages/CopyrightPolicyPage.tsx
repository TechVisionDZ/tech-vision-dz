import { useSearchParams } from 'react-router-dom'
import { LegalPage, type LegalSection } from '../components/LegalPage'
import { usePageMeta } from '../lib/usePageMeta'
import {
  LEGAL_LAST_UPDATED,
  legalAlternates,
  legalPath,
  resolveLegalLanguage,
} from '../lib/legal'

const copyrightSectionsAr: LegalSection[] = [
  {
    id: 'copyright-notice',
    title: 'إشعار حقوق النشر',
    content: (
      <>
        <p>
          © 2026 TECH VISION DZ. جميع الحقوق محفوظة فيما يتعلق بالمحتوى الأصلي
          للموقع، ما لم يُذكر خلاف ذلك.
        </p>
        <p>
          توضّح سياسة حقوق النشر هذه كيفية حماية المحتوى الأصلي لموقع TECH VISION
          DZ، والقيود التي تنطبق على استخدامه، وكيفية الإبلاغ عن أي استخدام غير
          مصرح به.
        </p>
        <p>
          تنطبق هذه السياسة على موقع TECH VISION DZ على الويب ومحتواه، ما لم تنص
          صفحة أو مادة معينة على خلاف ذلك.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-ownership',
    title: 'ملكية محتوى الموقع الأصلي',
    content: (
      <>
        <p>
          المحتوى الأصلي الذي ينتجه فريق TECH VISION DZ أو يُنشئه لحسابه محمي
          بحقوق النشر وغيرها من حقوق الملكية الفكرية. ويشمل ذلك المقالات
          والتحليلات والعناوين والملخصات والتحرير والتصميمات والعناصر البصرية
          التي ننشئها.
        </p>
        <p>
          قد يُنشر بعض المحتوى بترخيص أو بإذن من مالكه. وفي هذه الحالة تبقى
          الحقوق لمالكها الأصلي، ويُشار إلى ذلك حيثما أمكن.
        </p>
        <p>
          لا تعني حماية المحتوى الأصلي للموقع أننا نملك المحتوى المملوك لأطراف
          ثالثة، أو أننا ندّعي حقوقًا عليه.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-materials',
    title: 'المواد المحمية',
    content: (
      <>
        <p>
          تشمل المواد التي قد تكون محمية بحقوق النشر أو حقوق أخرى، حسب طبيعتها:
        </p>
        <ul>
          <li>النصوص والمقالات والأخبار والتحليلات والعناوين والملخصات.</li>
          <li>الصور والرسوم التوضيحية والتصميمات والعناصر البصرية التي ننشئها.</li>
          <li>اسم TECH VISION DZ وشعاره وهويته البصرية.</li>
          <li>تخطيط الموقع وتصميمه والأيقونات والبرمجيات التي نطوّرها.</li>
          <li>المواد الصوتية أو المرئية التي ننتجها، إن وُجدت.</li>
        </ul>
        <p>
          قد تختلف درجة الحماية باختلاف نوع المادة والقانون المعمول به. ولا يعني
          عدم ذكر مادة معينة في هذه القائمة أنها غير محمية.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-restrictions',
    title: 'القيود على الاستخدام',
    content: (
      <>
        <p>ما لم يُسمح صراحةً في هذه السياسة أو بموجب القانون، يُحظر:</p>
        <ul>
          <li>نسخ المحتوى أو إعادة إنتاجه أو إعادة نشره، كليًا أو جزئيًا.</li>
          <li>
            توزيع المحتوى أو بيعه أو ترخيصه أو تأجيره أو إتاحته للغير.
          </li>
          <li>
            تعديل المحتوى أو ترجمته أو إنشاء أعمال مشتقة منه للاستخدام التجاري.
          </li>
          <li>
            إزالة أو تغيير إشعارات حقوق النشر أو أسماء المؤلفين أو المصادر.
          </li>
          <li>تضمين الموقع أو محتواه داخل إطار أو نسخه أو انتحال هويته.</li>
          <li>
            جمع المحتوى أو استخراجه بكميات كبيرة، أو استخدام أدوات آلية لذلك، دون
            إذن.
          </li>
          <li>
            استخدام اسم TECH VISION DZ أو شعاره أو هويته البصرية بطريقة توحي
            برعاية أو شراكة أو ارتباط غير موجود.
          </li>
        </ul>
        <p>
          أي استخدام غير مسموح به صراحةً يتطلب إذنًا كتابيًا مسبقًا منا. ولا يُعدّ
          ذكر المصدر بديلًا عن الحصول على هذا الإذن عندما يكون الإذن مطلوبًا.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-permitted',
    title: 'الاستخدام المسموح والاستثناءات',
    content: (
      <>
        <p>
          يُسمح بالاستخدام التالي، بشرط ألا يتعارض مع هذه السياسة أو القوانين
          المعمول بها:
        </p>
        <ul>
          <li>تصفح الموقع وقراءة محتواه للاستخدام الشخصي غير التجاري.</li>
          <li>مشاركة روابط الصفحات مع الآخرين.</li>
          <li>
            اقتباس مقاطع قصيرة مع ذكر TECH VISION DZ والمصدر ورابط الصفحة
            الأصلية.
          </li>
          <li>طباعة أو حفظ نسخة واحدة للاستخدام الشخصي غير التجاري.</li>
        </ul>
        <p>
          لا تحدّ هذه السياسة من أي استخدام يسمح به القانون، مثل الاقتباس أو النقد
          أو المراجعة أو نقل الأخبار أو التعليم، ضمن الحدود التي يحددها القانون.
        </p>
        <p>
          إذا كنتم ترغبون في استخدام المحتوى لغرض تجاري أو صحفي أو مؤسسي يتجاوز
          ما ذُكر أعلاه، يُرجى التواصل معنا للحصول على إذن مسبق.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-third-party',
    title: 'الملكية الفكرية للطرف الثالث والإسناد',
    content: (
      <>
        <p>
          قد يتضمن الموقع محتوى أو علامات تجارية أو أسماء تجارية أو شعارات أو
          صورًا أو فيديوهات مملوكة لأطراف ثالثة. تبقى جميع الحقوق لأصحابها، ولا
          ندّعي ملكيتها أو رعايتها.
        </p>
        <p>
          قد تُستخدم علامات الشركات والمنتجات المذكورة في المقالات لأغراض التعريف
          أو النقد أو نقل الأخبار أو الإشارة إلى المصدر. ولا يعني ذلك وجود شراكة
          أو تأييد من تلك الشركات أو لصالحها.
        </p>
        <p>
          قد يكون المحتوى المضمّن، مثل مقاطع الفيديو ومنشورات التواصل الاجتماعي،
          مستضافًا لدى مزوّدي خدمات خارجيين ويخضع لشروطهم وسياساتهم. ولا نتحكم في
          هذا المحتوى ولا نضمن توافره.
        </p>
        <p>
          إذا كان الإسناد أو المصدر غير واضح أو غير صحيح، يمكنكم مراسلتنا
          لتصحيحه أو لمراجعة المسألة.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-reporting',
    title: 'الإبلاغ عن انتهاك حقوق النشر',
    content: (
      <>
        <p>
          إذا كنتم تعتقدون أن محتوى منشورًا على موقع TECH VISION DZ ينتهك حقوق
          النشر الخاصة بكم أو بحقوق جهة تمثلونها، يمكنكم إبلاغنا على:
        </p>
        <p>
          <a href="mailto:contact@techvisiondz.com">
            contact@techvisiondz.com
          </a>
        </p>
        <p>
          يرجى إرسال البلاغ بعنوان «Copyright Complaint» أو «شكوى حقوق نشر»،
          وتضمين المعلومات الموضحة في القسم التالي. نرحب بالبلاغات المقدمة من
          مالكي الحقوق أو ممثليهم المفوضين.
        </p>
        <p>
          تصف هذه السياسة إجراء المراجعة الداخلي لدينا. ولا تعني أنها تُقرّ
          بتطبيق إجراء قانوني معين للإخطار والإزالة، أو أن متطلباته تنطبق على
          الموقع، ما لم يكن ذلك ثابتًا بموجب القانون الواجب التطبيق.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-complaint-info',
    title: 'المعلومات التي ينبغي أن يتضمنها البلاغ',
    content: (
      <>
        <p>
          لمساعدتنا على مراجعة البلاغ بفعالية، يُرجى تضمين ما يلي، حسب ما ينطبق:
        </p>
        <ul>
          <li>
            بيانات الاتصال الخاصة بكم: الاسم والبريد الإلكتروني، واسم الجهة التي
            تمثلونها إن وُجدت.
          </li>
          <li>
            وصف العمل أو المادة التي تعتقدون أن حقوقها منتهكة، مع ذكر العنوان
            والنوع.
          </li>
          <li>
            بيان يوضح ملكيتكم للحقوق أو تفويضكم بالتصرف نيابة عن مالك الحقوق.
          </li>
          <li>
            الرابط أو الروابط الدقيقة (URL) للمحتوى الذي تعتقدون أنه منتهك، مع
            وصف موقعه داخل الصفحة إن أمكن.
          </li>
          <li>شرح مختصر لسبب اعتبار الاستخدام غير مصرح به.</li>
          <li>
            بيان بأنكم تبذلون جهدًا معقولًا للتحقق من دقة المعلومات الواردة في
            البلاغ، وأنكم تعتقدون بحسن نية أن الاستخدام غير مصرح به.
          </li>
          <li>توقيع إلكتروني أو ما يعادله، إن أمكن.</li>
        </ul>
        <p>
          يرجى عدم إرسال معلومات شخصية حساسة أو مستندات غير ضرورية للمراجعة.
          وإذا كان البلاغ مقدّمًا نيابة عن جهة أخرى، يُرجى توضيح صفتكم وصلتكم
          بمالك الحقوق.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-review',
    title: 'كيف نراجع البلاغات ونستجيب لها',
    content: (
      <>
        <p>
          سنراجع البلاغات المتعلقة بحقوق النشر ونقيّمها وفق المعلومات المقدمة.
          وقد نطلب توضيحات إضافية أو مستندات تثبت الملكية أو التفويض إذا كانت
          المعلومات غير كافية.
        </p>
        <p>
          إذا رأينا أن البلاغ يستند إلى أساس معقول، فقد نتخذ إجراءات مناسبة، مثل
          إزالة المحتوى أو تقييد الوصول إليه أو تعديله، أو التواصل مع المستخدم
          الذي نشر المحتوى، وذلك بحسب طبيعة الحالة.
        </p>
        <p>
          قد نرفض البلاغ أو نؤجل الإجراء إذا كانت المعلومات غير مكتملة أو غير
          واضحة، أو إذا تبيّن أن الاستخدام مصرح به أو أنه محمي بموجب القانون. وقد
          نعيد المحتوى إذا قدّم المستخدم ما يثبت حقه في استخدامه.
        </p>
        <p>
          قد نتخذ إجراءات إضافية بحق الحسابات التي تنتهك حقوق النشر بشكل متكرر،
          وفق ما تسمح به القوانين المعمول بها. ولا نضمن نتيجة محددة أو مدة معينة
          للمراجعة، لكننا سنبلغكم بالنتيجة حيثما أمكن.
        </p>
        <p>
          نبذل جهدًا معقولًا للحفاظ على سرية المعلومات المقدمة في البلاغ، مع
          مراعاة ما يتطلبه القانون أو ما يلزم للتعامل مع البلاغ.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-contact',
    title: 'التواصل معنا',
    content: (
      <>
        <p>لأي استفسار أو بلاغ يتعلق بحقوق النشر:</p>
        <p>
          <a href="mailto:contact@techvisiondz.com">
            contact@techvisiondz.com
          </a>
        </p>
        <p>
          يمكنكم أيضًا استخدام صفحة «اتصل بنا» في الموقع. يُرجى اختيار عنوان
          واضح للرسالة لتسهيل توجيهها إلى الجهة المختصة.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-updates',
    title: 'تحديثات السياسة وتاريخ السريان',
    content: (
      <>
        <p>
          قد نحدّث سياسة حقوق النشر هذه من وقت لآخر لتعكس تغييرات في المحتوى أو
          الممارسات أو المتطلبات القانونية. وسننشر النسخة المحدثة على هذه الصفحة
          مع بيان تاريخ آخر تحديث.
        </p>
        <p>
          تسري النسخة الحالية من تاريخ السريان المذكور أدناه، ما لم يُذكر خلاف
          ذلك. ويُعدّ استمراركم في استخدام الموقع بعد نشر التحديثات موافقة عليها،
          بالقدر الذي يسمح به القانون.
        </p>
        <p>
          آخر تحديث: 29 أكتوبر 2026. تاريخ السريان: 29 أكتوبر 2026.
        </p>
        <p>
          نشجعكم على مراجعة هذه الصفحة دوريًا للاطلاع على أحدث نسخة.
        </p>
      </>
    ),
  },
]

const copyrightSectionsEn: LegalSection[] = [
  {
    id: 'copyright-notice',
    title: 'Copyright notice',
    content: (
      <>
        <p>
          © 2026 TECH VISION DZ. All rights reserved in respect of the website's
          original content, except where otherwise indicated.
        </p>
        <p>
          This Copyright Policy explains how TECH VISION DZ's original content
          is protected, the restrictions that apply to its use, and how to
          report unauthorised use.
        </p>
        <p>
          This policy applies to the TECH VISION DZ website and its content,
          unless a specific page or item states otherwise.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-ownership',
    title: 'Ownership of original website content',
    content: (
      <>
        <p>
          Original content produced by the TECH VISION DZ team, or created on its
          behalf, is protected by copyright and other intellectual property
          rights. This includes articles, analysis, headlines, summaries,
          editing, designs and the visual elements we create.
        </p>
        <p>
          Some content may be published under a licence or with the permission
          of its owner. In that case, the rights remain with the original owner,
          and this will be indicated where possible.
        </p>
        <p>
          Protection of the website's original content does not mean that we own
          third-party material or claim rights over it.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-materials',
    title: 'Protected materials',
    content: (
      <>
        <p>Depending on their nature, protected materials may include:</p>
        <ul>
          <li>Text, articles, news, analysis, headlines and summaries.</li>
          <li>Images, illustrations, designs and visual elements that we create.</li>
          <li>The TECH VISION DZ name, logo and visual identity.</li>
          <li>The website's layout and design, icons and the software we develop.</li>
          <li>Audio or video material that we produce, where applicable.</li>
        </ul>
        <p>
          The level of protection may vary depending on the type of material and
          the applicable law. The omission of a particular item from this list
          does not mean that it is unprotected.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-restrictions',
    title: 'Restrictions on use',
    content: (
      <>
        <p>
          Unless expressly permitted by this policy or by law, you must not:
        </p>
        <ul>
          <li>Copy, reproduce or republish the content, in whole or in part.</li>
          <li>
            Distribute, sell, license, rent or otherwise make the content
            available to others.
          </li>
          <li>
            Modify, translate or create derivative works from the content for
            commercial use.
          </li>
          <li>
            Remove or alter copyright notices, author names or source
            information.
          </li>
          <li>
            Frame or mirror the website or its content, or misrepresent the
            website as your own.
          </li>
          <li>
            Collect or extract content in bulk, or use automated tools to do so,
            without permission.
          </li>
          <li>
            Use the TECH VISION DZ name, logo or visual identity in a way that
            suggests a sponsorship, partnership or connection that does not
            exist.
          </li>
        </ul>
        <p>
          Any use not expressly permitted requires our prior written permission.
          Attribution does not replace permission where permission is required.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-permitted',
    title: 'Permitted use and exceptions',
    content: (
      <>
        <p>
          The following uses are permitted, provided they do not conflict with
          this policy or applicable law:
        </p>
        <ul>
          <li>
            Browsing the website and reading its content for personal,
            non-commercial use.
          </li>
          <li>Sharing links to pages with others.</li>
          <li>
            Quoting short excerpts with attribution to TECH VISION DZ, the
            source and a link to the original page.
          </li>
          <li>
            Printing or saving a single copy for personal, non-commercial use.
          </li>
        </ul>
        <p>
          This policy does not limit any use permitted by law, such as quotation,
          criticism, review, news reporting or education, within the limits set
          by law.
        </p>
        <p>
          If you wish to use the content for a commercial, journalistic or
          institutional purpose beyond the uses above, please contact us for
          prior permission.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-third-party',
    title: 'Third-party intellectual property and attribution',
    content: (
      <>
        <p>
          The website may include content, trademarks, trade names, logos, images
          or videos owned by third parties. All rights remain with their
          respective owners, and we do not claim ownership or endorsement.
        </p>
        <p>
          Company and product marks mentioned in articles may be used for
          identification, criticism, news reporting or attribution. This does not
          imply any partnership with or endorsement by those companies.
        </p>
        <p>
          Embedded content, such as videos and social media posts, may be hosted
          by external service providers and is subject to their terms and
          policies. We do not control that content and do not guarantee its
          availability.
        </p>
        <p>
          If attribution or source information is unclear or incorrect, you can
          contact us so that we can correct or review the matter.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-reporting',
    title: 'Reporting copyright infringement',
    content: (
      <>
        <p>
          If you believe that content published on the TECH VISION DZ website
          infringes your copyright, or the rights of an organisation you
          represent, you can report it to:
        </p>
        <p>
          <a href="mailto:contact@techvisiondz.com">
            contact@techvisiondz.com
          </a>
        </p>
        <p>
          Please send your report with the subject “Copyright Complaint” and
          include the information set out in the next section. We welcome reports
          from rights holders and their authorised representatives.
        </p>
        <p>
          This policy describes our internal review process. It does not state
          that any particular statutory notice-and-takedown procedure applies to
          the website, or adopt its requirements, unless this is established
          under applicable law.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-complaint-info',
    title: 'Information a copyright complaint should include',
    content: (
      <>
        <p>
          To help us review a report effectively, please include the following,
          as applicable:
        </p>
        <ul>
          <li>
            Your contact details: your name, email address and, if applicable,
            the organisation you represent.
          </li>
          <li>
            A description of the work or material you believe is infringed,
            including its title and type.
          </li>
          <li>
            A statement explaining that you own the rights or are authorised to
            act on behalf of the rights holder.
          </li>
          <li>
            The exact URL or URLs of the content you believe is infringing, and,
            where possible, a description of where it appears on the page.
          </li>
          <li>A brief explanation of why you consider the use unauthorised.</li>
          <li>
            A statement that you have made reasonable efforts to verify the
            accuracy of the information in your report and that you believe in
            good faith that the use is unauthorised.
          </li>
          <li>An electronic signature or equivalent, where possible.</li>
        </ul>
        <p>
          Please do not send sensitive personal information or documents that
          are not necessary for the review. If you are reporting on behalf of
          another party, please explain your role and your relationship to the
          rights holder.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-review',
    title: 'How we may review and respond to reports',
    content: (
      <>
        <p>
          We will review copyright reports and assess them on the basis of the
          information provided. We may request further clarification or documents
          showing ownership or authorisation if the information is insufficient.
        </p>
        <p>
          If we consider that a report has a reasonable basis, we may take
          appropriate action, such as removing, restricting or amending the
          content, or contacting the user who published it, depending on the
          circumstances.
        </p>
        <p>
          We may decline a report or delay action if the information is
          incomplete or unclear, or if the use appears to be authorised or
          protected by law. We may restore content if the user provides evidence
          of their right to use it.
        </p>
        <p>
          We may take further action against accounts that repeatedly infringe
          copyright, in accordance with applicable law. We do not guarantee a
          particular outcome or review period, but we will inform you of the
          outcome where possible.
        </p>
        <p>
          We will make reasonable efforts to keep information provided in a
          report confidential, subject to legal requirements and what is
          necessary to handle the report.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-contact',
    title: 'Contact us',
    content: (
      <>
        <p>For any question or report relating to copyright:</p>
        <p>
          <a href="mailto:contact@techvisiondz.com">
            contact@techvisiondz.com
          </a>
        </p>
        <p>
          You can also use the Contact page on the website. Please use a clear
          subject line so that your message can be directed to the appropriate
          person.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-updates',
    title: 'Policy updates and effective date',
    content: (
      <>
        <p>
          We may update this Copyright Policy from time to time to reflect
          changes in content, practices or legal requirements. We will publish
          the updated version on this page and indicate the date of the last
          update.
        </p>
        <p>
          The current version takes effect on the effective date stated below,
          unless stated otherwise. Continued use of the website after updates are
          published constitutes acceptance of them to the extent permitted by
          law.
        </p>
        <p>Last updated: 29 October 2026. Effective date: 29 October 2026.</p>
        <p>
          We encourage you to review this page periodically to stay informed of
          the current version.
        </p>
      </>
    ),
  },
]

const copyrightSectionsFr: LegalSection[] = [
  {
    id: 'copyright-notice',
    title: 'Avis de droits d’auteur',
    content: (
      <>
        <p>© 2026 TECH VISION DZ. Tous droits réservés sur le contenu original du site, sauf mention contraire.</p>
        <p>
          Cette politique décrit la protection du contenu original, les limites
          d’utilisation et la procédure de signalement.
        </p>
        <p>Elle s’applique au site TECH VISION DZ et à son contenu.</p>
      </>
    ),
  },
  {
    id: 'copyright-ownership',
    title: 'Propriété du contenu original',
    content: (
      <>
        <p>
          Le contenu produit par TECH VISION DZ, dont les articles, analyses,
          titres, résumés, éditoriaux, designs et éléments visuels, est protégé par
          le droit d’auteur et les autres droits de propriété intellectuelle.
        </p>
        <p>
          Les contenus publiés sous licence ou avec autorisation restent la
          propriété de leur titulaire, ce qui est indiqué lorsque possible.
        </p>
        <p>Nous ne revendiquons aucun droit sur les contenus de tiers.</p>
      </>
    ),
  },
  {
    id: 'copyright-materials',
    title: 'Éléments protégés',
    content: (
      <>
        <p>Selon leur nature, les éléments protégés comprennent :</p>
        <ul>
          <li>textes, articles, actualités, analyses, titres et résumés ;</li>
          <li>images, illustrations, designs et éléments visuels créés par nous ;</li>
          <li>nom, logo et identité visuelle de TECH VISION DZ ;</li>
          <li>mise en page, design, icônes et logiciels développés par nous ;</li>
          <li>contenus audio ou vidéo produits par nous, le cas échéant.</li>
        </ul>
        <p>Cette liste n’est pas exhaustive.</p>
      </>
    ),
  },
  {
    id: 'copyright-restrictions',
    title: 'Restrictions d’utilisation',
    content: (
      <>
        <p>Sauf autorisation expresse ou exception légale, il est interdit de :</p>
        <ul>
          <li>copier, reproduire ou republier le contenu, en tout ou partie ;</li>
          <li>distribuer, vendre, louer ou concéder le contenu ;</li>
          <li>modifier ou traduire le contenu pour un usage commercial ;</li>
          <li>supprimer les mentions de droits, d’auteur ou de source ;</li>
          <li>intégrer le site dans un cadre, le copier ou usurper son identité ;</li>
          <li>collecter le contenu en masse ou avec des outils automatisés ;</li>
          <li>utiliser le nom ou le logo d’une manière suggérant un partenariat inexistant.</li>
        </ul>
        <p>La mention de la source ne remplace pas une autorisation requise.</p>
      </>
    ),
  },
  {
    id: 'copyright-permitted',
    title: 'Utilisation autorisée et exceptions',
    content: (
      <>
        <p>Sont autorisés, dans le respect de la loi :</p>
        <ul>
          <li>la consultation personnelle et non commerciale ;</li>
          <li>le partage de liens ;</li>
          <li>la citation courte avec mention de TECH VISION DZ, de la source et du lien ;</li>
          <li>l’impression ou la conservation d’une copie personnelle.</li>
        </ul>
        <p>
          Les exceptions légales de citation, critique, revue, information ou
          enseignement restent applicables. Tout autre usage nécessite un accord.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-third-party',
    title: 'Contenus de tiers et attribution',
    content: (
      <>
        <p>
          Le site peut contenir des contenus, marques, noms commerciaux, logos,
          images ou vidéos de tiers. Tous les droits restent à leurs titulaires.
        </p>
        <p>
          Les marques citées le sont à des fins d’identification, de critique ou
          d’information, sans partenariat ni approbation.
        </p>
        <p>
          Les contenus intégrés sont hébergés par des fournisseurs externes et
          soumis à leurs conditions. Si une attribution ou une source est peu
          claire ou incorrecte, contactez-nous pour la corriger ou examiner la
          question.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-reporting',
    title: 'Signaler une atteinte',
    content: (
      <>
        <p>
          Si vous estimez qu’un contenu enfreint vos droits, écrivez à :
        </p>
        <p>
          <a href="mailto:contact@techvisiondz.com">contact@techvisiondz.com</a>
        </p>
                  <p>
            Indiquez « Copyright Complaint » et les informations du point suivant.
            Les signalements des titulaires de droits ou de leurs représentants
            autorisés sont les bienvenus.
          </p>
      </>
    ),
  },
  {
    id: 'copyright-complaint-info',
    title: 'Informations à fournir',
    content: (
      <>
        <p>Joignez si possible :</p>
        <ul>
          <li>votre nom et vos coordonnées ;</li>
          <li>l’œuvre concernée et votre qualité ;</li>
          <li>l’adresse précise du contenu contesté ;</li>
          <li>une explication de l’atteinte alléguée ;</li>
          <li>une déclaration de bonne foi et l’autorisation de traiter la demande.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'copyright-review',
    title: 'Examen interne',
    content: (
      <>
        <p>
          Nous examinons les signalements et pouvons demander des précisions,
          retirer ou restreindre le contenu, ou corriger l’attribution. Cette
          procédure interne ne remplace pas les voies légales.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-contact',
    title: 'Contact',
    content: (
      <>
        <p>Pour toute question sur cette politique : contact@techvisiondz.com.</p>
      </>
    ),
  },
  {
    id: 'copyright-updates',
    title: 'Mises à jour',
    content: (
      <>
        <p>
          Cette politique peut être mise à jour ; la nouvelle version est publiée
          sur cette page avec la date de mise à jour.
        </p>
      </>
    ),
  },
]

const copyrightSectionsRu: LegalSection[] = [
  {
    id: 'copyright-notice',
    title: 'Уведомление об авторских правах',
    content: (
      <>
        <p>© 2026 TECH VISION DZ. Все права на оригинальный контент сайта защищены, если не указано иное.</p>
        <p>
          Эта политика описывает защиту оригинального контента, ограничения
          использования и порядок сообщения о нарушениях.
        </p>
        <p>Политика относится к сайту TECH VISION DZ и его контенту.</p>
      </>
    ),
  },
  {
    id: 'copyright-ownership',
    title: 'Права на оригинальный контент',
    content: (
      <>
        <p>
          Контент, созданный TECH VISION DZ, включая статьи, аналитику, заголовки,
          резюме, редакционные материалы, дизайн и визуальные элементы, защищён
          авторским правом и другими правами интеллектуальной собственности.
        </p>
        <p>
          Контент, опубликованный по лицензии или с разрешения, остаётся
          собственностью правообладателя.
        </p>
        <p>Мы не претендуем на права третьих лиц.</p>
      </>
    ),
  },
  {
    id: 'copyright-materials',
    title: 'Защищаемые материалы',
    content: (
      <>
        <p>В зависимости от характера защищаемые материалы включают:</p>
        <ul>
          <li>тексты, статьи, новости, аналитику, заголовки и резюме;</li>
          <li>созданные нами изображения, иллюстрации, дизайн и визуальные элементы;</li>
          <li>название, логотип и визуальную идентичность TECH VISION DZ;</li>
          <li>вёрстку, дизайн, иконки и разработанное нами программное обеспечение;</li>
          <li>созданные нами аудио- или видеоматериалы, если они есть.</li>
        </ul>
        <p>Список не является исчерпывающим.</p>
      </>
    ),
  },
  {
    id: 'copyright-restrictions',
    title: 'Ограничения использования',
    content: (
      <>
        <p>Без прямого разрешения или законного исключения запрещается:</p>
        <ul>
          <li>копировать, воспроизводить или перепубликовать контент полностью или частично;</li>
          <li>распространять, продавать, сдавать в аренду или лицензировать контент;</li>
          <li>изменять или переводить контент для коммерческого использования;</li>
          <li>удалять уведомления об авторских правах, авторе или источнике;</li>
          <li>встраивать сайт в рамку, копировать его или выдавать за свой;</li>
          <li>собирать контент массово или автоматическими средствами;</li>
          <li>использовать название или логотип так, будто существует партнёрство.</li>
        </ul>
        <p>Указание источника не заменяет необходимое разрешение.</p>
      </>
    ),
  },
  {
    id: 'copyright-permitted',
    title: 'Разрешённое использование и исключения',
    content: (
      <>
        <p>Разрешается в пределах закона:</p>
        <ul>
          <li>личный некоммерческий просмотр;</li>
          <li>обмен ссылками;</li>
          <li>краткое цитирование с указанием TECH VISION DZ, источника и ссылки;</li>
          <li>печать или сохранение одной личной копии.</li>
        </ul>
        <p>
          Законные исключения для цитирования, критики, обзора, новостей и
          обучения сохраняются. Иное использование требует разрешения.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-third-party',
    title: 'Контент третьих лиц и указание источника',
    content: (
      <>
        <p>
          Сайт может содержать контент, товарные знаки, названия, логотипы,
          изображения или видео третьих лиц. Все права принадлежат их владельцам.
        </p>
        <p>
          Упоминание брендов служит идентификации, критике или информированию и
          не означает партнёрства или одобрения.
        </p>
        <p>
          Встроенный контент размещён у внешних провайдеров и подчиняется их
          условиям. Если указание источника или авторства неясно или неверно,
          напишите нам для исправления или проверки.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-reporting',
    title: 'Сообщение о нарушении',
    content: (
      <>
        <p>Если контент нарушает ваши права, напишите на:</p>
        <p>
          <a href="mailto:contact@techvisiondz.com">contact@techvisiondz.com</a>
        </p>
        <p>
          Укажите тему «Copyright Complaint» и сведения из следующего раздела.
          Мы принимаем обращения правообладателей и их уполномоченных
          представителей.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-complaint-info',
    title: 'Необходимые сведения',
    content: (
      <>
        <p>По возможности приложите:</p>
        <ul>
          <li>ваше имя и контактные данные;</li>
          <li>произведение и ваши права на него;</li>
          <li>точный адрес спорного контента;</li>
          <li>описание предполагаемого нарушения;</li>
          <li>заявление о добросовестности и разрешение рассмотреть запрос.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'copyright-review',
    title: 'Внутренняя проверка',
    content: (
      <>
        <p>
          Мы рассматриваем обращения, можем запросить уточнения, удалить или
          ограничить контент либо исправить указание источника. Эта внутренняя
          процедура не заменяет законные способы защиты.
        </p>
      </>
    ),
  },
  {
    id: 'copyright-contact',
    title: 'Контакты',
    content: (
      <>
        <p>По вопросам политики: contact@techvisiondz.com.</p>
      </>
    ),
  },
  {
    id: 'copyright-updates',
    title: 'Обновления',
    content: (
      <>
        <p>
          Политика может обновляться; новая версия публикуется на этой странице с
          датой обновления.
        </p>
      </>
    ),
  },
]

export function CopyrightPolicyPage() {
  const [searchParams] = useSearchParams()
  const language = resolveLegalLanguage(searchParams.get('lang'))

  const copy = {
    ar: {
      title: 'سياسة حقوق النشر',
      description: 'سياسة حقوق النشر في TECH VISION DZ: ملكية المحتوى الأصلي، الاستخدام المسموح، مواد الأطراف الثالثة، وإجراءات الإبلاغ عن انتهاكات حقوق النشر.',
      eyebrow: 'معلومات قانونية',
      intro: 'توضّح هذه السياسة المواد المحمية على موقع TECH VISION DZ، وكيفية استخدامها، وكيفية الإبلاغ عن أي مسألة تتعلق بحقوق النشر. كما توضّح كيفية التمييز بين محتوانا الأصلي والمواد المملوكة لأطراف ثالثة.',
      updated: 'آخر تحديث',
      toc: 'محتويات الصفحة',
      related: 'صفحات قانونية ذات صلة',
      links: [
        { path: '/terms', label: 'شروط الاستخدام' },
        { path: '/privacy-policy', label: 'سياسة الخصوصية' },
      ],
    },
    en: {
      title: 'Copyright Policy',
      description: 'Copyright Policy for TECH VISION DZ, explaining ownership of original content, permitted use, third-party material and how to report copyright concerns.',
      eyebrow: 'Legal information',
      intro: 'This policy explains which materials on the TECH VISION DZ website are protected, how they may be used, and how to report a copyright concern. It also explains how we distinguish our original content from material owned by third parties.',
      updated: 'Last updated',
      toc: 'On this page',
      related: 'Related legal pages',
      links: [
        { path: '/terms', label: 'Terms and Conditions' },
        { path: '/privacy-policy', label: 'Privacy Policy' },
      ],
    },
    fr: {
      title: 'Politique de droits d’auteur',
      description: 'Politique de droits d’auteur de TECH VISION DZ : propriété du contenu original, usage autorisé, contenus de tiers et signalement.',
      eyebrow: 'Informations légales',
      intro: 'Cette politique décrit les éléments protégés du site TECH VISION DZ, leur utilisation autorisée et la procédure de signalement. Elle explique aussi la distinction entre notre contenu original et les contenus de tiers.',
      updated: 'Dernière mise à jour',
      toc: 'Sur cette page',
      related: 'Pages légales associées',
      links: [
        { path: '/terms', label: 'Conditions d’utilisation' },
        { path: '/privacy-policy', label: 'Confidentialité' },
      ],
    },
    ru: {
      title: 'Политика авторских прав',
      description: 'Политика авторских прав TECH VISION DZ: права на оригинальный контент, разрешённое использование, материалы третьих лиц и сообщение о нарушениях.',
      eyebrow: 'Правовая информация',
      intro: 'Эта политика описывает защищаемые материалы сайта TECH VISION DZ, разрешённое использование и порядок сообщения о нарушениях. Она также объясняет различие между нашим оригинальным контентом и материалами третьих лиц.',
      updated: 'Последнее обновление',
      toc: 'На этой странице',
      related: 'Связанные правовые страницы',
      links: [
        { path: '/terms', label: 'Условия использования' },
        { path: '/privacy-policy', label: 'Конфиденциальность' },
      ],
    },
  } as const
  const labels = copy[language]

  usePageMeta({
    title: labels.title,
    description: labels.description,
    canonicalPath: legalPath('/copyright-policy', language),
    languageCode: language,
    alternates: legalAlternates('/copyright-policy'),
  })

  const sections =
    language === 'fr'
      ? copyrightSectionsFr
      : language === 'ru'
        ? copyrightSectionsRu
        : language === 'en'
          ? copyrightSectionsEn
          : copyrightSectionsAr

  return (
    <LegalPage
      language={language}
      basePath="/copyright-policy"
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
