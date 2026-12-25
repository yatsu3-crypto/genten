#!/usr/bin/env python3
"""entries/*.md と private/*.md を読み、データを template.html に埋め込んで出力する。

使い方: python3 build.py
- genten.html（公開用）は entries/ だけから作る。
- genten-local.html（手元用）は entries/ に private/<方剤名>.md の同じ見出しの内容を足して作る。
- 公開用には private/ に中身がある見出しの名前だけを渡す（画面で「手元版のみ」と出すため）。中身は入れない。
- private/ と genten-local.html はリポジトリに入れない（.gitignore 済み）。
- `_` で始まるファイル（_template.md など）は読まない。方剤が0件でも出力する。

画面の組み立て（漢方総合アプリ）:
- template.html は外枠（header・下部タブ）。各タブの中身は modules/<名前>/ にある。
  - *.css → __MODULES_CSS__、head.html → __MODULES_HEAD__、view.html → __MODULES_HTML__、*.js → __MODULES_JS__
  - 共通部品 modules/common/ は決まった順で先に入れる（router.js だけは最後）。
- 公開用で modules/<名前>/placeholder.html があれば、view.html の代わりにそれを入れる（脈診＝「手元版のみ」）。
- 手元用で modules-local/<名前>/ があれば、そのモジュールは丸ごとそちらを使う（modules-local/ は .gitignore 済み）。
- 安全装置（設計案 4-3）：手元版にしか無い語句（modules-local/*/data.js の文字列と、脈診・舌診の目印の語句）が
  公開用に1つでも入っていたら、どちらのファイルも書かずにエラーで止める。entries（原典の本文）にもある語句は数えない。

共通の方剤データ（2日目。中身は formulas.py）:
- DATA に formulas（方剤ごとの構成と量）・nameIndex（方剤名の表記ゆれ→id）・herbIndex（生薬→方剤）を足す。
- 構成（生薬名・並び）と量は data/ekisu.tsv から取る（院長決定 2026-10-29。原典タブの「構成」もここから作る）。
  ekisu.tsv が無いときだけ entries の PMDA 行から初期値を作る（上書きしない）。
- 検査結果（構成と表の名前の食い違い・量の空欄・証ナビとの食い違い）を表示し、sources/ があれば
  sources/pmda-check.md（社員に渡す PMDA 確認リスト。非公開）にも書き出す。

先人の語録（2026-12-25。中身は goroku.py）:
- 要約 data/goroku.tsv は両方の版に、原文 modules-local/goroku/genbun.tsv は手元版だけに入れる。方剤名で原典と結び付ける。
- 原文の語句が公開版かコミットするファイルに入っていたら、どちらのファイルも書かずに止める。
"""
import datetime
import json
import pathlib
import re
import sys

import formulas as fm
import goroku as gr

ROOT = pathlib.Path(__file__).resolve().parent
ENTRIES = ROOT / "entries"
PRIVATE = ROOT / "private"
TEMPLATE = ROOT / "template.html"
OUT_PUBLIC = ROOT / "genten.html"
OUT_LOCAL = ROOT / "genten-local.html"
MODULES = ROOT / "modules"
MODULES_LOCAL = ROOT / "modules-local"
EKISU = ROOT / "data" / "ekisu.tsv"
# 証ナビの注意文：共通の文・証ごとの集合・基準の一覧（基準は build が読むだけ。公開版には入らない）
CHUI_JS = MODULES / "common" / "chui.js"
CHUI_SETS = MODULES / "shou" / "chui-sets.js"
CHUI_BASE = ROOT / "data" / "chui-baseline.tsv"
# 対応・受診の指示とみなす語（生薬の行にまとまる文・same の文で、これを含むものは act の印が要る）
ACT_WORDS = ["中止", "連絡", "受診", "止め", "やめ"]
PMDA_CHECK = ROOT / "sources" / "pmda-check.md"

# 下部タブの順。template.html の .apptab と同じ並び
MODULE_ORDER = ["genten", "shou", "zesshin", "myaku", "fuku"]
COMMON_CSS = ["base.css", "dark.css"]
# byotai.js：脈診・舌診で共通の病態（BYOTAI）。各モジュールの data.js より先に入れる
# chui.js：方剤ごとの注意文（CHUI）。方剤名の索引を使うので linkify.js の後、証ナビ・原典・副作用より先に入れる
COMMON_JS_FIRST = ["store.js", "byotai.js", "linkify.js", "chui.js", "subtabs.js"]
BYOTAI_JS = MODULES / "common" / "byotai.js"
COMMON_JS_LAST = ["router.js"]
SLOTS = ["__MODULES_CSS__", "__MODULES_HEAD__", "__MODULES_HTML__", "__MODULES_JS__", "__GENTEN_DATA__"]

# 安全装置：公開用に入ってはいけない語句。modules-local/*/data.js の文字列（この字数以上・漢字かなを含む）を自動で拾い、目印の語句を足す
LOCAL_ONLY_MIN = 10
LOCAL_ONLY_FIXED = ["如盤走珠", "如軽刀刮竹", "葱管", "p.102", "p.104",
                    # 舌診（2026-11-18）：総合判断のページ番号と、書籍版の舌診にしか無い語
                    "p.53–55", "真退真化", "捨症従舌", "捨舌従症", "胃気暴絶"]
# 安全装置から外す語句（語句単位）。古典の翻刻（sources/koten/）に同じ表現があるものだけを、
# sources/koten/ に除外語一覧（ファイル・箇所）を記録したうえで足す。2026-10-30 公開版の脈診の組み込みでは除外なし。
LOCAL_ONLY_EXCLUDE = []
# 安全装置：下書き（sources/ のメモ）の語句。院長の判断待ちの文などが公開版に入ったら止める（2026-10-30 院長決定）。
# 意図して公開している語（「臨床上の工夫（分類：院長）」「要確認」の札、「院長確認」「院長決定」）には掛からない語だけを選ぶ。
DRAFT_MEMO_WORDS = ["院長の判断", "要判断", "院長に確認", "未決", "判断待ち", "どちらを採るか", "下書き"]

