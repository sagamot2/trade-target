const $=id=>document.getElementById(id),KEY='goalvault',F=$('form').elements,G=$('boxForm').elements;
const fresh=()=>({capital:50,goal:10000,rate:34,thb:false,hide:false,trades:[]});
const TAGS=['SMC','ตามแผน','FOMO','แก้แค้น'];let picked=new Set(),view=new Date();view.setDate(1);
let data=fresh(),editing=null,action;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.trades))data={...fresh(),...s}}catch(e){}
function store(k,v){try{localStorage.setItem(k,v)}catch(e){$('warn').hidden=false}}
const num=n=>Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2});
const usd=n=>data.hide?(data.thb?'฿***':'$***'):(n<0?'-':'')+(data.thb?'฿':'$')+num(data.thb?n*(data.rate||34):n);
const sg=n=>data.hide?(data.thb?'฿***':'$***'):(n>0?'+':'')+usd(n);
const tone=n=>n<0?'var(--down)':n>0?'var(--up)':'inherit';
const day=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const sum=a=>Math.round(a.reduce((s,t)=>s+t.pl,0)*100)/100;
const put=(id,text,n)=>{$(id).textContent=text;if(n!==undefined)$(id).style.color=tone(n)};
const sorted=()=>[...data.trades].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);

function chart(){
  const el=$('chart'),W=el.clientWidth||300,H=Math.max(160,el.clientHeight||220);
  let run=0;const v=[0,...sorted().map(t=>run+=t.pl)];
  if(v.length<=1){el.innerHTML='<p class="mute flex h-full items-center justify-center">บันทึกอย่างน้อย 1 ไม้เพื่อดูกราฟ</p>';return}
  const lo=Math.min(0,...v),hi=Math.max(data.goal,...v);
  const y=n=>H-12-(n-lo)/(hi-lo||1)*(H-24), x=i=>10+i*(W-20)/Math.max(1,v.length-1);
  let d=`M${x(0)},${y(0)}`;
  for(let i=1;i<v.length;i++){const m=(x(i-1)+x(i))/2;d+=` C${m},${y(v[i-1])} ${m},${y(v[i])} ${x(i)},${y(v[i])}`}
  const dots=v.slice(1).map((n,i)=>`<circle cx="${x(i+1)}" cy="${y(n)}" r="4" fill="#a78bfa"/>`).join('');
  el.innerHTML=`<svg class="absolute inset-0" width="${W}" height="${H}" role="img" aria-label="กราฟกำไรสะสม"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a78bfa" stop-opacity=".35"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient></defs><line x1="10" y1="${y(data.goal)}" x2="${W-10}" y2="${y(data.goal)}" stroke="#94a3b8" stroke-dasharray="4 5"/><path d="${d} L${x(v.length-1)},${H} L${x(0)},${H}Z" fill="url(#f)"/><path d="${d}" fill="none" stroke="#a78bfa" stroke-width="3"/>${dots}</svg>`;
}
function render(){
  const t=data.trades,total=sum(t),bal=data.capital+total,now=new Date(),td=day(now);
  const mon=day(new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7));
  const pct=total/data.goal*100,w=t.filter(x=>x.pl>0).length,l=t.filter(x=>x.pl<0).length,rate=w+l?Math.round(w/(w+l)*100):0;
  put('topBal',usd(bal));put('bal',usd(bal));put('base','ตั้งต้น '+usd(data.capital));
  put('p1',usd(total),total);put('goal','/ '+usd(data.goal));
  $('bar').style.width=Math.max(0,Math.min(100,pct))+'%';
  put('pct',pct>=100?'ถึงเป้าหมายแล้ว 🎉':Math.max(0,pct).toFixed(1)+'% ถึงเป้าหมาย');
  put('profit',sg(total),total);put('growth',data.capital?(total/data.capital*100).toFixed(1)+'% จากทุน':'');
  put('rate',rate+'%');put('wl',`${w} ชนะ / ${l} แพ้`);
  $('ring').style.background=`conic-gradient(#a78bfa ${rate}%,rgba(148,163,184,.25) 0)`;
  const a=sum(t.filter(x=>x.date===td)),b=sum(t.filter(x=>x.date>=mon&&x.date<=td)),days=new Set(t.map(x=>x.date)).size;
  put('today',sg(a),a);put('week',sg(b),b);put('avg',sg(days?total/days:0),total);
  const top=t.filter(x=>x.pl>0).sort((p,q)=>q.pl-p.pl)[0];
  put('best',top?`${sg(top.pl)} (${top.asset})`:'-');
  const list=sorted().reverse();let s=0;while(s<list.length&&list[s].pl>0)s++;
  put('streak',`ชนะติดกัน ${s} ไม้ 🔥`);
  extras(total);
  const fa=$('fa').value,fr=$('fr').value;
  const opts=[new Option('ทุกสินทรัพย์',''),...[...new Set(t.map(x=>x.asset))].sort().map(a=>new Option(a,a))];$('fa').replaceChildren(...opts);$('fa').value=opts.some(o=>o.value===fa)?fa:'';
  $('rows').replaceChildren(...list.filter(x=>(!$('fa').value||x.asset===$('fa').value)&&(!fr||(fr==='w'?x.pl>0:x.pl<0))).map(x=>{
    const tr=document.createElement('tr');tr.className='border-b border-[color:var(--line)]';
    [x.date,x.asset,x.side||'-',sg(x.pl),[...(x.tags||[]).map(g=>'#'+g),x.note].join(' ')].forEach((v,i)=>{const c=tr.insertCell();c.className='p-1.5 md:p-2 break-words'+(i===0||i===2?' hidden md:table-cell':'');c.textContent=v;if(i===1||i===4){const m=document.createElement('span');m.className='mute block !text-xs md:hidden';m.textContent=i===1?x.side||'-':x.date;c.append(m)}if(i===3){c.style.color=tone(x.pl);c.style.fontWeight=700}});
    const c=tr.insertCell();c.className='py-1.5 whitespace-nowrap text-right';
    const btn=(icon,label,fn)=>{const e=document.createElement('button');e.type='button';e.className='btn ml-1 !px-2';e.textContent=icon;e.setAttribute('aria-label',label);const m=document.createElement('span');m.className='hidden md:inline';m.textContent=' '+label;e.append(m);e.onclick=fn;c.append(e)};
    btn('✏️','แก้ไข',()=>{editing=x.id;for(const k of ['asset','pl','date','note'])F[k].value=x[k];F.side.value=x.side||'Buy';picked=new Set(x.tags||[]);drawTags();put('formTitle','แก้ไขรายการ');$('cancel').hidden=false;focusForm()});
    btn('🗑','ลบ',()=>openDialog(`ลบรายการ ${x.asset} (${sg(x.pl)}) ใช่ไหม`,()=>{data.trades=data.trades.filter(y=>y.id!==x.id);if(editing===x.id)clearForm()}));
    return tr;
  }));
  $('empty').hidden=t.length>0;chart();
}
const commit=()=>{store(KEY,JSON.stringify(data));render()};
function clearForm(){editing=null;picked=new Set();drawTags();$('form').reset();F.date.value=day(new Date());put('formTitle','+ บันทึกกำไร / ขาดทุน');$('cancel').hidden=true}
function focusForm(){$('form').scrollIntoView({block:'center'});F.asset.focus()}
function openDialog(text,fn,goals){put('ask',text);action=fn;$('goalFields').hidden=!goals;G.capital.disabled=G.goal.disabled=G.rate.disabled=!goals;$('box').showModal()}
F.pl.oninput=()=>F.pl.setCustomValidity('');
$('form').onsubmit=e=>{e.preventDefault();
  const raw=F.pl.value.replace(/[$,\s]/g,''),pl=Number(raw);
  if(!raw||!Number.isFinite(pl)){F.pl.setCustomValidity('ใส่เป็นตัวเลข เช่น 450 หรือ -150');F.pl.reportValidity();return}
  const item={id:editing||Date.now(),date:F.date.value,asset:F.asset.value.trim(),side:F.side.value,tags:[...picked],pl,note:F.note.value.trim()};
  data.trades=[...data.trades.filter(x=>x.id!==item.id),item];clearForm();commit()};
