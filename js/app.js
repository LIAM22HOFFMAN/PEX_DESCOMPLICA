/* =============== helpers =============== */
const $ = s => document.querySelector(s);
const brl = n => (Number(n)||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const pad = (n,l=2) => String(n).padStart(l,'0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fdate = t => { const d=new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const money = v => { const n = parseFloat(String(v).replace(/\./g,'').replace(',','.')); return isNaN(n)?0:n; };
const moneyLoose = v => { const s=String(v).trim(); if(!s) return 0; const n = s.includes(',')? parseFloat(s.replace(/\./g,'').replace(',','.')) : parseFloat(s); return isNaN(n)?0:n; };
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.add('hidden'),2600); }
function openModal(html){ const m=$('#modal'); m.innerHTML=`<div class="mbox" role="dialog" aria-modal="true">${html}</div>`; m.classList.remove('hidden'); const f=m.querySelector('input,select'); if(f) setTimeout(()=>f.focus(),30); }
function closeModal(){ $('#modal').classList.add('hidden'); $('#modal').innerHTML=''; }
$('#modal').addEventListener('mousedown',e=>{ if(e.target.id==='modal') closeModal(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); });

/* =============== data (em memória) =============== */
function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const R = rng(2026);

const products = [
  ['Boldo (folhas)','Folhas e chás','pct 50 g',7.5,34,10],
  ['Camomila (flores)','Folhas e chás','pct 50 g',9.9,28,10],
  ['Erva-doce','Sementes','pct 100 g',8.0,41,12],
  ['Hortelã (folhas)','Folhas e chás','pct 50 g',6.5,22,10],
  ['Espinheira-santa','Folhas e chás','pct 100 g',12.9,15,8],
  ['Carqueja','Folhas e chás','pct 100 g',9.0,19,8],
  ['Cavalinha','Folhas e chás','pct 50 g',8.5,6,8],
  ['Hibisco (flor seca)','Folhas e chás','pct 100 g',14.9,26,10],
  ['Chá verde','Folhas e chás','pct 100 g',13.5,31,10],
  ['Unha-de-gato (casca)','Raízes e cascas','pct 100 g',16.0,12,6],
  ['Quebra-pedra','Folhas e chás','pct 50 g',9.5,17,8],
  ['Gengibre em pó','Raízes e cascas','pct 100 g',11.0,23,8],
  ['Cúrcuma (açafrão-da-terra)','Raízes e cascas','pct 100 g',10.5,38,12],
  ['Raiz de maca peruana','Raízes e cascas','pct 100 g',24.9,9,6],
  ['Ginseng em pó','Raízes e cascas','pct 50 g',29.9,4,5],
  ['Canela em pau','Especiarias','pct 50 g',12.0,20,8],
  ['Cravo-da-índia','Especiarias','pct 50 g',13.0,0,6],
  ['Alecrim (folhas)','Folhas e chás','pct 50 g',7.0,25,10],
  ['Guaraná em pó','Energéticos','pct 100 g',15.5,14,6],
  ['Própolis (extrato 30 ml)','Extratos','frasco',22.0,18,6],
  ['Tintura de catuaba','Extratos','frasco 100 ml',19.9,11,5],
  ['Babosa (gel)','Extratos','pote 200 g',14.0,7,6],
  ['Sabonete de ervas','Higiene','unid.',6.0,45,15],
  ['Mel silvestre','Mel e derivados','pote 300 g',21.0,16,8],
].map((p,i)=>({id:i+1,name:p[0],cat:p[1],unit:p[2],price:p[3],stock:p[4],min:p[5]}));

const users = [{name:'Administrador',email:'admin@raizeserva.com',pass:'123456',role:'Gerente'}];
let session = null;
const sales = [];   // {id, ts, items:[{pid,name,qty,price}], total, method, paid, change, user}
const moves = [];   // {id, ts, type:'in'|'out', desc, method, amount}
let seq = 1, mseq = 1;
const METHODS = ['Dinheiro','Pix','Cartão de débito','Cartão de crédito'];
const FUNDO = 200; // fundo de troco do dia

function seed(){
  const now = new Date();
  for(let back=29; back>=0; back--){
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()-back);
    let n = 4 + Math.floor(R()*7);
    for(let s=0;s<n;s++){
      let h = 8 + Math.floor(R()*10), m = Math.floor(R()*60);
      if(back===0){ h = 8 + Math.floor(R()*Math.max(1,Math.min(now.getHours(),17)-7)); }
      const ts = new Date(day.getFullYear(),day.getMonth(),day.getDate(),h,m).getTime();
      if(back===0 && ts>Date.now()) continue;
      const k = 1 + Math.floor(R()*3), items=[], used=new Set();
      for(let i=0;i<k;i++){
        const p = products[Math.floor(R()*products.length)];
        if(used.has(p.id)) continue; used.add(p.id);
        items.push({pid:p.id,name:p.name,qty:1+Math.floor(R()*3),price:p.price});
      }
      const total = items.reduce((a,i)=>a+i.qty*i.price,0);
      const r = R(); const method = r<.38?'Dinheiro':r<.7?'Pix':r<.85?'Cartão de débito':'Cartão de crédito';
      pushSale({ts,items,total,method,paid:total,change:0,user:'Administrador'});
    }
    if(R()<.45){
      const outs=[['Compra de fornecedor (ervas a granel)',180+Math.round(R()*220)],['Embalagens e etiquetas',35+Math.round(R()*60)],['Conta de luz',140],['Lanche da equipe',28],['Frete de mercadoria',45+Math.round(R()*40)]];
      const o = outs[Math.floor(R()*outs.length)];
      moves.push({id:mseq++,ts:new Date(day.getFullYear(),day.getMonth(),day.getDate(),9+Math.floor(R()*8),Math.floor(R()*60)).getTime(),type:'out',desc:o[0],method:'Dinheiro',amount:o[1]});
    }
  }
}
function pushSale(s){
  s.id = seq++;
  sales.push(s);
  moves.push({id:mseq++,ts:s.ts,type:'in',desc:`Venda #${pad(s.id,4)}`,method:s.method,amount:s.total,saleId:s.id});
}
seed();

