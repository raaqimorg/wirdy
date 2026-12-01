# أذكار صحيحة ثابتة عن النبي ﷺ

## The one thing

«أذكار صحيحة ثابتة عن النبي ﷺ بمصدرها، كل ما تحتاجه في يومك، بدون إعلانات، مفتوح المصدر.»

The viewer keeps adhkar from lists passed on without a source. The film opens on the proof, the card of «دعوة ذي النون» with «صحّحه الألباني في صحيح الترمذي (٣٥٠٥)», pulls back, goes home and down through every section, reaches the footer and its link to the code, and ends on «صدقة جارية عن شروق». The words are plain, for anyone: «مصدره», never «تخريج».

## The storylines

The owner asked for all three as films and picked C. Round two: the opening showed a cut card at the top, and the end card needed no mark. Round three, on the owner's request: keep that opening, present «أذكار صحيحة من السنة», show the sections of the home page («كل ما تحتاجه»), say the site is open source, and end on «صدقة جارية عن شروق». Round four: one scroll to the footer, not drags and flicks; the owner's three texts as the titles («أذكار صحيحة ثابتة عن النبي ﷺ بمصدرها», «كل ما تحتاجه في يومك», «بدون إعلانات مفتوح المصدر»), with ﷺ added; no «شارك فيه».

**A. أكثر دعاء النبي ﷺ.** The section page, the source of «ربنا آتنا» (صحيح البخاري ٦٣٨٩), its page, then a zoom that lifts the dua out as type. Day.

**B. ما تحتاجه الآن.** Search for «الثبات» (six results, all in «جوامع الدعاء»), «يا مقلب القلوب», its page, and the image «الصورة» makes. Night.

**C. لكل دعاء مصدره** (picked). Opens close on the open card of «دعوة ذي النون» and pulls back. Day.

## The spec

Silent, 1080 by 1920, 23.5 seconds, light, one scene, one phone (`--screen: 500px`, so a two-line title fits above it inside the safe zone). The phone carries two camera moves: `data-motion="unzoom"` on the phone opens 2.13 times around (269.9, 408.99) px of its box, the middle of the card, moved down 53.84 px, settling from 1.2 s over 2.2 s; `data-motion="zoom"` on a wrapper around the phone closes 4.081 times around (269.48, 963.3), moved by (1.9, -678.47), from 17.4 s over 2 s. The titles are 62 px, each line in a 62 px × 1.3 line box; the first and third run on two lines, so the title cell is always two lines tall and the phone never moves.

| Seconds      | Title                                  | Screen                                                                                                            |
| ------------ | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 0 to 3.4     | none                                   | close on the whole card: «لا إله إلا أنت سبحانك إني كنت من الظالمين», its virtue, its source; the camera pulls back |
| 3.6 to 7.8   | أذكار صحيحة ثابتة / عن النبي ﷺ بمصدرها | the whole phone; the home page opens at 6.28 (covered by `before-188.png`)                                        |
| 8.3 to 12.6  | كل ما تحتاجه في يومك                   | one flick from the top of the home page, through every section, settling at its foot at 11.9                      |
| 13.1 to 17.1 | بدون إعلانات / مفتوح المصدر             | the footer, still: «صدقة جارية عن شروق», «المظهر · قتهب», the link to the code                                    |
| 17.4 to 19.4 | none                                   | the camera zooms into «صدقة جارية عن شروق»                                                                        |
| 19.4 to 23.5 | none                                   | the line lifted out as type, «وِردي» at 20.2, wirdy.site at 20.6; no mark                                          |

`hold-120.png` holds the open card until 4 s; the clip plays from 4.02 s (`data-start="-0.0167"`) until 16 s, inside a `film__take` that hides it there; `end-500.png`, a still frame of the foot, takes over from 16 s, since the clip ends at 16.77 s. A cover's `--at` is the film time of the change: the clip time plus `data-start` (frame 189, 6.3 s, shows at 6.2833).

### Measured

- The phone's black body: x 271 to 808, down to y 1624, centered.
- The card in the clip: y 405 to 1472, x 48 to 1158 of the 1206 by 2622 frame.
- The dedication in the clip: ink x 417 to 787, y 2253 to 2298 (the page settles at 99%, 38 px higher than a full stop). The zoomed line at 19.35 s: x 225 to 852, y 743 to 820; the typeset line: x 226 to 852, y 744 to 820.
- «وِردي» ink x 411 to 667, centered within 1 px; the end card's gap is 64 px, so the dots of «ي» clear wirdy.site.

### The take

Recorded as `walk` with `showTouches: false` and `trimStatic: false`, from `/jawami-al-dua/`, light, scrolled so the top of the card of «دعوة ذي النون» sits just under the bar (y 0.146 to 0.151) and no card above it shows: from the top, a drag 0.86 to 0.17 over 900 ms, then 0.6 to 0.553 over 500 ms, both without momentum; read the card's top from the tree, and nudge again if the card above shows. Then one `run-sequence`: tap its «التخريج» (0.847, 0.342), hold 4 s; tap «وِردي، الرئيسية» (0.81, 0.1), wait for «الصباح والمساء», hold 2.2 s; flick 0.92 to 0.32 in 150 ms, once; hold 7 s. A flick of 0.9 to 0.38 stopped at 82% and 88% in two runs, so the take uses the stronger one and checks the page reached its foot. The source opens at frame 70, the home page at frame 189, and the flick runs from frame 264 to 356.