$('boxForm').onsubmit=e=>{e.preventDefault();action();$('box').close();commit()};
$('close').onclick=()=>$('box').close();
$('cancel').onclick=clearForm;
$('add').onclick=()=>{clearForm();focusForm()};
$('editGoal').onclick=()=>{G.capital.value=data.capital;G.goal.value=data.goal;G.rate.value=data.rate||34;openDialog('แก้เป้าหมาย',()=>{data.capital=Number(G.capital.value)||0;data.goal=Number(G.goal.value)||data.goal;data.rate=Number(G.rate.value)||34},true)};
$('reset').onclick=()=>openDialog('ล้างข้อมูลทั้งหมดใช่ไหม กู้คืนไม่ได้',()=>{data=fresh();clearForm()});
$('demo').onclick=()=>{data.trades=[850,420,-210,1100,-300,950,1300].map((pl,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return{id:i+1,date:day(d),asset:['XAUUSD','BTCUSD','EURUSD','USTEC100'][i%4],side:i%2?'Sell':'Buy',pl,note:'ตัวอย่าง'}});commit()};
function theme(light){document.documentElement.classList.toggle('light',light);put('theme',light?'🌙':'☀️')}
let saved;try{saved=localStorage.getItem(KEY+'-theme')}catch(e){}
theme(saved==='light');
$('theme').onclick=()=>{const l=!document.documentElement.classList.contains('light');theme(l);store(KEY+'-theme',l?'light':'dark')};
function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;e.className=cls||'';return e}
function drawTags(){$('tags').replaceChildren(...TAGS.map(g=>{const b=el('button',g,'btn'+(picked.has(g)?' go':''));b.type='button';b.setAttribute('aria-pressed',picked.has(g));b.onclick=()=>{picked.has(g)?picked.delete(g):picked.add(g);drawTags()};return b}))}
function extras(total){
  put('cur',data.thb?'฿ THB':'$ USD');
  put('privacy',data.hide?'🙈 แสดงยอด':'👁️ ซ่อนยอด');
  $('privacy').setAttribute('aria-pressed',!!data.hide);
  const m=[...[100,250,500,1000,2500,5000].filter(v=>v<data.goal),data.goal],i=m.findIndex(v=>total<v),from=i>0?m[i-1]:0;
  put('next',i<0?'ผ่านครบทุกด่านแล้ว 🎉':`ด่าน ${i+1}: กำไร ${usd(m[i])} เหลืออีก ${usd(m[i]-total)}`);
  $('mbar').style.width=(i<0?100:Math.max(0,(total-from)/(m[i]-from)*100))+'%';
  $('miles').replaceChildren(...m.map((v,k)=>el('span',(total>=v?'✅ ':'🔒 ')+usd(v),'btn'+(k===i?' go':''))));
  const y=view.getFullYear(),mo=view.getMonth();put('month',view.toLocaleDateString('th-TH',{month:'short',year:'numeric'}));
  const cells=['จ','อ','พ','พฤ','ศ','ส','อา'].map(d=>el('b',d));
  for(let k=(view.getDay()+6)%7;k>0;k--)cells.push(el('span',''));
  for(let d=1;d<=new Date(y,mo+1,0).getDate();d++){const key=day(new Date(y,mo,d)),list=data.trades.filter(x=>x.date===key),v=sum(list);
    const c=el('div',d,'min-h-[2.75rem] min-w-0 rounded-md border border-[color:var(--line)] p-0.5');
    if(list.length){c.style.background=v>0?'rgba(16,185,129,.35)':v<0?'rgba(244,63,94,.35)':'rgba(148,163,184,.3)';c.append(el('div',sg(v),'break-all text-[10px] font-bold'))}
    cells.push(c)}
  $('cal').replaceChildren(...cells);
  const rows=TAGS.map(g=>{const l=data.trades.filter(x=>(x.tags||[]).includes(g));return l.length?el('p',`${g}: ${l.length} ไม้, แพ้ ${l.filter(x=>x.pl<0).length}, รวม ${sg(sum(l))}`):null}).filter(Boolean);
  $('tagSum').replaceChildren(...(rows.length?rows:[el('p','กดเลือกแท็กตอนบันทึกไม้ แล้วสรุปจะขึ้นที่นี่','mute')]));
}
$('cur').onclick=()=>{data.thb=!data.thb;commit()};
$('privacy').onclick=()=>{data.hide=!data.hide;commit()};
$('prev').onclick=()=>{view.setMonth(view.getMonth()-1);render()};
$('nextM').onclick=()=>{view.setMonth(view.getMonth()+1);render()};
$('fa').onchange=$('fr').onchange=render;
$('exp').onclick=()=>{
  const filename='goalvault-backup-'+day(new Date())+'.json';
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('imp').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const s=JSON.parse(await f.text());
    if(!s||!Array.isArray(s.trades)||!s.trades.every(x=>Number.isFinite(x.id)&&Number.isFinite(x.pl)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&typeof x.asset==='string'&&(!x.tags||Array.isArray(x.tags)))||!(s.goal>0)||!Number.isFinite(s.capital))throw 0;
    openDialog(`แทนที่ข้อมูลปัจจุบันด้วยไฟล์นี้ (${s.trades.length} รายการ) ใช่ไหม`,()=>{data={...fresh(),...s};clearForm();put('msg','นำเข้าข้อมูลแล้ว')});
  }catch(err){put('msg','ไฟล์นี้ไม่ใช่ไฟล์สำรองของ GoalVault')}};
window.onresize=chart;
clearForm();render();
