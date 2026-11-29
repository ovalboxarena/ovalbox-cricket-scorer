import {matchRef,onValue} from "./firebase.js";
const $=id=>document.getElementById(id);
function overs(b){return `${Math.floor(b/6)}.${b%6}`}
function render(s){if(!s)return;const t=s.teams[s.batting],other=s.teams[s.batting===1?2:1];$("displayInnings").textContent=`${t.name} · ${s.innings===1?"1ST INNINGS":"2ND INNINGS"}`;$("displayScore").textContent=t.runs;$("displayWickets").textContent=t.wickets;$("displayOvers").textContent=overs(t.balls);$("displayOversLimit").textContent=`OF ${s.oversLimit}`;
$("displayTeam1").textContent=s.teams[1].name;$("displayTeam2").textContent=s.teams[2].name;
for(const [id,src] of [["displayLogo1",s.teams[1].logo],["displayLogo2",s.teams[2].logo]]){const el=$(id);if(src){el.src=src;el.style.visibility="visible"}else{el.removeAttribute("src");el.style.visibility="hidden"}}
$("displayBalls").innerHTML=(s.deliveries||[]).slice(-12).map(d=>`<span class="display-ball ${d.kind==="wicket"?"wicket":d.kind==="boundary"?"boundary":d.kind==="extra"?"extra":""}">${d.label}</span>`).join("")||'<span class="empty-ball">MATCH READY</span>';
const target=s.innings===2;$("targetBanner").hidden=!target;if(target){$("displayTarget").textContent=s.target;const need=Math.max(0,s.target-t.runs);$("requiredText").textContent=need?`${need} RUNS TO WIN`:"TARGET ACHIEVED"}$("displayStatus").textContent=s.status==="complete"?"MATCH COMPLETE":s.inningsEnded?"INNINGS ENDED":"LIVE MATCH";
}
onValue(matchRef,s=>{if(s.exists())render(s.val());else $("displayStatus").textContent="WAITING FOR MATCH"});
