
const KEY="hassleFarm_v1";
const today=()=>new Date().toISOString().slice(0,10);
const fmt=(n,d=0)=>Number(n||0).toLocaleString("ru-RU",{maximumFractionDigits:d,minimumFractionDigits:0});
const money=n=>fmt(n,2)+" ₽";
const defaultData={settings:{rate:100,uahRate:0.45,startBalance:0},farm:[],sales:[],items:[],currencySales:[]};
let data=load();

function load(){try{return {...structuredClone(defaultData),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch(e){return structuredClone(defaultData)}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function cashBalance(){return Number(data.settings.startBalance||0)+data.sales.reduce((s,x)=>s+Number(x.sellPrice||0)-Number(x.buyPrice||0),0)-data.items.reduce((s,x)=>s+Number(x.buyPrice||0),0)+data.currencySales.reduce((s,x)=>s+Number(x.amount||0)*Number(x.rate||data.settings.rate),0)}
function farmTotal(){return data.farm.reduce((s,x)=>s+Number(x.amount||0),0)}
function farmValue(kk){return kk*Number(data.settings.rate)}
function dateLabel(d){if(!d)return"";return new Date(d+"T12:00:00").toLocaleDateString("ru-RU",{day:"2-digit",month:"short"})}
function toast(t){const el=document.getElementById("toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function empty(msg){return `<div class="empty-state"><strong>❄</strong>${msg}</div>`}
function activity(icon,title,sub,amount,cls=""){return `<div class="activity-item"><div class="activity-icon ${cls}">${icon}</div><div class="activity-main"><b>${esc(title)}</b><small>${esc(sub)}</small></div><div class="activity-amount">${amount}</div></div>`}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

function allEvents(){return [
 ...data.farm.map(x=>({type:"farm",date:x.date,title:"Фарм валюты",sub:`${fmt(x.amount,2)} кк${x.note?" · "+x.note:""}`,amount:`+${money(farmValue(x.amount))}`,sort:x.created||x.date})),
 ...data.sales.map(x=>({type:"trade",date:x.sellDate||x.buyDate,title:x.name,sub:`Покупка ${money(x.buyPrice)} · Продажа ${money(x.sellPrice)}`,amount:`${x.sellPrice>=x.buyPrice?"+":""}${money(x.sellPrice-x.buyPrice)}`,sort:x.updated||x.created||x.buyDate})),
 ...data.currencySales.map(x=>({type:"currency",date:x.date,title:"Продажа игровой валюты",sub:`${fmt(x.amount,2)} кк · ${money(x.rate)} за 1кк`,amount:`+${money(x.amount*x.rate)}`,sort:x.created||x.date}))
 ].sort((a,b)=>String(b.sort).localeCompare(String(a.sort)))}

function render(){
 const cash=cashBalance(),rate=data.settings.uahRate||.45,total=farmTotal();
 const tFarm=data.farm.filter(x=>x.date===today()).reduce((s,x)=>s+x.amount,0);
 const tProfit=data.sales.filter(x=>(x.sellDate||x.buyDate)===today()).reduce((s,x)=>s+(Number(x.sellPrice||0)-Number(x.buyPrice||0)),0);

 set("cashBalance",`${fmt(cash,2)} <small>₽</small>`);
 set("cashUah",`≈ ${fmt(cash*rate,2)} ₴`);
 set("farmTotal",`${fmt(total,2)} <small>кк</small>`);
 set("farmWorth",`≈ ${money(farmValue(total))}`);
 set("todayFarm",`${fmt(tFarm,2)} <small>кк</small>`);
 set("todayWorth",`≈ ${money(farmValue(tFarm))}`);
 set("todayDate",new Date().toLocaleDateString("ru-RU",{day:"numeric",month:"long"}));
 set("todayRub",money(farmValue(tFarm)));
 set("todayProfit",money(tProfit));
 set("todayProfitMirror",money(tProfit));
 set("todayOps",allEvents().filter(x=>x.date===today()).length);

 const events=allEvents();
 setHTML("recentList",events.slice(0,4).map(e=>activity(e.type==="farm"?"❄":e.type==="trade"?"↗":"₽",e.title,`${dateLabel(e.date)} · ${e.sub}`,e.amount,e.type==="trade"?"trade":"")).join("")||empty("Пока нет операций. Запиши первый фарм!"));

 set("stockAmount",`${fmt(total-data.currencySales.reduce((s,x)=>s+Number(x.amount||0),0),2)} кк`);
 set("stockValue",money(farmValue(Math.max(0,total-data.currencySales.reduce((s,x)=>s+Number(x.amount||0),0)))));

 setHTML("farmList",[...data.farm].reverse().map(x=>activity("❄","Фарм валюты",`${dateLabel(x.date)} · ${x.note||"Без заметки"}`,`+${fmt(x.amount,2)} кк`)).join("")||empty("Записей пока нет."));

 const profit=data.sales.reduce((s,x)=>s+Number(x.sellPrice||0)-Number(x.buyPrice||0),0);
 set("resaleProfit",money(profit));
 set("activeItems",data.items.length);

 setHTML("itemsList",data.items.map(x=>`<div class="item-card"><div class="item-head"><b>${esc(x.name)}</b><span class="status">НЕ ПРОДАН</span></div><div class="item-meta"><span>Куплен<br><b>${money(x.buyPrice)}</b></span><span>Дата<br><b>${dateLabel(x.buyDate)}</b></span></div><div class="item-actions"><button onclick="sellItem('${x.id}')">Продать товар</button><button onclick="deleteItem('${x.id}')">Отменить покупку</button></div></div>`).join("")||empty("Пока нет товаров. Добавь первую покупку."));

 set("allFarm",`${fmt(total,2)} кк`);
 set("allProfit",money(profit));
 set("soldKK",`${fmt(data.currencySales.reduce((s,x)=>s+x.amount,0),2)} кк`);

 renderAnalytics(7);
 renderHistory("all");
}

function set(id,v){const e=document.getElementById(id);if(e)e.innerHTML=v}
function setHTML(id,v){const e=document.getElementById(id);if(e)e.innerHTML=v}

function renderAnalytics(period){
 const since=period==="all"?"0000-01-01":new Date(Date.now()-(period-1)*86400000).toISOString().slice(0,10);
 const farm=data.farm.filter(x=>x.date>=since);
 const total=farm.reduce((s,x)=>s+x.amount,0);
 const res=data.sales.filter(x=>(x.sellDate||x.buyDate)>=since).reduce((s,x)=>s+x.sellPrice-x.buyPrice,0);

 set("periodFarm",money(farmValue(total)));
 set("periodKK",`${fmt(total,2)} кк`);
 set("periodResale",money(res));

 const days=period==="all"?7:Math.min(period,14),arr=[];
 for(let i=days-1;i>=0;i--){
  const d=new Date(Date.now()-i*86400000).toISOString().slice(0,10);
  arr.push({d,v:farm.filter(x=>x.date===d).reduce((s,x)=>s+x.amount,0)*data.settings.rate});
 }
 const max=Math.max(1,...arr.map(x=>x.v));
 setHTML("farmChart",arr.map(x=>`<div class="bar"><div class="bar-fill" style="height:${Math.max(3,x.v/max*100)}%"></div><span class="bar-label">${new Date(x.d+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short"}).replace(".","")}</span></div>`).join(""));
}

function renderHistory(filter){
 let ev=allEvents();
 if(filter!=="all")ev=ev.filter(x=>x.type===filter);
 setHTML("historyList",ev.map(e=>activity(e.type==="farm"?"❄":e.type==="trade"?"↗":"₽",e.title,`${dateLabel(e.date)} · ${e.sub}`,e.amount,e.type==="trade"?"trade":"")).join("")||empty("Операций с таким фильтром пока нет."));
}

function go(page){
 document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+page));
 document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.page===page));
 window.scrollTo({top:0,behavior:"smooth"});
}

document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
document.getElementById("settingsBtn").onclick=()=>go("settings");

document.getElementById("farmDate").value=today();
document.getElementById("buyDate").value=today();

function previewFarm(){
 const v=Number(document.getElementById("farmAmount").value||0),rub=farmValue(v);
 set("farmPreview",`${money(rub)} <small>≈ ${fmt(rub*data.settings.uahRate,2)} ₴</small>`);
}

document.getElementById("farmAmount").addEventListener("input",previewFarm);

document.getElementById("farmForm").addEventListener("submit",e=>{
 e.preventDefault();
 const amount=Number(document.getElementById("farmAmount").value);
 if(amount<=0)return;
 data.farm.push({id:crypto.randomUUID(),amount,date:document.getElementById("farmDate").value,note:document.getElementById("farmNote").value,created:new Date().toISOString()});
 e.target.reset();
 document.getElementById("farmDate").value=today();
 previewFarm();
 save();
 toast("Фарм добавлен ❄");
});

document.getElementById("sellCurrencyBtn").onclick=()=>{
 document.getElementById("sellRate").value=data.settings.rate;
 document.getElementById("sellDialog").showModal();
};

document.getElementById("sellForm").addEventListener("submit",e=>{
 e.preventDefault();
 const amount=Number(document.getElementById("sellAmount").value),rate=Number(document.getElementById("sellRate").value);
 if(amount<=0||rate<=0)return;
 const already=data.currencySales.reduce((s,x)=>s+x.amount,0),available=farmTotal()-already;
 if(amount>available){toast("Столько валюты ещё не накоплено");return}
 data.currencySales.push({id:crypto.randomUUID(),amount,rate,date:today(),created:new Date().toISOString()});
 document.getElementById("sellDialog").close();
 e.target.reset();
 save();
 toast("Продажа валюты учтена!");
});

document.getElementById("buyForm").addEventListener("submit",e=>{
 e.preventDefault();
 const price=Number(document.getElementById("buyPrice").value);
 if(price<=0)return;
 if(cashBalance()<price){toast("Недостаточно средств на балансе");return}
 data.items.push({id:crypto.randomUUID(),name:document.getElementById("itemName").value,buyPrice:price,buyDate:document.getElementById("buyDate").value,created:new Date().toISOString()});
 e.target.reset();
 document.getElementById("buyDate").value=today();
 save();
 toast("Покупка добавлена, баланс списан");
});

window.sellItem=id=>{
 const item=data.items.find(x=>x.id===id);
 if(!item)return;
 const raw=prompt(`За сколько продал «${item.name}»? (₽)`);
 if(raw===null)return;
 const price=Number(raw.replace(",","."));
 if(!Number.isFinite(price)||price<=0){toast("Введи корректную сумму");return}
 const date=prompt("Дата продажи (ГГГГ-ММ-ДД)",today())||today();
 data.sales.push({...item,sellPrice:price,sellDate:date,updated:new Date().toISOString()});
 data.items=data.items.filter(x=>x.id!==id);
 save();
 toast(`Продажа записана. Прибыль: ${money(price-item.buyPrice)}`);
};

window.deleteItem=id=>{
 if(!confirm("Отменить покупку и вернуть деньги на баланс?"))return;
 data.items=data.items.filter(x=>x.id!==id);
 save();
 toast("Покупка отменена, средства возвращены");
};

document.querySelectorAll("[data-period]").forEach(b=>b.onclick=()=>{
 document.querySelectorAll("[data-period]").forEach(x=>x.classList.toggle("selected",x===b));
 renderAnalytics(b.dataset.period);
});

document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{
 document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x===b));
 renderHistory(b.dataset.filter);
});

