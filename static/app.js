"use strict";
const $=id=>document.getElementById(id), isHost=document.body.dataset.host==="yes";
const roles=[
["提问者","以问题打开帷幕","找出一个值得继续追问的问题。","听见分享中让你疑惑、惊讶或尚未解释的地方。","如果戈多始终没有出现，等待本身发生了什么变化？"],
["质疑者","从另一侧观看","提出反例、补充条件或另一种解释。","留意一个可以商榷的判断，寻找其成立的条件。","于连的选择是否只能被理解为追求阶层上升？"],
["联想者","让作品走出舞台","联系其他作品、学科或生活经验。","寻找作品中的情境与你熟悉的事物之间的联系。","等待是否也出现在我们面对未来的不确定性时？"],
["阐释者","重新理解所见","用自己的语言重新解释分享中的一个观点。","尝试提炼你所理解的核心思想，再换一种表达。","我把等待理解为一种行动方式，而不仅是行动的缺失。"],
["记录者","为对话留下痕迹","归纳本轮值得保留的观点、分歧和问题。","留意交流中发生转变的理解，以及尚未达成共识的问题。","我们刚才对自由有两种不同的理解，它们的分歧在哪里？"]
];
const books=[
{title:"等待戈多",author:"塞缪尔·贝克特",speaker:"梁敬皓",art:"godot",act:"第一幕 · 14:08—14:33",body:"两个等待者在荒凉的道路旁等待始终未出现的戈多。重复的对话、悬而未决的行动与空旷的舞台，让人重新思考时间、希望与意义。",question:"当等待并没有带来所期待的结果，它本身是否仍有意义？"},
{title:"红与黑",author:"司汤达",speaker:"王艺博",art:"red-black",act:"第二幕 · 14:33—14:58",body:"于连·索雷尔在个人抱负与社会秩序之间不断寻找自己的位置。作品以细密的心理刻画揭示欲望、阶层、爱情与自我之间的张力。",question:"当一个人努力改变自己的处境，他是在成为自己，还是在扮演一个角色？"}
];
const stages=["序幕","第一幕 · 等待戈多","第二幕 · 红与黑","幕间","帷幕之间","余韵","落幕"];
const times=["14:00—14:08","14:08—14:33","14:33—14:58","14:58—15:03","15:03—15:25","15:25—15:30"];
const prompts=["等待是否也是一种行动？","我们是在选择自己的生活，还是在扮演别人期待的角色？","人能否在无法掌控的处境中决定自身生活的意义？"];
let latest=null, signature="", busy=false, fetching=false, activeView="live", selectedRole=0, draft="", clockBase=0, serverBase=0, lastStage=null, failed=false, lastRevealed=null, draftInitialized=false;
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function art(name,alt){let i=el("img");i.src="/art/"+name;i.alt=alt;i.width=420;i.height=600;i.decoding="async";return i}
function button(label,fn,cls="primary",disabled=false){const b=el("button",label,cls);b.type="button";b.disabled=disabled;b.addEventListener("click",fn);return b}
function heading(text,sub){const d=el("div");d.append(el("h3",text));if(sub)d.append(el("p",sub,"muted"));return d}
function msg(s){$("notice").textContent=s}
async function api(path,data){
  const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),9000);
  try{const r=await fetch("/api/"+path,{method:data===undefined?"GET":"POST",headers:data===undefined?{}:{"Content-Type":"application/json"},body:data===undefined?undefined:JSON.stringify(data),cache:"no-store",signal:ctl.signal});let x=await r.json();if(!r.ok)throw Error(x.error||"请求未完成");return x}finally{clearTimeout(t)}
}
function setBusy(v){busy=v;document.body.classList.toggle("pending",v);$("join").querySelector("button").disabled=v}
async function run(path,data){
  if(busy)return;setBusy(true);
  try{await api(path,data);if(path==="thought")draftInitialized=true;msg("");signature="";await refresh(true)}
  catch(e){msg(e.name==="AbortError"?"连接超时，请重试。":e.message)}
  finally{setBusy(false)}
}
function control(action,extra={}){run("control",{action,...extra})}
$("join").addEventListener("submit",e=>{e.preventDefault();run(isHost?"login":"join",isHost?{password:$("password").value}:{name:$("name").value,code:$("code").value})});
function showView(view,scroll=true){
  activeView=view;document.body.dataset.view=view;$("return-live").hidden=view==="live";document.querySelectorAll(".view").forEach(x=>x.hidden=x.id!=="view-"+view);
  document.querySelectorAll("[data-view]").forEach(b=>{if(b.dataset.view===view)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  $("hero").classList.toggle("compact",view!=="live"||Boolean(latest&&(isHost?latest.host:latest.joined)));
  if(scroll)window.scrollTo({top:0,behavior:"auto"});
}
const navDialog=$("navigation-dialog");
function openNav(){if(typeof navDialog.showModal==="function"){if(!navDialog.open)navDialog.showModal()}else navDialog.setAttribute("open","");document.body.classList.add("modal-open")}
function closeNav(){if(typeof navDialog.close==="function"&&navDialog.open)navDialog.close();else navDialog.removeAttribute("open");document.body.classList.remove("modal-open")}
$("open-nav").addEventListener("click",openNav);$("close-nav").addEventListener("click",closeNav);navDialog.addEventListener("close",()=>document.body.classList.remove("modal-open"));navDialog.addEventListener("click",e=>{if(e.target===navDialog)closeNav()});
$("return-live").addEventListener("click",()=>showView("live"));
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>{closeNav();showView(b.dataset.view)}));
function openDialog(content){const d=$("art-dialog");$("dialog-content").replaceChildren(content);if(typeof d.showModal==="function"){if(!d.open)d.showModal()}else d.setAttribute("open","");document.body.classList.add("modal-open")}
function closeDialog(){const d=$("art-dialog");if(typeof d.close==="function"&&d.open)d.close();else d.removeAttribute("open");document.body.classList.remove("modal-open")}
$("close-dialog").addEventListener("click",closeDialog);$("art-dialog").addEventListener("close",()=>document.body.classList.remove("modal-open"));
$("art-dialog").addEventListener("click",e=>{if(e.target===$("art-dialog"))closeDialog()});
function openBook(i){const b=books[i], d=el("div");d.append(art(b.art,b.title+"书封"),el("p",b.act,"eyebrow"),el("h2",b.title),el("p",b.author+" · "+b.speaker+"分享","muted"),el("p",b.body),el("p",b.question,"note"));openDialog(d)}
document.querySelectorAll("[data-book]").forEach(b=>b.addEventListener("click",()=>openBook(Number(b.dataset.book))));
function roleText(i){const r=roles[i],d=el("div");d.append(heading(r[0],r[1]),el("p",r[2]),el("h3","倾听时"),el("p",r[3]),el("h3","交流时"),el("p",r[4],"note"));return d}
function openRole(i){const d=el("div");d.append(art("role-"+(i+1),roles[i][0]),roleText(i));openDialog(d)}
function roleSelect(i){selectedRole=i;$("role-detail").replaceChildren(roleText(i));document.querySelectorAll("#role-gallery button").forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)))}
roles.forEach((r,i)=>{const b=button("",()=>{roleSelect(i);openRole(i)},"");b.setAttribute("aria-label","查看"+r[0]);const img=art("role-"+(i+1),r[0]);img.loading="lazy";b.append(img,el("span",r[0]));$("role-gallery").append(b)});roleSelect(0);
times.forEach((t,i)=>{let row=el("div",null,"agenda-row");row.dataset.stage=i;row.append(el("span",String(i+1).padStart(2,"0"),"act-number"),el("strong",stages[i]),el("span",t,"act-time"));$("agenda").append(row)});
function progress(s){$("progress").replaceChildren(...stages.slice(0,6).map((_,i)=>el("span",null,i<s.stage?"past":i===s.stage?"current":"")));$("agenda").querySelectorAll(".agenda-row").forEach((r,i)=>r.classList.toggle("current",i===s.stage))}
function details(title,content){let d=el("details",null,"guide"),t=el("summary",title);d.append(t,content);return d}
function action(p,title,body){const d=el("div",null,"action-box");d.append(heading(title,body));p.append(d);return d}
function renderHost(p,s){
  let summary=el("div",null,"host-summary");
  [[s.members.length,"已加入"],[s.members.filter(m=>m.role!==null).length,"已抽取"],[s.thoughtCount,"匿名投稿"]].forEach(([v,n])=>{let d=el("div");d.append(el("strong",String(v)),el("small",n));summary.append(d)});
  p.append(summary,el("p","第 "+s.round+" 轮 · "+(s.drawing?"抽卡开放":"抽卡关闭"),"context-line"));
  if(s.stage<=2){
    let a=action(p,"身份抽取",null);
    const row=el("div",null,"row");row.append(button(s.drawing?"关闭抽卡":"开放本轮抽卡",()=>control("drawing")),button("开始新一轮",()=>{if(confirm("开启下一轮身份抽取？"))control("new_round")},"secondary"));a.append(row);
  }else if(s.stage===4){
    let a=action(p,"思想交换",s.exchange==="distributed"?"思想卡已分配，请引导成员依次回应。":s.exchange==="open"?"正在接收匿名文字。":"开放投稿后，成员即可提交文字。");
    let r=el("div",null,"row");r.append(button("开放匿名投稿",()=>control("open_exchange"),"primary",s.exchange!=="closed"),button("停止投稿并交换",()=>{if(confirm("结束投稿并分配思想卡？"))control("distribute")},"secondary",s.exchange!=="open"||s.thoughtCount<2));a.append(r);
  }
  if(s.stage<6){let next=button("进入下一幕 → "+stages[s.stage+1],()=>{if(confirm("进入「"+stages[s.stage+1]+"」？"))control("stage",{stage:s.stage+1})},"primary wide");p.append(next)}
  let picker=el("div",null,"stage-picker");stages.forEach((name,i)=>picker.append(button((i===s.stage?"● ":"○ ")+name,()=>{if(i!==s.stage&&confirm("切换至「"+name+"」？"))control("stage",{stage:i})},i===s.stage?"active":"",i===s.stage)));
  p.append(details("全部阶段 · 手动切换",picker));
  let members=el("div");s.members.forEach(m=>{let row=el("div",null,"member");row.append(el("span",m.name),el("small",m.role===null?"尚未抽取":roles[m.role][0]));members.append(row)});if(!s.members.length)members.append(el("p","等待成员加入","muted"));p.append(details("成员与身份分配 · "+s.members.length+" 人",members));
  const cleanup=el("div");cleanup.append(el("p","活动结束并确认无需保留投稿后再清空。","muted"),button("清空活动数据",()=>{if(prompt("清空全部活动数据，输入 RESET 确认")==="RESET")control("reset",{confirm:"RESET"})},"danger wide"));p.append(details("活动数据管理",cleanup));
}
function renderReader(p,s){
  p.append(el("p",s.name+" · 第 "+s.round+" 轮","context-line"));
  if(s.stage<=2){
    if(s.stage===1||s.stage===2){let b=books[s.stage-1];p.append(button("本幕书目 · "+b.title+" ↗",()=>openBook(s.stage-1),"text-button book-jump"))}
    if(s.role!==null){
      let r=roles[s.role],key=s.round+":"+s.role,d=el("div",null,"card-reveal"+(lastRevealed!==key?" fresh":"")),img=art("role-"+(s.role+1),r[0]);lastRevealed=key;img.addEventListener("click",()=>openRole(s.role));d.append(img,heading(r[0],r[1]),el("p",r[2]));p.append(d,button("展开我的身份与交流提示 →",()=>openRole(s.role),"secondary wide"));
    }else if(s.drawing){
      p.append(heading("选择一张卡",null));
      let deck=el("div",null,"deck");
      for(let i=0;i<5;i++){const b=button("",()=>{if(busy)return;deck.querySelectorAll("button").forEach(x=>x.disabled=true);b.classList.add("chosen");run("draw",{}).finally(()=>{if(deck.isConnected){deck.querySelectorAll("button").forEach(x=>x.disabled=false);b.classList.remove("chosen")}})},"card-back");b.setAttribute("aria-label","抽取第 "+(i+1)+" 张身份卡");b.append(el("span",String(i+1).padStart(2,"0")));deck.append(b)}p.append(deck);
      let rules=el("div");rules.append(el("p","每轮仅获得一个身份，由系统均衡分配。请以本轮身份参与倾听、交流和发言。","muted"));p.append(details("抽取规则",rules));
    }else{action(p,"帷幕尚未开启","等待主持人开放本轮身份抽取。你可以先浏览书目和身份图鉴。")}
  }else if(s.stage===4){
    if(s.exchange==="open"){
      p.append(heading("留下一段文字",s.submitted?"已提交。你也可以修改自己的文字，直到交换开始。":"一个观点、一个疑问、一种联想，都可以进入对话。"));
      if(!draftInitialized){draft=s.ownThought||"";draftInitialized=true}let t=el("textarea");t.maxLength=600;t.placeholder="在帷幕之间，写下你的想法……";t.id="thought";t.value=draft;t.setAttribute("aria-label","匿名思想");let count=el("p",draft.length+" / 600","muted");t.oninput=()=>{draft=t.value;count.textContent=draft.length+" / 600";send.disabled=!draft.trim()};let send=button(s.submitted?"更新匿名思想":"提交匿名思想 →",()=>run("thought",{body:t.value}),"primary wide",!draft.trim());p.append(t,count,send);
    }else if(s.received){let card=el("article",null,"thought-card");card.append(el("span","BETWEEN THE CURTAINS / 思想交换","eyebrow"),el("p",s.received),el("span","一位读者留下的文字","eyebrow"));p.append(heading("一张思想卡",null),card);let response=el("div");response.append(el("p","你可以认同、追问、补充，也可以从另一侧观看。"));p.append(details("如何回应",response))}
    else action(p,s.exchange==="distributed"?"思想交换已完成":"等待思想交换",s.exchange==="distributed"?"你仍然可以参与圆桌讨论。":"主持人开启后，即可匿名留下你的想法。");
    let list=el("div");prompts.forEach(q=>list.append(el("p",q,"note")));p.append(details("圆桌讨论 · 三个思想线索",list));
  }else if(s.stage===3){action(p,"幕间","休息一下，整理刚刚的想法。下一幕由主持人开启。")}
  else if(s.stage===5){action(p,"余韵","我们带着各自的理解来到这里，也带着彼此留下的问题离开。")}
  else action(p,"帷幕终会落下","阅读并未结束。");
}
function render(s){
  const allowed=isHost?s.host:s.joined;document.body.dataset.stage=String(s.stage);document.body.dataset.exchange=s.exchange;document.body.dataset.role=s.role===null?"none":String(s.role);document.body.dataset.drawing=String(s.drawing);document.body.classList.toggle("admitted",allowed);if(!allowed){draft="";draftInitialized=false;lastRevealed=null}$("login").hidden=allowed;$("live").hidden=!allowed;
  $("hero").classList.toggle("compact",activeView!=="live"||allowed);
  if(!allowed)return;
  $("act-label").textContent="ACT "+String(s.stage+1).padStart(2,"0")+" / 当前一幕";
  $("stage").textContent=stages[s.stage];progress(s);
  const p=$("panel");let open=Array.from(p.querySelectorAll("details")).filter(d=>d.open).map(d=>d.querySelector("summary").textContent);
  let previous=p.querySelector("#thought"), focused=previous&&document.activeElement===previous, selection=focused?[previous.selectionStart,previous.selectionEnd]:null;
  p.replaceChildren();if(isHost)renderHost(p,s);else renderReader(p,s);
  p.querySelectorAll("details").forEach(d=>{if(open.includes(d.querySelector("summary").textContent))d.open=true});
  if(focused&&$("thought")){$("thought").focus({preventScroll:true});$("thought").setSelectionRange(...selection)}
  if(lastStage!==null&&lastStage!==s.stage&&activeView!=="live")msg("现场已进入「"+stages[s.stage]+"」，可返回现场查看。");
  lastStage=s.stage;
}
function tick(){if(!latest)return;let t=$("timer");if(!latest.deadline||latest.stage===6){t.textContent="";return}let left=Math.max(0,Math.ceil(latest.deadline-serverBase-(performance.now()-clockBase)/1000));t.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0")}
async function refresh(force=false){
  if(fetching){if(force)setTimeout(()=>refresh(true),250);return}fetching=true;
  try{const s=await api("state");latest=s;serverBase=s.serverTime;clockBase=performance.now();if(failed){failed=false;msg("")}const {serverTime,...rest}=s;let key=JSON.stringify(rest);if(key!==signature||force){signature=key;render(s)}tick()}
  catch(e){if(!failed){failed=true;msg("连接暂时中断，保留当前页面，正在重试。")}}
  finally{fetching=false}
}
showView("live",false);refresh();setInterval(()=>{if(!busy&&!document.hidden)refresh()},1800);setInterval(tick,250);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});window.addEventListener("online",()=>refresh());
