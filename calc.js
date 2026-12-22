// Усі суми в копійках
const sum=a=>a.reduce((s,o)=>s+o.amount,0);
function day(ops,date,s){
 const d=ops.filter(o=>o.date===date),t=k=>d.filter(o=>o.type===k);
 const inc=sum(t('income')),exp=sum(t('expense'));
 const nec=sum(t('expense').filter(o=>o.cat==='transport'||s.cats.find(c=>c.id===o.cat)?.necessary));
 const min=Math.round(inc*s.pct/100),rest=inc-exp;
 return {ops:d,inc,exp,nec,min,rest,saved:sum(t('save')),max:Math.max(0,inc-min-nec),rec:Math.max(0,rest)};
}
function totals(ops){
 const t=k=>sum(ops.filter(o=>o.type===k)),inc=t('income'),exp=t('expense'),sav=t('save')-t('withdraw');
 return {inc,exp,sav,avail:inc-exp-sav};
}
function warning(d){
 if(!d.inc)return '';
 if(d.nec>d.inc-d.min)return 'Необхідні витрати сьогодні перевищують бюджет, тому мінімум накопичень недосяжний. Це чесний стан речей: не відмовляйся від їжі, транспорту та важливого.';
 if(d.rest<d.min)return 'Ти витратив більше, ніж дозволяє твій бюджет для збереження мінімуму доходу. Переглянь необов’язкові витрати.';
 if(d.exp>(d.inc-d.min)*0.8)return 'Увага! Твої витрати наближаються до мінімального ліміту накопичень. Спробуй обрати дешевший варіант їжі, щоб зберегти свої заощадження.';
 return '';
}
if(typeof module!=='undefined')module.exports={day,totals,warning};
