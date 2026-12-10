const pages=['Overview','Capture','Timeline','Life Journal','Find Anything','AI Assistant','Tasks','Devices','Storage','Settings'];
let page='Overview',stream=null,rec=null,mode='Video',period='Daily',db,items=[],urls=[],busy=false;
const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tasks=[false,false,false];try{tasks=JSON.parse(localStorage.getItem('nulife-tasks')||'[false,false,false]')}catch{}
const samples=[{title:'System development',desc:'Working · 9:00 AM',sample:true},{title:'Client discussion',desc:'Meeting · 10:30 AM · revised quotation',sample:true},{title:'Lunch break',desc:'Personal · 12:00 PM',sample:true},{title:'Blue folder on office desk',desc:'Sample visual memory · 2:15 PM',sample:true}];
const navPaths=['<path d="M3 10l9-7 9 7v10H5V10M9 20v-7h6v7"/>','<rect x="3" y="6" width="18" height="15" rx="3"/><circle cx="12" cy="13" r="4"/>','<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>','<path d="M3 4h7l3 3 3-3h5v15h-5l-3 2-3-2H3zM13 7v14"/>','<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>','<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>','<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 10l2 2 5-5M8 16h8"/>','<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M11 18h2"/>','<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>'];
function action(t,d,g,p){return '<button class="card action-card" onclick="go(\''+p+'\')"><span class="glyph">'+g+'</span><div><h3>'+t+'</h3><small>'+d+'</small></div><span>›</span></button>'}

