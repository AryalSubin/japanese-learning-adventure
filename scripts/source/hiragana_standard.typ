
#set page(paper: "a4")
#set text(font: "Libertinus Serif", size: 11pt, lang: "en")
#show regex("[\u{3040}-\u{30ff}]+"): set text(font: "Noto Sans CJK JP")
#set par(justify: false, leading: 0.7em, spacing: 1em)
#set document(title: "Hiragana by the Nature Method (standard order)")

#let ink = luma(20)
#let faint = luma(115)
#let offs = (2%, 38%, 12%, 44%, 6%, 32%, 20%, 46%, 0%, 26%)

#let hdr(sec) = text(size: 9pt, fill: faint, sec)
#let ftr() = context align(center, text(size: 9pt, fill: faint, counter(page).display()))

#let word(k, r, g, star) = stack(dir: ttb, spacing: 4pt,
  text(size: 28pt, k),
  text(size: 10.5pt, style: "italic", r),
  text(size: 9.5pt, fill: faint)[#if star [★ ]#g])

#let kpage(sec, new, words) = page(
  margin: (left: 1.3cm, right: 1.3cm, top: 2cm, bottom: 1.6cm),
  header: hdr(sec), footer: ftr(),
  grid(columns: (3.4cm, 1fr), rows: (1fr,),
    pad(right: 0.4cm, stack(dir: ttb, spacing: 16pt,
      ..new.map(n => align(right, stack(dir: ttb, spacing: 2pt,
        text(size: 30pt, n.at(0)),
        text(size: 10pt, style: "italic", "[" + n.at(1) + "]")))))),
    block(width: 100%, height: 100%, stroke: (left: 0.7pt + ink), inset: (left: 0.5cm), {
      for (i, w) in words.enumerate() {
        v(1fr)
        pad(left: offs.at(calc.rem(i, offs.len())), word(w.at(0), w.at(1), w.at(2), w.at(3)))
      }
      v(1fr)
    })
  )
)

#let readpage(sec, new, items) = page(
  margin: (left: 1.3cm, right: 1.3cm, top: 2cm, bottom: 1.6cm),
  header: hdr(sec), footer: ftr(),
  grid(columns: (3.4cm, 1fr), rows: (1fr,),
    pad(right: 0.4cm, stack(dir: ttb, spacing: 16pt,
      ..new.map(n => align(right, stack(dir: ttb, spacing: 2pt,
        text(size: 30pt, n.at(0)),
        text(size: 10pt, style: "italic", "[" + n.at(1) + "]")))))),
    block(width: 100%, height: 100%, stroke: (left: 0.7pt + ink), inset: (left: 0.6cm), {
      for w in items {
        v(1fr)
        stack(dir: ttb, spacing: 3pt,
          text(size: 20pt, w.at(0)),
          text(size: 10.5pt, style: "italic", w.at(1)),
          text(size: 9.5pt, fill: faint, w.at(2)))
      }
      v(1fr)
    })
  )
)

#let npage(sec, body) = page(
  margin: (x: 2.2cm, top: 2.2cm, bottom: 2cm),
  header: hdr(sec), footer: ftr(),
  {
    text(size: 15pt, weight: "bold")[Notes: #sec]
    v(6pt)
    body
  })

#let sounds(rows) = table(columns: (1.6cm, 2cm, 1fr),
  stroke: (x, y) => (bottom: 0.3pt + luma(200)), inset: (y: 5pt, x: 4pt), align: horizon,
  ..rows.map(r => (text(size: 17pt, r.at(0)), emph(r.at(1)), r.at(2))).flatten())

#let pairs(head, rows) = {
  v(8pt)
  text(weight: "bold")[#head]
  v(2pt)
  for r in rows {
    block(breakable: false, grid(columns: (1fr,) * r.len(), column-gutter: 8pt,
      ..r.map(p => stack(dir: ttb, spacing: 2pt,
        text(size: 18pt, p.at(0)),
        text(size: 10pt, style: "italic", p.at(1)),
        text(size: 9pt, fill: faint, p.at(2))))))
    v(6pt)
  }
}

#let chart(cols, rows, label) = {
  text(weight: "bold")[#label]
  v(2pt)
  grid(columns: (1fr,) * cols, stroke: 0.4pt + luma(190), inset: (y: 5pt, x: 3pt),
    ..rows.fold((), (a, r) => a + r).map(c => if c == none { [] } else {
      align(center, stack(dir: ttb, spacing: 2pt,
        text(size: 18pt, c.at(0)),
        text(size: 8.5pt, style: "italic", fill: faint, c.at(1)))) }))
  v(10pt)
}


#page(fill: rgb("#0b0b0d"), margin: 2cm, footer: none)[
  #set text(fill: white)
  #v(1fr)
  #align(center)[
    #text(size: 40pt, tracking: 0.15em)[あいうえお] \
    #v(6pt)
    #text(size: 40pt, tracking: 0.15em, fill: rgb("#3aa8e6"))[かきくけこ] \
    #v(6pt)
    #text(size: 40pt, tracking: 0.15em, fill: rgb("#e0482f"))[がぎぐげご]
    #v(1.6cm)
    #text(size: 24pt)[Hiragana by the Nature Method] \
    #v(4pt)
    #text(size: 13pt, fill: luma(190))[Standard order: a, ka, sa, ta, na, ha, ma, ya, ra, wa]
  ]
  #v(1fr)
  #align(center, text(size: 9pt, fill: luma(150))[Modelled on _The Russian Alphabet by the Nature Method_])
]