/* =============== auth =============== */
let authTab='login';
function setAuth(t){
  authTab=t;
  $('#fLogin').classList.toggle('hidden',t!=='login');
  $('#fRegister').classList.toggle('hidden',t!=='register');
  $('#fForgot').classList.toggle('hidden',t!=='forgot');
  $('#authTabs').classList.toggle('hidden',t==='forgot');
  document.querySelectorAll('#authTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  $('#authTitle').textContent = t==='login'?'Entrar':t==='register'?'Criar cadastro':'Recuperar senha';
  $('#authSub').textContent = t==='login'?'Acesso exclusivo para funcionários.':t==='register'?'Preencha os dados para liberar seu acesso.':'Informe seu e-mail e enviaremos um link para criar uma nova senha.';
}
$('#authTabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setAuth(b.dataset.t); });
$('#goForgot').onclick=()=>setAuth('forgot');
$('#backLogin').onclick=()=>setAuth('login');

$('#fLogin').addEventListener('submit',e=>{
  e.preventDefault();
  const em=$('#lEmail').value.trim().toLowerCase(), pw=$('#lPass').value;
  const u=users.find(u=>u.email===em&&u.pass===pw);
  if(!u){ $('#lMsg').innerHTML='<div class="msg err">E-mail ou senha incorretos. Confira os dados e tente de novo.</div>'; return; }
  session=u; enterApp();
});
$('#fRegister').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#rName').value.trim(), em=$('#rEmail').value.trim().toLowerCase(), pw=$('#rPass').value, pw2=$('#rPass2').value;
  const box=$('#rMsg');
  if(pw.length<6){ box.innerHTML='<div class="msg err">A senha precisa ter pelo menos 6 caracteres.</div>'; return; }
  if(pw!==pw2){ box.innerHTML='<div class="msg err">As senhas não conferem.</div>'; return; }
  if(users.some(u=>u.email===em)){ box.innerHTML='<div class="msg err">Este e-mail já está cadastrado. Tente entrar.</div>'; return; }
  users.push({name,email:em,pass:pw,role:'Funcionário'});
  e.target.reset(); box.innerHTML='';
  setAuth('login'); $('#lEmail').value=em;
  $('#lMsg').innerHTML='<div class="msg ok">Cadastro criado! Entre com seu e-mail e senha.</div>';
});
$('#fForgot').addEventListener('submit',e=>{
  e.preventDefault();
  const em=$('#fEmail').value.trim();
  $('#fMsg').innerHTML=`<div class="msg ok">Se <b>${esc(em)}</b> estiver cadastrado, você receberá um link de redefinição em instantes.</div>`;
});
function enterApp(){
  $('#auth').classList.add('hidden'); $('#app').classList.remove('hidden');
  
  go('dash');
}
function logout(){
  session=null; cart=[]; picked=null;
  $('#app').classList.add('hidden'); $('#auth').classList.remove('hidden');
  $('#lPass').value=''; $('#lMsg').innerHTML=''; setAuth('login');
}


/* =============== router =============== */
let current='dash';
$('#nav').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) go(b.dataset.v); });
function go(v){
  current=v;
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  ({dash:vDash,pdv:vPdv,caixa:vCaixa,estoque:vEstoque,rel:vRel})[v]();
  window.scrollTo(0,0);
}
const todayKey=()=>dkey(new Date());
const inDay = (ts,key)=>dkey(new Date(ts))===key;