META_KEYS = ["名前", "読み", "ツムラ番号", "出典", "別名"]
SECTIONS = ["条文", "出典", "構成", "方意", "諸家の論", "院長メモ"]


def md_files(folder):
    return sorted(p for p in folder.glob("*.md") if not p.name.startswith("_")) if folder.is_dir() else []


def read_md(path):
    """frontmatter と「## 見出し」ごとの本文を返す。"""
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    meta, body = {}, text
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            for line in text[4:end].split("\n"):
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
            body = text[end + 4:]
    sections, current, buf = {}, None, []
    for line in body.split("\n"):
        if line.startswith("## "):
            if current is not None:
                sections[current] = "\n".join(buf).strip()
            current, buf = line[3:].strip(), []
        elif current is not None:
            buf.append(line)
    if current is not None:
        sections[current] = "\n".join(buf).strip()

    unknown = [k for k in sections if k not in SECTIONS]
    if unknown:
        print("警告: %s/%s に未知の見出しがあります（表示されません）: %s"
              % (path.parent.name, path.name, "、".join(unknown)), file=sys.stderr)
    return meta, sections


def parse(path):
    meta, sections = read_md(path)
    # 旧方式の「非公開」印が残っていたら公開してしまうので止める
    if "非公開 -->" in path.read_text(encoding="utf-8"):
        print("エラー: entries/%s に非公開の印があります。非公開部分は private/%s に移してください。何も出力していません。"
              % (path.name, path.name), file=sys.stderr)
        sys.exit(1)
    entry = {"file": path.stem}
    for k in META_KEYS:
        entry[k] = meta.get(k, "")
    if not entry["名前"]:
        entry["名前"] = path.stem
    entry["本文"] = {k: sections.get(k, "") for k in SECTIONS}
    entry["非公開"] = []
    return entry


def with_private(entry, sections, edition):
    """「非公開」に private/ に中身がある見出し名を入れる。手元用ではその内容を公開部分の後ろに足す。
    公開用には見出し名だけを渡し、中身は渡さない。"""
    e = dict(entry, 本文=dict(entry["本文"]), 非公開=[k for k in SECTIONS if sections.get(k)])
    if edition == "local":
        for k in e["非公開"]:
            e["本文"][k] = (e["本文"][k] + "\n\n" + sections[k]).strip()
    return e


def sort_key(e):
    num = e["ツムラ番号"]
    return (0, int(num), e["読み"]) if num.isdigit() else (1, 0, e["読み"] or e["名前"])


def fail(msg):
    print("エラー: " + msg + " 何も出力していません。", file=sys.stderr)
    sys.exit(1)


def read(path):
    return path.read_text(encoding="utf-8").rstrip("\n") if path.is_file() else ""


def module_dir(name, edition):
    local = MODULES_LOCAL / name
    if edition == "local" and local.is_dir():
        return local
    return MODULES / name


def assemble(edition):
    """modules/ を読み、template.html の差し込み場所ごとの文字列を返す。"""
    common = MODULES / "common"
    css = [read(common / f) for f in COMMON_CSS]
    js = [read(common / f) for f in COMMON_JS_FIRST]
    head, html = [], []
    for name in MODULE_ORDER:
        d = module_dir(name, edition)
        if not d.is_dir():
            fail("modules/%s/ がありません。" % name)
        view = d / "view.html"
        if edition == "public" and (d / "placeholder.html").is_file():
            view = d / "placeholder.html"
        css += [read(p) for p in sorted(d.glob("*.css"))]
        js += [read(p) for p in sorted(d.glob("*.js"))]
        head.append('<div class="mhead" data-mod="%s">%s</div>' % (name, read(d / "head.html")))
        html.append('<section class="mod" data-mod="%s" id="m-%s">\n%s\n</section>' % (name, name, read(view)))
    js += [read(common / f) for f in COMMON_JS_LAST]
    parts = {
        "__MODULES_CSS__": "\n".join(c for c in css if c),
        "__MODULES_HEAD__": "\n  ".join(head),
        "__MODULES_HTML__": "\n".join(html),
        "__MODULES_JS__": "\n".join(j for j in js if j),
    }
    for k in ("__MODULES_CSS__", "__MODULES_JS__"):
        if "</script" in parts[k].lower() or "</style" in parts[k].lower():
            fail("modules/ の CSS・JS に </script> か </style> が含まれています。")
    return parts


def render(edition, entries, shared):
    data = {
        "built": datetime.date.today().isoformat(),
        "edition": edition,
        "schema": 2,
        "sections": SECTIONS,
        "entries": entries,
    }
    data.update(shared)
    template = TEMPLATE.read_text(encoding="utf-8")
    for s in SLOTS:
        if template.count(s) != 1:
            fail("template.html に %s がちょうど1つありません。" % s)
    # </script> で埋め込みが途切れないようにする
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    parts = assemble(edition)
    parts["__GENTEN_DATA__"] = payload
    # 差し込み場所を template の前から順に1回ずつ置き換える（差し込んだ中身はもう一度は探さない）
    result, rest = [], template
    for s in sorted(SLOTS, key=template.index):
        i = rest.index(s)
        result += [rest[:i], parts[s]]
        rest = rest[i + len(s):]
    result.append(rest)
    return "".join(result)


