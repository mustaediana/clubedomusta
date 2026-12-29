// Etiquetas adesivas das reservas (impressora térmica do caixa). Uma reserva por etiqueta, só preto.
// A medida do rolo fica guardada no computador que imprime (localStorage), não no banco.
window.ETIQUETAS=(()=>{
  const PADRAO={w:40,h:20,cols:1,gap:2},CHAVE='musta_etiqueta',$=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const lim=(v,a,b,p)=>{v=parseFloat(String(v).replace(',','.'));return v>=a&&v<=b?v:p};
  const limpa=c=>({w:lim(c.w,20,110,PADRAO.w),h:lim(c.h,12,150,PADRAO.h),cols:Math.round(lim(c.cols,1,4,1)),gap:lim(c.gap,0,10,PADRAO.gap)});
  const medida=()=>{try{return limpa({...PADRAO,...JSON.parse(localStorage.getItem(CHAVE)||'{}')})}catch{return{...PADRAO}}};
  const guarda=m=>{try{localStorage.setItem(CHAVE,JSON.stringify(m))}catch{}};

  // "MARIA clara souza" -> "Maria"; se houver outra Maria no dia, "Maria Souza".
  const cap=p=>p.charAt(0).toLocaleUpperCase('pt-BR')+p.slice(1).toLocaleLowerCase('pt-BR');
  const partes=n=>String(n||'').trim().split(/\s+/).map(cap);
  const primeiro=p=>/^(dona|seu|dra?\.?|sra?\.?)$/i.test(p[0])&&p[1]?p[0]+' '+p[1]:p[0];
  const chave=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function nomes(lista){const ps=lista.map(r=>partes(r.nome)),pr=ps.map(primeiro),n={};pr.forEach(x=>n[chave(x)]=(n[chave(x)]||0)+1);
    return pr.map((x,i)=>{const u=ps[i].at(-1);return n[chave(x)]>1&&!x.endsWith(u)?x+' '+u:x})}

  let ctx;const larg=t=>{ctx=ctx||document.createElement('canvas').getContext('2d');ctx.font='600 100px Poppins,sans-serif';return ctx.measureText(t).width/100};
  function uma(r,nome,m){const u=Math.min(m.w/40,m.h/20),mx=1.8*u,tam=Math.min(m.h*.36,(m.w-2*mx)*.97/larg(nome));
    const ms=(r.mesas||[]).map(Number).sort((a,b)=>a-b),pe=[r.hora.slice(0,5).replace(':','h').replace('h00','h'),ms.length?(ms.length>1?'Mesas ':'Mesa ')+ms.join('+'):r.pessoas+(r.pessoas>1?' pessoas':' pessoa')].join(' · ');
    const lp=Math.min(2.3*u,(m.w-2*mx-12.6*u)*.97/larg(pe)); // rodapé cabe ao lado da marca, mesmo com três mesas
    return `<div class="etq" style="width:${m.w}mm;height:${m.h}mm;padding:${1.3*u}mm ${mx}mm;--u:${u}mm"><div class="etq-m">Boas-vindas ao Musta,</div><div class="etq-n" style="font-size:${tam.toFixed(2)}mm">${esc(nome)}</div><div class="etq-m">Que bom ter você aqui!</div><div class="etq-p"><img src="img/logo-preto.png" alt="Musta"><span style="font-size:${lp.toFixed(2)}mm">${esc(pe)}</span></div></div>`}
  function html(lista,m,todas){const ns=nomes(todas||lista),ref=todas||lista,et=lista.map(r=>uma(r,ns[ref.indexOf(r)],m));let h='';
    for(let i=0;i<et.length;i+=m.cols)h+=`<div class="etq-pg" style="gap:${m.gap}mm">${et.slice(i,i+m.cols).join('')}</div>`;return h}
  const fontes=()=>Promise.race([Promise.all(['500 20px Poppins','600 20px Poppins'].map(f=>document.fonts.load(f,'Aã'))).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);

  // O tamanho da página só vale durante a impressão das etiquetas; a plaquinha em papel continua em A4.
  function limpar(){$('etq_page')?.remove();$('printwrap')?.classList.remove('etqs')}
  async function imprimir(lista,todas){if(!lista.length)return;const m=medida();await fontes();
    let w=$('printwrap');if(!w){w=document.createElement('div');w.id='printwrap';document.body.append(w)}
    limpar();const s=document.createElement('style');s.id='etq_page';s.textContent=`@page{size:${m.w*m.cols+m.gap*(m.cols-1)}mm ${m.h}mm;margin:0}`;document.head.append(s);
    w.classList.add('etqs');w.innerHTML=html(lista,m,todas);await Promise.all([...w.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
    window.print()}
  window.addEventListener('afterprint',limpar);

  const TESTE={nome:'Teste',hora:'19:00',pessoas:4,mesas:[12]};
  let pega=()=>[];
  const fila=()=>pega().filter(r=>r.status==='confirmada');
  async function previa(){if($('etq_card').classList.contains('hidden'))return;const f=fila(),m=medida();await fontes();
    const l=f.length?f:[TESTE],z=Math.min(3,300/(m.w*3.78));
    $('etq_prev').innerHTML=`<div style="zoom:${z}">${uma(l[0],nomes(l)[0],m)}</div>`;
    $('etq_go').textContent=f.length?`Imprimir ${f.length} etiqueta${f.length>1?'s':''}`:'Nenhuma reserva para imprimir';$('etq_go').disabled=!f.length}
  function ligar(fn){pega=fn;const m=medida(),c={etq_w:'w',etq_h:'h',etq_c:'cols',etq_g:'gap'};
    for(const id in c){$(id).value=m[c[id]];$(id).addEventListener('input',()=>{guarda(limpa({w:$('etq_w').value,h:$('etq_h').value,cols:$('etq_c').value,gap:$('etq_g').value}));previa()})}
    $('etqs').onclick=()=>{$('etq_card').classList.toggle('hidden');previa()};
    $('etq_go').onclick=()=>imprimir(fila());$('etq_t').onclick=()=>imprimir(Array(medida().cols).fill(TESTE));
    document.addEventListener('click',e=>{const b=e.target.closest('button[data-etq]');if(!b)return;const t=pega().filter(r=>r.status!=='cancelada'),r=t.find(x=>String(x.id)===b.dataset.etq);if(r)imprimir([r],t)})}
  return{ligar,previa,limpar,html,medida,nomes}})();
