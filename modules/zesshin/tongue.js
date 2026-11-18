/* ===== 舌診：舌の模式図（公開版・手元版で同じ。modules-local/zesshin/tongue.js も同じ中身にする） =====
   旧 舌診ナビ（zesshin-iphone.html）の drawTongue を、所見 S を受け取って SVG の中身を返す形にしたもの。描き方は変えていない。
   色・形は目安で、文は持たない。所見 S は呼び出し側がメモリの中だけで持つ（保存しない）。 */
var ZS_TCOL = {淡白:"#efc9c3",淡紅:"#e79a96",紅:"#de5f5a",紅絳:"#b8333c",紫:"#9a4a72",淡紫:"#a98aa6",青:"#7f8aa6"};
var ZS_COATC = {白:"#f4f1ea",淡黄:"#efe0a6",黄:"#e2c25c",焦黄:"#b98a2e",白底泛黄:"#f1e7bf",灰:"#a9a6a0",黒:"#4a4440",緑:"#7f9a6e",霉醤:"#8a4a3a"};
function zsBlank(){
  return {shin:null,color:null,local:[],tex:null,size:null,marks:[],act:null,amt:null,tcol:null,jun:null,fuji:null,dist:null,haku:null,kon:null};
}
function zsIs(S){
  return function(k){
    var v = Array.prototype.slice.call(arguments, 1), cur = S[k];
    if (Array.isArray(cur)) return v.some(function(x){ return cur.indexOf(x) !== -1; });
    return v.indexOf(cur) !== -1;
  };
}
function zsTongueSVG(S){
  var is = zsIs(S);
  var base = ZS_TCOL[S.color] || ZS_TCOL["淡紅"];
  var fat = is("size","胖大","腫脹"), thin = is("size","痩薄");
  var w = fat ? 84 : thin ? 60 : 72;
  var cx = 100, top = 20, bot = fat ? 212 : thin ? 206 : 208;
  var path = `M${cx-w*0.78},${top} Q${cx},${top-10} ${cx+w*0.78},${top} C${cx+w*1.05},${top+20} ${cx+w+4},${top+80} ${cx+w*0.92},${bot-70} C${cx+w*0.8},${bot-25} ${cx+w*0.35},${bot} ${cx},${bot} C${cx-w*0.35},${bot} ${cx-w*0.8},${bot-25} ${cx-w*0.92},${bot-70} C${cx-w-4},${top+80} ${cx-w*1.05},${top+20} ${cx-w*0.78},${top} Z`;
  var s = `<defs><clipPath id="zs-tc"><path d="${path}"/></clipPath>
  <radialGradient id="zs-tg" cx="50%" cy="55%" r="65%"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${base}" stop-opacity=".82"/></radialGradient></defs>`;
  s += `<path d="${path}" fill="url(#zs-tg)" stroke="rgba(80,40,30,.35)" stroke-width="1.2"/>`;
  s += `<g clip-path="url(#zs-tc)">`;
  if (is("local","舌辺青")) s += `<path d="${path}" fill="none" stroke="#6f7fa3" stroke-width="16" opacity=".6"/>`;
  if (is("local","舌尖紅")) s += `<ellipse cx="${cx}" cy="${bot-12}" rx="${w*0.55}" ry="20" fill="#d23d3d" opacity=".55"/>`;
  var noC = is("amt","無苔") || is("marks","光滑");
  if (!noC){
    var cc = ZS_COATC[S.tcol] || ZS_COATC["白"];
    var op = is("amt","厚") ? 0.88 : is("amt","少苔") ? 0.35 : 0.55;
    var rx = w*0.62, ry = 70, cy = 95;
    if (is("dist","満布")){ rx = w*0.9; ry = 95; cy = 105; }
    if (is("dist","偏外")){ cy = 150; ry = 45; }
    if (is("dist","偏内") || is("dist","偏中")){ cy = 70; ry = 50; }
    if (is("dist","偏左右")){ rx = w*0.45; }
    var cxx = is("dist","偏左右") ? cx - w*0.35 : cx;
    s += `<filter id="zs-rough"><feTurbulence type="fractalNoise" baseFrequency="${is("fuji","腐") ? 0.35 : 0.9}" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.5"/><feComposite in="SourceGraphic" operator="in"/></filter>`;
    s += `<ellipse cx="${cxx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${cc}" opacity="${op}" ${is("fuji","腐") || is("jun","糙") ? 'filter="url(#zs-rough)"' : ''}/>`;
    if (is("fuji","膩","粘膩","垢膩")) s += `<ellipse cx="${cxx}" cy="${cy}" rx="${rx*0.9}" ry="${ry*0.9}" fill="${cc}" opacity=".45"/>`;
    if (is("dist","中根少苔")) s += `<ellipse cx="${cx}" cy="85" rx="${w*0.35}" ry="45" fill="${base}" opacity=".95"/>`;
    if (is("haku","花剥")){ [[-20,80,14],[18,110,11],[-6,135,9],[25,70,8]].forEach(function(p){ s += `<circle cx="${cx+p[0]}" cy="${p[1]}" r="${p[2]}" fill="${base}" stroke="rgba(255,255,255,.5)" stroke-width="1"/>`; }); }
    if (is("haku","地図")) s += `<path d="M${cx-30},70 q15,-12 30,0 t30,6 q-6,22 -24,24 t-30,-6 z" fill="${base}" stroke="#fff" stroke-width="2.5" opacity=".95"/>`;
    if (is("jun","滑")) s += `<ellipse cx="${cx-18}" cy="80" rx="16" ry="7" fill="#fff" opacity=".55"/><ellipse cx="${cx+20}" cy="120" rx="10" ry="5" fill="#fff" opacity=".45"/>`;
  } else if (is("marks","光滑")){
    s += `<ellipse cx="${cx-14}" cy="90" rx="22" ry="12" fill="#fff" opacity=".35"/><ellipse cx="${cx+18}" cy="125" rx="14" ry="7" fill="#fff" opacity=".3"/>`;
  }
  if (is("marks","裂紋")) s += `<path d="M${cx},40 L${cx},160 M${cx},80 l-22,14 M${cx},105 l24,12 M${cx},130 l-18,10 M${cx-30},60 l10,14" stroke="rgba(90,30,30,.55)" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  if (is("marks","芒刺")) for (var i = 0; i < 26; i++){ s += `<circle cx="${cx-30+((i*37)%60)}" cy="${70+((i*53)%70)}" r="1.8" fill="#8c1f1f"/>`; }
  if (is("marks","紅点")) for (var j = 0; j < 22; j++){ var ang = (j/22)*Math.PI; s += `<circle cx="${cx+Math.cos(ang)*w*0.75}" cy="${bot-30-Math.sin(ang)*30-((j*13)%18)}" r="2.6" fill="#e0302f"/>`; }
  if (is("marks","瘀点瘀斑")) s += `<circle cx="${cx-w+18}" cy="120" r="5" fill="#4b2a4a"/><circle cx="${cx-w+22}" cy="140" r="3.5" fill="#4b2a4a"/><ellipse cx="${cx+w-20}" cy="105" rx="8" ry="5" fill="#4b2a4a" opacity=".85"/>`;
  s += `</g>`;
  if (is("marks","歯痕")) for (var k = 0; k < 6; k++){ var y = 55 + k*20, dx = [2,3,3,4,7,12][k]; s += `<circle cx="${cx-w-1+dx}" cy="${y}" r="5.5" fill="var(--card)" stroke="rgba(80,40,30,.25)"/><circle cx="${cx+w+1-dx}" cy="${y}" r="5.5" fill="var(--card)" stroke="rgba(80,40,30,.25)"/>`; }
  return s;
}
