/* ===== 証ナビモジュール（旧 証ナビ yatsu3-crypto/kampogairai の index.html を移したもの。4日目） =====
   ハッシュ：#/shou/<テーマ>/<サブタブ>（例 #/shou/mukumi/dx）。サブタブ：判定／比較表／方剤詳細／患者説明。
   - データは data.js（SHOU_D・SHOU_EXTRA・SHOU_MODS）。構成生薬は共通の方剤データ DATA.formulas（data/ekisu.tsv＝PMDA 添付文書の組成）から出す。
   - 旧「生薬」タブは削り、併用チェックは副作用タブに一本化した（院長決定 Q11）。方剤詳細と判定結果の「併用チェックへ」で、
     選んだ方剤を共有の SELECTED（メモリのみ）に入れる。
   - 所見の選択はメモリの中だけで持つ（保存しない。所見はハッシュにも入れない）。保存するのはテーマとサブタブ（画面の状態）だけ。
   - 旧 証ナビの保存キー kampoNavi.mod（最後のテーマ）は、新しいキーが空のときだけ genten.shou.topic.v1 に写す（旧キーは消さない）。 */
(function(){
var MODS = SHOU_MODS, FX = DATA.formulas || {};
var KEYS7 = ["山梔子","黄芩","麻黄","大黄","附子","甘草","芒硝"];   /* 赤く表示する注意生薬（集計用の名前） */

/* 旧 証ナビの保存キー（画面の状態＝最後のテーマ）だけを引き継ぐ（設計案 5-3） */
(function(){
  if (store.get("shou", "topic")) return;
  var old = null;
  try { old = localStorage.getItem("kampoNavi.mod"); } catch (e){}
  if (old && MODS[old]) store.set("shou", "topic", old);
})();

var mod = MODS[store.get("shou", "topic")] ? store.get("shou", "topic") : Object.keys(MODS)[0];
var ST = {};   /* 所見：テーマごとにメモリだけで持つ */
Object.keys(MODS).forEach(function(k){ var t = Object.keys(MODS[k].types)[0]; ST[k] = {on: new Set(), red: new Set(), cur: t, curPt: t}; });
var built = null;   /* いま画面に組み立ててあるテーマ */

function M(){ return MODS[mod]; }
function S(){ return ST[mod]; }
function KEYS(){ return Object.keys(M().types); }
function hasTag(t){ return M().sx.filter(function(s){ return s[4] === t && S().on.has(s[0]); }).length; }
function idOf(n){ return NAME_INDEX[n] || null; }

/* ---------- ヘッダー：テーマ ---------- */
var topicsEl = $("#shTopics");
topicsEl.innerHTML = Object.keys(MODS).map(function(k){ return '<button type="button" data-m="' + k + '">' + esc(MODS[k].label) + '</button>'; }).join("");
topicsEl.addEventListener("click", function(ev){
  var b = ev.target.closest("button"); if (!b || b.dataset.m === mod) return;
  mod = b.dataset.m;
  store.set("shou", "topic", mod);
  window.scrollTo(0, 0);
  ROUTER.replace(SHOU.hashFor());
});
function markTopic(){
  Array.prototype.forEach.call(topicsEl.querySelectorAll("button"), function(b){ b.classList.toggle("on", b.dataset.m === mod); });
  var on = topicsEl.querySelector("button.on");
  if (on) topicsEl.scrollLeft = on.offsetLeft - (topicsEl.clientWidth - on.offsetWidth) / 2;
}

/* ---------- 判定 ---------- */
function chip(id, label, color, set, bold){
  var b = document.createElement("button");
  b.type = "button";
  b.className = "sh-chip" + (set.has(id) ? " on" : ""); b.style.setProperty("--c", color);
  b.innerHTML = bold ? "<b>" + label + "</b>" : label;
  b.setAttribute("aria-pressed", set.has(id) ? "true" : "false");
  b.onclick = function(){
    if (set.has(id)) set.delete(id); else set.add(id);
    b.classList.toggle("on"); b.setAttribute("aria-pressed", set.has(id) ? "true" : "false");
    render();
  };
  return b;
}
function buildFindings(){
  var m = M(), s = S();
  $("#shRedTitle").textContent = m.redTitle;
  if (m.intro && m.introFold){
    /* 折りたたみ（イライラなど）：最初は1段落目の1行目だけ。タップで全文。開閉の状態は保存しない。印刷では全文（下の beforeprint） */
    var tmp = document.createElement("div"); tmp.innerHTML = m.intro;
    var p1 = tmp.querySelector("p");
    $("#shIntro").innerHTML = '<details class="sh-card sh-intro sh-fold"><summary><span class="sh-fold-l">' +
      esc(p1 ? p1.textContent : "") + "</span></summary>" + m.intro + "</details>";
  } else {
    $("#shIntro").innerHTML = m.intro ? '<div class="sh-card sh-intro">' + m.intro + "</div>" : "";
  }
  var box = $("#shGroups"); box.innerHTML = "";
  m.groups.forEach(function(g){
    var h = document.createElement("div"); h.className = "sh-grp";
    h.innerHTML = '<span class="sh-dot" style="background:' + g[3] + '"></span>' + g[1] + (g[2] ? "<small>" + g[2] + "</small>" : "");
    var c = document.createElement("div"); c.className = "sh-chips";
    m.sx.filter(function(x){ return x[2] === g[0]; }).forEach(function(x){
      c.appendChild(chip(x[0], x[1], g[3], s.on, Object.keys(x[3]).some(function(k){ return x[3][k] >= 2; })));
    });
    box.appendChild(h); box.appendChild(c);
  });
  var r = $("#shRed"); r.innerHTML = "";
  m.red.forEach(function(x){ r.appendChild(chip(x[0], x[1], "var(--alert)", s.red)); });
  /* redFirst のテーマ（裂紋舌）は「先に確認」を判定結果より上に置く。ほかのテーマは判定結果の下 */
  var card = $("#shRedCard"), res = $("#shRes");
  if (m.redFirst) res.parentNode.insertBefore(card, res);
  else res.parentNode.insertBefore(card, res.nextSibling);
}
/* base のあるテーマ（裂紋舌）：base の所見（舌色・苔・歯痕など）が1つも選ばれていなければ、どの型にも点を入れない */
function gated(){ var b = M().base; return !!b && !b.some(function(id){ return S().on.has(id); }); }
/* normal のあるテーマ（裂紋舌）：normal の所見がすべて選ばれたら、型と処方の代わりに normalMsg（「先に確認」に該当があれば normalRedMsg）を出す */
function isNormal(){ var n = M().normal; return !!n && n.every(function(id){ return S().on.has(id); }); }
function scores(){
  var sc = {}, mx = {}, g = gated();
  KEYS().forEach(function(k){ sc[k] = 0; mx[k] = 0; });
  M().sx.forEach(function(x){ for (var k in x[3]){ mx[k] += x[3][k]; if (!g && S().on.has(x[0])) sc[k] += x[3][k]; } });
  /* adjust のあるテーマ（裂紋舌）：足したあとの点を、院長が決めた組み合わせの規則で直す */
  if (!g && M().adjust) M().adjust(sc, hasTag);
  return {sc: sc, mx: mx};
}
function render(){
  var m = M(), s = S(), T = m.types, r0 = scores(), sc = r0.sc, mx = r0.mx;
  var ranked = KEYS().slice().sort(function(a, b){ return sc[b] - sc[a]; });
  var top = ranked[0], sec = ranked[1];
  var bars = '<div class="sh-bars">' + KEYS().map(function(k){
    var p = mx[k] ? Math.round(sc[k] / mx[k] * 100) : 0;
    return '<div class="sh-bar"><span style="color:' + T[k].color + ';font-weight:700">' + T[k].bar + '</span><div class="sh-track"><div class="sh-fill" style="width:' + p + '%;background:' + T[k].color + '"></div></div><span>' + sc[k] + "</span></div>";
  }).join("") + "</div>";
  var html, normal = isNormal();
  if (normal){
    /* 「先に確認」に1つでも該当したら「治療不要」は出さず、確認を優先する表示（裂紋舌。院長決定 2026-12-22） */
    html = s.red.size && m.normalRedMsg ? m.normalRedMsg : m.normalMsg;
  } else if (sc[top] === 0){
    html = s.on.size && gated() && m.gateMsg ? m.gateMsg + bars
      : '<h3>所見を選択してください</h3><p class="hint">判定結果と処方がここに表示されます。</p>' + bars;
  } else {
    var combo = sec && sc[sec] > 0 && sc[sec] >= sc[top] * 0.6;
    var key = [top, sec].sort().join("+");
    var r = m.recommend(top, hasTag);
    var ids = formulaIds(r.rx).filter(function(f){ return FX[f]; });
    html = '<div class="hint">最も考えられる証</div>' +
      '<div class="sh-big" style="color:' + T[top].color + '">' + (T[top].no ? T[top].no + " " : "") + T[top].name +
      (combo ? '<span style="color:' + T[sec].color + '"> ＋ ' + (T[sec].no || T[sec].name) + "</span>" : "") + "</div>" +
      '<div class="sh-rxline">' + linkHTML(r.rx) + "</div>" +
      '<ul class="sh-why">' + r.why.map(function(w){ return "<li>" + w + "</li>"; }).join("") + "</ul>" +
      (combo && m.combo[key] ? '<div class="addon combo"><b>併存</b>：' + linkHTML(m.combo[key]) + "</div>" : "") +
      (ids.length ? '<div class="sh-row"><button type="button" class="sh-btn" data-chk="' + esc(ids.join("|")) + '">' +
        esc(ids.map(function(f){ return FX[f].name; }).join("・")) + " を併用チェックへ ›</button></div>" : "") +
      '<div style="margin-top:12px">' + bars + "</div>";
    s.cur = top; s.curPt = top;
  }
  if (!normal) html += linkHTML(m.addons(hasTag, sc[top] ? top : null));
  html += hfLine(html);
  $("#shRes").style.borderLeftColor = !normal && sc[top] ? T[top].color : "var(--ink)";
  $("#shRes").innerHTML = html;
  $("#shRedMsg").innerHTML = (s.red.size ? '<div class="alert">⚠ 該当あり：' + m.redMsg(s.red) + "</div>" : "") + (m.redNote || "");
  renderDetail(); renderPt();
}

/* 抑肝散の心不全（院長決定 2026-10-29）：判定・比較表に抑肝散の名前があれば、方剤詳細と同じ注意を1行出す（文言は data.js） */
function hfLine(html){
  var text = String(html).replace(/<[^>]*>/g, "");
  return SHOU_YOKUKAN_RE.test(text) && text.indexOf("抑肝散：心不全") === -1 ? '<div class="addon sh-hf"><b>注意</b>　' + SHOU_YOKUKAN_HF + "</div>" : "";
}

/* ---------- 方剤詳細 ---------- */
function herbChips(n){
  var id = idOf(n), f = id && FX[id];
  if (f) return f.herbs.map(function(h){ return '<span class="sh-herb' + (KEYS7.indexOf(h.canon) !== -1 ? " k" : "") + '">' + esc(h.raw) + "</span>"; }).join("");
  if (SHOU_EXTRA[n]) return SHOU_EXTRA[n].h.split("・").map(function(h){ return '<span class="sh-herb">' + esc(h) + "</span>"; }).join("");
  return '<span class="todo">構成 要確認</span>';
}
function selBtn(n){
  var id = idOf(n); if (!id || !FX[id]) return "";
  var on = SELECTED.has(id);
  return '<button type="button" class="sh-sel' + (on ? " on" : "") + '" data-sel="' + esc(id) + '" aria-pressed="' + on + '">' + (on ? "✓ 併用チェックに入れた" : "＋ 併用チェックに入れる") + "</button>";
}
function seg(el, sel, fn){
  var T = M().types, ks = KEYS();
  el.style.gridTemplateColumns = "repeat(" + ks.length + ",1fr)";
  el.innerHTML = ks.map(function(k){ return '<button type="button" data-k="' + k + '" class="' + (k === sel ? "on" : "") + '" style="--c:' + T[k].color + '">' + T[k].seg + "</button>"; }).join("");
  Array.prototype.forEach.call(el.querySelectorAll("button"), function(b){ b.onclick = function(){ fn(b.dataset.k); }; });
}
/* 本文の対象の方剤（所見は保存しない）。
   判定が当てはまるとき（所見がある・この証が判定の1位・この証の点が0でない・recommend が所見なしのときと違う処方を返す＝既定の else 側でない）は、
   recommend が返す処方（「判定で推奨」）。当てはまらないとき（所見なしを含む）は、その証の対応処方の1剤目（「主の処方」）だけ */
function recNow(k){
  var m = M(), sc = scores().sc, main1 = formulaIds(m.rx[k].main).slice(0, 1);
  if (!S().on.size) return {ids: main1, why: "所見なし"};
  if (isNormal()) return {ids: main1, why: "正常変異の可能性。判定では処方を出さない"};
  var top = KEYS().slice().sort(function(a, b){ return sc[b] - sc[a]; })[0];
  if (k !== top) return {ids: main1, why: "判定の1位ではない"};
  if (!sc[k]) return {ids: main1, why: "この証の点が0"};
  var now = m.recommend(k, hasTag).rx, none = m.recommend(k, function(){ return 0; }).rx;
  if (now === none) return {ids: main1, why: "所見が処方の分かれ目に当たらない"};
  return {ids: formulaIds(now), rec: true};
}
/* 注意：その証の集合（chui-sets.js）を、本文の対象の方剤の文（本文）とほかの方剤の文（折りたたみ。開閉は保存しない）に分ける。
   本文の生薬についての文は生薬ごとに1行にまとめ（chuiHerbLines）、元の文は折りたたみに残す。9.6 の定型文（teikei）は折りたたみだけ。テーマの注意は本文 */
function cautionHTML(k){
  var r = M().rx[k], n = recNow(k), x = chuiSplit(SHOU_CHUI[mod + "/" + k] || [], n.ids), hb = chuiHerbLines(x.body, n.ids);
  var li = function(a){ return "<li>" + a + "</li>"; };
  var names = n.ids.map(function(id){ return linkify(FX[id] ? FX[id].name : id); }).join("・");
  var cnt = hb.merged.length + x.teikei.length + x.fold.length;
  var sub = function(label, list){ return list.length ? '<div class="sh-sublabel">' + label + "（" + list.length + "件）</div>" + '<ul class="tight">' + list.map(function(e){ return li(chuiItem(e)); }).join("") + "</ul>" : ""; };
  return '<p class="hint sh-chui-for">' + (n.rec ? "判定で推奨：" : "主の処方：") + names + (n.rec ? "" : "（" + n.why + "）") + " の注意</p>" +
    (hb.lines.length + hb.rest.length + r.caution.length ? '<ul class="tight">' + hb.lines.map(li).join("") + hb.rest.map(function(e){ return li(chuiItem(e)); }).join("") + r.caution.map(li).join("") + "</ul>"
      : '<p class="hint">この処方についての注意文は、この証の一覧にありません（添付文書で確認）。ほかの方剤の注意は下の折りたたみに。</p>') +
    (cnt ? '<details class="sh-chui-alt"><summary>' + (hb.merged.length + x.teikei.length ? "元の文・定型文とほかの方剤の注意" : "ほかの方剤の注意") + "（" + cnt + "件）</summary>" +
      sub("生薬ごとにまとめた行の元の文・同じ内容の文", hb.merged) + sub("授乳婦の定型文（添付文書 9.6）", x.teikei) + sub("ほかの方剤の注意", x.fold) + "</details>" : "");
}
function renderDetail(){
  var s = S(), T = M().types;
  seg($("#shSeg"), s.cur, function(k){ s.cur = k; renderDetail(); });
  var r = M().rx[s.cur], c = T[s.cur].color;
  var maker = function(n){ var id = idOf(n); return id && FX[id] && FX[id].maker && FX[id].maker !== "ツムラ" ? '<span class="ref">構成は' + esc(FX[id].maker) + "の製剤</span>" : ""; };
  $("#shDetail").innerHTML =
    '<div class="sh-card" style="border-top:5px solid ' + c + '"><h3 style="color:' + c + '">' + (T[s.cur].no ? T[s.cur].no + " " : "") + T[s.cur].name + "</h3>" +
    "<dl><dt>病態</dt><dd>" + r.path + "</dd><dt>症状の特徴</dt><dd>" + r.feat + "</dd><dt>舌・脈</dt><dd>" + r.tongue + "</dd></dl></div>" +
    '<div class="sh-card"><div class="hint">対応処方</div><div class="sh-rxline" style="color:' + c + '">' + linkHTML(r.main) + "</div>" +
    r.groups.map(function(g){
      return '<div class="sh-sublabel">' + g[0] + "</div>" + g[1].map(function(n){
        var id = idOf(n);
        return '<div class="sh-fm"><div class="sh-fmh"><b>' + (id ? linkify(n) : esc(n)) + "</b>" + maker(n) + selBtn(n) + "</div>" +
          "<div>" + herbChips(n) + '</div><div class="hint">' + (SHOU_D[n] || "") + "</div></div>";
      }).join("");
    }).join("") + "</div>" +
    (r.tcm ? '<div class="sh-card sh-kin"><h3>中医の代表方 → エキス剤</h3><table class="kv">' + r.tcm.map(function(t){ return "<tr><td>" + t[0] + "</td><td>" + linkHTML(t[1]) + "</td></tr>"; }).join("") + "</table></div>" : "") +
    (r.check ? '<div class="sh-card sh-kin"><h3>並行して確認</h3><p style="margin:0">' + r.check + "</p></div>" : "") +
    (r.alt.length ? '<div class="sh-card"><h3>代替・鑑別</h3><ul class="tight">' + r.alt.map(function(a){ return "<li>" + linkHTML(a) + "</li>"; }).join("") + "</ul></div>" : "") +
    '<div class="sh-card sh-caution"><h3>注意</h3>' + cautionHTML(s.cur) +
    '<p class="hint">赤い生薬＝重複・副作用に注意。構成は PMDA 添付文書の組成（ツムラ。ツムラに無い方剤は他社）から。<br>注意文は各製剤の PMDA 添付文書（ツムラ。多くは2023年12月改訂 第1版、葛根湯は2026年8月改訂 第2版）の使用上の注意・用法に合わせた。「臨床上の工夫（分類：院長）」の札の行は添付文書に無い院長の工夫。' +
      '大腸メラノーシス：Zhang R, et al. Front Pharmacol 2023;14:1160480／富田ほか. medicina 2016;53(9):1374-1376。</p>' +
    '<div class="sh-row"><a class="sh-btn pri" href="#/fuku/check">併用チェックへ ›<small>' + (SELECTED.size ? SELECTED.size + "処方を選択中" : "") + "</small></a></div></div>";
}

/* ---------- 患者説明 ---------- */
function renderPt(){
  var s = S(), T = M().types;
  seg($("#shSeg2"), s.curPt, function(k){ s.curPt = k; renderPt(); });
  var p = M().pt[s.curPt];
  $("#shPt").innerHTML = '<div class="sh-card"><h3 style="color:' + T[s.curPt].color + ';font-size:1.25rem">' + p.t + '</h3><div class="sh-pt">' + p.b + "</div></div>";
}

/* ---------- 比較表 ---------- */
function buildCmp(){
  var m = M(), T = m.types;
  $("#shCmpTitle").textContent = m.cmpTitle;
  $("#shCmp").innerHTML = "<tr><th>証</th><th>病態</th><th>症状の特徴</th><th>対応処方</th></tr>" +
    KEYS().map(function(k){
      return '<tr><td class="tname" style="color:' + T[k].color + '">' + (T[k].no ? T[k].no + "<br>" : "") + T[k].name + "</td><td>" + m.rx[k].path + "</td><td>" + m.rx[k].feat +
        "</td><td><b>" + linkHTML(m.rx[k].main.replace(/／/g, "<br>")) + "</b></td></tr>";
    }).join("");
  $("#shCmpExtra").innerHTML = linkHTML(m.cmpExtra) + hfLine($("#shCmp").innerHTML + (m.cmpExtra || ""));
}

function buildAll(){
  built = mod;
  $("#appsub").textContent = M().sub;
  markTopic(); buildFindings(); buildCmp(); render();
}

/* 印刷で折りたたみを開くのは chui.js（全タブ共通） */

/* ---------- 操作 ---------- */
$("#shReset").addEventListener("click", function(){ S().on.clear(); S().red.clear(); buildFindings(); render(); });
$("#shToDetail").addEventListener("click", function(){ window.scrollTo(0, 0); ROUTER.replace(SHOU.hashFor("rx")); });
/* 「併用チェックに入れる」：選択を切り替えるだけ（画面は移らない）。「…を併用チェックへ」：入れてから併用チェックへ（履歴を積む） */
$("#m-shou").addEventListener("click", function(ev){
  var b = ev.target.closest("[data-sel]");
  if (b){
    var id = b.dataset.sel;
    if (SELECTED.has(id)) SELECTED.delete(id); else SELECTED.add(id);
    renderDetail();
    return;
  }
  var c = ev.target.closest("[data-chk]");
  if (c){
    c.dataset.chk.split("|").forEach(function(id){ SELECTED.add(id); });
    location.hash = "#/fuku/check";
  }
});

var SHOU = subtabModule("shou", {
  title: "証ナビ",
  sub: M().sub,
  subs: [["dx", "判定"], ["cmp", "比較表"], ["rx", "方剤詳細"], ["pt", "患者説明"]],
  fit: true,
  top: true,
  path: function(){ return mod; },
  onPath: function(parts){
    if (!parts.length || !MODS[parts[0]]) return false;
    if (parts[0] !== mod){ mod = parts[0]; store.set("shou", "topic", mod); }
    return true;
  },
  onShow: function(t){
    if (built !== mod) buildAll();
    else {
      $("#appsub").textContent = M().sub;
      /* 原典や併用チェックから戻ったとき：選択の印だけ描き直す（所見・位置はそのまま） */
      if (t === "rx") renderDetail();
    }
  }
});
})();
