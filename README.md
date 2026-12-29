# Milk Business হিসাব — Poran Studio

ডেইরি ও দুধ ব্যবসার পূর্ণাঙ্গ হিসাব রাখার জন্য তৈরি অফলাইন-ফার্স্ট, Firebase-সমন্বিত বাংলা অ্যাপ (Web / PWA এবং Capacitor Android APK/AAB)।

- **Developer:** Poran Studio
- **Application Name:** Milk Business হিসাব
- **Language:** বাংলা (Bengali)
- **Currency:** BDT (৳)
- **Android Package ID:** `com.poranstudio.milkbusinesshisab`

## মূল ফিচারসমূহ
- **Home Dashboard (Cow & Milk Theme):** Daily Target progress ring, দুধ বিক্রি (লিটার ও টাকা), জমা টাকা, আজকের খরচ, ক্রেতার কাছে বাকি, ৪টি Quick Action বাটন, Recharts AreaChart সহ `ব্যবসার সারসংক্ষেপ` এবং রিয়েল `সাম্প্রতিক কার্যক্রম`।
- **Google Sign-In & Firebase Cloud Sync:** প্রতিটি ব্যবহারকারীর হিসাব তার নিজস্ব Firebase User ID দিয়ে সুরক্ষিত (`firestore.rules`)। অফলাইন-ফার্স্ট লোড ও conflict-safe সিঙ্ক।
- **Milk Sales & Customer Ledger:** কাস্টমার নিবন্ধন, একই দিনে একাধিক বিক্রি, আংশিক পেমেন্ট, রিয়েল-টাইম বকেয়া হিসাব, সম্পাদনা ও মুছে ফেলা।
- **Market Expenses:** পশু খাদ্য, ভূষি, খৈল, বুট, ওষুধ ইত্যাদি ক্যাটাগরি, ইউনিট-ভিত্তিক বা সরাসরি মোট টাকা, কাস্টম ক্যাটাগরি।
- **Reports:** দৈনিক, সাপ্তাহিক, মাসিক ও বাৎসরিক রিপোর্ট (বিক্রি, আদায়, খরচ, সম্ভাব্য লাভ ও ক্যাশ ফ্লো)।
- **Unified Transactions (`লেনদেন`):** সব বিক্রি, পেমেন্ট ও খরচ এক জায়গায় সার্চ/ফিল্টারসহ।
- **In-App APK Update (GitHub Releases):** কেবল প্রকৃত নতুন Release পাওয়া গেলেই লাল আপডেট ব্যাজ দেখায় এবং ডাউনলোডের আগে নিরাপদ Android ইনস্টল নিশ্চিতকরণ দেখায়।
- **Backup & Settings:** JSON ব্যাকআপ/রিস্টোর, ডার্ক/লাইট মোড, তারিখ ফরম্যাট, ডিফল্ট দুধের দর ও দৈনিক টার্গেট।

## লোকাল টেস্ট ও বিল্ড
```bash
npm install
npm test
npm run lint
npm run build
```

Firestore নিরাপত্তা নিয়ম যাচাই:
```bash
npx eslint --config eslint.config.mjs firestore.rules
```

## GitHub-এ কোড Push করার নিয়ম
AI Studio-এর **GitHub বাটন** দিয়ে সরাসরি সংযুক্ত করতে পারেন, অথবা আপনার কম্পিউটারে নিচের কমান্ড চালান:
```bash
git init
git add .
git commit -m "feat: Milk Business হিসাব v1.0.0 by Poran Studio"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

নতুন Release APK/AAB তৈরি করতে:
```bash
git tag v1.0.0
git push origin v1.0.0
```

## GitHub Actions Secrets (সাইনড Release APK ও AAB-এর জন্য)
Repository → **Settings → Secrets and variables → Actions**-এ নিচের Secret গুলো যোগ করুন:
- `GOOGLE_SERVICES_JSON_B64` — Firebase Console থেকে ডাউনলোড করা `google-services.json`-এর Base64
- `ANDROID_KEYSTORE_BASE64` — আপনার `.jks` রিলিজ কি-স্টোরের Base64
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

> Signing Secrets না থাকলে GitHub Actions স্বয়ংক্রিয়ভাবে **Debug APK** ও **Debug AAB** তৈরি করবে। কোনো Secret Key সোর্স কোডে সংরক্ষণ করবেন না।

## Firebase কনফিগারেশন
বিস্তারিত Firebase ডেটা স্ট্রাকচার, Security Rules এবং সেটআপ নির্দেশনার জন্য দেখুন: [`FIREBASE_SETUP.md`](./FIREBASE_SETUP.md)।
