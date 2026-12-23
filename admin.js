import {auth,db,ref,set,get,onValue,update,remove,matchRef} from "./firebase.js";
import {onAuthStateChanged,signInWithEmailAndPassword} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
const $=id=>document.getElementById(id);
const RUNS=[0,1,2,3,4,5,6,8,10,12]; let state=null, pendingExtra=null, pendingExtraWicket=false, undoStack=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function oversText(b){return `${Math.floor(b/6)}.${b%6}`}
function currentTeam(){return state.teams[state.batting]}
function snapshot(){undoStack.push(JSON.stringify(state));if(undoStack.length>30)undoStack.shift()}
async function save(){
  state.updatedAt = Math.max(Date.now(), Number(state.updatedAt || 0) + 1);
  await set(matchRef, state);
  render();
}
function render(){if(!state)return;$("setupPanel").hidden=true;$("livePanel").hidden=false;
 const t=currentTeam();$("inningsTitle").textContent=state.innings===1?"1ST INNINGS":state.innings===2?"2ND INNINGS":"MATCH COMPLETE";
 $("battingTeamLabel").textContent=t.name;$("adminScore").textContent=`${t.runs}/${t.wickets}`;$("adminOvers").textContent=`${oversText(t.balls)} / ${state.oversLimit} overs`;
 $("adminTarget").textContent=state.innings===2?state.target:"—";
 $("adminLastBalls").innerHTML=(state.deliveries||[]).slice(-12).reverse().map(d=>`<span class="ball-chip ${d.kind==="wicket"?"wicket":d.kind==="boundary"?"boundary":""}">${esc(d.label)}</span>`).join("")||"No deliveries yet";
 $("allOutBtn").disabled=t.wickets>=10;$("nextInningsBtn").hidden=state.innings!==1||!state.inningsEnded;$("endInningsBtn").disabled=state.inningsEnded||state.innings===3;
 $("allOutBtn").disabled=state.inningsEnded||state.innings===3;
 $("nextInningsBtn").textContent="START 2ND INNINGS";
 const paused=!!state.overPaused&&!state.inningsEnded;
 $("overPopup").hidden=!paused;
 $("nextOverBtn").disabled=!paused;
 $("runButtons").querySelectorAll("button").forEach(b=>b.disabled=paused||state.inningsEnded);
 document.querySelectorAll("[data-extra]").forEach(b=>b.disabled=paused||state.inningsEnded);
 $("wicketBtn").disabled=paused||state.inningsEnded;
 $("undoBtn").disabled=!undoStack.length;
 $("negativeRunsBtn").disabled=paused||state.inningsEnded;
 $("negativeTeamSelect").innerHTML=Object.entries(state.teams).map(([id,team])=>`<option value="${id}">${esc(team.name)}</option>`).join("");
}

function addDelivery(runs,label,legal=true,kind="run",wicket=false){
  if(!state||state.inningsEnded||state.overPaused)return;

  // Fix: initialise delivery history if missing
  if(!Array.isArray(state.deliveries)){
    state.deliveries=[];
  }

  snapshot();

  const t=currentTeam();
  t.runs+=runs;

  if(wicket)t.wickets=Math.min(10,t.wickets+1);
  if(legal)t.balls++;

  state.deliveries.push({runs,label,legal,kind});

  if(state.innings===2 && t.runs>=state.target){
    state.inningsEnded=true;
    state.status="complete";
    toast("TARGET ACHIEVED — MATCH COMPLETE");
  }
  else if(t.wickets>=10||t.balls>=state.oversLimit*6){
    state.inningsEnded=true;
    state.overPaused=false;
    if(state.innings===2)state.status="complete";
    toast(t.wickets>=10?"ALL OUT — innings ended":"INNINGS OVERS COMPLETED");
  }
  else if(legal&&t.balls>0&&t.balls%6===0){
    state.overPaused=true;
    toast("OVER COMPLETED — START THE NEXT OVER");
  }

  save();
}

