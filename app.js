let S={ops:[],set:{fare:2000,pct:10,cats:[{id:'must',name:'Обов’язкові витрати',necessary:true},{id:'own',name:'Особисті покупки'},{id:'fun',name:'Розваги'},{id:'etc',name:'Інше'}]}};
let tab=0,sel,month,db;
const $=q=>document.querySelector(q),iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>iso(new Date());
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const f=k=>(k/100).toLocaleString('uk-UA',{maximumFractionDigits:2})+' ₴';
const T={income:'Дохід',expense:'Витрата',save:'Відкладено',withdraw:'Вилучено із накопичень'},SRC=['Батьки','Власний заробіток','Інше'];
const cat=id=>({food:'Їжа',transport:'Транспорт'})[id]||S.set.cats.find(c=>c.id===id)?.name||'Інше';
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('wealth',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function persist(){const tx=db.transaction('s','readwrite');tx.objectStore('s').put(S,'state');tx.onerror=tx.onabort=()=>alert('Не вдалося зберегти! Зроби експорт копії.');draw()}
const card=(l,v,c='')=>`<div class="card"><small>${l}</small><b class="${c}">${v}</b></div>`;
const list=a=>a.length?'<div class="card">'+[...a].sort((x,y)=>y.date.localeCompare(x.date)).map(o=>`<div class="row" data-a="edit" data-v="${o.id}"><span>${o.type==='income'?esc(o.src):o.type==='expense'?esc(cat(o.cat)):T[o.type]}<br><small style="text-decoration:underline">Змінити або видалити</small><br><small>${o.date}${o.trips?', поїздок: '+o.trips:''}${o.note?', '+esc(o.note):''}</small></span><b class="${o.type==='expense'?'r':'g'}">${o.type==='expense'?'−':o.type==='withdraw'?'↩ ':'+'}${f(o.amount)}</b></div>`).join('')+'</div>':'<div class="card"><small>Операцій ще немає. Почни з кнопки «Додати дохід».</small></div>';
const period=from=>S.ops.filter(o=>o.type==='save'&&o.date>=from&&o.date<=today()).reduce((s,o)=>s+o.amount,0);

function home(){
 const t=totals(S.ops),d=day(S.ops,today(),S.set),todo=Math.max(0,Math.min(d.rec-d.saved,t.avail)),w=warning(d);
 const mon=new Date();mon.setDate(mon.getDate()-(mon.getDay()+6)%7);
 return `<h1>Wealth Tracker</h1><div class="hero">Мої накопичення<b>${f(t.sav)}</b>Усього моїх коштів: ${f(t.avail+t.sav)}</div>
 <div class="grid">${card('Доступно для витрат',f(t.avail),t.avail<0?'r':'')}${card('Відкладено сьогодні',f(d.saved),'g')}${card('Отримано за весь час',f(t.inc))}${card('Витрачено за весь час',f(t.exp))}</div>
 <div class="card" style="margin-top:10px"><small>Рекомендовано відкласти сьогодні</small><h1 class="g">${f(d.rec)}</h1><small>Мінімум ${S.set.pct}%: ${f(d.min)}. Можна витратити за день: ${f(d.max)}</small>
 ${todo?`<button class="go" data-a="rec" data-v="${todo}">Відкласти ${f(todo)}</button>`:''}</div>
 ${w?`<div class="card warn">${w}</div>`:''}${t.avail<0?'<div class="card warn">Доступний баланс від’ємний. Перевір операції або вилучи гроші з накопичень.</div>':''}
 <div class="grid"><button class="pri" data-a="add" data-v="income">Додати дохід</button><button class="pri" data-a="add" data-v="expense">Додати витрату</button><button data-a="add" data-v="save">Відкласти</button><button data-a="add" data-v="withdraw">Вилучити</button></div>
 <h2>Операції сьогодні</h2>${list(d.ops)}<h2>Відкладено</h2><div class="card">${[['Сьогодні',d.saved],['Цього тижня',period(iso(mon))],['Цього місяця',period(today().slice(0,8)+'01')],['Накопичення зараз',t.sav]].map(x=>`<div class="row">${x[0]}<b>${f(x[1])}</b></div>`).join('')}</div>`;
}
function calendar(){
 const [y,m]=month.split('-').map(Number),n=new Date(y,m,0).getDate(),k=v=>v?(v>=1e6?(v/1e5).toFixed(1)+'к':Math.round(v/100)):'';
 let c=['Пн','Вт','Ср','Чт','Пт','Сб','Нд'].map(x=>`<small>${x}</small>`).join('')+'<i></i>'.repeat((new Date(y,m-1,1).getDay()+6)%7);
 for(let i=1;i<=n;i++){const date=month+'-'+String(i).padStart(2,'0'),d=day(S.ops,date,S.set);c+=`<button class="${date===sel?'sel':''}" data-a="day" data-v="${date}"><b>${i}</b><br>${k(d.inc)}<br><span class="r">${k(d.exp)}</span><br><span class="g">${k(d.saved)}</span></button>`}
 const d=day(S.ops,sel,S.set),part=id=>f(sum(d.ops.filter(o=>o.type==='expense'&&o.cat===id)));
 return `<h1>Календар</h1><div class="grid" style="grid-template-columns:1fr 3fr 1fr"><button data-a="mon" data-v="-1">‹</button><input type="month" id="mi" value="${month}"><button data-a="mon" data-v="1">›</button></div><p><small>У клітинці: дохід, витрати, накопичення</small></p><div class="cal">${c}</div>
 <h2>${sel}</h2><div class="card">${[['Дохід',f(d.inc)],['Поїздок',d.ops.reduce((s,o)=>s+(o.trips||0),0)],['Транспорт',part('transport')],['Їжа',part('food')],['Інші витрати',f(d.exp-sum(d.ops.filter(o=>o.type==='expense'&&['food','transport'].includes(o.cat))))],['Відкладено',f(d.saved)],['Мінімум '+S.set.pct+'%',d.inc?(d.saved>=d.min?'✅ виконано':'❌ ще не виконано'):'доходу не було']].map(x=>`<div class="row">${x[0]}<b>${x[1]}</b></div>`).join('')}</div>${list(d.ops)}
 <div class="grid"><button data-a="add" data-v="income">Додати дохід</button><button data-a="add" data-v="expense">Додати витрату</button></div>`;
}
const bars=(rows,c='')=>{const max=Math.max(1,...rows.map(r=>r[1]));return rows.map(r=>`<small>${esc(r[0])}: ${f(r[1])}</small><div class="bar ${c}" style="width:${Math.max(0,r[1]/max*100)}%"></div>`).join('')||'<small>Ще немає даних</small>'};
function stats(){
 const t=totals(S.ops),group=(type,key)=>{const r={};S.ops.filter(o=>o.type===type).forEach(o=>r[key(o)]=(r[key(o)]||0)+o.amount);return r};
 const days=new Set(S.ops.map(o=>o.date)).size,incDays=Object.keys(group('income',o=>o.date)).length,dep=sum(S.ops.filter(o=>o.type==='save'));
 const best=r=>{const e=Object.entries(r).sort((a,b)=>b[1]-a[1])[0];return e?e[0]+', '+f(e[1]):'немає'};
 const mo=o=>o.date.slice(0,7),mi=group('income',mo),me=group('expense',mo),ms=[...new Set(S.ops.map(mo))].sort();
 let run=0;const line=ms.map(m=>[m,run+=sum(S.ops.filter(o=>mo(o)===m&&o.type==='save'))-sum(S.ops.filter(o=>mo(o)===m&&o.type==='withdraw'))]);
 return `<h1>Статистика</h1><div class="card">${[['Загальний дохід',f(t.inc)],['Загальні витрати',f(t.exp)],['Накопичення',f(t.sav)],['Середній дохід за день із доходом',f(incDays?t.inc/incDays:0)],['Середнє відкладене за активний день',f(days?dep/days:0)],['Середній відсоток заощаджень',(t.inc?Math.round(dep/t.inc*100):0)+'%'],['Найкращий день',best(group('save',o=>o.date))],['Найкращий місяць',best(group('save',mo))]].map(x=>`<div class="row"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>
 <h2>Доходи та витрати за місяцями</h2><div class="card">${bars(ms.slice(-6).flatMap(m=>[[m+' дохід',mi[m]||0],[m+' витрати',me[m]||0]]))}</div>
 <h2>Динаміка накопичень</h2><div class="card">${bars(line.slice(-12),'g')}</div>
 <h2>Витрати за категоріями</h2><div class="card">${bars(Object.entries(group('expense',o=>cat(o.cat))))}</div>`;
}
function settings(){
 return `<h1>Налаштування</h1><div class="card"><label>Вартість поїздки, ₴<input id="fare" type="number" inputmode="decimal" value="${S.set.fare/100}"></label><label>Мінімум накопичень, %<input id="pct" type="number" inputmode="numeric" value="${S.set.pct}"></label></div>
 <h2>Категорії</h2><div class="card">${S.set.cats.map(c=>`<div class="row"><input data-c="${c.id}" value="${esc(c.name)}"><button class="del" style="width:auto" data-a="delcat" data-v="${c.id}">✕</button></div>`).join('')}<button data-a="addcat">Додати категорію</button></div>
 <h2>Дані</h2><div class="grid"><button data-a="json">Експорт копії</button><button data-a="csv">Завантажити CSV</button></div><label style="margin-top:10px">Імпорт копії (замінить поточні дані)<input type="file" id="imp" accept=".json,application/json"></label><h2>Усі операції</h2>${list(S.ops)}`;
}
function draw(){
 $('#m').innerHTML=[home,calendar,stats,settings][tab]();
 $('#n').innerHTML=['Головна','Календар','Статистика','Налаштування'].map((x,i)=>`<button class="${i===tab?'on':''}" data-a="tab" data-v="${i}">${x}</button>`).join('');
}
function form(type,o={}){
 const exp=type==='expense',d=$('#dl'),opt=(a,v)=>a.map(([i,n])=>`<option value="${i}" ${i===v?'selected':''}>${esc(n)}</option>`).join('');
 d.innerHTML=`<h2>${T[type]}</h2><form>${exp?`<label>Категорія<select name="cat">${opt([['food','Їжа'],['transport','Транспорт'],...S.set.cats.map(c=>[c.id,c.name])],o.cat||'food')}</select></label><label id="tr">Кількість поїздок<input name="trips" type="number" inputmode="numeric" min="1" step="1" value="${o.trips||1}"></label>`:''}
 <label id="am">Сума, ₴<input name="amount" inputmode="decimal" value="${o.amount?o.amount/100:''}"></label>${type==='income'?`<label>Джерело<select name="src">${opt(SRC.map(s=>[s,s]),o.src)}</select></label>`:''}
 <label>Дата<input name="date" type="date" required value="${o.date||(tab===1?sel:today())}"></label><label>Коментар<input name="note" value="${esc(o.note)}" placeholder="обід, напій…"></label><p id="pv"></p><button class="go">Зберегти</button></form>${o.id?'<button class="del" id="x">Видалити</button>':''}<button id="c">Скасувати</button>`;
 const fm=d.querySelector('form'),E=fm.elements,fare=o.fare||S.set.fare;
 const sync=()=>{if(!exp)return;const tr=E.cat.value==='transport';$('#tr').hidden=!tr;$('#am').hidden=tr;E.trips.disabled=!tr;$('#pv').textContent=tr?'Разом: '+f((+E.trips.value||0)*fare):''};
 fm.oninput=sync;sync();
 fm.onsubmit=e=>{e.preventDefault();const tr=exp&&E.cat.value==='transport',trips=tr?+E.trips.value:0,amount=tr?trips*fare:Math.round(parseFloat(E.amount.value.replace(/\s/g,'').replace(',','.'))*100);
  if(!(amount>0)||(tr&&!Number.isInteger(trips)))return alert('Введи коректну суму');
  const n={id:o.id||Date.now()+''+Math.random(),type,amount,date:E.date.value,note:E.note.value.trim()};
  if(exp){n.cat=E.cat.value;if(tr){n.trips=trips;n.fare=fare}}if(type==='income')n.src=E.src.value;
  const next=[...S.ops.filter(x=>x.id!==n.id),n],t=totals(next);
  if(type==='save'&&t.avail<0)return alert('Недостатньо доступних грошей');
  if(type==='withdraw'&&t.sav<0)return alert('Стільки в накопиченнях немає');
  S.ops=next;d.close();persist()};
 $('#c').onclick=()=>d.close();
 if(o.id)$('#x').onclick=()=>{if(confirm('Видалити операцію?')){const next=S.ops.filter(x=>x.id!==o.id);if(totals(next).sav<0)return alert('Спочатку зміни вилучення з накопичень');S.ops=next;d.close();persist()}};
 d.showModal();
}
async function share(name,text,type){
 const file=new File([text],name,{type});
 if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}).catch(()=>{});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();
}
document.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const {a,v}=b.dataset;
 if(a==='tab'){tab=+v;draw();scrollTo(0,0)}
 if(a==='add')form(v);
 if(a==='rec')form('save',{amount:+v,date:today()});
 if(a==='edit'){const o=S.ops.find(x=>x.id===v);form(o.type,o)}
 if(a==='day'){sel=v;draw()}
 if(a==='mon'){const [y,m]=month.split('-').map(Number);month=iso(new Date(y,m-1+ +v,1)).slice(0,7);sel=month+'-01';draw()}
 if(a==='addcat'){const name=prompt('Назва категорії')?.trim();if(name){S.set.cats.push({id:'c'+Date.now(),name,necessary:confirm('Це обов’язкові витрати? OK = так')});persist()}}
 if(a==='delcat'){if(S.ops.some(o=>o.cat===v))return alert('Категорія використовується в операціях');S.set.cats=S.set.cats.filter(c=>c.id!==v);persist()}
 if(a==='json')share('wealth-backup-'+today()+'.json',JSON.stringify(S),'application/json');
 if(a==='csv'){const q=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  share('wealth.csv','\ufeff'+[['Дата','Тип','Сума, грн','Категорія/джерело','Поїздки','Коментар'],...S.ops.map(o=>[o.date,T[o.type],String(o.amount/100).replace('.',','),o.src||(o.cat?cat(o.cat):''),o.trips,o.note])].map(r=>r.map(q).join(';')).join('\r\n'),'text/csv')}
};
document.onchange=async e=>{const x=e.target;
 if(x.id==='mi'&&x.value){month=x.value;sel=month+'-01';draw()}
 if(x.id==='fare'&&+x.value>0){S.set.fare=Math.round(x.value*100);persist()}
 if(x.id==='pct'&&x.value!==''&&x.value>=0&&x.value<=100){S.set.pct=+x.value;persist()}
 if(x.dataset.c&&x.value.trim()){S.set.cats.find(c=>c.id===x.dataset.c).name=x.value.trim();persist()}
 if(x.id==='imp'&&x.files[0])try{const n=JSON.parse(await x.files[0].text());
  const ok=n.set.fare>0&&n.set.pct>=0&&n.set.cats.every(c=>/^\w+$/.test(c.id))&&n.ops.every(o=>T[o.type]&&Number.isInteger(o.amount)&&o.amount>0&&/^\d{4}-\d\d-\d\d$/.test(o.date)&&/^[\d.]+$/.test(o.id)&&(o.trips===undefined||Number.isInteger(o.trips)));
  if(!ok)throw 0;if(confirm('Замінити поточні дані копією?')){S=n;persist()}}catch{alert('Файл копії пошкоджений або не той')}
};
(async()=>{sel=today();month=sel.slice(0,7);
 try{db=await idb();await new Promise((ok,no)=>{const r=db.transaction('s').objectStore('s').get('state');r.onsuccess=()=>{if(r.result)S=r.result;ok()};r.onerror=no})}catch{$('#m').textContent='Сховище недоступне. Відкрий застосунок не в приватному режимі.';return}
 navigator.storage?.persist?.();draw();navigator.serviceWorker?.register('sw.js');
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#dl').open)draw()});
})();
