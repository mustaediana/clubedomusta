/* Mapa das mesas do Musta, desenhado a partir da planta "Mapa de mesas — Musta" (mesas 01 a 43).
   Posições em unidades do desenho (745 x 1170). Para mudar quais mesas têm 2 lugares, use o painel
   da equipe (Ajustes > Mesas do salão) ou, sem banco, a lista MESAS_2 em config.js. */
(function(){
const T={1:[80,41],2:[154,41],3:[228,40],4:[477,34],5:[591,33],6:[500,214],7:[598,214],8:[348,265],9:[501,262],10:[348,313],11:[502,310]};
const CX=[191,347,504],RY=[372,437,501,567,633,699];
for(let r=0;r<6;r++)for(let c=0;c<3;c++)T[12+r*3+c]=[CX[c],RY[r]];
Object.assign(T,{30:[353,764],31:[516,761],32:[669,758],33:[353,837],34:[518,833],35:[672,830],36:[194,917],37:[355,914],38:[521,910],39:[675,907],40:[194,1012],41:[358,1010],42:[524,1006],43:[679,1002]});
const NUMS=Object.keys(T).map(Number);
const AREA=[
 [6,2,295,75,''],[397,2,294,72,''],
 [6,80,265,106,'Canteiro'],[405,80,286,106,'Palco'],
 [6,242,72,77,'Armário',1],[6,322,72,100,'Banqueta',1],[6,425,72,100,'Banqueta',1],
 [609,317,104,78,'Caixa'],[609,398,104,84,'Chopp'],[609,485,104,116,'Cerveja'],[609,604,104,115,'Drink'],
 [3,735,115,140,'Banheiros'],[3,948,113,206,'']
];
const lado=y=>y<337?0:y<732?1:2;
function vizinhas(n){const[x,y]=T[n];return NUMS.filter(k=>{if(k===n)return false;const[a,b]=T[k];if(lado(b)!==lado(y))return false;
  const linha=Math.abs(b-y)<=8&&Math.abs(a-x)<=170,coluna=Math.abs(a-x)<=10&&Math.abs(b-y)<=70;
  if(y<80)return linha&&Math.abs(a-x)<=120;if(lado(y)===2)return linha;return coluna})}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function lugares(n,o){return (o.lugares&&o.lugares[n])||4}
function mesa(n,o){
  const[x,y]=T[n],cap=lugares(n,o),fora=o.fora&&o.fora.has(n),oc=o.ocupadas&&o.ocupadas.has(n),sel=o.sel&&o.sel.has(n);
  const w=cap<=2?42:64;
  let st='livre';if(sel)st='sel';else if(oc)st='oc';else if(fora)st='fora';else if((o.min&&cap<o.min)||(o.bloq&&o.bloq.has(n)))st='pq';
  const lab=o.modo==='ajuste'?`Mesa ${n}, ${cap} lugares${fora?', fora da reserva':''}`:
    `Mesa ${n}, ${cap} lugares, ${st==='sel'?'escolhida':st==='oc'?(o.modo==='equipe'?'reservada para '+(o.ocupadas.get(n)||''):'já reservada'):st==='fora'?'não reservável':st==='pq'?'não serve para esse grupo':'livre'}`;
  const tap=o.modo!=='cliente'||st==='livre'||st==='sel';
  const fora_=n<=5,h=fora_?36:30;
  const ch=fora_?(cap<=2?`<rect x="${-w/2-9}" y="-11" width="6" height="22" rx="3"/><rect x="${w/2+3}" y="-11" width="6" height="22" rx="3"/>`
    :`<rect x="${-w/2-9}" y="-15" width="6" height="12" rx="3"/><rect x="${-w/2-9}" y="3" width="6" height="12" rx="3"/><rect x="${w/2+3}" y="-15" width="6" height="12" rx="3"/><rect x="${w/2+3}" y="3" width="6" height="12" rx="3"/>`)
    :(cap<=2?`<rect x="-10" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="-10" y="${h/2+2}" width="20" height="5" rx="2.5"/>`
    :`<rect x="-25" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="5" y="${-h/2-7}" width="20" height="5" rx="2.5"/><rect x="-25" y="${h/2+2}" width="20" height="5" rx="2.5"/><rect x="5" y="${h/2+2}" width="20" height="5" rx="2.5"/>`);
  const ex=st==='livre'&&o.viz?(o.viz.has(n)?' m-viz':' m-longe'):'';
  return `<g class="m m-${st}${ex}" data-n="${n}" transform="translate(${x} ${y})" ${tap?'role="button" tabindex="0"':'aria-disabled="true"'} aria-label="${esc(lab)}">
<rect class="hit" x="-70" y="-30" width="140" height="60" fill="transparent"/>
<g class="ch">${ch}</g><rect class="tb" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="9"/>
<text class="nu" y="${fora_?10:9}">${String(n).padStart(2,'0')}</text>${st==='oc'&&o.modo==='cliente'?'<text class="rs" y="33">Reservada</text>':''}${st==='sel'?`<circle class="ok" cx="${w/2}" cy="${-h/2}" r="11"/><path class="okv" d="M${w/2-5} ${-h/2}l3.5 3.5 6-7"/>`:''}</g>`}
function svg(o){
  const a=AREA.map(([x,y,w,h,t,v])=>`<rect class="ar" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${t?(v?`<text class="al" transform="translate(${x+w/2} ${y+h/2}) rotate(-90)" y="6">${t}</text>`:`<text class="al" x="${x+w/2}" y="${y+h/2+7}">${t}</text>`):''}`).join('');
  const sofa=[...Array(8)].map((_,i)=>`<rect class="sf" x="${124+i*75}" y="1068" width="73" height="78" rx="6"/>`).join('');
  return `<svg class="mapa-svg" viewBox="-4 -4 753 1178" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Mapa das mesas do Musta">
<rect class="chao" x="0" y="0" width="745" height="1170" rx="14"/>
${a}
<path class="tri" d="M640 80h51v54z"/>
<text class="al sm2" transform="translate(16 39) rotate(-90)" y="5">Calçada</text>
<g class="ent"><rect x="303" y="-4" width="90" height="84" rx="4"/><path d="M307 2v36M307 2a36 36 0 0 1 36 36M389 2v36M389 2a36 36 0 0 0-36 36"/><text x="348" y="64">Entrada</text></g>
<path class="div" d="M78 337H611M6 732H717"/><path class="cir" d="M103 347V642M255 347V642M405 347V642M548 347V642"/>
<path class="div" d="M716 722V1058"/>
<rect class="corr" x="3" y="879" width="115" height="65" rx="6"/><text class="al sm2" x="60" y="905">Corredor</text><text class="al sm2" x="60" y="928">↑ banheiros</text><text class="al" x="60" y="1020">Área kids</text><circle cx="40" cy="1050" r="12" fill="#c94b3c"/><circle cx="76" cy="1050" r="12" fill="#f2b21b"/><rect x="28" y="1070" width="60" height="13" rx="6.5" fill="#4f8a4a"/>
<rect class="sofa" x="116" y="1060" width="616" height="94" rx="14"/>${sofa}<text class="al" x="424" y="1114">Sofá</text>
${NUMS.map(n=>mesa(n,o)).join('')}
</svg>`}
const CSS=`.mapa{position:relative}.mapa-svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.mapa-svg .chao{fill:#FBF6EC;stroke:#141310;stroke-width:6}.mapa-svg .ar{fill:#EFE8D6;stroke:#d9cdb2;stroke-width:2}
.mapa-svg .al{font:700 21px "Barlow Condensed",sans-serif;fill:#7a6d52;text-anchor:middle}.mapa-svg .sm2{font-size:17px}
.mapa-svg .corr{fill:none;stroke:#b9ad92;stroke-width:2;stroke-dasharray:7 6}.mapa-svg .tri{fill:#5a4a2c}.mapa-svg .ent rect{fill:#fff;stroke:#141310;stroke-width:4}.mapa-svg .ent path{fill:none;stroke:#141310;stroke-width:3}
.mapa-svg .ent text{font:800 20px "Barlow Condensed",sans-serif;text-anchor:middle;fill:#141310}
.mapa-svg .div{stroke:#141310;stroke-width:4;fill:none}.mapa-svg .cir{stroke:#b9ad92;stroke-width:2;stroke-dasharray:7 9;fill:none}
.mapa-svg .sofa{fill:#2b2620}.mapa-svg .sf{fill:#EFE8D6}
.mapa-svg .m{cursor:pointer;outline:none}.mapa-svg .m[aria-disabled]{cursor:not-allowed}
.mapa-svg .tb{fill:#fff;stroke:#141310;stroke-width:3.5;transition:fill .15s}.mapa-svg .ch{fill:#141310}
.mapa-svg .nu{font:800 26px "Barlow Condensed",sans-serif;text-anchor:middle;fill:#141310;pointer-events:none}
.mapa-svg .m-livre:hover .tb,.mapa-svg .m:focus-visible .tb{fill:#fff3c4}
.mapa-svg .m:focus-visible .tb{stroke:#FDC51C;stroke-width:6}
.mapa-svg .m-sel .tb{fill:#FDC51C;stroke-width:4.5}.mapa-svg .m-sel .tb{filter:drop-shadow(0 0 8px rgba(253,197,28,.9))}
.mapa-svg .ok{fill:#141310}.mapa-svg .okv{fill:none;stroke:#FDC51C;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.mapa-svg .rs{font:700 15px Barlow,sans-serif;text-anchor:middle;fill:#7a7262;pointer-events:none}.mapa-svg .m-oc .tb{fill:#d6d0c2;stroke:#b3ab99}.mapa-svg .m-oc .ch{fill:#c2bba9}.mapa-svg .m-oc .nu{fill:#8d8674;text-decoration:line-through}
.mapa-svg .m-viz .tb{fill:#fff3c4;stroke:#141310;stroke-dasharray:8 5;stroke-width:4}.mapa-svg .m-longe{opacity:.4}
.mapa-svg .m-pq .tb,.mapa-svg .m-fora .tb{fill:#f3eee3;stroke:#b3ab99;stroke-dasharray:6 5}.mapa-svg .m-pq .ch,.mapa-svg .m-fora .ch{fill:#c9c2b1}.mapa-svg .m-pq .nu,.mapa-svg .m-fora .nu{fill:#a39b88}
.mapa.equipe .m-oc .tb{fill:#141310;stroke:#141310}.mapa.equipe .m-oc .nu{fill:#FDC51C;text-decoration:none}.mapa.equipe .m-oc .ch{fill:#141310}
.mapa-leg{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 0 0;font-size:14px;color:inherit}
.mapa-leg span{display:inline-flex;align-items:center;gap:6px}.mapa-leg i{width:22px;height:14px;border-radius:4px;border:2.5px solid #141310;background:#fff;display:inline-block}
.mapa-leg i.s{background:#FDC51C}.mapa-leg i.o{background:#d6d0c2;border-color:#b3ab99}.mapa-leg i.k{background:#141310}.mapa-leg i.f{background:#f3eee3;border-style:dashed;border-color:#b3ab99}
@media(prefers-reduced-motion:reduce){.mapa-svg .tb{transition:none}}`;
function css(){if(document.getElementById('mapa-css'))return;const s=document.createElement('style');s.id='mapa-css';s.textContent=CSS;document.head.append(s)}
function render(el,o){css();const fa=document.activeElement,fn=fa&&el.contains(fa)&&fa.dataset?fa.dataset.n:null;el.classList.add('mapa');el.classList.toggle('equipe',o.modo==='equipe');el.innerHTML=svg(o);
  const go=g=>{if(g.hasAttribute('aria-disabled'))return;o.onTap&&o.onTap(+g.dataset.n)};
  el.querySelectorAll('.m').forEach(g=>{g.addEventListener('click',()=>go(g));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(g)}})});
  if(fn){const g=el.querySelector(`.m[data-n="${fn}"]`);g&&g.focus()}}
window.MustaMapa={render,NUMS,lugares,vizinhas};
})();
