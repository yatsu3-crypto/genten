/* ===== 舌診モジュール（公開版） =====
   - 判定（所見→病態の重み・舌質と舌苔の組み合わせ）・所見の一覧・舌診の要点は書籍由来なので手元版（modules-local/zesshin/）だけ。
     公開版は「判定は手元版のみ」の案内と模式図、病態ごとの治法・参考処方の一覧を出す。
   - 治法・参考処方はアプリ側の補足（書籍外）。札「参考処方・書籍外」を付ける。方剤名は linkify で原典へ。
   - 保存するのは画面の状態（サブタブ）だけ：genten.zesshin.tab.v1（subtabModule が保存）。
     旧 "zesshin.tab" は新しいキーが空のときだけ写す（このタブにあるものだけ）。旧キーは消さない。所見の旧キー zesshin.v1 は読まない。 */
(function(){
var D = ZESSHIN_DATA, SYN = D.SYN, NO_EXT = D.NO_EXT;
var SUBS = ["judge", "byotai"];

(function(){
  if (store.get("zesshin", "tab")) return;
  var t = null;
  try { t = localStorage.getItem("zesshin.tab"); } catch (e){}
  if (SUBS.indexOf(t) !== -1) store.set("zesshin", "tab", t);
})();

function rxHTML(f){
  var h = linkify(f);
  NO_EXT.forEach(function(n){ h = h.split(n).join(n + '<span class="unreg">エキス剤なし／一般用</span>'); });
  return h;
}

document.getElementById("zsSvg").innerHTML = zsTongueSVG(zsBlank());

document.getElementById("zsByotai").innerHTML = Object.keys(SYN).map(function(id){
  var s = SYN[id];
  var shared = typeof BYOTAI !== "undefined" && BYOTAI[id] === s;
  return '<div class="zs-c"><div class="hd"><span class="nm">' + esc(s.n) + '</span>' +
    (shared ? '<span class="zs-tag">脈診と共通</span>' : '') + '</div>' +
    '<div class="zs-rx">' + (s.rx ? '<b>' + esc(s.rx) + '</b>　' : '') + (s.f ? rxHTML(s.f) : '') +
    '<span class="ext">参考処方・書籍外</span></div></div>';
}).join("");

subtabModule("zesshin", {
  title: "舌診ナビ",
  sub: "舌質と舌苔から病態を考える",
  subs: [["judge", "判定"], ["byotai", "病態と処方"]],
  fit: true,
  top: true
});
})();