#page(margin: (x: 2.4cm, y: 2.4cm), footer: none)[
  #text(size: 16pt, weight: "bold")[How to use this book]
  #v(8pt)
  - *The left column* shows the kana new on that page, with its romaji in brackets.
  - *Every word on the page uses only kana you have already met.* Read it aloud from the kana first. Only then glance at the italic romaji underneath and the English below it.
  - *★* marks a word you probably already know: English borrowed it from Japanese, or Japanese borrowed it from English.
  - *Notes* come at the end of each section. Read them after you have tried the page.
  - *Romaji* follows the common Hepburn style. A bar over a vowel (ō, ū) or a doubled vowel means "hold it twice as long".
  - *A word about scripts.* Japanese has two kana scripts. Hiragana is used for native words and grammar. Words borrowed from other languages are normally written in the second script, katakana. Here the ★ loanwords are written in hiragana so you can practise on words you already know; real-world signs will show them in katakana, which follows exactly the same chart.
  
]

#kpage("1 · Vowels", (("あ", "a"), ("い", "i"), ("う", "u"), ("え", "e"), ("お", "o")), (("あお", "ao", "blue", false), ("あう", "au", "to meet", false), ("あい", "ai", "love", false), ("おい", "oi", "hey!", false), ("いう", "iu", "to say", false), ("いえ", "ie", "house", false), ("いい", "ii", "good", false), ("うえ", "ue", "above", false)))

#npage("1 · Vowels")[
#sounds((("あ", "a", "a in \"father\""), ("い", "i", "ee in \"see\", but shorter"), ("う", "u", "oo in \"food\", lips relaxed (not rounded)"), ("え", "e", "e in \"bed\""), ("お", "o", "o in \"more\", with no \"oh-oo\" glide")))

*Five pure vowels.* Japanese has only five vowel sounds. Each is short and steady and never slides into a second sound: the "o" is not the English "oh" that ends in "oo". Spanish and Italian vowels are very close.

*One kana, one beat.* Every kana takes the same time to say. There is no English-style stress, so say あ・い・う as three equal beats.

*Long vowels.* A vowel written twice is held for two beats: ああ is _aa_, いい is _ii_, ええ is _ee_. Later you will see _ō_ and _ū_ in the romaji; the bar over a vowel means the same thing, so hold it twice as long. Length can change a word's meaning.

*え + い.* えい is written _ei_ and sounds like "ay" in "day".

*Look-alikes.* お is あ with an extra small stroke at the top right.
]

#kpage("2 · K row", (("か", "ka"), ("き", "ki"), ("く", "ku"), ("け", "ke"), ("こ", "ko")), (("かけ", "kake", "a bet", false), ("あか", "aka", "red", false), ("あかい", "akai", "red (adj.)", false), ("あき", "aki", "autumn", false), ("くうき", "kūki", "air", false), ("いく", "iku", "to go", false), ("いけ", "ike", "pond", false), ("ここあ", "kokoa", "cocoa", true)))

#npage("2 · K row")[
#sounds((("か", "ka", "ka in \"karma\""), ("き", "ki", "\"key\""), ("く", "ku", "\"coo\""), ("け", "ke", "ke in \"Kenny\""), ("こ", "ko", "co in \"cork\"")))

*The k sound.* Like English k, but with less puff of air. Hold a hand in front of your mouth: English "kite" puffs, English "sky" does not. Japanese k is like the one in "sky".

*Every row works the same way.* One consonant + the five vowels in the order a, i, u, e, o: _ka ki ku ke ko_. The whole chart is built like this, so once you know the pattern there is nothing more to learn about rows. (A few kana break the pattern slightly; they are flagged where they appear.)
]

#kpage("3 · Voiced: G row", (("が", "ga"), ("ぎ", "gi"), ("ぐ", "gu"), ("げ", "ge"), ("ご", "go")), (("がく", "gaku", "picture frame", false), ("えいが", "eiga", "movie", false), ("かぎ", "kagi", "key", false), ("かいぎ", "kaigi", "meeting", false), ("ぐあい", "guai", "condition", false), ("ぐうぐう", "gūgū", "snoring sound", false), ("かげ", "kage", "shadow", false), ("げき", "geki", "play (theatre)", false), ("かご", "kago", "basket", false), ("ごご", "gogo", "afternoon", false)))

#npage("3 · Voiced: G row")[
#sounds((("が", "ga", "ga in \"garden\""), ("ぎ", "gi", "\"geese\" (hard g)"), ("ぐ", "gu", "\"goo\""), ("げ", "ge", "ge in \"get\""), ("ご", "go", "go in \"gore\"")))

*What "voiced" means.* Put two fingers on your throat. Say "sss", then "zzz". With "zzz" you feel a buzz: that is your voice switched on. Everything else, tongue and lips, stays exactly the same. Pairs like s/z, k/g, t/d, p/b differ only in this buzz. The unbuzzed sound is called _voiceless_, the buzzed one _voiced_.

*How it is written.* A voiced kana is the voiceless one plus two small strokes at its top right: ゛. The strokes are called _dakuten_ ("dots"). Nothing else about the kana changes.

