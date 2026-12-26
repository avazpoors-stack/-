# {{نام پروژه}}

اسکلت پروژه — از `node studio/cli.mjs new projects/<name>` ساخته شده.

## ۱) مشخصات را قطعی کنید

`project.json` را ویرایش کنید: `id` (ریشهٔ نام‌گذاری فایل‌ها)، `width/height/fps`،
`target_duration`، پالت، و `deliverables`. تغییر fps بعد از شروع کار = برآورد مجدد.

## ۲) شات‌لیست را بنویسید

`shotlist.csv` — یک ردیف برای هر پلان. جمع `seconds` باید `target_duration` باشد
(±۵٪). ستون‌ها در
`skills/writing-script-and-shot-list/references/shotlist-schema.md` توضیح داده شده‌اند.

```bash
node studio/cli.mjs project projects/<name>
```

## ۳) استایل‌بوک

`bible/style-bible.md` را پر کنید: HEXها، مقیاس تایپ، زبان حرکت، شیت چرخشی
شخصیت‌ها. تا وقتی این فایل تأیید نشده (G2)، پلان‌ها را «نهایی» نکنید.

## ۴) انیماتیک بسازید

```bash
node studio/cli.mjs render projects/<name>/scenes/main.mjs --out renders/animatic.mp4 --scale 0.5 --fps 12
node studio/cli.mjs temp-bed --out renders/bed.wav --duration 14.4
node studio/cli.mjs mux --video renders/animatic.mp4 --audio renders/bed.wav --out renders/animatic-sound.mp4
```

`scenes/main.mjs` از CSV می‌خواند و برای هر پلان یک کارت زمان‌بندی‌شده می‌سازد.
وقتی ریتم تأیید شد، `draw()` هر پلان را با استیجینگ واقعی جایگزین کنید — یا برای
هر پلان یک فایل جدا بسازید (`scenes/S02_character.mjs`) و در `main.mjs` ایمپورت کنید.

## ۵) بقیهٔ مسیر

صدا → میکس → رندر → QC. دستورها و گیت‌ها در `docs/02-pipeline.md` و در اسکیل‌ها.

## ساختار

```
project.json      مشخصات و پالت (تک‌منبع حقیقت)
shotlist.csv      ستون فقرات زمان‌بندی
script.md         بیت‌شیت و خطوط (بسازید)
bible/            استایل‌بوک و مراجع شخصیت
storyboard/       پنل‌ها (بسازید)
scenes/main.mjs   انیماتیک کدمحور
audio/            vo, music, sfx, mixes
docs/decisions.md یک خط برای هر تصمیم/گیت
renders/          پروکسی و مستر (گیت‌ایگنور)
```
