# «جادوی نوروز» — قسمت ۳ سریال «خانهٔ سارا»

> این پروژه همان **قسمت سوم** سریال است: فیلم‌نامهٔ فصل [`docs/series/ep-03.md`](../../docs/series/ep-03.md)،
> دیزاین و لحن صداها [`docs/series/voices.md`](../../docs/series/voices.md)، فهرست فصل
> [`docs/series/INDEX.md`](../../docs/series/INDEX.md). کارهای باقی‌ماندهٔ این قسمت در
> [`docs/series/production.md`](../../docs/series/production.md) §۵.
>
> پایین‌تر، همان سند از دیدِ موتور رندر است: چطور یک درس به فیلم تبدیل می‌شود.

**Prospect 3 (پایهٔ نهم) · درس ۳: «Festivals and Ceremonies»** · ۸ دقیقه و ۲۴ ثانیه · ۱۹۲۰×۱۰۸۰ · ۲۴ فریم

درس سوم کتاب زبان کلاس نهم سه چیز می‌خواهد و همین سه چیز در فیلم آموزش داده می‌شود:
حال ساده با `do/does`، صفت‌های ملکی، و آهنگ صعودی در پرسش‌های بله/خیر
(واژگان درس: festival, ceremony, fireworks, national anthem, …).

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
| **Performance** | `#studio/perform.mjs` | هر بازیگر یک «نوای حرکت» دارد: راه‌رفتن، حرکت دست، نگاه، پلک، لب‌خوانی |
| **Grammar** | `scenes/s02`, `s03`, `s04` + `#studio/teach.mjs` | خطا ← اصلاح ← قانون ← کاربرد |
| **Visual Teaching** | `#studio/teach.mjs` | کارت، هایلایت اندازه‌گیری‌شده، فلش آهنگ، مکث خواندن |
| **Quiz** | `scenes/s06` | ۵ پرسش، مکث ۲٫۶ ثانیه‌ای، نمایش پاسخ |

## حرکت، نه «عکس متحرک»

هر شخصیت در هر صحنه یک `track()` دارد (`#studio/perform.mjs`) و سه لایه روی هم می‌نشیند:

```
BASE    نفس کشیدن در حالت ایستاده / چرخهٔ راه‌رفتن با فاز = مسافت ÷ ۱۶۸ پیکسل
GESTURE پوشش وزنی: raise · present · point · stir · think · carry · clap · shrug …
FACE    حالت چهره، جهت نگاه، پلک، و لب‌خوانی از متن فارسی/انگلیسی خط
```

چون همه‌چیز تابع محضِ `t` است، هر فریم مستقل رندر می‌شود: پا سُر نمی‌خورد،
دست‌ها «پاپ» نمی‌کنند و صحنه را می‌توان در هر لحظه بازبینی کرد.
قاعدهٔ سخت: هیچ کاراکتری در قاب ظاهر نمی‌شود مگر با ورود راه‌رفته؛ هیچ خطی گفته
نمی‌شود مگر دهان تکان بخورد.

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
مستر ۱۰۸۰p ≈ ۶ فریم بر ثانیه. یعنی ۱۲٬۳۶۰ فریم مستر ≈ ۴۵ دقیقه رندر. برای همین
همیشه اول پروکسی، بعد فقط نماهای تأییدشده با کیفیت نهایی.

## صدا

فیلم، تصویر قفل‌شده است؛ صدا لایه‌ای جدا و قابل جای‌گذاری است:

```
vo.json             ۵۰ خط گفتار: گوینده، متن، و پنجرهٔ زمانی‌ای که تصویر برایش انیمیت شد
 vo-timing.json      طول واقعیِ *شنیده‌شدن* هر خط (خروجی tools/vo-assemble.mjs)
 timing.mjs          همین جدول را به cast.mjs می‌دهد تا لب‌ها با صدا بخوابند، نه با کپشن
audio/lines/        یک فایل برای هر خط (s01-01.mp3 …)، به ترتیب فیلم — در ریپو می‌ماند، چون ضبطش قابل بازتولید نیست
tools/vo-assemble.mjs   هر کلیپ را در پنجرهٔ خودش می‌نشاند، با atempo تا ۱٫۴۵×
renders/bed.wav     موسیقی بی‌کلام (cli temp-bed) — ۲۴- LUFS، داکینگ ۱۲ دسی‌بل
```

```bash
node tools/vo-assemble.mjs                       # → renders/voice.wav
node studio/cli.mjs mix --voice renders/voice.wav \
  --music renders/bed-norm.wav --out renders/mix.wav --duck 12 --music-gain -4
node studio/cli.mjs normalize renders/mix.wav --out renders/mix-norm.wav --target -14
node studio/cli.mjs mux --video renders/nowruz-master.mp4 \
  --audio renders/mix-norm.wav --out renders/nowruz-final.mp4 --target -14
node studio/cli.mjs verify renders/nowruz-final.mp4 --profile youtube
```

کپشن و صدا دو طول مختلف دارند: کپشن تا ضرب بعدی می‌ماند تا خوانده شود، صدای
ضبط‌شده هرقدر که لازم است طول می‌کشد. لب‌ها با صدای ضبط‌شده حرکت می‌کنند
(`vo-timing.json` → `timing.mjs` → `cast.mjs` → `perform.mjs`)، وگرنه دهان بعد از
تمام‌شدن صدا هم کار می‌کند. اگر آن فایل نباشد، همه‌چیز به پنجرهٔ کپشن برمی‌گردد و
ریپو بدون هیچ صدایی هم رندر می‌شود.

قاعده: هر خط یک فایل. یک «تیک» چندخطی را نمی‌شود با اطمینان برید — گفتار در
داخل جمله هم نفس می‌گیرد، و خطی که اشتباه بریده شود بدتر از خط بی‌صداست.
اگر خطی از پنجره‌اش بلندتر باشد، ابزار آن را گزارش می‌کند؛ گزارش، بخشی از QC است.

## جایی که باید دست ببرید

1. **صدا.** فیلم فعلاً بی‌صدا است. ۳۲ خط گفتار در `script.md` آمادهٔ ضبط است؛
   بعد از ضبط: `cli vo-plan --script … --srt renders/vo.srt` و `cli mux --target -14`.
2. **متن‌ها.** اگر جمله‌ای را عوض کردید، همان جمله در `shotlist.csv` و در صحنهٔ
   مربوطه هم باید عوض شود؛ وگرنه کارت و صدا از هم جدا می‌افتند.
3. **گیت‌ها.** `project.json` → `gates` فقط با تأیید واقعی باز می‌شود. `picture_locked`
   و `audio_approved` هنوز `false` هستند.
