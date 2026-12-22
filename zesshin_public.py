#!/usr/bin/env python3
"""公開版の舌診データ modules/zesshin/data.js を作る（2026-11-18 院長決定）。

使い方: /usr/bin/python3 zesshin_public.py   （そのあと /usr/bin/python3 build.py）

- 判定の仕組み（所見の項目 GROUPS・各ルールの条件と重み・総合判断の条件と重み・例）は手元版 modules-local/zesshin/data.js と同じ。
- 文は sources/koten/zesshin-draft.md の「4. 全項目の書き直し案」から取る。書籍由来の R・COMBOS・ITEMS の文とページ番号は使わない。
  - 区分「古典」：出典の札（『書名』篇）を付ける。出典欄に「一般的知識」とあれば、一般的知識の札も付ける。
  - 区分「一般」：札「中医診断学の一般的知識（院長確認待ち）」。出典欄が「（院長確認）」になったら札もそうなる。
  - 区分「併記」：本文は今の読み（一般的知識の札）、古典の読みは出典つきの注記として並べる。
  - 「要確認」の列に何か書いてある項目は公開版に入れない（手元版だけ）。
- 病態 SYN（書籍外のアプリ側の補足）は手元版の const SYN をそのまま写す。
- 書き出す前に、公開版に入る文を、build.py の安全装置の語句一覧と DRAFT_MEMO_WORDS、
  手元版の書籍由来の文（8字以上の一致）と照らす。掛かったら何も書かずに止まる。
入力の modules-local/ と sources/ は公開しない（.gitignore 済み）。出力の modules/zesshin/data.js だけが公開版に入る。
"""
import json
import pathlib
import re
import sys

import build as b

ROOT = pathlib.Path(__file__).resolve().parent
LOCAL = ROOT / "modules-local" / "zesshin" / "data.js"
DRAFT = ROOT / "sources" / "koten" / "zesshin-draft.md"
OUT = ROOT / "modules" / "zesshin" / "data.js"
GEN_WAIT = "中医診断学の一般的知識（院長確認待ち）"
GEN_OK = "中医診断学の一般的知識（院長確認）"
LCS_MAX = 8
# 公開版だけの判定の上書き（院長決定 2026-12-22。証ナビ「裂紋舌」との照合で決めたもの。手元版 modules-local/zesshin/ は変えない）。
# 判定のあと（ルール・組み合わせの点を足したあと）に点を直し、理由の文に札「分類：院長」を付ける。
# - 紅舌・少苔〜無苔（または光滑）・裂紋：陰虚と気陰両虚を同点にする（全身症状で分ける）。
# - 紅絳・裂紋・乾燥（燥・糙）に黄苔：実熱をほかのどの病態より上にする。
PUBLIC_ADJUST = """/* ===== 公開版だけの判定の上書き（院長決定 2026-12-22。手元版には無い）。点を足したあとに直し、理由に札「分類：院長」 ===== */
function adjust(score,why,is,RED,YEL,WET,DRY,FEW){
 const add = (id, x) => { (why[id] = why[id] || []).push(x); };
 if (is("marks","裂紋") && is("color","紅") && FEW()){
  const m = Math.max(score.inkyo || 0, score.kiin || 0);
  score.inkyo = m; score.kiin = m;
  const x = {"id": "P1", "t": "赤い舌で苔が少なく、割れ目がある：陰虚と気陰両虚は同じ点。全身の症状で分ける（ほてり・寝汗なら陰虚、疲れやすい・息切れ・食欲不振なら気陰両虚）。", "s": [], "g": "分類：院長"};
  add("inkyo", x); add("kiin", x);
 }
 if (is("marks","裂紋") && is("color","紅絳") && DRY() && YEL()){
  const top = Math.max(0, ...Object.keys(score).filter(k => k !== "jitsunetsu").map(k => score[k]));
  if ((score.jitsunetsu || 0) <= top) score.jitsunetsu = top + 1;
  add("jitsunetsu", {"id": "P2", "t": "深紅で乾いて割れ目があり、苔が黄色い：実熱を一番上にする。", "s": [], "g": "分類：院長"});
 }
}"""