/* =============== PAINEL =============== */
function vDash(){
  const tk=todayKey();
  const sToday=sales.filter(s=>inDay(s.ts,tk));
  const entradas=moves.filter(m=>m.type==='in'&&inDay(m.ts,tk)).reduce((a,m)=>a+m.amount,0);
  const saidas=moves.filter(m=>m.type==='out'&&inDay(m.ts,tk)).reduce((a,m)=>a+m.amount,0);
  const low=products.filter(p=>p.stock<=p.min);
  // últimos 7 dias
  const days=[]; for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); days.push(d); }
  const vals=days.map(d=>sales.filter(s=>inDay(s.ts,dkey(d))).reduce((a,s)=>a+s.total,0));
  const max=Math.max(...vals,1);
  const W=560,H=220,pl=8,pb=26,bw=44,gap=(W-pl*2-bw*7)/6;
  const wk=['dom','seg','ter','qua','qui','sex','sáb'];
  let bars='';
  vals.forEach((v,i)=>{
    const h=Math.max(2,(H-pb-24)*(v/max)), x=pl+i*(bw+gap), y=H-pb-h;
    bars+=`<rect class="bar ${i===6?'today':''}" x="${x}" y="${y}" width="${bw}" height="${h}" rx="6"/>
    <text x="${x+bw/2}" y="${y-6}" text-anchor="middle">${Math.round(v)}</text>
    <text x="${x+bw/2}" y="${H-8}" text-anchor="middle">${wk[days[i].getDay()]} ${pad(days[i].getDate())}</text>`;
  });
  // mais vendidos 30d
  const qtd={}; sales.forEach(s=>s.items.forEach(i=>qtd[i.name]=(qtd[i.name]||0)+i.qty));
  const top=Object.entries(qtd).sort((a,b)=>b[1]-a[1]).slice(0,6); const tmax=top[0]?top[0][1]:1;
  const hr=new Date().getHours(); const sd=hr<12?'Bom dia':hr<18?'Boa tarde':'Boa noite';
  $('#view').innerHTML=`
  <div class="top"><div><h1>${sd}</h1><div class="sub">Resumo da loja em ${new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})}</div></div>
    <button class="btn gold" onclick="go('pdv')">Nova venda</button></div>
  <div class="grid g4">
    <div class="card stat hl"><div class="l">Vendas hoje</div><div class="v">${brl(sToday.reduce((a,s)=>a+s.total,0))}</div><div class="s">${sToday.length} venda(s) registrada(s)</div></div>
    <div class="card stat"><div class="l">Entradas no caixa</div><div class="v pos">${brl(entradas)}</div><div class="s">hoje</div></div>
    <div class="card stat"><div class="l">Saídas do caixa</div><div class="v neg">${brl(saidas)}</div><div class="s">hoje</div></div>
    <div class="card stat"><div class="l">Estoque baixo</div><div class="v">${low.length}</div><div class="s">produto(s) para repor</div></div>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Faturamento dos últimos 7 dias</h3>
      <svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Gráfico de faturamento diário"><line x1="0" x2="${W}" y1="${H-pb}" y2="${H-pb}"/>${bars}</svg>
      <div class="hint">Valores em reais. A barra amarela é hoje.</div></div>
    <div class="card"><h3>Mais vendidos (30 dias)</h3>
      <ul class="rank">${top.map(([n,q])=>`<li style="display:block"><div style="display:flex;justify-content:space-between"><span>${esc(n)}</span><b>${q} un.</b></div><div class="meter"><i style="width:${q/tmax*100}%"></i></div></li>`).join('')}</ul></div>
  </div>
  <div class="card" style="margin-top:16px"><h3>Produtos para repor</h3>
    ${low.length?`<div class="tw" style="border:0"><table><thead><tr><th>Produto</th><th class="r">Estoque</th><th class="r">Mínimo</th><th></th></tr></thead><tbody>${low.map(p=>`<tr><td>${esc(p.name)}</td><td class="r">${p.stock}</td><td class="r">${p.min}</td><td class="r"><span class="chip ${p.stock===0?'zero':'low'}">${p.stock===0?'Esgotado':'Baixo'}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Tudo certo: nenhum produto abaixo do mínimo.</div>'}
  </div>`;
}

/* =============== VENDAS (PDV) =============== */
let cart=[], picked=null, method='Dinheiro', sugIdx=-1;
function cartTotal(){ return cart.reduce((a,i)=>a+i.qty*i.price,0); }
function vPdv(){
  $('#view').innerHTML=`
  <div class="top"><div><h1>Nova venda</h1><div class="sub">Busque o produto, escolha a forma de pagamento e veja o troco na hora.</div></div></div>
  <div class="pdv">
    <div>
      <div class="card">
        <label class="f" for="q" style="margin-top:0">Buscar produto pelo nome</label>
        <div class="search">
          <input class="in" id="q" placeholder="Ex.: boldo, cúrcuma, mel..." autocomplete="off">
          <div class="sugg hidden" id="sugg"></div>
        </div>
        <div id="pickedBox"></div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Itens da venda</h3><div id="cartBox"></div></div>
    </div>
    <div class="card pay">
      <h3>Pagamento</h3>
      <div class="total"><span class="hint">Total a pagar</span><b id="tot">R$ 0,00</b></div>
      <div class="methods" id="methods">${METHODS.map(m=>`<button data-m="${m}" class="${m===method?'on':''}">${m}</button>`).join('')}</div>
      <div id="cashBox">
        <label class="f" for="recv">Valor recebido do cliente</label>
        <input class="in" id="recv" inputmode="decimal" placeholder="0,00">
        <div class="quick" id="quick"></div>
      </div>
      <div id="changeBox"></div>
      <button class="btn block" id="finish" style="margin-top:16px">Finalizar venda</button>
      <button class="btn ghost block sm" id="clear" style="margin-top:8px">Limpar venda</button>
    </div>
  </div>`;
  const q=$('#q');
  q.addEventListener('input',()=>{ sugIdx=-1; showSug(); });
  q.addEventListener('focus',showSug);
  q.addEventListener('keydown',e=>{
    const items=[...document.querySelectorAll('#sugg button')];
    if(e.key==='ArrowDown'){ e.preventDefault(); sugIdx=Math.min(items.length-1,sugIdx+1); items.forEach((b,i)=>b.classList.toggle('act',i===sugIdx)); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sugIdx=Math.max(0,sugIdx-1); items.forEach((b,i)=>b.classList.toggle('act',i===sugIdx)); }
    else if(e.key==='Enter'){ e.preventDefault(); if(items.length){ items[Math.max(0,sugIdx)].click(); } else if(picked){ addPicked(); } }
  });
  document.addEventListener('click',outside);
  $('#methods').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; method=b.dataset.m; document.querySelectorAll('#methods button').forEach(x=>x.classList.toggle('on',x===b)); updatePay(); });
  $('#recv').addEventListener('input',updatePay);
  $('#finish').onclick=finalize;
  $('#clear').onclick=()=>{ cart=[]; picked=null; renderPicked(); renderCart(); $('#recv').value=''; updatePay(); };
  renderPicked(); renderCart(); updatePay();
}
function outside(e){ if(current!=='pdv'){ document.removeEventListener('click',outside); return; } if(!e.target.closest('.search')){ const s=$('#sugg'); if(s) s.classList.add('hidden'); } }
function showSug(){
  const v=norm($('#q').value.trim()), box=$('#sugg');
  const list=products.filter(p=>!v||norm(p.name).includes(v)||norm(p.cat).includes(v)).slice(0,8);
  box.innerHTML=list.length?list.map(p=>`<button type="button" data-id="${p.id}"><span>${esc(p.name)}<br><small>${esc(p.unit)} · ${p.stock>0?p.stock+' em estoque':'esgotado'}</small></span><b>${brl(p.price)}</b></button>`).join(''):'<div class="empty">Nenhum produto encontrado.</div>';
  box.classList.remove('hidden');
  box.querySelectorAll('button').forEach(b=>b.onclick=()=>{ picked={p:products.find(p=>p.id==b.dataset.id),qty:1}; $('#q').value=''; box.classList.add('hidden'); renderPicked(); });
}
function renderPicked(){
  const el=$('#pickedBox'); if(!el) return;
  if(!picked){ el.innerHTML=''; return; }
  const p=picked.p, none=p.stock===0;
  el.innerHTML=`<div class="picked">
    <div><b>${esc(p.name)}</b><div class="hint">${esc(p.unit)} · ${brl(p.price)} · ${none?'<span class="neg">Esgotado</span>':p.stock+' em estoque'}</div></div>
    <div class="row">
      <div class="qty"><button type="button" id="qm" aria-label="Diminuir">−</button><input id="qq" value="${picked.qty}" inputmode="numeric" aria-label="Quantidade"><button type="button" id="qp" aria-label="Aumentar">+</button></div>
      <button class="btn gold" id="add" ${none?'disabled':''}>Adicionar</button>
    </div></div>`;
  $('#qm').onclick=()=>{ picked.qty=Math.max(1,picked.qty-1); $('#qq').value=picked.qty; };
  $('#qp').onclick=()=>{ picked.qty=Math.min(p.stock,picked.qty+1); $('#qq').value=picked.qty; };
  $('#qq').oninput=e=>{ picked.qty=Math.max(1,Math.min(p.stock||1,parseInt(e.target.value)||1)); };
  $('#qq').onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); addPicked(); } };
  $('#add').onclick=addPicked;
}
function addPicked(){
  if(!picked) return;
  const p=picked.p, ex=cart.find(i=>i.pid===p.id), have=ex?ex.qty:0;
  if(have+picked.qty>p.stock){ toast(`Só há ${p.stock} unidade(s) de ${p.name} em estoque.`); return; }
  if(ex) ex.qty+=picked.qty; else cart.push({pid:p.id,name:p.name,unit:p.unit,qty:picked.qty,price:p.price});
  picked=null; renderPicked(); renderCart(); updatePay(); $('#q').focus();
}
function renderCart(){
  const el=$('#cartBox'); if(!el) return;
  if(!cart.length){ el.innerHTML='<div class="empty">Nenhum item ainda. Use a busca acima para adicionar produtos.</div>'; return; }
  el.innerHTML=`<div class="tw"><table><thead><tr><th>Produto</th><th class="r">Preço</th><th class="r">Qtd.</th><th class="r">Subtotal</th><th></th></tr></thead><tbody>
  ${cart.map((i,ix)=>`<tr><td>${esc(i.name)}<div class="hint">${esc(i.unit)}</div></td><td class="r">${brl(i.price)}</td><td class="r">${i.qty}</td><td class="r"><b>${brl(i.qty*i.price)}</b></td><td class="r"><button class="btn ghost sm" onclick="rmItem(${ix})" aria-label="Remover">✕</button></td></tr>`).join('')}
  </tbody></table></div>`;
}
function rmItem(i){ cart.splice(i,1); renderCart(); updatePay(); }
function updatePay(){
  const total=cartTotal(); $('#tot').textContent=brl(total);
  const cash=method==='Dinheiro'; $('#cashBox').classList.toggle('hidden',!cash);
  const cb=$('#changeBox'); let ok=cart.length>0;
  if(cash){
    const rec=moneyLoose($('#recv').value);
    const exact=Math.ceil(total), opts=[...new Set([total,exact,Math.ceil(total/10)*10,Math.ceil(total/50)*50,Math.ceil(total/100)*100])].filter(v=>v>=total).slice(0,4);
    $('#quick').innerHTML=total>0?opts.map(v=>`<button type="button" class="btn ghost sm" data-v="${v.toFixed(2)}">${v===total?'Exato':brl(v)}</button>`).join(''):'';
    $('#quick').querySelectorAll('button').forEach(b=>b.onclick=()=>{ $('#recv').value=b.dataset.v.replace('.',','); updatePay(); });
    if(total===0){ cb.innerHTML=''; }
    else if(!$('#recv').value.trim()){ cb.innerHTML='<div class="change"><span>Troco</span><b>—</b></div>'; ok=false; }
    else if(rec<total-0.004){ cb.innerHTML=`<div class="change short"><span>Faltam</span><b>${brl(total-rec)}</b></div>`; ok=false; }
    else { cb.innerHTML=`<div class="change good"><span>Troco a devolver</span><b>${brl(rec-total)}</b></div>`; }
  } else {
    cb.innerHTML=total>0?`<div class="change good"><span>Sem troco</span><b>${esc(method.split(' ')[0]==='Pix'?'Pix':'Cartão')}</b></div>`:'';
  }
  $('#finish').disabled=!ok;
}
function finalize(){
  const total=cartTotal(); if(!cart.length) return;
  const cash=method==='Dinheiro'; const paid=cash?moneyLoose($('#recv').value):total;
  if(cash&&paid<total) return;
  for(const i of cart){ const p=products.find(p=>p.id===i.pid); if(p.stock<i.qty){ toast(`Estoque insuficiente de ${p.name}.`); return; } }
  cart.forEach(i=>{ products.find(p=>p.id===i.pid).stock-=i.qty; });
  const sale={ts:Date.now(),items:cart.map(i=>({...i})),total,method,paid,change:cash?paid-total:0,user:session.name};
  pushSale(sale);
  cart=[]; picked=null; method='Dinheiro';
  openModal(`<h3>Venda concluída ✔</h3><div class="hint">Comprovante #${pad(sale.id,4)} · ${fdate(sale.ts)}</div>
   <div class="receipt">
     ${sale.items.map(i=>`<div class="ln"><span>${i.qty}x ${esc(i.name)}</span><span>${brl(i.qty*i.price)}</span></div>`).join('')}
     <hr><div class="ln"><b>Total</b><b>${brl(sale.total)}</b></div>
     <div class="ln"><span>Pagamento</span><span>${sale.method}</span></div>
     ${sale.method==='Dinheiro'?`<div class="ln"><span>Recebido</span><span>${brl(sale.paid)}</span></div><div class="ln"><b>Troco</b><b>${brl(sale.change)}</b></div>`:''}
     
   </div>
   <div class="mfoot"><button class="btn ghost" onclick="window.print()">Imprimir</button><button class="btn" onclick="closeModal();vPdv()">Nova venda</button></div>`);
  vPdv();
}

