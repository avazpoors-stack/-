# ۰۱ · تحقیق: چرا این خط تولید؟

تاریخ: ۲۰۲۶-۱۲-۲۶ · دامنهٔ تحقیق: استاندارد اسکیل‌ها، خط تولید انیمیشن دوبعدی،
روش‌های ثبات شخصیت در تولید تصویری، مشخصات تحویل ویدئو، و **آنچه در همین محیط
واقعاً کار می‌کند** (نه آنچه در وبلاگ‌ها توصیه می‌شود).

---

## ۱. سؤال

«با ابزارهایی که داریم، بهترین راه برای ساختن یک خط تولید انیمیشن با کیفیت خوب
چیست؟» — سه قید واقعی:

1. **بدون GPU، بدون مرورگر.** در این محیط Chromium نصب نیست و کتابخانه‌های
   سیستمی‌اش (`libnspr4`, `libnss3`) هم قابل نصب نیستند. پس هر مسیری که به
   Playwright/Remotion/GSAP در مرورگر وابسته باشد، این‌جا اجرا نمی‌شود.
2. **ابزارهای عامل موجود:** تولید تصویر، تولید گفتار، جست‌وجوی تصویر/وب، شل،
   Node 22، Python 3.11، ImageMagick.
3. **کیفیت باید قابل اثبات باشد، نه احساسی.** خروجی باید معیارهای فنی و بصری
   داشته باشد که یک اسکریپت بتواند بررسی کند.

---

## ۲. استاندارد اسکیل: چه چیزی «اسکیل» را کار می‌کند

قالب باز Agent Skills (منتشرشده در agentskills.io) تقریباً یک چیز است: پوشه‌ای با
`SKILL.md` که با frontmatter شروع می‌شود.

| قاعده | مقدار | چرا مهم است |
|---|---|---|
| `name` | ۱–۶۴ کاراکتر، `a-z0-9-`، برابر نام پوشه | بدون تطابق، اسکیل بارگذاری نمی‌شود |
| `description` | ≤ ۱۰۲۴ کاراکتر، «چه می‌کند + کِی استفاده شود» | تنها متن همیشه‌حاضر در context |
| بدنه | زیر ۵۰۰ خط (پیشنهاد: < ۵۰۰۰ توکن) | با فعال‌شدن، کامل بارگذاری می‌شود |
| منابع | `references/` یک‌سطح از SKILL.md | زنجیرهٔ تودرتو باعث خواندن ناقص می‌شود |
| اسکریپت | `scripts/` — کد وارد context نمی‌شود، فقط خروجی | بزرگ‌ترین اهرم برای دقت |

نتیجهٔ طراحی: **۱۰ اسکیل کوچک و یک موتور مشترک**. اگر منطق رندر داخل هر اسکیل
تکرار می‌شد، ۱۰ نسخهٔ ناسازگار می‌داشتیم. پس دانش در اسکیل‌ها و **دقت** در
`studio/` است؛ اسکیل‌ها فقط دستور اجرا می‌دهند.

---

## ۳. خط تولید انیمیشن دوبعدی: مرحله‌ها و گیت‌ها

منابع صنعتی (Drawphics، Studio Liddell، WhatDoStudio) روی یک الگوی ۱۱ مرحله‌ای
توافق دارند: فیلم‌نامه → استوری‌بورد → انیماتیک → دیزاین/مدل‌شیت → لایه‌بندی →
کی‌پوز → این‌بین → کلین‌آپ و رنگ → کامپوزیت → صدا → تدوین/خروجی.

سه نکتهٔ قابل انتقال به یک تیم کوچک و عامل‌محور:

1. **هر گیت در نقطهٔ تحویل بین دپارتمان‌ها است**، و شکستن خط تولید معمولاً در
   همان تحویل‌ها رخ می‌دهد، نه در خودِ کار.
2. **انیماتیک ارزان‌ترین جای اشتباه است.** اصلاح یک پوز در استوری‌بورد = یک
   نقاشی؛ بعد از رنگ = هر فریمی که آن پوز را دارد.
3. **صدا قبل از انیمیشن.** دیالوگ قبل از انیمیت ضبط می‌شود تا دهان و تایمینگ از
   آن مشتق شود، نه برعکس.

