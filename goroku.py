"""先人の語録（原典タブの「語録」と、各方剤の「先人の語録」欄）のデータを読み、確かめる。build.py から呼ぶ。

データ（どれもタブ区切り。# で始まる行は読まない。1行＝1件）
- data/goroku.tsv …………………………… 要約（院長）。公開版に入る
- data/goroku-houzai.tsv ………………… 語録に出るが原典に無い方剤と、その札（「エキス剤なし」など）
- data/goroku-shoten.tsv ………………… 出典の書籍。書名はここ1か所だけに書く
- modules-local/goroku/genbun.tsv ……… 原文。手元版だけに入る（.gitignore 済み）
- modules-local/goroku/youyaku-moto.tsv … 公開版で言い換えた要約の、元の文。手元版の表にはこちらを出す
- modules-local/goroku/mejirushi.txt …… 原文から自動で拾う節のほかに見張る語（1行1語。無くてもよい）

安全装置
1. 原文の全体・文・節（読点・句点・括弧などで区切った10字以上）と、言い換えた要約の元の文が、公開版の HTML かコミットするファイルに
   1つでも入っていたら止める。空白・改行・全角半角の違いは無視して比べる。
2. 公開版の要約が、どれかの原文と8字以上続けて一致したら止める（院長決定 2026-12-25）。句読点・括弧・空白・全角半角の違いは無視する。
   一致した部分が方剤名・生薬名だけでできているときは除く（助詞などが1字でも入れば除かない）。
"""
import re
import unicodedata

SUMMARY = "data/goroku.tsv"
HOUZAI = "data/goroku-houzai.tsv"
LOCAL = "modules-local/goroku/"
GENBUN = LOCAL + "genbun.tsv"
MOTO = LOCAL + "youyaku-moto.tsv"
BOOKS = "data/goroku-shoten.tsv"
MARKS = LOCAL + "mejirushi.txt"

SUMMARY_COLS = ["ID", "区分", "先生", "分類", "方剤", "生薬", "要約", "言い換え", "出典", "原文ID"]
GENBUN_COLS = ["ID", "先生", "分類", "方剤", "生薬", "原文", "出典", "ページ"]
HOUZAI_COLS = ["方剤名", "表示", "確認"]
MOTO_COLS = ["ID", "元の要約"]
BOOK_COLS = ["ID", "書名", "状態", "著者", "出版社", "発行年"]
REWRITE = ("", "院長", "社員案", "院長確認")
MIN_CLAUSE = 10
MIN_RUN = 8  # 公開版の要約と原文が、続けてこの字数以上一致したら止める
SEP = re.compile(r"[、。，．・,.!?！？:：;；/／「」『』【】〈〉《》\[\]（）()→＋+\s]+")

# 本文に必ず出す注意（方剤, 要約・原文にある語, chui.js の文を探す語）。文は chui.js から取り、ここには書かない（院長決定 2026-12-25）
PIN_RULES = [("四君子湯", "浮腫", "偽アルドステロン症"), ("人参湯", "浮腫", "偽アルドステロン症")]
# 院長の注意・注記（方剤, 要約・原文にある語, 見出し, 文, 札）（院長決定 2026-12-25）
NOTE_RULES = [(f, "出血", "注意", "吐血・下血は消化管出血の評価を優先", "分類：院長") for f in ("黄連解毒湯", "三黄瀉心湯")] + [
    ("補中益気湯", "蒼朮", "注記", "ツムラの製剤には蒼朮4.0gがすでに入っている（添付文書）", "PMDA 添付文書：ツムラ補中益気湯 3.1（2023年12月改訂 第1版）")]
# 注記に書いた量が data/ekisu.tsv と同じか（方剤, 生薬, 量）
NOTE_GRAMS = [("補中益気湯", "蒼朮", "4.0")]


class GorokuError(Exception):
    pass


def norm(s):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", s))


def read_tsv(path, cols):
    if not path.is_file():
        raise GorokuError("%s がありません。" % path.name)
    rows, head = [], None
    for n, line in enumerate(path.read_text(encoding="utf-8").replace("\r\n", "\n").split("\n"), 1):
        if not line.strip() or line.startswith("#"):
            continue
        cells = [c.strip() for c in line.split("\t")]
        if head is None:
            head = cells
            if head != cols:
                raise GorokuError("%s の見出しの行が違います（正しくは %s）。" % (path.name, "・".join(cols)))
            continue
        cells += [""] * (len(cols) - len(cells))
        if len(cells) != len(cols):
            raise GorokuError("%s の %d 行目の列が %d 列より多いです。" % (path.name, n, len(cols)))
        rows.append(dict(zip(cols, cells)))
    return rows


