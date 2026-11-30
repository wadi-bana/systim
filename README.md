# شركة وادي بناء للنقل الدولي — دليل التشغيل

## ملفات التطبيق

- `index.html`: نقطة الدخول إلى التطبيق.
- `2index.html`: صفحة النظام الرئيسية.
- `assets/css/app.css` و`assets/js/app.js`: تنسيقات التطبيق ووظائفه.
- `assets/images/wadi-bina-logo.jpeg`: شعار الشركة.
- `ticket-barcode.html`: إنشاء رموز QR والتحقق من التذاكر.
- `wadi_bana_unified.php`: نسخة PHP مستقلة تعمل بتخزين المتصفح المحلي ولا تستخدم مزامنة Firebase.
- ملفات SQL: مخططات قواعد البيانات العلائقية وأدوات إعدادها.

## ربط Realtime Database

تهيئة Firebase Authentication وRealtime Database موجودة في `assets/js/firebase-auth.js`، وتُحمّل مكتبات Firebase modular من CDN. قاعدة Realtime Database هي مصدر بيانات الفروع، وتستقبل التحديثات عبر المسارات `branches/{branchId}/{section}/{collection}`. تحتفظ الواجهة بنسخة مؤقتة وطابور كتابة محلي للاستخدام دون اتصال؛ وتُرسل التغييرات إلى Firebase عند عودة الاتصال. لا تستخدم الواجهة أحداث تخزين المتصفح لمزامنة التبويبات، إذ تصل التحديثات عبر Firebase.

تسجيل الدخول عبر Firebase Authentication باستخدام البريد الإلكتروني وكلمة المرور، ويُخزَّن الدور والفرع وحالة الحساب في `userProfiles/{uid}` في Realtime Database. فعّل موفر Email/Password من Firebase Console. يحتوي `database.rules.json` على مسودة قواعد مقيدة بالدور والفرع والحساب النشط، لكنها **استبدال كامل** لقواعد RTDB الحالية وتمنع المسارات غير المذكورة. راجعها وقارنها بالقواعد المنشورة، وأنشئ ملف المالك الأول، ثم اختبر الصلاحيات قبل تنفيذ `firebase deploy --only database`. هذه القواعد لم تُنشر تلقائيًا.

## الحسابات والتخزين المحلي

تحتفظ ملفات المستخدمين في Firebase بأسماء المستخدمين والأدوار والفروع، لكن تسجيل الدخول أصبح بالبريد الإلكتروني. كلمات المرور المحلية المجزأة لا يمكن استيرادها إلى Firebase Authentication؛ لكل مستخدم يجب إنشاء حساب Firebase بكلمة مرور جديدة (يمكنه اختيار كلمته القديمة إن كان يعرفها). من شاشة الدخول افتح «ترحيل الحسابات المحلية الحالية» للتحقق بكلمة مرور المالك المحلية وتنزيل قائمة المستخدمين دون كلمات مرور. أضف البريد الإلكتروني لكل حساب، ثم أنشئ الحسابات من لوحة المستخدمين بعد إعداد المالك.

لتهيئة المالك الأول: فعّل Email/Password في Firebase Console، وأنشئ حسابه في Authentication، ثم أضف في Realtime Database ملف `userProfiles/{uid}` يتضمن `username`, `fullName`, `email`, `role: "owner"`, `branchId: "all"`, `active: true`, و`hidden: true`. استخدم UID المعروض للحساب في Authentication. بعد ذلك سجّل الدخول بالبريد وكلمة المرور، ويمكن للمالك والمدير العام إدارة بقية الحسابات من لوحة المستخدمين. إيقاف المستخدم يمنع وصوله إلى بيانات التطبيق؛ حذف الحساب نهائيًا من Authentication يتم من Firebase Console. بيانات التشغيل والطابور دون اتصال فقط هي التي تبقى في تخزين المتصفح.

## التشغيل

1. من مجلد المشروع شغّل `python -m http.server 8000`.
2. افتح `http://localhost:8000/index.html` في المتصفح.
3. للباركود، افتح `ticket-barcode.html`. يحتاج تشغيل الكاميرا إلى HTTPS أو localhost.

تُحوّل الصفحة الرئيسية العنوان القديم `wadibana.system.github.io` إلى `https://wadi-bana.github.io/system/`، كما تدعم روابط `dl` تنزيل صورة التذكرة أو الفاتورة المحددة.

## النشر على Firebase Hosting

بعد تسجيل الدخول إلى Firebase CLI، انشر صفحات التطبيق وملفاته الثابتة إلى المشروع:

```sh
firebase deploy --only hosting --project wadi-bina1
```

يستثني إعداد الاستضافة ملفات PHP وSQL والوثائق والاختبارات. هذا الأمر ينشر Hosting فقط ولا يغير قواعد Realtime Database.

تعمل مصادقة البريد وكلمة المرور من العميل ولا تحتاج Cloud Functions أو خطة Blaze. أمر Hosting أعلاه لا ينشر قواعد قاعدة البيانات. لا تنشر `database.rules.json` قبل مراجعة القواعد الحالية وتهيئة ملف المالك الأول؛ فالنشر يستبدل القواعد الحالية بالكامل.

## ترحيل ملف JSON

توفر `scripts/migrate-legacy-data.js` أداة لتحويل سجل JSON قديم إلى بنية الفروع. ابدأ بتشغيل تجريبي، وأرفق ملف mapping عند اختلاف أسماء الفروع:

```sh
node scripts/migrate-legacy-data.js --input old-data.json --mapping branch-mapping.json
```

تتطلب كتابة الناتج تحديد `--apply --confirm-migration --output migrated-data.json`. تحتفظ الأداة بتقرير للسجلات التي تحتاج إلى ربط فرع يدوي.

## ملفات SQL

تقرأ صفحة الباركود التذاكر من Firebase، وتستخدم نسخة مؤقتة عند انقطاع الاتصال. تُسجل حالات الصعود مباشرة في `ticketCheckIns`، أو في طابور محلي مؤقت ثم تُرسل إلى Firebase عند عودة الاتصال.

تصف `schema.sql` و`database.sql` و`wadi-bana.sql` بنية قواعد البيانات العلائقية، وهي مستقلة عن قاعدة البيانات السحابية المستخدمة في التطبيق الرئيسي.
