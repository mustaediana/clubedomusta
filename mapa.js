/* Mapa das mesas do Musta, desenhado a partir da planta "Mapa de mesas — Musta" (mesas 01 a 43).
   Posições em unidades do desenho (745 x 1170). Para mudar quais mesas têm 2 lugares, use o painel
   da equipe (Ajustes > Mesas do salão) ou, sem banco, a lista MESAS_2 em config.js. */
(function(){
const T={1:[80,38],2:[154,38],3:[228,38],4:[477,38],5:[591,38],6:[504,214],7:[598,214],8:[347,262],9:[504,262],10:[347,310],11:[504,310]};
const CX=[191,347,504],RY=[372,437,501,567,633,699];
for(let r=0;r<6;r++)for(let c=0;c<3;c++)T[12+r*3+c]=[CX[c],RY[r]];
Object.assign(T,{30:[347,812],31:[504,812],32:[660,812],33:[347,889],34:[504,889],35:[660,889],36:[191,966],37:[347,966],38:[504,966],39:[660,966],40:[191,1043],41:[347,1043],42:[504,1043],43:[660,1043]});
const NUMS=Object.keys(T).map(Number);
const lado=y=>y<337?0:y<732?1:2;
function vizinhas(n){const[x,y]=T[n];return NUMS.filter(k=>{if(k===n)return false;const[a,b]=T[k];if(lado(b)!==lado(y))return false;
  const linha=Math.abs(b-y)<=8&&Math.abs(a-x)<=170,coluna=Math.abs(a-x)<=10&&Math.abs(b-y)<=70;
  if(y<80)return linha&&Math.abs(a-x)<=120;if(lado(y)===2)return linha;return coluna})}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function lugares(n,o){return (o.lugares&&o.lugares[n])||4}
function mesa(n,o){
  const[x,y]=T[n],cap=lugares(n,o),fora=o.fora&&o.fora.has(n),oc=o.ocupadas&&o.ocupadas.has(n),sel=o.sel&&o.sel.has(n);
  const w=cap<=2?42:cap>=6?98:64;
  let st='livre';if(sel)st='sel';else if(oc)st='oc';else if(o.fila&&o.verdes.has(n))st='verde';else if(fora)st='fora';else if((o.min&&cap<o.min)||(o.bloq&&o.bloq.has(n)))st='pq';
  const lab=o.fila?`Mesa ${n}, ${cap} lugares, ${st==='sel'?'escolhida':st==='oc'?'separada: '+o.ocupadas.get(n):st==='verde'?'liberada':'com cliente'}`:o.modo==='ajuste'?`Mesa ${n}, ${cap} lugares${fora?', fora da reserva':''}`:
    `Mesa ${n}, ${cap} lugares, ${st==='sel'?'escolhida':st==='oc'?(o.modo==='equipe'?'reservada para '+(o.ocupadas.get(n)||''):'já reservada'):st==='fora'?'não reservável':st==='pq'?'não serve para esse grupo':'livre'}`;
  const tap=o.modo!=='cliente'||st==='livre'||st==='sel';
  const fora_=n<=5,h=fora_?36:30;
  const ch=fora_?(cap<=2?`<rect x="${-w/2-9}" y="-11" width="6" height="22" rx="3"/><rect x="${w/2+3}" y="-11" width="6" height="22" rx="3"/>`
    :`<rect x="${-w/2-9}" y="-15" width="6" height="12" rx="3"/><rect x="${-w/2-9}" y="3" width="6" height="12" rx="3"/><rect x="${w/2+3}" y="-15" width="6" height="12" rx="3"/><rect x="${w/2+3}" y="3" width="6" height="12" rx="3"/>`)
    :n>=40?(cap>=6?[-42,-10,22].map(x=>`<rect x="${x}" y="${-h/2-7}" width="22" height="5" rx="2.5"/>`).join(''):`<rect x="-25" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="5" y="${-h/2-7}" width="20" height="5" rx="2.5"/>`):cap>=6?[-42,-10,22].map(x=>`<rect x="${x}" y="${-h/2-7}" width="22" height="5" rx="2.5"/><rect x="${x}" y="${h/2+2}" width="22" height="5" rx="2.5"/>`).join(''):(cap<=2?`<rect x="-10" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="-10" y="${h/2+2}" width="20" height="5" rx="2.5"/>`
    :`<rect x="-25" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="5" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="-25" y="${h/2+2}" width="20" height="5" rx="2.5"/><rect x="5" y="${h/2+2}" width="20" height="5" rx="2.5"/>`);
  const ex=st==='livre'&&o.viz?(o.viz.has(n)?' m-viz':' m-longe'):'';
  return `<g class="m m-${st}${ex}" data-n="${n}" transform="translate(${x} ${y})" ${tap?'role="button" tabindex="0"':'aria-disabled="true"'} aria-label="${esc(lab)}">
<rect class="hit" x="-70" y="-30" width="140" height="60" fill="transparent"/>
<g class="ch">${ch}</g><rect class="tb" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="9"/>
${cap>=6&&!fora_?`<path class="emenda" d="M${-w/2+24} ${-h/2+3}V${h/2-3}"/>`:''}<text class="nu" y="${fora_?10:9}">${String(n).padStart(2,'0')}</text>${st==='oc'&&o.modo==='cliente'?'<text class="rs" y="33">Reservada</text>':''}${st==='sel'?`<circle class="ok" cx="${w/2}" cy="${-h/2}" r="11"/><path class="okv" d="M${w/2-5} ${-h/2}l3.5 3.5 6-7"/>`:''}</g>`}
function svg(o){
  const plantas=[[156,124],[204,140],[246,124]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle class="vaso" r="13"/>${[0,51,103,154,206,257,309].map(r=>`<path class="fo2" transform="rotate(${r})" d="M0 0C6-8 6-22 0-30C-6-22-6-8 0 0Z"/>`).join('')}<circle class="fo3" r="4"/></g>`).join('');
const tabuas=[...Array(11)].map((_,i)=>`<path d="M${405+i*32} 84V186"/>`).join('');
  const sofa=[...Array(6)].map((_,i)=>`<rect class="almo" x="${148+i*95}" y="1078" width="89" height="62" rx="10"/>`).join('');
  const pedras=[...Array(18)].map((_,i)=>`<path d="M${(i*41)%745} 0v76"/>`).join('');
  return `<svg class="mapa-svg${o.girar?' gira':''}" viewBox="-4 -4 753 1178" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Mapa das mesas do Musta"><g${o.girar?' transform="rotate(180 372.5 585)"':''}>
<defs><pattern id="piso" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#E6E4DF"/><path d="M40 0H0V40" fill="none" stroke="#DCD9D2" stroke-width="1"/></pattern>
<pattern id="calc" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#E4DED2"/><path d="M28 0H0V28" fill="none" stroke="#D3CBBB" stroke-width="2"/></pattern>
<pattern id="coz" width="24" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="#E8E1D4"/><rect x="1" y="1" width="22" height="6" rx="1" fill="#C99A84"/><rect x="-11" y="9" width="22" height="6" rx="1" fill="#C0907A"/><rect x="13" y="9" width="22" height="6" rx="1" fill="#C0907A"/></pattern>
<pattern id="bloq" width="36" height="24" patternUnits="userSpaceOnUse"><rect width="36" height="24" fill="#CFCCC6"/><rect x="1.5" y="1.5" width="33" height="9" rx="2" fill="#D9D6D0"/><rect x="-16.5" y="13.5" width="33" height="9" rx="2" fill="#D6D3CC"/><rect x="19.5" y="13.5" width="33" height="9" rx="2" fill="#D6D3CC"/></pattern>
<pattern id="kids" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#FDF1C8"/><rect width="15" height="15" fill="#FBE59A"/><rect x="15" y="15" width="15" height="15" fill="#FBE59A"/></pattern></defs>
<rect class="chao" x="0" y="0" width="745" height="1170" rx="16"/>
<rect x="3" y="3" width="739" height="74" rx="13" fill="url(#calc)"/><text class="al sm2 cl" x="690" y="45">Calçada</text>
<rect class="cant" x="124" y="80" width="147" height="108" rx="4"/>${plantas}<text class="al bra" x="197" y="182">Canteiro</text>
<g class="palco"><rect x="405" y="80" width="337" height="108" rx="4"/><g class="tab">${tabuas}</g><g class="gi"><circle cx="573" cy="124" r="9" class="mic"/><path class="mic2" d="M573 133v18M561 151h24"/></g><text class="al bra" x="573" y="178">Palco</text></g>
<rect x="3" y="80" width="115" height="652" rx="4" fill="url(#coz)"/><rect x="12" y="384" width="97" height="44" rx="8" fill="#2B2420"/><text class="al coz" x="60.5" y="413">Cozinha</text>
<g class="bar"><rect x="609" y="250" width="133" height="482" rx="4"/><rect class="topo" x="609" y="250" width="26" height="482" rx="4"/><path d="M635 337H742M635 452H742M635 590H742"/><text x="688" y="299">Caixa</text><text x="688" y="400">Chopp</text><text x="688" y="527">Cerveja</text><text x="688" y="660">Drinks</text></g>
<rect x="118" y="734" width="600" height="433" fill="url(#bloq)"/><path class="varal" d="M130 846Q421 862 712 846M130 998Q421 1014 712 998"/><circle class="luz" cx="130" cy="846" r="3.5"/><circle class="luz" cx="130" cy="998" r="3.5"/><circle class="luz" cx="178" cy="851" r="3.5"/><circle class="luz" cx="178" cy="1003" r="3.5"/><circle class="luz" cx="226" cy="854" r="3.5"/><circle class="luz" cx="226" cy="1006" r="3.5"/><circle class="luz" cx="274" cy="857" r="3.5"/><circle class="luz" cx="274" cy="1009" r="3.5"/><circle class="luz" cx="322" cy="859" r="3.5"/><circle class="luz" cx="322" cy="1011" r="3.5"/><circle class="luz" cx="370" cy="861" r="3.5"/><circle class="luz" cx="370" cy="1013" r="3.5"/><circle class="luz" cx="418" cy="861" r="3.5"/><circle class="luz" cx="418" cy="1013" r="3.5"/><circle class="luz" cx="466" cy="861" r="3.5"/><circle class="luz" cx="466" cy="1013" r="3.5"/><circle class="luz" cx="514" cy="859" r="3.5"/><circle class="luz" cx="514" cy="1011" r="3.5"/><circle class="luz" cx="562" cy="857" r="3.5"/><circle class="luz" cx="562" cy="1009" r="3.5"/><circle class="luz" cx="610" cy="855" r="3.5"/><circle class="luz" cx="610" cy="1007" r="3.5"/><circle class="luz" cx="658" cy="851" r="3.5"/><circle class="luz" cx="658" cy="1003" r="3.5"/><circle class="luz" cx="706" cy="847" r="3.5"/><circle class="luz" cx="706" cy="999" r="3.5"/><rect class="jard" x="718" y="732" width="24" height="435" rx="2"/><ellipse class="esp" cx="725" cy="748" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="770" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="792" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="814" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="836" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="858" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="880" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="902" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="924" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="946" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="968" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="990" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="1012" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="1034" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="1056" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="1078" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="1100" rx="3.5" ry="11"/><ellipse class="esp" cx="735" cy="1122" rx="3.5" ry="11"/><ellipse class="esp" cx="725" cy="1144" rx="3.5" ry="11"/><path class="mureta" d="M118 337H609M3 732H742"/>
<rect class="ban" x="3" y="734" width="115" height="140" rx="4"/><g transform="translate(62 790)"><g class="ico gi"><circle cx="-14" cy="-14" r="6"/><path d="M-21-4h14l-2 22h-10z"/><circle cx="14" cy="-14" r="6"/><path d="M5-4h18l-5 12h-8z M10 8h8v10h-8z"/></g></g><text class="al" x="62" y="850">Banheiros</text>
<path class="corr" d="M62 940V884M52 896l10-12 10 12"/><text class="al sm2" x="62" y="928" dx="0"> </text>
<rect class="kid" x="3" y="950" width="113" height="217" rx="4" fill="url(#kids)"/><g class="kidb"><circle cx="40" cy="1010" r="11" fill="#E26D5A"/><circle cx="66" cy="1030" r="9" fill="#5C9BD1"/><circle cx="86" cy="1004" r="8" fill="#6BAA5E"/></g><text class="al" x="61" y="1078">Área kids</text>
<rect class="sofa" x="140" y="1064" width="578" height="103" rx="10"/><rect x="148" y="1144" width="562" height="5" rx="2.5" fill="#FDC51C"/>${sofa}<text class="al sofat" x="429" y="1117">Sofá</text>
<g class="ent"><rect x="303" y="-4" width="90" height="84" rx="6"/><path d="M309 6v32M309 6a32 32 0 0 1 32 32M387 6v32M387 6a32 32 0 0 0-32 32"/><text x="348" y="66">Entrada</text></g>
<path class="cir" d="M124 347V722M268 347V722M424 347V722M590 347V722"/>
${NUMS.map(n=>mesa(n,o)).join('')}
</g></svg>`}
const CSS=`.mapa{position:relative}.mapa-svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.mapa-svg .chao{fill:url(#piso);stroke:#141310;stroke-width:5}
.mapa-svg .al{font:600 20px Barlow,sans-serif;fill:#6E6350;text-anchor:middle}.mapa-svg .sm2{font-size:15px}.mapa-svg .cl{fill:#7d7566}
.mapa-svg .cant{fill:#D8D3C8;stroke:#BDB6A7;stroke-width:2}.mapa-svg .vaso{fill:#3A332D}.mapa-svg .fo1{fill:#8DB872}.mapa-svg .fo2{fill:#5E8F4A}.mapa-svg .fo3{fill:#3E6B2E}
.mapa-svg .bra{fill:#3E4A33;font-size:17px}
.mapa-svg .palco rect{fill:#D9B98A;stroke:#B8945F;stroke-width:2}.mapa-svg .palco .tab path{stroke:#C7A372;stroke-width:2}.mapa-svg .palco .bra{fill:#4A3820}.mapa-svg .mic{fill:#141310}.mapa-svg .mic2{stroke:#141310;stroke-width:3;fill:none;stroke-linecap:round}
.mapa-svg .coz{font:600 19px Barlow,sans-serif;fill:#F3E6D3;letter-spacing:1px}
.mapa-svg .bar rect{fill:#F7F6F2;stroke:#CFCBC2;stroke-width:2}.mapa-svg .bar .topo{fill:#8A4B2C;stroke:#6B3820}.mapa-svg .bar path{stroke:#D9D5CC;stroke-width:2}.mapa-svg .bar text{font:600 16px Barlow,sans-serif;fill:#4A3F33;text-anchor:middle}
.mapa-svg .mureta{stroke:#141310;stroke-width:4;fill:none;stroke-linecap:round}
.mapa-svg .ban{fill:#ECEBE7;stroke:#CFCBC2;stroke-width:2}.mapa-svg .ico{fill:#6E8A93}
.mapa-svg .corr{stroke:#9E937D;stroke-width:3;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:6 6}
.mapa-svg .kid{stroke:#EDCF6E;stroke-width:2}.mapa-svg .kid+.kidb+text{fill:#6b5410}
.mapa-svg .sofa{fill:#6F6E6B}.mapa-svg .almo{fill:#8C8B87;stroke:#5E5D5A;stroke-width:2}.mapa-svg .sofat{fill:#fff}
.mapa-svg .ent rect{fill:#fff;stroke:#141310;stroke-width:4}.mapa-svg .ent path{fill:none;stroke:#141310;stroke-width:3}
.mapa-svg .ent text{font:700 18px Barlow,sans-serif;text-anchor:middle;fill:#141310}
.mapa-svg .cir{stroke:#E3D7BE;stroke-width:2;stroke-dasharray:2 10;stroke-linecap:round;fill:none}
.mapa-svg .m{cursor:pointer;outline:none}.mapa-svg .m[aria-disabled]{cursor:not-allowed}
.mapa-svg .tb{fill:#9A5533;stroke:#5E2F18;stroke-width:3;transition:fill .15s}.mapa-svg .ch{fill:#B06A3F}.mapa-svg .emenda{stroke:#5E2F18;stroke-width:2;opacity:.6}.mapa-svg .varal{stroke:#5a5650;stroke-width:1.5;fill:none}.mapa-svg .luz{fill:#FDC51C}.mapa-svg .jard{fill:#2E2A26}.mapa-svg .esp{fill:#5E8F4A}
.mapa-svg .nu{font:700 25px "Barlow Condensed",sans-serif;text-anchor:middle;fill:#FFE9A8;pointer-events:none}
.mapa-svg .m-livre:hover .tb,.mapa-svg .m:focus-visible .tb{fill:#B4683F}
.mapa-svg .m:focus-visible .tb{stroke:#141310;stroke-width:6}
.mapa-svg .m-sel .tb{fill:#FDC51C;stroke:#141310;stroke-width:4.5}.mapa-svg .m-sel .ch{fill:#141310}.mapa-svg .m-sel .nu{fill:#141310}
.mapa-svg .ok{fill:#141310;stroke:#fff;stroke-width:2.5}.mapa-svg .okv{fill:none;stroke:#FDC51C;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.mapa-svg .rs{font:600 14px Barlow,sans-serif;text-anchor:middle;fill:#7a7262;pointer-events:none}.mapa-svg .m-oc .tb{fill:#D9D5CC;stroke:#ABA597}.mapa-svg .m-oc .ch{fill:#BDB7AA}.mapa-svg .m-oc .nu{fill:#8d8674;text-decoration:line-through}
.mapa-svg .m-viz .nu{fill:#141310}.mapa-svg .m-viz .tb{fill:#FFE38A;stroke:#141310;stroke-dasharray:8 5;stroke-width:4}.mapa-svg .m-longe{opacity:.45}
.mapa-svg .m-pq,.mapa-svg .m-fora{opacity:.62}.mapa-svg .m-pq .tb,.mapa-svg .m-fora .tb{fill:#EFE8DA;stroke:#A99F8A;stroke-dasharray:6 5}.mapa-svg .m-pq .ch,.mapa-svg .m-fora .ch{fill:#B9B09E}.mapa-svg .m-pq .nu,.mapa-svg .m-fora .nu{fill:#6E6656}
.mapa.equipe .m-oc .tb{fill:#141310;stroke:#141310}.mapa.equipe .m-oc .nu{fill:#FDC51C;text-decoration:none}.mapa.equipe .m-oc .ch{fill:#141310}
.mapa-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 0 0;font-size:14px;color:inherit}
.mapa-leg span{display:inline-flex;align-items:center;gap:6px}.mapa-leg i{width:22px;height:14px;border-radius:4px;border:2.5px solid #5E2F18;background:#9A5533;display:inline-block}
.mapa-leg i.s{background:#FDC51C;border-color:#141310}.mapa-leg i.o{background:#D9D5CC;border-color:#ABA597}.mapa-leg i.k{background:#141310;border-color:#141310}.mapa-leg i.f{background:#EFE8DA;border-style:dashed;border-color:#A99F8A}
@media(prefers-reduced-motion:reduce){.mapa-svg .tb{transition:none}}`;
function css(){if(document.getElementById('mapa-css'))return;const s=document.createElement('style');s.id='mapa-css';s.textContent=CSS;document.head.append(s)}
function render(el,o){css();const fa=document.activeElement,fn=fa&&el.contains(fa)&&fa.dataset?fa.dataset.n:null;el.classList.add('mapa');el.classList.toggle('equipe',o.modo==='equipe');el.innerHTML=svg(o);
  const vira=()=>el.querySelectorAll('svg text,svg .gi').forEach(t=>{try{const b=t.getBBox();if(b.width)t.setAttribute('transform',`rotate(180 ${b.x+b.width/2} ${b.y+b.height/2})`)}catch(e){}});
  if(o.girar){vira();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(vira)}
  const go=g=>{if(g.hasAttribute('aria-disabled'))return;o.onTap&&o.onTap(+g.dataset.n)};
  el.querySelectorAll('.m').forEach(g=>{g.addEventListener('click',()=>go(g));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(g)}})});
  if(fn){const g=el.querySelector(`.m[data-n="${fn}"]`);g&&g.focus()}}
window.MustaMapa={render,NUMS,lugares,vizinhas};
})();
