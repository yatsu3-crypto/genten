/* ===== 舌診モジュール（公開版） =====
   - 判定の計算（条件・重み・組み合わせ・寒熱／虚実／病位／津液の振り分け）は手元版（modules-local/zesshin/zesshin.js）と同じ。
   - 文は data.js（zesshin_public.py が作る）だけを使う：古典の翻刻と中医診断学の一般的知識からの書き直し。
     古典に根拠のあるものは出典の札、一般的知識で書いたものは札「中医診断学の一般的知識（院長確認待ち）」。
     古典の読みが今の読みと違うものは、出典つきの注記として並べる。
   - 手元版との違い：書籍由来の判定の文・総合判断の文・所見一覧・舌診の要点・ページ番号・注意の札の文は無い。
     注意の札は、危険な所見の判定の文（R1・R10・R38・R57・R60・R61・R82 にあたるもの）を札として出す。
   - 所見はメモリの中だけ（保存しない）。画面の状態（サブタブ）は genten.zesshin.tab.v1（subtabModule が保存）。
     旧 "zesshin.tab" は新しいキーが空のときだけ写す（このタブにあるものだけ）。旧キーは消さない。所見の旧キー zesshin.v1 は読まない。 */
(function(){
var D = ZESSHIN_DATA, GROUPS = D.GROUPS, MULTI = D.MULTI, SYN = D.SYN, NO_EXT = D.NO_EXT;
var SUBS = ["judge", "byotai"];
var ALERT_IDS = ["R1", "R10", "R38", "R57", "R60", "R61", "R82"];

(function(){
  if (store.get("zesshin", "tab")) return;
  var t = null;
  try { t = localStorage.getItem("zesshin.tab"); } catch (e){}
  if (SUBS.indexOf(t) !== -1) store.set("zesshin", "tab", t);
})();

function rxHTML(f){
  var h = linkify(byotaiZesshin(f));
  NO_EXT.forEach(function(n){ h = h.split(n).join(n + '<span class="unreg">エキス剤なし／一般用</span>'); });
  return h;
}
/* 出典・一般的知識の札と、古典の読みの注記 */
function tagsHTML(x){
  let h = "";
  if (x.s && x.s.length) h += `<span class="zs-src">出典：${x.s.map(esc).join("、")}</span>`;
  if (x.g) h += `<span class="zs-gen">${esc(x.g)}</span>`;
  if (x.note) h += `<span class="zs-note">注記（古典の読み）：${esc(x.note)}</span>`;
  return h;
}

var S = zsBlank();
var el = function(id){ return document.getElementById(id); };
var is = function(){ return zsIs(S).apply(null, arguments); };
const RED = () => is("color","紅","紅絳"), YEL = () => is("tcol","淡黄","黄","焦黄"), WET = () => is("jun","潤","滑"),
      DRY = () => is("jun","燥","糙"), FEW = () => is("amt","少苔","無苔") || is("marks","光滑");
const R = D.rules(is, RED, YEL, WET, DRY, FEW);
const COMBOS = D.combos(is, RED, YEL, WET, DRY, FEW);

/* ===== 入力UI（手元版と同じ） ===== */
function renderInputs(){
  let h = "";
  for (const g of GROUPS){
    if (g.sec){ h += `<div class="zs-sec">${g.sec}</div>`; continue; }
    h += `<div class="zs-grp"><div class="lab">${g.lab}</div><div class="zs-chips">`;
    for (const [v, s] of g.opts){
      const on = g.multi ? S[g.k].includes(v) : S[g.k] === v;
      h += `<button type="button" class="zs-chip" data-k="${g.k}" data-v="${v}" aria-pressed="${on}">${v}${s ? `<small>${s}</small>` : ""}</button>`;
    }
    h += `</div></div>`;
  }
  el("zsInputs").innerHTML = h;
  el("zsExnote").textContent = S._ex ? "例の所見を入れてあります" : "";
}
el("zsInputs").addEventListener("click", e => {
  const b = e.target.closest("button[data-k]"); if (!b) return;
  const k = b.dataset.k, v = b.dataset.v;
  if (MULTI.includes(k)) S[k] = S[k].includes(v) ? S[k].filter(x => x !== v) : [...S[k], v];
  else S[k] = S[k] === v ? null : v;
  if (k === "amt" && v === "無苔" && S.amt === "無苔"){ S.tcol = null; S.fuji = null; }
  S._ex = false; renderAll();
});
el("zsReset").onclick = () => { S = zsBlank(); renderAll(); };
el("zsExample").onclick = () => { S = Object.assign(zsBlank(), JSON.parse(JSON.stringify(D.EXAMPLE)), {_ex:true}); renderAll(); };

/* ===== 判定（計算は手元版と同じ） ===== */
function judge(){
  const score = {}, why = {}, fired = [];
  const add = (obj, x) => { for (const [id, w] of Object.entries(obj)){ score[id] = (score[id] || 0) + w; (why[id] = why[id] || []).push(x); } };
  for (const [t, obj, x] of R) if (t()){ add(obj, x); fired.push(x); }
  const combos = COMBOS.filter(c => c.t());
  for (const c of combos) add(c.add, Object.assign({}, c.x, {t: c.nm + "：" + c.x.t}));
  /* 公開版だけの点の上書き（data.js の adjust。院長決定 2026-12-22。手元版には無い） */
  if (D.adjust) D.adjust(score, why, is, RED, YEL, WET, DRY, FEW);
  const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
  return {score, why, ranked, combos, fired};
}
function selected(){
  const out = [];
  for (const g of GROUPS){ if (g.sec) continue; const v = S[g.k]; if (Array.isArray(v)) out.push(...v); else if (v) out.push(v + (g.k === "tcol" ? "苔" : g.k === "color" ? "舌" : "")); }
  return out;
}
function hakko(){
  const hot = RED() || YEL() || is("marks","芒刺","紅点") || is("local","舌尖紅") || (is("color","紫") && DRY());
  const cold = is("color","淡白","青","淡紫") || is("jun","滑");
  const kn = hot && cold ? "錯雑？" : hot ? "熱" : cold ? "寒" : "—";
  const jit = is("tex","老") || is("amt","厚") || is("fuji","膩","粘膩","垢膩","腐") || is("size","腫脹") || is("act","強硬");
  const kyo = is("tex","嫩") || is("size","痩薄") || FEW() || is("haku","花剥","地図") || is("act","痿軟") || is("shin","無神");
  const kj = jit && kyo ? "虚実挟雑" : jit ? "実" : kyo ? "虚" : "—";
  const ib = is("amt","薄") ? "浅（表）" : is("amt","厚") ? "深（裏）" : FEW() ? "正気損傷" : "—";
  const tsu = is("jun","滑") ? "過剰" : DRY() ? "不足" : is("jun","潤") ? "適度" : "—";
  return {kn, kj, ib, tsu};
}
/* 証ナビの「裂紋舌」へのリンク（2026-12-22）。裂紋を選んだときだけ出す。データ（data.js）は変えず、画面側で付ける */
function shouLink(){
  return is("marks","裂紋") ? `<div class="zs-panel"><a class="zs-shou" href="#/shou/retsumon/dx">証ナビ「裂紋舌」へ（先に確認する病気・5つの型と処方） ›</a></div>` : "";
}
function renderResult(){
  const out = el("zsResult");
  const {why, ranked, combos, fired} = judge(); const sel = selected();
  if (!sel.length){ out.innerHTML = `<div class="zs-panel zs-muted">上の所見をタップすると、病態の候補が出ます。たとえば「淡白」「胖大」「歯痕」「滑」で、冷えと水の停滞が上がります。</div>`; return; }
  const hk = hakko();
  let h = `<h2>判定</h2><div class="zs-panel" style="display:grid;gap:10px"><div class="zs-summary">${sel.map(p => `<span class="zs-tag r">${esc(p)}</span>`).join("")}</div>
  <div class="zs-hakko4"><div class="zs-hk"><div class="t">寒熱</div><div class="v">${hk.kn}</div></div><div class="zs-hk"><div class="t">虚実</div><div class="v${hk.kj.length > 2 ? " sm" : ""}">${hk.kj}</div></div><div class="zs-hk"><div class="t">病位</div><div class="v sm">${hk.ib}</div></div><div class="zs-hk"><div class="t">津液</div><div class="v">${hk.tsu}</div></div></div></div>`;
  for (const x of fired) if (ALERT_IDS.includes(x.id)) h += `<div class="zs-alert">${esc(x.t)}</div>`;
  h += shouLink();
  if (combos.length){
    h += `<h2>舌質と舌苔の組み合わせ</h2>`;
    for (const c of combos) h += `<div class="zs-combo"><div class="nm">${esc(c.nm)}</div><p style="margin:4px 0">${esc(c.x.t)}</p><div class="zs-tags">${tagsHTML(c.x)}</div></div>`;
  }
  if (ranked.length){
    const max = ranked[0][1];
    h += `<h2>考えられる病態</h2><div class="zs-cand">`;
    ranked.slice(0, 6).forEach(([id, sc], i) => {
      const s = SYN[id];
      h += `<div class="zs-c ${i === 0 ? "top" : ""}"><div class="hd"><span class="nm">${esc(s.n)}</span><span class="sc">${sc}点</span></div>
      <div class="zs-bar"><i style="width:${Math.round(sc / max * 100)}%"></i></div>
      <ul class="zs-why">${why[id].map(x => `<li>${esc(x.t)}<div class="zs-tags">${tagsHTML(x)}</div></li>`).join("")}</ul>
      <div class="zs-rx"><b>${esc(s.rx)}</b>　${rxHTML(s.f)}<span class="ext">参考処方・書籍外</span></div></div>`;
    });
    h += `</div>`;
    const miss = []; if (!S.color) miss.push("舌色"); if (!S.amt) miss.push("苔の厚薄"); if (!S.tcol && S.amt !== "無苔") miss.push("苔色"); if (!S.jun) miss.push("潤燥");
    if (miss.length) h += `<p class="zs-muted">まだ選んでいない基本所見：${miss.join("、")}。加えると候補が絞れます。</p>`;
  }
  h += `<p class="zs-muted">舌だけからの候補です。最終判断は脈・問診など、ほかの診察と合わせて行ってください。</p>`;
  out.innerHTML = h;
}

/* ===== 模式図と横の要約 ===== */
function drawTongue(){
  el("zsSvg").innerHTML = zsTongueSVG(S);
  const parts = [["舌質", [S.color && S.color + "舌", S.tex, S.size, ...S.marks, ...S.local, S.act, S.shin].filter(Boolean).join("・") || "—"],
                 ["舌苔", [S.amt, S.tcol && S.tcol + "苔", S.jun, S.fuji, S.dist, S.haku, S.kon].filter(Boolean).join("・") || "—"]];
  el("zsSide").innerHTML = parts.map(([a, b]) => `<div><span class="k">${a}</span><span>${esc(b)}</span></div>`).join("");
}

/* ===== カルテ用コピー（クリップボードへ。保存はしない） ===== */
function chartText(){
  const {ranked, combos} = judge(); const hk = hakko();
  const q = [S.color && S.color + "舌", S.tex, S.size, ...S.marks, ...S.local, S.act].filter(Boolean).join("・") || "—";
  const t = [S.amt, S.tcol && S.tcol + "苔", S.jun, S.fuji, S.dist, S.haku, S.kon].filter(Boolean).join("・") || "—";
  let s = `舌：${q}／苔：${t}`;
  if (combos.length) s += `｜${combos.map(c => c.nm).join("・")}`;
  s += `｜寒熱:${hk.kn} 虚実:${hk.kj}`;
  if (ranked.length) s += `｜候補：${ranked.slice(0, 3).map(([id]) => SYN[id].n.replace(/（.*?）/, "")).join("、")}`;
  return s;
}
function toast(m){ const t = el("zsToast"); t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 1800); }
el("zsCopy").onclick = () => {
  const text = chartText();
  const fb = () => { let ta = el("zsCopytxt"); if (!ta){ ta = document.createElement("textarea"); ta.id = "zsCopytxt"; ta.rows = 3; el("zsResult").prepend(ta); } ta.value = text; ta.focus(); ta.select(); toast("選択しました。長押しでコピーしてください"); };
  try { navigator.clipboard.writeText(text).then(() => toast("コピーしました"), fb); } catch (e){ fb(); }
};

/* ===== 病態と処方 ===== */
el("zsByotai").innerHTML = Object.keys(SYN).map(id => {
  const s = SYN[id], c = typeof BYOTAI !== "undefined" ? BYOTAI[id] : null;
  const tag = c === s ? "脈診と共通" : (c && c.f === s.f ? "参考処方は脈診と共通" : "");
  return `<div class="zs-c"><div class="hd"><span class="nm">${esc(s.n)}</span>${tag ? `<span class="zs-tag">${tag}</span>` : ""}</div>` +
    `<div class="zs-rx">${s.rx ? `<b>${esc(s.rx)}</b>　` : ""}${s.f ? rxHTML(s.f) : ""}<span class="ext">参考処方・書籍外</span></div></div>`;
}).join("");

function renderAll(){ renderInputs(); drawTongue(); renderResult(); }
renderAll();

subtabModule("zesshin", {
  title: "舌診ナビ",
  sub: "舌質と舌苔から病態を考える",
  subs: [["judge", "判定"], ["byotai", "病態と処方"]],
  fit: true,
  top: true
});
})();
