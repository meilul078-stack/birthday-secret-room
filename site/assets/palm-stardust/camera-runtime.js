// WebKit can expose OffscreenCanvas while its WebGL context is unavailable.
// Always give MediaPipe an ordinary HTML canvas; use CPU inference on WebKit.
let preferCPU=false;
function abortError(){return new DOMException('已取消手势准备','AbortError');}
export function bounded(promise,ms,signal,onLate=()=>{}){
 return new Promise((resolve,reject)=>{
  let settled=false;const finish=(error,value)=>{if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);error?reject(error):resolve(value);};
  const abort=()=>finish(abortError());
  const timer=setTimeout(()=>{const error=Error('手势准备超时，请重试。');error.name='TimeoutError';finish(error);},ms);
  signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)abort();
  Promise.resolve(promise).then(value=>{if(settled){try{onLate(value);}catch{/* Late instances are already abandoned. */}}else finish(null,value);},error=>finish(error));
 });
}

export async function loadHandTracker({signal,onProgress=()=>{}}={}){
 let tracker=null,success=false,initializing=false,canvasReleased=false;const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
 const releaseCanvas=()=>{if(canvasReleased)return;canvasReleased=true;const gl=initializing?(canvas.getContext('webgl2')||canvas.getContext('webgl')):null;gl?.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=canvas.height=0;};
 const closeLate=value=>{value?.close();releaseCanvas();};
 try{
  onProgress('正在加载手势识别程序…');
  const {FilesetResolver,HandLandmarker}=await bounded(import('./assets/vision_bundle.mjs'),15000,signal);
  const vision=await bounded(FilesetResolver.forVisionTasks('./assets/wasm'),5000,signal);
  onProgress('正在加载手势模型…');
  const model=await bounded((async()=>{const response=await fetch('./assets/hand_landmarker.task',{signal});if(!response.ok)throw Error('手势模型下载失败，请重试。');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length<1000000||!((bytes[0]===80&&bytes[1]===75)||(bytes[2]===80&&bytes[3]===75)))throw Error('手势模型未能正确加载，请重试。');return bytes;})(),45000,signal);
  if(signal?.aborted)throw abortError();
  onProgress('正在初始化手势识别…');
  const webkit=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg\//.test(navigator.userAgent);
  const options={canvas,baseOptions:{modelAssetBuffer:model,delegate:webkit||preferCPU?'CPU':'GPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minTrackingConfidence:.6};
  initializing=true;
  try{tracker=await bounded(HandLandmarker.createFromOptions(vision,options),25000,signal,closeLate);}
  catch(error){
   if(options.baseOptions.delegate==='GPU')preferCPU=true;
   if(error.name==='AbortError'||error.name==='TimeoutError'||options.baseOptions.delegate==='CPU')throw error;
   tracker=await bounded(HandLandmarker.createFromOptions(vision,{...options,baseOptions:{...options.baseOptions,delegate:'CPU'}}),25000,signal,closeLate);
  }
  if(signal?.aborted){tracker.close();tracker=null;throw abortError();}
  success=true;let closed=false;
  return {detectForVideo:(...args)=>tracker.detectForVideo(...args),close(){if(closed)return;closed=true;try{tracker.close();}finally{releaseCanvas();}}};
 }finally{if(!success)releaseCanvas();}
}