def app_side_spans(src):
    """手元版 data.js のうち、語句一覧の元から外す文字列の位置（開始, 終了）の並び。
    2026-10-30 院長決定：病態（const SYN = {...}）の病態名 n・治療の方針 rx・参考処方 f はアプリ側の補足（書籍外）なので外す。
    病態の鑑別 next と、ほかの部分（二十八脈の表・相兼脈・判定の項目名・部位・注意の札など）は今までどおり照合の対象。
    2026-11-18（舌診）：modules-local/zesshin/data.js の const SYN も同じ考え方で n・rx・f を外す（旧 舌診ナビで「書籍外」と注記のあるもの）。
    判定ルール R・総合判断 COMBOS・一覧 ITEMS・注意の札・舌診の要点の文は照合の対象。"""
    spans = []
    for blk in re.finditer(r"const SYN = \{.*?\n\};", src, re.S):
        for m in re.finditer(r'\b(?:n|rx|f):"(?:[^"\\\n])*"', blk.group(0)):
            spans.append((blk.start() + m.start(), blk.start() + m.end()))
    return spans


def js_strings(src):
    """JS の文字列リテラル（"…"）を（開始位置, 中身）で順に返す。コメント・'…'・`…` は読み飛ばす。
    前から順に読むので、短い文字列のあとで引用符の組がずれることがない（2026-11-18。以前の正規表現は、短い文字列の直後の
    長い文字列を取りこぼすことがあった）。"""
    i, n, out = 0, len(src), []
    while i < n:
        c = src[i]
        if src.startswith("/*", i):
            j = src.find("*/", i + 2)
            i = n if j == -1 else j + 2
        elif src.startswith("//", i):
            j = src.find("\n", i)
            i = n if j == -1 else j
        elif c in "\"'`":
            j = i + 1
            while j < n and src[j] != c and not (c != "`" and src[j] == "\n"):
                j += 2 if src[j] == "\\" else 1
            if c == '"':
                out.append((i, src[i + 1:j]))
            i = j + 1
        else:
            i += 1
    return out


def local_only_phrases():
    """手元版にしか無い語句。modules-local/*/data.js の文字列リテラルと目印の語句から、entries の本文にも出てくるものを除いたもの。"""
    found = set(LOCAL_ONLY_FIXED)
    kana_kanji = re.compile("[\u3040-\u30ff\u4e00-\u9fff]")
    for p in sorted(MODULES_LOCAL.glob("*/data.js")):
        src = read(p)
        skip = app_side_spans(src)
        for start, s in js_strings(src):
            if len(s) < LOCAL_ONLY_MIN or "\\" in s or any(a <= start < b for a, b in skip):
                continue
            if kana_kanji.search(s):
                found.add(s)
    body = "\n".join(p.read_text(encoding="utf-8") for p in md_files(ENTRIES))
    return sorted(x for x in found if x not in body and x not in LOCAL_ONLY_EXCLUDE)


SYN_KEYVAL = r'"?(n|rx|f)"?:(?:"([^"\\\n]*)"|(BYOTAI\.\w+\.\w+))'


def byotai_tables():
    """byotai.js から、共通の病態 {id: {項目: 文}} と、前置きの読み替え [(元, 先)] を読む。"""
    src = read(BYOTAI_JS)
    blk = re.search(r"var BYOTAI = \{(.*?)\n\};", src, re.S)
    shared = {}
    for m in re.finditer(r"(\w+):\{([^{}]*)\}", blk.group(1) if blk else ""):
        shared[m.group(1)] = {k: v for k, v, _ in re.findall(SYN_KEYVAL, m.group(2))}
    yb = re.search(r"var BYOTAI_YOMIKAE = \[(.*?)\n\];", src, re.S)
    yomikae = re.findall(r'\["([^"]+)", "([^"]+)"\]', yb.group(1)) if yb else []
    return shared, yomikae


def byotai_yomikae(s, yomikae):
    """byotai.js の byotaiYomikae と同じ読み替え（先頭か「／」の直後の前置きだけ）。"""
    for a, b_ in yomikae:
        s = s.replace("／" + a, "／" + b_)
        if s.startswith(a):
            s = b_ + s[len(a):]
    return s


def check_byotai():
    """脈診・舌診で共通の病態（modules/common/byotai.js の BYOTAI）が、各モジュールの data.js に文字で書かれていたら同じかを確かめる。
    共通なのが一部の項目だけのもの（oketsu は参考処方 f だけ）は、その項目だけを見る。文字で書かれた f は前置きを読み替えてから比べる
    （脈診「有力：／無力：」・舌診「実：／虚寒：」→「実（気滞・寒凝）：／虚（気虚・陽虚）：」。2026-11-18 院長決定）。
    違っていたら止める（共通の病態は byotai.js だけを直す）。"""
    shared, yomikae = byotai_tables()
    if not shared:
        fail("modules/common/byotai.js に共通の病態がありません。")
    refs, bad = set(), []
    for p in sorted(MODULES.glob("*/data.js")) + sorted(MODULES_LOCAL.glob("*/data.js")):
        src = read(p)
        where = "%s/%s" % (p.parent.parent.name, p.parent.name)
        for blk in re.finditer(r"const SYN = \{.*?\n\};", src, re.S):
            for sid, vals in shared.items():
                b = blk.group(0)
                if re.search(r'(?<!\w)"?%s"?:BYOTAI\.%s\b' % (sid, sid), b):
                    refs.add(where)
                    continue
                m = re.search(r'(?<!\w)"?%s"?:\{([^{}]*)\}' % sid, b)
                if not m:
                    continue
                got = {k: (v, ref) for k, v, ref in re.findall(SYN_KEYVAL, m.group(1))}
                for key, want in vals.items():
                    v, ref = got.get(key, ("", ""))
                    if ref == "BYOTAI.%s.%s" % (sid, key):
                        refs.add(where)
                    elif byotai_yomikae(v, yomikae) != want:
                        bad.append("%s（%s.%s）" % (p.relative_to(ROOT), sid, key))
    if bad:
        fail("共通の病態（byotai.js）と食い違う病態があります：%s。" % "、".join(bad))
    print("共通の病態：%d 件（%s）。参照 %s。読み替え %d 組。食い違いなし"
          % (len(shared), "・".join("%s（%s）" % (k, "・".join(v)) for k, v in sorted(shared.items())),
             "・".join(sorted(refs)) or "なし", len(yomikae)))