def stop(msg):
    print("エラー: " + msg + " 何も書いていません。", file=sys.stderr)
    sys.exit(1)


def cut(src, start, end):
    i = src.index(start)
    return src[i:src.index(end, i)].rstrip()


def draft_rows():
    rows = {}
    for line in DRAFT.read_text(encoding="utf-8").split("\n"):
        m = re.match(r"\| ([RC]\d+) \| (.*?) \| (古典|一般|併記) \| (.*?) \|\s*(.*?)\s*\|$", line)
        if m:
            rows[m.group(1)] = {"text": m.group(2), "kubun": m.group(3), "src": m.group(4), "kak": m.group(5)}
    return rows


def books(s):
    """出典の文から『書名』篇 の並びを取り出す（説明の括弧書きは外す）。"""
    out = []
    for m in re.finditer(r"『[^』]+』[^（、。，『／]*", s):
        x = m.group(0).strip().rstrip("・ ")
        if x and x not in out:
            out.append(x)
    return out


def item(num, r):
    src = r["src"]
    gen_label = GEN_OK if ("院長確認）" in src and "院長確認待ち" not in src) else GEN_WAIT
    if r["kubun"] == "併記":
        note = src.split("注記：", 1)[1] if "注記：" in src else ""
        return {"id": num, "t": r["text"], "s": [], "g": gen_label, "note": note}
    if r["kubun"] == "一般":
        return {"id": num, "t": r["text"], "s": [], "g": gen_label}
    o = {"id": num, "t": r["text"], "s": books(src)}
    if "一般的知識" in src:
        o["g"] = gen_label
    return o


