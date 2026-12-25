/* ===== 証ナビの方剤詳細 → 先人の語録へのリンク（2026-12-25 院長決定：リンクだけ。判定・点数には使わない） =====
   方剤詳細（#shDetail）が描き直されるたびに、語録のある方剤の見出しに「語録」のリンクを足す。shou.js・data.js は変えない。 */
(function(){
  var box = document.getElementById("shDetail");
  if (!box) return;
  function add(){
    Array.prototype.forEach.call(box.querySelectorAll(".sh-fmh"), function(h){
      var a = h.querySelector("b a.fx");
      if (!a || h.querySelector(".gr-link")) return;
      var id = decodeURIComponent(a.getAttribute("href").replace("#/genten/", ""));
      if (!GOROKU.has(id)) return;
      var l = document.createElement("a");
      l.className = "gr-link"; l.href = GOROKU.href(id); l.textContent = "語録";
      l.setAttribute("aria-label", a.textContent + "の先人の語録");
      h.insertBefore(l, h.querySelector("b").nextSibling);
    });
  }
  new MutationObserver(add).observe(box, {childList: true, subtree: true});
  add();
})();