*か → が, き → ぎ, く → ぐ, け → げ, こ → ご.* The mouth position is the same as for k (the back of the tongue touches the soft palate), but with the voice on. This g is always hard, as in "get", never soft as in "gem". Within a word, some speakers make が sound like "ng" as in "singer"; both are fine.
#pairs("Voiceless vs voiced", ((("かき", "kaki", "persimmon"), ("かぎ", "kagi", "key")), (("かこ", "kako", "past"), ("かご", "kago", "basket")), (("かく", "kaku", "to write"), ("がく", "gaku", "picture frame")), (("こい", "koi", "carp"), ("ごい", "goi", "vocabulary"))))
]

#kpage("4 · S row (page 1 of 2)", (("さ", "sa"), ("し", "shi"), ("す", "su"), ("せ", "se"), ("そ", "so")), (("さけ", "sake", "sake", true), ("けさ", "kesa", "this morning", false), ("すし", "sushi", "sushi", true), ("しお", "shio", "salt", false), ("がす", "gasu", "gas", true), ("あいす", "aisu", "ice cream", true)))

#kpage("4 · S row (page 2 of 2)", (("さ", "sa"), ("し", "shi"), ("す", "su"), ("せ", "se"), ("そ", "so")), (("かおす", "kaosu", "chaos", true), ("せき", "seki", "seat", false), ("せかい", "sekai", "world", false), ("そこ", "soko", "there", false), ("うそ", "uso", "a lie", false)))

#npage("4 · S row")[
#sounds((("さ", "sa", "sa in \"saga\""), ("し", "shi", "\"she\""), ("す", "su", "\"sue\", the u is short"), ("せ", "se", "se in \"set\""), ("そ", "so", "so in \"sorry\"")))

*The s sound.* A clean hiss, as in "sun". The exception is し: it is _shi_, never "si". Before an i, the s softens to sh. The romaji follows the sound, not the grid.

*The vowel u can almost vanish.* す at the end of a word is often said very softly: すき sounds nearly like "ski".

*Look-alikes.* き has two crossbars; さ has one and a hooked foot.
]

#kpage("5 · Voiced: Z row", (("ざ", "za"), ("じ", "ji"), ("ず", "zu"), ("ぜ", "ze"), ("ぞ", "zo")), (("あざ", "aza", "bruise", false), ("ざせき", "zaseki", "seat", false), ("あじ", "aji", "taste", false), ("あじあ", "ajia", "Asia", true), ("すず", "suzu", "bell", false), ("すずき", "suzuki", "Suzuki", true), ("かぜ", "kaze", "wind", false), ("ぜい", "zei", "tax", false), ("ぞう", "zō", "elephant", false), ("かぞく", "kazoku", "family", false)))

#npage("5 · Voiced: Z row")[
#sounds((("ざ", "za", "za in \"pizza\""), ("じ", "ji", "j in \"jeep\""), ("ず", "zu", "\"zoo\""), ("ぜ", "ze", "ze in \"zed\""), ("ぞ", "zo", "zo in \"zorro\"")))

*さ → ざ, し → じ, す → ず, せ → ぜ, そ → ぞ.* The hiss of s plus voice gives z. じ is _ji_, as the "j" in "jeep". Word-initially, ざ ず ぜ ぞ often begin with a very light "d" (_dza_); you don't need to copy it.
#pairs("Voiceless vs voiced", ((("すす", "susu", "soot"), ("すず", "suzu", "bell")), (("いし", "ishi", "stone"), ("いじ", "iji", "stubbornness")), (("そう", "sō", "so, yes"), ("ぞう", "zō", "elephant"))))
]

#kpage("6 · T row (page 1 of 2)", (("た", "ta"), ("ち", "chi"), ("つ", "tsu"), ("て", "te"), ("と", "to")), (("たい", "tai", "Thailand", true), ("おたく", "otaku", "otaku", true), ("たいこ", "taiko", "taiko drum", true), ("しいたけ", "shiitake", "shiitake", true), ("くち", "kuchi", "mouth", false), ("ちかい", "chikai", "near", false)))

#kpage("6 · T row (page 2 of 2)", (("た", "ta"), ("ち", "chi"), ("つ", "tsu"), ("て", "te"), ("と", "to")), (("つき", "tsuki", "moon", false), ("くつ", "kutsu", "shoes", false), ("て", "te", "hand", false), ("てすと", "tesuto", "test", true), ("さいと", "saito", "website", true)))

#npage("6 · T row")[
#sounds((("た", "ta", "ta in \"tar\""), ("ち", "chi", "chee in \"cheese\""), ("つ", "tsu", "\"ts\" of \"cats\" + \"oo\""), ("て", "te", "te in \"ten\""), ("と", "to", "to in \"tore\"")))

*Two kana break the pattern.* ち is _chi_ (as in "cheese"), not "ti". つ is _tsu_: the "ts" of "cats" followed by "oo". Centuries ago these two syllables changed their sound; the kana kept their place in the chart, and romaji follows the sound.

*Look-alikes.* し is a hook that opens to the right, like a fish hook. つ is a flat wave that opens upwards.
]

#kpage("7 · Voiced: D row", (("だ", "da"), ("ぢ", "ji"), ("づ", "zu"), ("で", "de"), ("ど", "do")), (("だいじ", "daiji", "important", false), ("そうだ", "sōda", "that is so", false), ("うで", "ude", "arm", false), ("でぐち", "deguchi", "exit", false), ("あいであ", "aidea", "idea", true), ("どあ", "doa", "door", true), ("どこ", "doko", "where", false), ("どいつ", "doitsu", "Germany", true)))

