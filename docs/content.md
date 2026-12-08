# Content

The standard every file in `content/adhkar/` meets. The schema (`src/lib/schema.ts`) refuses what a type can refuse, the content tests check what a test can check. A reviewer checks the rest against dorar.net.

## What goes in

A dhikr goes in when dorar.net, or two other sources that agree, show one of these:

1. It is in Sahih al-Bukhari or Sahih Muslim.
2. al-Albani grades it صحيح or حسن.
3. Two graders call it صحيح or حسن in their own words, and at least one of them is early: he died before the 14th century AH and is in `src/lib/graders.json`. This holds when al-Albani grades it ضعيف. The rulings of al-Hakim, صدر الدين المناوي, and شعيب الأرناؤوط do not count, and no card cites them (`counted: false` in `src/lib/graders.json`).

Only a grader's own words on this hadith count: «صحيح», «حسن», «إسناده جيد», «ثابت», «لا بأس به», and the like. Silence does not count, nor «أخرجه في صحيحه», nor «غريب» alone, nor a ruling dorar.net infers from an author's stated method or his symbols («حسن كما قال في المقدمة», the symbols of al-Suyuti), nor a ruling on a mursal chain or on a Companion's own words, nor Ibn al-Qayyim's own judgment in زاد المعاد.

A Companion's dhikr goes in only when the same hadith shows that the Prophet ﷺ heard and approved it, such as «لقد سأل الله باسمه الأعظم». The approval is in the hadith, not inferred from silence, and the hadith passes the same rule.

The rule covers the count, the time, and each phrase. A count, time, or phrase that only a weak narration gives stays out, even when the rest of the hadith is sound.

## What stays out

- A dhikr that al-Albani grades ضعيف جدا, منكر, موضوع, or لا أصل له in any of his books, whoever accepts it. Example: «حسبي الله» seven times morning and evening («منكر» and «موضوع»). A test refuses a proof that keeps such a ruling of his.
- A dhikr that al-Albani grades ضعيف, with fewer than two explicit graders who accept it. Example: «الحمد لله الذي كساني ما أواري به عورتي», which Ibn Hajar alone calls حسن.
- A count that no sound narration states. A stated number counts, as a command or as what the Prophet ﷺ did, such as «وإني لأستغفر الله في اليوم مائة مرة».
- A phrase that al-Albani excludes from a ruling he otherwise accepts. Example: «يحيي ويميت» in the tahlil said 100 times a day.

## When scholars disagree

When al-Albani accepts a dhikr and another major grader weakens it, or al-Albani has two rulings that disagree, the dhikr stays. `note` records the dispute and its source. The card does not show it.

A dhikr in by the third rule cites in `takhrij` the grader whose page states the moment, the count, and the virtue, and the other graders who accept it in `rulings`, and the card lists each of them with its link. al-Albani's ruling against it stays in the proof, not on the card.

When al-Albani changed his ruling (dorar.net shows «تراجع الشيخ»), the later ruling decides. Example: the tahlil ten times after Fajr (weakened, then accepted) is in; the ten salawat morning and evening (accepted, then weakened) is out.

## Occasions

