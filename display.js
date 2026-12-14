import {matchRef,onValue} from "./firebase.js";
const $=id=>document.getElementById(id);
function overs(b){return `${Math.floor(b/6)}.${b%6}`}
function matchResult(s){
 const batting=s.teams[s.batting];
 if(batting.runs===s.target-1) return {heading:"MATCH TIED",team:"IT'S A TIE",margin:"Both teams finished on the same score"};
 if(batting.runs>=s.target) return {heading:"WINNERS",team:batting.name,margin:`WON BY ${10-batting.wickets} WICKET${10-batting.wickets===1?"":"S"}`};
 const defending=s.teams[s.batting===1?2:1];
 return {heading:"WINNERS",team:defending.name,margin:`WON BY ${Math.max(0,(s.target-1)-batting.runs)} RUNS`};
}
function render(s){if(!s)return;const t=s.teams[s.batting];
 $("displayInnings").textContent=`${t.name} · ${s.innings===1?"1ST INNINGS":"2ND INNINGS"}`;
 $("displayScore").textContent=t.runs;$("displayWickets").textContent=t.wickets;$("displayOvers").textContent=overs(t.balls);$("displayOversLimit").textContent=`OF ${s.oversLimit}`;
 $("displayTeam1").textContent=s.teams[1].name;$("displayTeam2").textContent=s.teams[2].name;
 for(const [id,src] of [["displayLogo1",s.teams[1].logo],["displayLogo2",s.teams[2].logo]]){const el=$(id);if(src){el.src=src;el.style.visibility="visible"}else{el.removeAttribute("src");el.style.visibility="hidden"}}
 $("displayBalls").innerHTML=(s.deliveries||[]).slice(-12).map(d=>`<span class="display-ball ${d.kind==="wicket"?"wicket":d.kind==="boundary"?"boundary":d.kind==="extra"?"extra":""}">${String(d.label).replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;"}[c]))}</span>`).join("")||'<span class="empty-ball">MATCH READY</span>';
 const chasing=s.innings===2;$("targetInline").hidden=!chasing;
 $("runsNeededPanel").hidden=!chasing||s.status==="complete";
 if(chasing){
   $("displayTarget").textContent=s.target;
   const need=Math.max(0,s.target-t.runs);
   const ballsRemaining=Math.max(0,(s.oversLimit*6)-t.balls);
   $("requiredText").textContent=need?`${need} RUNS TO WIN`:"TARGET ACHIEVED";
   $("runsNeededMessage").textContent=need
     ? `NEED ${need} RUNS OF ${ballsRemaining} BALL${ballsRemaining===1?"":"S"}`
     : "TARGET ACHIEVED";
 }
 const complete=s.status==="complete";$("resultOverlay").hidden=!complete;
 if(complete){const r=matchResult(s);$("resultHeading").textContent=r.heading;$("resultTeam").textContent=r.team;$("resultMargin").textContent=r.margin}
 $("displayStatus").textContent=complete?"MATCH COMPLETE":s.inningsEnded?"INNINGS ENDED":"LIVE MATCH";
}
onValue(matchRef,s=>{if(s.exists())render(s.val());else $("displayStatus").textContent="WAITING FOR MATCH"});