#npage("7 · Voiced: D row")[
#sounds((("だ", "da", "da in \"dahlia\""), ("ぢ", "ji", "rare: sounds exactly like ji"), ("づ", "zu", "rare: sounds exactly like zu"), ("で", "de", "de in \"den\""), ("ど", "do", "do in \"door\"")))

*た → だ, て → で, と → ど.* The tongue tip is on the ridge behind the upper teeth, as for t, with the voice on.
#pairs("Voiceless vs voiced", ((("たい", "tai", "sea bream"), ("だい", "dai", "title")), (("とこ", "toko", "bed, floor"), ("どこ", "doko", "where")), (("てき", "teki", "enemy"), ("でき", "deki", "result"))))
]

#kpage("8 · N row (page 1 of 2)", (("な", "na"), ("に", "ni"), ("ぬ", "nu"), ("ね", "ne"), ("の", "no")), (("さうな", "sauna", "sauna", true), ("ないす", "naisu", "nice", true), ("かなだ", "kanada", "Canada", true), ("かたな", "katana", "katana", true), ("いぐあな", "iguana", "iguana", true), ("かたかな", "katakana", "katakana", true), ("にく", "niku", "meat", false)))

#kpage("8 · N row (page 2 of 2)", (("な", "na"), ("に", "ni"), ("ぬ", "nu"), ("ね", "ne"), ("の", "no")), (("てにす", "tenisu", "tennis", true), ("いぬ", "inu", "dog", false), ("ぬの", "nuno", "cloth", false), ("ねこ", "neko", "cat", false), ("かね", "kane", "money", false), ("のど", "nodo", "throat", false)))

#npage("8 · N row")[
#sounds((("な", "na", "na in \"nah\""), ("に", "ni", "\"knee\""), ("ぬ", "nu", "\"noo\""), ("ね", "ne", "ne in \"net\""), ("の", "no", "no in \"nor\"")))

*The n sound.* As in "net". に is _ni_ as in "knee". ぬ is "noo" with relaxed lips. Don't say "new".

*Look-alikes.* な and に are quite different, but な and た share the same top left shape: な has a curl and a dot, た does not.
]

#kpage("9 · H row (page 1 of 2)", (("は", "ha"), ("ひ", "hi"), ("ふ", "fu"), ("へ", "he"), ("ほ", "ho")), (("はな", "hana", "flower", false), ("はいく", "haiku", "haiku", true), ("ひと", "hito", "person", false), ("ひとつ", "hitotsu", "one", false), ("ないふ", "naifu", "knife", true), ("ぎふと", "gifuto", "gift", true)))

#kpage("9 · H row (page 2 of 2)", (("は", "ha"), ("ひ", "hi"), ("ふ", "fu"), ("へ", "he"), ("ほ", "ho")), (("とうふ", "tōfu", "tofu", true), ("へそ", "heso", "navel", false), ("へた", "heta", "clumsy", false), ("ほし", "hoshi", "star", false), ("ほすと", "hosuto", "host", true)))

#npage("9 · H row")[
#sounds((("は", "ha", "ha in \"hah\""), ("ひ", "hi", "h of \"huge\" + ee"), ("ふ", "fu", "between \"who\" and \"foo\": blow softly, lips do not touch teeth"), ("へ", "he", "he in \"hen\""), ("ほ", "ho", "ho in \"hoar\"")))

*Three kana to listen to.* ひ is the "h" of "huge" followed by ee. ふ is _fu_, but not the English f: blow softly through almost-closed lips, as if cooling soup. The lips do not touch the teeth. ほ is "haw".

*Particles: は and へ change sound.* Used as a small grammar word (a particle), は is read _wa_ and へ is read _e_. Spelled は, said _wa_. Spelled へ, said _e_. You will see this in the reading practice at the end. Inside normal words they keep their usual sound (はな is _hana_).

*Look-alikes.* ほ is は with an extra crossbar.

*ち → ぢ and つ → づ also exist, but they sound exactly like じ and ず.* They are used in only a few words (for example はなぢ, "nosebleed", and つづく, "to continue"), so you can skip them for now. Think of them as spelling oddities.
]

#kpage("10 · Voiced: B row (page 1 of 2)", (("ば", "ba"), ("び", "bi"), ("ぶ", "bu"), ("べ", "be"), ("ぼ", "bo")), (("ばす", "basu", "bus", true), ("そば", "soba", "soba", true), ("ばなな", "banana", "banana", true), ("いけばな", "ikebana", "ikebana", true), ("くび", "kubi", "neck", false), ("かび", "kabi", "mold", false)))

#kpage("10 · Voiced: B row (page 2 of 2)", (("ば", "ba"), ("び", "bi"), ("ぶ", "bu"), ("べ", "be"), ("ぼ", "bo")), (("ぶた", "buta", "pig", false), ("かぶき", "kabuki", "kabuki", true), ("かべ", "kabe", "wall", false), ("べつ", "betsu", "different", false), ("ぼく", "boku", "I (male)", false), ("ぼうし", "bōshi", "hat", false)))

#npage("10 · Voiced: B row")[
#sounds((("ば", "ba", "ba in \"bar\""), ("び", "bi", "\"bee\""), ("ぶ", "bu", "\"boo\""), ("べ", "be", "be in \"bet\""), ("ぼ", "bo", "bo in \"bore\"")))

