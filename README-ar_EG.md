[![headline](docs/assets/headline.png)](https://backstage.io/)

# [Backstage](https://backstage.io)

العربية \| [English](README.md) \| [한국어](README-ko_kr.md) \| [中文版](README-zh_Hans.md) \| [Français](README-fr_FR.md) \| [日本語](README-ja_JP.md)

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![CNCF Status](https://img.shields.io/badge/cncf%20status-incubation-blue.svg)](https://www.cncf.io/projects)
[![Discord](https://img.shields.io/discord/687207715902193673?logo=discord&label=Discord&color=5865F2&logoColor=white)](https://discord.gg/backstage-687207715902193673)
![Code style](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)
[![Codecov](https://img.shields.io/codecov/c/github/backstage/backstage)](https://codecov.io/gh/backstage/backstage)
[![](https://img.shields.io/github/v/release/backstage/backstage)](https://github.com/backstage/backstage/releases)
[![OpenSSF Best Practices](https://bestpractices.coreinfrastructure.org/projects/7678/badge)](https://bestpractices.coreinfrastructure.org/projects/7678)
[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/backstage/backstage/badge)](https://securityscorecards.dev/viewer/?uri=github.com/backstage/backstage)

<div dir="rtl">

## ما هو Backstage؟

[Backstage](https://backstage.io/) إطار عمل (framework) مفتوح المصدر لبناء بوابات المطوّرين (developer portals). يعتمد Backstage على فهرس برمجيات (software catalog) مركزي، فيعيد النظام إلى خدماتك المصغّرة (microservices) وبنيتك التحتية، ويمكّن فرق المنتجات من إطلاق شيفرة عالية الجودة بسرعة دون التنازل عن استقلاليتها.

يوحّد Backstage كل أدوات البنية التحتية والخدمات والتوثيق لديك، ليوفّر بيئة تطوير سلسة من البداية إلى النهاية.

![فهرس البرمجيات](docs/assets/header.png)

يتضمن Backstage مباشرةً دون إعداد إضافي:

- [فهرس البرمجيات في Backstage (Software Catalog)](https://backstage.io/docs/features/software-catalog/) لإدارة كل برمجياتك، مثل الخدمات المصغّرة والمكتبات وخطوط البيانات (data pipelines) والمواقع ونماذج تعلّم الآلة (ML)
- [قوالب البرمجيات في Backstage (Software Templates)](https://backstage.io/docs/features/software-templates/) لإنشاء مشاريع جديدة بسرعة وتوحيد معايير أدواتك وفق أفضل الممارسات في مؤسستك
- [TechDocs في Backstage](https://backstage.io/docs/features/techdocs/) لتسهيل إنشاء التوثيق التقني وصيانته والعثور عليه واستخدامه، باتباع نهج "التوثيق كالشيفرة" (docs like code)
- فضلًا عن منظومة متنامية من [الإضافات (plugins) مفتوحة المصدر](https://github.com/backstage/backstage/tree/master/plugins) التي توسّع قابلية تخصيص Backstage ووظائفه أكثر

أنشأت Spotify مشروع Backstage، لكنه الآن مستضاف لدى [مؤسسة الحوسبة السحابية الأصلية (Cloud Native Computing Foundation — CNCF)](https://www.cncf.io) بوصفه مشروعًا في مستوى الاحتضان (Incubation). لمزيد من المعلومات، راجع [الإعلان](https://backstage.io/blog/2022/03/16/backstage-turns-two#out-of-the-sandbox-and-into-incubation).

## خارطة طريق المشروع

للاطلاع على خارطة طريق المشروع المفصّلة، بما فيها المراحل المُسلَّمة، راجع [خارطة الطريق (roadmap)](https://backstage.io/docs/overview/roadmap).

## سجل التغييرات

توجد ملاحظات الإصدار لكل إصدار من Backstage في [docs/releases](https://github.com/backstage/backstage/tree/master/docs/releases). ولكل حزمة أيضًا سجل تغييرات (changelog) خاص بها، مثل [packages/catalog-model/CHANGELOG.md](https://github.com/backstage/backstage/blob/master/packages/catalog-model/CHANGELOG.md)، يُولَّد من ملفات التغيير (changesets) في طلبات السحب (pull requests). راجع [CONTRIBUTING.md](CONTRIBUTING.md#creating-changesets) للتفاصيل.

## البدء

لبدء استخدام Backstage، راجع [توثيق البدء (Getting Started)](https://backstage.io/docs/getting-started).

## التوثيق

يتضمن توثيق Backstage ما يلي:

- [التوثيق الرئيسي](https://backstage.io/docs)
- [فهرس البرمجيات](https://backstage.io/docs/features/software-catalog/)
- [البنية المعمارية](https://backstage.io/docs/overview/architecture-overview) ([القرارات](https://backstage.io/docs/architecture-decisions/))
- [التصميم لـ Backstage](https://backstage.io/docs/dls/design)
- [Storybook - مكونات واجهة المستخدم](https://backstage.io/storybook)

## المجتمع

للتواصل مع مجتمعنا، يمكنك استخدام الموارد التالية:

- [غرفة الدردشة على Discord](https://discord.gg/backstage-687207715902193673) - احصل على الدعم أو ناقش المشروع
- [المساهمة في Backstage](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md) - ابدأ من هنا إذا أردت المساهمة
- [طلبات التعليقات (RFCs)](https://github.com/backstage/backstage/labels/rfc) - ساعد في رسم التوجه التقني
- [الأسئلة الشائعة (FAQ)](https://backstage.io/docs/faq) - الأسئلة الأكثر تكرارًا
- [مدونة قواعد السلوك](CODE_OF_CONDUCT.md) - هكذا نعمل معًا
- [المتبنّون](ADOPTERS.md) - الشركات التي تستخدم Backstage بالفعل
- [المدونة](https://backstage.io/blog/) - الإعلانات والتحديثات
- [النشرة الإخبارية](https://spoti.fi/backstagenewsletter) - اشترك في نشرتنا البريدية
- [جلسات مجتمع Backstage](https://github.com/backstage/community) - انضم إلى اللقاءات الشهرية واستكشف مجتمع Backstage
- امنحنا نجمة ⭐️ - إذا كنت تستخدم Backstage أو تراه مشروعًا مثيرًا للاهتمام، فسيسعدنا أن تمنحه نجمة ❤️

## الحوكمة

راجع مستند [GOVERNANCE.md](https://github.com/backstage/community/blob/main/GOVERNANCE.md) في مستودع [backstage/community](https://github.com/backstage/community).

## الترخيص

حقوق النشر 2020-2026 © The Backstage Authors. جميع الحقوق محفوظة. تمتلك مؤسسة The Linux Foundation علامات تجارية مسجّلة وتستخدم علامات تجارية. للاطلاع على قائمة العلامات التجارية لمؤسسة The Linux Foundation، يُرجى مراجعة صفحة استخدام العلامات التجارية لدينا: https://www.linuxfoundation.org/trademark-usage

مرخّص بموجب رخصة Apache، الإصدار 2.0: http://www.apache.org/licenses/LICENSE-2.0

## الأمان

يُرجى الإبلاغ عن المشكلات الأمنية الحساسة عبر [برنامج مكافآت الثغرات (bug-bounty)](https://hackerone.com/spotify) الخاص بـ Spotify بدلًا من GitHub.

لمزيد من التفاصيل، راجع [عملية إصدار التحديثات الأمنية](SECURITY.md) الكاملة لدينا.

</div>
