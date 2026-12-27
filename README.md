# استودیوی انیمیشن بدنه — اسکیل‌ها + موتور رندر

یک خط تولید کامل برای انیمیشن دوبعدی با کیفیت بالا، ساخته‌شده از دو چیز:

1. **۱۰ اسکیل عامل (Agent Skill)** — دانش و گردش‌کار هر مرحله، در قالب استاندارد باز
   [Agent Skills](https://agentskills.io/specification) (`SKILL.md`)، قابل بارگذاری در
   Claude Code، Cursor، Codex، Gemini CLI یا هر عامل دیگری که همین استاندارد را می‌خواند.
2. **یک موتور رندر قطعی (deterministic)** — `studio/`، که فریم را از تابع زمان می‌سازد:
   `SVG → resvg → ffmpeg`، بدون مرورگر، بدون تصادف، با خروجی H.264 مطابق مشخصات پلتفرم‌ها.

> نتیجهٔ عملی: یک پلان را عوض می‌کنید، ۲۲ ثانیه بعد یک MP4 ۱۰۸۰p دارید که خودش
> معیارهای فنی (رزولوشن، fps، pix_fmt، faststart، ‎−14 LUFS، ‎−1 dBTP) را پاس می‌کند.

---

## شروع سریع (۳ دقیقه)

```bash
bash tools/bootstrap.sh                 # node deps + ffmpeg خصوصی (بدون root)

node studio/cli.mjs doctor              # همه‌چیز سبز؟
node studio/cli.mjs still  studio/scenes/demo.mjs --time 1.6 --out renders/still.png
node studio/cli.mjs render studio/scenes/demo.mjs --out renders/demo.mp4 --scale 0.5
node studio/cli.mjs check               # اعتبارسنجی همهٔ اسکیل‌ها + صحنه‌ها
```

فیلم مرجع کامل (۱۴.۴ ثانیه، ۱۰۸۰p، با صدا): [`docs/media/demo.mp4`](docs/media/demo.mp4)

![قاب‌های فیلم مرجع](docs/media/demo-sheet.png)

یک پروژهٔ تازه:

```bash
node studio/cli.mjs new projects/my-film
node studio/cli.mjs project projects/my-film          # اعتبارسنجی shot list
node studio/cli.mjs render projects/my-film/scenes/main.mjs --out renders/animatic.mp4 --scale 0.5 --fps 12
```

---

## ۱۲ اسکیل، به ترتیب خط تولید

| # | اسکیل | کار | گیت |
|---|---|---|---|
| ۰ | [`directing-animation-productions`](skills/directing-animation-productions/SKILL.md) | ترتیب مراحل، گیت‌های تأیید، بورد وضعیت، بودجهٔ ریتیک | G0 |
| ۱ | [`writing-script-and-shot-list`](skills/writing-script-and-shot-list/SKILL.md) | فیلم‌نامه، بیت‌شیت، شات‌لیست CSV، بودجهٔ کلمه/ثانیه | G1 |
| ۲ | [`designing-the-style-bible`](skills/designing-the-style-bible/SKILL.md) | پالت با HEX، مقیاس تایپ، زبان حرکت، شیت چرخشی شخصیت | G2 |
| ۳ | [`storyboarding-and-animatics`](skills/storyboarding-and-animatics/SKILL.md) | پنل، بلوک‌اوت، انیماتیک با صدای موقت | G3 |
| ۴ | [`rigging-vector-actors`](skills/rigging-vector-actors/SKILL.md) | ریگ وکتوری، ژست‌ها، ویزم‌ها، کنترل «آن‌مدل» | — |
| ۵ | [`animating-scenes-in-code`](skills/animating-scenes-in-code/SKILL.md) | انیمیشن به‌صورت تابع خالص زمان، ۱۲ اصل، دوربین | G4 |
| ۵٫۱ | [`teaching-grammar-on-screen`](skills/teaching-grammar-on-screen/SKILL.md) | خطا ← اصلاح در همان حباب ← نام‌گذاری قانون ← کاربرد؛ کارت با هایلایت اندازه‌گیری‌شده | G4b |
| ۵٫۲ | [`building-quiz-scenes`](skills/building-quiz-scenes/SKILL.md) | زمان‌بندی آزمون، مکث دیده‌شدنی، گزینه‌های خطاسنج | G4c |
| ۶ | [`directing-voice-performance`](skills/directing-voice-performance/SKILL.md) | کستینگ صدا، متن گفتاری، مارک‌های لیپ‌سینک | — |
| ۷ | [`mixing-sound-to-spec`](skills/mixing-sound-to-spec/SKILL.md) | داکینگ، ‎−14 LUFS، مستر صدا | G5 |
| ۸ | [`rendering-and-encoding`](skills/rendering-and-encoding/SKILL.md) | رندر، فشرده‌سازی H.264، پروکسی، کانتکت‌شیت | — |
| ۹ | [`qc-and-delivering`](skills/qc-and-delivering/SKILL.md) | QC فنی/خلاقه، نسخه‌های پلتفرم، بستهٔ تحویل | G6 |

هر اسکیل: یک `SKILL.md` زیر ۵۰۰ خط + منابع یک‌سطحی (`references/`) که فقط وقت لازم
بارگذاری می‌شوند. توضیحات frontmatter انگلیسی است (تریگر بهتر برای عامل)، محتوای
پروژه فارسی.

---

## نمونهٔ واقعی: کتاب → انیمیشن آموزشی

پوشهٔ [`projects/nowruz/`](projects/nowruz/README.md) یک درس کامل از **Prospect 3 (پایهٔ نهم)، درس سوم:
«Festivals and Ceremonies»** است: شش صحنه، ۲۶ نما، ۵۰۴ ثانیه، با پنج موتور روی هم:

| موتور | چه می‌کند | کد |
|---|---|---|
| Story | لوکیشن، شخصیت، حرکت، گفتار | `studio/lib/sets.mjs` + `studio/lib/rig.mjs` |
| Performance | نوای حرکت هر بازیگر: راه‌رفتن با فاز مسافت، حرکت دست، نگاه، پلک، لب‌خوانی | `studio/lib/perform.mjs` |
| Grammar | خطا در داستان ← اصلاح در همان حباب ← نام‌گذاری قانون ← کاربرد در صحنهٔ بعد | `studio/lib/teach.mjs` |
| Visual Teaching | کارت قانون، هایلایت اندازه‌گیری‌شدهٔ واژه، فلش آهنگ صعودی، مکث خواندن | `studio/lib/teach.mjs` + `studio/lib/metrics.mjs` |
| Quiz | پنج پرسش با مکث محاسبه‌شده و نمایش پاسخ | `studio/lib/teach.mjs` (`quizCard`, `quizBeat`) |

| کارت قانون در صحنه | آزمون با مکث و پاسخ |
|---|---|
| ![کارت گرامر](docs/media/nowruz-card.png) | ![آزمون](docs/media/nowruz-quiz.png) |

| بازیگر در حال حرکت (نه عکس متحرک) | سفرهٔ هفت‌سین در حیاط |
|---|---|
| ![حرکت](docs/media/nowruz-kitchen.png) | ![حیاط](docs/media/nowruz-yard.png) |

قاعدهٔ مرکزی: جملهٔ انگلیسی روی صفحه هرگز با تخمین چیده نمی‌شود.
`metrics.mjs` عرض واقعی واژه را از جدول فونت می‌خواند، پس خط زیر `does` دقیقاً زیر `does` می‌نشیند.

---

## معماری موتور

```
studio/
  cli.mjs            یک نقطهٔ ورود: render · still · project · vo-plan · mix · mux · verify · sheet · check
  lib/time.mjs       ایزینگ‌ها، اسپرینگ، کی‌فریم، نویز قطعی (rng/noise1)
  lib/svg.mjs        سازندهٔ SVG، متن RTL فارسی، دوربین، گرادیان، ناحیهٔ امن
  lib/rig.mjs        بازیگر پارامتریک: پروپورسیون، ژست، ویزم، حالت چهره
  lib/perform.mjs    لایهٔ بازیگری: track() = BASE (نفس/راه‌رفتن) + GESTURE + FACE (لب‌خوانی)
  lib/render.mjs     SVG → resvg → rawvideo → ffmpeg (بدون نوشتن PNG روی دیسک)
  lib/ffmpeg.mjs     پیدا کردن ffmpeg، probe بدون ffprobe، loudnorm دوپاس، داکینگ، verify
  lib/project.mjs    قرارداد project.json + shotlist.csv و اعتبارسنجی
  lib/vo.mjs         برنامهٔ زمان‌بندی گفتار + تبدیل حرف فارسی به ویزم
  scenes/demo.mjs    صحنهٔ مرجع (۴ پلان)
  assets/fonts/      Vazirmatn (OFL) — شکل‌دهی کامل فارسی/عربی داخل resvg
```

چرا این معماری (و نه مرورگر/Remotion): [docs/03-tech-stack.md](docs/03-tech-stack.md).

### قرارداد صحنه

```js
export default {
  id: 'demo', width: 1920, height: 1080, fps: 24, duration: 14.4,
  background: '#121212',
  shots: [
    { id: 'S01', from: 0, to: 3.4, draw(t, { local, progress }) { return '<g>…</g>' } },
  ],
};
```

`frame = f(t)` خالص ⇒ رندر مجدد همان پیکسل‌ها، رندر موازی، دیف‌کردن فریم‌ها، و
دیباگ با چهار عدد.

---

## اعداد اندازه‌گیری‌شده در همین محيط

| سنجه | نتیجه |
|---|---|
| رندر ۹۶۰×۵۴۰ | ~۷۰ فریم/ثانیه (۲ vCPU) |
| رندر ۱۹۲۰×۱۰۸۰ | ~۱۶–۳۰ فریم/ثانیه |
| فیلم مرجع ۳۴۶ فریم ۱۰۸۰p | ۲۲ ثانیه، ۰٫۴۱ مگابایت (CRF 19) |
| مستر با صدا | ۰٫۸۷ مگابایت، ‎−13.93 LUFS، پیک ‎−4.47 dBTP، faststart ✓ |
| نصب کامل از صفر | ~۱۰ ثانیه (بدون مرورگر، بدون root) |

---

## مستندات

| فایل | چیست |
|---|---|
| [docs/01-research.md](docs/01-research.md) | تحقیق: چرا این خط تولید، با منابع و معیارها |
| [docs/02-pipeline.md](docs/02-pipeline.md) | نقشهٔ مراحل، گیت‌ها، آرتیفکت‌ها، نام‌گذاری |
| [docs/03-tech-stack.md](docs/03-tech-stack.md) | تصمیم‌های فنی و گزینه‌های جایگزین (Playwright، Remotion، Blender) |
| [docs/04-quality-bar.md](docs/04-quality-bar.md) | سنجه‌های پذیرش هر مرحله — «کیفیت خوب» یعنی چه |
| [AGENTS.md](AGENTS.md) | نقشهٔ بارگذاری برای عامل‌ها |

---

## کارهای بعدی (پیشنهادی)

1. صحنهٔ `demo.mjs` را به یک فیلم واقعی تبدیل کنید: `projects/<name>` بسازید،
   شات‌لیست را بنویسید، و `draw()` هر پلان را از بلوک‌اوت به انیمیشن ببرید.
2. صدای فارسی: با ابزار صدا دو گزینه را اودیشن کنید، یکی را ثبت کنید، و از همان
   `voice_id` برای همهٔ خطوط استفاده کنید (اسکیل `directing-voice-performance`).
3. اگر روی ماشینی با مرورگر کار می‌کنید و می‌خواهید GSAP/React را وصل کنید، مسیر
   جایگزین در `docs/03-tech-stack.md` آمده است.

## مجوز

کد: MIT. فونت Vazirmatn: SIL OFL 1.1 (`studio/assets/fonts/OFL-Vazirmatn.txt`).
دموی صوتی با تون سنتز‌شده ساخته شده و بدون مسئلهٔ حقوقی است.
