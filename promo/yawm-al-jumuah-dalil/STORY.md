# يوم الجمعة من أوله إلى آخره

## The one thing

«سنن الجمعة عن النبي ﷺ في صفحة واحدة، بترتيب يومها: من فجرها إلى آخر ساعة بعد العصر، ومع كل حديث مصدره.»

The viewer knows a few Friday sunan, mostly سورة الكهف and the ghusl, from messages passed on without a source. The film shows the whole day in the order it is lived, as the guide's page already lays it out: فضل يوم الجمعة، حكم الجمعة، ليلتها وصومها وفجرها، الغسل والطيب، ثياب الجمعة، التبكير إليها، في المسجد، الخطبة، الإنصات، صلاة الجمعة، بعد صلاة الجمعة، في سائر يومها، ساعة الإجابة. The last hadith on the page, «فالتمسوها آخر ساعة بعد العصر» (صحيح أبي داود ١٠٤٨, صحّحه الألباني), is literally the last hour of the day.

## The storylines

**A. من فجرها إلى عصرها** (recommended). One continuous walk down `/sunan-al-jumuah/`, in the page's own order, and the day passes with it. Frame 0: the page's banner, «سنن الجمعة» with its emblem, its lit shape entering, under the title «جمعتك على السنة». Beats: banner → the first card «خير يوم طلعت عليه الشمس» → one long steady scroll, the group headings passing in the day's order (الغسل والطيب، التبكير إليها، الخطبة، صلاة الجمعة، بعد صلاة الجمعة) under the second title «من فجرها إلى عصرها» → the scroll settles on «ساعة الإجابة» → the camera zooms into «فالتمسوها آخر ساعة بعد العصر» and lifts it out as type → «وِردي», wirdy.site. Look: day paper, the guide's own green, one phone that never moves.

**B. ست محطات من يومها.** The day as six stops, each one card of the guide. Frame 0: close on the card «يقرأ في الجمعة في صلاة الفجر الم تنزيل السجدة، وهل أتى على الإنسان», the camera pulling back. Beats: الفجر (السجدة والإنسان) → الغسل («لا يغتسل رجل يوم الجمعة») → التبكير («كأنما قرب بدنة») → الخطبة («ادنوا من الإمام») → سورة الكهف → آخر ساعة بعد العصر, the camera pushing onto each card's headline for 2.5 s, then the end card. No titles: the cards tell it. Look: day paper, the guide's green, the camera moving card to card.

**C. تعرف الكهف، فماذا قبلها؟** Starts from what the viewer already knows and opens out. Frame 0: close on the card «من قرأ سورة الكهف في يوم الجمعة، أضاء له من النور ما بين الجمعتين» (صحيح الجامع ٦٤٧٠). Beats: the Kahf card → pull back to the page → one flick up through everything before it, the group headings rushing by in reverse → the banner at the top, «خير يوم طلعت عليه الشمس» → end card. Titles: «سورة الكهف تعرفها» then «وهذا يومها من أوله». Look: day paper, the guide's green.

## The pick

The owner asked for all three built, to pick from. Built as three folders, which are not kept: only the guide of round 5 is in the repo.

- A: `promo/yawm-al-jumuah/`, 15 s. Titles «جمعتك على السنة» and «من أول ساعة فيها» (the planned «من فجرها إلى عصرها» left the safe zone while entering). `rush` (frame 330 on) cut at 4.5 s into `settle` while both scroll; the zoom of 4.541 lifts «آخر ساعة بعد العصر», matched within 1 px.
- B: `promo/yawm-al-jumuah-mahattat/`, 18.2 s, no titles. Six stills (`stop-fajr`, `stop-ghusl`, `stop-tabkir`, `stop-masjid`, `stop-kahf`, `stop-saah`) dissolving every 2.5 s in a 700 px phone. A push inside the phone cut the lines at its edges, so none.
- C: `promo/yawm-al-jumuah-kahf/`, 15.4 s. Titles «الكهف تعرفها» and «وهذا يومها كله». `kahf-up` opens at 2 times on the الكهف hadith and settles, then flicks up to the banner.

The owner picked A. Round two: end as every promo ends, on the footer's «صدقة جارية عن شروق». A now holds on the last hadith from 7.4 to 9 s, cuts (covered by `before-settle-235.png` over 0.5 s) to `foot`, one flick to the foot of the page, then the one-morning zoom (3.917 around 280.3, 985.5 px; the footer line sits at the same pixels, x 417 to 787, y 2215 to 2260) lifts the line; «وِردي» and wirdy.site as in jawami-masdar, no mark. 17.5 s. Lift matched within 1 px (x 226 to 851 zoomed, 226 to 852 typeset); the name and domain centered at 539.5.

## The spec

The film that shipped is round 5, at the end of this file.

## Round 3: the guide

The owner asked for a guide to the day that lists each sunnah in turn, and to see the film produced with fframes and with Remotion.