انتقال به این ریپو: جدول ۱۱ مرحله‌ای به ۱۰ اسکیل + ۷ گیت (G0…G6) فشرده شد، با
یک قاعدهٔ سخت: **هیچ مرحله‌ای قبل از امضای گیت بالای خود شروع نمی‌شود**، به‌جز
پاس‌های پروکسی (۰٫۵×، ۱۲fps) که هرگز تحویل داده نمی‌شوند.

---

## ۴. ثبات شخصیت: چیزی که کیفیت را می‌سازد یا نابود می‌کند

سه یافتهٔ تکرارشده در منابع تولید تصویری (Black Forest Labs، Google Nano Banana،
Midjourney Omni Reference، و تجربهٔ تولیدهای مستندشده):

1. **یک پرتره کافی نیست.** یک تصویر فقط یک زاویه را کد می‌کند؛ مدل از پشت سر،
   خط فک از پایین و شکل گوش هیچ نمی‌داند. راه‌حل: **شیت چرخشی** (۵ نمای تمام‌قد +
   ۳ کلوزآپ) به‌عنوان مجموعهٔ مرجع.
2. **Seed هویت را قفل نمی‌کند.** seed یک مسیر نمونه‌گیری را بازتولید می‌کند؛ با
   تغییر پوز یا زاویه، کارکردش تمام است. آنچه کار می‌کند: تصویر مرجع + **بلوک
   پرامپت ثابت** (عیناً، بدون بازنویسی) + تغییر یک متغیر در هر بار.
3. **پالت اول می‌لغزد.** وقتی فریمی از مدل خارج می‌شود، معمولاً اول رنگ لغزیده
   است؛ و لغزش رنگ با هیستوگرام قابل تشخیص و با پرامپت هدفمند قابل اصلاح است.

در خط تولید کدمحور، همان اصل به عدد تبدیل می‌شود: `studio/lib/rig.mjs` پروپورسیون
را نسبت به `height` قفل می‌کند (سر = ۰٫۱۰ ارتفاع، شانه = ۰٫۷۷۲، لگن = ۰٫۴۴۰)، و
پالت در استایل‌بوک با HEX ثابت است. **«آن‌مدل» یک ویژگی ریاضی است، نه مهارت.**

---

## ۵. مشخصات تحویل: اعدادی که پلتفرم‌ها قضاوت می‌کنند

از مستندات YouTube و راهنماهای فنی ۲۰۲۶:

| مورد | مقدار | دلیل |
|---|---|---|
| بلندی | ‎−14 LUFS integrated | پلتفرم بلندتر را کم می‌کند، کم‌تر را بالا نمی‌برد |
| پیک واقعی | ≤ ‎−1 dBTP | اورشوت AAC |
| ویدئو | H.264 High، `yuv420p`، CRF ۱۷–۱۸ | سازگاری + کیفیت پس از کدگذاری مجدد |
| GOP | نصف نرخ فریم (مثلاً ۱۲ برای ۲۴fps) | سیک رفتار استاندارد |
| `+faststart` | الزامی | moov اول فایل، پخش فوری |
| صدا | AAC-LC، ۴۸kHz، استریو، ۲۵۶kb/s | استاندارد پلتفرم |
| ناحیهٔ امن | ۹۰٪ عنوان؛ در Reels پایین ۳۵٪ | UI پلتفرم |

این اعداد در `studio/lib/ffmpeg.mjs` به پروفایل تبدیل شده‌اند (`master`, `youtube`,
`reels`, `square`, `review`) و `cli verify` آن‌ها را چک می‌کند؛ نه به‌عنوان
پیشنهاد، به‌عنوان شرط عبور.

---

## ۶. آنچه در همین محیط واقعاً کار کرد (اندازه‌گیری، نه نقل‌قول)

| ابزار/مسیر | نتیجه |
|---|---|
| `@resvg/resvg-js` (npm) | ✅ رندر SVG به RGBA؛ شکل‌دهی کامل فارسی با TTF (joining + RTL + ZWNJ + ارقام فارسی) |
| ffmpeg از طریق `imageio-ffmpeg` (pypi) | ✅ نسخهٔ ۹٫۰٫۲ با libx264، aac، loudnorm، sidechaincompress، tile، ass/subtitles |
| لولهٔ `rawvideo` به stdin ffmpeg | ✅ ~۷۰ fps در ۹۶۰×۵۴۰ روی ۲ vCPU؛ ۳۴۶ فریم ۱۰۸۰p در ۲۲ ثانیه |
| `ffprobe` | ❌ موجود نیست → همهٔ اندازه‌گیری‌ها از stderr خود ffmpeg پارس می‌شود |
| Chromium / Playwright / Remotion | ❌ بدون `libnspr4` اجرا نمی‌شود؛ نصب بستهٔ سیستمی ممکن نیست |
| ImageMagick 6 | ✅ برای برش/بازرسی فریم در حین کار |
| فونت Vazirmatn از codeload | ✅ ۳ وزن TTF (~۳۷۰KB) + مجوز OFL |
| `skills-ref` (برای اعتبارسنجی) | ✅ روی pypi/npm موجود است؛ اعتبارسنجی معادل داخل `cli check` هم نوشته شد |