*は → ば, ひ → び, ふ → ぶ, へ → べ, ほ → ぼ.* Lips close and open with the voice on: b, never v. The は row is special: it also has a second mark, ゜, see the next part.
#pairs("h, b and p", ((("ふた", "futa", "lid"), ("ぶた", "buta", "pig")),))
]

#kpage("11 · Half-voiced: P row (page 1 of 2)", (("ぱ", "pa"), ("ぴ", "pi"), ("ぷ", "pu"), ("ぺ", "pe"), ("ぽ", "po")), (("ぱす", "pasu", "pass", true), ("ぱすた", "pasuta", "pasta", true), ("ぱたぱた", "patapata", "flapping", true), ("ぴざ", "piza", "pizza", true), ("ぴあの", "piano", "piano", true), ("ぴかぴか", "pikapika", "sparkling", true)))

#kpage("11 · Half-voiced: P row (page 2 of 2)", (("ぱ", "pa"), ("ぴ", "pi"), ("ぷ", "pu"), ("ぺ", "pe"), ("ぽ", "po")), (("ぷち", "puchi", "petit", true), ("ぷかぷか", "pukapuka", "floating", true), ("ぺこぺこ", "pekopeko", "hungry", true), ("ぽすと", "posuto", "postbox", true), ("ぽてと", "poteto", "potato", true)))

#npage("11 · Half-voiced: P row")[
#sounds((("ぱ", "pa", "pa in \"spa\""), ("ぴ", "pi", "\"pee\""), ("ぷ", "pu", "\"poo\""), ("ぺ", "pe", "pe in \"pet\""), ("ぽ", "po", "po in \"pour\"")))

*は → ぱ, ひ → ぴ, ふ → ぷ, へ → ぺ, ほ → ぽ.* A small circle ゜ (called _handakuten_, "half-dakuten") turns the は row into p. The lips pop open with a small puff and no buzz. Why two marks? Centuries ago the は row was pronounced with a p. It drifted to h, and the p-sound survived as the circle, with b as the voiced version.
#pairs("h, b and p", ((("はす", "hasu", "lotus"), ("ばす", "basu", "bus"), ("ぱす", "pasu", "pass")),))
]

#kpage("12 · M row (page 1 of 2)", (("ま", "ma"), ("み", "mi"), ("む", "mu"), ("め", "me"), ("も", "mo")), (("とまと", "tomato", "tomato", true), ("ますく", "masuku", "mask", true), ("みす", "misu", "mistake", true), ("みそ", "miso", "miso", true), ("さしみ", "sashimi", "sashimi", true), ("つなみ", "tsunami", "tsunami", true), ("かみかぜ", "kamikaze", "kamikaze", true)))

#kpage("12 · M row (page 2 of 2)", (("ま", "ma"), ("み", "mi"), ("む", "mu"), ("め", "me"), ("も", "mo")), (("むし", "mushi", "insect", false), ("もでむ", "modemu", "modem", true), ("めも", "memo", "memo", true), ("あにめ", "anime", "anime", true), ("すもう", "sumō", "sumo", true), ("きもの", "kimono", "kimono", true), ("えもじ", "emoji", "emoji", true)))

#npage("12 · M row")[
#sounds((("ま", "ma", "ma in \"mama\""), ("み", "mi", "\"me\""), ("む", "mu", "\"moo\""), ("め", "me", "me in \"met\""), ("も", "mo", "mo in \"more\"")))

*The m sound.* As in "mama". め is _me_ as in "met", not "may".

*Look-alikes.* ま has a closed loop at the bottom; は and ほ are open at the bottom.
]

#kpage("13 · Y row", (("や", "ya"), ("ゆ", "yu"), ("よ", "yo")), (("やま", "yama", "mountain", false), ("やくざ", "yakuza", "yakuza", true), ("やさい", "yasai", "vegetable", false), ("やすみ", "yasumi", "holiday", false), ("ゆず", "yuzu", "yuzu", true), ("ゆかた", "yukata", "yukata", true), ("よが", "yoga", "yoga", true), ("とよた", "toyota", "Toyota", true)))

#npage("13 · Y row")[
#sounds((("や", "ya", "ya in \"yacht\""), ("ゆ", "yu", "\"you\""), ("よ", "yo", "yo in \"yore\"")))

*Only three.* や ゆ よ are _ya yu yo_. The slots for _yi_ and _ye_ are empty in the chart because Japanese has no such syllables.

*These come back.* In a later section, smaller versions of や ゆ よ will fuse with other kana to make new sounds.
]

#kpage("14 · R row (page 1 of 2)", (("ら", "ra"), ("り", "ri"), ("る", "ru"), ("れ", "re"), ("ろ", "ro")), (("らじお", "rajio", "radio", true), ("かめら", "kamera", "camera", true), ("さらだ", "sarada", "salad", true), ("くらす", "kurasu", "class", true), ("ぶらし", "burashi", "brush", true), ("からおけ", "karaoke", "karaoke", true), ("ぱり", "pari", "Paris", true), ("あめりか", "amerika", "America", true)))

#kpage("14 · R row (page 2 of 2)", (("ら", "ra"), ("り", "ri"), ("る", "ru"), ("れ", "re"), ("ろ", "ro")), (("びる", "biru", "building", true), ("ほてる", "hoteru", "hotel", true), ("みるく", "miruku", "milk", true), ("ごるふ", "gorufu", "golf", true), ("これ", "kore", "this", false), ("てれび", "terebi", "TV", true), ("ぜろ", "zero", "zero", true), ("ろしあ", "roshia", "Russia", true)))

