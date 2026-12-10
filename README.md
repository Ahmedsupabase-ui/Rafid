# RAFID — رافد

منصة عربية RTL تجمع رواد الأعمال وأصحاب الأفكار بفرص التمويل والاحتضان والإرشاد والتدريب والأرصدة التقنية.

## التقنية
- React + Vite
- Tailwind CSS
- Supabase Auth + Postgres + Row Level Security
- Vercel للنشر المستمر من GitHub

## تشغيل محلي
```bash
npm install
cp .env.example .env.local
npm run dev
```

أضف قيم Supabase إلى `.env.local`:
- `VITE_SUPABASE_URL`: رابط المشروع.
- `VITE_SUPABASE_ANON_KEY`: المفتاح العام Publishable أو anon. هذا مفتاح واجهة عامة تحكمه سياسات RLS؛ لا تستخدم أبداً مفتاح service_role في المتصفح.

## الوظائف المتصلة بقاعدة البيانات
- إنشاء حساب وتسجيل دخول بالبريد وكلمة المرور.
- إنشاء سجل الملف الشخصي تلقائياً عند التسجيل.
- قراءة دليل الفرص المنشور من جدول `opportunities`.
- إنشاء وتحديث ملف المشروع في `projects`.
- حفظ وإزالة الفرص من `saved_opportunities`.
- إضافة فرص إلى قائمة المتابعة في `applications`.
- سياسات RLS تقصر ملفات المشاريع والمحفوظه والطلبات على أصحابها.

## قاعدة البيانات
الترحيلات موجودة في `supabase/migrations`:
1. `202612100001_initial_schema.sql`: الجداول والسياسات والفرص الأساسية.
2. `202612100002_foreign_key_indexes.sql`: فهارس العلاقات.
3. `202612100003_profile_signup_trigger.sql`: إنشاء الملف الشخصي تلقائياً عند التسجيل.
4. `202612100004_restrict_profile_trigger_function.sql`: منع استدعاء دالة التسجيل مباشرة عبر API.

قاعدة Supabase المرتبطة باسم `rafid` لديها هذه الترحيلات مطبّقة. لا تعِد تنفيذ الترحيلات على قاعدة قائمة يدوياً.

## البناء
```bash
npm run build
npm run preview
```

## النشر على Vercel
اربط المستودع كـ Vite project وأضف المتغيرين `VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` إلى Development وPreview وProduction ثم أعد النشر.

**مهم لتأكيد البريد:** بعد تحديد عنوان الموقع النهائي، أضف عنوان Vercel ضمن Supabase Authentication → URL Configuration → Redirect URLs، واضبط Site URL على النطاق الإنتاجي.

الفرص المنشورة روابطها إلى الجهات الرسمية. مبالغ الدعم والأهلية تقديرية حسب البرنامج، ويجب مراجعة الشروط الرسمية قبل التقديم.