/* NuLife device adapters: browser BLE GATT and OS-exposed media inputs. */
const nlDevices=[];
let nlDeviceMessage='',nlDeviceBusy=false,nlInputs=[],nlMediaMessage='';
let nlAudio='',nlVideo='';
try{nlAudio=localStorage.getItem('nulife-audio-device')||'';nlVideo=localStorage.getItem('nulife-video-device')||''}catch{}
function nlRefresh(){if(page==='Devices'&&!busy)render()}
function nlSupported(){return window.isSecureContext&&!!navigator.bluetooth&&typeof navigator.bluetooth.requestDevice==='function'}
function nlDeviceView(){
 const supported=nlSupported();
 return '<h1>Connected devices.</h1><p>Connect compatible accessories or choose the camera and microphone used for capture.</p>'+
 '<div class="card"><div class="section-head"><h3>Bluetooth accessories</h3><span class="meta-pill">'+(supported?'BLE available':'BLE unavailable')+'</span></div>'+
 '<p>Use the browser device chooser to discover nearby BLE accessories. Pairing or bonding, if required, is handled by the operating system.</p><div class="row"><button class="primary" onclick="nlDiscover()" '+(!supported||nlDeviceBusy?'disabled':'')+'>＋ Add Bluetooth device</button><button onclick="nlRemembered()" '+(!supported||nlDeviceBusy||typeof navigator.bluetooth?.getDevices!=='function'?'disabled':'')+'>Previously authorised</button></div>'+
 '<p role="status">'+esc(nlDeviceMessage||(!supported?'Use a compatible browser such as Chrome on macOS or Android, over HTTPS.':'Bluetooth must be enabled on your device.'))+'</p></div>'+
 nlDevices.map((d,i)=>'<div class="card"><div class="section-head"><h3>'+esc(d.device.name||'Unnamed BLE accessory')+'</h3><span class="meta-pill">'+(d.device.gatt?.connected?'Connected':'Disconnected')+'</span></div><p>Battery: '+(d.battery===null?'Not available':d.battery+'%')+'</p><div class="row"><button onclick="nlConnect('+i+')" '+(nlDeviceBusy||d.device.gatt?.connected?'disabled':'')+'>Connect</button><button onclick="nlDisconnect('+i+')" '+(nlDeviceBusy||!d.device.gatt?.connected?'disabled':'')+'>Disconnect</button><button onclick="nlBattery('+i+')" '+(nlDeviceBusy||!d.device.gatt?.connected?'disabled':'')+'>Read battery</button></div></div>').join('')+
 '<div class="card"><h3>Camera & microphone inputs</h3><p>Pair Bluetooth microphones in your system settings first. External cameras, including wearable cameras, must appear as a camera input in the operating system or browser.</p><div class="row"><button class="primary" onclick="nlListMedia(true)" '+(nlDeviceBusy?'disabled':'')+'>Enable & discover media inputs</button><button onclick="nlListMedia(false)" '+(nlDeviceBusy?'disabled':'')+'>Refresh inputs</button></div><p role="status">'+esc(nlMediaMessage)+'</p>'+
 nlInputSelect('audioinput','Microphone',nlAudio)+nlInputSelect('videoinput','Camera',nlVideo)+
 '<button onclick="go(\'Capture\')">Open capture</button></div>'+
 '<div class="card"><h3>Wearable camera integration</h3><p>BLE connection alone does not expose video or audio. Proprietary wearable cameras need their manufacturer SDK, documented GATT services or a Wi-Fi media adapter. NuLife can already record through browser-visible camera inputs.</p></div>';
}
function nlInputSelect(kind,label,current){
 const list=nlInputs.filter(x=>x.kind===kind&&x.deviceId);
 const missing=current&&!list.some(x=>x.deviceId===current);
 return '<label>'+label+' <select aria-label="'+label+'" onchange="nlSelectInput(\''+kind+'\',this.value)"><option value="">System default</option>'+
 (missing?'<option selected value="'+esc(current)+'">Previously selected (refresh to check)</option>':'')+
 list.map((d,i)=>'<option value="'+esc(d.deviceId)+'" '+(d.deviceId===current?'selected':'')+'>'+esc(d.label||label+' '+(i+1))+'</option>').join('')+'</select></label>';
}
function nlSelectInput(kind,id){
 if(busy)return;
 stopStream();
 if(kind==='audioinput')nlAudio=id;else nlVideo=id;
 try{localStorage.setItem('nulife-audio-device',nlAudio);localStorage.setItem('nulife-video-device',nlVideo)}catch{}
 nlMediaMessage='Capture input preference saved locally.';nlRefresh();
}
async function nlListMedia(permission){
 if(nlDeviceBusy||busy)return;
 nlDeviceBusy=true;nlMediaMessage='Discovering media inputs…';nlRefresh();
 let temp=null;
 try{
  if(!navigator.mediaDevices?.enumerateDevices)throw new Error('Media device APIs require HTTPS and a supported browser.');
  let warnings=[];
  if(permission){
   for(const kind of ['audio','video']){
    try{temp=await navigator.mediaDevices.getUserMedia({audio:kind==='audio',video:kind==='video'});temp.getTracks().forEach(t=>t.stop());temp=null}
    catch(e){warnings.push(kind+': '+e.message)}
   }
  }
  nlInputs=await navigator.mediaDevices.enumerateDevices();
  nlMediaMessage='Found '+nlInputs.filter(d=>d.kind==='audioinput').length+' microphone(s) and '+nlInputs.filter(d=>d.kind==='videoinput').length+' camera(s).'+(warnings.length?' '+warnings.join('; '):'');
 }catch(e){nlMediaMessage=e.message}
 finally{if(temp)temp.getTracks().forEach(t=>t.stop());nlDeviceBusy=false;nlRefresh()}
}
function nlRemember(device){
 let i=nlDevices.findIndex(d=>d.device.id===device.id);
 if(i>=0)return i;
 const entry={device,battery:null};
 device.addEventListener('gattserverdisconnected',()=>{entry.battery=null;nlDeviceMessage=(device.name||'BLE accessory')+' disconnected.';nlRefresh()});
 nlDevices.push(entry);return nlDevices.length-1;
}
async function nlReadBattery(entry){
 entry.battery=null;
 try{
  const service=await entry.device.gatt.getPrimaryService('battery_service');
  const characteristic=await service.getCharacteristic('battery_level');
  const val=await characteristic.readValue();
  const percent=val.getUint8(0);
  if(entry.device.gatt.connected&&percent<=100)entry.battery=percent;
 }catch(e){/* Many devices do not expose the standard battery service. */}
}
async function nlConnectInternal(i){
 const entry=nlDevices[i];
 if(!entry?.device.gatt)throw new Error('This accessory does not expose a GATT server.');
 if(!entry.device.gatt.connected)await entry.device.gatt.connect();
 await nlReadBattery(entry);
 nlDeviceMessage=entry.device.gatt.connected?'Connected to '+(entry.device.name||'BLE accessory')+'.'+(entry.battery===null?' Battery service unavailable.':''):'Device disconnected during setup.';
}
async function nlDiscover(){
 if(!nlSupported()||nlDeviceBusy)return;
 nlDeviceBusy=true;nlDeviceMessage='Select a device in the browser chooser.';nlRefresh();
 try{
  const device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:['battery_service']});
  await nlConnectInternal(nlRemember(device));
 }catch(e){nlDeviceMessage=e.name==='NotFoundError'?'No device selected or discovery cancelled.':'Bluetooth: '+e.message}
 finally{nlDeviceBusy=false;nlRefresh()}
}
async function nlRemembered(){
 if(!nlSupported()||nlDeviceBusy||typeof navigator.bluetooth.getDevices!=='function')return;
 nlDeviceBusy=true;nlRefresh();
 try{const devices=await navigator.bluetooth.getDevices();devices.forEach(nlRemember);nlDeviceMessage=devices.length?devices.length+' previously authorised device(s) found. Select Connect.':'No previously authorised devices.'}
 catch(e){nlDeviceMessage=e.message}
 finally{nlDeviceBusy=false;nlRefresh()}
}
async function nlConnect(i){
 if(nlDeviceBusy)return;nlDeviceBusy=true;nlDeviceMessage='Connecting…';nlRefresh();
 try{await nlConnectInternal(i)}catch(e){nlDeviceMessage=e.message}
 finally{nlDeviceBusy=false;nlRefresh()}
}
function nlDisconnect(i){
 if(nlDeviceBusy)return;
 const d=nlDevices[i];if(!d)return;
 try{d.device.gatt?.disconnect();d.battery=null;nlDeviceMessage='Disconnected.'}catch(e){nlDeviceMessage=e.message}
 nlRefresh();
}
async function nlBattery(i){
 if(nlDeviceBusy)return;const d=nlDevices[i];if(!d?.device.gatt?.connected)return;
 nlDeviceBusy=true;nlRefresh();
 try{await nlReadBattery(d);nlDeviceMessage=d.battery===null?'Standard battery level is unavailable.':'Battery level updated.'}
 finally{nlDeviceBusy=false;nlRefresh()}
}
function nlCaptureConstraints(){
 return {video:mode==='Audio'?false:nlVideo?{deviceId:{exact:nlVideo}}:{facingMode:{ideal:'environment'}},audio:mode==='Photo'?false:nlAudio?{deviceId:{exact:nlAudio}}:true};
}


