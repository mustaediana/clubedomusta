/* Aba Fila do painel da equipe: quem está no portão, qual mesa liberou e quem é o próximo que cabe nela. */
(function(){
const cap=(ms,lug)=>ms.reduce((s,n)=>s+(lug[n]||4),0);
/* Jeitos de sentar p pessoas usando só as mesas livres. Mesmas regras de juntar mesa das reservas:
   vizinhas, até 3 mesas, pequena só junta com uma de 4 ao lado, nunca pequena com pequena. */
function opcoes(livres,p,o){
  const L=new Set(livres),lug=o.lugares,peq=n=>(lug[n]||4)<=2,out=new Map();
  const viz=n=>{const v=[...o.vizinhas(n)];if(n>=12&&n<=29){const c=(n-12)%3;[c>0?n-1:0,c<2?n+1:0].forEach(k=>{if(k&&peq(k)!==peq(n)&&!v.includes(k))v.push(k)})}return v};
  const vale=ch=>{const t=cap(ch,lug),q=ch.filter(peq).length;return t>=p&&t<=p+1&&(ch.length===1||(q<=1&&(!q||t===6)))};
  const add=ch=>{if(vale(ch))out.set([...ch].sort((a,b)=>a-b).join(),[...ch].sort((a,b)=>a-b))};
  for(const n of L){add([n]);if(p<=4)continue;const vn=viz(n);
    for(const k of vn){if(!L.has(k))continue;add([n,k]);for(const j of viz(k))if(j!==n&&L.has(j)&&!vn.includes(j))add([n,k,j])}}
  return [...out.values()].sort((a,b)=>a.length-b.length||cap(a,lug)-cap(b,lug)||a[0]-b[0])}
const maior=(livres,p,lug)=>[...livres].filter(n=>(lug[n]||4)>=p).sort((a,b)=>(lug[a]||4)-(lug[b]||4)||a-b).map(n=>[n]);
/* Passa a fila na ordem de chegada. 1ª volta: mesa do tamanho certo, ou mesa de 4 para casal (o.limite = minutos
   de espera para isso valer). 2ª volta: se sobrou mesa e ninguém do tamanho certo, vai o primeiro que couber. */
function sugere(livres,fila,o){
  const sobra=new Set(livres),r=[],feito=new Set();
  const da=(g,ms,jeito)=>{ms.forEach(n=>sobra.delete(n));feito.add(g.id);r.push({g,mesas:ms,jeito})};
  for(const g of fila){if(!sobra.size)break;const op=opcoes(sobra,g.pessoas,o)[0];if(op){da(g,op,'certa');continue}
    if(o.limite!=null&&g.min>=o.limite){const m=maior(sobra,g.pessoas,o.lugares).find(x=>cap(x,o.lugares)<=4);if(m)da(g,m,'certa')}}
  for(const g of fila){if(!sobra.size)break;if(feito.has(g.id))continue;const m=maior(sobra,g.pessoas,o.lugares)[0];if(m)da(g,m,'sobrou')}
  return{sugestoes:r,semGente:[...sobra].sort((a,b)=>a-b)}}
window.MustaFilaRegras={opcoes,sugere,cap};

window.MustaFila=function({sb,esc,fone,dig,hoje,cfg,lug,membros,temPremio=()=>false,premioTxt=()=>''}){
const $=i=>document.getElementById(i),C=window.MUSTA||{},pad=n=>String(n).padStart(2,'0');
const selo=z=>z&&temPremio(z)?`<span class="badge">Tem prêmio: ${esc(premioTxt())}</span>`:'';
const lista=ms=>{const a=[...ms].sort((x,y)=>x-y).map(pad);return a.length>1?'mesas '+a.slice(0,-1).join(', ')+' e '+a.at(-1):'mesa '+a[0]};
const Lista=ms=>lista(ms).replace('mesa','Mesa'),pes=n=>`${n} pessoa${n>1?'s':''}`,pri=s=>s.trim().split(/\s+/).slice(0,/^(fam[ií]lia|seu|dona|sr\.?|sra\.?|dr\.?|dra\.?)\s/i.test(s.trim())?2:1).join(' ');
const espera=m=>m<1?'chegou agora':m<60?`há ${m} min`:`há ${Math.floor(m/60)}h${pad(m%60)}`;
let F=[],LIV=new Set(),RESV=new Map(),PICK=null,TROCA=null,erroSql=false,ocupado=false,abertaDe=null;
const LIM=C.FILA_MESA_MAIOR_MIN===undefined?0:C.FILA_MESA_MAIOR_MIN;
const aberta=()=>!!cfg().fila_aberta&&cfg().fila_dia===hoje();
const esperando=()=>F.filter(f=>f.status==='aguardando'),chamados=()=>F.filter(f=>f.status==='chamado');
const presas=menos=>{const m=new Map();F.forEach(f=>{if(f.id!==menos)(f.mesas||[]).forEach(n=>m.set(n,f))});return m};
const livres=()=>{const p=presas();return[...LIV].filter(n=>!p.has(n)&&!RESV.has(n))};
const opt=()=>({lugares:lug(),vizinhas:MustaMapa.vizinhas,limite:LIM});
const aviso=(t,ruim)=>{const e=$('fq_msg');e.className='msg '+(ruim?'bad':'ok');e.textContent=t||''};

async function carrega(){
  const h=hoje();
  const[f,l,r,c]=await Promise.all([sb.from('fila').select('*').eq('data',h).in('status',['aguardando','chamado']).order('criado_em'),
    sb.from('mesa_livre').select('numero').eq('data',h),
    sb.from('reservas').select('nome,hora,mesas,status').eq('data',h).eq('status','confirmada'),
    sb.from('config').select('*').eq('id',1).maybeSingle()]);
  erroSql=!!l.error&&/mesa_livre|schema cache|does not exist/i.test(l.error.message||'');
  $('fq_off').classList.toggle('hidden',!erroSql);$('fq_on').classList.toggle('hidden',erroSql);
  if(erroSql)return;
  if(f.error||l.error){aviso('Sem conexão agora. Tentando de novo.',true);return}
  if($('fq_msg').textContent.startsWith('Sem conexão'))aviso('');
  if(c.data)Object.assign(cfg(),c.data);
  F=f.data.map(x=>({...x,mesas:x.mesas||[],min:Math.max(0,Math.floor((Date.now()-new Date(x.criado_em))/60000))}));
  LIV=new Set(l.data.map(x=>x.numero));
  // mesa de reserva fica guardada até 30 minutos depois do horário
  const ag=new Date(),m=ag.getHours()*60+ag.getMinutes();RESV=new Map();
  (r.data||[]).forEach(x=>{const[a,b]=x.hora.split(':').map(Number);if(m<=a*60+b+30)(x.mesas||[]).forEach(n=>RESV.set(n,x))});
  if(PICK&&!PICK.novo&&!F.some(x=>x.id===PICK.id))PICK=null;
  desenha()}

function desenha(){topo();agora();chama();filaL();mapa()}
function topo(){const e=esperando(),ab=aberta();
  $('fq_n').textContent=e.length;$('fq_nt').textContent=`grupo${e.length===1?'':'s'} na fila, ${pes(e.reduce((s,f)=>s+f.pessoas,0)).replace(/^0 pessoa$/,'0 pessoas')}`;
  $('fq_st').textContent=ab?'Fila aberta':'Fila fechada';$('fq_st').className='fq-st'+(ab?' on':'');
  $('fq_qr').textContent=ab?'Mostrar QR Code':'Abrir a fila e mostrar o QR Code';$('fq_fecha').classList.toggle('hidden',!ab)}

// Aviso do prêmio no WhatsApp do próprio cliente: só ele recebe, mesmo que outra pessoa tenha digitado o número.
const zapPremio=(z,nome)=>C.CLUBE_NA_FILA!==false&&z&&temPremio(z)?`<a class="btn ghost" href="https://wa.me/55${esc(z)}?text=${encodeURIComponent(`Oi, ${pri(nome)}! Você tem um prêmio do Clube do Musta para retirar hoje: ${premioTxt()}. Quando sentar, fale para a nossa equipe.`)}" target="_blank" rel="noopener">Avisar do prêmio</a>`:'';
function agora(){const e=esperando().filter(f=>!f.mesas.length),s=sugere(livres(),e,opt()),el=$('fq_agora'),L=lug();
  if(!s.sugestoes.length&&!s.semGente.length){el.innerHTML=`<p class="fq-vazio">Quando uma mesa liberar, toque nela no mapa. Eu mostro aqui quem é o próximo que cabe nela.</p>`;return}
  const pos=new Map(esperando().map((f,i)=>[f.id,i+1]));
  el.innerHTML=s.sugestoes.map(({g,mesas,jeito})=>{const k=mesas.join(),t=cap(mesas,L),frente=e.filter(x=>x.criado_em<g.criado_em&&!s.sugestoes.some(y=>y.g.id===x.id));
    const pq=jeito==='sobrou'?'Ninguém na fila é do tamanho exato desta mesa.':frente.length?`Passa na frente de ${frente.length} grupo${frente.length>1?'s que precisam':' que precisa'} de mesa de outro tamanho.`:'É a vez deste grupo.';
    const out=TROCA===k?e.filter(x=>x.id!==g.id&&x.pessoas<=t):[];
    return `<div class="fq-sug"><div class="fq-mesa"><b>${mesas.map(pad).join('+')}</b><span>${t} lugares</span></div><div class="fq-quem"><div class="nm">${esc(g.nome)}</div>${selo(g.zap)}<div>${pes(g.pessoas)}, ${espera(g.min)}, ${pos.get(g.id)}º da fila</div><div class="sm">${pq}</div></div>
    <div class="fq-bt"><button type="button" class="y" data-fq="chama" data-id="${g.id}" data-m="${k}">Chamar ${esc(pri(g.nome))}</button><button type="button" class="ghost" data-fq="troca" data-m="${k}" aria-expanded="${TROCA===k}">Dar para outro</button></div>
    ${TROCA===k?`<div class="fq-outros">${out.length?out.map(x=>`<button type="button" class="ghost" data-fq="chama" data-id="${x.id}" data-m="${k}">${esc(pri(x.nome))}, ${pes(x.pessoas)}, ${espera(x.min)}</button>`).join(''):'<span class="sm">Ninguém mais na fila cabe aqui.</span>'}</div>`:''}</div>`}).join('')
    +(s.semGente.length>6||(s.semGente.length&&!e.length)?`<p class="fq-vazio">${s.semGente.length>6?`${s.semGente.length} mesas livres`:`${Lista(s.semGente)} livre${s.semGente.length>1?'s':''}`}${e.length?', e ninguém que falta sentar cabe nelas.':' e ninguém na fila. Quem chegar pode sentar direto.'}</p>`:s.semGente.length?`<p class="fq-vazio">${Lista(s.semGente)} livre${s.semGente.length>1?'s':''}, e ninguém na fila cabe ${s.semGente.length>1?'nelas':'nela'} agora.</p>`:'')}

function chama(){const c=chamados();$('fq_chb').classList.toggle('hidden',!c.length);
  $('fq_ch').innerHTML=c.map(f=>{const m=Math.max(0,Math.floor((Date.now()-new Date(f.chamado_em))/60000)),t=encodeURIComponent(`Oi, ${pri(f.nome)}! Sua mesa no Musta está pronta: ${lista(f.mesas)}. Venha até o portão e fale o seu nome.`);
    return `<li><div class="fq-mesa k"><b>${f.mesas.map(pad).join('+')}</b></div><div class="fq-quem"><div class="nm">${esc(f.nome)}</div>${selo(f.zap)}<div>${pes(f.pessoas)}, chamado ${espera(m).replace('chegou agora','agora')}</div></div>
    <div class="fq-bt"><button type="button" class="y" data-fq="sentou" data-id="${f.id}">Sentou</button>${f.zap?`<a class="btn ghost" href="https://wa.me/55${esc(f.zap)}?text=${t}" target="_blank" rel="noopener">Avisar no WhatsApp</a>`:''}<button type="button" class="ghost" data-fq="voltar" data-id="${f.id}">Voltar para a fila</button><button type="button" class="ghost" data-fq="desistiu" data-id="${f.id}">Desistiu</button></div></li>`}).join('')}

function filaL(){const e=esperando();
  $('fq_l').innerHTML=e.length?e.map((f,i)=>{const ab=abertaDe===f.id;return `<li><button type="button" class="fq-linha" data-fq="abre" data-id="${f.id}" aria-expanded="${ab}"><span class="fq-pos">${i+1}</span><span class="fq-quem"><span class="nm">${esc(f.nome)}</span>${selo(f.zap)}<span class="sm">${espera(f.min)}${f.origem==='site'?', entrou pelo site':f.origem==='equipe'?', sem celular':''}${f.zap&&membros().some(m=>m.zap===f.zap)?', do Clube':''}${f.mesas.length?`, <b>${lista(f.mesas)} guardada${f.mesas.length>1?'s':''}</b>`:''}</span></span><span class="fq-pes" aria-label="${pes(f.pessoas)}">${f.pessoas}<small>${f.pessoas>1?'pessoas':'pessoa'}</small></span></button>
    ${ab?`<div class="fq-bt"><span class="fq-pm"><button type="button" data-fq="menos" data-id="${f.id}" aria-label="Menos uma pessoa">−</button><b>${f.pessoas}</b><button type="button" data-fq="mais" data-id="${f.id}" aria-label="Mais uma pessoa">+</button></span><button type="button" class="y" data-fq="pick" data-id="${f.id}">Escolher mesa</button><button type="button" class="ghost" data-fq="desistiu" data-id="${f.id}">Desistiu</button>${zapPremio(f.zap,f.nome)}${f.zap?`<span class="sm">${esc(fone(f.zap))}</span>`:''}</div>`:''}</li>`}).join(''):'<li class="fq-vazio">Ninguém na fila.</li>'}

function mapa(){const p=presas(PICK&&PICK.id),lv=new Set(livres()),L=lug(),oc=new Map([...p].map(([n,f])=>[n,pri(f.nome)]));RESV.forEach((r,n)=>{if(!oc.has(n))oc.set(n,'reserva de '+pri(r.nome))});
  MustaMapa.render($('fq_mapa'),{modo:'equipe',fila:true,lugares:L,fora:new Set(),ocupadas:oc,verdes:lv,sel:PICK?PICK.sel:new Set(),onTap:toca});
  const rs=PICK&&[...PICK.sel].find(n=>RESV.has(n));
  $('fq_mt').textContent=PICK?`${pri(PICK.nome)}, ${pes(PICK.p)}: toque na mesa${PICK.sel.size?`. ${Lista(PICK.sel)}, ${cap([...PICK.sel],L)} lugares`:''}${rs?`. Atenção: a ${pad(rs)} é da reserva de ${pri(RESV.get(rs).nome)}`:''}`:'Liberou mesa? Toque nela';
  $('fq_pb').classList.toggle('hidden',!PICK);if(PICK){$('fq_pc').disabled=$('fq_pg').disabled=!PICK.sel.size;$('fq_pc').textContent=PICK.novo?'Sentar aqui':'Chamar agora';$('fq_pg').classList.toggle('hidden',!!PICK.novo)}
  $('fq_tudo').classList.toggle('hidden',!!PICK||MustaMapa.NUMS.every(n=>LIV.has(n)||p.has(n)||RESV.has(n)))}
async function toca(n){
  const p=presas(PICK&&PICK.id);
  if(p.has(n)){aviso(`A mesa ${pad(n)} está separada para ${p.get(n).nome}.`,true);return}
  if(RESV.has(n)&&!PICK){const r=RESV.get(n);aviso(`A mesa ${pad(n)} é da reserva de ${r.nome}, às ${r.hora.slice(0,5)}. Ela fica guardada até 30 minutos depois.`,true);return}
  if(PICK){PICK.sel.has(n)?PICK.sel.delete(n):PICK.sel.add(n);mapa();return}
  if(ocupado)return;ocupado=true;const era=LIV.has(n);
  const{error}=era?await sb.from('mesa_livre').delete().eq('numero',n).eq('data',hoje()):await sb.from('mesa_livre').upsert({numero:n,data:hoje()},{onConflict:'data,numero'});
  ocupado=false;if(error){aviso('Não salvou. Tente de novo.',true);return}
  aviso(era?`Mesa ${pad(n)} voltou para ocupada.`:`Mesa ${pad(n)} liberada.`);await carrega();
  if(!era&&innerWidth<900)$('fq_agora').scrollIntoView({block:'center',behavior:'smooth'})}

const ERR={mesa_ocupada:'Essa mesa acabou de ser dada para outro grupo.',grupo:'Esse grupo já saiu da fila ou já foi chamado.',mesa:'Escolha a mesa de novo.',equipe:'Entre de novo no painel.'};
async function rpc(fn,args,ok){const{data,error}=await sb.rpc(fn,args);if(error||data!=='ok')aviso(ERR[data]||'Não salvou. Tente de novo.',true);else aviso(ok);TROCA=null;await carrega();return data==='ok'}
async function abre(v){const{error}=await sb.from('config').update({fila_aberta:v,...(v?{fila_dia:hoje()}:{})}).eq('id',1);if(error){aviso('Não salvou. Tente de novo.',true);return false}Object.assign(cfg(),{fila_aberta:v,fila_dia:v?hoje():cfg().fila_dia});topo();return true}

$('v-fila').addEventListener('click',async e=>{const b=e.target.closest('[data-fq]');if(!b||ocupado)return;const a=b.dataset.fq,id=b.dataset.id,f=F.find(x=>x.id===id);
  if(a==='troca'){TROCA=TROCA===b.dataset.m?null:b.dataset.m;agora();return}
  if(a==='abre'){abertaDe=abertaDe===id?null:id;filaL();return}
  if(a==='pick'){PICK={id,nome:f.nome,p:f.pessoas,sel:new Set(f.mesas)};mapa();$('fq_card').scrollIntoView({block:'start',behavior:'smooth'});return}
  ocupado=true;b.disabled=true;
  try{
    if(a==='chama')await rpc('chamar_fila',{p_id:id,p_mesas:b.dataset.m.split(',').map(Number)},f.origem==='equipe'?`Chame ${pri(f.nome)} pelo nome: está sem a tela da fila.`:`A tela do celular de ${pri(f.nome)} já está avisando.`);
    else if(['sentou','voltar','desistiu'].includes(a))await rpc('fila_mover',{p_id:id,p_para:a},a==='sentou'?`${pri(f.nome)} está na mesa.`:a==='voltar'?`${pri(f.nome)} voltou para a fila, no mesmo lugar.`:`${pri(f.nome)} saiu da fila.`);
    else if(a==='mais'||a==='menos'){const n=Math.min(40,Math.max(1,f.pessoas+(a==='mais'?1:-1)));const{error}=await sb.from('fila').update({pessoas:n}).eq('id',id);if(error)aviso('Não salvou. Tente de novo.',true);await carrega()}
  }finally{ocupado=false;b.disabled=false}});
$('fq_px').onclick=()=>{PICK=null;mapa()};
$('fq_pc').onclick=async()=>{const p=PICK;if(!p)return;if(cap([...p.sel],lug())<p.p){aviso(`Essas mesas têm ${cap([...p.sel],lug())} lugares e o grupo tem ${pes(p.p)}.`,true);return}if(p.novo)return senta(p);PICK=null;await rpc('chamar_fila',{p_id:p.id,p_mesas:[...p.sel]},`${pri(p.nome)} chamado para a ${lista(p.sel)}.`)};
$('fq_pg').onclick=async()=>{const p=PICK;if(!p)return;PICK=null;const{error}=await sb.from('fila').update({mesas:[...p.sel]}).eq('id',p.id);aviso(error?'Não salvou. Tente de novo.':`${Lista(p.sel)} guardada${p.sel.size>1?'s':''} para ${pri(p.nome)}.`,!!error);await carrega()};
$('fq_qr').onclick=async()=>{if(!aberta()&&!await abre(true))return;$('fq_tela').classList.remove('hidden');document.body.style.overflow='hidden';$('fq_tx').focus()};
const fechaQR=()=>{$('fq_tela').classList.add('hidden');document.body.style.overflow='';carrega()};
$('fq_tx').onclick=fechaQR;addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('fq_tela').classList.contains('hidden'))fechaQR()});
$('fq_fecha').onclick=()=>abre(false);
$('fq_sem').onclick=()=>{const f=$('fq_form');f.classList.toggle('hidden');if(!f.classList.contains('hidden'))$('fq_fn').focus()};
// Cadastro no portão: põe na fila ou senta direto. O Clube só entra se o cliente disser que quer.
// Digitou o WhatsApp de quem já é do Clube: avisa a recepção, com o prêmio se houver.
$('fq_fz').oninput=()=>{const z=dig($('fq_fz').value),m=z.length>=10&&membros().find(x=>x.zap===z);$('fq_cli').innerHTML=m?`${esc(pri(m.nome))} já é do Clube. ${selo(z)} ${zapPremio(z,m.nome)}`:''};
$('fq_fc').onchange=()=>$('fq_niv').classList.toggle('hidden',!$('fq_fc').checked);
function lido(){const z=dig($('fq_fz').value),nome=$('fq_fn').value.trim(),clube=$('fq_fc').checked,d=$('fq_fd').value,m=$('fq_fm').value;
  if(nome.length<2)return aviso('Escreva o nome.',true);
  if(z&&(z.length<10||z.length>11))return aviso('WhatsApp: DDD + número, ou deixe em branco.',true);
  if(clube&&!z)return aviso('Para entrar no Clube, precisa do WhatsApp.',true);
  if(z&&F.some(x=>x.zap===z))return aviso('Esse WhatsApp já está na fila.',true);
  return{nome:nome.slice(0,80),zap:z,pessoas:Math.min(40,Math.max(1,+$('fq_fp').value||2)),clube,aniv:d&&m?m+'-'+d:null}}
