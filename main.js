import { drawPoseOverlay, getPoseAngles } from "./src/analysis/pose-geometry.js";
import { getContainedVideoRect } from "./src/analysis/overlay-layout.js";
import { downloadPoseCsv } from "./src/analysis/pose-csv.js";

const $ = id => document.getElementById(id);
const video = $("video"), canvas = $("overlay"), ctx = canvas.getContext("2d");
const fileInput = $("videoFile"), analyzeBtn = $("analyzeBtn");
let objectUrl = null, landmarker = null, busy = false, lastSamples = [];

const metricIds = {leftElbow:"leftElbow",rightElbow:"rightElbow",leftKnee:"leftKnee",rightKnee:"rightKnee",leftHip:"leftHip",rightHip:"rightHip"};
const HISTORY_KEY = "tennispro.sessions.v1";

function setStatus(message, error=false){$("status").textContent=message;$("status").classList.toggle("error",error);}
function formatTime(seconds){const m=Math.floor(seconds/60),s=Math.floor(seconds%60);return m+":"+String(s).padStart(2,"0");}
function resizeOverlay(){
  if(!video.videoWidth || !video.videoHeight)return;
  const viewerRect=$("viewer").getBoundingClientRect();
  const videoRect=video.getBoundingClientRect();
  const visible=getContainedVideoRect(videoRect.width,videoRect.height,video.videoWidth,video.videoHeight);
  if(!visible)return;
  canvas.width=video.videoWidth;
  canvas.height=video.videoHeight;
  canvas.style.inset="auto";
  canvas.style.left=(videoRect.left-viewerRect.left+visible.x)+"px";
  canvas.style.top=(videoRect.top-viewerRect.top+visible.y)+"px";
  canvas.style.right="auto";
  canvas.style.bottom="auto";
  canvas.style.width=visible.width+"px";
  canvas.style.height=visible.height+"px";
}
function loadHistory(){
  let items=[];try{items=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");}catch{}
  const host=$("historyList");host.replaceChildren();
  if(!items.length){host.innerHTML='<p class="muted">Noch keine gespeicherten Analysen.</p>';return;}
  for(const item of items.slice(0,8)){const row=document.createElement("div");row.className="history-item";const left=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("span"),score=document.createElement("b");name.textContent=item.name;meta.textContent=new Date(item.date).toLocaleDateString("de-DE")+" · "+item.frames+" Frames";score.textContent=item.coverage+" % Pose";left.append(name,meta);row.append(left,score);host.append(row);}
}
function saveSession(item){let items=[];try{items=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");}catch{}items.unshift(item);localStorage.setItem(HISTORY_KEY,JSON.stringify(items.slice(0,8)));loadHistory();}
function average(values){const valid=values.filter(Number.isFinite);return valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:null;}
function showMetric(id,value){$(id).textContent=value==null?"—":value.toFixed(1)+"°";}
function waitForVideoFrame(){if(video.readyState>=2)return Promise.resolve();return new Promise((resolve,reject)=>{const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error("Videodaten konnten nicht gelesen werden."));},cleanup=()=>{video.removeEventListener("loadeddata",done);video.removeEventListener("error",fail);};video.addEventListener("loadeddata",done,{once:true});video.addEventListener("error",fail,{once:true});});}
function seekTo(time){return new Promise((resolve,reject)=>{if(Math.abs(video.currentTime-time)<0.015&&video.readyState>=2)return resolve();const done=()=>{cleanup();resolve();},fail=()=>{cleanup();reject(new Error("Videoframe konnte nicht geladen werden."));},cleanup=()=>{video.removeEventListener("seeked",done);video.removeEventListener("error",fail);};video.addEventListener("seeked",done,{once:true});video.addEventListener("error",fail,{once:true});video.currentTime=time;});}
async function createLandmarker(){
  const {FilesetResolver,PoseLandmarker}=await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs");
  const vision=await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm");
  const base={modelAssetPath:"https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task"};
  try{return await PoseLandmarker.createFromOptions(vision,{baseOptions:{...base,delegate:"GPU"},runningMode:"VIDEO",numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});}
  catch{return await PoseLandmarker.createFromOptions(vision,{baseOptions:{...base,delegate:"CPU"},runningMode:"VIDEO",numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});}
}
fileInput.addEventListener("change",()=>{
  const file=fileInput.files?.[0];if(!file)return;
  lastSamples=[];$("exportCsvBtn").hidden=true;
  if(!file.type.startsWith("video/")&& !/\.(mp4|mov|webm)$/i.test(file.name)){setStatus("Bitte eine MP4-, MOV- oder WebM-Datei auswählen.",true);return;}
  if(file.size>500*1024*1024){setStatus("Die Datei ist größer als 500 MB. Bitte ein kürzeres Video verwenden.",true);return;}
  if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(file);
  video.src=objectUrl;video.hidden=false;$("emptyState").hidden=true;canvas.hidden=false;analyzeBtn.disabled=true;
  $("videoMeta").textContent=file.name.length>26?file.name.slice(0,23)+"…":file.name;
  setStatus("Video wird vorbereitet …");
});
video.addEventListener("loadedmetadata",()=>{resizeOverlay();analyzeBtn.disabled=false;setStatus("Video bereit · "+formatTime(video.duration));});
video.addEventListener("seeked",()=>{if(!busy&&video.videoWidth){resizeOverlay();}});
const overlayObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(resizeOverlay):null;
overlayObserver?.observe($("viewer"));
window.addEventListener("orientationchange",resizeOverlay);
window.addEventListener("resize",resizeOverlay);
analyzeBtn.addEventListener("click",async()=>{
  if(busy||!video.duration||!Number.isFinite(video.duration))return;
  busy=true;analyzeBtn.disabled=true;$("progressWrap").hidden=false;
  setStatus("Pose-Modell wird geladen …");
  try{
    if(!landmarker)landmarker=await createLandmarker();
    const duration=video.duration,step=Math.max(.5,duration/240),times=[];
    for(let t=0;t<duration;t+=step)times.push(t);
    const frameRows=[],sums={leftElbow:[],rightElbow:[],leftKnee:[],rightKnee:[],leftHip:[],rightHip:[]};
    let detected=0,lastTimestamp=-1;
    for(let i=0;i<times.length;i++){
      await seekTo(times[i]);
      const timestamp=Math.max(Math.round(times[i]*1000),lastTimestamp+1);lastTimestamp=timestamp;
      const result=landmarker.detectForVideo(video,timestamp);
      const landmarks=result.landmarks?.[0];
      let frameAngles={leftElbow:null,rightElbow:null,leftKnee:null,rightKnee:null,leftHip:null,rightHip:null},visibleRatio=0;
      if(landmarks){
        const visible=landmarks.filter(p=>(p.visibility??0)>=.5).length/landmarks.length;
        visibleRatio=visible;detected++;
        frameAngles=getPoseAngles(landmarks,.5);
        for(const [key,value] of Object.entries(frameAngles))if(value!=null)sums[key].push(value);
        resizeOverlay();ctx.clearRect(0,0,canvas.width,canvas.height);drawPoseOverlay(ctx,landmarks,{minVisibility:.5});
      }else{ctx.clearRect(0,0,canvas.width,canvas.height);}
      frameRows.push({timeSeconds:times[i],detected:Boolean(landmarks),visibleRatio,angles:frameAngles});
      const percent=Math.round((i+1)/times.length*100);$("progressBar").style.width=percent+"%";$("progressText").textContent=percent+"% · "+(i+1)+"/"+times.length+" Frames";
      if(i%4===0)await new Promise(requestAnimationFrame);
    }
    lastSamples=frameRows;
    $("exportCsvBtn").hidden=!frameRows.length;
    const coverage=times.length?Math.round(detected/times.length*100):0;
    $("coverage").innerHTML=coverage+'<small>%</small>';$("coverageBar").style.width=coverage+"%";
    $("coverageHint").textContent=detected+" von "+times.length+" Stichproben mit Pose erkannt";
    for(const [key,id] of Object.entries(metricIds))showMetric(id,average(sums[key]));
    if(!detected){setStatus("Keine zuverlässige Pose erkannt. Bitte Person vollständig und gut beleuchtet filmen.",true);}
    else{
      setStatus("Analyse abgeschlossen · "+detected+" erkannte Frames. Die Werte sind 2D-Bildmessungen.");
      saveSession({name:fileInput.files?.[0]?.name||"Video",date:new Date().toISOString(),frames:detected,coverage});
    }
  }catch(error){console.error(error);setStatus("Analyse konnte nicht abgeschlossen werden: "+(error?.message||"Modell oder Video nicht verfügbar."),true);}
  finally{busy=false;analyzeBtn.disabled=false;}
});
$("exportCsvBtn").addEventListener("click",()=>downloadPoseCsv(lastSamples));
$("clearHistory").addEventListener("click",()=>{localStorage.removeItem(HISTORY_KEY);loadHistory();});
loadHistory();