def js_array_end(src, i):
    """src[i] の "[" に対応する "]" の位置。文字列（"…"・'…'・`…`）の中の括弧は数えない。"""
    depth, n = 0, len(src)
    while i < n:
        c = src[i]
        if c in "\"'`":
            j = i + 1
            while j < n and src[j] != c:
                j += 2 if src[j] == "\\" else 1
            i = j + 1
            continue
        if c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def shou_cautions(src):
    """modules/shou/data.js から、証ごと（"テーマ/証"）のテーマ側の注意（rx の各証の caution 配列の文字列）を読む。
    テーマは行頭の「名前:{」、rx は「  rx:{」、証は「    名前:{」。文字列は "…" だけ（JSON と同じ読み方で戻す）。"""
    out = {}
    heads = [(m.start(), m.group(1)) for m in re.finditer(r"^(\w+):\{", src, re.M)]
    for n, (pos, th) in enumerate(heads):
        end = heads[n + 1][0] if n + 1 < len(heads) else len(src)
        blk = src[pos:end]
        rx = re.search(r"^  rx:\{", blk, re.M)
        if not rx:
            continue
        types = [(m.start(), m.group(1)) for m in re.finditer(r"^    (\w+):\{", blk[rx.end():], re.M)]
        for t, (tp, k) in enumerate(types):
            tend = types[t + 1][0] if t + 1 < len(types) else len(blk) - rx.end()
            part = blk[rx.end() + tp: rx.end() + tend]
            c = part.find("caution:[")
            if c == -1:
                continue
            a = c + len("caution:")
            arr = part[a: js_array_end(part, a) + 1]
            out.setdefault("%s/%s" % (th, k), [json.loads('"' + v + '"') for _, v in js_strings(arr)])
    return out