نتیجهٔ مهم: **مسیر «SVG سمت سرور» نه یک میان‌بر، بلکه تنها مسیر قطعیِ در دسترس
است** — و مزیت‌های واقعی دارد: قطعیت بیت‌به‌بیت، سرعت، نبود وابستگی به مرورگر، و
امکان رندر موازی.

---

## ۷. تصمیم معماری در یک جمله

> فریم = تابع خالص زمان؛ صحنه SVG؛ رستر با resvg؛ کدگذاری با ffmpeg؛
> صحت با `verify`؛ دانش با ۱۰ اسکیل؛ و هر گیت با یک دستور قابل اجرا.

جزئیات و گزینه‌های جایگزین (Playwright/GSAP، Remotion، Blender، هوش مصنوعی
تصویری برای بک‌گراند): [03-tech-stack.md](03-tech-stack.md).

---

## ۸. چیزهایی که رد شدند و چرا

| گزینه | چرا رد شد |
|---|---|
| Remotion | نیازمند Chromium؛ ۲–۳ برابر زمان رندر؛ برای این محیط غیرقابل اجرا |
| GSAP + Playwright (مسیر پروژهٔ قبلی) | همان مشکل مرورگر؛ فقط اگر ماشین مقصد Chrome دارد |
| انیمیشن تصویری (image-to-video) | برای برند و شخصیت تکرارشونده، ثبات کافی نیست؛ مناسب بک‌گراند و بافت |
| نوشتن یک اسکیل غول برای کل خط تولید | بدنهٔ > ۵۰۰ خط، تریگر مبهم، context سوز |
| Rive/Lottie به‌عنوان موتور | فرمت‌های خوب برای UI، ولی کنترل کامل روی ترکیب‌بندی/دوربین/صدا را نمی‌دهند |

---

## ۹. منابع

- Agent Skills — Specification. agentskills.io, بازدید ۲۰۲۶-۱۲-۲۶.
  <https://agentskills.io/specification>
- Anthropic — Skill authoring best practices. platform.claude.com.
  <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>
- Anthropic — Equipping agents for the real world with Agent Skills.
  <https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills>
- Drawphics — 2D Animation Pipeline: A Clear 11-Step Guide (۲۰۲۶-۱۱).
  <https://drawphics.com/how-the-2d-animation-pipeline-works/>
- Studio Liddell — 2D Animation Production Process from Brief to Delivery.
  <https://studioliddell.com/news/2d-animation-production-process-from-brief-to-delivery>
- WhatDoStudio — Animation pipeline: stages, departments and handoffs (۲۰۲۶-۱۱).
  <https://whatdostudio.com/blog/animation-production-pipeline/>
- FFmpeg Cookbook — YouTube encoding settings (۲۰۲۶-۱۰).
  <https://ffmpeg-cookbook.com/en/articles/youtube-ffmpeg-settings/>
- Explainroo — LUFS for YouTube and social video (۲۰۲۶-۱۰).
  <https://www.explainroo.com/guides/lufs-for-youtube/>
- MediaAtlas — 12-network video ad spec pre-flight (۲۰۲۶-۱۲): سکوت ایمن Reels،
  ‎−14 LUFS، ‎−1 dBTP، AAC ۴۸kHz.
  <https://dev.to/mediaatlas/separating-direct-response-ads-from-search-arbitrage-audience-noise-12-network-video-ad-spec-371p>
- Invideo — Character reference sheets for consistent AI video.
  <https://invideo.io/faq/how-do-you-use-a-character-reference-sheet-to-keep-ai/>
- Domer — Consistent AI characters across scenes.
  <https://domer.io/blog/consistent-ai-characters-across-scenes-workflow-guide>