/* =============== CAIXA =============== */
function vCaixa(){
  const tk=todayKey(), list=moves.filter(m=>inDay(m.ts,tk)).sort((a,b)=>b.ts-a.ts);
  const ent=list.filter(m=>m.type==='in').reduce((a,m)=>a+m.amount,0);
  const sai=list.filter(m=>m.type==='out').reduce((a,m)=>a+m.amount,0);
  const dinIn=list.filter(m=>m.type==='in'&&m.method==='Dinheiro').reduce((a,m)=>a+m.amount,0);
  const dinOut=list.filter(m=>m.type==='out'&&m.method==='Dinheiro').reduce((a,m)=>a+m.amount,0);
  $('#view').innerHTML=`
  <div class="top"><div><h1>Caixa do dia</h1><div class="sub">Caixa aberto · fundo de troco de ${brl(FUNDO)}</div></div>
    <div class="row"><button class="btn ghost" onclick="moveModal('in')">Registrar entrada</button><button class="btn danger" onclick="moveModal('out')">Registrar saída</button></div></div>
  <div class="grid g4">
    <div class="card stat hl"><div class="l">Dinheiro na gaveta</div><div class="v">${brl(FUNDO+dinIn-dinOut)}</div><div class="s">fundo + dinheiro recebido − saídas</div></div>
    <div class="card stat"><div class="l">Entradas</div><div class="v pos">${brl(ent)}</div><div class="s">todas as formas de pagamento</div></div>
    <div class="card stat"><div class="l">Saídas</div><div class="v neg">${brl(sai)}</div><div class="s">${list.filter(m=>m.type==='out').length} lançamento(s)</div></div>
    <div class="card stat"><div class="l">Saldo do dia</div><div class="v">${brl(ent-sai)}</div><div class="s">entradas − saídas</div></div>
  </div>
  <h3 style="margin:24px 0 10px">Movimentações de hoje</h3>
  ${movTable(list)}`;
}
function movTable(list){
  if(!list.length) return '<div class="card empty">Nenhuma movimentação neste período.</div>';
  return `<div class="tw"><table><thead><tr><th>Data e hora</th><th>Descrição</th><th>Forma</th><th>Tipo</th><th class="r">Valor</th></tr></thead><tbody>
  ${list.map(m=>`<tr><td>${fdate(m.ts)}</td><td>${esc(m.desc)}</td><td>${m.method}</td><td><span class="chip ${m.type}">${m.type==='in'?'Entrada':'Saída'}</span></td><td class="r ${m.type==='in'?'pos':'neg'}"><b>${m.type==='in'?'+':'−'} ${brl(m.amount)}</b></td></tr>`).join('')}
  </tbody></table></div>`;
}
function moveModal(type){
  openModal(`<h3>${type==='in'?'Registrar entrada':'Registrar saída'}</h3><div class="hint">${type==='in'?'Ex.: reforço de troco ou outro recebimento.':'Ex.: pagamento a fornecedor, sangria ou despesa.'}</div>
  <label class="f" for="mDesc">Descrição</label><input class="in" id="mDesc" placeholder="${type==='in'?'Reforço de troco':'Pagamento de fornecedor'}">
  <label class="f" for="mVal">Valor (R$)</label><input class="in" id="mVal" inputmode="decimal" placeholder="0,00">
  <label class="f" for="mMeth">Forma</label><select class="in" id="mMeth">${METHODS.map(m=>`<option>${m}</option>`).join('')}</select>
  <div id="mErr"></div>
  <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancelar</button><button class="btn ${type==='out'?'danger':''}" id="mSave">Salvar</button></div>`);
  $('#mSave').onclick=()=>{
    const d=$('#mDesc').value.trim(), v=moneyLoose($('#mVal').value);
    if(!d||v<=0){ $('#mErr').innerHTML='<div class="msg err">Informe a descrição e um valor maior que zero.</div>'; return; }
    moves.push({id:mseq++,ts:Date.now(),type,desc:d,method:$('#mMeth').value,amount:v});
    closeModal(); toast(type==='in'?'Entrada registrada.':'Saída registrada.'); vCaixa();
  };
}

