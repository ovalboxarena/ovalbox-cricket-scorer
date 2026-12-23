import {matchRef,onValue} from "./firebase.js";
const $=id=>document.getElementById(id);
const EVENT_VIDEOS={
 four:"https://pub-7f33526867c1441581f3bd258e9c41e5.r2.dev/4%20RUNS.MP4",
 six:"https://pub-7f33526867c1441581f3bd258e9c41e5.r2.dev/SIX%20RED.MP4",
 ten:"https://pub-7f33526867c1441581f3bd258e9c41e5.r2.dev/10%20RUNS.MP4",
 wicket:"https://pub-7f33526867c1441581f3bd258e9c41e5.r2.dev/WICKET.mp4"
};
let previousDeliveryCount=null;
const videoQueue=[];
let videoPlaying=false;
function eventVideoFor(delivery){
 if(!delivery)return null;
 if(delivery.kind==="wicket")return EVENT_VIDEOS.wicket;
 if(Number(delivery.runs)===10)return EVENT_VIDEOS.ten;
 if(Number(delivery.runs)===6)return EVENT_VIDEOS.six;
 if(Number(delivery.runs)===4)return EVENT_VIDEOS.four;
 return null;
}
function playNextEventVideo(){
 const video=$("eventVideo"),overlay=$("eventVideoOverlay");
 if(videoPlaying||!videoQueue.length)return;
 videoPlaying=true;
 video.src=videoQueue.shift();
 overlay.hidden=false;overlay.setAttribute("aria-hidden","false");
 video.currentTime=0;
 let finished=false;
 const hide=()=>{if(finished)return;finished=true;overlay.hidden=true;overlay.setAttribute("aria-hidden","true");video.pause();video.removeAttribute("src");video.load();videoPlaying=false;playNextEventVideo()};
 video.onended=hide;
 video.onerror=hide;
 const playback=video.play();
 if(playback&&typeof playback.catch==="function")playback.catch(hide);
}
function queueNewDeliveryVideos(s){
 const deliveries=Array.isArray(s.deliveries)?s.deliveries:[];
 if(previousDeliveryCount===null){previousDeliveryCount=deliveries.length;return;}
 if(deliveries.length>previousDeliveryCount){
   for(let i=previousDeliveryCount;i<deliveries.length;i++){
     const url=eventVideoFor(deliveries[i]);if(url)videoQueue.push(url);
   }
   playNextEventVideo();
 }
 // A shorter history indicates Undo, innings reset, or match reset: never animate it.
 previousDeliveryCount=deliveries.length;
}
function overs(b){return `${Math.floor(b/6)}.${b%6}`}
function matchResult(s){
 const batting=s.teams[s.batting];
 if(batting.runs===s.target-1) return {heading:"MATCH TIED",team:"IT'S A TIE",margin:"Both teams finished on the same score"};
 if(batting.runs>=s.target) return {heading:"WINNERS",team:String(batting.name||"").toUpperCase(),margin:`WON BY ${10-batting.wickets} WICKET${10-batting.wickets===1?"":"S"}`};
 const defending=s.teams[s.batting===1?2:1];
 return {heading:"WINNERS",team:String(defending.name||"").toUpperCase(),margin:`WON BY ${Math.max(0,(s.target-1)-batting.runs)} RUNS`};
}
function render(s){if(!s)return;const t=s.teams[s.batting];
 $("displayInnings").textContent=`${String(t.name||"").toUpperCase()} · ${s.innings===1?"1ST INNINGS":"2ND INNINGS"}`;
 $("displayScore").textContent=t.runs;$("displayWickets").textContent=t.wickets;$("displayOvers").textContent=overs(t.balls);$("displayOversLimit").textContent=`OF ${s.oversLimit}`;
 $("displayTeam1").textContent=String(s.teams[1].name||"").toUpperCase();$("displayTeam2").textContent=String(s.teams[2].name||"").toUpperCase();
 for(const [id,src] of [["displayLogo1",s.teams[1].logo],["displayLogo2",s.teams[2].logo]]){const el=$(id);if(src){el.src=src;el.style.visibility="visible"}else{el.removeAttribute("src");el.style.visibility="hidden"}}
 $("displayBalls").innerHTML=(s.deliveries||[]).slice(-12).map(d=>`<span class="display-ball ${d.kind==="wicket"?"wicket":d.kind==="boundary"?"boundary":d.kind==="extra"?"extra":""}">${String(d.label).replace(/[&<>\"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'\"':"&quot;"}[c]))}</span>`).join("")||'<span class="empty-ball">MATCH READY</span>';
 const chasing=s.innings===2;$("targetInline").hidden=!chasing;
 $("runsNeededPanel").hidden=!chasing||s.status==="complete";
 if(chasing){
   $("displayTarget").textContent=s.target;
   const need=Math.max(0,s.target-t.runs);
   const ballsRemaining=Math.max(0,(s.oversLimit*6)-t.balls);
   $("runsNeededMessage").textContent=need?`NEED ${need} RUNS OF ${ballsRemaining} BALL${ballsRemaining===1?"":"S"}`:"TARGET ACHIEVED";
 }
 const complete=s.status==="complete";$("resultOverlay").hidden=!complete;
 if(complete){const r=matchResult(s);$("resultHeading").textContent=r.heading;$("resultTeam").textContent=r.team;$("resultMargin").textContent=r.margin}
 $("displayStatus").textContent=complete?"MATCH COMPLETE":s.inningsEnded?"INNINGS ENDED":"LIVE MATCH";
}
onValue(matchRef,s=>{if(s.exists()){const match=s.val();queueNewDeliveryVideos(match);render(match)}else{previousDeliveryCount=null;videoQueue.length=0;$("displayStatus").textContent="WAITING FOR MATCH"}});