def names(s):
    """「啓脾湯・参苓白朮散」「肉桂＋当帰・黄耆」「地黄と芍薬、阿膠と艾葉」を名前に分ける。"""
    return [x for x in re.split(r"[・＋+、と\s]+", s) if x]


def letters(s):
    """句読点・括弧・記号・空白を除き、全角半角をそろえる（8字の一致を比べる形）。"""
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", s))


def common_runs(a, b, name_set):
    """a（要約）と b（原文）が MIN_RUN 字以上続けて一致する部分。方剤名・生薬名の字だけでできた部分は除く。"""
    a, b = letters(a), letters(b)
    is_name = [False] * len(a)
    for n in name_set:
        i = a.find(n)
        while i != -1:
            is_name[i:i + len(n)] = [True] * len(n)
            i = a.find(n, i + 1)
    out, end = [], 0
    for i in range(len(a)):
        j = i
        while j < len(a) and a[i:j + 1] in b:
            j += 1
        if j - i >= MIN_RUN and j > end:
            end = j
            if not all(is_name[i:j]):
                out.append(a[i:j])
    return out


class Goroku:
    def __init__(self, root, name_ids, chui, ekisu):
        """name_ids＝方剤名（表記ゆれを含む）→ 原典の id。chui＝chui.js の文の並び。ekisu＝エキス剤の構成 {方剤: 行}。"""
        self.root = root
        local = root / LOCAL
        if not local.is_dir():
            raise GorokuError("%s がありません。語録の原文（非公開）が無いと、公開版に原文が混ざっていないかを確かめられません。" % LOCAL)
        self.rows = read_tsv(root / SUMMARY, SUMMARY_COLS)
        self.genbun = read_tsv(root / GENBUN, GENBUN_COLS)
        self.moto = {r["ID"]: r["元の要約"] for r in read_tsv(root / MOTO, MOTO_COLS)}
        self.books = {r["ID"]: r for r in read_tsv(root / BOOKS, BOOK_COLS)}
        self.houzai = {r["方剤名"]: r for r in read_tsv(root / HOUZAI, HOUZAI_COLS)}
        self.name_ids, self.chui, self.ekisu = name_ids, chui, ekisu
        herbs = {h for r in self.rows + self.genbun for h in names(r["生薬"])} | {re.sub(r"（[^）]*）", "", x["生薬名"]) for v in ekisu.values() for x in v}
        self.names = {letters(n) for n in set(name_ids) | set(self.houzai) | herbs if len(n) >= 2}
        self.check()

    def check(self):
        bad, seen = [], set()
        for r in self.genbun + self.rows:
            i = r["ID"]
            if not i or i in seen:
                bad.append("ID「%s」が空か重なっています" % i)
            seen.add(i)
            for k in ("先生", "原文" if "原文" in r else "要約"):
                if not r[k]:
                    bad.append("%s の「%s」が空です" % (i, k))
            if r["出典"] not in self.books:
                bad.append("%s の出典「%s」が %s にありません" % (i, r["出典"], BOOKS))
            for f in names(r["方剤"]):
                if f not in self.name_ids and f not in self.houzai:
                    bad.append("%s の方剤「%s」が原典にも data/goroku-houzai.tsv にもありません" % (i, f))
        ids = {g["ID"]: g for g in self.genbun}
        for r in self.rows:
            if r["言い換え"] not in REWRITE:
                bad.append("%s の「言い換え」は空欄・院長・社員案・院長確認のどれかにしてください" % r["ID"])
            if bool(r["言い換え"]) != (r["ID"] in self.moto):
                bad.append("%s は「言い換え」の欄と %s の行が合いません（言い換えた行だけ、元の文を書く）" % (r["ID"], MOTO))
            if r["区分"] not in ("処方", "生薬") or not r[{"処方": "方剤"}.get(r["区分"], "生薬")]:
                bad.append("%s の区分は「処方」か「生薬」で、その列（方剤・生薬）を埋めてください" % r["ID"])
            for o in r["原文ID"].split():
                if o not in ids:
                    bad.append("%s の原文ID「%s」が %s にありません" % (r["ID"], o, GENBUN))
                elif ids[o]["先生"] != r["先生"]:
                    bad.append("%s と原文 %s の先生が違います" % (r["ID"], o))
        bad += ["%s の「%s」が %s にありません" % (MOTO, i, SUMMARY) for i in self.moto if i not in {r["ID"] for r in self.rows}]
        for f, h, g in NOTE_GRAMS:
            if g not in [x["量(g)"] for x in self.ekisu.get(f, []) if x["生薬名"] == h]:
                bad.append("注記の「%s の%s %sg」が data/ekisu.tsv と違います" % (f, h, g))
        for f in self.houzai:
            if f in self.name_ids:
                bad.append("「%s」は原典にあります。data/goroku-houzai.tsv の行を消してください" % f)
        if bad:
            raise GorokuError("語録のデータ：" + "／".join(bad[:5]) + "（全 %d 件）。" % len(bad))

    def key(self, name):
        return self.name_ids.get(name, name)

    def pins(self, r, text):
        """本文に必ず出す chui.js の文の id。{方剤の id: [文の id]}"""
        out = {}
        for f, word, find in PIN_RULES:
            if f not in names(r["方剤"]) or word not in text:
                continue
            fid = self.key(f)
            hit = [e for e in self.chui if fid in [self.key(x) for x in e["f"]]
                   and find in re.sub(r"<span class='ref'>.*?</span>", "", e["t"])]
            if not hit:
                raise GorokuError("語録 %s（%s の%s）に出す「%s」の文が chui.js にありません。" % (r["ID"], f, word, find))
            out[fid] = [min(hit, key=lambda e: len(e["f"]))["id"]]
        return out

    def notes(self, r, text):
        out = []
        for f, word, head, note, label in NOTE_RULES:
            n = {"k": head, "t": note, "l": label}
            if f in names(r["方剤"]) and word in text and n not in out:
                out.append(n)
        return out

    def check_notes(self, rows):
        """決めた注意が、その方剤の項に必ず付いていること（両方の版で確かめる）。"""
        for f, word, find in PIN_RULES:
            mine = [r for r in rows if self.key(f) in r["f"] and word in r["t"]]
            if not mine or any(self.key(f) not in r.get("pin", {}) for r in mine):
                raise GorokuError("語録の %s の%sの項に「%s」が本文に出ません。" % (f, word, find))
        for f, word, head, note, label in NOTE_RULES:
            mine = [r for r in rows if self.key(f) in r["f"] and word in r["t"]]
            if not mine or any(note not in [n["t"] for n in r.get("note", [])] for r in mine):
                raise GorokuError("語録の %s の%sの項に「%s」が出ません。" % (f, word, note))

    def item(self, r, text):
        d = {"id": r["ID"], "s": r["先生"], "c": r["分類"], "f": [self.key(x) for x in names(r["方剤"])],
             "h": names(r["生薬"]), "hl": r["生薬"], "t": text, "src": r["出典"]}
        page = {g["ID"]: g["ページ"] for g in self.genbun}
        d["pg"] = "・".join(x for x in [page.get(o, "") for o in r.get("原文ID", r["ID"]).split()] if x)
        if self.pins(r, text):
            d["pin"] = self.pins(r, text)
        if self.notes(r, text):
            d["note"] = self.notes(r, text)
        return d

    def data(self, edition):
        """画面に渡すデータ。公開版には原文・原文ID・言い換える前の要約を入れない。
        手元版の要約は、言い換える前の文（PDF の逆引き表の文）を出す。"""
        src, rows = self.rows, []
        for r in src:
            d = dict(self.item(r, self.moto.get(r["ID"], r["要約"]) if edition == "local" else r["要約"]), kind=r["区分"])
            if edition == "public" and r["言い換え"] in ("社員案", "院長確認"):
                d["fuda"] = r["言い換え"]
            # 2つの逆引き表に同じ内容で出ているもの（原文と生薬が同じ）。方剤・生薬で引いたときに2度出さないための印
            twin = [x["ID"] for x in src if x["区分"] != r["区分"] and r["原文ID"] and set(x["原文ID"].split()) == set(r["原文ID"].split())
                    and names(r["生薬"]) and set(names(x["生薬"])) == set(names(r["生薬"]))]
            if twin:
                d["twin"] = twin
            if edition == "local":
                d["o"] = r["原文ID"].split()
            rows.append(d)
        used = {f for r in rows for f in r["f"]}
        self.check_notes(rows)
        out = {"rows": rows, "books": {k: {c: v[c] for c in BOOK_COLS[1:]} for k, v in self.books.items()}}
        if edition == "local":
            out["orig"] = [self.item(g, g["原文"]) for g in self.genbun]
            used |= {f for g in out["orig"] for f in g["f"]}
        out["unreg"] = {n: h["表示"] or "原典未登録" for n, h in self.houzai.items() if n in used}
        return out

    # ---- 安全装置 ----
    def phrases(self):
        """公開してはいけない語句 {比べる形: (原文ID, もとの形)}。"""
        out = {}
        for g in self.genbun:
            t = g["原文"]
            for p in [t] + re.split(r"(?<=。)", t) + SEP.split(t):
                if len(norm(p)) >= MIN_CLAUSE:
                    out.setdefault(norm(p), (g["ID"], p))
            out.setdefault(norm(t), (g["ID"], t))  # 短い言葉も、全体は必ず見張る
        path = self.root / MARKS
        for w in (path.read_text(encoding="utf-8").split("\n") if path.is_file() else []):
            if w.strip() and not w.startswith("#"):
                out.setdefault(norm(w), ("目印", w.strip()))
        for i, t in self.moto.items():
            out.setdefault(norm(t), ("元の要約 " + i, t))
        return out

    def check_runs(self):
        """公開版の要約（全件）と原文（全件）の総当たりで、8字以上続けて一致する部分が無いか。"""
        hit = ["%s（%s）%s ← 原文 %s と「%s」（%d 字）" % (r["ID"], r["方剤"] or r["生薬"], r["要約"], g["ID"], x, len(x))
               for r in self.rows for g in self.genbun for x in common_runs(r["要約"], g["原文"], self.names)]
        if hit:
            raise GorokuError("公開版の要約が、原文と %d 字以上続けて一致しています（%d か所）。\n  %s\n元の文を %s へ移し、言い換えて「社員案」とし、院長に見せてください。"
                              % (MIN_RUN, len(hit), "\n  ".join(hit), MOTO))
        return len(self.rows) * len(self.genbun)

    def leaks(self, text):
        flat, bare = norm(text), norm(re.sub(r"<[^<>]+>", "", text))
        return [(i, p) for k, (i, p) in self.phrases().items() if k in flat or k in bare]

    def check_leak(self, html):
        """要約・コミットするファイル・公開版の HTML の順に確かめる。戻り値は確かめた語句とファイルの数。"""
        hit = ["%s（%s）%s ← 原文 %s「%s」" % (r["ID"], r["方剤"] or r["生薬"], r["要約"], i, p)
               for r in self.rows for i, p in self.leaks(r["要約"])]
        if hit:
            raise GorokuError("語録の要約 %d 件が、原文と同じ言い回しです。\n  %s\n元の文を %s へ移し、言い換えて「社員案」とし、院長に見せてください。"
                              % (len(hit), "\n  ".join(hit), MOTO))
        root, files = self.root, []
        for pat in ("*.py", "*.md", "template.html", ".gitignore", "data/*", "modules/**/*", "entries/*.md"):
            files += [p for p in sorted(root.glob(pat)) if p.is_file() and p.name != ".DS_Store"]
        for p in files:
            hit = self.leaks(p.read_text(encoding="utf-8"))
            if hit:
                raise GorokuError("コミットするファイル %s に、語録の原文の語句が %d 件入っています（例：%s「%s」）。原文は %s にだけ置いてください。"
                                  % (p.relative_to(root), len(hit), hit[0][0], hit[0][1], GENBUN))
        hit = self.leaks(html)
        if hit:
            raise GorokuError("公開用（genten.html）に、語録の原文の語句が %d 件入っています（例：%s「%s」）。" % (len(hit), hit[0][0], hit[0][1]))
        return sum(1 for i, p in self.phrases().values() if not i.startswith("元の要約")), len(files)
