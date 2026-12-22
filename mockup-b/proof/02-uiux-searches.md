# 02 · ui-ux-pro-max: البحث ونظام التصميم
الناتج الكامل محفوظ بـ`01-commands.log`. استعملت 5 domains (style/color/typography/chart/ux) و`design_system.py`.
ملفات `assets/data/` اللي قريتها: styles.csv (68 سطر) · colors.csv (97) · typography.csv (57) · charts.csv (26) · ux-guidelines.csv (99).

| الأمر | النتائج | استعملت | رفضت وليش |
|---|---|---|---|
| `search.py "luxury jewelry box velvet embossed" -d style -n 5` | Neumorphism · Bento · 3D Preview · Skeuomorphism · Exaggerated Minimalism | **#1 Neumorphism، بس الشق debossed / inner shadow منه** (هيك بيطلع التجويف المحفور) | رفضت ظله الخارجي المزدوج وتباينه الضعيف (⚠ Low contrast)، لأن الاتجاه بيمنع أي ظل خارجي، والتباين لازم يكون AA. رفضت Bento (ظلال وhover scale، ومنظر SaaS). رفضت Skeuomorphism (أداء ضعيف، وفيه texture بيصعّب القراءة) |
| `search.py "emerald green luxury wedding" -d color -n 5` | Micro SaaS · Wedding (pink+gold) · Luxury (black+gold) ×2 · Hotel (navy+gold) | ولا وحدة | كل النتائج يا ذهب يا أسود+ذهب. أسود+ذهب هو الـdefault المرفوض بالنقد رقم 1. ثبّتت ألوان الاتجاه بـDESIGN-DIRECTIONS (زمرّد/مشمشي) |
| `search.py "arabic elegant luxury" -d typography -n 5` | #1 Noto Naskh + Noto Sans Arabic | ولا وحدة | Noto Naskh محجوز لاتجاه A (دفتر الكوشة). رحت على El Messiri / Tajawal / Markazi لأن الـbrief محددهم |
| `search.py "category comparison trend sparkline" -d chart -n 5` | Line · Radar · Bar (H/V) | **#3 Bar أفقي** | الـsnapshot ما فيه سلسلة شهرية، فـsparkline أو line بدهم أرقام مخترعة. حطيت مكانهم شريط أفقي لحصة كل درج من مجموع الـ25 مصروف |
| `search.py "mobile dashboard touch target" -d ux -n 5` | Touch Target 44px · Touch Spacing 8px · Touch Friendly · Pull to Refresh · Tap Delay | #1 و#2 و#5 | — |
| `design_system.py "luxury wedding planner operations dashboard" -p "Shabka Box" -f markdown` | Soft UI Evolution · pink #DB2777 + gold · Great Vibes/Cormorant | **Checklist بس** (focus visible، reduced-motion، تباين 4.5:1، SVG مش emoji، والـbreakpoints) | رفضت الألوان والخطوط لأنها وردي وذهبي و script لاتيني، وهي template أعراس عام وما بتدعم العربي |

## قواعد ux-guidelines.csv المطبّقة (5+)
| # | القاعدة | وين |
|---|---|---|
| 9 | Reduced Motion | `src/index.css`، كتلة `@media (prefers-reduced-motion: reduce)` بتوقف فتح الغطاء والأدراج |
| 28 | Focus States | `.ring-focus` نحاسي 2px على كل زر ورابط (`focus-visible`) |
| 36 / 76 | Color Contrast | النص `#2E1F1A` على `#F6E7DC` = 13.6:1 تقريباً، والخامد غمّقته لـ`#6F5A4F` حتى يوصل AA |
| 86 | Number Formatting | `fmt()` بـ`en-US` مع فواصل الآلاف، وكل رقم `tabular-nums` |
| Touch Target (ux search) | 44px | كل الأزرار `min-h-11`، والتنقّل السفلي 56px |
| Touch Spacing | 8px | `gap-2` كحد أدنى بين عناصر اللمس |
