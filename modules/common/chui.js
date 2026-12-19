/* ===== 共通：方剤ごとの注意文（2026-12-18 から） =====
   証ナビの各テーマに手で書いていた方剤ごとの注意文を、ここ1か所に集めたもの。文は移す前のまま（出典の札も文の中にある）。
   - f：その文が対象にする方剤（表記は証ナビのまま。NAME_INDEX で原典の id に直す）。s：院長の要約（あれば閉じた状態はこの1行、タップで原文）。
   - hide：この文を出すときに出さない文（同じ内容がこの文に含まれているもの）。
   - herb：何の生薬についての文か（文に「〜を含む」と生薬名が出るものだけ。2つのときは配列）。妊婦（9.5）・メーカー差・15.1 など生薬に結びつかない文には付けない。
   付け方（全テーマ共通。証ごとの例外の指定は作らない。2026-12-19 院長決定）：
   - 証ナビ：証ごとに付く文の集合は modules/shou/chui-sets.js（所見に左右されない固定の集合）。その集合を、
     文の方剤（f）のうち1剤でも本文の対象の方剤に入る文は注意の本文、それ以外は折りたたみ「ほかの方剤の注意（N件）」に分けるだけ（どの所見の状態でも、どちらかに必ず出る）。
     本文の対象：判定が当てはまるとき（この証が判定の1位・点が0でない・recommend が既定の処方でない）は recommend が返す処方（「判定で推奨」）。
     それ以外（所見なし・1位ではない証のタブ・当てはまらない所見）は対応処方 main の1剤目だけ（「主の処方」）。判断は shou.js の recNow。
     本文の herb の文は、生薬ごとに「生薬（対象の方剤のうちその生薬を含むもの）：短い語（CHUI_HERB_SHORT）」の1行にまとめ、元の文は折りたたみに残す（chuiHerbLines）。
     テーマ側の caution は常に本文。build が集合とテーマの caution を証ごとに data/chui-baseline.tsv と照らし、欠けていたら止まる。
   - 原典タブ：その方剤だけについての文（文に出てくる方剤名がその1剤だけ）。
   - 副作用タブ（併用チェック）：1剤だけの文は選んだ方剤の分を「選んだ方剤の注意」に。複数の方剤にまたがる文は、
     そのうち2剤以上が選ばれているときに「重なりの注意」に。
   出典の確かめは sources/shou-citations.md。方剤に結びつかない注意（生薬ごと・診療の手順）は各テーマの caution に残す。 */