async function noClube(x){if(!x.clube)return'';const{error}=await sb.from('membros').insert({nome:x.nome,zap:x.zap,aniv:x.aniv,aceita_avisos:true,origem:'portao'});
  return !error?' Entrou no Clube.':error.code==='23505'?' Já era do Clube.':' O cadastro no Clube não salvou.'}
const limpa=()=>{$('fq_form').reset();$('fq_cli').innerHTML='';$('fq_niv').classList.add('hidden');$('fq_form').classList.add('hidden')};
$('fq_form').addEventListener('submit',async e=>{e.preventDefault();const x=lido();if(!x||ocupado)return;ocupado=true;
  try{const{error}=await sb.from('fila').insert({nome:x.nome,zap:x.zap,pessoas:x.pessoas,origem:'equipe'});
    if(error)return aviso('Não salvou. Tente de novo.',true);const c=await noClube(x);limpa();aviso(`${pri(x.nome)} está na fila.${c}`);await carrega()}finally{ocupado=false}});
$('fq_dir').onclick=()=>{const x=lido();if(!x)return;aviso('');PICK={novo:x,nome:x.nome,p:x.pessoas,sel:new Set()};mapa();$('fq_card').scrollIntoView({block:'start',behavior:'smooth'})};
async function senta(p){if(ocupado)return;ocupado=true;
  try{await carrega();const ms=[...p.sel],pr=presas(),x=p.novo,pego=ms.find(n=>pr.has(n));
    if(pego){aviso(`A mesa ${pad(pego)} acabou de ser separada para ${pr.get(pego).nome}.`,true);p.sel.delete(pego);mapa();return}
    const{error}=await sb.from('fila').insert({nome:x.nome,zap:x.zap,pessoas:x.pessoas,origem:'direto',status:'sentou',sentou_em:new Date().toISOString(),mesas:ms});
    if(error)return aviso('Não salvou. Tente de novo.',true);
    const r=await sb.from('mesa_livre').delete().eq('data',hoje()).in('numero',ms),c=await noClube(x);
    PICK=null;limpa();aviso(`${pri(x.nome)} está na ${lista(ms)}.${c}${r.error?' Toque na mesa para tirar do verde.':''}`,!!r.error);await carrega();$('fq_msg').scrollIntoView({block:'center',behavior:'smooth'})}finally{ocupado=false}}
let conf=0;$('fq_tudo').onclick=async()=>{const b=$('fq_tudo');if(!conf){conf=setTimeout(()=>{conf=0;b.textContent='Salão vazio: marcar todas livres'},4000);b.textContent='Toque de novo para confirmar';return}
  clearTimeout(conf);conf=0;b.textContent='Salão vazio: marcar todas livres';const p=presas(),{error}=await sb.from('mesa_livre').upsert(MustaMapa.NUMS.filter(n=>!p.has(n)&&!RESV.has(n)).map(n=>({numero:n,data:hoje()})),{onConflict:'data,numero'});
  aviso(error?'Não salvou. Tente de novo.':'Salão marcado como vazio. As mesas de reserva seguem guardadas.',!!error);await carrega()};
return{carrega}}
})();