/* =============== ESTOQUE =============== */
let estQ='';
function vEstoque(){
  $('#view').innerHTML=`
  <div class="top"><div><h1>Estoque</h1><div class="sub">${products.length} produtos cadastrados</div></div>
    <button class="btn" onclick="prodModal()">Novo produto</button></div>
  <div class="row" style="margin-bottom:14px"><input class="in" id="eq" style="max-width:340px" placeholder="Buscar produto ou categoria" value="${esc(estQ)}"></div>
  <div id="eTable"></div>`;
  $('#eq').addEventListener('input',e=>{ estQ=e.target.value; drawEst(); });
  drawEst();
}
function drawEst(){
  const v=norm(estQ);
  const list=products.filter(p=>!v||norm(p.name).includes(v)||norm(p.cat).includes(v));
  $('#eTable').innerHTML=list.length?`<div class="tw"><table><thead><tr><th>Produto</th><th>Categoria</th><th>Unidade</th><th class="r">Preço</th><th class="r">Estoque</th><th>Situação</th><th></th></tr></thead><tbody>
  ${list.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.cat)}</td><td>${esc(p.unit)}</td><td class="r">${brl(p.price)}</td><td class="r"><b>${p.stock}</b></td>
  <td><span class="chip ${p.stock===0?'zero':p.stock<=p.min?'low':'ok'}">${p.stock===0?'Esgotado':p.stock<=p.min?'Estoque baixo':'Normal'}</span></td>
  <td class="r"><button class="btn ghost sm" onclick="restock(${p.id})">Repor</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="card empty">Nenhum produto encontrado.</div>';
}
function restock(id){
  const p=products.find(p=>p.id===id);
  openModal(`<h3>Repor estoque</h3><div class="hint">${esc(p.name)} · hoje há ${p.stock} em estoque</div>
  <label class="f" for="rq">Quantidade que chegou</label><input class="in" id="rq" inputmode="numeric" placeholder="Ex.: 20">
  <div id="rErr"></div>
  <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancelar</button><button class="btn" id="rSave">Adicionar ao estoque</button></div>`);
  $('#rSave').onclick=()=>{ const q=parseInt($('#rq').value); if(!q||q<1){ $('#rErr').innerHTML='<div class="msg err">Informe uma quantidade maior que zero.</div>'; return; } p.stock+=q; closeModal(); toast(`${q} unidade(s) adicionada(s) a ${p.name}.`); drawEst(); };
}
function prodModal(){
  const cats=[...new Set(products.map(p=>p.cat))];
  openModal(`<h3>Novo produto</h3>
  <label class="f" for="pn">Nome</label><input class="in" id="pn" placeholder="Ex.: Pau-d'arco (casca)">
  <div class="row" style="align-items:flex-start;flex-wrap:nowrap">
    <div style="flex:1"><label class="f" for="pc">Categoria</label><select class="in" id="pc">${cats.map(c=>`<option>${c}</option>`).join('')}</select></div>
    <div style="flex:1"><label class="f" for="pu">Unidade</label><input class="in" id="pu" placeholder="pct 100 g"></div>
  </div>
  <div class="row" style="align-items:flex-start;flex-wrap:nowrap">
    <div style="flex:1"><label class="f" for="pp">Preço (R$)</label><input class="in" id="pp" inputmode="decimal" placeholder="0,00"></div>
    <div style="flex:1"><label class="f" for="ps">Estoque inicial</label><input class="in" id="ps" inputmode="numeric" placeholder="0"></div>
  </div>
  <div id="pErr"></div>
  <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancelar</button><button class="btn" id="pSave">Salvar produto</button></div>`);
  $('#pSave').onclick=()=>{
    const name=$('#pn').value.trim(), price=moneyLoose($('#pp').value);
    if(!name||price<=0){ $('#pErr').innerHTML='<div class="msg err">Informe o nome e um preço maior que zero.</div>'; return; }
    products.push({id:Math.max(...products.map(p=>p.id))+1,name,cat:$('#pc').value,unit:$('#pu').value.trim()||'unid.',price,stock:parseInt($('#ps').value)||0,min:8});
    closeModal(); toast('Produto cadastrado.'); vEstoque();
  };
}

/* =============== RELATÓRIOS =============== */
let relView=null, relPeriod='7', relType='all', relStock='all';
const startOf = n => { const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-n); return d.getTime(); };
const salesIn = n => sales.filter(s=>s.ts>=startOf(n)).sort((a,b)=>b.ts-a.ts);
const movesIn = n => moves.filter(m=>m.ts>=startOf(n)).sort((a,b)=>b.ts-a.ts);
const sumType = (l,t) => l.filter(m=>m.type===t).reduce((a,m)=>a+m.amount,0);
function prodRank(n){
  const pq={}; salesIn(n).forEach(s=>s.items.forEach(i=>{ pq[i.name]=pq[i.name]||{q:0,v:0}; pq[i.name].q+=i.qty; pq[i.name].v+=i.qty*i.price; }));
  return Object.entries(pq).sort((a,b)=>b[1].v-a[1].v);
}
function byMethod(n){
  const by={}; salesIn(n).forEach(s=>{ by[s.method]=by[s.method]||{c:0,v:0}; by[s.method].c++; by[s.method].v+=s.total; });
  return Object.entries(by).sort((a,b)=>b[1].v-a[1].v);
}
function gaveta(){
  const l=movesIn(0);
  return FUNDO + l.filter(m=>m.type==='in'&&m.method==='Dinheiro').reduce((a,m)=>a+m.amount,0) - l.filter(m=>m.type==='out'&&m.method==='Dinheiro').reduce((a,m)=>a+m.amount,0);
}
const REPORTS=[
  {id:'vendas',ic:'🧾',t:'Vendas realizadas',d:'Cada venda com itens, forma de pagamento e total.',period:true,
    pv:()=>{ const l=salesIn(0); return `Hoje: ${l.length} venda(s) · ${brl(l.reduce((a,s)=>a+s.total,0))}`; }},
  {id:'caixa',ic:'💵',t:'Entradas e saídas do caixa',d:'Tudo o que entrou e saiu do caixa no período.',period:true,
    pv:()=>{ const l=movesIn(0); return `Hoje: +${brl(sumType(l,'in'))} · −${brl(sumType(l,'out'))}`; }},
  {id:'fech',ic:'🔒',t:'Fechamento do dia',d:'Conferência do caixa de hoje, com dinheiro na gaveta.',period:false,
    pv:()=>`Dinheiro na gaveta: ${brl(gaveta())}`},
  {id:'pagto',ic:'💳',t:'Vendas por forma de pagamento',d:'Quanto entrou em dinheiro, Pix e cartões.',period:true,
    pv:()=>{ const b=byMethod(7); return b.length?`Mais usada (7 dias): ${b[0][0]}`:'Sem vendas'; }},
  {id:'top',ic:'🌿',t:'Produtos mais vendidos',d:'Ranking de produtos por faturamento e quantidade.',period:true,
    pv:()=>{ const r=prodRank(7); return r.length?`Líder (7 dias): ${r[0][0]}`:'Sem vendas'; }},
  {id:'estoque',ic:'📦',t:'Posição do estoque',d:'Quantidade, valor em estoque e produtos para repor.',period:false,
    pv:()=>`${products.filter(p=>p.stock<=p.min).length} produto(s) abaixo do mínimo`}
];

function vRel(){
  relView=null;
  $('#view').innerHTML=`
  <div class="top"><div><h1>Relatórios</h1><div class="sub">Escolha um relatório para abrir.</div></div></div>
  <div class="rgrid">${REPORTS.map(r=>`<button class="rcard" onclick="openRpt('${r.id}')">
    <span class="ric">${r.ic}</span><b>${r.t}</b><span class="hint">${r.d}</span>
    <span class="rpv">${r.pv()}</span><span class="rgo">Abrir relatório ›</span></button>`).join('')}</div>`;
}
function openRpt(id){
  relView=id; const r=REPORTS.find(x=>x.id===id);
  $('#view').innerHTML=`
  <div class="top"><div>
    <button class="link noprint" onclick="vRel()" style="margin-bottom:8px;text-decoration:none">‹ Todos os relatórios</button>
    <h1>${r.ic} ${r.t}</h1><div class="sub" id="rSub">${r.d}</div></div>
    <button class="btn ghost noprint" onclick="window.print()">Imprimir</button></div>
  <div class="card noprint ${r.period||id==='estoque'?'':'hidden'}" style="margin-bottom:16px"><div class="row">
    ${r.period?`<div><label class="f" for="rp" style="margin-top:0">Período</label><select class="in" id="rp"><option value="0">Hoje</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option></select></div>`:''}
    ${id==='caixa'?`<div><label class="f" for="rt" style="margin-top:0">Tipo</label><select class="in" id="rt"><option value="all">Entradas e saídas</option><option value="in">Só entradas</option><option value="out">Só saídas</option></select></div>`:''}
    ${id==='estoque'?`<div><label class="f" for="rs" style="margin-top:0">Mostrar</label><select class="in" id="rs"><option value="all">Todos os produtos</option><option value="low">Só abaixo do mínimo</option></select></div>`:''}
  </div></div>
  <div id="relOut"></div>`;
  if($('#rp')){ $('#rp').value=relPeriod; $('#rp').onchange=e=>{ relPeriod=e.target.value; drawRpt(); }; }
  if($('#rt')){ $('#rt').value=relType; $('#rt').onchange=e=>{ relType=e.target.value; drawRpt(); }; }
  if($('#rs')){ $('#rs').value=relStock; $('#rs').onchange=e=>{ relStock=e.target.value; drawRpt(); }; }
  window.scrollTo(0,0); drawRpt();
}
const PLAB={'0':'Hoje','7':'Últimos 7 dias','30':'Últimos 30 dias'};
const stat=(l,v,s,cls='')=>`<div class="card stat ${cls==='hl'?'hl':''}"><div class="l">${l}</div><div class="v ${cls==='hl'?'':cls}">${v}</div>${s?`<div class="s">${s}</div>`:''}</div>`;
function drawRpt(){
  const n=parseInt(relPeriod), out=$('#relOut'), per=PLAB[relPeriod];
  if(relView==='vendas'){
    const l=salesIn(n), tot=l.reduce((a,s)=>a+s.total,0), un=l.reduce((a,s)=>a+s.items.reduce((x,i)=>x+i.qty,0),0);
    out.innerHTML=`<div class="grid g4">${stat('Vendas',l.length,per)}${stat('Faturamento',brl(tot),'',  'hl')}${stat('Ticket médio',brl(l.length?tot/l.length:0),'por venda')}${stat('Itens vendidos',un,'unidades')}</div>
    <h3 style="margin:24px 0 10px">Lista de vendas</h3>
    ${l.length?`<div class="tw"><table><thead><tr><th>Nº</th><th>Data e hora</th><th>Itens</th><th>Pagamento</th><th class="r">Total</th></tr></thead><tbody>
    ${l.slice(0,100).map(s=>`<tr><td>#${pad(s.id,4)}</td><td>${fdate(s.ts)}</td><td style="white-space:normal;min-width:220px">${s.items.map(i=>`${i.qty}x ${esc(i.name)}`).join(', ')}</td><td>${s.method}</td><td class="r"><b>${brl(s.total)}</b></td></tr>`).join('')}</tbody></table></div>${l.length>100?'<div class="hint" style="margin-top:8px">Mostrando as 100 mais recentes.</div>':''}`:'<div class="card empty">Nenhuma venda neste período.</div>'}`;
  }
  else if(relView==='caixa'){
    const all=movesIn(n), l=all.filter(m=>relType==='all'||m.type===relType), e=sumType(l,'in'), s=sumType(l,'out');
    out.innerHTML=`<div class="grid g4">${stat('Entradas',brl(e),per,'pos')}${stat('Saídas',brl(s),`${l.filter(m=>m.type==='out').length} lançamento(s)`,'neg')}${stat('Saldo do período',brl(e-s),'','hl')}${stat('Movimentações',l.length,'')}</div>
    <h3 style="margin:24px 0 10px">Movimentações</h3>${movTable(l.slice(0,100))}${l.length>100?'<div class="hint" style="margin-top:8px">Mostrando as 100 mais recentes.</div>':''}`;
  }
  else if(relView==='fech'){
    const l=movesIn(0), e=sumType(l,'in'), s=sumType(l,'out'), by=byMethod(0);
    out.innerHTML=`<div class="grid g4">${stat('Dinheiro na gaveta',brl(gaveta()),`fundo de ${brl(FUNDO)} + dinheiro − saídas`,'hl')}${stat('Entradas',brl(e),'hoje','pos')}${stat('Saídas',brl(s),'hoje','neg')}${stat('Saldo do dia',brl(e-s),'entradas − saídas')}</div>
    <div class="card" style="margin-top:16px"><h3>Entradas por forma de pagamento</h3>
    ${by.length?`<div class="tw" style="border:0"><table><thead><tr><th>Forma</th><th class="r">Vendas</th><th class="r">Total</th></tr></thead><tbody>${by.map(([m,o])=>`<tr><td>${m}</td><td class="r">${o.c}</td><td class="r"><b>${brl(o.v)}</b></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Sem vendas hoje.</div>'}</div>
    <h3 style="margin:24px 0 10px">Movimentações de hoje</h3>${movTable(l)}`;
  }
  else if(relView==='pagto'){
    const b=byMethod(n), tot=b.reduce((a,[,o])=>a+o.v,0), mx=b.length?b[0][1].v:1;
    out.innerHTML=`<div class="grid g4">${stat('Total vendido',brl(tot),per,'hl')}${b.slice(0,3).map(([m,o])=>stat(m,brl(o.v),`${o.c} venda(s)`)).join('')}</div>
    <div class="card" style="margin-top:16px"><h3>Participação de cada forma</h3>
    ${b.length?b.map(([m,o])=>`<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px"><span>${m} <span class="hint">· ${o.c} venda(s)</span></span><b>${brl(o.v)} <span class="hint">(${(o.v/tot*100).toFixed(0)}%)</span></b></div><div class="meter"><i style="width:${o.v/mx*100}%"></i></div></div>`).join(''):'<div class="empty">Nenhuma venda neste período.</div>'}</div>`;
  }
  else if(relView==='top'){
    const r=prodRank(n), tot=r.reduce((a,[,o])=>a+o.v,0), mx=r.length?r[0][1].v:1;
    out.innerHTML=`<div class="grid g4">${stat('Produtos vendidos',r.length,per)}${stat('Faturamento',brl(tot),'','hl')}${stat('Líder',r.length?esc(r[0][0]):'—',r.length?brl(r[0][1].v):'')}${stat('Unidades',r.reduce((a,[,o])=>a+o.q,0),'')}</div>
    <h3 style="margin:24px 0 10px">Ranking</h3>
    ${r.length?`<div class="tw"><table><thead><tr><th>#</th><th>Produto</th><th class="r">Unidades</th><th class="r">Faturamento</th><th style="min-width:140px">Participação</th></tr></thead><tbody>
    ${r.slice(0,20).map(([nm,o],i)=>`<tr><td>${i+1}</td><td><b>${esc(nm)}</b></td><td class="r">${o.q}</td><td class="r">${brl(o.v)}</td><td><div class="meter" style="margin:0"><i style="width:${o.v/mx*100}%"></i></div></td></tr>`).join('')}</tbody></table></div>`:'<div class="card empty">Nenhuma venda neste período.</div>'}`;
  }
  else if(relView==='estoque'){
    const l=products.filter(p=>relStock==='all'||p.stock<=p.min).sort((a,b)=>(a.stock-a.min)-(b.stock-b.min));
    const val=products.reduce((a,p)=>a+p.stock*p.price,0), low=products.filter(p=>p.stock<=p.min).length;
    out.innerHTML=`<div class="grid g4">${stat('Produtos',products.length,'cadastrados')}${stat('Valor em estoque',brl(val),'a preço de venda','hl')}${stat('Abaixo do mínimo',low,'para repor')}${stat('Esgotados',products.filter(p=>p.stock===0).length,'')}</div>
    <h3 style="margin:24px 0 10px">Produtos (${l.length})</h3>
    ${l.length?`<div class="tw"><table><thead><tr><th>Produto</th><th>Categoria</th><th class="r">Estoque</th><th class="r">Mínimo</th><th class="r">Valor</th><th>Situação</th></tr></thead><tbody>
    ${l.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.cat)}</td><td class="r">${p.stock}</td><td class="r">${p.min}</td><td class="r">${brl(p.stock*p.price)}</td><td><span class="chip ${p.stock===0?'zero':p.stock<=p.min?'low':'ok'}">${p.stock===0?'Esgotado':p.stock<=p.min?'Estoque baixo':'Normal'}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="card empty">Nenhum produto abaixo do mínimo.</div>'}`;
  }
}

/* init: login desativado por enquanto. Para reativar, remova a linha abaixo, tire a classe "hidden" de #auth e recoloque os botoes Sair. */
setAuth('login');
session=users[0]; enterApp();