function createRunButtons(){$("runButtons").innerHTML=RUNS.map(n=>`<button class="run-btn" data-runs="${n}">${n}</button>`).join("");$("extraRunButtons").innerHTML=RUNS.map(n=>`<button class="run-btn" data-extra-runs="${n}">${n}</button>`).join("");}
$("runButtons").addEventListener("click",e=>{const b=e.target.closest("[data-runs]");if(b)addDelivery(+b.dataset.runs,String(b.dataset.runs),true,+b.dataset.runs>=4?"boundary":"run")});
$("extraRunButtons").addEventListener("click",e=>{const b=e.target.closest("[data-extra-runs]");if(!b||!pendingExtra)return;const n=+b.dataset.extraRuns;const isNoBall=pendingExtra==="noball";const isWide=pendingExtra==="wide";const isBye=pendingExtra==="bye";const isLegBye=pendingExtra==="legbye";const penalty=(isNoBall||isWide)?1:0;const label=isNoBall?(n?`Nb+${n}`:"Nb"):isWide?(n?`Wd+${n}`:"Wd"):isBye?(n?`B${n}`:"B"):(n?`Lb${n}`:"Lb");const legal=!isNoBall&&!isWide;const wicketLabel=pendingExtraWicket?`${label} W`:label;addDelivery(n+penalty,wicketLabel,legal,pendingExtraWicket?"wicket":"extra",pendingExtraWicket);$("extraModal").hidden=true;pendingExtra=null;pendingExtraWicket=false;$("noBallWicketToggle").classList.remove("selected");$("noBallWicketToggle").textContent="＋ ADD WICKET"});
document.querySelectorAll("[data-extra]").forEach(b=>b.onclick=()=>{if(!state||state.inningsEnded||state.overPaused)return;pendingExtra=b.dataset.extra;pendingExtraWicket=false;const titles={wide:"WIDE",noball:"NO BALL",bye:"BYE",legbye:"LEG BYE (LB)"};$("extraTitle").textContent=titles[pendingExtra]||"EXTRA";$("extraDescription").textContent=(pendingExtra==="wide"||pendingExtra==="noball")?"Select additional runs completed (excluding the 1-run penalty).":"Select the number of byes / leg byes completed.";$("noBallWicketToggle").hidden=false;$("noBallWicketToggle").classList.remove("selected");$("noBallWicketToggle").textContent="＋ ADD WICKET";$("extraModal").hidden=false});
$("noBallWicketToggle").onclick=()=>{pendingExtraWicket=!pendingExtraWicket;$("noBallWicketToggle").classList.toggle("selected",pendingExtraWicket);$("noBallWicketToggle").textContent=pendingExtraWicket?"✓ WICKET SELECTED":"＋ ADD WICKET"};
$("cancelExtra").onclick=()=>{$("extraModal").hidden=true;pendingExtra=null;pendingExtraWicket=false;$("noBallWicketToggle").classList.remove("selected");$("noBallWicketToggle").textContent="＋ ADD WICKET"};
function createNegativeRunButtons(){$("negativeRunButtons").innerHTML=Array.from({length:10},(_,i)=>i+1).map(n=>`<button class="run-btn negative-run-btn" data-negative-runs="${n}">${n}</button>`).join("")}
$("negativeRunsBtn").onclick=()=>{if(!state||state.inningsEnded||state.overPaused)return;$("negativeTeamSelect").innerHTML=Object.entries(state.teams).map(([id,team])=>`<option value="${id}">${esc(team.name)}</option>`).join("");$("negativeRunsModal").hidden=false};
$("negativeRunButtons").addEventListener("click",e=>{const b=e.target.closest("[data-negative-runs]");if(!b||!state||state.inningsEnded||state.overPaused)return;const amount=+b.dataset.negativeRuns;const teamId=$("negativeTeamSelect").value;const team=state.teams[teamId];if(!team)return;snapshot();team.runs-=amount;state.adjustments=Array.isArray(state.adjustments)?state.adjustments:[];state.adjustments.push({teamId,teamName:team.name,runs:-amount,at:Date.now()});if(state.innings===2&&teamId===String(state.batting===1?2:1)){state.target=Math.max(1,team.runs+1)}save();$("negativeRunsModal").hidden=true;toast(`${amount} RUN${amount===1?"":"S"} DEDUCTED FROM ${team.name}`)});
$("cancelNegativeRuns").onclick=()=>$("negativeRunsModal").hidden=true;
$("wicketBtn").onclick=()=>addDelivery(0,"W",true,"wicket",true);
$("undoBtn").onclick=async()=>{if(!undoStack.length)return toast("Nothing to undo");state=JSON.parse(undoStack.pop());await set(matchRef,state);render();toast("Last action undone")};
$("allOutBtn").onclick=()=>{if(!state||state.inningsEnded)return;snapshot();currentTeam().wickets=10;state.inningsEnded=true;if(state.innings===2)state.status="complete";save();toast("Innings marked all out")};
$("endInningsBtn").onclick=()=>{if(!state||state.inningsEnded)return;snapshot();state.inningsEnded=true;if(state.innings===2)state.status="complete";save();toast(state.innings===2?"Match completed":"Innings ended")};
$("nextOverBtn").onclick=()=>{if(!state||!state.overPaused||state.inningsEnded)return;snapshot();state.overPaused=false;save();toast("NEXT OVER STARTED")};
$("nextInningsBtn").onclick=()=>{snapshot();state.overPaused=false;state.target=state.teams[state.batting].runs+1;state.batting=state.batting===1?2:1;state.innings=2;state.inningsEnded=false;state.status="live";state.deliveries=[];save()};
$("resetBtn").onclick=async()=>{if(confirm("Reset this match and return to setup?")){await remove(matchRef);state=null;undoStack=[];$("livePanel").hidden=true;$("setupPanel").hidden=false;toast("Match reset")}};
function initials(name){return String(name||"TEAM").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase().slice(0,2)||"TM"}
function presetLogo(template,name){
 if(!template)return "";
 const palettes={shield:["#c8ff00","#10263a"],round:["#00d8f4","#10263a"],bolt:["#ffb000","#25203d"],star:["#ff4d6d","#29152b"],crest:["#e8edf5","#183d35"]};
 const [accent,bg]=palettes[template]||palettes.shield;const letters=initials(name);
 const shapes={
  shield:'<path d="M16 12H112V66Q108 101 64 118Q20 101 16 66Z"/>',
  round:'<circle cx="64" cy="64" r="49"/>',
  bolt:'<path d="M64 9L112 34V91L64 119L16 91V34Z"/>',
  star:'<path d="M64 7L78 39L113 42L87 65L95 101L64 82L33 101L41 65L15 42L50 39Z"/>',
  crest:'<path d="M18 14H110V72Q104 102 64 119Q24 102 18 72Z"/>'
 };
 const extra=template==="bolt"?'<path d="M71 27L48 67H64L56 99L82 57H66Z" fill="'+accent+'"/>':template==="round"?'<circle cx="64" cy="64" r="39" fill="none" stroke="'+accent+'" stroke-width="4"/>':template==="star"?'<circle cx="64" cy="64" r="31" fill="none" stroke="'+accent+'" stroke-width="3"/>':'<path d="M34 88L64 99L94 88" fill="none" stroke="'+accent+'" stroke-width="3" stroke-linecap="round"/>';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="18" fill="${bg}"/><g fill="${bg}" stroke="${accent}" stroke-width="5">${shapes[template]}</g>${extra}<text x="64" y="72" text-anchor="middle" font-family="Arial,sans-serif" font-size="${letters.length>1?32:40}" font-weight="900" fill="#ffffff">${letters}</text><text x="64" y="111" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="700" letter-spacing="1.5" fill="${accent}">CRICKET CLUB</text></svg>`;
 return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
function selectedLogo(templateId,fileId,name){const file=$(fileId).files[0];return file?imageData(file):Promise.resolve(presetLogo($(templateId).value,name));}
async function imageData(file){if(!file)return "";return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const c=document.createElement("canvas"),max=240,scale=Math.min(1,max/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL("image/png"))};img.onerror=reject;img.src=url})}
let tossWinner=null,tossSpinning=false,tossWheelRotation=0;
function openToss(){if(!auth.currentUser)return toast("Please sign in first");const t1=$("team1Name").value.trim()||"TEAM 1",t2=$("team2Name").value.trim()||"TEAM 2";buildTossWheel(t1,t2);$("tossTitle").textContent="WHO WILL WIN THE TOSS?";$("tossDescription").textContent="Tap SPIN to decide which team wins the toss.";$("tossResult").hidden=true;$("tossChoice").hidden=true;$("spinTossBtn").hidden=false;$("spinTossBtn").disabled=false;$("tossWheel").classList.remove("spinning");$("tossWheel").style.transform="rotate(0deg)";tossWheelRotation=0;tossWinner=null;$("tossModal").hidden=false}
async function beginMatch(battingFirst){try{const t1=$("team1Name").value.trim()||"TEAM 1",t2=$("team2Name").value.trim()||"TEAM 2",limit=Math.max(1,Math.min(50,+$("oversLimit").value||20));const l1=await selectedLogo("team1LogoTemplate","team1Logo",t1),l2=await selectedLogo("team2LogoTemplate","team2Logo",t2);state={status:"live",innings:1,inningsEnded:false,overPaused:false,oversLimit:limit,batting:battingFirst,teams:{1:{name:t1,logo:l1,runs:0,wickets:0,balls:0},2:{name:t2,logo:l2,runs:0,wickets:0,balls:0}},target:null,deliveries:[],updatedAt:Date.now()};undoStack=[];$("tossModal").hidden=true;await save();toast("Match started — toss completed")}catch(e){toast(e.message)}}
$("startMatch").onclick=openToss;
function secureRandomInt(max){const values=new Uint32Array(1);crypto.getRandomValues(values);return Math.floor(values[0]/4294967296*max)}
function buildTossWheel(t1,t2){const wheel=$("tossWheel"),count=16,step=360/count;wheel.innerHTML='<span class="wheel-centre">OB</span>';const colors=[];for(let i=0;i<count;i++){const team=i%2===0?t1:t2;colors.push(`${i%2===0?'#D6FF00':'#00A9D6'} ${i*step}deg ${(i+1)*step}deg`);const label=document.createElement("span");label.className=`wheel-sector-label ${i%2===0?'team-one':'team-two'}`;label.textContent=team;label.style.transform=`rotate(${i*step}deg) translateY(-${Math.min(108,Math.max(76,wheel.clientWidth*.36))}px)`;wheel.appendChild(label)}wheel.style.background=`conic-gradient(from ${-step/2}deg,${colors.join(',')})`;wheel.style.transform='rotate(0deg)'}
function spinToss(){if(tossSpinning)return;tossSpinning=true;tossWinner=null;$("tossChoice").hidden=true;$("tossResult").hidden=true;$("spinTossBtn").hidden=false;$("spinTossBtn").disabled=true;const selected=secureRandomInt(16);const winner=selected%2===0?1:2;const turns=6+secureRandomInt(4);const desired=((360-selected*22.5)%360+360)%360;const current=((tossWheelRotation%360)+360)%360;const adjustment=(desired-current+360)%360;const end=tossWheelRotation+turns*360+adjustment;tossWheelRotation=end;const wheel=$("tossWheel");wheel.classList.add("spinning");wheel.style.transform=`rotate(${end}deg)`;setTimeout(()=>{tossSpinning=false;tossWinner=winner;const name=$(winner===1?"team1Name":"team2Name").value.trim()||(winner===1?"TEAM 1":"TEAM 2");$("tossTitle").textContent=`${name} WON THE TOSS!` ;$("tossDescription").textContent="The toss winner chooses what to do first, or spin again.";$("tossResult").textContent=`${name} WINS THE TOSS`;$("tossResult").hidden=false;$("spinTossBtn").hidden=true;$("spinTossBtn").disabled=false;$("tossWinnerText").textContent=`${name}, choose your decision:`;$("tossChoice").hidden=false},4200)}
$("spinTossBtn").onclick=spinToss;
$("spinAgainBtn").onclick=spinToss;
$("batFirstChoice").onclick=()=>{if(tossWinner)beginMatch(tossWinner)};
$("bowlFirstChoice").onclick=()=>{if(tossWinner)beginMatch(tossWinner===1?2:1)};
$("cancelTossBtn").onclick=()=>{if(tossSpinning)return;$("tossModal").hidden=true};
const loginPanel=$("loginPanel"), loginForm=$("loginForm"), loginError=$("loginError"), loginButton=$("loginButton");
loginForm.addEventListener("submit",async e=>{e.preventDefault();loginError.textContent="";loginButton.disabled=true;loginButton.textContent="SIGNING IN…";try{await signInWithEmailAndPassword(auth,$("loginEmail").value.trim(),$("loginPassword").value)}catch(err){loginError.textContent=err.code==="auth/invalid-credential"?"Email or password is incorrect. Please check and try again.":err.message}finally{loginButton.disabled=false;loginButton.textContent="SIGN IN"}});
onAuthStateChanged(auth,user=>{if(user){$("connectionText").textContent="Connected · scorer signed in";$("connectionDot").classList.add("online");loginPanel.hidden=true}else{$("connectionText").textContent="Sign-in required";$("connectionDot").classList.remove("online");loginPanel.hidden=false;$("setupPanel").hidden=true;$("livePanel").hidden=true}});
onValue(matchRef,s=>{if(s.exists()){const remote=s.val();if(!state||remote.updatedAt>=state.updatedAt){state=remote;render()}}else if(!state){$("setupPanel").hidden=false}});
createRunButtons();
createNegativeRunButtons();
