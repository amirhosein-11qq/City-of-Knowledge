# نسخه‌ی اندروید «شهر دانش»

این پوشه یک پروژه‌ی اندروید ساده است: بازی وب در یک `WebView` تمام‌صفحه اجرا می‌شود.

## چرا WebView؟

همه‌ی منطق بازی با Three.js و ماژول‌های ES نوشته شده است. مرورگر اندروید اجازه‌ی اجرای
ماژول‌ها را از `file://` نمی‌دهد، بنابراین صفحه‌ها با
`WebViewAssetLoader` از آدرس امن `https://appassets.androidplatform.net/assets/www/…`
سرو می‌شوند؛ این کار WebGL، `localStorage` و import ماژول‌ها را بدون هیچ تغییر در کد بازی
ممکن می‌کند.

## ساخت خودکار (بدون کامپیوتر)

فایل `.github/workflows/build-apk.yml` در هر push روی شاخه‌ی `main`:

1. فایل‌های بازی (`index.html`، `src/`، `vendor/`) را داخل
   `android/app/src/main/assets/www/` کپی می‌کند.
2. `./gradlew assembleRelease` را اجرا می‌کند.
3. APK را به‌عنوان artifact **و** روی یک GitHub Release با برچسب `apk` می‌گذارد.

فایل نهایی برای نصب: `Shahr-Danesh-Android.apk`.

## ساخت دستی

```bash
# از ریشه‌ی پروژه
mkdir -p android/app/src/main/assets/www
cp -r index.html src vendor android/app/src/main/assets/www/
cp apple-touch-icon.png android/app/src/main/res/drawable/ic_launcher.png

cd android
chmod +x gradlew
./gradlew assembleRelease        # خروجی: app/build/outputs/apk/release/app-release.apk
```

نیازمندی‌ها: JDK 17 و Android SDK (compileSdk 34).

نسخه‌ی نهایی با کلید دیباگ امضا می‌شود تا برای نصب شخصی آماده باشد؛ برای انتشار در Google Play
باید `signingConfig` را با کلید خودتان عوض کنید.

## تنظیمات اپ

- نام بسته: `ir.school.cityofknowledge`
- نام نمایشی: «شهر دانش»
- حداقل اندروید: 7.0 (API 24)
- تمام‌صفحه (immersive)، چرخش آزاد، صفحه روشن می‌ماند.
