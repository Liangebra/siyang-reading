/* Offline preview only. Never used by the live server. */
(()=>{
const host=document.body.dataset.host==="yes";
const s={host,joined:!host,name:host?"":"读者",stage:1,round:1,drawing:true,exchange:"closed",role:null,submitted:false,ownThought:null,received:null,deadline:Math.floor(Date.now()/1000)+25*60,serverTime:0,members:[{name:"读者",role:null},{name:"王艺博",role:1},{name:"梁敬皓",role:2}],thoughtCount:0};
const durations=[8,25,25,5,22,5,0],realFetch=window.fetch.bind(window);
function stage(n){s.stage=n;s.deadline=Math.floor(Date.now()/1000)+durations[n]*60;s.drawing=n<=2;s.exchange=n===4?"open":"closed";s.received=null;s.role=null}
function response(x,status=200){return Promise.resolve(new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json"}}))}
window.fetch=(url,options={})=>{
 if(typeof url!=="string"||!url.startsWith("/api/"))return realFetch(url,options);
 let path=url.slice(5),p={};try{p=JSON.parse(options.body||"{}")}catch{}
 s.serverTime=Math.floor(Date.now()/1000);
 if(path==="state")return response(s);
 if(path==="join"){s.joined=true;s.name=p.name||"读者"}
 else if(path==="login")s.host=true;
 else if(path==="draw"){if(s.role===null)s.role=Math.floor(Math.random()*5);s.members[0].role=s.role;return response({role:s.role})}
 else if(path==="thought"){s.submitted=true;s.ownThought=p.body;s.thoughtCount=3}
 else if(path==="control"){switch(p.action){case "stage":stage(p.stage);break;case "drawing":s.drawing=!s.drawing;break;case "new_round":s.round++;s.role=null;s.members[0].role=null;s.drawing=true;break;case "open_exchange":s.exchange="open";s.thoughtCount=3;break;case "distribute":s.exchange="distributed";break;case "reset":stage(0);s.round=1;s.thoughtCount=0;break}}
 return response({ok:true});
};
let bar=document.createElement("details");bar.id="preview-tools";bar.style.cssText="position:fixed;top:8px;right:8px;z-index:15;max-width:calc(100% - 16px);font:12px/1.5 system-ui,sans-serif;background:#fffdf5;color:#282722;border:1px solid #b7b2a4;padding:5px 9px";let summary=document.createElement("summary");summary.textContent="演示模式";bar.append(summary);
let row=document.createElement("div");row.style.cssText="display:flex;flex-wrap:wrap;gap:5px;max-width:260px;padding:7px 0";function add(label,fn){let b=document.createElement("button");b.textContent=label;b.style.cssText="font:12px system-ui;padding:5px 8px;min-height:34px;border:1px solid #bbb;background:white;color:#222";b.onclick=()=>{fn();bar.open=false};row.append(b)}
add("入场",()=>{if(host)s.host=false;else s.joined=false});
add("现场抽卡",()=>{s.host=host;s.joined=!host;stage(1)});
add("已抽取",()=>{s.host=host;s.joined=!host;stage(2);s.role=3});
add("匿名投稿",()=>{s.host=host;s.joined=!host;stage(4)});
add("收到思想",()=>{s.host=host;s.joined=!host;stage(4);s.exchange="distributed";s.received="等待不一定意味着停滞。也许我们正是在等待中学会理解自由。"});
add("落幕",()=>{s.host=host;s.joined=!host;stage(6)});
let link=document.createElement("a");link.href=host?"index.html":"host.html";link.textContent=host?"切换成员端 ↗":"切换主持端 ↗";link.style.cssText="display:block;padding:5px 0";bar.append(row,link);document.body.append(bar);
})();