Each dhikr belongs to one occasion: its folder. The folder is the occasion's id and its link, spelled out from the heading: «بعد الصلاة» is `content/adhkar/bad-al-salah/` and `/bad-al-salah/`, «الصباح والمساء» `al-sabah-wa-al-masa`. The same id names the proofs, the emblem, and the images. `src/lib/occasions.ts` holds the order and the headings, and the build refuses a folder it does not list. The home page shows the sections in that order, as one list with no headings: the daily adhkar and the duas of every time first, then the prayer, then the day from waking to sleep and its dealings, then what befalls a reader, then the times of the year. A section's color comes from its place on the list ([Color](branding/color.md#the-color-of-a-section)), so a new order recolors them.

A section answers one question a reader has in the moment: where am I, what am I doing, or what do I feel. Its name says what the reader looks for, and no section is «متفرقة». A section has three to five groups, and a group two to six adhkar, where its adhkar allow it. جوامع الدعاء has too many for both, so it has seven groups, three of them of seven. أثناء الصلاة has more groups, because its hadiths name each moment of the prayer (Muslim 771 alone names the opening, the bowing, the rising, the prostration, and the end), and each moment is a group. The sections of worship keep the order of the day and the prayer.

| Folder                  | Heading        |
| ----------------------- | -------------- |
| `al-sabah-wa-al-masa`   | الصباح والمساء |
| `jawami-al-dua`         | جوامع الدعاء   |
| `kull-waqt`             | كل وقت         |
| `al-adhan-wa-al-masjid` | الأذان والمسجد  |
| `athna-al-salah`        | أثناء الصلاة    |
| `bad-al-salah`          | بعد الصلاة      |
| `ind-al-istiqaz`        | عند الاستيقاظ   |
| `ind-al-nawm`           | عند النوم      |
| `al-taam-wa-al-sharab`  | الطعام والشراب |
| `al-khuruj-wa-al-safar` | الخروج والسفر  |
| `al-bayt-wa-al-ahl`     | البيت والأهل    |
| `al-nas-wa-al-majalis`  | الناس والمجالس |
| `al-hamm-wa-al-ghadab`  | الهم والغضب    |
| `al-marad-wa-al-ruqyah` | المرض والرقية  |
| `al-mawt-wa-al-janaiz`  | الموت والجنائز |
| `al-matar-wa-al-rih`    | المطر والريح   |
| `al-mawasim-wa-al-hajj` | المواسم والحج  |

«جوامع الدعاء» holds the comprehensive duas of no set time: those he ﷺ made, and those he heard and approved or told of, such as «الدعاء باسم الله الأعظم» and «دعوة ذي النون». He ﷺ chose such duas: «كان يستحب الجوامع من الدعاء، ويدع ما سوى ذلك» (صحيح الجامع ٤٩٤٩, [dorar.net](https://dorar.net/h/bK8tO2Hd)). «كل وقت» keeps the dhikr: tasbih, tahlil, tahmid, istighfar, and the salawat. A dua that a sound narration ties to a time stays in that time's section, and one that only a weak narration ties to a time stays here, with a `note`. «جوامع الدعاء» opens with «أفضل الدعاء» of «كل وقت», and it and «الصباح والمساء» close with «الصلاة الإبراهيمية» of «كل وقت»: the page shows that card, which keeps its one file in «كل وقت» ([`exceptions.md`](exceptions.md), "Two pages show cards of «كل وقت»").

The guides take their place among the sections: «الطب النبوي» after «المرض والرقية», and «سنن الجمعة» last, after «المواسم والحج» ([The guides](#the-guides)). Each guide names the occasion it follows in `after` (`src/lib/site.ts`).

A dhikr of two occasions, such as آية الكرسي, has one file in each, with the takhrij of that occasion's hadith. One hadith can give both: «دعاء المصيبة» is in الهم والغضب for every calamity, and in الموت والجنائز for a death, since Umm Salama said it when Abu Salama died. The same text can also stand twice in one section, when each has its own hadith with its own moment, count, or virtue: التهليل عشرًا after الفجر and after المغرب, and «تاج الذكر» a hundred times and ten times.

## The order of a page

The order is the number that starts the file name. It follows these rules, in this order:

1. The order a hadith states. Examples: «تمام المائة» after the tasbih, and «اجعلهن آخر ما تتكلم به» last before sleep.
2. The sequence of the moment: the adhan, then wudu, then going out, entering, and leaving the mosque.
3. Adhkar of one kind stay together under a `group`. Every dhikr on a page has a `group`, so the page shows its index. In الصباح والمساء, a dhikr goes to the group of its meaning, whatever its count. «الحفظ» opens the page with the adhkar whose only promised virtue is protection, in this order: آية الكرسي, المعوذات, «بسم الله الذي لا يضر», «أعوذ بكلمات الله التامات», and خواتيم البقرة. Then أصبحنا وأمسينا, الاستغفار والدعاء, and التوحيد والتسبيح.
4. Where no moment gives a sequence (جوامع الدعاء, the sections from الطعام والشراب on, and الطب النبوي), the groups go from the most sacred down, or in the order of the need. جوامع الدعاء: the duas that are answered, the good of this world and the next, wellbeing and provision (asking for them and seeking refuge from their loss, together), guidance and steadfastness, knowledge and deeds, forgiveness and salvation from the fire and the trials, then الاستعاذة from the evils of the self, of the days and companions, and of death. المواسم والحج: the crescent and fasting, then the first ten days of ذو الحجة, then الأضحية, then the rites of الحج. الطعام والشراب: before the meal, the blessing in it, after it, then the dua for whoever fed you. البيت والأهل: اللباس, entering the house, the house at night, الخلاء, then marriage and children. الخروج والسفر: leaving the house and the market, seeing a traveler off, riding, then the journey and the return, so دعاء الركوب sits beside دعاء السفر, which opens with the same آية. الناس والمجالس: السلام, kindness and love, the gathering and the tongue, then sneezing. الهم والغضب: what he loves and what he dislikes, then worry, الكرب and debt, fear and the enemy, then anger, the whispers of الشيطان, and الطيرة in one group (anger and the whispers are both from الشيطان), then الاستخارة. المرض والرقية: the sick person, then الرقية, then visiting the sick and seeing the afflicted. الموت والجنائز: from the deathbed to the grave, the deathbed and what follows a death in two groups. المطر والريح: the wind and the clouds, the rain, the prayer for rain, then the sounds of animals. الطب النبوي: الرقية, the reward of the sick, the principles of treatment (the diet of the recovering among them), the remedies by their blessing (honey, then Zamzam, then the others, then cupping), then الكي, the last of the three in «الشفاء في ثلاثة», then keeping healthy and contagion. A hadith goes to the group of the reason it states: «غطوا الإناء» is in contagion, since its reason is «ليلة ينزل فيها وباء».
5. Texts of like wording sit side by side, such as «اللهم إني أعوذ بك من الكسل والهرم» and «اللهم إني أعوذ بك من العجز والكسل», or «باسمك رب وضعت جنبي» and «اللهم خلقت نفسي». Inside a group they follow each other; in two groups, one ends its group and the other opens the next. The rules above come first: a text whose moment or stated order puts it elsewhere stays there, such as «اللهم إني أعوذ برضاك من سخطك» in السجود and at the end of الوتر.

Each group has a Latin slug, such as `/al-sabah-wa-al-masa/#al-hifz`, in `GROUP_SLUGS` (`src/lib/groups.ts`). The schema takes only a group listed there, so a new group needs its slug first. A slug is lowercase words joined by hyphens, and never equals a dhikr's slug on the same page.

Where no hadith states an order, the order is for reading only. It is not a sunnah, and the site never says it is.

## The file

The name is `<order>-<slug>.md`, such as `01-sayyid-al-istighfar.md`: two digits, then the slug. The path gives the occasion and the order, and the frontmatter never repeats them. The slug spells out the title, in the Latin of the other slugs: `al-` for the article, `wa-` for «و», `-ah` for a closing «ة» (`-at` before a noun it is joined to), no mark for «ء» or «ع», and the spellings already in use (`allahumma`, `bismillah`, `astaghfirullah`, `al-hamdu-lillah`, `subhan-allah`). When two titles on one page are the same, each adds what tells it apart: its `context`, or its count («تاج الذكر» is `taj-al-dhikr-miah-marrah` and `taj-al-dhikr-ashr-marrat`). `ind-al-nawm/04-ayat-al-kursi.md` has the page `/ind-al-nawm/ayat-al-kursi/` and the place `/ind-al-nawm/#ayat-al-kursi`. A new order keeps the link. A new title may rename the slug, with a redirect from the old link in `public/_redirects`, straight to the new page; a test refuses a published link with no redirect, and a redirect to a page that is not there. `src/lib/permalinks.json` lists every published link, and the tests refuse a missing one. `src/lib/schema.ts` is the full schema.

```markdown
---
title: 'سيد الاستغفار'
headline: 'سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك'
count: 1
mode: 'both'
quran: false
takhrij:
  grader: 'البخاري'
  source: 'صحيح البخاري ٦٣٠٦'
  ruling: 'صحيح'
  url: 'https://dorar.net/h/1Xe5exzh'
translation: 'O Allah, You are my Lord. There is no god but You. ...'
tags: ['أذكار الصباح والمساء', 'سيد الاستغفار', 'الاستغفار', 'التوبة', ...]
---

اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، ...
```

- `title`: the short Arabic name, for the page, the link, and the card. Use the known name, such as «سيد الاستغفار», or the first words. It holds no place or time (a test refuses «عند», «بعد», «قبل», and «في الصلاة»), and never repeats the moment the card shows under it.
- `context`: where or when it is said, such as «عند النوم». Add it only when the name is in more than one place, so each `title` with its `context` is unique. A heading shows it under the name, smaller and lighter. Plain text (the tab, a share, a link, a button label) joins them as «آية الكرسي (عند النوم)» (`fullTitle` in `src/lib/title.ts`). A title that names its place stays whole, such as «الدعاء بعد الأذان».
- `names`: the other names a reader knows the dhikr by and searches for, such as «تاج الاستغفار» for «سيد الاستغفار» or «غراس الجنة» for «الباقيات الصالحات». Search finds a name as it finds the title, and a result found by a name shows it beside the title. The card shows only the title. When a known name becomes the title, the old title moves here if it was a name, such as «تمام المئة», and not the opening words. A name goes in only when two sites opened in the session give it to this dhikr, or its own hadith does, as «أحب الكلام إلى الله أربع» does. It never repeats the title, and adhkar of different texts never share one.
- `headline`: the name of the page on its own, for the browser tab, search results, and shares, so a reader who searched for the dhikr sees only the dhikr. It is the dhikr's words, such as «باسمك اللهم أموت وأحيا». A name goes before the words only when the dhikr is known by it: its own name, such as «سيد الاستغفار» or «آية الكرسي», or the «دعاء» people search for, such as «دعاء دخول المسجد» or «دعاء السفر». It never names a section of the site, nor a time or place the page only belongs to («في الصباح والمساء», «عند النوم», «بعد الصلاة»). Its words come from the text, and a virtue only from `fadl`. At most 66 letters. Adhkar of the same text share one headline, and one canonical page ([Metadata](branding/metadata.md#each-page)).
- `count`: the number the sound narration states, or 1.
- `counts`: one number for each phrase, when the narration gives each its own, such as `[33, 33, 34]`. The phrases are the parts between «، ». Leave `count` at 1. The build fails when numbers and phrases differ.
- `mode`: `sabah` or `masaa` for a dhikr of one time only, `both` otherwise.
- `ayat`: how much of each سورة shows. The file keeps the whole text. Only قرآن files use `first` or `fold`.
  - `all`, the default, shows every آية.
  - `first` shows the first آية of each سورة, for سور the reader knows by heart, such as المعوذات. The card adds «تقرأ إلى آخر السورة» («تقرأ كل سورة إلى آخرها» for more than one).
  - `fold` is for a long سورة. Each سورة shows the whole آيات that fit 250 letters (at least one). A button, «أكمل القراءة، ٨ آيات», opens the rest in place: a `<details>`, no script, reading «طيّ» while open. Copy gives the آيات that show, with «وتتمة الآيات في الصفحة». The card shares its 250 letters among the سور, with the same line.
- `from`: the number of the first آية of each سورة, in the order of the text, such as `[255]` or `[1, 1]`. Only قرآن files have it, and each needs it. The card ends each آية with its number. A test checks it, and each سورة's count of lines, against the Tanzil source of the proof.
- `when`: a short Arabic cue for the moment, such as «عند الخروج من المنزل». Leave it out when the occasion heading or the `group` is enough, as «في السجود» under «السجود» (a test refuses one that is the `group`). It names the moment only, not the manner, source, or virtue. The card shows it first, with the count.
- `how`: the manner the narration gives, such as «يضع يده اليمنى تحت خدّه». The card shows it on its own line, under the moment.
- `group`: a short Arabic heading from `GROUP_SLUGS`, such as «الطعام والشراب». Adhkar in a row with one `group` show under it. Use it for one situation in an occasion, or for alternatives. A page where every dhikr has a group opens with links to its groups.
- `form`: the number of an alternative, from 1. Adhkar of one group and one `form` are said together, and one form is enough. The page shows them in one card, under «الصيغة الأولى» and so on, with «تكفي واحدة منها». Each keeps its own file, link, and page.
- `fadl`: the virtue in the words of the same hadith, such as «كفته من كل شيء». Give the whole virtue the hadith states, every reward in it, with no «…»: the card shows it in its own row under the text, muted, so a long one costs the reader nothing. Stop where the virtue ends, and leave out the story around it. A virtue of more than about 200 letters goes to the owner first. Leave it out when the hadith states none. It never brings in a second source.
- `takhrij.grader`: the reason the dhikr is in, as dorar.net names him: `البخاري`, `مسلم`, or `الألباني`, or under the third rule one of the graders who accept it.
- `takhrij.source`: the book and number as dorar.net shows them (الصفحة أو الرقم), in Arabic numerals.
- `takhrij.ruling`: the ruling as dorar.net shows it (خلاصة حكم المحدث), with the scholar when the book is not al-Bukhari or Muslim. The schema refuses a ruling that does not accept it (صحيح, حسن, جيد, ثابت, قوي, or لا بأس), and one with ضعيف, موضوع, منكر, لا أصل, or شاذ.
- `takhrij.url`: the dorar.net page of that hadith and ruling (`/hadith/sharh/<id>` or `/h/<id>`), never a search page. The page states the occasion and the time, not only the text.
- `rulings`: under the third rule, the other graders who accept the hadith, each with `grader`, `source`, `ruling`, and `url` as in `takhrij`. The schema refuses a ruling that does not accept it, and `src/lib/proofs.test.ts` refuses fewer than two graders with `takhrij`, none of them early, or a grader marked `counted: false`. Each must match a ruling or a dorar.net page in the proof.
- When the hadith commands a dhikr without its words, such as «ثم صلّوا عليّ» after the adhan, the takhrij is the command, and `note` names the source of the words.
- `note`: a wording difference, a dispute, or a common weak addition. The card does not show it.
- `translation`: the meaning of the whole body in plain English, for a reader who does not read Arabic and for the tags. It follows the text in the file, never another narration: a morning and evening dhikr gives the morning words with the evening ones in brackets («[evening: ...]»), and a قرآن file translates every آية. The same text has the same translation in every section, and a test refuses two. No dashes. The site does not show it yet.
- `tags`: 8 to 50 Arabic themes, for search and grouping (up to 80 for a قرآن file, since a whole سورة holds many). The meaning of the text is the source of truth, not where the file sits: a tag names what the text, its `fadl`, or the hadith of its `takhrij` says or plainly means, and nothing else. So a tag never repeats a label: no section title, no composite `group` («الاستغفار والدعاء»), no kind (ذكر، دعاء، حديث نبوي), no count («ثلاث مرات»), no praise of the text («دعاء قصير»، «فضل الذكر»). A moment the hadith gives is meaning and stays («النوم»، «السجود»، «الصباح»), and so does a one-word `group` the text is about («الوضوء»). No narrator or Companion: the `rawi` field holds the narrator. A prophet, an angel, or Iblis stays when the text names him («جبريل»، «إبراهيم عليه السلام»). No story from another narration (no «النظر في المرآة» on «اللهم كما حسنت خلقي»), and no example a reader might search for that the text does not hold (no «السيارة» on دعاء الركوب). Each tag is Arabic words with no tashkil and no tatweel, with «ال» where Arabic uses it. One idea has one tag: a narrow variant folds into the broader tag («اثنا عشر ملكا» is «تسابق الملائكة»), and a number or a phrase of the text is no tag. Words with two meanings take one: «الدين» is religion and a debt is «الديون»; «العين» is the evil eye and the eye itself is «البصر»; «السحر» is magic and the hour before dawn is «وقت السحر»; «الشهادة» is the testimony and martyrdom is «الشهادة في سبيل الله»; «الهامة» is the owl of the pre-Islamic omen and a venomous creature is «ذوات السموم»; «الإفطار» is breaking a fast; «النار» is Hell, never another fire. `src/lib/tags.json` lists every approved tag in Arabic order, and the schema refuses any other: use a tag from the list, and add a new one only for a new idea. A test refuses an approved tag no text uses. A short text takes fewer tags, never a synonym or a virtue it does not state to reach a count: one of «التداوي», not «الدواء» and «العلاج» beside it. The schema refuses fewer than 8, more than 80, a repeat, and a mark, and a test refuses more than 50 outside قرآن. The site does not show them yet.

## The text

- Write full tashkil, as the sound narration gives it.
- Mark the words that change between morning and evening as `{{morning|evening}}`, such as `{{أَصْبَحْنَا|أَمْسَيْنَا}}`. Only `al-sabah-wa-al-masa` files with `mode: "both"` use markers.
- Write قرآن in Tanzil's Uthmani text ([tanzil.net](https://tanzil.net)), one آية on each line, a blank line between سور. Leave out the بسملة: it is not a counted آية of these سور. Download with «rub el hizb» off, so there is no ۞, and change nothing else (see `NOTICE`). Use `ayat: "fold"` for a long سورة, such as السجدة and الملك.
- When one hadith gives two texts for two moments, such as entering and leaving the mosque, write two files, each with its own `when`.

## How to check a dhikr

1. Open the `takhrij.url` page on dorar.net.
2. Check the text against its hadith, phrase by phrase.
3. Check that the page states the occasion, the count, and the time.
4. Check that the book is al-Bukhari or Muslim, or the scholar is al-Albani with صحيح or حسن, or that two graders accept it under the third rule. Copy the book, number, and ruling exactly.
5. Search dorar.net for other rulings on the hadith. Record a dispute in `note`.

## The proof

`verification/<occasion>/<slug>.json` holds a dhikr's proof, so a checked dhikr is not checked again. `bun run verification` computes each status. No field says a dhikr is proven.

- `sources`: each page read, with its text as the page gave it. Only dorar.net gives a ruling. Shamela gives the wording in the books. hdith.com and sunnah.com give the wording in the primary collections. Tanzil gives the Quran. alukah.net proves nothing alone. usul.ai searches inside one book of the Turath and Shamela editions, so it finds a hadith's Shamela page, but its text is Shamela's, and it proves nothing alone. Each page carries the `date` it was read, the day in Riyadh (`today` in `scripts/run.ts`, and the capture script), so a page read after midnight there is not dated the day before.
- A dhikr needs dorar.net and Shamela. Look up hdith.com and sunnah.com, and where they have the book, at least one carries the text. A page not found is `absent`, with the searches tried.
- `claims`: what the card states (`text`, `count`, `moment`, `manner`, `fadl`, `takhrij`), each with the exact words of a source. The count, moment, and fadl are in the cited dorar.net page. «كل وقت» and «جوامع الدعاء» state no moment (`TIMELESS` in `src/lib/occasions.ts`), so a dhikr there claims one only with a `when` or a `context`, and moving a dhikr between them keeps its proof.
- `differences`: a phrase a source lacks, with the reason. `commanded`: the hadith commands it, and another source gives the words. `carried`: the hadith gives one form and says the other is the same. `narration`: editions or narrations differ. `reported`: the hadith reports he said it, and another source gives the words. A Quran text, and a `commanded` or `reported` text, needs words of its own hadith on each Shamela, hdith.com, and sunnah.com page, so a page of another hadith never passes. Every one of those pages holds words the proof cites. When two sources disagree on a ruling or a wording, ask the owner.
- `rulings`: the other rulings on dorar.net, kept with `bun run verification:ruling`. They hold the graders of a card's `rulings`, and al-Albani's rulings on a hadith that the third rule lets in.

A proof ends when what it proves changes. A change of order, title, names, group, form, ayat, or note ends nothing. Every dhikr is proven: `src/lib/proofs.test.ts` refuses a dhikr with no proof, a dhikr that changed since its proof, and a record whose dhikr is gone. A new dhikr comes with its record in the same change.

## The guides

A guide holds sound hadiths to read, not adhkar to say: no count, moment, or card of their own. `GUIDES` in `src/lib/site.ts` lists them, each with its folder in `content/`, which is also its page (`/sunan-al-jumuah/`), its color, and its emblem. A hadith's order is the number that starts its file name, as for a dhikr. «الطب النبوي» shows after «المرض والرقية», and «سنن الجمعة» last. On the section menu they stay in a group of their own, after the occasions.

| Folder              | Heading     |
| ------------------- | ----------- |
| `sunan-al-jumuah`   | سنن الجمعة  |
| `al-tibb-al-nabawi` | الطب النبوي |

A guide shows on one page, under a heading for each `group`. Each hadith also has a page of its own, `<page><slug>/`, with its place on the list (`<page>#<slug>`), and the previous and next hadith. Its link is permanent like a dhikr's, and is in `src/lib/permalinks.json`.

- The same rule lets a hadith in. The schema refuses a ruling of weakness, as for a dhikr. A hadith in by the third rule cites the other graders who accept it in `rulings`, as a dhikr does, and `src/lib/content.test.ts` refuses fewer than two graders, none of them early, or a grader whose ruling does not count. A guide hadith has no proof, so al-Albani's ruling against it goes in `note`.
- `title`: a short name of its topic, such as «الحبة السوداء», never words cut from the middle of a sentence («فكأنما قرب بدنة») unless the hadith opens with them. `rawi`: the narrating Companion, in the genitive, since the card reads «عن أبي هريرة». `group`: its heading, with a slug in `GROUP_SLUGS`.
- `headline`: the name of its page on its own, as for a dhikr: the words of the hadith, cut to the sentence a reader searches for, such as «إذا صلى أحدكم الجمعة فليصل بعدها أربعًا». A narration takes the words around his ﷺ saying when the saying alone means nothing. Unique.
- The body is the matn as the book gives it, cut from the page by script, from where the Companion's words start. Never shorten or join it by hand. A vowel the page gets wrong is corrected, such as «رسولُ اللهُ» for «رسولُ اللهِ», but never a letter.
- A hadith of only his ﷺ words has them alone, with no quotation marks, like a dhikr. A narration (an exchange, an act, or a narrator's gloss) keeps «» around his words, so the reader sees where they start.
- In a group, the general hadith comes before the particular.
- `note` records a dispute over a ruling, with its source.
- `translation` and `tags` follow the rules for a dhikr. The tags carry neither the guide's heading nor the `rawi`, which have their own fields.
- `takhrij.url` is the dorar.net page, or one of two other sources that agree, with `takhrij.also` the other. Two sources stand for dorar.net only when they are on two sites and each states the book, the number, and, for al-Albani, his ruling. sunnah.com prints his ruling on Abu Dawud and Mishkat al-Masabih, Shamela in its Sunan editions («[حكم الألباني]»), and usul.ai holds his own books, such as «صحيح وضعيف الجامع الصغير». A usul.ai page counts only for another book than the Shamela page, since both serve the Turath editions. The tests refuse a takhrij without dorar.net and without a second source on another site.

### الجمعة

`content/sunan-al-jumuah/` holds the sunan of Friday. After its virtue and its ruling, the groups follow the day from its night to its sunset: the night, the fast of the day, and Fajr, الغسل and الطيب, the clothes, going early, the mosque, the khutbah, listening to it, the prayer, what follows it, what fills the rest of the day (سورة الكهف and the salawat), and last the hour of answer, whose latest time is the last hour after العصر. A phrase that only a weak narration gives stays out, such as «وليلة الجمعة» in «أكثروا الصلاة علي يوم الجمعة»: al-Albani holds the hadith sound without it (تمام المنة ٣٢٤). What is said on Friday is not copied into an occasion: the guide keeps the command, and the words of the salawat stay in `kull-waqt`.

### الطب النبوي

`content/al-tibb-al-nabawi/` holds what the Prophet ﷺ said and did about treatment, healing, and keeping well (honey, black seed, Zamzam, ajwa dates, cupping, cautery, fever, ruqyah, contagion, eating and drinking). The groups follow rule 4 of "The order of a page": الرقية, the reward of the sick, the principles of treatment, the remedies, الكي, then keeping well (العافية, الطعام والشراب) and contagion.

What is said over the sick (a pain, a visit, and the words of الرقية) is a dhikr in `al-marad-wa-al-ruqyah`, «المرض والرقية». Do not copy it here. الطب النبوي keeps the hadiths about الرقية: its permission, its virtue, and its ruling.