#npage("14 · R row")[
#sounds((("ら", "ra", "tongue tap, like the \"tt\" in American \"butter\""), ("り", "ri", "same tap + ee"), ("る", "ru", "same tap + oo"), ("れ", "re", "same tap + e"), ("ろ", "ro", "same tap + o")))

*The Japanese r is neither English r nor English l.* Tap the tip of your tongue once against the ridge behind your upper teeth, like the "tt" in American "butter" or "ladder". Do not curl your tongue back, and do not roll it.

*Look-alikes.* る has a small loop at the end; ろ does not.
]

#kpage("15 · W row (page 1 of 2)", (("わ", "wa"), ("を", "o")), (("わさび", "wasabi", "wasabi", true), ("かわいい", "kawaii", "cute (kawaii)", true), ("どらま", "dorama", "drama", true), ("とるこ", "toruko", "Turkey", true), ("からて", "karate", "karate", true), ("いたりあ", "itaria", "Italy", true)))

#kpage("15 · W row (page 2 of 2)", (("わ", "wa"), ("を", "o")), (("ひらがな", "hiragana", "hiragana", true), ("さむらい", "samurai", "samurai", true), ("おりがみ", "origami", "origami", true), ("てりやき", "teriyaki", "teriyaki", true), ("やきとり", "yakitori", "yakitori", true), ("おにぎり", "onigiri", "rice ball", true)))

#npage("15 · W row")[
#sounds((("わ", "wa", "wa in \"wah\""), ("を", "o", "sounds exactly like お; only used as a grammar word")))

*わ* is _wa_ as in "wah".

*Look-alikes.* わ, れ and ね share a long left stroke. わ ends in a round belly, れ in a small kink, ね in a loop.
]

#kpage("16 · The kana ん (page 1 of 2)", (("ん", "n"),), (("ぱん", "pan", "bread", true), ("ぺん", "pen", "pen", true), ("れもん", "remon", "lemon", true), ("めろん", "meron", "melon", true), ("ぱんつ", "pantsu", "pants", true), ("ずぼん", "zubon", "trousers", true), ("ばんど", "bando", "band", true), ("てんと", "tento", "tent", true)))

#kpage("16 · The kana ん (page 2 of 2)", (("ん", "n"),), (("いんど", "indo", "India", true), ("ぱんだ", "panda", "panda", true), ("うどん", "udon", "udon", true), ("おれんじ", "orenji", "orange", true), ("ぱそこん", "pasokon", "PC", true), ("ろんどん", "rondon", "London", true), ("てんぷら", "tenpura", "tempura", true), ("ぷれぜんと", "purezento", "present", true)))

#npage("16 · The kana ん")[
#sounds((("ん", "n", "a nasal n that takes a whole beat of its own"),))

*を* sounds exactly like お. It is used for one job only: marking what a verb acts on, as in ほんをよむ, "to read a book". Because it is so limited, it only gets a mention in the reading practice at the end. In romaji it is written _o_ (some write _wo_).

*ん is not a vowel and not a consonant + vowel.* It is a nasal _n_ that takes a whole beat of its own. ほん is two beats, _ho-n_, and your tongue does not touch the roof of the mouth at the end. Never say it as "hone".

*Its sound bends with the next one.* Before p, b, m it becomes an _m_; before k, g it becomes _ng_ as in "sing". Your mouth does it automatically; the romaji keeps writing _n_. When ん is followed by a vowel or y, romaji separates it with an apostrophe: _n'_.

*Where you see it.* ぱ row kana are mostly in loanwords (ぱん, ぽすと) and in sound-words. Japanese loves sound-words: ぴかぴか is a sparkle, ぺこぺこ is a rumbling stomach. They are often a syllable repeated twice.
]

#kpage("17 · Small ゃ (page 1 of 2)", (("ゃ", "ya"),), (("しゃつ", "shatsu", "shirt", true), ("じゃず", "jazu", "jazz", true), ("じんじゃ", "jinja", "shrine", true), ("にんじゃ", "ninja", "ninja", true), ("しゃみせん", "shamisen", "shamisen", true), ("ぜん", "zen", "zen", true), ("かんじ", "kanji", "kanji", true), ("ふとん", "futon", "futon", true)))

#kpage("17 · Small ゃ (page 2 of 2)", (("ゃ", "ya"),), (("まんが", "manga", "manga", true), ("ほんだ", "honda", "Honda", true), ("ぼんさい", "bonsai", "bonsai", true), ("せんせい", "sensei", "teacher", true), ("ふじさん", "fujisan", "Mount Fuji", true), ("ぽけもん", "pokemon", "Pokemon", true), ("にんてんどう", "nintendō", "Nintendo", true), ("しんかんせん", "shinkansen", "bullet train", true)))

#npage("17 · Small ゃ")[
#sounds((("ゃ", "ya", "ya: fuses with the kana before it"),))

*One kana made from two.* A kana ending in the sound i, such as き, plus a small ゃ fuses into a single beat: き + ゃ = きゃ, _kya_. The small kana is written smaller and sits low to the right of the big one. The same trick works with most i-kana; the reference chart at the end lists them all.

*Spelling.* しゃ is _sha_ (not "shya"), ちゃ is _cha_, じゃ is _ja_. The rest are consonant + _y_ + vowel.
]

