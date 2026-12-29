// Aba Música do painel da equipe (agenda dos cantores)
window.MustaMusica=({sb,esc,fone,dig,hoje,addD})=>{
const $=i=>document.getElementById(i),pad=n=>String(n).padStart(2,'0');
const MES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],SEM=['dom','seg','ter','qua','qui','sex','sáb'];
const dow=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d).getDay()},curta=s=>`${SEM[dow(s)]} ${s.slice(8)}/${s.slice(5,7)}`;
const hm=h=>h?h.slice(0,5).replace(':','h').replace('h00','h'):'',reais=v=>(+v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),num=v=>{v=String(v||'').trim();if(!v)return null;const n=+(v.includes(',')?v.replace(/\./g,'').replace(',','.'):/\.\d{3}$/.test(v)?v.replace(/\./g,''):v);return Number.isFinite(n)&&n>=0?n:null};
const ST={analise:'Em análise',aceito:'Confirmado',recusado:'Recusado',cancelado:'Cancelado'};
let P=[],K=[],CARD=null,DIAS={},ESP={},CFG={},MV='',SEL='',ligado=false,FORM=null;
const cant=id=>K.find(k=>k.id===id)||{nome:'?',zap:''};
const abre=d=>d in ESP?ESP[d]:dow(d)>1,noite=d=>abre(d)&&(d in DIAS?DIAS[d]:(CFG.musica_semana||[]).includes(dow(d)));
const fora=p=>!!cant(p.cantor).nao_chamar&&p.status!=='aceito';
const doDia=d=>P.filter(p=>p.data===d&&!fora(p)),show=d=>P.find(p=>p.data===d&&p.status==='aceito'),pend=()=>P.filter(p=>p.status==='analise'&&!fora(p)&&p.data>=hoje()).sort((a,b)=>a.data.localeCompare(b.data)||a.id-b.id);
const editando=()=>!!FORM||!!document.activeElement?.closest('#v-musica input,#v-musica select,#v-musica textarea');

async function carrega(){
  const[p,k,d,c,e,m]=await Promise.all([sb.from('musica_pedidos').select('*').order('data'),sb.from('cantores').select('*').order('nome'),sb.from('musica_dias').select('*'),sb.from('config').select('*').eq('id',1).maybeSingle(),sb.from('dias_especiais').select('*'),sb.from('musica_cardapio').select('*').order('versao',{ascending:false}).limit(1)]);
  ligado=!p.error&&!k.error&&!d.error&&!!c.data&&'musica_semana' in c.data;
  $('mu_off').classList.toggle('hidden',ligado);$('mu_on').classList.toggle('hidden',!ligado);if(!ligado)return;
  P=p.data;K=k.data;CFG=c.data;DIAS={};d.data.forEach(x=>DIAS[x.data]=x.aberto);ESP={...(window.MUSTA?.DIAS_ESPECIAIS||{})};(e.data||[]).forEach(x=>ESP[x.data]=x.aberto);CARD=m.data?.[0]||null;
  if(!MV){MV=hoje().slice(0,7);for(let i=0;i<60;i++){const d=addD(hoje(),i);if(show(d)||noite(d)){MV=d.slice(0,7);break}}}
  desenha()}
function msg(t,bad){$('mu_msg').className='msg '+(bad?'bad':'ok');$('mu_msg').textContent=t}
async function grava(q,ok){const{error}=await q;if(error){msg(/musica_um_por_noite/.test(error.message)?'Essa noite já tem cantor confirmado.':/musica_sem_repetir/.test(error.message)?'Esse cantor já está nessa data.':/cantores_zap/.test(error.message)?'Esse WhatsApp já tem cadastro. Escolha o nome na lista.':'Não salvou. Tente de novo.',true);await carrega();return false}FORM=null;if(ok)msg(ok);await carrega();return true}