def main():
    local = b.read(LOCAL)
    rows = draft_rows()
    if len(rows) != 124:
        stop("下書きの書き直し案が %d 行です（124 行のはず）。" % len(rows))
    rules_src = cut(local, "const R = [", "\nreturn R;")
    combos_src = cut(local, "const COMBOS = [", "\nreturn COMBOS;")
    rules, n, skipped = [], 0, []
    for line in rules_src.split("\n"):
        m = re.match(r'\s*\[(\(\)=>.*?),(\{[^}]*\}),"(.*)"\],?\s*$', line)
        if not m:
            continue
        n += 1
        num = "R%d" % n
        if rows[num]["kak"]:
            skipped.append(num)
            continue
        rules.append(" [%s,%s,%s]" % (m.group(1), m.group(2), json.dumps(item(num, rows[num]), ensure_ascii=False)))
    combos, n = [], 0
    for m in re.finditer(r'\{t:(\(\)=>.*?),nm:"([^"]*)",items:.*?,add:(\{[^}]*\})\}', combos_src):
        n += 1
        num = "C%d" % n
        if rows[num]["kak"]:
            skipped.append(num)
            continue
        # 名前は書籍の表記（m.group(2)）を使わず、書き直し文の「：」の前を使う
        it = item(num, rows[num])
        nm, _, rest = it["t"].partition("：")
        it["t"] = rest or it["t"]
        combos.append(" {t:%s,nm:%s,add:%s,x:%s}" % (m.group(1), json.dumps(nm, ensure_ascii=False), m.group(3),
                                                   json.dumps(it, ensure_ascii=False)))
    if len(rules) + len(combos) + len(skipped) != 124:
        stop("ルールの数が合いません（R %d・C %d・除外 %d）。" % (len(rules), len(combos), len(skipped)))
    groups = cut(local, "const GROUPS = [", "\n\n")
    syn = re.search(r"const SYN = \{.*?\n\};", local, re.S).group(0)
    example = re.search(r"const EXAMPLE = .*?;", local).group(0)
    no_ext = re.search(r"const NO_EXT = .*?;", local).group(0)

    body = "\n".join([
        groups, "", syn, "",
        "/* ===== 判定ルール：条件と重みは手元版と同じ。文は書き直し（t）と出典の札（s）・一般的知識の札（g）・古典の読みの注記（note・ns） ===== */",
        "function rules(is,RED,YEL,WET,DRY,FEW){", "return [", ",\n".join(rules), "];", "}", "",
        "/* ===== 舌質と舌苔の組み合わせ：条件と重みは手元版と同じ。文は書き直し ===== */",
        "function combos(is,RED,YEL,WET,DRY,FEW){", "return [", ",\n".join(combos), "];", "}", "",
        PUBLIC_ADJUST, "",
        example, no_ext,
    ])
    # 公開版に入る文の照合
    phrases = b.local_only_phrases()
    # 病態 SYN の n・rx・f（書籍外。安全装置でも外している）は照合しない
    body_skip = b.app_side_spans(body)
    texts = [s for st, s in b.js_strings(body) if not any(a <= st < c for a, c in body_skip)]
    hit = sorted({p for p in phrases for t in texts if p in t})
    memo = sorted({w for w in b.DRAFT_MEMO_WORDS for t in texts if w in t})
    skip = b.app_side_spans(local)
    book = [s for st, s in b.js_strings(local) if len(s) >= LCS_MAX and not any(a <= st < c for a, c in skip)]
    near = []
    for t in texts:
        if len(t) < LCS_MAX or re.fullmatch(r"[\x00-\x7f]*", t):
            continue
        for s in book:
            for i in range(len(t) - LCS_MAX + 1):
                if t[i:i + LCS_MAX] in s:
                    near.append((t, s))
                    break
            else:
                continue
            break
    if hit or memo or near:
        stop("公開版に入れられない文があります（語句一覧 %d・メモ語 %d・書籍の文と%d字以上一致 %d。例：%s）。"
             % (len(hit), len(memo), LCS_MAX, len(near), "、".join((hit + memo + [x[0] for x in near])[:3])))

    head = ("/* ===== 舌診のデータ（公開版。build で genten.html に入る） =====\n"
            "   このファイルは zesshin_public.py が作る（手で直さない）。\n"
            "   - 所見の項目・判定の条件と重み・例・病態 SYN（書籍外のアプリ側の補足）は手元版と同じ。\n"
            "   - 判定の文は、古典の翻刻と中医診断学の一般的知識からの書き直し（sources/koten/zesshin-draft.md の 4.）。\n"
            "     古典に根拠があるものは出典の札、一般的知識で書いたものは札「%s」。\n"
            "   - 書籍由来の判定の文・総合判断の文・所見一覧・ページ番号は持たない。字や範囲を原本で確かめていない %d 項目（%s）も入れない。\n"
            "   - 判定のあとの点の上書き adjust（紅舌・少苔・裂紋で陰虚と気陰両虚を同点、紅絳・裂紋・乾燥・黄苔で実熱を上）は公開版だけ（院長決定 2026-12-22）。\n"
            "   - 脈診と共通の病態は modules/common/byotai.js の BYOTAI を参照する。 */\n" % (GEN_WAIT, len(skipped), "・".join(skipped)))
    out = head + "var ZESSHIN_DATA = (function(){\n" + body + \
        "\nreturn {GROUPS:GROUPS, MULTI:MULTI, SYN:SYN, rules:rules, combos:combos, adjust:adjust, EXAMPLE:EXAMPLE, NO_EXT:NO_EXT};\n})();\n"
    if "</script" in out.lower():
        stop("出力に </script> が含まれています。")
    OUT.write_text(out, encoding="utf-8")
    kinds = {}
    for r in rows.values():
        if not r["kak"]:
            k = r["kubun"] + ("（一般的知識で補い）" if r["kubun"] == "古典" and "一般的知識" in r["src"] else "")
            kinds[k] = kinds.get(k, 0) + 1
    print("%s を書きました：判定ルール %d・組み合わせ %d（除外 %d：%s）" % (OUT.relative_to(ROOT), len(rules), len(combos), len(skipped), "・".join(skipped)))
    print("内訳：" + "、".join("%s %d" % kv for kv in sorted(kinds.items())))
    print("照合：語句一覧 %d 語・メモ語 %d 語・書籍の文（%d字以上の一致）に掛かった文 0" % (len(phrases), len(b.DRAFT_MEMO_WORDS), LCS_MAX))


if __name__ == "__main__":
    main()