var CHUI = [
{"id": "yokukan-hf", "f": ["抑肝散"], "t": "抑肝散：心不全（体液貯留・急激な体重増加・息切れ等）の報告あり<span class='ref'>PMDA 添付文書：ツムラ抑肝散 11.1.3（2023年12月改訂 第1版）</span>"},
{"id": "yokukan-ip", "f": ["抑肝散"], "t": "抑肝散：間質性肺炎・肝機能障害の報告<span class='ref'>PMDA 添付文書：ツムラ抑肝散 11.1.1・11.1.5（2023年12月改訂 第1版）</span>"},
{"id": "yokukan3-kanzo", "herb": "甘草", "f": ["抑肝散", "抑肝散加陳皮半夏", "釣藤散"], "t": "抑肝散・抑肝散加陳皮半夏・釣藤散は甘草を含む → 偽アルドステロン症。血清K・血圧を確認（併用チェックで重複を確認）<span class='ref'>PMDA 添付文書：ツムラ抑肝散 8.2・11.1.2（2023年12月改訂 第1版）</span><span class='ref'>PMDA 添付文書：ツムラ抑肝散加陳皮半夏 8.2・11.1.1（2023年12月改訂 第1版）</span><span class='ref'>PMDA 添付文書：ツムラ釣藤散 8.2・11.1.1（2023年12月改訂 第1版）</span>"},
{"id": "yokukan2-ichou", "f": ["抑肝散", "抑肝散加陳皮半夏"], "t": "抑肝散・抑肝散加陳皮半夏：胃腸の著しく弱い人では食欲不振・胃部不快感・悪心・下痢等<span class='ref'>PMDA 添付文書：ツムラ抑肝散 9.1.1（2023年12月改訂 第1版）</span><span class='ref'>PMDA 添付文書：ツムラ抑肝散加陳皮半夏 9.1.1（2023年12月改訂 第1版）</span>"},
{"id": "yokukan-kami-kanzo", "f": ["抑肝散", "加味逍遥散"], "t": "抑肝散・加味逍遥散も甘草を含む → 血清K・血圧を確認（偽アルドステロン症）。高齢者は減量など。抑肝散は心不全（体液貯留・急激な体重増加・息切れ等）の報告あり<span class='ref'>PMDA 添付文書：ツムラ抑肝散 11.1.3（2023年12月改訂 第1版）</span>", "hide": ["yokukan-hf"]},
{"id": "kami-sanshishi", "herb": "山梔子", "f": ["加味逍遥散"], "t": "加味逍遥散は山梔子を含む。長期（多くは5年以上）で腸間膜静脈硬化症 → 定期的な CT・大腸内視鏡を。腹痛・下痢・便秘・腹部膨満の繰り返しや便潜血陽性で中止<span class='ref'>PMDA 添付文書：ツムラ加味逍遙散 8.3・11.1.4（2023年12月改訂 第1版）</span>"},
{"id": "kami-kanzo", "f": ["加味逍遥散"], "t": "加味逍遥散は甘草を含む → 偽アルドステロン症（低K・血圧上昇・浮腫・体重増加）。血清K・血圧を確認。肝機能障害の報告もある<span class='ref'>PMDA 添付文書：ツムラ加味逍遙散 8.2・11.1.1・11.1.3（2023年12月改訂 第1版）</span>"},
{"id": "kami-ninpu", "f": ["加味逍遥散"], "t": "加味逍遥散：牡丹皮を含む → 妊婦には投与しないことが望ましい（流早産の危険）<span class='ref'>PMDA 添付文書：ツムラ加味逍遙散 9.5（2023年12月改訂 第1版）</span>"},
{"id": "saikoryu-ip", "f": ["柴胡加竜骨牡蛎湯"], "t": "柴胡加竜骨牡蛎湯：間質性肺炎・肝機能障害の報告（咳・呼吸困難・発熱で服用を中止し、すぐ連絡）<span class='ref'>PMDA 添付文書：ツムラ柴胡加竜骨牡蛎湯 11.1.1・11.1.2（2023年12月改訂 第1版）</span>"},
{"id": "saikoryu-maker", "f": ["柴胡加竜骨牡蛎湯"], "t": "柴胡加竜骨牡蛎湯は、メーカーによって大黄の有無が異なる"},
{"id": "saikoryu-15-1", "f": ["柴胡加竜骨牡蛎湯"], "s": "抗てんかん薬で自殺念慮の海外報告あり（添付文書15.1）", "t": "柴胡加竜骨牡蛎湯（その他の注意・臨床使用に基づく情報）：「海外で実施された複数の抗てんかん薬における、てんかん、精神疾患等を対象とした199のプラセボ対照臨床試験の検討結果において、自殺念慮及び自殺企図の発現のリスクが、抗てんかん薬の服用群でプラセボ群と比較して約2倍高く（抗てんかん薬服用群：0.43%、プラセボ群：0.24%）、抗てんかん薬の服用群では、プラセボ群と比べ1000人あたり1.9人多いと計算された（95%信頼区間：0.6-3.9）。また、てんかん患者のサブグループでは、プラセボ群と比べ1000人あたり2.4人多いと計算されている。」<span class='ref'>PMDA 添付文書：ツムラ柴胡加竜骨牡蛎湯 15.1（2023年12月改訂 第1版）</span>"},
{"id": "ryutan-ip", "f": ["竜胆瀉肝湯"], "t": "竜胆瀉肝湯：間質性肺炎・肝機能障害の報告（咳・呼吸困難・発熱などがあれば中止）<span class='ref'>PMDA 添付文書：ツムラ竜胆瀉肝湯 11.1.1・11.1.4（2023年12月改訂 第1版）</span>"},
{"id": "ryutan-sanshishi", "herb": "山梔子", "f": ["竜胆瀉肝湯"], "t": "竜胆瀉肝湯は山梔子を含む。長期（多くは5年以上）で腸間膜静脈硬化症 → 定期的な CT・大腸内視鏡を<span class='ref'>PMDA 添付文書：ツムラ竜胆瀉肝湯 8.3・11.1.5（2023年12月改訂 第1版）</span>"},
{"id": "ryutan-kanzo", "herb": "甘草", "f": ["竜胆瀉肝湯"], "t": "竜胆瀉肝湯は甘草を含む → 偽アルドステロン症。血清K・血圧を確認<span class='ref'>PMDA 添付文書：ツムラ竜胆瀉肝湯 8.2・11.1.2（2023年12月改訂 第1版）</span>"},
{"id": "ryutan-ichou", "f": ["竜胆瀉肝湯"], "t": "竜胆瀉肝湯：胃腸の著しく弱い人では食欲不振・胃部不快感・悪心・嘔吐・下痢等<span class='ref'>PMDA 添付文書：ツムラ竜胆瀉肝湯 9.1.1（2023年12月改訂 第1版）</span>"},
{"id": "ryutan-ogon", "herb": ["黄芩", "山梔子"], "f": ["竜胆瀉肝湯"], "t": "竜胆瀉肝湯は黄芩・山梔子を含む"},
{"id": "sanou-daio", "herb": "大黄", "f": ["三黄瀉心湯"], "t": "三黄瀉心湯は大黄を含む → 下痢・腹痛。妊婦には投与しないことが望ましい。授乳婦：ダイオウ中のアントラキノン誘導体が母乳中に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ三黄瀉心湯 9.1.1・9.1.2・9.5・9.6・11.2（2023年12月改訂 第1版）</span>"},
{"id": "sanou-ip", "f": ["三黄瀉心湯"], "t": "三黄瀉心湯：間質性肺炎・肝機能障害の報告<span class='ref'>PMDA 添付文書：ツムラ三黄瀉心湯 11.1.1・11.1.2（2023年12月改訂 第1版）</span>"},
{"id": "oren-sanshishi", "f": ["黄連解毒湯"], "t": "黄連解毒湯は山梔子を含む → 長期で腸間膜静脈硬化症。間質性肺炎・肝機能障害の報告<span class='ref'>PMDA 添付文書：ツムラ黄連解毒湯 8.2・11.1.1〜11.1.3（2023年12月改訂 第1版）</span>"},
{"id": "chikujo-kanzo", "herb": "甘草", "f": ["竹茹温胆湯"], "t": "竹茹温胆湯は甘草を含む → 偽アルドステロン症。血清K・血圧を確認<span class='ref'>PMDA 添付文書：ツムラ竹じょ温胆湯 8.2・11.1.1（2023年12月改訂 第1版）</span>"},
{"id": "sansonin-kamikihi-kanzo", "herb": "甘草", "f": ["酸棗仁湯", "加味帰脾湯"], "t": "酸棗仁湯・加味帰脾湯は甘草を含む → 偽アルドステロン症。血清K・血圧を確認<span class='ref'>PMDA 添付文書：ツムラ酸棗仁湯 8.2・11.1.1（2023年12月改訂 第1版）</span><span class='ref'>PMDA 添付文書：ツムラ加味帰脾湯 8.2・11.1.1（2023年12月改訂 第1版）</span>"},
{"id": "sansonin-ichou", "f": ["酸棗仁湯"], "t": "酸棗仁湯：胃腸の弱い人では食欲不振・胃部不快感・悪心・腹痛・下痢等<span class='ref'>PMDA 添付文書：ツムラ酸棗仁湯 9.1.1（2023年12月改訂 第1版）</span>"},
{"id": "kamikihi-sanshishi", "herb": "山梔子", "f": ["加味帰脾湯"], "t": "加味帰脾湯は山梔子を含む。長期（多くは5年以上）で腸間膜静脈硬化症 → 定期的な CT・大腸内視鏡を。腹痛・下痢・便秘・腹部膨満の繰り返しや便潜血陽性で中止<span class='ref'>PMDA 添付文書：ツムラ加味帰脾湯 8.3・11.1.3（2023年12月改訂 第1版）</span>"},
{"id": "rokumi-jiin-ichou", "f": ["六味丸", "滋陰降火湯"], "t": "六味丸・滋陰降火湯（地黄を含む）：胃腸の著しく弱い人では食欲不振・胃部不快感・悪心・嘔吐・下痢等<span class='ref'>PMDA 添付文書：ツムラ六味丸 9.1.1・11.2（2023年12月改訂 第1版）</span><span class='ref'>PMDA 添付文書：ツムラ滋陰降火湯 9.1.1（2023年12月改訂 第1版）</span>", "hide": ["rokumi-ichou"]},
{"id": "jiin-kanzo", "herb": "甘草", "f": ["滋陰降火湯"], "t": "滋陰降火湯は甘草を含む → 偽アルドステロン症。血清K・血圧を確認<span class='ref'>PMDA 添付文書：ツムラ滋陰降火湯 8.2・11.1.1（2023年12月改訂 第1版）</span>"},
{"id": "rokumi-ninpu", "f": ["六味丸"], "t": "六味丸：牡丹皮を含む → 妊婦には投与しないことが望ましい（流早産の危険）<span class='ref'>PMDA 添付文書：ツムラ六味丸 9.5（2023年12月改訂 第1版）</span>"},
{"id": "rokumi-ichou", "f": ["六味丸"], "t": "六味丸：胃腸の著しく弱い人では食欲不振・胃部不快感・悪心・嘔吐・下痢等<span class='ref'>PMDA 添付文書：ツムラ六味丸 9.1.1・11.2（2023年12月改訂 第1版）</span>"},
{"id": "bosho", "f": ["大承気湯", "調胃承気湯"], "t": "芒硝（大承気湯・調胃承気湯）：無水ボウショウを含む。治療上食塩制限が必要な患者に継続投与する場合は注意<span class='ref'>PMDA 添付文書：ツムラ大承気湯・調胃承気湯 その他の注意</span>"},
{"id": "daisaiko-ip", "herb": "黄芩", "f": ["大柴胡湯"], "t": "大柴胡湯は黄芩を含む → 間質性肺炎・肝障害"},
{"id": "tsudo-ninpu", "f": ["通導散"], "t": "通導散は大黄・芒硝・紅花を含む → 妊婦には投与しないことが望ましい。授乳婦：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>"},
{"id": "daikenchu", "f": ["大建中湯"], "t": "大建中湯：腹部膨満・腹痛・下痢、肝機能障害の報告。肝障害のある人は悪化のおそれ。間質性肺炎の報告もある"},
{"id": "junchou-mashinin", "f": ["潤腸湯", "麻子仁丸"], "t": "潤腸湯・麻子仁丸とも大黄を含む。瀉下作用には個人差があり、高齢者は減量など。用法は食前又は食間"},
{"id": "junchou", "f": ["潤腸湯"], "t": "潤腸湯：胃腸の弱い人では食欲不振・胃部不快感・腹痛・下痢。黄芩を含み、間質性肺炎・肝機能障害の報告もある"},
{"id": "hochu-shoken-kanzo", "herb": "甘草", "f": ["補中益気湯", "小建中湯"], "t": "補中益気湯・小建中湯は甘草を含む（小建中湯は膠飴も含む）"},
{"id": "hachimi-ninpu", "f": ["八味地黄丸"], "t": "八味地黄丸：牡丹皮を含む → 妊婦には投与しないことが望ましい（流早産の危険。附子の副作用も出やすい）<span class='ref'>PMDA 添付文書：ツムラ八味地黄丸 9.5（2023年12月改訂 第1版）</span>"},
{"id": "kakkon-mao", "herb": "麻黄", "f": ["葛根湯"], "t": "葛根湯は麻黄を含む。狭心症・心筋梗塞等、重症高血圧、排尿障害、甲状腺機能亢進症では悪化のおそれ。高齢者は減量など。改善しなければ続けない"},
{"id": "seijo-ogon", "herb": ["黄芩", "山梔子"], "f": ["清上防風湯"], "t": "清上防風湯は山梔子・黄芩を含む"},
{"id": "oren-ryutan-ogon", "herb": ["黄芩", "山梔子"], "f": ["黄連解毒湯", "竜胆瀉肝湯"], "t": "黄連解毒湯・竜胆瀉肝湯は黄芩・山梔子を含む"},
{"id": "hange-byakujutsu", "f": ["半夏白朮天麻湯"], "t": "半夏白朮天麻湯は黄柏・乾姜を含む。甘草は含まない"},
{"id": "tsudo-tokaku-ninpu", "f": ["通導散", "桃核承気湯"], "t": "通導散・桃核承気湯は大黄・芒硝を含む → 妊婦には投与しないことが望ましい（流早産の危険）。授乳婦：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>"},
{"id": "keishibukuryo-ninpu", "f": ["桂枝茯苓丸"], "t": "桂枝茯苓丸も妊婦には投与しないことが望ましい（流早産の危険）"},
{"id": "goshuyu-nigai", "f": ["呉茱萸湯"], "t": "呉茱萸湯はとても苦い。温服や、オブラートの工夫を"},
{"id": "goshuyu-kanzo", "f": ["呉茱萸湯"], "t": "呉茱萸湯は甘草を含まない"},
{"id": "juzen-rokumi-hachimi-ichou", "f": ["十全大補湯", "六味丸", "八味地黄丸"], "t": "十全大補湯・六味丸・八味地黄丸：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等", "hide": ["juzen-ichou", "rokumi-ichou"]},
{"id": "hachimi-bushi", "herb": "附子", "f": ["八味地黄丸"], "t": "八味地黄丸は附子を含む"},
{"id": "keishikaogi-maker", "f": ["桂枝加黄耆湯"], "t": "桂枝加黄耆湯は取り扱うメーカーが限られる"},
{"id": "boi-hochu-kanzo", "herb": "甘草", "f": ["防己黄耆湯", "補中益気湯"], "t": "防己黄耆湯・補中益気湯は甘草を含む"},
{"id": "unsei-sanshishi", "f": ["温清飲"], "t": "温清飲：山梔子 → 長期で腸間膜静脈硬化症。間質性肺炎・肝機能障害の報告"},
{"id": "inchin-bofu-daio", "f": ["茵蔯蒿湯", "防風通聖散"], "t": "茵蔯蒿湯・防風通聖散は大黄を含む → 下痢・腹痛。妊婦には投与しないことが望ましい。授乳婦：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>。山梔子も含む（長期で腸間膜静脈硬化症）"},
{"id": "shosaiko-daisaiko-saikoryu-ip", "f": ["小柴胡湯", "大柴胡湯", "柴胡加竜骨牡蛎湯"], "t": "小柴胡湯・大柴胡湯・柴胡加竜骨牡蛎湯：間質性肺炎・肝機能障害の報告。咳・息切れ・発熱が出たら服用を止めてすぐ連絡するよう伝える", "hide": ["saikoryu-ip", "daisaiko-ip"]},
{"id": "rikkunshi-kanzo", "herb": "甘草", "f": ["六君子湯"], "t": "六君子湯は甘草を含む"},
{"id": "shoseiryu-shinpi-mao", "f": ["小青竜湯", "神秘湯"], "t": "小青竜湯・神秘湯は麻黄を含む。狭心症・心筋梗塞等、重症高血圧、排尿障害、甲状腺機能亢進症では悪化のおそれ。高齢者は減量など。小青竜湯は間質性肺炎の報告もある"},
{"id": "saiboku-ip", "herb": "黄芩", "f": ["柴朴湯"], "t": "柴朴湯は黄芩を含む → 間質性肺炎の報告あり（咳の悪化・発熱に注意）"},
{"id": "seihai-shini", "f": ["清肺湯", "辛夷清肺湯"], "t": "清肺湯・辛夷清肺湯：山梔子 → 長期で腸間膜静脈硬化症。間質性肺炎・肝機能障害の報告"},
{"id": "makyo-mao", "herb": "麻黄", "f": ["麻杏甘石湯"], "t": "麻杏甘石湯は麻黄を含む"},
{"id": "shoseiryu-maobushi-mao", "herb": "麻黄", "f": ["小青竜湯", "麻黄附子細辛湯"], "t": "小青竜湯・麻黄附子細辛湯は麻黄を含む"},
{"id": "shinbu-hachimi-maobushi-bushi", "herb": "附子", "f": ["真武湯", "八味地黄丸", "麻黄附子細辛湯"], "t": "真武湯・八味地黄丸・麻黄附子細辛湯は附子を含む", "hide": ["hachimi-bushi", "shinbu-bushi"]},
{"id": "hachimi-gosha-bushi", "herb": "附子", "f": ["八味地黄丸", "牛車腎気丸"], "t": "八味地黄丸・牛車腎気丸は附子を含む", "hide": ["hachimi-bushi"]},
{"id": "hachimi-gosha-ninpu", "f": ["八味地黄丸", "牛車腎気丸"], "t": "八味地黄丸・牛車腎気丸：牡丹皮（牛車腎気丸は牛膝も）を含む → 妊婦には投与しないことが望ましい（流早産の危険。附子の副作用も出やすい）<span class='ref'>PMDA 添付文書：ツムラ八味地黄丸 9.5（2023年12月改訂 第1版）</span><span class='ref'>PMDA 添付文書：ツムラ牛車腎気丸 9.5（2023年12月改訂 第1版）</span>", "hide": ["hachimi-ninpu"]},
{"id": "ryutan-saikoryu-daisaiko-ip", "herb": "黄芩", "f": ["竜胆瀉肝湯", "柴胡加竜骨牡蛎湯", "大柴胡湯"], "t": "竜胆瀉肝湯・柴胡加竜骨牡蛎湯・大柴胡湯は黄芩を含む → 間質性肺炎・肝障害", "hide": ["daisaiko-ip"]},
{"id": "hochu-kamikihi-kanzo", "herb": "甘草", "f": ["補中益気湯", "加味帰脾湯"], "t": "補中益気湯・加味帰脾湯は甘草を含む"},
{"id": "sairei-ip", "f": ["柴苓湯"], "t": "柴苓湯：間質性肺炎、劇症肝炎・肝機能障害の報告。頻尿・排尿痛・血尿などの膀胱炎様症状も"},
{"id": "sairei-ogon", "herb": "黄芩", "f": ["柴苓湯"], "t": "柴苓湯は黄芩を含む"},
{"id": "shinbu-bushi", "herb": "附子", "f": ["真武湯"], "t": "真武湯は附子を含む"},
{"id": "ryutan-nyoshin-saikoryu-ogon", "herb": "黄芩", "f": ["竜胆瀉肝湯", "女神散", "柴胡加竜骨牡蛎湯"], "t": "竜胆瀉肝湯・女神散・柴胡加竜骨牡蛎湯は黄芩を含む"},
{"id": "juzen-ichou", "f": ["十全大補湯"], "t": "十全大補湯：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等"},
{"id": "hachimi-gosha-shinbu-bushi", "herb": "附子", "f": ["八味地黄丸", "牛車腎気丸", "真武湯"], "t": "八味地黄丸・牛車腎気丸・真武湯は附子を含む", "hide": ["hachimi-gosha-bushi", "hachimi-bushi", "shinbu-bushi"]},
{"id": "seijo-sanshishi", "f": ["清上防風湯"], "t": "清上防風湯：山梔子 → 長期で腸間膜静脈硬化症。肝機能障害の報告"},
{"id": "keigai-ogon", "herb": ["黄芩", "山梔子"], "f": ["荊芥連翹湯"], "t": "荊芥連翹湯は黄芩・山梔子を含む"},
{"id": "keiyoku-tokaku-ninpu", "f": ["桂枝茯苓丸加薏苡仁", "桃核承気湯"], "t": "桂枝茯苓丸加薏苡仁・桃核承気湯：妊婦には投与しないことが望ましい（流早産の危険）。授乳婦（桃核承気湯＝大黄）：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>"},
{"id": "jumi-hainou-keigai-kanzo", "herb": "甘草", "f": ["十味敗毒湯", "排膿散及湯", "荊芥連翹湯"], "t": "十味敗毒湯・排膿散及湯・荊芥連翹湯は甘草を含む（併用チェックで重複を確認）", "hide": ["jumi-kanzo", "hainou-kanzo"]},
{"id": "chizuso", "f": ["治頭瘡一方"], "t": "治頭瘡一方は大黄・紅花を含む → 下痢・腹痛。妊婦には投与しないことが望ましい。授乳婦：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>"},
{"id": "jumi-kanzo", "herb": "甘草", "f": ["十味敗毒湯"], "t": "十味敗毒湯は甘草を含む"},
{"id": "keishibukuryo-keiyoku-ninpu", "f": ["桂枝茯苓丸", "桂枝茯苓丸加薏苡仁"], "t": "桂枝茯苓丸・桂枝茯苓丸加薏苡仁も妊婦には投与しないことが望ましい（流早産の危険）", "hide": ["keishibukuryo-ninpu"]},
{"id": "hainou-kanzo", "herb": "甘草", "f": ["排膿散及湯"], "t": "排膿散及湯は甘草を含む"},
{"id": "juzen-hochu-kanzo", "herb": "甘草", "f": ["十全大補湯", "補中益気湯"], "t": "十全大補湯・補中益気湯は甘草を含む"},
{"id": "saikoryu-daisaiko-ip", "herb": "黄芩", "f": ["柴胡加竜骨牡蛎湯", "大柴胡湯"], "t": "柴胡加竜骨牡蛎湯・大柴胡湯は黄芩を含む → 間質性肺炎・肝障害", "hide": ["daisaiko-ip"]},
{"id": "juzen-shimotsu-ichou", "f": ["十全大補湯", "四物湯"], "t": "十全大補湯・四物湯：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等", "hide": ["juzen-ichou"]},
{"id": "toki-juzen-kanzo", "herb": "甘草", "f": ["当帰飲子", "十全大補湯"], "t": "当帰飲子・十全大補湯は甘草を含む"},
{"id": "unsei-oren-saikoseikan", "herb": ["黄芩", "山梔子"], "f": ["温清飲", "黄連解毒湯", "柴胡清肝湯"], "t": "温清飲・黄連解毒湯・柴胡清肝湯は山梔子・黄芩を含む"},
{"id": "kakkon-maobushi-mao", "herb": "麻黄", "f": ["葛根湯", "麻黄附子細辛湯"], "t": "葛根湯・麻黄附子細辛湯は麻黄を含む。狭心症・心筋梗塞等、重症高血圧、排尿障害、甲状腺機能亢進症では悪化のおそれ。高齢者は減量など。改善しなければ続けない"},
{"id": "keishikakakkon-maker", "f": ["桂枝加葛根湯"], "t": "桂枝加葛根湯は取り扱うメーカーが限られる"},
{"id": "shakuyaku-kanzo", "herb": "甘草", "f": ["芍薬甘草湯"], "t": "芍薬甘草湯は甘草が多い（1日6g）→ 偽アルドステロン症・低K。うっ血性心不全・心室細動・心室頻拍の報告あり（動悸・息切れ・倦怠感・めまい・失神等で中止）。血清K・血圧を確認<span class='ref'>PMDA 添付文書：ツムラ芍薬甘草湯 11.1.2・11.1.3（2023年12月改訂 第1版）</span>"},
{"id": "juzen-hachimi-ichou", "f": ["十全大補湯", "八味地黄丸"], "t": "十全大補湯・八味地黄丸：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等", "hide": ["juzen-ichou"]},
{"id": "nijutsu-ogon", "herb": "黄芩", "f": ["二朮湯"], "t": "二朮湯は黄芩を含む"},
{"id": "boi-kanzo", "herb": "甘草", "f": ["防己黄耆湯"], "t": "防己黄耆湯は甘草を含む → 偽アルドステロン症（むくみの悪化）に注意"},
{"id": "mao-makyo-maobushi", "herb": "麻黄", "f": ["麻黄湯", "麻杏甘石湯", "麻黄附子細辛湯"], "t": "麻黄湯・麻杏甘石湯・麻黄附子細辛湯は麻黄を含む → 改善しなければ続けない", "hide": ["makyo-mao"]},
{"id": "keishibukuryo-tokaku-ninpu", "f": ["桂枝茯苓丸", "桃核承気湯"], "t": "桂枝茯苓丸・桃核承気湯：妊婦には投与しないことが望ましい（流早産の危険）。授乳婦（桃核承気湯＝大黄）：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>", "hide": ["keishibukuryo-ninpu"]},
{"id": "bakumon-kanzo", "herb": "甘草", "f": ["麦門冬湯"], "t": "麦門冬湯は甘草を含む"},
{"id": "ninjin-yoei-ichou", "f": ["人参養栄湯"], "t": "人参養栄湯：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等"},
{"id": "rokumi-jiin-sanmotsu-ichou", "f": ["六味丸", "滋陰降火湯", "三物黄芩湯"], "t": "六味丸・滋陰降火湯・三物黄芩湯：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等", "hide": ["rokumi-ichou", "rokumi-jiin-ichou"]},
{"id": "sanmotsu-ip", "herb": "黄芩", "f": ["三物黄芩湯"], "t": "三物黄芩湯は黄芩を含む → 間質性肺炎・肝障害"},
{"id": "sanou-bofu-daio", "herb": "大黄", "f": ["三黄瀉心湯", "防風通聖散"], "t": "三黄瀉心湯・防風通聖散は大黄を含む → 下痢・腹痛。妊婦には投与しないことが望ましい。授乳婦：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>", "hide": ["sanou-daio"]},
{"id": "hochu-seisho-kanzo", "herb": "甘草", "f": ["補中益気湯", "清暑益気湯"], "t": "補中益気湯・清暑益気湯は甘草を含む"},
{"id": "bofu-ichou", "f": ["防風通聖散"], "t": "防風通聖散：胃腸の弱い人では軟便・下痢、汗の多い人では発汗過多・全身脱力感、体力の衰えた人では副作用が出やすい"},
{"id": "bofu", "f": ["防風通聖散"], "t": "防風通聖散：麻黄・大黄・甘草・黄芩・山梔子を含む。間質性肺炎・肝機能障害・偽アルドステロン症・腸間膜静脈硬化症（長期）の報告。循環器疾患・重症高血圧では悪化のおそれ。妊婦には投与しないことが望ましい。授乳婦：ダイオウ中のアントラキノン誘導体が母乳に移行し、乳児の下痢を起こすことがある<span class='ref'>PMDA 添付文書：ツムラ大黄甘草湯ほか 9.6</span>"},
{"id": "daisaiko-saikoryu-ogon", "herb": "黄芩", "f": ["大柴胡湯", "柴胡加竜骨牡蛎湯"], "t": "大柴胡湯・柴胡加竜骨牡蛎湯は黄芩を含む"},
{"id": "rikkunshi-hochu-ninjin-kanzo", "herb": "甘草", "f": ["六君子湯", "補中益気湯", "人参湯"], "t": "六君子湯・補中益気湯・人参湯は甘草を含む", "hide": ["rikkunshi-kanzo"]},
{"id": "jiin-toki-ichou", "f": ["滋陰降火湯", "当帰飲子"], "t": "滋陰降火湯・当帰飲子：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等"},
{"id": "kanbaku-kanzo", "herb": "甘草", "f": ["甘麦大棗湯"], "t": "甘麦大棗湯は甘草の量が多い → 長期・併用では偽アルドステロン症に注意"},
{"id": "juzen-ninjin-ichou", "f": ["十全大補湯", "人参養栄湯"], "t": "十全大補湯・人参養栄湯：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等", "hide": ["juzen-ichou", "ninjin-yoei-ichou"]},
{"id": "toki-shimotsu-ichou", "f": ["当帰飲子", "四物湯"], "t": "当帰飲子・四物湯（地黄を含む）：胃腸の著しく弱い人では食欲不振・胃部不快感・下痢等が出ることがある。用法は食前又は食間"},
{"id": "saikoryu-daisaiko-unsei-yokukan-ip", "f": ["柴胡加竜骨牡蛎湯", "大柴胡湯", "温清飲", "抑肝散"], "t": "柴胡加竜骨牡蛎湯・大柴胡湯・温清飲・抑肝散：間質性肺炎・肝機能障害の報告。咳・息切れ・発熱が出たら服用を止めてすぐ連絡するよう伝える", "hide": ["saikoryu-ip", "daisaiko-ip", "yokukan-ip"]},
{"id": "saikoryu-oren-ip", "f": ["柴胡加竜骨牡蛎湯", "黄連解毒湯"], "t": "柴胡加竜骨牡蛎湯・黄連解毒湯：間質性肺炎・肝機能障害の報告（咳・息切れ・発熱で中止・連絡）", "hide": ["saikoryu-ip"]},
{"id": "hange-shashin-ip", "herb": "黄芩", "f": ["半夏瀉心湯"], "t": "半夏瀉心湯は黄芩を含む → 間質性肺炎・肝障害"},
{"id": "eppi-mao", "herb": "麻黄", "f": ["越婢加朮湯"], "t": "越婢加朮湯は麻黄を含む。狭心症・心筋梗塞等、重症高血圧、排尿障害、甲状腺機能亢進症では悪化のおそれ。高齢者は減量など"},
{"id": "shofu-ichou", "f": ["消風散"], "t": "消風散：胃腸の弱い人では食欲不振・胃部不快感・軟便・下痢が出ることがある"},
{"id": "maobushi", "f": ["麻黄附子細辛湯"], "t": "麻黄附子細辛湯は麻黄と附子の両方を含む"}
];
var CHUI_BY_ID = {};
function chuiStrip(t){ return String(t).replace(/<span class='ref'>[\s\S]*?<\/span>/g, ""); }
CHUI.forEach(function(e){
  CHUI_BY_ID[e.id] = e;
  e.ids = e.f.map(function(n){ return NAME_INDEX[n] || n; });
  e.names = formulaIds(chuiStrip(e.t));   /* 文（出典の札を除く）に出てくる方剤 */
});
function chuiHidden(list){
  var h = {};
  list.forEach(function(e){ (e.hide || []).forEach(function(x){ h[x] = 1; }); });
  return h;
}
function chuiSort(list, order){
  var pos = {};
  order.forEach(function(id, i){ if (!(id in pos)) pos[id] = i; });
  var first = function(e){ var p = e.ids.filter(function(id){ return id in pos; }).map(function(id){ return pos[id]; }); return p.length ? Math.min.apply(null, p) : order.length; };
  return list.map(function(e, i){ return {e: e, k: first(e), i: i}; })
    .sort(function(a, b){ return a.k - b.k || a.i - b.i; }).map(function(x){ return x.e; });
}
/* 証ナビ：ids＝その証の集合（chui-sets.js）、rec＝いま推奨されている方剤の id。文の方剤が1剤でも rec に入れば body、ほかは fold */
function chuiSplit(ids, rec){
  var list = ids.map(function(id){ return CHUI_BY_ID[id]; }).filter(Boolean);
  var inRec = function(e){ return e.ids.some(function(id){ return rec.indexOf(id) !== -1; }); };
  return {body: chuiSort(list.filter(inRec), rec), fold: chuiSort(list.filter(function(e){ return !inRec(e); }), rec)};
}
/* 生薬ごとの短い語（本文で、同じ生薬についての文を1行にまとめるときに使う）。語は新しく書かず、元の文にある語から取る
   （どの文から取ったかは sources/shou-citations.md。build が、語が chui.js か data.js の文にあることを確かめる） */