/* Transfer scheduler: device-specific adapters must implement actual authenticated media retrieval.
   No generic BLE file transfer protocol is assumed. */
let nlSyncMode='Manual',nlSyncMinutes=5,nlSyncTimer=null,nlSyncRunning=false,nlSyncMessage='No compatible media adapter connected.',nlSyncLast=null;
const nlMediaAdapters=new Map();
try{const p=JSON.parse(localStorage.getItem('nulife-transfer')||'{}');if(['Manual','Automatic'].includes(p.mode))nlSyncMode=p.mode;if([1,5,10,15,30,60].includes(p.minutes))nlSyncMinutes=p.minutes}catch{}
function nlTransferView(){
 return '<div class="card"><div class="section-head"><h3>Bluetooth media transfer</h3><span class="meta-pill">Bluetooth only</span></div>'+
 '<label>Transfer mode <select onchange="nlTransferSetting(this.value,nlSyncMinutes)">'+['Manual','Automatic'].map(x=>'<option '+(x===nlSyncMode?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
 '<label>Automatic interval <select onchange="nlTransferSetting(nlSyncMode,Number(this.value))">'+[1,5,10,15,30,60].map(x=>'<option value="'+x+'" '+(x===nlSyncMinutes?'selected':'')+'>'+x+' minutes</option>').join('')+'</select></label>'+
 '<div class="row"><button class="primary" onclick="nlSyncNow()" '+(nlSyncRunning?'disabled':'')+'>Sync now</button></div><p role="status">'+esc(nlSyncMessage)+'</p><p>Last successful sync: '+esc(nlSyncLast||'None')+'</p>'+
 '<p>Automatic checks run only while this web page is open; background timers may be throttled. Actual media retrieval needs a compatible device adapter. No Wi-Fi fallback.</p></div>'+
 '<div class="card"><h3>DJI devices</h3><p>DJI camera file transfer is not connected. A supported model-specific SDK or documented protocol is required. Export media via DJI Mimo, USB or SD card and import it below.</p><label>Import existing recordings <input type="file" accept="image/*,video/*,audio/*" multiple onchange="nlImportMedia(this.files)"></label><p>Files are stored locally in this browser.</p></div>';
}
function nlTransferSetting(mode,minutes){
 if(!['Manual','Automatic'].includes(mode)||![1,5,10,15,30,60].includes(minutes))return;
 nlSyncMode=mode;nlSyncMinutes=minutes;
 try{localStorage.setItem('nulife-transfer',JSON.stringify({mode,minutes}))}catch{}
 nlSchedule();nlRefresh();
}
function nlSchedule(){
 clearInterval(nlSyncTimer);nlSyncTimer=null;
 if(nlSyncMode==='Automatic')nlSyncTimer=setInterval(()=>nlSyncNow(),nlSyncMinutes*60000);
}
async function nlSyncNow(){
 if(nlSyncRunning||nlDeviceBusy||busy)return;
 const eligible=nlDevices.filter(x=>x.device.gatt?.connected&&nlMediaAdapters.has(x.device.id));
 if(!eligible.length){nlSyncMessage='No connected accessory with a supported Bluetooth media protocol. Connection alone cannot retrieve recordings.';nlRefresh();return}
 nlSyncRunning=true;nlDeviceBusy=true;nlSyncMessage='Checking connected media devices…';nlRefresh();
 try{
  let count=0;
  for(const entry of eligible){
   const files=await nlMediaAdapters.get(entry.device.id).fetchNewMedia(entry.device);
   for(const file of files){if(!(file.blob instanceof Blob)||! /^(image|audio|video)\//.test(file.blob.type))throw new Error('Invalid media from adapter');await nlStoreImported(file.blob,file.name||'Bluetooth memory');count++}
  }
  nlSyncLast=new Date().toLocaleString();nlSyncMessage=count+' new file(s) received.';
 }catch(e){nlSyncMessage='Transfer failed: '+e.message}
 finally{nlSyncRunning=false;nlDeviceBusy=false;nlRefresh()}
}
function nlStoreImported(blob,title){
 return new Promise((resolve,reject)=>{
  if(!db){reject(new Error('Local storage not ready'));return}
  const tx=db.transaction('memories','readwrite');
  tx.objectStore('memories').put({id:Date.now()+Math.random(),title,blob,desc:new Date().toLocaleString()});
  tx.oncomplete=resolve;tx.onerror=()=>reject(new Error('Local storage write failed'));tx.onabort=()=>reject(new Error('Storage transaction aborted'));
 });
}
async function nlImportMedia(files){
 if(nlSyncRunning||nlDeviceBusy||busy)return;
 const selected=Array.from(files||[]);nlDeviceBusy=true;let count=0;
 try{for(const file of selected){if(!/^(image|audio|video)\//.test(file.type))continue;await nlStoreImported(file,file.name);count++}nlSyncMessage=count+' file(s) imported locally (not Bluetooth transferred).'}
 catch(e){nlSyncMessage='Imported '+count+' file(s); '+e.message}
 finally{nlDeviceBusy=false;if(db)load();nlRefresh()}
}

const request=indexedDB.open('nulife-local',1);
request.onupgradeneeded=()=>request.result.createObjectStore('memories',{keyPath:'id'});
request.onsuccess=()=>{db=request.result;load()};
request.onerror=()=>alert('Local storage unavailable.');
function load(){const r=db.transaction('memories').objectStore('memories').getAll();r.onsuccess=()=>{items=r.result.sort((a,b)=>b.id-a.id);if(!busy&&!stream)render()}}
function save(blob,title){if(!db){alert('Storage not ready');return}const tx=db.transaction('memories','readwrite');tx.objectStore('memories').put({id:Date.now(),title,blob,desc:new Date().toLocaleString()});tx.oncomplete=load;tx.onerror=()=>alert('Unable to save recording. Check storage space.')}
function del(id){if(!confirm('Delete this local recording?'))return;const tx=db.transaction('memories','readwrite');tx.objectStore('memories').delete(id);tx.oncomplete=load}
function stopStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}if($('preview'))$('preview').srcObject=null}
function go(p){if(busy){alert('Finish the current capture first.');return}stopStream();page=p;render();window.scrollTo(0,0)}
function card(t,d){return '<div class="card"><h3>'+esc(t)+'</h3><small>'+esc(d)+'</small></div>'}
function list(arr){return arr.map(e=>{let media='';if(e.blob){const u=URL.createObjectURL(e.blob);urls.push(u);media=e.blob.type.startsWith('image')?'<img alt="Captured memory" src="'+u+'" width="240">':e.blob.type.startsWith('audio')?'<audio controls src="'+u+'"></audio>':'<video controls src="'+u+'"></video>'}return '<div class="card"><h3>'+esc(e.title)+'</h3><p>'+esc(e.desc)+(e.sample?' · Demo':'')+'</p>'+media+(e.id?'<div><button class="danger" onclick="del('+e.id+')">Delete</button></div>':'')+'</div>'}).join('')||'<p>No matching memories.</p>'}
function render(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('nav').innerHTML=pages.map((p,i)=>'<button class="'+(p===page?'active':'')+'" onclick="go(\''+p+'\')">'+'<svg viewBox="0 0 24 24" aria-hidden="true">'+navPaths[i]+'</svg><span>'+p+'</span></button>').join('');let h='';
if(page==='Overview')h='<h1>Your life, remembered.</h1><p>Capture moments and build your personal memory.</p><div class="hero"><div><small><span class="status-dot"></span>Ready for local capture</small><h2>Ready to capture</h2><p>Start with your phone camera or microphone.</p><button class="primary" onclick="go(\'Capture\')">Start capturing</button></div><div class="orb">≋</div></div><div class="grid">'+[['Memories',items.length],['Demo activities',4],['Pending tasks',tasks.filter(x=>!x).length]].map(a=>'<div class="card"><small>'+a[0]+'</small><div class="num">'+a[1]+'</div></div>').join('')+'</div><h2>Today’s intelligence · Demo</h2>'+'<div class="activity-grid"><div class="card"><div class="section-head"><h3>Activity overview</h3><span class="meta-pill">Sample</span></div>'+[['Working',60],['Meetings',20],['Personal',15],['Travel',5]].map(a=>'<div class="section-head"><small>'+a[0]+'</small><small>'+a[1]+'%</small></div><div class="bar"><div style="width:'+a[1]+'%"></div></div>').join('')+'</div><div>'+action('Your daily story','A day of meaningful progress','✧','Life Journal')+action('Find anything','Search saved titles or sample memories','⌕','Find Anything')+action('AI Secretary','Review sample action items','✓','Tasks')+'</div></div>';
if(page==='Capture')h='<h1>Capture your life.</h1><p>Record in your browser. Use HTTPS or localhost, grant permission, and obtain consent before recording others.</p><div class="card"><div class="row"><select id="mode" aria-label="Capture mode" onchange="mode=this.value;stopStream()">'+['Video','Photo','Audio'].map(m=>'<option '+(m===mode?'selected':'')+'>'+m+'</option>').join('')+'</select><input id="label" aria-label="Memory title" placeholder="Memory title (optional)"></div><video id="preview" autoplay muted playsinline style="width:100%;margin:12px 0"></video><div class="row"><button id="enable" onclick="openCamera()">Enable camera / mic</button><button id="start" class="primary" onclick="capture()">Capture / start</button><button onclick="finish()">Stop</button></div><p id="status" role="status">Ready</p><div class="recording-note">Keep this page open while recording. To select an external camera or microphone, open Devices before capture. Your media stays in this browser; cloud sync is not connected.</div></div>';
if(page==='Timeline')h='<h1>Your timeline.</h1><h2>Your recordings</h2>'+list(items)+'<h2>Example activity timeline</h2>'+list(samples);
if(page==='Life Journal')h='<h1>Every day has a story.</h1><div class="row">'+['Daily','Weekly','Monthly'].map(x=>'<button class="'+(period===x?'active':'')+'" onclick="period=\''+x+'\';render()">'+x+'</button>').join('')+'</div><div class="card" style="margin-top:16px"><span class="tag">'+period+' · Sample journal</span><h2>'+({Daily:'A day of meaningful progress',Weekly:'A week of ideas and growth',Monthly:'A month worth remembering'})[period]+'</h2><p>This illustrative journal highlights system development, client conversations and personal time. Automatic journal generation requires cloud AI.</p></div>';
if(page==='Find Anything'||page==='AI Assistant')h='<h1>'+(page==='Find Anything'?'Find anything.':'Ask NuLife.')+'</h1><p>Local keyword search only; no visual analysis or live AI yet.</p><div class="row"><input id="q" aria-label="Search memories" placeholder="Search: blue folder, meeting…" onkeydown="if(event.key===\'Enter\')search()"><button class="primary" onclick="search()">Search</button></div><div id="results" style="margin-top:18px"></div>';
if(page==='Tasks')h='<h1>Action items.</h1><p>Sample tasks</p>'+['Prepare revised quotation','Review project requirements','Follow up with client'].map((t,i)=>'<div class="card"><label><input type="checkbox" '+(tasks[i]?'checked':'')+' onchange="tasks['+i+']=this.checked;localStorage.setItem(\'nulife-tasks\',JSON.stringify(tasks))"> '+t+'</label></div>').join('');
if(page==='Devices')h=nlDeviceView()+nlTransferView();
if(page==='Storage')h='<h1>Storage & memory.</h1>'+card('Local browser media',(items.reduce((a,e)=>a+(e.blob?.size||0),0)/1e6).toFixed(2)+' MB · IndexedDB')+card('Cloud storage','Not connected')+card('Retention','Local media remains until deleted or browser data is cleared; no automatic deletion yet.');
if(page==='Settings')h='<h1>Make it yours.</h1><div class="card"><label>Proposed AI server URL <input id="api" placeholder="https://ai.example.com" value="'+esc(localStorage.getItem('nulife-api')||'')+'"></label><button onclick="localStorage.setItem(\'nulife-api\',document.getElementById(\'api\').value);alert(\'Preference saved locally. No backend connection yet.\')">Save preference</button><p>Self-hosted Qwen, Whisper and vision workers are planned. No credentials or recording uploads are sent by this demo.</p></div>';$('view').innerHTML=h}
function search(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];const q=$('q').value.toLowerCase().trim();$('results').innerHTML=q?list([...items,...samples].filter(e=>(e.title+' '+e.desc).toLowerCase().includes(q))):'<p>Enter a search term.</p>'}
function lock(v){busy=v;['mode','enable','start','label'].forEach(id=>{if($(id))$(id).disabled=v})}
async function openCamera(){if(busy)return false;lock(true);try{stopStream();stream=await navigator.mediaDevices.getUserMedia(nlCaptureConstraints());$('preview').srcObject=stream;$('status').textContent='Device enabled';return true}catch(e){$('status').textContent='Unable to access device: '+e.message;return false}finally{lock(false)}}
async function capture(){if(busy)return;if(!stream&&!(await openCamera()))return;if(!stream)return;const title=$('label').value.trim()||mode+' memory';if(mode==='Photo'){const v=$('preview');if(!v.videoWidth){$('status').textContent='Wait for camera preview.';return}lock(true);const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);c.toBlob(b=>{stopStream();lock(false);if(b)save(b,title)},'image/jpeg',.85);return}try{const chunks=[];const capturedMode=mode;rec=new MediaRecorder(stream);const current=rec;current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};current.onstop=()=>{const blob=new Blob(chunks,{type:current.mimeType||(capturedMode==='Audio'?'audio/webm':'video/webm')});stopStream();rec=null;lock(false);if(blob.size)save(blob,title);else $('status').textContent='No media captured.'};current.onerror=()=>{stopStream();rec=null;lock(false);$('status').textContent='Recording failed.'};current.start(1000);lock(true);$('status').textContent='Recording…'}catch(e){stopStream();lock(false);$('status').textContent=e.message}}
function finish(){if(rec&&rec.state==='recording')rec.stop();else if(!busy){stopStream();$('status').textContent='Stopped'}}
window.addEventListener('pagehide',stopStream);nlSchedule();render();
