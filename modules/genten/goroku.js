/* ===== 先人の語録（原典タブのサブタブと、各方剤の「先人の語録」欄） =====
   ハッシュ：#/genten/goroku/<見方>（sensei＝先生別・shoho＝処方別・shoyaku＝生薬別）、#/genten/goroku/<見方>/<先生・方剤・生薬>（1つだけ）。
   データは DATA.goroku（build の goroku.py が data/goroku.tsv から作る）。
   rows＝要約、orig＝先生の言葉（手元版だけ）、unreg＝原典に無い方剤とその札。
   行の f＝方剤（原典の id。原典に無ければ名前）、h＝生薬、hl＝生薬の欄の文字、pin＝本文に必ず出す注意（chui.js の id）、note＝院長の注意・注記、
   src＝出典の書籍（books の ID）、pg＝ページ、fuda＝言い換えの札「院長確認」「社員案」（公開版だけ）、
   twin＝もう一方の逆引き表にある同じ内容の行（方剤・生薬で引いたとき2度出さない）。
   証ナビの判定・点数には使わない。検索語は保存しない。 */
var GOROKU = (function(){
var D = DATA.goroku, ROWS = D.rows, ORIG = D.orig || [];
var VIEWS = [["sensei", "先生別"], ["shoho", "処方別"], ["shoyaku", "生薬別"]];
var BASE = "#/genten/goroku/";
var view = "shoho", key = "", last = null;
var byId = {}, origById = {}, ENTRY = {};
ROWS.forEach(function(r){ byId[r.id] = r; });
ORIG.forEach(function(o){ origById[o.id] = o; });
DATA.entries.forEach(function(e){ ENTRY[e.file] = e; });

function uniq(a){ return a.filter(function(x, i){ return a.indexOf(x) === i; }); }
function fname(f){ return ENTRY[f] ? ENTRY[f]["名前"] : f; }
function yomi(f){ return ENTRY[f] ? ENTRY[f]["読み"] : ""; }
function hrefOf(v, k){ return BASE + v + (k ? "/" + encodeURIComponent(k) : ""); }
/* 方剤名：原典にあればリンク、無ければ札（エキス剤なし・原典未登録） */
function flink(f){
  return ENTRY[f] ? '<a class="fx" href="' + gentenHref(f) + '">' + esc(fname(f)) + "</a>"
    : '<span class="gr-nolink">' + esc(f) + '</span><span class="unreg">' + esc(D.unreg[f] || "原典未登録") + "</span>";
}
/* 文の中の方剤名をリンクにする。原典に無い方剤名（四物湯加呉茱萸など）は、中に含まれる別の方剤名にリンクしない。badge＝札を付ける */
var UNREG = Object.keys(D.unreg).sort(function(a, b){ return b.length - a.length; });
function text(s, badge){
  if (!UNREG.length) return linkify(s);
  return s.split(new RegExp("(" + UNREG.join("|") + ")")).map(function(p, i){
    return i % 2 ? (badge ? flink(p) : esc(p)) : linkify(p);
  }).join("");
}
/* もう一方の表に同じ内容の行があり、それも field に k を持つか */
function hasTwin(r, field, k){ return (r.twin || []).some(function(t){ return byId[t] && byId[t][field].indexOf(k) !== -1; }); }
function rowsOfFormula(f){
  return ROWS.filter(function(r){ return r.f.indexOf(f) !== -1 && (r.kind === "処方" || !hasTwin(r, "f", f)); });
}
function rowsOfHerb(h){
  var mine = ROWS.filter(function(r){ return r.h.indexOf(h) !== -1 && (r.kind === "生薬" || !hasTwin(r, "h", h)); });
  return mine.filter(function(r){ return r.kind === "生薬"; }).concat(mine.filter(function(r){ return r.kind !== "生薬"; }));
}
/* 要約からは引けない先生の言葉（手元版だけ） */
function restOrig(rows, field, k){
  var used = {};
  rows.forEach(function(r){ (r.o || []).forEach(function(o){ used[o] = 1; }); });
  return ORIG.filter(function(o){ return !used[o.id] && (!field || o[field].indexOf(k) !== -1); });
}
function has(f){ return ROWS.concat(ORIG).some(function(r){ return r.f.indexOf(f) !== -1; }); }

/* ---- 部品 ---- */
function notesHtml(r){
  var h = (r.note || []).map(function(t){
    return '<div class="gr-note' + (t.k === "注意" ? "" : " chuki") + '"><b>' + esc(t.k) + "</b>" + esc(t.t) + '<span class="gr-fuda">' + esc(t.l) + "</span></div>";
  }).join("");
  Object.keys(r.pin || {}).forEach(function(f){
    r.pin[f].forEach(function(id){
      if (CHUI_BY_ID[id]) h += '<div class="gr-note" data-chui="' + esc(id) + '"><b>注意</b>' + chuiItem(CHUI_BY_ID[id]) + "</div>";
    });
  });
  return h;
}
/* 方剤の注意（共通の注意 chui.js）。原典に無い方剤には、ほかの方剤の文を流用しない */
function chuiFold(fs){
  return fs.map(function(f){
    if (!ENTRY[f]) return '<div class="gr-nochui">' + esc(f) + "：注意文の登録なし（" + esc(D.unreg[f] || "原典未登録") + "）</div>";
    var list = chuiOf(f);
    if (!list.length) return "";
    return '<details class="gr-chui"><summary>' + esc(fname(f)) + "の注意（" + list.length + '件）</summary><ul class="chui-list">' +
      list.map(function(c){ return "<li>" + chuiItem(c) + "</li>"; }).join("") + "</ul></details>";
  }).join("");
}
function origHtml(o){
  return '<div class="gr-gen"><span class="gr-gl">原文（手元版のみ）</span><div class="gr-gt" data-orig="' + esc(o.id) + '">' + text(o.t, false) + "</div></div>";
}
/* 出典：書名と、奥付で確かめていない項目の札。項目ごとの空欄は、語録の画面の最後の「出典」にまとめて出す */
var OKUDUKE = ["著者", "出版社", "発行年"], TODO = '<span class="gr-todo">奥付で要確認</span>';
function bookName(b){ return "『" + esc(b["書名"]) + "』" + (b["状態"] ? "（" + esc(b["状態"]) + "）" : ""); }
function srcHtml(r){
  var b = D.books[r.src];
  return "<span>" + bookName(b) + (r.pg ? esc(r.pg) : "") + "</span>" + (r.pg && OKUDUKE.every(function(k){ return b[k]; }) ? "" : TODO);
}
function booksHtml(){
  return '<section class="gr-books"><h3>出典</h3>' + Object.keys(D.books).map(function(id){
    var b = D.books[id], pg = ROWS.concat(ORIG).every(function(r){ return r.src !== id || r.pg; });
    return "<p>" + bookName(b) + "</p><dl>" + OKUDUKE.map(function(k){ return "<dt>" + k + "</dt><dd>" + (b[k] ? esc(b[k]) : TODO) + "</dd>"; }).join("") +
      (pg ? "" : "<dt>ページ</dt><dd>" + TODO + "</dd>") + "</dl>";
  }).join("") + "</section>";
}
function foot(r, sum){
  return '<div class="gr-foot"><span class="gr-fuda src">' + esc(r.s) + (sum ? "（要約）" : "") + "</span>" + (r.fuda ? '<span class="gr-fuda shain">' + esc(r.fuda) + "</span>" : "") +
    srcHtml(r) + (r.c ? "<span>" + esc(r.c) + "</span>" : "") + "</div>";
}
/* 要約1件。o：title＝見出しを出す（生薬の行はいつも出す）、orig＝原文を出す、fold＝方剤の注意を付ける */
function rowHtml(r, o){
  var title = o.title || r.kind === "生薬";
  return '<article class="gr-card" data-row="' + esc(r.id) + '">' +
    (title ? '<h4 class="gr-h">' + (r.kind === "処方" ? r.f.map(flink).join("・") : esc(r.hl)) + "</h4>" : "") +
    '<p class="gr-t">' + text(r.t, true) + "</p>" + notesHtml(r) +
    (o.orig ? (r.o || []).map(function(id){ return origHtml(origById[id]); }).join("") : "") +
    foot(r, true) + (o.fold ? chuiFold(r.f) : "") + "</article>";
}
/* 先生の言葉1件（手元版だけ）。rows＝その言葉の要約 */
function origCard(o, rows, fold){
  return '<article class="gr-card" data-ocard="' + esc(o.id) + '">' + origHtml(o) + (rows.length ? "" : notesHtml(o)) + foot(o, false) +
    (rows.length ? '<div class="gr-subs">' + rows.map(function(r){ return rowHtml(r, {title: true}); }).join("") + "</div>" : "") +
    (fold ? chuiFold(o.f) : "") + "</article>";
}
function group(title, body, k){
  return '<section class="gr-group" data-key="' + esc(k) + '"><h3 class="gr-gh">' + title + "</h3>" + body + "</section>";
}

/* ---- 見方ごとの中身 ---- */
function keys(v){
  var all = [], pick = {sensei: "s", shoho: "f", shoyaku: "h"}[v];
  ROWS.concat(ORIG).forEach(function(r){ all = all.concat(r[pick]); });
  return uniq(all);
}
function bodyOf(v, k){
  if (v === "sensei"){
    var mine = (LOCAL ? ORIG : ROWS).filter(function(r){ return r.s === k; });
    var html = uniq(mine.map(function(r){ return r.c; })).map(function(c){
      return (c ? '<h4 class="gr-ch">' + esc(c) + "</h4>" : "") + mine.filter(function(r){ return r.c === c; }).map(function(r){
        return LOCAL ? origCard(r, ROWS.filter(function(x){ return x.o.indexOf(r.id) !== -1; }), true) : rowHtml(r, {title: true, fold: true});
      }).join("");
    }).join("");
    /* 原文がまだ無い要約も落とさない */
    if (LOCAL) html += ROWS.filter(function(r){ return r.s === k && !r.o.length; }).map(function(r){ return rowHtml(r, {title: true, fold: true}); }).join("");
    return group(esc(k), html, k);
  }
  if (v === "shoho") return group(flink(k), formulaCards(k) + chuiFold([k]), k);
  var rh = rowsOfHerb(k);
  return group(esc(k), rh.map(function(r){ return rowHtml(r, {title: true, orig: true, fold: true}); }).join("") +
    restOrig(rh, "h", k).map(function(o){ return origCard(o, [], true); }).join(""), k);
}
function formulaCards(f){
  var rows = rowsOfFormula(f);
  return rows.map(function(r){ return rowHtml(r, {title: r.f.length > 1, orig: true}); }).join("") +
    restOrig(rows, "f", f).map(function(o){ return origCard(o, []); }).join("");
}
function idx(r){ return norm([r.s, r.c, r.t, r.hl, D.books[r.src]["書名"]].concat(r.f.map(fname), r.f.map(yomi)).join(" ")); }
function searchHtml(q){
  var hit = ROWS.filter(function(r){ return idx(r).indexOf(q) !== -1; });
  var rest = restOrig(hit).filter(function(o){ return idx(o).indexOf(q) !== -1; });
  var n = hit.length + rest.length;
  return '<div class="sectitle">該当 ' + n + " 件</div>" + (n ? hit.map(function(r){ return rowHtml(r, {title: true, orig: true, fold: true}); }).join("") +
    rest.map(function(o){ return origCard(o, [], true); }).join("") : '<div class="listempty"><div class="big">🌼</div>見つかりません</div>');
}
var BACK = {shou: "‹ 証ナビへ", myaku: "‹ 脈診へ", fuku: "‹ 副作用へ", zesshin: "‹ 舌診へ"};
function render(){
  var q = norm($("#gq").value), label = VIEWS.filter(function(v){ return v[0] === view; })[0][1];
  var h = '<div class="gr-seg" role="group" aria-label="語録の見方">' + VIEWS.map(function(v){
    var on = v[0] === view && !q;
    return '<button type="button" data-gv="' + v[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : "") + ">" + v[1] + "</button>";
  }).join("") + "</div>";
  if (q) h += searchHtml(q);
  else if (key){
    var p = ROUTER.prevMod();
    h += '<button type="button" class="back" id="grback">' + (p ? BACK[p] || "‹ 戻る" : "‹ " + label + "の一覧へ") + "</button>" + bodyOf(view, key);
  } else {
    var ks = keys(view);
    h += '<div class="gr-keys">' + ks.map(function(k){
      return '<a class="gr-key" href="' + hrefOf(view, k) + '">' + esc(view === "shoho" ? fname(k) : k) + "</a>";
    }).join("") + "</div>" + ks.map(function(k){ return bodyOf(view, k); }).join("");
  }
  $("#v-goroku").innerHTML = h + booksHtml();
}

$("#gq").addEventListener("input", function(){
  if (key && $("#gq").value) ROUTER.replace(hrefOf(view)); else render();
  window.scrollTo(0, 0);
});
$("#v-goroku").addEventListener("click", function(ev){
  if (ev.target.closest("#grback")){ ROUTER.back(hrefOf(view)); return; }
  var b = ev.target.closest("[data-gv]"); if (!b) return;
  $("#gq").value = "";
  window.scrollTo(0, 0);
  ROUTER.replace(hrefOf(b.dataset.gv));
});

return {
  /* 語録が1件でもある方剤か（証ナビの方剤詳細のリンク用） */
  has: has,
  href: function(f){ return hrefOf("shoho", f); },
  /* 保存してある画面の状態（サブタブの名前）から行き先を返す。語録でなければ null */
  homeHash: function(t){ return VIEWS.some(function(v){ return v[0] === t; }) ? hrefOf(t) : null; },
  lastHash: function(){ return hrefOf(view); },
  leave: function(){ last = null; },
  /* rest：#/genten/goroku/ より後ろ。戻り値 true＝スクロール位置はここで決めた */
  show: function(rest){
    var v = rest[0], k = rest[1] || "";
    if (!GOROKU.homeHash(v)){ ROUTER.replace(hrefOf(view)); return true; }
    if (k && keys(v).indexOf(k) === -1){ ROUTER.replace(hrefOf(v)); return true; }
    view = v; key = k;
    if (k) $("#gq").value = "";
    store.set("genten", "tab", v);
    render();
    if (last !== v + "/" + k) window.scrollTo(0, 0);
    last = v + "/" + k;
    return true;
  },
  /* 原典の詳細の「先人の語録」欄。方剤の注意は同じ画面の「注意」に出るので、ここには付けない */
  section: function(f){
    var cards = formulaCards(f);
    return '<div class="sec goroku"><h3>先人の語録</h3><div class="body">' +
      (cards ? cards + '<a class="gr-more" href="' + hrefOf("shoho", f) + '">語録のタブで見る ›</a>' : '<span class="gr-none">登録なし</span>') + "</div></div>";
  }
};
})();