#kpage("18 · Small ゅ", (("ゅ", "yu"),), (("じゅう", "jū", "ten", false), ("しゅみ", "shumi", "hobby", false), ("りゅう", "ryū", "dragon", false), ("じゅうどう", "jūdō", "judo", true), ("ぴかちゅう", "pikachū", "Pikachu", true), ("ちゅうしゃ", "chūsha", "parking", false), ("ぎゅうにゅう", "gyūnyū", "milk", false), ("ええ", "ee", "yes", false)))

#npage("18 · Small ゅ")[
#sounds((("ゅ", "yu", "yu: fuses with the kana before it"),))

*ゅ makes _yu_.* き + ゅ = きゅ, _kyu_. Same idea as ゃ: the two kana fuse into one beat. Others: しゅ _shu_, ちゅ _chu_, じゅ _ju_.
]

#kpage("19 · Small ょ", (("ょ", "yo"),), (("ちょこ", "choko", "chocolate", true), ("きょう", "kyō", "today", false), ("しょうゆ", "shōyu", "soy sauce", true), ("ぎょうざ", "gyōza", "gyoza", true), ("きょうと", "kyōto", "Kyoto", true), ("りょこう", "ryokō", "travel", false), ("とうきょう", "tōkyō", "Tokyo", true), ("びょういん", "byōin", "hospital", false)))

#npage("19 · Small ょ")[
#sounds((("ょ", "yo", "yo: fuses with the kana before it"),))

*Size matters.* きや is _ki-ya_ (two beats); きゃ is _kya_ (one beat). The same applies to ゅ and ょ.

*ょ makes _yo_.* き + ょ = きょ, _kyo_. Others: しょ _sho_, ちょ _cho_, じょ _jo_. You will see ょ in famous place names: とうきょう, きょうと.
#pairs("One small kana changes the meaning", ((("びよういん", "biyōin", "beauty salon"), ("びょういん", "byōin", "hospital")),))
]

#kpage("20 · Small っ (page 1 of 2)", (("っ", "doubles"),), (("べっど", "beddo", "bed", true), ("かっぷ", "kappu", "cup", true), ("ばっぐ", "baggu", "bag", true), ("ねっと", "netto", "net", true), ("まっち", "matchi", "match", true), ("ろっく", "rokku", "rock", true), ("ぽっぷ", "poppu", "pop", true)))

#kpage("20 · Small っ (page 2 of 2)", (("っ", "doubles"),), (("とっぷ", "toppu", "top", true), ("ちっぷ", "chippu", "chip", true), ("ほっと", "hotto", "hot", true), ("ぺっと", "petto", "pet", true), ("らけっと", "raketto", "racket", true), ("まっちゃ", "matcha", "matcha", true)))

#npage("20 · Small っ")[
#sounds((("っ", "doubles", "a silent beat: doubles the next consonant"),))

*A silent beat that doubles the next consonant.* A small っ means: stop for one beat with your mouth already in position for the next consonant, then release it. きて is _ki-te_; きって is _kit-te_. In romaji you simply write the next consonant twice (before ch it becomes _tch_: まっちゃ is _matcha_).

*It comes before k, s, t, p, sh, ch only* (and a few others in loanwords).

*Why do English words look so strange?* Every Japanese beat is a consonant + vowel (or ん), so English words get vowels added to fit: "bed" → べっど _beddo_, "cup" → かっぷ _kappu_, "top" → とっぷ _toppu_. Say the Japanese version aloud and you'll recognise the English underneath.
#pairs("With and without っ", ((("きて", "kite", "come!"), ("きって", "kitte", "stamp")), (("さか", "saka", "slope"), ("さっか", "sakka", "writer")), (("いた", "ita", "was there"), ("いった", "itta", "went"))))
]

#kpage("21 · The bar ー (page 1 of 2)", (("ー", "long"),), (("けーき", "kēki", "cake", true), ("びーる", "bīru", "beer", true), ("ごーる", "gōru", "goal", true), ("かれー", "karē", "curry", true), ("ばたー", "batā", "butter", true), ("すーぷ", "sūpu", "soup", true), ("ぎたー", "gitā", "guitar", true), ("ぷーる", "pūru", "pool", true)))

#kpage("21 · The bar ー (page 2 of 2)", (("ー", "long"),), (("そーす", "sōsu", "sauce", true), ("こーひー", "kōhī", "coffee", true), ("たくしー", "takushī", "taxi", true), ("てーぶる", "tēburu", "table", true), ("らーめん", "rāmen", "ramen", true), ("さっかー", "sakkā", "soccer", true), ("せーたー", "sētā", "sweater", true), ("すぷーん", "supūn", "spoon", true)))

#npage("21 · The bar ー")[
#sounds((("ー", "long", "a bar: stretches the vowel before it"),))

*ー is not a letter; it is a bar that stretches the previous vowel.* こーひー is _kō-hī_. In romaji it appears as a bar over the vowel: ā ī ū ē ō.

*Where it is used.* Mostly for loanwords and informal words. In native words, long vowels are written with an extra vowel kana: ああ, いい, ええ; long _ō_ is usually written お or う (ありがとう is _arigatō_, but the written ending is う).

*Long or short? It matters.* A later page shows pairs of words that differ only in vowel length.
#pairs("Short vs long vowel", ((("ゆき", "yuki", "snow"), ("ゆうき", "yūki", "courage")), (("おばさん", "obasan", "aunt"), ("おばあさん", "obaasan", "grandmother")), (("とる", "toru", "to take"), ("とおる", "tōru", "to pass"))))
]