var CHUI_HERB_SHORT = {"甘草": "偽アルドステロン症", "黄芩": "間質性肺炎・肝障害", "山梔子": "長期で腸間膜静脈硬化症", "大黄": "下痢・腹痛", "麻黄": "狭心症・心筋梗塞等、重症高血圧、排尿障害、甲状腺機能亢進症では悪化のおそれ", "附子": "暑がり・のぼせ・赤ら顔の人では動悸・のぼせ・舌のしびれ"};
function chuiHerbs(e){ return !e.herb ? [] : (typeof e.herb === "string" ? [e.herb] : e.herb); }
/* 本文の文（body）のうち、生薬についての文（herb）を生薬ごとに1行にまとめる。
   括弧の方剤＝いま本文の対象の方剤（rec）のうち、その生薬を含むもの（data/ekisu.tsv の構成）。出典の札は、まとめた文の札のうち括弧の方剤の分。
   括弧に入る方剤が無い生薬の文はまとめずにそのまま出す。返り値 lines＝まとめた行の HTML、merged＝まとめに入った元の文、rest＝そのまま出す文 */
function chuiHerbLines(body, rec){
  var FXS = (typeof DATA !== "undefined" && DATA.formulas) || {};
  var has = function(id, h){ return !!(FXS[id] && FXS[id].herbs.some(function(x){ return x.canon === h; })); };
  var order = [], groups = {};
  body.forEach(function(e){
    chuiHerbs(e).forEach(function(h){
      if (!CHUI_HERB_SHORT[h]) return;
      var fs = rec.filter(function(id){ return has(id, h); });
      if (!fs.length) return;
      if (!groups[h]){ groups[h] = {fs: fs, es: []}; order.push(h); }
      groups[h].es.push(e);
    });
  });
  var merged = [];
  var lines = order.map(function(h){
    var g = groups[h], refs = [], ver = {};
    g.es.forEach(function(e){
      if (merged.indexOf(e) === -1) merged.push(e);
      var re = /<span class='ref'>PMDA 添付文書：ツムラ([^ <]+) ([^<（]+)(?:（([^）]+)）)?<\/span>/g, m;
      while ((m = re.exec(e.t))){
        var id = NAME_INDEX[m[1]] || (e.ids.length === 1 ? e.ids[0] : null);
        if (!/ほか$/.test(m[1]) && g.fs.indexOf(id) === -1) continue;
        var r = m[1] + " " + m[2];
        if (refs.indexOf(r) === -1) refs.push(r);
        if (m[3]) ver[m[3]] = 1;
      }
    });
    var v = Object.keys(ver);
    return "<b>" + esc(h) + "</b>（" + g.fs.map(function(id){ return linkify(FXS[id] ? FXS[id].name : id); }).join("・") + "）：" + CHUI_HERB_SHORT[h] +
      (refs.length ? "<span class='ref'>添付文書：" + refs.join("／") + (v.length === 1 ? "（" + v[0] + "）" : "") + "</span>" : "");
  });
  return {lines: lines, merged: merged, rest: body.filter(function(e){ return merged.indexOf(e) === -1; })};
}
/* 原典：その方剤だけについての文（文に出てくる方剤名がその1剤だけ） */
function chuiOf(id){
  return CHUI.filter(function(e){ return e.names.length === 1 && e.names[0] === id; });
}
/* 併用チェック：one＝選んだ方剤1剤だけについての文、over＝複数の方剤にまたがる文で、そのうち2剤以上が選ばれているもの（重なりの注意） */
function chuiForPicked(picked){
  var one = CHUI.filter(function(e){ return e.names.length === 1 && picked.indexOf(e.names[0]) !== -1; });
  var over = CHUI.filter(function(e){ return e.names.length >= 2 && e.names.filter(function(id){ return picked.indexOf(id) !== -1; }).length >= 2; });
  var h = chuiHidden(one.concat(over));
  return {one: chuiSort(one.filter(function(e){ return !h[e.id]; }), picked), over: chuiSort(over.filter(function(e){ return !h[e.id]; }), picked)};
}
/* 1件の表示。s（院長の要約）がある文は、閉じた状態では要約の1行だけ、タップで原文と出典 */
function chuiItem(e){
  return e.s ? '<details class="chui-sum"><summary>' + e.s + "</summary>" + e.t + "</details>" : e.t;
}
/* 印刷では、注意と説明の折りたたみを開いて全文を出す（印刷のあと閉じ直す。開閉の状態は保存しない） */
window.addEventListener("beforeprint", function(){
  Array.prototype.forEach.call(document.querySelectorAll("details.chui-sum:not([open]), details.sh-chui-alt:not([open]), details.sh-fold:not([open]), details.fk-chui:not([open])"),
    function(d){ d.open = true; d.dataset.printOpen = "1"; });
});
window.addEventListener("afterprint", function(){
  Array.prototype.forEach.call(document.querySelectorAll("details[data-print-open]"), function(d){ d.open = false; delete d.dataset.printOpen; });
});
