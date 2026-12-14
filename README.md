# حُرّاس الطفولة — النظام الموحد لإدارة الحالات والصون (Child Guardians — Syria)

منصة ويب متكاملة باللغة العربية (**RTL**) وبخط **Rubik** مخصصة لمؤسسة **حُرّاس الطفولة** في سوريا، تجمع بين:
1. **وحدة إدارة الحالات (Case Management):** مصممة وفق سير عمل **Salesforce Nonprofit Cloud** (مسار الـ 5 مراحل التفاعلي، فحص التكرار التلقائي، التبويبات الستة، ولوحة Kanban).
2. **وحدة إدارة الصون (Safeguarding):** مصممة وفق معايير **Blue Data Systems** مع عزل أمني تام، تشفير خادمي **AES-256-GCM**، سجل تسلسل زمني قانوني غير قابل للتعديل (**Chronology**)، وسجل تدقيق (**Audit Log**).
3. **وحدة المراقبة والتقييم (MEAL):** إحصائيات مجمعة ومجهولة الهوية مع تصدير فعلي لملفات **Excel (`.xlsx`)** و **PDF** بخيار **إخفاء الهوية (HMAC-SHA256 PII Anonymization)**.
4. **لوحة السوبر أدمن (Super Admin):** إنشاء وإدارة حسابات الموظفين، توزيع الأدوار الخمسة (RBAC)، وإدارة القوائم المنسدلة (المحافظات السورية الـ 14، أنواع البلاغات، الجهات الشريكة) مع **منع تقني كامل** من فك تشفير أو قراءة بلاغات الصون.

---

## البنية التقنية (Tech Stack)
- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling & Font:** Tailwind CSS v4 + خط `Rubik` العربي (RTL) + Lucide Icons
- **Backend & Database:** Firebase (Authentication, Cloud Firestore مع تفعيل `Offline Persistence` للعمل الميداني، Cloud Storage) + Firebase Admin SDK
- **Encryption:** Node.js `crypto` (`AES-256-GCM` عبر Server Actions)
- **Exports:** `xlsx` (SheetJS) لتوليد ملفات Excel حقيقية بترتيب RTL
- **Security Rules:** `firestore.rules` + `storage.rules` + `src/proxy.ts`

---

## نظام الصلاحيات والأدوار (5 RBAC Roles)
| الدور | الصلاحية |
| :--- | :--- |
| `case_worker` (أخصائي حالة) | إدارة الحالات المسندة إليه فقط (`assignedTo == uid`) + إنشاء بلاغ صون (Write-Only) |
| `case_supervisor` (مشرف حالات) | مراجعة حالات فريقه، إعادة الإسناد، اعتماد الإغلاق والأرشفة (Soft Delete) + إنشاء بلاغ صون |
| `safeguarding_lead` (مسؤول الصون DSL) | الصلاحية الحصرية لفك التشفير والتحقيق وإضافة التسلسل الزمني + قراءة أساسية لملف الطفل |
| `meal_officer` (مسؤول MEAL) | لوحة الإحصائيات المجمعة وتصدير Excel/PDF مجهول الهوية فقط |
| `system_admin` (السوبر أدمن) | إنشاء الموظفين، توزيع الأدوار، وإدارة القوائم المنسدلة — **ممنوع تقنياً** من قراءة بلاغات الصون |

---

## التشغيل المحلي والربط مع Firebase

1. تثبيت الحزم:
```bash
npm install
```

2. نسخ ملف متغيرات البيئة وتعبئة مفاتيح Firebase ومفتاح التشفير:
```bash
cp .env.example .env.local
```

3. توليد مفتاح تشفير `AES-256-GCM` آمن (64 محرف Hex):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

4. تشغيل خادم التطوير:
```bash
npm run dev
```

5. نشر قواعد أمان Firestore و Storage إلى مشروع Firebase:
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

6. البناء الإنتاجي (جاهز للنشر على Vercel):
```bash
npm run build
```