def check_chui():
    """証ナビの注意文が消えていないかを確かめる（2026-12-19 院長決定）。
    modules/shou/chui-sets.js の証ごとの集合（所見に左右されない）が、基準 data/chui-baseline.tsv の文をすべて含むこと。
    共通の文は、その証の集合にあるか、集合の文の hide に含まれること。テーマの文は、data.js のその証の caution 配列にあること（2026-12-19 から証ごと）。
    shou.js はこの集合を本文と折りたたみに分けるだけなので、どの所見の状態でも文はどちらかに残る。欠けていたら止める。"""
    chui = {}
    for line in read(CHUI_JS).splitlines():
        line = line.strip()
        if line.startswith('{"id"'):
            e = json.loads(line.rstrip(","))
            chui[e["id"]] = e
    src = read(CHUI_SETS)
    m = re.search(r"var SHOU_CHUI = (\{.*?\n\});", src, re.S)
    if not m:
        fail("modules/shou/chui-sets.js に SHOU_CHUI がありません。")
    sets = json.loads(m.group(1))
    unknown = sorted({"%s %s" % (k, i) for k, ids in sets.items() for i in ids if i not in chui})
    if unknown:
        fail("chui-sets.js に chui.js に無い id があります（例：%s）。" % "、".join(unknown[:3]))
    if not CHUI_BASE.is_file():
        fail("注意文の基準 %s がありません。" % CHUI_BASE.relative_to(ROOT))
    theme_cautions = shou_cautions(read(MODULES / "shou" / "data.js"))

    def covered(ids):
        seen, todo = set(), list(ids)
        while todo:
            i = todo.pop()
            if i in seen or i not in chui:
                continue
            seen.add(i)
            todo += chui[i].get("hide", [])
        return seen

    # 生薬ごとの短い語は新しく書かない：元の文（chui.js の文か、テーマの注意）にある語であること
    hm = re.search(r"var CHUI_HERB_SHORT = (\{.*?\});", read(CHUI_JS))
    if not hm:
        fail("chui.js に CHUI_HERB_SHORT がありません。")
    texts = [e["t"] for e in chui.values()] + [t for v in theme_cautions.values() for t in v]
    # 院長が決めた語（CHUI_HERB_DECIDED。根拠の添付文書の欄 basis が要る）は通す（2026-12-19 院長決定）
    dm = re.search(r"var CHUI_HERB_DECIDED = (\{.*?\}\});", read(CHUI_JS))
    decided = json.loads(dm.group(1)) if dm else {}
    no_basis = [h for h, d in decided.items() if not d.get("basis")]
    if no_basis:
        fail("CHUI_HERB_DECIDED に根拠（basis）の無い語があります（%s）。" % "、".join(no_basis))
    new_words = ["%s：%s" % (h, w) for h, w in json.loads(hm.group(1)).items()
                 if not (h in decided and decided[h].get("w") == w) and not any(w in t for t in texts)]
    if new_words:
        fail("生薬ごとの短い語が元の文にありません（%s）。語は元の文から取ってください。" % "、".join(new_words))
    untagged = sorted({h for e in chui.values() for h in ([e["herb"]] if isinstance(e.get("herb"), str) else e.get("herb", []))
                       if h not in json.loads(hm.group(1))})
    if untagged:
        fail("chui.js の herb に、短い語の表に無い生薬があります（%s）。" % "、".join(untagged))
    # 対応・受診の指示を含む文の印（2026-12-22 院長決定）：生薬の行にまとまる文（herb）・同じ内容として回す文（same）は
    # 折りたたみに回りうる。指示の語を含むのに act の印が無い、または印の生薬に対応の文（CHUI_HERB_ACT）が無いときは止める
    am = re.search(r"var CHUI_HERB_ACT = (\{.*?\}\});", read(CHUI_JS))
    acts = json.loads(am.group(1)) if am else {}
    no_act = []
    for e in chui.values():
        herbs = [e["herb"]] if isinstance(e.get("herb"), str) else list(e.get("herb", []))
        if e.get("same"):
            herbs.append(e["same"])
        plain = re.sub(r"<[^>]+>", "", re.sub(r"<span class='ref'>.*?</span>", "", e["t"]))
        if e.get("act") and e["act"] not in acts:
            no_act.append("%s（印 %s の対応の文が無い）" % (e["id"], e["act"]))
        elif herbs and any(w in plain for w in ACT_WORDS) and e.get("act") not in herbs:
            no_act.append("%s（指示の語があるのに act の印が無い）" % e["id"])
    if no_act:
        fail("折りたたみに回りうる文の対応・受診の指示が、生薬の行の対応の文で置き換えられません：%s。chui.js の act と CHUI_HERB_ACT を確かめてください。"
             % "、".join(no_act[:3]))
    # 患者への指示（2026-12-22 院長決定）：act の文に「連絡」「受診」があるとき、その文の方剤のうち印の生薬を含む製剤は、
    # 添付文書に患者への指示がある製剤（CHUI_HERB_ACT の pt）であること。無い製剤に患者への指示を書いた文があれば止める。
    # same の文（医師向けの対応と同じ内容）は、本文の対象の製剤に患者への指示が無いときは本文に残る（chui.js の chuiHerbLines）。その数を出す
    tsv = fm.read_tsv(EKISU)
    herbs_of = {n: {r["生薬名"] for r in rows} | {fm.norm_herb(r["生薬名"]) for r in rows} for n, rows in tsv.items()}
    no_pt, n_pt, stay = [], 0, []
    for e in chui.values():
        if "keep" in e:
            no_pt.append("%s（keep の印は使わない。2026-12-22 から same の文は患者への指示の無い製剤のとき本文に残る）" % e["id"])
        if not e.get("act"):
            continue
        a = acts.get(e["act"], {})
        pt = set((a.get("pt") or {}).get("fs", []))
        mine = [f for f in e["f"] if e["act"] in herbs_of.get(fm.NAME_VARIANTS.get(f, f), ())]
        plain = re.sub(r"<[^>]+>", "", re.sub(r"<span class='ref'>.*?</span>", "", e["t"]))
        if re.search("連絡|受診", plain):
            n_pt += 1
            no_pt += ["%s の %s（添付文書に患者への指示が無い）" % (e["id"], f) for f in mine if fm.NAME_VARIANTS.get(f, f) not in pt]
        if e.get("same"):
            stay += ["%s（%s）" % (e["id"], f) for f in mine if fm.NAME_VARIANTS.get(f, f) not in pt]
    if no_pt:
        fail("患者への指示（連絡・受診）を含む文に、添付文書に患者への指示の無い製剤があります：%s。"
             "chui.js の CHUI_HERB_ACT の pt（添付文書の写しで確かめた製剤）か、文を製剤ごとに分けることを確かめてください。" % "、".join(no_pt[:3]))
    print("安全装置：患者への指示（連絡・受診）を含む文 %d 件は、どの製剤も添付文書に患者への指示があり、生薬の行に指示が出るときだけ本文から外れます" % n_pt)
    print("安全装置：same の文で、患者への指示の無い製剤のときは本文に残るもの %d 組（%s）" % (len(stay), "、".join(stay)))
    # 9.6 の定型文の印（2026-12-22 院長決定）：teikei の文は「方剤名：定型文」だけでできていること。定型文の外に中身があれば止める。
    # 定型文だけの文に印が無いときも止める（印の付け忘れ）
    TEIKEI = "授乳婦では治療上の有益性及び母乳栄養の有益性を考慮し、授乳の継続又は中止を検討すること"
    bad_tk, n_tk, n_96 = [], 0, 0
    for e in chui.values():
        refs = re.findall(r"<span class='ref'>(.*?)</span>", e["t"])
        is96 = any(re.search(r"(^|[ ・])9\.6([・（]|$)", r) for r in refs)
        plain = re.sub(r"<[^>]+>", "", re.sub(r"<span class='ref'>.*?</span>", "", e["t"]))
        only = len(e["f"]) == 1 and plain.rstrip("。") == e["f"][0] + "：" + TEIKEI and is96 and all(
            re.search(r" 9\.6（", r) for r in refs)
        n_96 += is96
        if e.get("teikei"):
            n_tk += 1
            if not only:
                bad_tk.append("%s（定型文の外に中身がある：%s）" % (e["id"], plain.replace(TEIKEI, "（定型文）")[:60]))
        elif only:
            bad_tk.append("%s（定型文だけなのに teikei の印が無い）" % e["id"])
    if bad_tk:
        fail("9.6 の定型文の印が文と合いません：%s。中身のある記載を折りたたみに隠さないため、chui.js の teikei を確かめてください。" % "、".join(bad_tk[:3]))
    print("安全装置：9.6 の文 %d 件のうち、定型文だけの %d 件に印があり（証ナビでは折りたたみだけ）、中身のある %d 件は印なし（本文に出る）" % (n_96, n_tk, n_96 - n_tk))
    print("安全装置：対応・受診の指示を含む文 %d 件は、生薬の行の対応の文で置き換えられます" % sum(1 for e in chui.values() if e.get("act")))
    missing, n = [], 0
    cov = {k: covered(v) for k, v in sets.items()}
    for line in read(CHUI_BASE).splitlines():
        if not line or line.startswith("#") or line.startswith("証\t"):
            continue
        key, kind, val, origin = line.split("\t")
        n += 1
        if kind == "共通":
            ok = val in cov.get(key, ())
        else:
            ok = val in theme_cautions.get(key, ())
        if not ok:
            missing.append("%s（%s・%s）%s" % (key, kind, origin, re.sub(r"<[^>]+>", "", val)[:40]))
    if missing:
        fail("証ナビの注意文が %d 件、その証の本文にも折りたたみにも残りません（例：%s）。modules/shou/chui-sets.js の集合か chui.js の文、data.js のその証の caution を確かめてください。"
             % (len(missing), "／".join(missing[:3])))
    print("安全装置：注意文 %d 件（基準の一覧）はすべてその証の本文か折りたたみに残っています（%d 証）" % (n, len(sets)))


