# «جادوی نوروز» — پروژهٔ نمونهٔ موتور آموزشی

Prospect 3 · درس ۳ · ۸ دقیقه و ۲۴ ثانیه · ۱۹۲۰×۱۰۸۰ · ۲۴ فریم

این پوشه نشان می‌دهد خط تولید چطور یک درس را **فیلم** می‌کند: شش صحنه، چهار موتور،
یک جدول زمانی. هر عددی که در `shotlist.csv` است، همان عددی است که کد رندر می‌کند.

```
project.json        قفل مشخصات: هدف‌های آموزشی، پالت، گیت‌ها
shotlist.csv        ۲۶ نما، جمعاً ۵۰۴ ثانیه (گیت: باید با target_duration بخواند)
script.md           فیلم‌نامه + فهرست ۳۲ خط گفتار برای ضبط
bible/style-bible.md  پالت، شخصیت‌ها، قواعد کارت و حرکت
scenes/             کد شش صحنه + cast.mjs + film.mjs
```

## چهار موتور

| موتور | فایل | چه می‌دهد |
|---|---|---|
| **Story** | `scenes/s01…s05` + `#studio/sets.mjs` | لوکیشن، شخصیت، حرکت، گفتار |
| **Grammar** | `scenes/s02`, `s03`, `s04` + `#studio/teach.mjs` | خطا ← اصلاح ← قانون ← کاربرد |
| **Visual Teaching** | `#studio/teach.mjs` | کارت، هایلایت اندازه‌گیری‌شده، فلش آهنگ، مکث خواندن |
| **Quiz** | `scenes/s06` | ۵ پرسش، مکث ۲٫۶ ثانیه‌ای، نمایش پاسخ |

## اجرا

```bash
# اعتبارسنجی شات‌لیست (گیت)
node studio/cli.mjs project projects/nowruz

# یک فریم برای بازبینی — هر لحظه از فیلم
node studio/cli.mjs still projects/nowruz/scenes/film.mjs --time 100 --out renders/s.png --guides

# پروکسی کل فیلم (~۴ دقیقه، ۹۶۰×۵۴۰)
node studio/cli.mjs render projects/nowruz/scenes/film.mjs \
  --out renders/nowruz-proxy.mp4 --scale 0.5 --fps 12 --crf 26

# یک صحنه با کیفیت نهایی (S02، ثانیهٔ ۵۸ تا ۱۵۴)
node studio/cli.mjs render projects/nowruz/scenes/film.mjs \
  --out renders/nowruz-s02.mp4 --from 58 --to 154 --crf 19
```

زمان‌سنجیِ اندازه‌گیری‌شده روی ۲ هستهٔ CPU: پروکسی ≈ ۲۰ فریم بر ثانیه،
مستر ۱۰۸۰p ≈ ۶ فریم بر ثانیه. یعنی ۱۲٬۰۹۶ فریم مستر ≈ ۳۳ دقیقه رندر. برای همین
همیشه اول پروکسی، بعد فقط نماهای تأییدشده با کیفیت نهایی.

## جایی که باید دست ببرید

1. **صدا.** فیلم فعلاً بی‌صدا است. ۳۲ خط گفتار در `script.md` آمادهٔ ضبط است؛
   بعد از ضبط: `cli vo-plan --script … --srt renders/vo.srt` و `cli mux --target -14`.
2. **متن‌ها.** اگر جمله‌ای را عوض کردید، همان جمله در `shotlist.csv` و در صحنهٔ
   مربوطه هم باید عوض شود؛ وگرنه کارت و صدا از هم جدا می‌افتند.
3. **گیت‌ها.** `project.json` → `gates` فقط با تأیید واقعی باز می‌شود. `picture_locked`
   و `audio_approved` هنوز `false` هستند.