const quando=t=>new Date(t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',',' às');
const ig=s=>{const h=String(s||'').replace(/^.*instagram\.com\//i,'').replace(/^@/,'').split(/[/?]/)[0];return /^[\w.]{1,40}$/.test(h)?h:''};
const url=s=>{const u=/^https?:\/\//i.test(s||'')?s:s&&/^[\w-]+(\.[\w-]+)+/.test(s)?'https://'+s:'';return u};
const sobre=k=>[k.formacao,k.estilo].filter(Boolean).map(esc).join(' · ');
const links=k=>`<a href="https://wa.me/55${esc(k.zap)}" target="_blank" rel="noopener">${esc(fone(k.zap))}</a>${ig(k.instagram)?` · <a href="https://instagram.com/${ig(k.instagram)}" target="_blank" rel="noopener">@${ig(k.instagram)}</a>`:k.instagram?' · '+esc(k.instagram):''}${url(k.video)?` · <a href="${esc(url(k.video))}" target="_blank" rel="noopener">Ver vídeo</a>`:''}`;
const campos=(h,v)=>`<div class="two"><div><label>Horário<input name="hora" type="time" value="${esc((h||'').slice(0,5))}"></label></div><div><label>Cachê (R$)<input name="valor" inputmode="decimal" required placeholder="0,00" value="${v!=null?esc(String(v).replace('.',',')):''}"></label></div></div>`;

function texto(p){const n=cant(p.cantor).nome,d=curta(p.data);
  return p.status==='aceito'?`Olá, ${n}! Aqui é do Musta. Sua apresentação foi aprovada: ${d}${p.hora?', às '+hm(p.hora):''}.${p.valor!=null?' Cachê combinado: '+reais(p.valor)+'.':''} Você confirma a data e o valor? Responda SIM.`:p.status==='recusado'?`Olá, ${n}! Aqui é do Musta. Agradecemos o seu interesse. Desta vez não conseguimos fechar a data ${d}. Seu cadastro continua com a gente e você pode escolher outra data: clubedomusta.com.br/cantores.html`:`Olá, ${n}! Aqui é do Musta. A data ${d} precisou ser cancelada.`}
const cardTxt=p=>{const c=CARD?.conteudo||{},k=cant(p.cantor),so=(p.formacao||k.formacao)==='Solo';return `Olá, ${k.nome}! Este é o cardápio de cantor do Musta para ${curta(p.data)}.\n\n*Comidas*\n${((so?c.solo:c.grupo)||[]).map(x=>'- '+x).join('\n')}\n\n*Bebidas*\n${(c.bebidas||[]).map(x=>'- '+x).join('\n')}\n\n*Combinados*\n${(c.regras||[]).map(x=>'- '+x).join('\n')}\n\nVocê está de acordo? Responda SIM.`};
const linkZap=(p,t)=>`https://wa.me/55${esc(cant(p.cantor).zap)}?text=${encodeURIComponent(t)}`;
const pixDif=p=>p.pix&&cant(p.cantor).pix&&p.pix!==cant(p.cantor).pix;
const pixTxt=p=>{const k=cant(p.cantor);return k.pix?`Pix: <b>${esc(k.pix)}</b>${k.pix_nome?' · '+esc(k.pix_nome):''}`:'<b class="bad">Falta a chave Pix</b> (preencha no cadastro abaixo)'};
const btAvisa=p=>`<a class="btn ${p.avisado?'ghost':'y'}" data-mu="avisa" data-id="${p.id}" href="https://wa.me/55${esc(cant(p.cantor).zap)}?text=${encodeURIComponent(texto(p))}" target="_blank" rel="noopener">${p.avisado?'Avisar de novo':'Avisar no WhatsApp'}</a>`;
function item(p,comData){const k=cant(p.cantor),riv=P.filter(x=>x.data===p.data&&x.status==='analise'&&!fora(x)&&x.id!==p.id).length,oc=show(p.data);
  const f=FORM&&FORM.id===p.id;
  return `<li><div><div class="nm">${comData?`<span class="badge">${curta(p.data)}</span> `:''}${esc(k.nome)}</div><div>${sobre({...k,formacao:p.formacao||k.formacao})}</div><div class="sm">${links(k)}</div>${p.aceite_em?`<div class="sm">✓ Aceitou o cardápio de cantor em ${quando(p.aceite_em)}</div>`:p.status==='aceito'?'<div class="sm">Marcado pela equipe, sem aceite do cardápio</div>':''}${k.recado&&p.status==='analise'?`<div class="sm">“${esc(k.recado)}”</div>`:''}
    <div class="sm"><b>${ST[p.status]}</b>${p.hora?' · '+hm(p.hora):''}${p.valor!=null?' · cachê '+reais(p.valor):''}${p.status==='aceito'?p.confirmou?' · <span class="ok">cantor confirmou</span>':p.avisado?' · esperando o SIM do cantor':'':''}${p.status==='analise'&&riv?` · mais ${riv} na mesma data`:''}</div></div>
    <div class="row">${p.status==='analise'?(oc?'<span class="sm">Noite já fechada</span>':`<button type="button" class="y" data-mu="abre" data-id="${p.id}">Aceitar</button>`)+`<button type="button" class="ghost" data-mu="recusa" data-id="${p.id}">Recusar</button><button type="button" class="ghost" data-mu="nao" data-id="${k.id}">Não chamar mais</button>`:btAvisa(p)}${p.status==='aceito'?`<button type="button" class="ghost" data-mu="abre" data-id="${p.id}">Horário e cachê</button>${p.confirmou?'':`<button type="button" class="ghost" data-mu="confirmou" data-id="${p.id}">Cantor confirmou</button>`}<a class="btn ghost" href="${linkZap(p,cardTxt(p))}" target="_blank" rel="noopener">Mandar cardápio</a>${p.pago_em?'':`<button type="button" class="ghost" data-mu="cancela" data-id="${p.id}">Cancelar</button>`}`:''}</div>
    ${f?`<form class="mform" data-mu="aceita" data-id="${p.id}">${campos(p.hora,p.valor)}<p class="sm">O cachê vai na mensagem para o cantor confirmar. No site ele não aparece.${riv?' Quem pediu a mesma data será recusado, e você avisa pelo WhatsApp.':''}</p><div class="row"><button class="y">${p.status==='aceito'?'Salvar':'Confirmar '+curta(p.data)}</button><button type="button" class="ghost" data-mu="fecha">Voltar</button></div></form>`:''}</li>`}

const noDia=t=>!!t&&hoje(new Date(t))===hoje(),shows2=()=>P.filter(p=>p.status==='aceito'&&!p.veio&&(p.data===hoje()||p.data===addD(hoje(),1))).sort((a,b)=>a.data.localeCompare(b.data));
const qdo=d=>d===hoje()?'hoje':'amanhã';
const preTxt=p=>`Olá, ${cant(p.cantor).nome}! Aqui é do Musta. Estamos confirmando a sua apresentação ${qdo(p.data)}, ${curta(p.data)}${p.hora?', às '+hm(p.hora):''}. Você confirma a sua presença? Responda SIM. Se houver algum imprevisto, pedimos que nos avise o quanto antes. Lembramos que o som é ambiente, em um volume que permita aos clientes conversar e ao garçom atender as mesas. Até lá!`;
function presenca(){const s=shows2(),vagos=[hoje(),addD(hoje(),1)].filter(d=>!show(d)&&P.some(p=>p.data===d&&p.furou));
  $('mu_preb').classList.toggle('hidden',!s.length&&!vagos.length);
  $('mu_pre').innerHTML=s.map(p=>{const ok=noDia(p.presenca_em),ped=noDia(p.pediu_em);
    return `<li><div><div class="nm"><span class="badge">${qdo(p.data)}</span> ${esc(cant(p.cantor).nome)}${p.hora?' · '+hm(p.hora):''}</div><div class="sm">${links(cant(p.cantor))}</div><div class="${ok?'ok':ped?'':'bad'}" style="font-weight:700">${ok?'✓ Confirmou que vem':ped?'Esperando a resposta':p.presenca_em&&p.data===hoje()?'Confirmou antes. Falta confirmar hoje':'Falta pedir a confirmação'}</div></div>
    <div class="row">${ok?'':`<a class="btn ${ped?'ghost':'y'}" data-mu="pede" data-id="${p.id}" href="${linkZap(p,preTxt(p))}" target="_blank" rel="noopener">${ped?'Pedir de novo':'Pedir confirmação'}</a><button type="button" class="${ped?'y':'ghost'}" data-mu="vem" data-id="${p.id}">Confirmou que vem</button>`}${FORM&&FORM.fura===p.id?'':`<button type="button" class="ghost" data-mu="fura" data-id="${p.id}">Não vem</button>`}</div>${furaBox(p)}</li>`}).join('')+vagos.map(d=>{
    const fur=new Set(P.filter(p=>p.data===d&&p.furou).map(p=>p.cantor)),q=new Set(P.filter(p=>p.data===d&&p.status==='recusado').map(p=>p.cantor)),l=K.filter(k=>!fur.has(k.id)&&!k.nao_chamar).sort((a,b)=>q.has(b.id)-q.has(a.id)||a.nome.localeCompare(b.nome)).slice(0,8);
    return `<li><div style="flex:1 1 100%"><div class="nm bad"><span class="badge">${qdo(d)}</span> Sem cantor. Chame outro:</div><ul class="list">${l.map(k=>`<li><div><b>${esc(k.nome)}</b><div class="sm">${sobre(k)}${q.has(k.id)?' · <b>tinha pedido esta data</b>':''}</div></div><a class="btn y" href="https://wa.me/55${esc(k.zap)}?text=${encodeURIComponent(`Olá, ${k.nome}! Aqui é do Musta. Abriu uma data de música ao vivo ${qdo(d)}, ${curta(d)}. Você tem disponibilidade? Aguardamos o seu retorno o quanto antes.`)}" target="_blank" rel="noopener">Chamar</a></li>`).join('')||'<li class="sm">Nenhum outro cantor cadastrado.</li>'}</ul><button type="button" class="ghost" style="margin-top:10px" data-mu="porem" data-d="${d}">Já achei, pôr na agenda</button></div></li>`}).join('')}
const furaBox=p=>FORM&&FORM.fura===p.id?`<div class="mform">${esc(cant(p.cantor).nome)} não vem? O show sai da agenda e dos pagamentos, e fica anotado no cadastro que furou.<div class="row" style="margin-top:8px"><button type="button" data-mu="fura2" data-id="${p.id}">Sim, não vem</button><button type="button" class="ghost" data-mu="fecha">Voltar</button></div></div>`:'';
function badge(){const n=pend().length+shows2().filter(p=>!noDia(p.presenca_em)).length,a=document.querySelector('nav.top a[data-v="musica"]');a.innerHTML='Música'+(n?`<span class="nav-n">${n}</span>`:'')}
function desenha(){badge();
  const h=hoje(),pe=pend(),av=P.filter(p=>p.status!=='analise'&&!fora(p)&&!p.avisado&&p.data>=h),prox=P.filter(p=>p.status==='aceito'&&p.data>=h);
  $('mu_pend').innerHTML=pe.length?pe.map(p=>item(p,true)).join(''):'<li class="sm">Nenhum pedido esperando resposta.</li>';
  $('mu_avb').classList.toggle('hidden',!av.length);$('mu_av').innerHTML=av.map(p=>item(p,true)).join('');
  $('mu_res').textContent=`${pe.length} para responder · ${prox.length} show${prox.length===1?'':'s'} confirmado${prox.length===1?'':'s'}`;
  presenca();cal();dia();pagamentos();lista();cardapio();
  $('mu_sem').innerHTML=SEM.map((s,i)=>i<2?'':`<button type="button" data-mu="sem" data-i="${i}" class="${(CFG.musica_semana||[]).includes(i)?'on':''}" aria-pressed="${(CFG.musica_semana||[]).includes(i)}">${s}</button>`).join('')}
function pagamentos(){const h=hoje(),l=P.filter(p=>p.status==='aceito'&&(p.data>=h||!p.pago_em||p.data>=addD(h,-7))).sort((a,b)=>a.data.localeCompare(b.data)),m=P.filter(p=>p.status==='aceito'&&p.data.startsWith(MV)),so=a=>a.reduce((s,p)=>s+(+p.valor||0),0);
  $('mu_ptot').textContent=`${MES[+MV.slice(5)-1]}: ${reais(so(m.filter(p=>!p.pago_em)))} a pagar · ${reais(so(m.filter(p=>p.pago_em)))} pago`;
  $('mu_pag').innerHTML=l.length?l.map(p=>{const k=cant(p.cantor);return `<li><div><div class="nm"><span class="badge">${p.data===h?'hoje':curta(p.data)}</span> ${esc(k.nome)} · ${p.valor!=null?reais(p.valor):'<span class="bad">falta o cachê</span>'}</div><div>${pixTxt(p)}</div>${pixDif(p)?`<div class="bad" style="font-weight:700">Atenção: no último pedido veio outro Pix (${esc(p.pix)}${p.pix_nome?', '+esc(p.pix_nome):''}). Confirme com o cantor por telefone antes de pagar.</div>`:''}<div class="sm"><b>${p.pago_em?'Pago em '+quando(p.pago_em):p.veio?'Veio, falta pagar':p.data<=h?'Falta conferir se veio':'Agendado'}</b></div></div>
    <div class="row">${k.pix&&!p.pago_em?`<button type="button" class="ghost" data-mu="pix" data-id="${k.id}">Copiar Pix</button>`:''}${p.pago_em?`<button type="button" class="ghost" data-mu="despaga" data-id="${p.id}">Desfazer</button>`:p.data<=h?p.veio?(p.valor!=null?`<button type="button" class="y" data-mu="paga" data-id="${p.id}">Marcar como pago</button>`:''):`<button type="button" class="y" data-mu="veio" data-id="${p.id}">Veio tocar</button>${p.data<hoje()?`<button type="button" class="ghost" data-mu="fura" data-id="${p.id}">Não veio</button>`:''}`:''}</div>${p.data<hoje()?furaBox(p):''}</li>`}).join(''):'<li class="sm">Nenhum show confirmado ainda.</li>'}
const PARTES=[['solo','Comidas para quem vem sozinho'],['grupo','Comidas para dupla, trio ou quarteto'],['bebidas','Bebidas'],['regras','Combinados da casa']];
function cardapio(){if(document.activeElement?.closest('#mu_card'))return;const c=CARD?.conteudo||{};
  $('mu_card').innerHTML=`<p class="sm" style="margin:0 0 8px">É o que o cantor lê e aceita antes de o pedido chegar aqui. Um item por linha. Quando você salva, os próximos aceitam o novo; quem já aceitou continua com o antigo registrado.${CARD?` Em uso desde ${quando(CARD.criado_em)}.`:''}</p><form data-mu="cardapio"><div class="grid2">${PARTES.map(([k,t])=>`<label>${t}<textarea name="${k}" rows="7">${esc((c[k]||[]).join('\n'))}</textarea></label>`).join('')}</div><button class="y" style="margin-top:12px">Salvar cardápio de cantor</button></form>`}
function cal(){const[y,m]=MV.split('-').map(Number),n=new Date(y,m,0).getDate();let g='<span></span>'.repeat(new Date(y,m-1,1).getDay());
  for(let i=1;i<=n;i++){const d=`${MV}-${pad(i)}`,s=show(d),np=doDia(d).filter(p=>p.status==='analise').length,fx=(CFG.musica_fixa||{})[dow(d)];let c='sem',t='';
    if(s){c='show';t=esc(cant(s.cantor).nome)}else if(d<hoje()){}else if(!abre(d)){t='<span class="lg">fechado</span>'}else if(np){c='pede';t=np+(np>1?' pedidos':' pedido')}else if(noite(d)){c='aberta';t='livre'}else if(fx){c='kar';t='<span class="lg">karaokê</span>'}
    g+=`<button type="button" data-mu="dia" data-d="${d}" class="${c}${d===SEL?' sel':''}" aria-label="${curta(d)} ${t.replace(/<[^>]+>/g,'')}">${i}<small>${t}</small></button>`}
  $('mu_cal').innerHTML=`<div class="mtop"><button type="button" data-mu="mes" data-n="-1" aria-label="Mês anterior">‹</button><b>${MES[m-1]} ${y}</b><button type="button" data-mu="mes" data-n="1" aria-label="Próximo mês">›</button></div><div class="msem">${SEM.map(s=>`<span>${s}</span>`).join('')}</div><div class="mdias eq">${g}</div>`}
function dia(){const el=$('mu_dia');if(!SEL){el.innerHTML='<p class="sm" style="margin:0">Toque num dia para ver quem toca, abrir ou fechar a noite, ou colocar um cantor.</p>';return}
  const l=doDia(SEL).filter(p=>p.status!=='cancelado'),s=show(SEL),ab=noite(SEL),fut=SEL>=hoje(),fx=(CFG.musica_fixa||{})[dow(SEL)];
  el.innerHTML=`<h3>${curta(SEL)}</h3><p class="sm" style="margin:0 0 8px">${!abre(SEL)?'O Musta está fechado neste dia.':s?'Noite fechada com cantor.':ab?'Aberta para os cantores escolherem no site.':fx?esc(fx)+'. Não aparece para os cantores escolherem.':'Sem música ao vivo. Não aparece para os cantores escolherem.'}</p>
  <ul class="list">${l.map(p=>item(p)).join('')}</ul>
  ${abre(SEL)&&!s&&fut?`<div class="row" style="margin-top:12px"><button type="button" class="y" data-mu="por">Pôr um cantor</button><button type="button" class="ghost" data-mu="abrefecha">${ab?'Fechar esta noite para música':'Abrir esta noite para música'}</button></div>`:''}
  ${FORM&&FORM.novo?`<form class="mform" data-mu="novo" style="margin-top:12px"><label>Cantor<select name="cantor"><option value="">Novo cadastro</option>${K.filter(k=>!k.nao_chamar).map(k=>`<option value="${k.id}">${esc(k.nome)}</option>`).join('')}</select></label><div class="two nv"><div><label>Nome<input name="nome" maxlength="80"></label></div><div><label>WhatsApp com DDD<input name="zap" inputmode="tel"></label></div></div>${campos()}<div class="row" style="margin-top:12px"><button class="y">Confirmar ${curta(SEL)}</button><button type="button" class="ghost" data-mu="fecha">Voltar</button></div></form>`:''}`}
function lista(){const q=$('mu_q').value.trim().toLowerCase(),r=K.filter(k=>!q||[k.nome,k.estilo,k.formacao,k.zap].join(' ').toLowerCase().includes(q));
  $('mu_tot').textContent=`${K.length} cadastro${K.length===1?'':'s'}`;
  $('mu_k').innerHTML=r.length?r.map(k=>{const a=P.filter(p=>p.cantor===k.id&&p.status==='aceito'),ja=a.filter(p=>p.data<hoje()||p.veio).length,px=a.find(p=>p.data>=hoje()),fu=P.filter(p=>p.cantor===k.id&&p.furou).length,ap=FORM&&FORM.apaga===k.id;
    return `<li><div style="flex:1 1 260px"><div class="nm">${esc(k.nome)}${k.nao_chamar?' <span class="st re">Não chamar mais</span>':''}</div><div>${sobre(k)}</div><div class="sm">${links(k)}</div><div class="sm">Tocou ${ja} ${ja===1?'vez':'vezes'}${px?' · próxima: '+curta(px.data):''}${fu?` · <b class="bad">furou ${fu} ${fu===1?'vez':'vezes'}</b>`:''}</div></div>
    <form class="row" data-mu="nota" data-id="${k.id}" style="flex:1 1 100%;order:3"><input name="pix" maxlength="100" placeholder="Chave Pix" aria-label="Chave Pix de ${esc(k.nome)}" value="${esc(k.pix||'')}" style="flex:1 1 150px"><input name="pix_nome" maxlength="80" placeholder="Quem recebe" aria-label="Quem recebe o Pix de ${esc(k.nome)}" value="${esc(k.pix_nome||'')}" style="flex:1 1 130px"><input name="nota" maxlength="300" placeholder="Nota da casa (só a equipe vê)" aria-label="Nota da casa sobre ${esc(k.nome)}" value="${esc(k.nota||'')}" style="flex:1 1 160px"><button class="ghost">Salvar</button></form>
    ${ap?`<div class="mform">Apagar ${esc(k.nome)} com todas as datas e pagamentos registrados? Não dá para desfazer.<div class="row" style="margin-top:8px"><button type="button" data-mu="apaga2" data-id="${k.id}">Apagar</button><button type="button" class="ghost" data-mu="fecha">Voltar</button></div></div>`:`<div class="row"><button type="button" class="ghost" data-mu="${k.nao_chamar?'sim':'nao'}" data-id="${k.id}">${k.nao_chamar?'Voltar a chamar':'Não chamar mais'}</button><button type="button" class="ghost" data-mu="apaga" data-id="${k.id}">Apagar</button></div>`}</li>`}).join(''):'<li class="sm">Nenhum cadastro.</li>'}
$('mu_q').addEventListener('input',lista);

$('v-musica').addEventListener('click',async e=>{const b=e.target.closest('[data-mu]');if(!b||b.tagName==='FORM')return;const a=b.dataset.mu,id=b.dataset.id,T=sb.from.bind(sb);
  if(a==='avisa'){await T('musica_pedidos').update({avisado:true}).eq('id',id);carrega();return}
  if(a==='pede'){await T('musica_pedidos').update({pediu_em:new Date().toISOString()}).eq('id',id);carrega();return}
  if(a==='fura'){FORM={fura:+id};desenha();return}
  if(a==='porem'){SEL=b.dataset.d;MV=SEL.slice(0,7);FORM={novo:true};desenha();$('mu_dia').scrollIntoView({block:'center'});return}
  if(a==='dia'){SEL=b.dataset.d;FORM=null;cal();dia();return}
  if(a==='mes'){const[y,m]=MV.split('-').map(Number),d=new Date(y,m-1+(+b.dataset.n),1);MV=d.getFullYear()+'-'+pad(d.getMonth()+1);cal();pagamentos();return}
  if(a==='abre'){FORM={id:+id};desenha();const box=b.closest('ul')?.id;(box?$(box):$('mu_dia')).querySelector('.mform input')?.focus();return}
  if(a==='pix'){const k=cant(id);try{await navigator.clipboard.writeText(k.pix);msg('Pix de '+k.nome+' copiado: '+k.pix)}catch(_){msg('Não copiou. O Pix é '+k.pix,true)}return}
  if(a==='por'){FORM={novo:true};dia();return}
  if(a==='apaga'){FORM={apaga:id};lista();return}
  if(a==='fecha'){FORM=null;desenha();return}
  b.disabled=true;
  if(a==='recusa')await grava(T('musica_pedidos').update({status:'recusado',avisado:false}).eq('id',id),'Recusado. Agora avise pelo WhatsApp.');
  else if(a==='cancela')await grava(T('musica_pedidos').update({status:'cancelado',avisado:false}).eq('id',id),'Cancelado. A noite voltou a ficar livre no site. Avise o cantor.');
  else if(a==='vem')await grava(T('musica_pedidos').update({presenca_em:new Date().toISOString(),confirmou:true,avisado:true}).eq('id',id),'Presença confirmada.');
  else if(a==='fura2')await grava(T('musica_pedidos').update({status:'cancelado',furou:true,avisado:true}).eq('id',id),'Anotado que não vem. A data ficou livre.');
  else if(a==='confirmou')await grava(T('musica_pedidos').update({confirmou:true,avisado:true}).eq('id',id),'Cantor confirmou a data e o cachê.');
  else if(a==='veio')await grava(T('musica_pedidos').update({veio:true}).eq('id',id),'Marcado que veio. Agora é só pagar.');
  else if(a==='paga')await grava(T('musica_pedidos').update({pago_em:new Date().toISOString()}).eq('id',id),'Marcado como pago.');
  else if(a==='despaga')await grava(T('musica_pedidos').update({pago_em:null}).eq('id',id),'Voltou para a pagar.');
  else if(a==='nao')await grava(T('cantores').update({nao_chamar:true}).eq('id',id),'Pronto. Esse cantor não consegue mais pedir data, e os pedidos dele saíram da lista. Para desfazer, use "Voltar a chamar" no cadastro.');
  else if(a==='sim')await grava(T('cantores').update({nao_chamar:false}).eq('id',id),'Esse cantor voltou para a lista.');
  else if(a==='abrefecha')await grava(T('musica_dias').upsert({data:SEL,aberto:!noite(SEL)}),'Salvo.');
  else if(a==='sem'){const i=+b.dataset.i,s=new Set(CFG.musica_semana||[]);s.has(i)?s.delete(i):s.add(i);await grava(T('config').update({musica_semana:[...s].sort()}).eq('id',1),'Dias salvos.')}
  else if(a==='apaga2')await grava(T('cantores').delete().eq('id',id),'Cadastro apagado.');
  else if(a==='copia'){try{await navigator.clipboard.writeText('https://clubedomusta.com.br/cantores.html');msg('Link copiado.')}catch(_){msg('Não copiou. O link é clubedomusta.com.br/cantores.html',true)}}
  b.disabled=false});
$('v-musica').addEventListener('change',e=>{if(e.target.name==='cantor')e.target.form.querySelector('.nv').classList.toggle('hidden',!!e.target.value)});
$('v-musica').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,a=f.dataset.mu,T=sb.from.bind(sb),bt=f.querySelector('button');bt.disabled=true;
  if(a==='aceita'){const ja=P.find(p=>p.id===+f.dataset.id)?.status==='aceito';const up={hora:f.hora.value||null,valor:num(f.valor.value)};if(up.valor==null){msg('Confira o cachê. Exemplo: 350,00',true);bt.disabled=false;return}const an=P.find(p=>p.id===+f.dataset.id);if(ja&&(+an.valor!==up.valor||(an.hora||'').slice(0,5)!==(up.hora||'')))Object.assign(up,{confirmou:false,avisado:false});if(!ja)Object.assign(up,{status:'aceito',avisado:false});
    await grava(T('musica_pedidos').update(up).eq('id',f.dataset.id),ja?'Salvo.':'Confirmado! Agora avise o cantor pelo WhatsApp.')}
  else if(a==='cardapio'){const c={};PARTES.forEach(([k])=>c[k]=f[k].value.split('\n').map(x=>x.trim()).filter(Boolean));
    if(PARTES.some(([k])=>!c[k].length)){msg('Cada quadro do cardápio precisa de pelo menos um item.',true);bt.disabled=false;return}
    document.activeElement?.blur();await grava(T('musica_cardapio').insert({conteudo:c}),'Cardápio de cantor salvo.')}
  else if(a==='nota'){document.activeElement?.blur();await grava(T('cantores').update({nota:f.nota.value.trim()||null,pix:f.pix.value.trim()||null,pix_nome:f.pix_nome.value.trim()||null}).eq('id',f.dataset.id),'Cadastro salvo.')}
  else if(a==='novo'){let c=f.cantor.value;if(num(f.valor.value)==null){msg('Confira o cachê. Exemplo: 350,00',true);bt.disabled=false;return}
    if(!c){const zap=dig(f.zap.value),nome=f.nome.value.trim(),ja=K.find(k=>k.zap===zap);
      if(nome.length<2||![10,11].includes(zap.length)){msg('Preencha o nome e o WhatsApp com DDD.',true);bt.disabled=false;return}
      if(ja)c=ja.id;else{const r=await T('cantores').insert({nome,zap,origem:'equipe'}).select('id').single();if(r.error){msg('Não salvou. Tente de novo.',true);bt.disabled=false;return}c=r.data.id}}
    const px=P.find(p=>p.cantor===c&&p.data===SEL&&p.status==='analise'),v={hora:f.hora.value||null,valor:num(f.valor.value),status:'aceito',avisado:false};
    await grava(px?T('musica_pedidos').update(v).eq('id',px.id):T('musica_pedidos').insert({cantor:c,data:SEL,...v}),'Confirmado! Agora avise o cantor pelo WhatsApp.')}
  bt.disabled=false});
$('mu_share').href='https://wa.me/?text='+encodeURIComponent('Quer tocar no Musta? Escolha sua data e deixe seu cadastro: https://clubedomusta.com.br/cantores.html');
return{carrega,atualiza:()=>{if(!editando())carrega()}}};
