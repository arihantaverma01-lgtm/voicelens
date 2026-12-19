'use strict';
const $ = (id) => document.getElementById(id);
const state = { image: null, last: '', micOk: false, runId: 0, rec: null, busy: false };
const YES = /\b(yes|yeah|yep|yup|ok|okay|sure|continue|go ahead|haan|han|haa)\b/i;
const NO = /\b(no|nope|cancel|nahi|nahin)\b/i;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

function speak(text) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = navigator.language || 'en-US';
    u.rate = 0.92;
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    u.onend = finish; u.onerror = finish;
    speechSynthesis.speak(u);
    setTimeout(finish, Math.min(60000, 2500 + text.length * 100));
  });
}
async function say(text) {
  $('status').textContent = text;
  await speak(text);
}
function listen() {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('speech recognition unsupported'));
    const r = new SR(); state.rec = r;
    r.lang = navigator.language || 'en-US';
    r.interimResults = false; r.maxAlternatives = 1;
    let settled = false;
    const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
    r.onresult = (e) => finish(e.results[0][0].transcript || '');
    r.onerror = (e) => e.error === 'no-speech' || e.error === 'aborted' ? finish('') : reject(new Error(e.error));
    r.onend = () => finish('');
    try { r.start(); } catch (e) { reject(e); }
  });
}
async function hear(id, prompt) {
  if (!state.micOk || !SR) return null;
  for (let i=0;i<2;i++) {
    await say(i ? 'I did not catch that. ' + prompt : prompt);
    if (id !== state.runId) return null;
    try {
      const answer = (await listen()).trim();
      if (id !== state.runId) return null;
      if (answer) return answer;
    } catch (_) { state.micOk = false; return null; }
  }
  return '';
}
function stopAll() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  try { if (state.rec) state.rec.abort(); } catch (_) {}
  state.runId++;
}
function showActions(items) {
  const box=$('actions'); box.replaceChildren();
  items.forEach(({label,cls,fn})=>{
    const b=document.createElement('button'); b.type='button'; b.textContent=label;
    if(cls)b.className=cls;
    b.addEventListener('click',()=>{stopAll(); Promise.resolve(fn()).catch(handleError);});
    box.appendChild(b);
  });
}
function handleError(err) { console.error(err); say('Something went wrong. You can try again or choose a screenshot using the buttons.'); }