PMDA_DIR = ROOT / "sources" / "pmda"


def check_111():
    """添付文書の写し（sources/pmda/*.txt）の 11.1（重大な副作用）の項目が、chui.js の文にすべてあるかを確かめる（2026-12-22 院長決定）。
    項目は写しの「11.1.N 項目名（頻度…）」の行。chui.js 側は、文の札「PMDA 添付文書：製剤名 欄（版）」の欄に 11.1.N（「11.1.1〜11.1.3」の範囲も）があり、
    札の製剤名（写しの1行目の販売名の先頭）がその文の方剤（f）に入っているときに、その項目があるとみなす。1項目でも無ければ止める。"""
    if not PMDA_DIR.is_dir():
        print("警告: sources/pmda/ が無いので、添付文書 11.1 の照合をしていません", file=sys.stderr)
        return
    chui = [json.loads(l.strip().rstrip(",")) for l in read(CHUI_JS).splitlines() if l.strip().startswith('{"id"')]
    prod, items = {}, {}
    for p in sorted(PMDA_DIR.glob("*.txt")):
        lines = p.read_text(encoding="utf-8").splitlines()
        prod[p.stem] = lines[0].strip() if lines else ""
        items[p.stem] = [(m.group(1), m.group(2).strip()) for l in lines
                         for m in [re.match(r"^11\.1\.(\d+)\s+\*?\s*(.+?)（", l)] if m]

    def formula_of(label):
        hit = [n for n, pr in prod.items() if pr.startswith(label) and re.match(r"(エキス|細粒|顆粒|（|$)", pr[len(label):])]
        return hit[0] if len(hit) == 1 else None

    cov = {n: set() for n in prod}
    for e in chui:
        fs = {fm.NAME_VARIANTS.get(f, f) for f in e["f"]}
        for ref in re.findall(r"<span class='ref'>PMDA 添付文書：(.*?)</span>", e["t"]):
            m = re.match(r"(\S+) (.*?)(（.*）)?$", ref)
            n = m and formula_of(m.group(1))
            if not n or n not in fs:
                continue
            for tok in m.group(2).split("・"):
                r = re.match(r"11\.1\.(\d+)(?:〜11\.1\.(\d+))?$", tok)
                if r:
                    cov[n] |= {str(k) for k in range(int(r.group(1)), int(r.group(2) or r.group(1)) + 1)}
    missing = ["%s 11.1.%s %s" % (n, no, it) for n in prod for no, it in items[n] if no not in cov[n]]
    if missing:
        fail("添付文書 11.1（重大な副作用）の項目が chui.js に %d 件ありません（例：%s）。写しから文を足してください（sources/shou-citations.md）。"
             % (len(missing), "、".join(missing[:3])))
    print("安全装置：添付文書 11.1 の項目 %d 件（%d 方剤。写し %d 件）はすべて chui.js の文にあります"
          % (sum(len(v) for v in items.values()), sum(1 for v in items.values() if v), len(prod)))
    check_body111(chui, items, formula_of)


def shou_targets(names):
    """data.js の証ごと（"テーマ/証"）に、対応処方 main と方剤詳細 groups の行に出る方剤名（本文の対象になりうる方剤）を返す。"""
    src = read(MODULES / "shou" / "data.js")
    pat = re.compile("|".join(re.escape(x) for x in sorted(names, key=len, reverse=True)))
    out = {}
    heads = [(m.start(), m.group(1)) for m in re.finditer(r"^(\w+):\{", src, re.M)]
    for k, (p0, th) in enumerate(heads):
        blk = src[p0: heads[k + 1][0] if k + 1 < len(heads) else len(src)]
        rx = re.search(r"^  rx:\{", blk, re.M)
        if not rx:
            continue
        types = [(m.start(), m.group(1)) for m in re.finditer(r"^    (\w+):\{", blk[rx.end():], re.M)]
        for t, (tp, ty) in enumerate(types):
            part = blk[rx.end() + tp: rx.end() + (types[t + 1][0] if t + 1 < len(types) else len(blk) - rx.end())]
            text = "\n".join(l for l in part.split("\n") if re.match(r"\s*(main|groups):", l))
            out.setdefault("%s/%s" % (th, ty), set()).update(pat.findall(text))
    return out


