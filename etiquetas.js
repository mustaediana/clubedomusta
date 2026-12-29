// Etiquetas adesivas das reservas (impressora térmica do caixa). Uma reserva por etiqueta, só preto.
// A medida do rolo fica guardada no computador que imprime (localStorage), não no banco.
window.ETIQUETAS=(()=>{
  const PADRAO={w:60,h:40,cols:1,gap:2,esq:1.5},CHAVE='musta_etiqueta',$=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const lim=(v,a,b,p)=>{v=parseFloat(String(v).replace(',','.'));return v>=a&&v<=b?v:p};
  const limpa=c=>({w:lim(c.w,20,110,PADRAO.w),h:lim(c.h,12,150,PADRAO.h),cols:Math.round(lim(c.cols,1,4,1)),gap:lim(c.gap,0,10,PADRAO.gap),esq:lim(c.esq,0,6,PADRAO.esq)});
  // 40 x 20 era o palpite antigo; o rolo do caixa é 60 x 40 (foto de 29/12).
  const medida=()=>{try{const g=JSON.parse(localStorage.getItem(CHAVE)||'{}');if(g.w===40&&g.h===20){delete g.w;delete g.h}return limpa({...PADRAO,...g})}catch{return{...PADRAO}}};
  const guarda=m=>{try{localStorage.setItem(CHAVE,JSON.stringify(m))}catch{}};

  // "MARIA clara souza" -> "Maria"; se houver outra Maria no dia, "Maria Souza".
  const cap=p=>p.charAt(0).toLocaleUpperCase('pt-BR')+p.slice(1).toLocaleLowerCase('pt-BR');
  const partes=n=>String(n||'').trim().split(/\s+/).map(cap);
  const primeiro=p=>/^(dona|seu|dra?\.?|sra?\.?)$/i.test(p[0])&&p[1]?p[0]+' '+p[1]:p[0];
  const chave=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function nomes(lista){const ps=lista.map(r=>partes(r.nome)),pr=ps.map(primeiro),n={};pr.forEach(x=>n[chave(x)]=(n[chave(x)]||0)+1);
    return pr.map((x,i)=>{const u=ps[i].at(-1);return n[chave(x)]>1&&!x.endsWith(u)?x+' '+u:x})}

  let ctx;const larg=t=>{ctx=ctx||document.createElement('canvas').getContext('2d');ctx.font='600 100px Poppins,sans-serif';return ctx.measureText(t).width/100};
  // Observação do cliente, sem o que o próprio site escreve na frente dela.
  const obsDe=r=>String(r.obs||'').replace(/^Grupo grande: equipe arruma as mesas\. Preferência: [^.]*\.\s*/,'').replace(/^Pediu mesas? [\d, e]+\.\s*/,'').replace(/\s+/g,' ').trim();
  // Aniversário de quem reservou (escreveu na observação ou está no Clube): "Feliz aniversário!".
  // Festa de outra pessoa, de casamento ou sem certeza de quem é: "Hoje é dia de festa!".
  let noClube=()=>false;
  const FESTA=/\b(anivers|niver\b|parabens)/,MEU=/^(e |hoje e |vai ser |sera |comemorar |comemoracao d[eo] )?(o )?(meu |minha )?(aniversario|niver|aniversariante)( meu)?( de \d+ anos)?( hoje)?$/;
  function festa(r){const ped=obsDe(r).split(/\s*[,;.!\n/+]\s*|\s+e\s+/i).filter(Boolean),pn=chave(primeiro(partes(r.nome)));let meu=noClube(r),algum=false;
    const resto=ped.filter(x=>{const c=chave(x);if(!FESTA.test(c)||/\bnao\b/.test(c))return true;algum=true;
      if(MEU.test(c)||/\b(meu|minha) (aniversario|niver|festa de aniversario)\b/.test(c)){meu=true;return!MEU.test(c)}
      if(new RegExp('\\bd[aeo] '+pn.replace(/[^a-z ]/g,'.')+'$').test(c))meu=true;return true});
    return{msg:meu?'Feliz aniversário!':algum?'Hoje é dia de festa!':'',obs:resto.length===ped.length?obsDe(r):resto.join(', ')}}
  // O modelo e a observação vêm sugeridos; o que a equipe trocar fica guardado neste computador, por reserva.
  const MOD={bv:['Boas-vindas',''],an:['Feliz aniversário','Feliz aniversário!'],fe:['Dia de festa','Hoje é dia de festa!']},ESC='musta_etiqueta_escolha';
  let esco;const escolhas=()=>{if(!esco)try{esco=JSON.parse(localStorage.getItem(ESC)||'{}')||{}}catch{esco={}}return esco};
  function troca(r,novo){const e=escolhas();e[r.id]={...e[r.id],...novo,d:r.data};
    const a=new Date();a.setDate(a.getDate()-2);const lim=a.toISOString().slice(0,10);for(const k in e)if((e[k].d||'')<lim)delete e[k]; // só guarda os dias que ainda valem
    try{localStorage.setItem(ESC,JSON.stringify(e))}catch{}}
  const sugerido=r=>{const m=festa(r).msg;return Object.keys(MOD).find(k=>MOD[k][1]===m)};
  function escolha(r){const f=festa(r),e=escolhas()[r.id]||{},k=MOD[e.m]?e.m:sugerido(r);return{k,msg:MOD[k][1],obs:e.obs??f.obs}}
  function uma(r,nome,m){const u=Math.min(m.w/40,m.h/20),mx=(m.h/u>=24?2.3:1.8)*u,util=m.w-2*mx,f=escolha(r),ob=f.obs?'Obs.: '+f.obs:'';
    const ot=ob?Math.min(2*u,util*.97/larg(ob)):0,duas=ob&&ot<1.7*u,to=duas?1.7*u:ot; // observação: uma linha, ou duas com letra menor
    const ms=(r.mesas||[]).map(Number).sort((a,b)=>a-b);
    const l1=r.hora.slice(0,5).replace(':','h').replace('h00','h')+' · '+r.pessoas+(r.pessoas>1?' pessoas':' pessoa'),l2=ms.length?(ms.length>1?'Mesas ':'Mesa ')+ms.join('+'):'';
    const lp=Math.min((m.h/u>=24?2.7:2.2)*u,(util-12.6*u)*.97/Math.max(larg(l1),larg(l2)));
    // O nome é o destaque: fica com toda a altura que sobra e vai até a largura da etiqueta, em uma ou duas linhas.
    // A impressora do caixa anda até uns 2 mm para cima ou para baixo entre uma etiqueta e outra: margem de 3 mm no rolo de 60 x 40.
    const pv=(m.h/u>=24?2:.7)*u,resto=2*pv+.75*u+Math.max(2.6*u,lp*1.08*(l2?2:1))+to*1.1*(duas?2:ob?1:0)+.9*u,topo=f.msg?3.1*u:2.4*u;
    const p=nome.split(' '),desce=/[gjpqyç]/.test(p.at(-1)),cabe=H=>{const um=Math.min(H/(desce?1.3:1.1),util*.98/larg(nome)),dois=p.length>1?Math.min(H/(desce?2.4:2.2),util*.98/Math.max(larg(p[0]),larg(p.slice(1).join(' ')))):0;return dois>um*1.05?[dois,p[0]+'\n'+p.slice(1).join(' ')]:[um,nome]};
    // A segunda frase só entra se não tirar tamanho do nome.
    let[tam,txt]=cabe(m.h-resto-topo);const c2=cabe(m.h-resto-2.4*u-(f.msg?3.3:2.6)*u),duasFrases=c2[0]>=tam*.99;if(duasFrases)[tam,txt]=c2;
    const fr=`<div class="etq-m${f.msg?' etq-f':''}">${f.msg||'Que bom ter você aqui!'}</div>`,bv='<div class="etq-m">Boas-vindas ao Musta,</div>';
    return `<div class="etq" style="width:${m.w}mm;height:${m.h}mm;padding:${pv}mm ${mx}mm;--u:${u}mm">${f.msg&&!duasFrases?fr:bv}<div class="etq-n" style="font-size:${tam.toFixed(2)}mm">${esc(txt).replace('\n','<br>')}</div>${duasFrases?fr:''}<div class="etq-p"><img src="img/logo-preto.png" alt="Musta"><span style="font-size:${lp.toFixed(2)}mm">${esc(l1)}${l2?'<br>'+esc(l2):''}</span></div>${ob?`<div class="etq-o${duas?' etq-o2':''}" style="font-size:${to.toFixed(2)}mm">${esc(ob)}</div>`:''}</div>`}
  function html(lista,m,todas){const ns=nomes(todas||lista),ref=todas||lista,et=lista.map(r=>uma(r,ns[ref.indexOf(r)],m));let h='';
    for(let i=0;i<et.length;i+=m.cols)h+=`<div class="etq-pg" style="gap:${m.gap}mm">${et.slice(i,i+m.cols).join('')}</div>`;return h}
  const fontes=()=>Promise.race([Promise.all(['500 20px Poppins','600 20px Poppins'].map(f=>document.fonts.load(f,'Aã'))).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);

  // O tamanho da página só vale durante a impressão das etiquetas; a plaquinha em papel continua em A4.
  function limpar(){$('etq_page')?.remove();$('printwrap')?.classList.remove('etqs')}
  async function imprimir(lista,todas){if(!lista.length)return;const m=medida();await fontes();
    let w=$('printwrap');if(!w){w=document.createElement('div');w.id='printwrap';document.body.append(w)}
    limpar();const s=document.createElement('style');s.id='etq_page';s.textContent=`@page{size:${m.w*m.cols+m.gap*(m.cols-1)}mm ${m.h}mm;margin:0}@media print{.etq{position:relative;left:-${m.esq}mm}}`; // a impressora do caixa sai para a direita e falha na ponta
    document.head.append(s);
    w.classList.add('etqs');w.innerHTML=html(lista,m,todas);await Promise.all([...w.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
    window.print()}
  window.addEventListener('afterprint',limpar);

  const TESTE={nome:'Teste',hora:'19:00',pessoas:4,mesas:[12]};
  let pega=()=>[];
  const fila=()=>pega().filter(r=>r.status==='confirmada');
  const mini=(r,nome,m)=>`<div style="zoom:${Math.min(3,250/(m.w*3.78))}">${uma(r,nome,m)}</div>`;
  const chips=r=>{const at=escolha(r).k,su=sugerido(r);return Object.keys(MOD).map(k=>`<button type="button" class="${k===at?'on':''}" aria-pressed="${k===at}" data-em="${k}">${MOD[k][0]}${k===su?' <small>sugerido</small>':''}</button>`).join('')};
  async function previa(){if($('etq_card').classList.contains('hidden'))return;await fontes();const f=fila(),m=medida(),ns=nomes(f);
    $('etq_go').textContent=f.length?`Imprimir ${f.length} etiqueta${f.length>1?'s':''}`:'Nenhuma reserva para imprimir';$('etq_go').disabled=!f.length;
    if(document.activeElement?.matches('#etq_lista input'))return; // não apaga o que está sendo escrito
    $('etq_lista').innerHTML=f.length?f.map((r,i)=>`<div class="etq-item" data-eid="${esc(r.id)}"><div class="etq-prev">${mini(r,ns[i],m)}</div><div class="etq-op"><b>${esc(r.hora.slice(0,5))} · ${esc(r.nome)}</b><div class="etq-mod" role="group" aria-label="Modelo da etiqueta">${chips(r)}</div><label>Observação na etiqueta<input maxlength="300" value="${esc(escolha(r).obs)}" placeholder="Sem observação"></label><button type="button" class="ghost" data-e1>Imprimir só esta</button></div></div>`).join(''):`<div class="etq-item"><div class="etq-prev">${mini(TESTE,'Teste',m)}</div></div>`}
  function umItem(el){const f=fila(),i=f.findIndex(r=>String(r.id)===el.dataset.eid);return i<0?null:{r:f[i],nome:nomes(f)[i],f}}
  function pinta(el,x){el.querySelector('.etq-prev').innerHTML=mini(x.r,x.nome,medida());el.querySelector('.etq-mod').innerHTML=chips(x.r)}
  async function abrir(id){$('etq_card').classList.remove('hidden');await previa();const el=id&&[...document.querySelectorAll('.etq-item')].find(e=>e.dataset.eid===id);(el||$('etq_card')).scrollIntoView({block:el?'center':'start'})}
  function ligar(fn,clube){pega=fn;noClube=clube||noClube;const m=medida(),c={etq_w:'w',etq_h:'h',etq_c:'cols',etq_g:'gap',etq_e:'esq'};
    for(const id in c){$(id).value=m[c[id]];$(id).addEventListener('input',()=>{guarda(limpa({w:$('etq_w').value,h:$('etq_h').value,cols:$('etq_c').value,gap:$('etq_g').value,esq:$('etq_e').value}));previa()})}
    $('etqs').onclick=()=>{$('etq_card').classList.toggle('hidden');previa()};
    $('etq_go').onclick=()=>imprimir(fila());$('etq_t').onclick=()=>imprimir(Array(medida().cols).fill(TESTE));
    document.addEventListener('click',e=>{const b=e.target.closest('button[data-etq]');if(b)abrir(b.dataset.etq)});
    $('etq_lista').addEventListener('click',e=>{const el=e.target.closest('.etq-item'),b=e.target.closest('button'),x=b&&umItem(el);if(!x)return;
      if(b.dataset.em){troca(x.r,{m:b.dataset.em});pinta(el,x);el.querySelector('.etq-mod .on').focus()}else imprimir([x.r],x.f)});
    $('etq_lista').addEventListener('input',e=>{const el=e.target.closest('.etq-item'),x=umItem(el);if(x){troca(x.r,{obs:e.target.value.replace(/\s+/g,' ').trim()});pinta(el,x)}})}
  return{ligar,previa,limpar,html,medida,nomes,festa,escolha}})();
