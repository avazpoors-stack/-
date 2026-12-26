# ۰۲ · نقشهٔ خط تولید

## نمای کلی

```
G0        G1            G2          G3          G4          G5        G6
بریف → فیلم‌نامه → استایل → استوری‌بورد → ریگ → انیمیشن → صدا → رندر → QC → تحویل
        + شات‌لیست      + شیت     + انیماتیک         + لیپ‌سینک  + مستر
```

هر فلش یک **تحویل** است و هر تحویل یک **گیت**. اگر گیتی رد شود، کار به همان
مرحله برمی‌گردد؛ کارِ جلوترِ گیتِ ردشده «پیشرفت» نیست، بدهی است.

## جدول آرتیفکت‌ها

| مرحله | آرتیفکت | مالک | دستور تأیید |
|---|---|---|---|
| ۰ بریف | `project.json`, `docs/brief.md` | تهیه‌کننده | — |
| ۱ فیلم‌نامه | `script.md`, `shotlist.csv`, `renders/vo.srt` | نویسنده | `cli project` |
| ۲ استایل | `bible/style-bible.md`, `bible/refs/*/turnaround_v01.png` | کارگردان هنری | چک‌لیست استایل |
| ۳ استوری‌بورد | `storyboard/panels/*.png`, `renders/panels.png` | استوری‌بورد | بازبینی پنل |
| ۴ انیماتیک | `renders/blockout.mp4`, `renders/animatic.mp4` | تدوین | بازبینی ریتم |
| ۵ ریگ | `studio/lib/rig.mjs` (کلید شخصیت) | ریگ‌ساز | ۵ استیل در ۵ حالت |
| ۶ انیمیشن | `scenes/*.mjs` | انیماتور | `cli timing` + کانتکت‌شیت |
| ۷ صدا | `audio/vo/S0x_*.wav`, `audio/vo/*.marks.json` | کارگردان صدا | چک‌لیست VO |
| ۸ میکس | `renders/mix_14lu.wav` | صداساز | `cli loudness` |
| ۹ رندر | `renders/master_silent.mp4`, `renders/master.mp4` | رندر | `cli verify` |
| ۱۰ تحویل | `delivery/<project>_<ver>_<date>/` | تهیه‌کننده | چک‌لیست QC |

## ساختار پوشهٔ پروژه

```
projects/<name>/
  project.json          # تک‌منبع حقیقت: مشخصات، پالت، پلتفرم‌ها، گیت‌ها
  shotlist.csv          # ستون فقرات: هر پلان، یک ردیف، یک وضعیت
  script.md             # بیت‌شیت + خطوط (VO:/GFX:)
  bible/
    style-bible.md
    refs/<character>/turnaround_v01.png, prompt_block.txt, palette.txt
  storyboard/panels/S01.png …
  scenes/main.mjs        # بلوک‌اوت/انیماتیک از CSV
  scenes/S01_title.mjs   # پلان‌های واقعی (اختیاری، وقتی پلان جلو می‌رود)
  audio/vo/ , music/ , sfx/ , mixes/
  docs/decisions.md      # یک خط برای هر تصمیم و هر گیت
  renders/               # پروکسی، استیل، مستر (گیت‌ایگنور)
```

## چرخهٔ روزانه (تیم کوچک)

1. صبح: `cli project projects/<name>` → بورد وضعیت. یکی از سه وضعیت ممکن:
   چیزی آمادهٔ گیت است، چیزی در حال کار است، چیزی بلاک است.
2. کار: هر پلان یک وضعیت دارد. فقط پلان `layout`/`animated` اجازهٔ تغییر دارد.
3. پایان روز: `cli timing` + رندر پروکسی همان پلان‌ها؛ کانتکت‌شیت در پیام بازبینی.
4. هفته‌ای یک‌بار: بازبینی انیماتیک کامل — اگر ریتم لنگ است، CSV را عوض کنید، نه انیمیشن را.

## قواعد سخت (غیرقابل مذاکره)

| قاعده | دلیل |
|---|---|
| `shotlist.csv` تنها منبع زمان است | هر منبع دوم، دیر یا زود واگرا می‌شود |
| شناسهٔ پلان هرگز بازشماره‌گذاری نمی‌شود (`S03b` اضافه کنید) | شناسه در نام فایل، لاگ رندر و یادداشت کارفرما ظاهر می‌شود |
| صدا قبل از انیمیشن | لیپ‌سینک و طول پلان از صدا مشتق می‌شود |
| فریم = تابع خالص زمان | بازتولیدپذیری، رندر موازی، دیف‌پذیری |
| پروکسی هرگز تحویل نمی‌شود | انتظار کارفرما را جابه‌جا می‌کند |
| تغییر fps = برآورد مجدد، نه ویرایش | همهٔ مدت‌ها و کل صدا تغییر می‌کند |
| نسخه فقط بالا می‌رود | `final2` ممنوع |

## گیت‌ها به‌صورت دستور

```bash
# G1 — فیلم‌نامه و شات‌لیست
node studio/cli.mjs project projects/<name>

# G3 — انیماتیک
node studio/cli.mjs render projects/<name>/scenes/main.mjs --out renders/animatic.mp4 --scale 0.5 --fps 12
node studio/cli.mjs mux --video renders/animatic.mp4 --audio renders/bed.wav --out renders/animatic-sound.mp4

# G4 — قفل تصویر
node studio/cli.mjs timing studio/scenes/demo.mjs
node studio/cli.mjs sheet renders/master_silent.mp4 --out renders/qc-sheet.png --cols 5 --rows 3 --every 1

# G5 — صدا
node studio/cli.mjs loudness renders/mix_14lu.wav        # باید ≈ −14 LUFS باشد

# G6 — تحویل
node studio/cli.mjs verify renders/youtube.mp4 --profile youtube --duration <s>
```

## تصمیم‌های آماده (که دوباره بحث نکنیم)

- **۲۴fps** برای فیلم سینمایی/برند، **۳۰fps** برای UI و موشن‌گرافیک.
- **۱۰۸۰p** به‌عنوان مستر؛ ۴K فقط اگر پلتفرم بخواهد یا کارفرما تیزر بخواهد.
- **۱۶:۹** مستر، **۹:۱۶** و **۱:۱** با بازطراحی صحنه، نه اسکواش.
- **یک اکسنت در هر فریم** — قاعدهٔ فوکال‌پوینت.
- **صامت‌نگه‌داشتن مستر** (`master_silent.mp4`) و میکس جدا؛ میکس مجدد نباید رندر تصویر بخواهد.

---

## پیوست: مرحلهٔ آموزش (برای فیلم‌های درسی)

اگر خروجی یک درس باشد، بین G4 (انیمیشن) و G5 (صدا) دو گیت دیگر می‌نشیند:

| گیت | پرسش | ابزار |
|---|---|---|
| G4b · آموزش | خطا در داستان رخ داد، در همان حباب اصلاح شد، و قانون **بعد** از اصلاح نام گرفت؟ | `skills/teaching-grammar-on-screen` |
| G4c · آزمون | مکث هر پرسش محاسبه‌شده است و گزینه‌های غلط هر کدام یک خطای واقعی را می‌سنجند؟ | `skills/building-quiz-scenes` |

قاعدهٔ سخت: جملهٔ انگلیسی که روی صفحه می‌رود باید با `metrics.mjs` اندازه‌گیری شده باشد.
هایلایتِ تخمینی یک نقص بصری است، نه یک سلیقه.