def check_body111(chui, items, formula_of):
    """証ナビの注意の本文から重大な副作用（11.1）の項目が消えていないかを確かめる（2026-12-22 院長決定）。
    各証の集合について、集合の文に出てくる方剤それぞれが「本文の対象」（1剤）のときを、chui.js の chuiSplit・chuiHerbLines と同じ規則でたどる：
    本文の文（9.6 の定型文を除く）のうち、生薬の行にまとまって折りたたみに回る文（herb。act の文は生薬の行に対応の文が出るときだけ）と
    same の文を除いた残りの文の札に、その方剤の 11.1.N があるか、その生薬の行の短い語（CHUI_HERB_SHORT）に項目名（「、」で区切った語すべて）が入っていること。
    本文の対象が2剤以上のときは、生薬の行が増え、対応の文が出にくくなる（＝本文に残る）だけなので、1剤のときを確かめれば足りる。"""
    src = read(CHUI_JS)
    short = json.loads(re.search(r"var CHUI_HERB_SHORT = (\{.*?\});", src).group(1))
    acts = json.loads(re.search(r"var CHUI_HERB_ACT = (\{.*?\}\});", src).group(1))
    by_id = {e["id"]: e for e in chui}
    sets = json.loads(re.search(r"var SHOU_CHUI = (\{.*?\n\});", read(CHUI_SETS), re.S).group(1))
    tsv = fm.read_tsv(EKISU)
    herbs_of = {n: {r["生薬名"] for r in rows} | {fm.norm_herb(r["生薬名"]) for r in rows} for n, rows in tsv.items()}
    nv = lambda f: fm.NAME_VARIANTS.get(f, f)
    herbs = lambda e: [e["herb"]] if isinstance(e.get("herb"), str) else list(e.get("herb", []))
    plain = lambda e: re.sub(r"<[^>]+>", "", re.sub(r"<span class='ref'>.*?</span>", "", e["t"]))

    def cites(e, n):
        out = set()
        for ref in re.findall(r"<span class='ref'>PMDA 添付文書：(.*?)</span>", e["t"]):
            m = re.match(r"(\S+) (.*?)(（.*）)?$", ref)
            if m and formula_of(m.group(1)) == n:
                for tok in m.group(2).split("・"):
                    r = re.match(r"11\.1\.(\d+)(?:〜11\.1\.(\d+))?$", tok)
                    if r:
                        out |= {str(k) for k in range(int(r.group(1)), int(r.group(2) or r.group(1)) + 1)}
        return out

    targets = shou_targets(set(tsv) | set(fm.NAME_VARIANTS))
    lost, n_state = [], 0
    for key, ids in sets.items():
        es = [by_id[i] for i in ids if i in by_id]
        for n in sorted({nv(f) for f in targets.get(key, ())}):
            if not items.get(n):
                continue
            n_state += 1
            body = [e for e in es if n in {nv(f) for f in e["f"]} and not e.get("teikei")]
            groups = {}
            for e in body:
                for h in herbs(e):
                    if h in short and h in herbs_of.get(n, ()):
                        groups.setdefault(h, []).append(e)
            shown = {h for h in groups if n in {nv(k) for k in acts.get(h, {}).get("secs", {})}}
            pt = {h for h in shown if n in {nv(k) for k in (acts[h].get("pt") or {}).get("fs", [])}}

            def act_ok(e):
                if not e.get("act"):
                    return True
                if e["act"] not in shown:
                    return False
                if not e.get("same") and not re.search("連絡|受診", plain(e)):
                    return True
                return e["act"] not in herbs_of.get(n, ()) or e["act"] in pt
            merged = [e for h in groups for e in groups[h] if act_ok(e)]
            merged += [e for e in body if e.get("same") in groups and act_ok(e)]
            rest = [e for e in body if e not in merged]
            have = set().union(*[cites(e, n) for e in rest]) if rest else set()
            for no, it in items[n]:
                if no in have or any(all(p in short[h] for p in it.split("、")) for h in groups):
                    continue
                lost.append("%s（本文の対象 %s）11.1.%s %s" % (key, n, no, it))
    if lost:
        fail("証ナビの注意の本文から重大な副作用（11.1）の項目が %d 件消えます（例：%s）。生薬の行の短い語か、本文に残る文を確かめてください。"
             % (len(lost), "／".join(lost[:3])))
    print("安全装置：証ナビの %d 状態（証×本文の対象の方剤）で、本文の対象の方剤の 11.1 の項目はすべて本文の文か生薬の行に出ます" % n_state)


def check_public(text):
    """公開用の出力に手元版だけの語句が入っていたら止める（何も書かない）。"""
    phrases = local_only_phrases()
    leaked = [x for x in phrases if x in text]
    if leaked:
        fail("公開用（genten.html）に手元版だけの語句が %d 件入っています（例：%s）。modules/ に脈診の中身を入れていないか確かめてください。"
             % (len(leaked), "、".join(leaked[:3])))
    print("安全装置：手元版だけの語句 %d 件は公開用に入っていません" % len(phrases))
    memo = [w for w in DRAFT_MEMO_WORDS if w in text]
    if memo:
        fail("公開用（genten.html）に下書きのメモ語が入っています（%s）。院長の判断待ちの文やメモを公開版から外してください。" % "、".join(memo))
    print("安全装置：下書きのメモ語 %d 語は公開用に入っていません" % len(DRAFT_MEMO_WORDS))


def load_goroku(entries, name_index):
    """先人の語録を読む。方剤名は、原典の名前・ファイル名・別名・表記ゆれで原典の id に直す。"""
    ids = {}
    for e in entries:
        ids.update({e["名前"]: e["file"], e["file"]: e["file"]})
    for e in entries:
        for a in e["別名"].split("・"):
            if a.strip():
                ids.setdefault(a.strip(), e["file"])
    for k, v in name_index.items():
        ids.setdefault(k, v)
    chui = [json.loads(l.strip().rstrip(",")) for l in read(CHUI_JS).splitlines() if l.strip().startswith('{"id"')]
    return gr.Goroku(ROOT, ids, chui, fm.read_tsv(EKISU))


