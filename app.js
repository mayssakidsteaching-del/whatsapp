const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "whatsapp-rebuild-chats-v1";

const starterChats = [
  {id:"maya",name:"Maya",group:false,favorite:true,unread:2,online:true,messages:[
    {text:"Hey! How are you?",from:"them",time:"09:41"},
    {text:"I'm good, thanks! 😊",from:"me",time:"09:43"},
    {text:"Are we still meeting later?",from:"them",time:"09:45"}
  ]},
  {id:"design-team",name:"Design Team",group:true,favorite:false,unread:0,online:false,messages:[
    {text:"The new mockups look great.",from:"them",time:"Yesterday"},
    {text:"Thanks! I'll share the final version soon.",from:"me",time:"Yesterday"}
  ]},
  {id:"sam",name:"Sam Wilson",group:false,favorite:false,unread:0,online:true,messages:[
    {text:"Did you see the photos I sent?",from:"them",time:"Yesterday"},
    {text:"Yes, they look amazing!",from:"me",time:"Yesterday"}
  ]},
  {id:"family",name:"Family Group",group:true,favorite:true,unread:0,online:false,messages:[
    {text:"Sunday lunch at our place ❤️",from:"them",time:"Monday"}
  ]},
  {id:"alex",name:"Alex",group:false,favorite:false,unread:0,online:false,messages:[
    {text:"Talk soon!",from:"them",time:"Monday"}
  ]}
];

let chats = loadChats();
let activeId = null;
let currentFilter = "all";
let toastTimer;

function loadChats(){
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); if(Array.isArray(saved)) return saved; } catch(e){}
  return starterChats;
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(chats)); }
function initials(name){ return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(); }
function latest(chat){ return chat.messages[chat.messages.length-1] || {text:"No messages yet",time:""}; }
function safe(text){ return String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function toast(message){
  $("toast").textContent=message; $("toast").classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200);
}
function renderChats(){
  const query=$("searchInput").value.trim().toLowerCase();
  const list=chats.filter(c=>{
    const match=(c.name+" "+latest(c).text).toLowerCase().includes(query);
    const filter=currentFilter==="all" || (currentFilter==="unread"&&c.unread>0) || (currentFilter==="favorites"&&c.favorite) || (currentFilter==="groups"&&c.group);
    return match&&filter;
  }).sort((a,b)=> (b.messages.at(-1)?.created||0)-(a.messages.at(-1)?.created||0));
  $("chatList").innerHTML=list.length?list.map(c=>{
    const last=latest(c);
    return `<article class="chat-item ${c.id===activeId?"selected":""}" data-id="${safe(c.id)}">
      <div class="avatar">${safe(initials(c.name))}</div>
      <div class="chat-meta"><div class="chat-topline"><span class="chat-name">${safe(c.name)}</span><span class="chat-time">${safe(last.time||"")}</span></div>
      <div class="chat-preview">${last.from==="me"?"✓ ":""}${safe(last.text||"Attachment")}${c.unread?` <span class="unread-count">${c.unread}</span>`:""}</div></div>
    </article>`;
  }).join(""):`<div style="padding:28px 18px;color:#86969e;text-align:center;font-size:13px">No chats found</div>`;
  document.querySelectorAll(".chat-item").forEach(el=>el.addEventListener("click",()=>openChat(el.dataset.id)));
}
function openChat(id){
  activeId=id; const chat=chats.find(c=>c.id===id); if(!chat)return;
  chat.unread=0; save();
  $("emptyState").classList.add("hidden"); $("chatView").classList.remove("hidden");
  $("activeAvatar").textContent=initials(chat.name);
  $("activeName").textContent=chat.name;
  $("activeStatus").textContent=chat.online?"online":"last seen recently";
  document.querySelector(".app-shell").classList.add("chat-open");
  renderChats(); renderMessages();
}
function renderMessages(){
  const chat=chats.find(c=>c.id===activeId); if(!chat)return;
  const area=$("messages");
  area.innerHTML=`<div class="day-label">TODAY</div>`+chat.messages.map(m=>{
    let body=m.file?`<span class="file-chip">▧ ${safe(m.text)}</span>`:safe(m.text).replace(/\n/g,"<br>");
    return `<div class="message ${m.from==="me"?"outgoing":""}">${body}<span class="message-time">${safe(m.time||"")}${m.from==="me"?" ✓✓":""}</span></div>`;
  }).join("");
  area.scrollTop=area.scrollHeight;
}
function sendMessage(text,fileName){
  const chat=chats.find(c=>c.id===activeId); if(!chat)return;
  const now=new Date();
  chat.messages.push({text:text||fileName,from:"me",time:now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}),created:Date.now(),file:!!fileName});
  save(); renderMessages(); renderChats();
}
$("messageForm").addEventListener("submit",e=>{
  e.preventDefault(); const value=$("messageInput").value.trim(); if(!value)return;
  sendMessage(value); $("messageInput").value="";
});
$("searchInput").addEventListener("input",renderChats);
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{
  currentFilter=btn.dataset.filter; document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===btn)); renderChats();
}));
$("newChatBtn").addEventListener("click",()=>{$("newChatDialog").showModal();$("contactName").focus();});
$("newChatForm").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("contactName").value.trim(); if(!name)return;
  let chat=chats.find(c=>c.name.toLowerCase()===name.toLowerCase());
  if(!chat){chat={id:"chat-"+Date.now(),name,group:false,favorite:false,unread:0,online:false,messages:[]};chats.unshift(chat);}
  const first=$("contactMessage").value.trim(); if(first)chat.messages.push({text:first,from:"me",time:new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}),created:Date.now()});
  save(); $("newChatDialog").close(); $("contactName").value=""; $("contactMessage").value=""; openChat(chat.id);
});
$("themeBtn").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("wa-dark",document.body.classList.contains("dark")?"1":"0");});
if(localStorage.getItem("wa-dark")==="1")document.body.classList.add("dark");
$("backBtn").addEventListener("click",()=>document.querySelector(".app-shell").classList.remove("chat-open"));
$("emojiBtn").addEventListener("click",()=>{$("messageInput").value+=" 😊";$("messageInput").focus();});
$("attachBtn").addEventListener("click",()=>{if(!activeId){toast("Open a chat first.");return;}$("fileInput").click();});
$("fileInput").addEventListener("change",e=>{
  const file=e.target.files[0]; if(!file)return;
  sendMessage("",file.name); toast("Demo attachment added: "+file.name); e.target.value="";
});
["callBtn","videoBtn","menuBtn","chatMenuBtn"].forEach(id=>$(id).addEventListener("click",()=>toast("This feature needs a connected backend in a full version.")));
renderChats();