- Film: `promo/yawm-al-jumuah-dalil/film.html`, 29.5 s. It is one take down the live page (`clips/guide-cut.mp4`), cut from `guide.mp4` by holding 36 frames on each card and taking out the mis-holds. The stops are at 2.2, 4.23, 6.03, 7.83, 9.63, 11.43, 13.3, 15.17, 17.03, 19.03 and 20.83 s, and the footer hold is at 23.37 s.
- Titles, one per stop: «جمعتك على السنة», «السجدة والإنسان», «الغسل», «السواك والطيب», «ثياب الجمعة», «التبكير إليها», «الدنو من الإمام», «الإنصات للخطبة», «أربع ركعات بعدها», «سورة الكهف», «الصلاة عليه ﷺ» (ﷺ at 0.75em to stay in the safe zone), «ساعة الإجابة».
- Ending: the standard one. The zoom starts at 23.77 and the lift comes at 25.77. The zoomed footer ink is at x 226 to 851, and the lifted line at x 226 to 852.
- The same film was built in fframes 1.4.2 (Rust, Skia) and in Remotion 4.0.548 (React), outside the repo in `wirdy-promo-trials/`. Each version got the same clip, timings, fonts and easing. All three come within 2 px of one another. Exports: ours 227 s, fframes 10 s, Remotion 56 s. Recommended: keep ours, because promo:check and the site's tokens work on it.

## Round 4: smooth scroll, sunnah wording, a call to action

The owner said the scroll was harsh and «السجدة والإنسان» meant nothing. They asked for common wording from the sunnah, and for a call to action before «صدقة جارية».

- Scroll: the recording was sped up 5 to 8 times and its drags started with jumps of 400 to 1,600 px. Now the page is stitched from every frame of `guide.mp4` into one tall image (each step matched to within 0.5 of grey level), and `clips/guide-smooth.mp4` pans over it with a sine ease. The pans have a light motion blur (a 0.3-frame shutter). The bar is laid on top (its top state crossfades to the scrolled state between 851 and 1,255 px), and the 12 px progress line is redrawn from its measured fit, which starts at 969 px and is full at 46,353 px. A move takes 0.55 s plus 0.21 s per screen, at most 1.6 s, followed by a 0.92 s hold. The stitch and pan scripts live outside the repo, in the session scratchpad.
- Titles at 68 px in the 88 px line box: «سورتا السجدة والإنسان», «غسل الجمعة», «السواك والطيب», «ثوبان ليوم الجمعة», «التبكير إلى الجمعة», «ادنوا من الإمام», «أنصت والإمام يخطب», «أربع ركعات بعد الجمعة», «قراءة سورة الكهف», «الصلاة على النبي ﷺ», «آخر ساعة بعد العصر».
- Call to action over the footer: «احفظها لكل جمعة». Then the standard ending. The zoomed ink is at x 226 to 851, and the lift at x 226 to 852.
- The skill's "no call to action" rule now allows one, as the last title before the ending.

## Round 5: calm drift, the main sunan, a salawat ending

The owner reported three things. The first frames had a black line under the bar. The scroll was still harsh. And there were too many stops ("keep the main ones"). They asked to end on الصلاة الإبراهيمية and only then the صدقة جارية part, and to verify every claim.

- The black line was rows 342 to 353 of the tall image, never filled at scroll 0. Rows 0 to 353 now come from frame 0.
- The scroll: the page is 22 screens, so a continuous scroll in 30 s is always fast. Each stop now drifts 220 px over its shot, and shots dissolve over 0.5 s with a sine ease. Frame steps measured on the decoded clip: the largest are in the opening dissolve, and nothing jumps outside a dissolve.
- Stops, each checked against its card and source:
  - «الغسل والطيب»: 15, البخاري ٨٨٠
  - «التبكير إلى الجمعة»: 19, البخاري ٨٨١
  - «الإنصات للخطبة»: 31, البخاري ٩٣٤
  - «قراءة سورة الكهف»: 42, صحيح الجامع ٦٤٧٠
  - «آخر ساعة بعد العصر»: 46, صحيح أبي داود ١٠٤٨
- A fix: the round 4 title «أنصت والإمام يخطب» read as a command to say أنصت, which card 31 calls لغو.
- Ending: «أكثروا الصلاة عليه ﷺ» (from 43, صحيح الجامع ٢٢١٢) over the الصلاة الإبراهيمية card of كل وقت (البخاري ٣٣٧٠), reached through search and recorded as `clips/salawat.mp4`. It is stitched the same way, with the fixed «عُدّ» button masked out of the stitch and laid back from the nearest real frame. Then that page's footer.
- That footer line sits 408 clip px higher than on the guide page, so `--zoom-y` is 34.25px. The zoomed ink is at x 226 to 851, and the lift at x 226 to 852.
- Titles are 80 px. Film `promo/yawm-al-jumuah-dalil`, 27.5 s, clip `clips/guide-calm.mp4`.
- The owner approved this round as it stands: «أكثروا الصلاة عليه ﷺ» as the closing title, and the «عُدّ» button left in the last shot.