def main():
    entries = sorted((parse(p) for p in md_files(ENTRIES)), key=sort_key)
    private = {p.stem: read_md(p)[1] for p in md_files(PRIVATE)}
    orphans = sorted(set(private) - {e["file"] for e in entries})
    if orphans:
        print("警告: entries/ に対応する方剤がない private/ のファイルは読みません: %s"
              % "、".join(n + ".md" for n in orphans), file=sys.stderr)
    shared = formula_data(entries)
    check_byotai()
    check_chui()
    check_111()
    # 原典タブの「構成」は ekisu.tsv（PMDA 添付文書）から作る（院長決定 2026-10-29）。手元版は private の構成表をこの後ろに足す
    for e in entries:
        text = fm.kousei_md(shared["formulas"][e["file"]])
        if text is not None:
            e["本文"]["構成"] = text
    texts = {}
    try:
        goroku = load_goroku(entries, shared["nameIndex"])
        for edition in ["public", "local"]:
            texts[edition] = render(edition, [with_private(e, private.get(e["file"], {}), edition) for e in entries],
                                    dict(shared, goroku=goroku.data(edition)))
            if edition == "public":
                check_public(texts[edition])
                n_phrase, n_file = goroku.check_leak(texts[edition])
                n_pair = goroku.check_runs()
    except gr.GorokuError as err:
        fail(str(err))
    print("安全装置：語録の原文 %d 件の語句 %d 件と、言い換える前の要約 %d 件は、公開用とコミットするファイル %d 件に入っていません"
          % (len(goroku.genbun), n_phrase, len(goroku.moto), n_file))
    print("安全装置：公開版の要約 %d 件と原文 %d 件の総当たり %d 組に、%d 字以上続けて一致するものはありません（方剤名・生薬名だけの一致は除く）"
          % (len(goroku.rows), len(goroku.genbun), n_pair, gr.MIN_RUN))
    print("安全装置：語録の四君子湯・人参湯の浮腫の項に偽アルドステロン症の注意文、黄連解毒湯・三黄瀉心湯の出血の項に院長の注意、補中益気湯の蒼朮の項に注記が本文に出ます")
    kind = [r["言い換え"] for r in goroku.rows]
    print("先人の語録：要約 %d 件（公開版の言い換え：院長 %d・院長確認 %d・社員案 %d、元のまま %d）"
          % (len(kind), kind.count("院長"), kind.count("院長確認"), kind.count("社員案"), kind.count("")))
    for out, edition in [(OUT_PUBLIC, "public"), (OUT_LOCAL, "local")]:
        out.write_text(texts[edition], encoding="utf-8")
        print("%s を出力しました（方剤 %d 件）" % (out.name, len(entries)))


def formula_data(entries):
    """共通の方剤データを作り、検査結果を出す。formulas は entries（公開部分）と ekisu.tsv だけから作る。"""
    if not EKISU.is_file():
        fm.write_tsv(EKISU, fm.init_rows(entries))
        print("%s が無かったので、entries の PMDA 行から初期値を作りました" % EKISU.relative_to(ROOT))
    try:
        tsv = fm.read_tsv(EKISU)
    except ValueError as err:
        fail(str(err) + "。")
    formulas, name_index, herb_index, checks = fm.build_data(entries, tsv)
    lines = fm.report(checks, formulas, EKISU)
    print("\n".join(["", "==== 方剤データの検査 ===="] + lines + [""]))
    if PMDA_CHECK.parent.is_dir():
        PMDA_CHECK.write_text(pmda_check_md(lines), encoding="utf-8")
        print("%s に PMDA 確認リストを書き出しました（非公開）" % PMDA_CHECK.relative_to(ROOT))
    return {"formulas": formulas, "nameIndex": name_index, "herbIndex": herb_index}


def pmda_check_md(lines):
    head = [
        "# PMDA 確認リスト（漢方総合アプリ・エキス剤の生薬量）",
        "",
        "作成 %s（build.py が毎回作り直す。このファイルを直接直さない）。非公開（sources/）。" % datetime.date.today().isoformat(),
        "",
        "## これまでの経過",
        "",
        "- 2026-10-29：全147方剤の PMDA 添付文書を確かめた。量が空欄だった46方剤は添付文書から転記（`量の出所`＝PMDA）、",
        "  entries から取っていた101方剤は添付文書と照合して食い違い0件。全行の `PMDA確認` に確かめた日と版、`URL` に添付文書のページを書いた。",
        "- 添付文書のカタカナ名 → 構成の漢字名は、2日目の読み替え表に加え、再照合した方剤の「並びの位置と量の一致」と「方剤内の消去法」で決めた（記憶は使っていない）。",
        "  これで決まらなかった安中散・当帰飲子・辛夷清肺湯の8語（エンゴサク＝延胡索・ウイキョウ＝茴香・シュクシャ＝縮砂・リョウキョウ＝良姜・",
        "  シツリシ＝蒺藜子・カシュウ＝何首烏・ビャクゴウ＝百合・ビワヨウ＝枇杷葉）は、院長が確認したうえで量を埋めた（2026-10-29）。",
        "- 附子人参湯は三和の「附子理中湯エキス細粒」の量を使う（附子理中湯は附子人参湯の別名。院長決定 2026-10-29）。`量の出所`＝PMDA。",
        "",
        "## 表を直すときの決まり",
        "",
        "1. `data/ekisu.tsv` を表計算ソフト（タブ区切り）で開く。1行＝方剤の生薬1つ、ツムラ番号順。",
        "2. 量は PMDA の医療用医薬品の添付文書（ツムラの製剤を基本とする）の組成欄「1日量中の生薬量（g）」から書く。",
        "3. 書いた行・確かめた行の `PMDA確認` に、確かめた日と添付文書の改訂年月・版を、`URL` に添付文書のページを書く。",
        "4. PMDA と違う数字・違う生薬があったら、表は PMDA に合わせて直し、`量の出所` を `PMDA` にし、`注記` に何が違ったかを書く。",
        "   entries（原典の本文）は直さない。違いは院長に報告する。",
        "5. ツムラの製剤が無い方剤は、どの製剤の量を載せるか院長に確認してから書く。`製剤` のメーカー名はアプリの画面に出る。",
        "6. この表がアプリの構成の表示（原典・証ナビ・副作用）の元になる（院長決定 2026-10-29）。生薬名は漢字で書き（例：附子（ブシ末））、添付文書のカタカナ名では書かない。",
        "   entries の「構成」はこの表の生薬名・並びに合わせる（下の (1) に出たら entries 側を直す。生薬そのものが違うときは entries を直さず院長に報告）。",
        "7. 分からない量は空欄のままにする（空欄はアプリで「量 要確認」と出て、甘草の合計には入らない）。",
        "8. 院長の判断を待つ量は `量の出所` を「保留」にする（アプリでは量未確認として扱い、合計に入れない）。決まったら「PMDA」に直す。",
        "",
        "## いまの状態",
        "",
    ]
    return "\n".join(head + lines) + "\n"


if __name__ == "__main__":
    main()