async function toJpegBase64(blob,maxSide=1280) {
  if (!blob || !blob.type.startsWith('image/')) throw new Error('not an image');
  const bmp=await createImageBitmap(blob);
  const k=Math.min(1,maxSide/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas'); c.width=Math.round(bmp.width*k); c.height=Math.round(bmp.height*k);
  const ctx=c.getContext('2d'); if(!ctx) throw new Error('image processing unavailable');
  ctx.drawImage(bmp,0,0,c.width,c.height); bmp.close?.();
  const out=await new Promise((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(new Error('image conversion failed')),'image/jpeg',.82));
  return await new Promise((resolve,reject)=>{
    const fr=new FileReader(); fr.onload=()=>resolve(String(fr.result).split(',')[1]); fr.onerror=reject; fr.readAsDataURL(out);
  });
}
async function askModel(question) {
  const res=await fetch('/api/describe',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({image:state.image,question,lang:navigator.language||'en',context:state.last})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error||'AI request failed');
  return data.text;
}
async function callModel(q,id) {
  $('status').textContent='Understanding the screenshot. Please wait.';
  try { const answer=await askModel(q); if(id!==state.runId)return null; return answer; }
  catch(e) {
    console.error(e);
    if(id===state.runId) {
      await say('I could not get an answer. Your screenshot is still here. Check your connection or try again.');
      showActions([{label:'Try again',fn:()=>describeStep('Please explain this screen again.')},{label:'Choose another screenshot',cls:'secondary',fn:pickStep}]);
    }
    return null;
  }
}
async function pickStep() {
  const id=++state.runId;
  showActions([
    {label:'Choose a screenshot or photo',cls:'big',fn:()=>$('pick').click()},
    {label:'Take a photo with the camera',cls:'secondary',fn:()=>$('camera').click()},
    {label:'How do I share a screenshot here?',cls:'secondary',fn:shareGuide}
  ]);
  await say('To help with what is on your phone, I need a screenshot. You can choose a screenshot already saved on your phone, take a photo, or share a screenshot to VoiceLens from your phone share menu. Would you like me to explain how to share it?');
  return id;
}
async function shareGuide() {
  showActions([{label:'I have taken a screenshot. Choose it',fn:()=>$('pick').click()},{label:'Back',cls:'secondary',fn:pickStep}]);
  await say('First, leave VoiceLens and open the app or page you need help with. Take a screenshot using your phone usual screenshot method. Next, open Photos or Gallery and find that screenshot. Tap Share. In the list of apps, look for VoiceLens and select it. If VoiceLens is not listed, choose the screenshot option here instead. The exact labels can vary by phone. Return to VoiceLens after sharing. I cannot see or control the other app while you do this.');
}
async function confirmStep(id) {
  showActions([{label:'Yes, send screenshot for AI analysis',fn:()=>describeStep('Please explain this screen.')},{label:'No, keep it private',cls:'secondary',fn:async()=>{state.image=null;await say('Okay. I will not send this screenshot. It remains only in this page until you leave or choose another image.');return pickStep();}}]);
  const answer=await hear(id,'I received your screenshot. To understand it, I need to send the image to the AI service configured for this app. Do you agree? Say yes to send it, or no to keep it private. You can also choose a button.');
  if(id!==state.runId||answer===null)return;
  if(YES.test(answer))return describeStep('Please explain this screen.');
  if(NO.test(answer)){state.image=null;await say('Okay. I will not send it.');return pickStep();}
  await say('I did not hear a clear yes or no. Please use one of the two buttons.');
}
async function describeStep(question) {
  if(!state.image){await say('I do not have a screenshot yet.');return pickStep();}
  const id=++state.runId; showActions([]);
  const answer=await callModel(question||'Describe this screen and the safest useful next step.',id);
  if(!answer||id!==state.runId)return;
  state.last=answer; await say(answer);
  if(id!==state.runId)return;
  return conversationStep(id);
}
async function conversationStep(id) {
  showActions([
    {label:'Ask a question by voice',fn:()=>askQuestion(++state.runId)},
    {label:'Hear the last answer again',cls:'secondary',fn:()=>say(state.last)},
    {label:'Share or choose another screenshot',cls:'secondary',fn:pickStep},
    {label:'Finish',cls:'secondary',fn:endStep}
  ]);
  if(!state.micOk||!SR){await say('You can use the buttons to ask again, hear the answer, or choose another screenshot. Voice recognition is not supported in this browser.');return;}
  const t=await hear(id,'What would you like to know or do next? You can ask me where a control is or what to do. Say stop to finish.');
  if(id!==state.runId||!t)return;
  if(/\b(stop|exit|done|finish|nothing)\b/i.test(t))return endStep();
  if(/\b(repeat|again)\b/i.test(t)){await say(state.last);return conversationStep(++state.runId);}
  if(/\b(new|another|different)\b.*\b(screenshot|picture|photo|screen)\b/i.test(t))return pickStep();
  return askQuestionWithText(t,++state.runId);
}
async function askQuestion(id) {
  if(!state.micOk||!SR){await say('Voice questions are not supported here. You can use the microphone on a supported browser or choose another screenshot.');return conversationStep(id);}
  const t=await hear(id,'Please ask your question now.');
  if(id!==state.runId)return;
  if(!t){await say('I did not hear a question.');return conversationStep(id);}
  return askQuestionWithText(t,id);
}
async function askQuestionWithText(t,id) {
  showActions([]);
  const answer=await callModel('The user asks: '+t+'. Answer the question first. If they need to do something, guide one step at a time.',id);
  if(!answer||id!==state.runId)return;
  state.last=answer; await say(answer);
  if(id===state.runId)return conversationStep(id);
}
async function endStep() {
  showActions([{label:'Start a new conversation',cls:'big',fn:startConversation},{label:'Choose another screenshot',cls:'secondary',fn:pickStep}]);
  await say('Conversation finished. You can start again whenever you need help.');
}
async function onFile(input) {
  const f=input.files&&input.files[0]; input.value=''; if(!f)return;
  const id=++state.runId;
  try {state.image=await toJpegBase64(f); state.last=''; await say('Screenshot received.'); return confirmStep(id);}
  catch(e){console.error(e);await say('I could not open that image. Please choose a JPG, PNG, or another supported image.');return pickStep();}
}
async function askMic() {
  if(!SR||!navigator.mediaDevices?.getUserMedia)return false;
  try {const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>t.stop());return true;}
  catch(_){return false;}
}
async function startConversation() {
  const id=++state.runId; showActions([]);
  if(!state.micOk){state.micOk=await askMic();if(id!==state.runId)return;}
  if(id!==state.runId)return;
  if(state.image)return confirmStep(++state.runId);
  await say(state.micOk?'Microphone permission is ready. Tell me what you need help with. For example, you can say, I need help understanding my screen.':'Microphone is unavailable. You can still use the buttons to choose or share a screenshot.');
  if(id!==state.runId)return;
  if(state.micOk&&SR){
    const request=await hear(id,'What do you need help with today?');
    if(id!==state.runId)return;
    if(request){
      if(/\b(screen|screenshot|app|phone|error|button|page)\b/i.test(request)){
        await say('I can help explain a screen. I cannot see another app live, so I will need a screenshot. I can guide you through sharing it.');
        return shareGuide();
      }
      await say('I can help with a screenshot of your phone. Let us get one so I can understand what you are seeing.');
      return shareGuide();
    }
  }
  return pickStep();
}
async function start() {
  $('start').hidden=true; $('app').hidden=false;
  await say('Welcome to VoiceLens. I can explain screenshots and guide you through what to do next. I will ask permission to use your microphone. You can also use the large buttons on the screen.');
  await startConversation();
}
async function takeSharedImage() {
  if(!new URLSearchParams(location.search).has('shared')||!('caches'in window))return;
  const cache=await caches.open('shared'); const hit=await cache.match('/shared-image');
  if(hit){const blob=await hit.blob();state.image=await toJpegBase64(blob);await cache.delete('/shared-image');}
  history.replaceState(null,'','/');
  $('start').setAttribute('aria-label','Start VoiceLens. A screenshot has been shared. Activate to continue.');
}
$('start').addEventListener('click',()=>start().catch(handleError));
['camera','pick'].forEach(n=>{$(n).addEventListener('change',e=>onFile(e.target).catch(handleError));$(n).addEventListener('cancel',()=>say('No image selected.'))});
takeSharedImage().catch(e=>console.error('Shared image could not be loaded',e));
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(e=>console.error('Service worker registration failed',e));