#readpage("Reading practice", (("は", "wa"), ("へ", "e"), ("を", "o")), (("こんにちは", "konnichiwa", "hello", false), ("おはよう", "ohayō", "good morning", false), ("ありがとう", "arigatō", "thank you", false), ("ありがとう ございます", "arigatō gozaimasu", "thank you (polite)", false), ("すみません", "sumimasen", "excuse me / sorry", false), ("おやすみ", "oyasumi", "good night", false), ("さようなら", "sayōnara", "goodbye", false), ("わたしは せんせい です", "watashi wa sensei desu", "I am a teacher", false), ("これは ほん です", "kore wa hon desu", "this is a book", false), ("ほんを よむ", "hon o yomu", "to read a book", false), ("すしを たべる", "sushi o taberu", "to eat sushi", false), ("おちゃを のむ", "ocha o nomu", "to drink tea", false), ("ねこは かわいい", "neko wa kawaii", "the cat is cute", false), ("とうきょうに いく", "Tōkyō ni iku", "to go to Tokyo", false), ("にほんへ いきます", "Nihon e ikimasu", "I go to Japan", false)))

#npage("Reading practice")[
*Particles.* Three kana change their sound when used as small grammar words: は is _wa_ (marks the topic), へ is _e_ (marks direction), を is _o_ (marks the object). Everywhere else they sound as usual.

*です and ます.* The final u is nearly silent: _desu_ sounds like "dess", _gozaimasu_ like "gozaimass".

*Not covered here.* Stroke order and writing practice; the other Japanese script (katakana), in which the loanwords above are normally written; small ぁ ぃ ぅ ぇ ぉ used for foreign sounds like "fa" or "ti"; and kanji. Katakana follows exactly the same chart you now know.
]


#page(margin: (x: 2cm, y: 1.8cm), header: hdr("Reference charts"), footer: ftr())[
  #text(size: 15pt, weight: "bold")[Reference charts]
  #v(4pt)
  The classic order, which every textbook and dictionary uses.
  #v(6pt)
  #chart(5, ((("あ", "a"), ("い", "i"), ("う", "u"), ("え", "e"), ("お", "o")), (("か", "ka"), ("き", "ki"), ("く", "ku"), ("け", "ke"), ("こ", "ko")), (("さ", "sa"), ("し", "shi"), ("す", "su"), ("せ", "se"), ("そ", "so")), (("た", "ta"), ("ち", "chi"), ("つ", "tsu"), ("て", "te"), ("と", "to")), (("な", "na"), ("に", "ni"), ("ぬ", "nu"), ("ね", "ne"), ("の", "no")), (("は", "ha"), ("ひ", "hi"), ("ふ", "fu"), ("へ", "he"), ("ほ", "ho")), (("ま", "ma"), ("み", "mi"), ("む", "mu"), ("め", "me"), ("も", "mo")), (("や", "ya"), none, ("ゆ", "yu"), none, ("よ", "yo")), (("ら", "ra"), ("り", "ri"), ("る", "ru"), ("れ", "re"), ("ろ", "ro")), (("わ", "wa"), none, none, none, ("を", "o")), (("ん", "n"), none, none, none, none)), "The 46 basic kana")
  #chart(5, ((("が", "ga"), ("ぎ", "gi"), ("ぐ", "gu"), ("げ", "ge"), ("ご", "go")), (("ざ", "za"), ("じ", "ji"), ("ず", "zu"), ("ぜ", "ze"), ("ぞ", "zo")), (("だ", "da"), ("ぢ", "ji"), ("づ", "zu"), ("で", "de"), ("ど", "do")), (("ば", "ba"), ("び", "bi"), ("ぶ", "bu"), ("べ", "be"), ("ぼ", "bo")), (("ぱ", "pa"), ("ぴ", "pi"), ("ぷ", "pu"), ("ぺ", "pe"), ("ぽ", "po"))), "Voiced and half-voiced (゛ and ゜)")
]
#page(margin: (x: 2cm, y: 1.8cm), header: hdr("Reference charts"), footer: ftr())[
  #chart(3, ((("きゃ", "kya"), ("きゅ", "kyu"), ("きょ", "kyo")), (("しゃ", "sha"), ("しゅ", "shu"), ("しょ", "sho")), (("ちゃ", "cha"), ("ちゅ", "chu"), ("ちょ", "cho")), (("にゃ", "nya"), ("にゅ", "nyu"), ("にょ", "nyo")), (("ひゃ", "hya"), ("ひゅ", "hyu"), ("ひょ", "hyo")), (("みゃ", "mya"), ("みゅ", "myu"), ("みょ", "myo")), (("りゃ", "rya"), ("りゅ", "ryu"), ("りょ", "ryo")), (("ぎゃ", "gya"), ("ぎゅ", "gyu"), ("ぎょ", "gyo")), (("じゃ", "ja"), ("じゅ", "ju"), ("じょ", "jo")), (("びゃ", "bya"), ("びゅ", "byu"), ("びょ", "byo")), (("ぴゃ", "pya"), ("ぴゅ", "pyu"), ("ぴょ", "pyo"))), "Fused sounds (kana + small ゃ ゅ ょ)")
  #text(size: 9.5pt, fill: faint)[Also: small っ doubles the next consonant; ー lengthens the previous vowel.]
]