document.getElementById("rateInput").value=data.settings.rate;
document.getElementById("uahRateInput").value=data.settings.uahRate;
document.getElementById("startBalanceInput").value=data.settings.startBalance;

document.getElementById("saveSettings").onclick=()=>{
 const rate=Number(document.getElementById("rateInput").value),uah=Number(document.getElementById("uahRateInput").value),start=Number(document.getElementById("startBalanceInput").value);
 if(rate<=0||uah<=0){toast("Проверь курс валют");return}
 data.settings={rate,uahRate: uah,startBalance:start};
 save();
 previewFarm();
 toast("Настройки сохранены");
};

document.getElementById("exportBtn").onclick=()=>{
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),a=document.createElement("a");
 a.href=URL.createObjectURL(blob);
 a.download="hassle-farm-backup.json";
 a.click();
 URL.revokeObjectURL(a.href);
 toast("Резервная копия готова");
};

document.getElementById("importFile").onchange=async e=>{
 const f=e.target.files[0];
 if(!f)return;
 try{
  const obj=JSON.parse(await f.text());
  if(!obj.settings||!Array.isArray(obj.farm))throw Error();
  data={...structuredClone(defaultData),...obj};
  save();
  toast("Данные восстановлены");
 }catch(err){toast("Не удалось прочитать файл копии")}
 e.target.value="";
};

document.getElementById("resetBtn").onclick=()=>{
 if(confirm("Точно удалить все записи HASSLE FARM? Сначала экспортируй резервную копию.")){
  data=structuredClone(defaultData);
  save();
  toast("Данные сброшены");
 }
};

render();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
