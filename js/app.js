/* AED 校園急救實驗室 — 主程式 */
const $ = id => document.getElementById(id);
const partData = [
  ['保護外殼','防護與操作','保護硬體，並標示電源、貼片接孔、電擊按鍵與狀態。半自動機型會在建議電擊時提示按鍵。'],
  ['控制電路板','讀取與判斷','接收貼片送來的心電訊號，分析心律是否適合去顫，並控制語音、充電與放電。'],
  ['儲能電容','儲能與釋放','在需要電擊時，電池透過充電電路把能量存入電容。電擊時，儲存的能量以受控脈衝經貼片傳遞。'],
  ['電池模組','供電','提供待機、分析與充電所需電力。平時依機型查核電池、貼片效期及自檢狀態。'],
  ['喇叭與指示燈','引導施救者','提示貼片、清場及恢復 CPR 等步驟。實機的圖示、燈號與語音依廠牌而異。'],
  ['電極貼片','感測與輸出','貼在成人裸露胸壁，通常為右上胸鎖骨下方及左側胸腋下，依貼片圖示定位。貼片接收心電訊號，也傳遞電擊脈衝。']
];
const quizData = [
  ['倒地者沒有反應，只剩不規則喘息。請人打 119、取 AED 後，下一步怎麼做？',['等待 AED','立即開始壓胸','讓患者坐起來'],1,'不規則喘息屬於異常呼吸。無反應且無正常呼吸時，立即開始 CPR。'],
  ['成人貼片一般貼在哪兩處？',['左右鎖骨正上方','胸骨中央重疊貼兩片','右上胸鎖骨下方與左側胸腋下'],2,'一片在右上胸，另一片在左側胸腋下，並以貼片圖示為準。'],
  ['AED 宣告正在分析時，旁人應怎麼做？',['停止碰觸並提醒旁人離開','維持壓胸','握住患者手腕'],0,'按壓或搬動會干擾心律分析，應暫時停止接觸。'],
  ['AED 判定不建議電擊，患者仍無反應且無正常呼吸。應怎麼做？',['多按幾次電擊鍵','立即恢復 CPR','等到下次分析才處理'],1,'兩種分支都應依提示立即恢復 CPR，直到救護人員接手或患者開始有動作、恢復正常呼吸。'],
  ['AED 建議電擊時，哪個零件負責先儲存能量？',['喇叭','電極貼片','儲能電容'],2,'電容先儲能，再經受控電路與貼片釋放去顫脈衝。']
];
const stateKey = 'aed-campus-lab-v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(stateKey)); } catch {}
const record = {
  parts: Array.isArray(saved?.parts) ? [...new Set(saved.parts.filter(i => Number.isInteger(i) && i >= 0 && i < partData.length))] : [],
  cases: Array.isArray(saved?.cases) ? [...new Set(saved.cases.filter(id => ['vf','asys'].includes(id)))] : [],
  best: Number.isInteger(saved?.best) && saved.best >= 0 && saved.best <= quizData.length ? saved.best : null
};
function save() {
  try { localStorage.setItem(stateKey,JSON.stringify(record)); } catch {}
  $('record').textContent = `已探索 ${record.parts.length}／6 個零件 · 完成 ${record.cases.length}／2 個案例 · 最高分 ${record.best === null ? '尚未作答' : record.best + '／' + quizData.length}`;
}
let sound = false, audioContext;
function cue(frequency = 480, duration = .12) {
  if (!sound || !audioContext) return;
  const oscillator = audioContext.createOscillator(), volume = audioContext.createGain(), time = audioContext.currentTime;
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(.09,time);
  volume.gain.exponentialRampToValueAtTime(.001,time+duration);
  oscillator.connect(volume).connect(audioContext.destination);
  oscillator.start(time);
  oscillator.stop(time+duration);
}
function say(message) {
  if (!sound || !('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = 'zh-TW';
  utterance.rate = .94;
  const voice = speechSynthesis.getVoices().find(item => item.lang.toLowerCase() === 'zh-tw');
  if (voice) utterance.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}
$('audio').onclick = () => {
  sound = !sound;
  $('audio').setAttribute('aria-pressed',sound);
  $('audio').textContent = '語音與音效：' + (sound ? '開' : '關');
  if (sound) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) {
      audioContext ??= new Audio();
      audioContext.resume().catch(() => {});
    }
    cue();
    say('已開啟教學語音');
  } else window.speechSynthesis?.cancel();
};
let mode = 'parts', selected = 0, howStep = 0, howStart = 0, howTimer = 0;
let practiceStep = 0, caseId = 'vf', padSet = new Set(), analysisTimer = 0, practiceStart = 0, quizLocked = false;
const partsList = [], markers = [];
for (const [i, item] of partData.entries()) {
  const button = document.createElement('button');
  button.innerHTML = `<b>${String(i+1).padStart(2,'0')}</b>${item[0]}`;
  button.onclick = () => choosePart(i);
  $('partButtons').append(button);
  partsList.push(button);
  const marker = document.createElement('button');
  marker.className = 'spot';
  marker.textContent = i+1;
  marker.setAttribute('aria-label',item[0]);
  marker.onclick = () => choosePart(i);
  $('spots').append(marker);
  markers.push(marker);
}
function choosePart(index, interact = true) {
  selected = index;
  const data = partData[index];
  $('partInfo').innerHTML = `<div class="name">${data[1]}</div><h3>${data[0]}</h3><p>${data[2]}</p>`;
  partsList.forEach((button,i) => button.setAttribute('aria-pressed',i===index));
  markers.forEach((button,i) => button.setAttribute('aria-pressed',i===index));
  if (interact) {
    if (!record.parts.includes(index)) { record.parts.push(index); save(); }
    if (Number($('split').value) < 55 && index > 0 && index < 5) $('split').value = 78;
    cue(420+index*48);
  }
}
function showSteps(element, labels, current) {
  element.innerHTML = labels.map((label,i) => `<li${i===current?' aria-current="step"':''}>${label}</li>`).join('');
}
const process = [
  ['待機','待機，準備讀取心律','貼片接收胸壁上的微弱電訊號。選擇模擬心律後，播放或逐步觀察。'],
  ['分析','分析心律，請勿碰觸','控制電路判斷心律是否適合電擊，移動或壓胸都可能干擾判讀。'],
  ['充電','建議電擊，電容儲能','心室顫動及無脈搏心室頻脈屬於可電擊心律。動畫以比例示意能量儲存。'],
  ['去顫','清場後放出電擊脈衝','去顫脈衝可終止特定異常心律，讓心臟有機會恢復有組織的節律。'],
  ['壓胸','立即恢復 CPR','不論有沒有施放電擊，依設備指示立即恢復 CPR。之後 AED 會再次提示分析。']
];
function pauseHow() {
  clearTimeout(howTimer);
  howTimer = 0;
  $('howPlay').textContent = howStep === 4 ? '重新播放' : '播放原理';
}
function setHow(step, announce = true) {
  howStep = step;
  howStart = performance.now();
  const isFlat = $('rhythm').value === 'asys';
  const data = step === 4 && isFlat ? ['壓胸','不建議電擊，立即恢復 CPR','此例的心室無電活動不適用電擊。若仍無反應且無正常呼吸，立即恢復 CPR。'] : process[step];
  showSteps($('howSteps'),process.filter((_,i) => !isFlat || (i!==2 && i!==3)).map(item => item[0]),isFlat && step===4 ? 2 : step);
  $('howInfo').innerHTML = `<h3>${data[1]}</h3><p>${data[2]}</p>`;
  $('howNext').disabled = step === 4;
  refreshDisplay();
  if (announce) say(data[1]);
  if (step===3) cue(690,.28);
}
function advanceHow() {
  if (howStep < 4) setHow($('rhythm').value==='asys' && howStep===1 ? 4 : howStep+1);
}
function scheduleHow() {
  if (howStep===4) { pauseHow(); return; }
  $('howPlay').textContent = '暫停播放';
  howTimer = setTimeout(() => { advanceHow(); scheduleHow(); },[1600,3300,2700,2800][howStep]);
}
$('howPlay').onclick = () => {
  if (howTimer) { pauseHow(); return; }
  if (howStep===4) setHow(0,false);
  if (howStep===0) advanceHow();
  scheduleHow();
};
$('howNext').onclick = () => { pauseHow(); advanceHow(); pauseHow(); };
$('howReset').onclick = $('rhythm').onchange = () => { setHow(0,false); pauseHow(); window.speechSynthesis?.cancel(); };
const practiceLabels = ['安全與反應','求援','呼吸','壓胸','開機','貼片','分析','清場／判斷','恢復 CPR','完成'];
const practiceTasks = [
  ['先確認安全與反應','大廳環境安全。靠近成人，呼喚並輕拍肩膀。'],
  ['患者沒有反應','請同學打 119 並請另一位同學取 AED。'],
  ['檢查呼吸','患者沒有正常呼吸，只出現不規則喘息。'],
  ['開始壓胸','胸部中央、胸骨下半部，以每分鐘 100–120 下按壓。AED 送達前維持壓胸。'],
  ['AED 已送達','另一名施救者持續壓胸。請開機並依設備提示準備貼片。'],
  ['將貼片貼上患者裸露胸壁','點選 3D 胸壁上的貼片位置或使用下方按鈕。患者的右上胸在從腳端俯視的左邊。此模擬的接頭已預接。'],
  ['AED 即將開始分析','聽到分析提示時，暫停壓胸，確認所有人都不碰觸患者。'],
  ['AED 正在分析','維持清場，等待設備完成判斷。'],
  ['AED 建議電擊','大聲提醒「大家離開」，確認無人碰觸患者後再按電擊鍵。'],
  ['確認清場，電擊鍵亮起','此處模擬半自動機型。請依設備提示施放電擊。'],
  ['回到壓胸','患者仍無反應且沒有正常呼吸。依 AED 提示立即恢復 CPR。'],
  ['完成這一輪演練','持續高品質 CPR 並依 AED 與 119 指示，直到救護人員接手，或患者開始有動作或有正常呼吸。實際使用中，AED 會再次提示分析。']
];
function feedback(message, warning = false) {
  const box = $('practiceFeedback');
  box.textContent = message;
  box.classList.toggle('warn',warning);
  box.hidden = !message;
}
function action(label, handler, primary = false, disabled = false) {
  const button = document.createElement('button');
  button.textContent = label;
  if (primary) button.classList.add('primary');
  button.disabled = disabled;
  button.onclick = handler;
  $('actions').append(button);
}
function placePad(index) {
  if (practiceStep !== 5 || padSet.has(index)) return;
  padSet.add(index);
  cue(570);
  if (padSet.size===2) setPractice(6);
  else { renderPractice(); feedback('第一片已就位，請貼上另一片。'); }
}
function setPractice(step, announce = true) {
  practiceStep = step;
  practiceStart = performance.now();
  feedback('');
  renderPractice();
  if (announce) say($('taskTitle').textContent);
}
function resetPractice() {
  clearTimeout(analysisTimer);
  window.speechSynthesis?.cancel();
  caseId = $('case').value;
  padSet = new Set();
  setPractice(0,false);
  if (mode==='practice') resetView();
}
function beginAnalysis() {
  setPractice(7);
  cue(340,.22);
  analysisTimer = setTimeout(() => {
    if (caseId==='vf') setPractice(8);
    else { setPractice(10); say('不建議電擊，立即恢復心肺復甦術'); }
  },2400);
}
function renderPractice() {
  const step = practiceStep;
  const data = practiceTasks[step];
  const labelStep = [0,1,2,3,4,5,6,6,7,7,8,9][step];
  showSteps($('practiceSteps'),practiceLabels,labelStep);
  $('taskTitle').textContent = step===10 && caseId==='asys' ? '不建議電擊，恢復 CPR' : data[0];
  $('taskText').textContent = data[1];
  $('actions').replaceChildren();
  refreshDisplay();
  if (step < 5) {
    const labels = ['確認安全，呼喚與輕拍','指派同學打 119、取 AED','辨識沒有正常呼吸','開始壓胸','開啟 AED'];
    action(labels[step],() => setPractice(step+1),true);
  }
  if (step===2) action('把喘息當成正常呼吸',() => feedback('只有喘息屬於異常呼吸。沒有反應且沒有正常呼吸時，應立即開始 CPR。',true));
  if (step===5) {
    action(padSet.has(0) ? '右上胸已貼妥' : '貼在右上胸',() => placePad(0),true,padSet.has(0));
    action(padSet.has(1) ? '左側胸已貼妥' : '貼在左側胸',() => placePad(1),true,padSet.has(1));
    action('把兩片疊在胸部中央',() => feedback('兩個位置分開，請依貼片圖示定位。',true));
  }
  if (step===6) {
    action('暫停壓胸，所有人離開',beginAnalysis,true);
    action('邊壓胸邊分析',() => feedback('接觸或按壓可能干擾分析。依提示暫時停止碰觸。',true));
  }
  if (step===8) {
    action('喊大家離開並確認無人碰觸',() => setPractice(9),true);
    action('立即按電擊鍵',() => feedback('施放電擊前須先清場，確認無人碰觸患者。',true));
  }
  if (step===9) action('按下模擬電擊鍵',() => { setPractice(10); cue(680,.25); },true);
  if (step===10) action('立即恢復 CPR',() => {
    if (!record.cases.includes(caseId)) { record.cases.push(caseId); save(); }
    setPractice(11);
  },true);
  if (step===11) {
    action('切換另一案例',() => { $('case').value = caseId==='vf' ? 'asys' : 'vf'; resetPractice(); },true);
    action('前往自我檢測',() => setMode('quiz'));
  }
  if (step>0) action('重新演練',resetPractice);
}
$('case').onchange = resetPractice;
function buildQuiz() {
  $('quizForm').innerHTML = quizData.map(([question,options],i) => `<fieldset><legend>${i+1}. ${question}</legend>${options.map((option,j) => `<label><input type="radio" required name="q${i}" value="${j}"> ${option}</label>`).join('')}<div class="review" id="review${i}"></div></fieldset>`).join('') + '<button class="primary" type="submit">送出並看解析</button>';
  $('quizResult').hidden = true;
  quizLocked = false;
}
$('quizForm').onsubmit = event => {
  event.preventDefault();
  if (quizLocked) return;
  const form = new FormData(event.currentTarget);
  let score = 0;
  quizData.forEach(([,options,answer,reason],i) => {
    const correct = form.get('q'+i) === String(answer);
    if (correct) score++;
    $('review'+i).textContent = (correct ? '答對。' : '正確答案為「'+options[answer]+'」。') + reason;
  });
  record.best = Math.max(record.best ?? 0,score);
  save();
  quizLocked = true;
  event.currentTarget.querySelectorAll('input, button').forEach(element => element.disabled = true);
  $('quizResult').textContent = `本次答對 ${score}／${quizData.length} 題。各題解析顯示在選項下方。`;
  $('quizResult').hidden = false;
};
$('retryQuiz').onclick = () => { buildQuiz(); $('quizForm').querySelector('input').focus(); };
function setMode(value) {
  if (mode === value) return;
  const former = mode;
  mode = value;
  window.speechSynthesis?.cancel();
  pauseHow();
  if (former==='practice' && practiceStep===7) { clearTimeout(analysisTimer); setPractice(6,false); }
  document.querySelectorAll('[data-mode]').forEach(button => {
    const active = button.dataset.mode===value;
    button.setAttribute('aria-pressed',active);
    $(button.dataset.mode).hidden = !active;
  });
  $('stamp').textContent = ({parts:'AED ｜ 拆解檢視',how:'AED ｜ 訊號與能量',practice:'校園大廳 ｜ 成人演練',quiz:'AED ｜ 整機檢視'})[value];
  $('splitControl').hidden = value!=='parts';
  $('spots').hidden = value!=='parts' || !renderer;
  refreshDisplay();
  resetView();
}
function refreshDisplay() {
  const display = $('telemetry');
  display.hidden = mode!=='how' && mode!=='practice';
  if (mode==='how') display.textContent = ['待機','分析心律','電容充電','施放去顫脈衝','恢復 CPR'][howStep];
  if (mode==='practice') display.textContent = ['觀察現場','等待求援','確認呼吸','準備壓胸','壓胸示範 · 110 下／分','壓胸示範 · 110 下／分','壓胸示範 · 110 下／分','分析中 · 勿碰觸','建議電擊 · 請清場','清場完成 · 電擊鍵亮起','立即恢復 CPR','壓胸示範 · 110 下／分'][practiceStep];
}
document.querySelectorAll('[data-mode]').forEach(button => button.onclick = () => setMode(button.dataset.mode));
const canvas = $('scene'), view = $('view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
} catch {
  $('fallback').hidden = false;
  for (const id of ['home','zoomIn','zoomOut','topView','split']) $(id).disabled = true;
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(41,1,.05,90);
const showroom = new THREE.Group(), lobby = new THREE.Group();
world.add(showroom,lobby);
world.add(new THREE.HemisphereLight(0xe8f9ff,0x638471,2.0));
for (const [color,power,pos] of [[0xffead3,2.4,[-5,11,7]],[0xbaf4ff,1.4,[5,7,-6]]]) {
  const light = new THREE.DirectionalLight(color,power);
  light.position.set(...pos);
  world.add(light);
}
const mat = (color,extra={}) => new THREE.MeshStandardMaterial({color,roughness:.67,...extra});
const shell = mat(0xe44928), cream=mat(0xf6e9ce), deep=mat(0x182d29), aqua=mat(0x55d3ae), aluminum=mat(0x92a5aa,{metalness:.37}), brass=mat(0xcf9a42), pcb=mat(0x207a58);
const pale = mat(0xf2f0e7), floorMat=mat(0xc4c9ad), frameMat=mat(0x344e48), wood=mat(0xb78352), skin=mat(0xd59d77), clothes=mat(0x296a68), pants=mat(0x263740), hair=mat(0x382c28);
function mesh(parent,geo,material,x,y,z) {
  const object = new THREE.Mesh(geo, material);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}
function box(parent,w,h,d,x,y,z,m) { return mesh(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z); }
function tile(parent,w,h,d,r,x,y,z,m) {
  const s = new THREE.Shape(), a=w/2, b=d/2;
  s.moveTo(-a+r,-b);
  s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r);
  s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b);
  s.lineTo(-a+r,b); s.quadraticCurveTo(-a,b,-a,b-r);
  s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b);
  const geometry = new THREE.ExtrudeGeometry(s,{depth:h*.8,bevelEnabled:true,bevelThickness:h*.1,bevelSize:Math.min(.055,h*.25),bevelSegments:2,curveSegments:6});
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,-h*.4,0);
  return mesh(parent,geometry,m,x,y,z);
}
function oval(parent,x,y,z,a,b,c,m) {
  const object=mesh(parent,new THREE.SphereGeometry(1,20,14),m,x,y,z);
  object.scale.set(a,b,c);
  return object;
}
function cylinder(parent,r1,r2,h,x,y,z,m) {
  return mesh(parent,new THREE.CylinderGeometry(r1,r2,h,20),m,x,y,z);
}
function rod(parent,from,to,r,m,object) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), direction = b.clone().sub(a);
  const item = object || cylinder(parent,r,r,1,0,0,0,m);
  item.position.copy(a).lerp(b,.5);
  item.scale.y=direction.length();
  item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
  return item;
}
function lettering(parent,content,w,h,x,y,z,{background='#18332b',color='#f5fff1',horizontal=true}={}) {
  const label=document.createElement('canvas');
  label.width=512; label.height=Math.max(55,Math.round(512*h/w));
  const ctx=label.getContext('2d');
  ctx.fillStyle=background;
  ctx.fillRect(0,0,label.width,label.height);
  const lines=content.split('|');
  ctx.font=`bold ${Math.min(label.height/(lines.length+0.28),115)}px system-ui`;
  ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=color;
  lines.forEach((line,i)=>ctx.fillText(line,256,(i+.5)*label.height/lines.length,485));
  const tex=new THREE.CanvasTexture(label); tex.colorSpace=THREE.SRGBColorSpace;
  const plane=mesh(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}),x,y,z);
  if (horizontal) plane.rotation.x=-Math.PI/2;
  return plane;
}
function cable(parent,points,r,m) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return mesh(parent,new THREE.TubeGeometry(curve,32,r,7,false),m,0,0,0);
}
const model = new THREE.Group();
showroom.add(model);
tile(showroom,7.9,.23,5.7,.38,0,-.21,0,mat(0x346055));
lettering(showroom,'AUTOMATED EXTERNAL DEFIBRILLATOR',4.8,.23,0,-.06,2.44);
const grid = new THREE.GridHelper(36,36,0x64877a,0x36574c);
grid.position.y=-.37;
showroom.add(grid);
tile(model,4.34,.40,3.12,.33,0,.25,0,deep);
tile(model,4.21,.1,3.04,.32,0,.46,0,mat(0x7d311e));
for (const x of [-1.67,1.67]) for (const z of [-1.08,1.08]) cylinder(model,.086,.086,.09,x,.48,z,aluminum);
const groups = partData.map((_,i) => {
  const group=new THREE.Group();
  group.userData.part=i;
  model.add(group);
  return group;
});
const [cover, board, capacitor, battery, speaker, pads] = groups;
tile(cover,4.29,.33,3.09,.33,0,0,0,shell);
tile(cover,3.72,.082,2.53,.27,0,.207,0,cream);
tile(cover,1.74,.08,.7,.10,-.49,.27,-.44,deep);
lettering(cover,'♥   AED',1.53,.50,-.49,.319,-.44);
cylinder(cover,.19,.2,.10,1.16,.275,.69,aqua);
cylinder(cover,.27,.29,.105,1.16,.275,-.26,mat(0xeea347));
lettering(cover,'⚡',.3,.29,1.16,.33,-.26,{background:'#eea347',color:'#2c351c'});
lettering(cover,'AED',.64,.23,-1.12,.26,.63,{background:'#f6e9ce',color:'#832b1a'});
for (let i=0;i<5;i++) tile(cover,.34,.028,.026,.008,-.13,.265,.48+i*.075,deep);
cable(cover,[[-.81,.01,-1.3],[-.77,.03,-1.78],[0,.03,-1.88],[.77,.03,-1.78],[.81,.01,-1.3]],.105,deep);
tile(board,3.71,.12,2.53,.13,0,0,0,pcb);
tile(board,.83,.12,.69,.065,-.48,.12,0,deep);
lettering(board,'MCU',.65,.39,-.48,.193,0);
for (let i=0;i<10;i++) {
  const x=-1.48+i*.32;
  box(board,.046,.009,.73,x,.071,-.59,brass);
  box(board,.2,.062,.14,x,.098,.67,aluminum);
  if (i<5) box(board,.085,.03,.081,-.81+i*.16,.111,.37,brass);
}
for (const x of [-1.45,1.45]) for (const z of [-.94,.94]) cylinder(board,.087,.087,.028,x,.078,z,brass);
tile(board,.74,.28,.46,.07,1.03,.19,-.55,deep);
tile(capacitor,1.63,.32,1.10,.12,0,0,0,aluminum);
const chargeMaterial=mat(0x153e50,{emissive:0x00bdff,emissiveIntensity:0});
for (const z of [-.27,.27]) {
  const cap=cylinder(capacitor,.23,.23,1.52,0,.21,z,chargeMaterial);
  cap.rotation.z=Math.PI/2;
  for (const x of [-.76,.76]) cylinder(capacitor,.23,.23,.04,x,.21,z,aluminum).rotation.z=Math.PI/2;
}
tile(battery,1.83,.36,1.29,.15,0,0,0,mat(0x2e4547));
lettering(battery,'BATTERY',1.23,.32,0,.188,0);
for (let i=0;i<3;i++) box(battery,.07,.13,.18,.9,-.02,-.28+i*.2,brass);
cylinder(speaker,.51,.49,.19,0,.01,0,aluminum);
cylinder(speaker,.4,.43,.14,0,.12,0,deep);
cylinder(speaker,.14,.19,.07,0,.215,0,aluminum);
const speakerLED = mat(0x5bd095,{emissive:0x31e580,emissiveIntensity:.35});
cylinder(speaker,.085,.085,.105,.66,.08,0,speakerLED);
function electrode(parent,x,y,z,n,rotation=0) {
  const group=new THREE.Group(); group.position.set(x,y,z); group.rotation.y=rotation; parent.add(group);
  tile(group,.74,.071,1.08,.20,0,0,0,cream);
  tile(group,.60,.025,.87,.15,0,.048,0,aqua);
  lettering(group,n,.31,.23,0,.064,0,{background:'#55d3ae',color:'#163e36'});
  return group;
}
electrode(pads,-.42,0,0,'R',-.16);
electrode(pads,.39,0,0,'L',.17);
cable(pads,[[-.56,.025,-.48],[-.73,.06,-.81],[-.35,.09,-1.01],[.07,.1,-.84],[.52,.03,-.48]],.033,deep);
const pickLight=new THREE.PointLight(0xb6ff7f,7,3.7);
showroom.add(pickLight);
const origins = [[0,1.23,0], [0,.88,0],[-.83,.57,-.42],[.95,.46,0],[1.21,.67,-.78],[2.97,.18,.91]];
const spread = [[0,4.05,-.24],[0,2.55,.1],[-2.46,1.25,-.43],[.07,.97,.47],[2.22,2.32,-.36],[3.0,.31,1.07]];
const markerOffsets = [[-1.56,.3,.52],[-1.13,.19,.81],[-.57,.31,.62],[.4,.23,.64],[.4,.29,.35],[.5,.16,.68]];
const signalDots = Array.from({length:8},()=>oval(showroom,0,0,0,.095,.095,.095,mat(0x9bffbe,{emissive:0x50ff96,emissiveIntensity:2})));
function positionModel(time,delta) {
  const target = mode==='parts' ? Number($('split').value)/100 : mode==='how' ? .78 : 0;
  const blend = reduced.matches ? 1 : 1-Math.exp(-delta*8);
  groups.forEach((group,i) => {
    const end = new THREE.Vector3(...origins[i]).lerp(new THREE.Vector3(...spread[i]),target);
    group.position.lerp(end,blend);
  });
  const focus = mode !== 'how' ? selected : [5,1,2,5,4][howStep];
  const lightOffset = groups[focus].position.clone().add(new THREE.Vector3(0,.7,.58));
  pickLight.position.copy(lightOffset);
  pickLight.visible=mode==='parts'||mode==='how';
  const progress = Math.min(1,Math.max(0,(time-howStart)/2250));
  chargeMaterial.emissiveIntensity = mode==='how' && howStep===2 ? 1.8*progress : 0;
  speakerLED.emissiveIntensity=.38;
  signalDots.forEach((dot,i) => {
    dot.visible=mode==='how' && howStep>0 && howStep<4;
    const sources = [[5,1],[3,2],[2,5]];
    const [from,to] = sources[Math.max(0,Math.min(2,howStep-1))];
    const v = reduced.matches ? i/9 : (time/1750+i/8)%1;
    dot.position.copy(groups[from].position).lerp(groups[to].position,v);
    dot.position.y += .26 + Math.sin(v*Math.PI)*.62;
  });
}
box(lobby,9,.30,7.3,0,-.19,0,floorMat);
const floorGrid = new THREE.GridHelper(7.2,12,0x768477,0x919c87);
floorGrid.scale.x=1.24;
floorGrid.position.y=-.036;
lobby.add(floorGrid);
box(lobby,9,.10,7.3,0,-.39,0,deep);
const back=-3.56;
box(lobby,9,.23,.23,0,.12,back,frameMat);
box(lobby,9,.32,.25,0,2.85,back,pale);
box(lobby,1.7,2.75,.21,-3.6,1.43,back,pale);
box(lobby,.87,2.75,.21,4.06,1.43,back,pale);
for(let i=0;i<5;i++) {
  const x=-2.73+i*1.47;
  box(lobby,.10,2.72,.19,x,1.43,back,frameMat);
  if(i<4) box(lobby,1.37,2.40,.06,x+.735,1.5,back,mat(0x64a6a0,{transparent:true,opacity:.38,depthWrite:false}));
}
box(lobby,6,.105,.25,.24,1.48,back,frameMat);
box(lobby,.2,2.86,2.65,-4.41,1.43,-2.21,pale);
lettering(lobby,'急 救 站',1.36,.32,-3.6,2.58,-3.43,{background:'#235044',horizontal:false});
const cabinet = new THREE.Group(); cabinet.position.set(-3.57,1.68,-3.34); lobby.add(cabinet);
box(cabinet,1.02,.94,.34,0,0,0,mat(0xc33f28)); box(cabinet,.82,.74,.06,0,0,.19,cream);
lettering(cabinet,'AED',.69,.37,0,0,.23,{background:'#f6e9ce',color:'#88291f',horizontal:false});
cabinet.userData.campus='cabinet';
tile(lobby,2.02,.12,.64,.10,2.65,.50,-2.66,wood);
box(lobby,2,.57,.11,2.65,.8,-2.95,wood);
for(const x of [1.83,3.47]) box(lobby,.13,.49,.49,x,.24,-2.65,frameMat);
const pot=mat(0x9f6647), leaf=mat(0x326b4e);
for (const [x,z] of [[3.84,-2.27],[-3.66,2.43]]) {
  cylinder(lobby,.27,.21,.49,x,.23,z,pot);
  rod(lobby,[x,.39,z],[x,1.09,z],.032,wood);
  for(let i=0;i<6;i++) {
    const phi=i*2.4;
    oval(lobby,x+Math.cos(phi)*.24,.66+i*.08,z+Math.sin(phi)*.24,.25,.11,.16,leaf).rotation.y=-phi;
  }
}
tile(lobby,3.58,.052,4.68,.19,0,-.009,.44,mat(0x789782));
const patient=new THREE.Group();
patient.userData.campus='patient';
lobby.add(patient);
oval(patient,0,.26,-1.36,.31,.24,.32,skin);
oval(patient,0,.29,-1.50,.318,.237,.232,hair);
for(const x of [-.16,.16]) oval(patient,x,.473,-1.34,.066,.008,.012,hair);
oval(patient,0,.50,-1.25,.059,.037,.072,skin);
oval(patient,0,.27,-1.006,.17,.15,.22,skin);
const chest=oval(patient,0,.29,-.40,.60,.27,.73,skin);
oval(patient,0,.26,.25,.51,.22,.53,skin);
oval(patient,0,.22,.57,.52,.22,.40,pants);
for(const sign of [-1,1]) {
  rod(patient,[sign*.51,.28,-.78],[sign*.82,.19,-.21],.15,skin);
  rod(patient,[sign*.82,.19,-.21],[sign*.95,.14,.39],.115,skin);
  oval(patient,sign*.97,.14,.5,.113,.077,.19,skin);
  rod(patient,[sign*.27,.24,.55],[sign*.34,.16,1.44],.212,pants);
  rod(patient,[sign*.34,.16,1.44],[sign*.40,.115,2.04],.146,pants);
  oval(patient,sign*.40,.12,2.17,.162,.105,.24,deep);
}
const padPositions=[[-.29,.533,-.73],[.43,.477,-.035]];
const patientPads=padPositions.map(([x,y,z],i)=>{
  const item=electrode(patient,x,y,z,i===0?'R':'L',i===0?.31:-.33);
  item.scale.setScalar(.53);
  item.rotation.z=i===0?.15:-.44;
  item.userData.campus='pad'+i;
  return item;
});
const padMarkers=padPositions.map(([x,y,z],i)=>{
  const point=cylinder(patient,.20,.20,.035,x,y+.04,z,mat(i===0?0x43cfec:0xe0a741,{emissive:i===0?0x279dbe:0xae6406,emissiveIntensity:.8}));
  point.userData.campus='pad'+i;
  return point;
});
const fieldAED=new THREE.Group();
fieldAED.position.set(1.56,.12,-1.04);
fieldAED.rotation.y=-.15;
fieldAED.userData.campus='aed';
lobby.add(fieldAED);
tile(fieldAED,1.0,.24,.73,.13,0,0,0,shell);
tile(fieldAED,.81,.06,.55,.085,0,.145,0,cream);
const shockButtonMaterial=mat(0xa97728,{emissive:0xffb021,emissiveIntensity:0});
cylinder(fieldAED,.083,.083,.063,.30,.18,0,shockButtonMaterial);
const fieldScreen=lettering(fieldAED,'AED',.4,.19,-.12,.185,-.05);
const patientWires=padPositions.map(([x,y,z],i)=>cable(lobby,[[1.22,.22,-.95],[.94,.13,-1.05-i*.14],[x+.17,y+.13,z-.21],[x,y+.04,z]],.018,deep));
const rescuer=new THREE.Group();
rescuer.userData.campus='helper';
lobby.add(rescuer);
const torso=oval(rescuer,0,.95,0,.27,.39,.32,clothes);
const helperHead=oval(rescuer,0,1.42,0,.225,.249,.217,skin);
const helperHair=oval(rescuer,.025,1.53,0,.211,.168,.225,hair);
const helperNose=oval(rescuer,-.19,1.4,0,.092,.06,.064,skin);
const armSegments=[], hands=[];
for(const sign of [-1,1]) {
  rod(rescuer,[.04,.7,sign*.18],[-.18,.26,sign*.25],.15,pants);
  rod(rescuer,[-.18,.26,sign*.25],[.44,.13,sign*.24],.12,pants);
  oval(rescuer,.46,.14,sign*.24,.20,.11,.135,deep);
  armSegments.push([cylinder(rescuer,.09,.09,1,0,0,0,clothes),cylinder(rescuer,.077,.077,1,0,0,0,skin)]);
  hands.push(oval(rescuer,0,0,0,.10,.062,.078,skin));
}
const pulse=mesh(lobby,new THREE.TorusGeometry(.34,.018,8,36),new THREE.MeshBasicMaterial({color:0xffd56b,transparent:true,opacity:0}),0,.56,-.37);
pulse.rotation.x=-Math.PI/2;
function positionLobby(time) {
  const active = (practiceStep >= 4 && practiceStep <= 6) || practiceStep===11;
  const beat = active && !reduced.matches ? (1-Math.cos((time-practiceStart)*Math.PI*2*110/60000))/2 : 0;
  const clear=practiceStep>=7&&practiceStep<=10;
  rescuer.position.set(clear ? 2.28 : 1.21,0,-.36);
  torso.rotation.z=active ? -.56 : -.11;
  const lean=active ? -.35 : -.03;
  torso.position.set(lean*.5,.97-beat*.13,0);
  helperHead.position.set(lean,1.43-beat*.13,0);
  helperHair.position.set(lean+.025,1.54-beat*.13,0);
  helperNose.position.set(lean-.19,1.41-beat*.13,0);
  armSegments.forEach(([upper,lower],i)=>{
    const sign=i===0?-1:1;
    const start=[lean*.72,1.10-beat*.13,sign*.21];
    const end=active?[-1.20,.58-beat*.105,sign*.051]:[-.26,.43,sign*.36];
    const elbow=active?[-.62,.87-beat*.115,sign*.12]:[-.22,.71,sign*.39];
    rod(rescuer,start,elbow,.09,clothes,upper);
    rod(rescuer,elbow,end,.077,skin,lower);
    hands[i].position.set(...end);
  });
  chest.scale.y=.27-beat*.055;
  fieldAED.visible=practiceStep>=4;
  fieldScreen.visible=practiceStep>=5;
  patientPads.forEach((item,i)=>{
    item.visible=padSet.has(i);
    patientWires[i].visible=item.visible;
    padMarkers[i].visible=practiceStep===5&&!item.visible;
  });
  shockButtonMaterial.emissiveIntensity=practiceStep===9 ? 2.7 : 0;
  const shock=caseId==='vf'&&practiceStep===10 ? Math.max(0,1-(time-practiceStart)/850) : 0;
  pulse.visible=shock>0&&!reduced.matches;
  pulse.scale.setScalar(1+(1-shock)*2.3);
  pulse.material.opacity=shock*.8;
}
function drawWave(time) {
  const element=$('wave'), width=element.clientWidth, height=element.clientHeight, ratio=Math.min(devicePixelRatio,2);
  if (!width||!height) return;
  if(element.width!==Math.round(width*ratio)||element.height!==Math.round(height*ratio)){
    element.width=Math.round(width*ratio); element.height=Math.round(height*ratio);
  }
  const ctx=element.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.strokeStyle='#335b4d';
  ctx.lineWidth=1;
  ctx.beginPath();
  for(let x=0;x<width;x+=17){ctx.moveTo(x,0);ctx.lineTo(x,height);}
  for(let y=1;y<height;y+=15){ctx.moveTo(0,y);ctx.lineTo(width,y);}
  ctx.stroke();
  const rhythm=$('rhythm').value, scroll=reduced.matches?0:time*.035;
  ctx.beginPath();
  ctx.strokeStyle='#a5fa9b';
  ctx.lineWidth=2;
  for(let x=0;x<=width;x++){
    const n=(x+scroll)*.12;
    let signal=0;
    if(howStep===3) signal=25*Math.sin(n*2)*Math.exp(-Math.pow((x-width*.55)/11,2));
    else if(howStep<4){
      if(rhythm==='vf') signal=(Math.sin(n)*10+Math.sin(n*1.69)*10+Math.sin(n*2.57)*4)*(1+.25*Math.sin(n*.24));
      if(rhythm==='vt') signal=20*Math.sin(n*1.55)+5*Math.sin(n*3.1);
    }
    const y=height/2-signal;
    if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.stroke();
  const label = howStep===3 ? '去顫脈衝示意｜非心律波形' : howStep===4 ? '依設備指示恢復 CPR｜波形顯示暫停' : '示意波形｜無診斷用途';
  if ($('waveLabel').textContent!==label) $('waveLabel').textContent=label;
  const amount=howStep===2?Math.round(100*Math.min(1,(time-howStart)/2250)):0;
  if ($('energy').style.width!==amount+'%') {
    $('energy').style.width=amount+'%';
    $('energyLabel').textContent='概念充電量 '+amount+'%';
  }
}
let yaw=.51, pitch=.48, distance=15, targetY=1.8;
function resetView(top=false){
  yaw=top?0:mode==='practice'? .38:.49;
  pitch=top?1.48:mode==='practice'?.70:mode==='quiz'?.56:.43;
  const aspect=view.clientWidth/Math.max(1,view.clientHeight);
  const narrow=Math.max(1,1.32/aspect);
  distance=(mode==='practice'?14.1:mode==='quiz'?10.5:12.7)*narrow;
  targetY=mode==='practice'?.64:mode==='quiz'?.63:1.88;
}
const constrain=(v,low,high)=>Math.min(high,Math.max(low,v));
function zoom(factor){distance=constrain(distance*factor,4,34);}
$('home').onclick=()=>resetView();
$('topView').onclick=()=>resetView(true);
$('zoomIn').onclick=()=>zoom(.84);
$('zoomOut').onclick=()=>zoom(1.19);
const ray = new THREE.Raycaster();
function select3D(clientX,clientY) {
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2),camera);
  const roots=mode==='practice'?[patient,rescuer,fieldAED,cabinet]:groups;
  const hits=ray.intersectObjects(roots.filter(item=>item.visible),true);
  for(const hit of hits) {
    let object=hit.object;
    let hidden=false;
    while(object) {
      if (!object.visible) {hidden=true; break;}
      object=object.parent;
    }
    if(hidden) continue;
    object=hit.object;
    while(object && object.userData.part===undefined && !object.userData.campus) object=object.parent;
    if(!object) continue;
    if(mode==='parts') { choosePart(object.userData.part); return; }
    if(mode==='practice'){
      const item=object.userData.campus;
      if(item.startsWith('pad')&&practiceStep===5) placePad(Number(item.at(-1)));
      if(item==='patient'&&practiceStep===0) setPractice(1);
      if(item==='aed'&&practiceStep===4) setPractice(5);
      if(item==='aed'&&practiceStep===9) {setPractice(10);cue(680,.25);}
      if(item==='helper') {
        const msg=practiceStep===1?'我來打 119，請另一位同學取 AED。':practiceStep>=7&&practiceStep<=10?'我已退開，請依 AED 的指示操作。':'我會依指示協助；分析與電擊時會退開。';
        feedback(msg); say(msg);
      }
      if(item==='cabinet') feedback('AED 設置箱。請指派旁人取機，施救者留在患者身邊。');
      return;
    }
  }
}
const touches=new Map();
let movement=0;
const span=()=>{const [a,b]=touches.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  if(!touches.size) movement=0;
  else movement=20;
  touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  const previous=touches.get(event.pointerId);
  if(!previous)return;
  const priorSpan=span();
  const dx=event.clientX-previous.x,dy=event.clientY-previous.y;
  touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
  movement+=Math.hypot(dx,dy);
  if(touches.size===1){
    yaw-=dx*.009;
    pitch=constrain(pitch+dy*.009,.07,1.53);
  } else if(priorSpan>0&&span()>0) zoom(priorSpan/span());
});
canvas.addEventListener('pointerup',event=>{
  if(renderer&&touches.size===1&&touches.has(event.pointerId)&&movement<8)select3D(event.clientX,event.clientY);
  touches.delete(event.pointerId);
});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>touches.delete(event.pointerId));
canvas.addEventListener('wheel',event=>{event.preventDefault();zoom(Math.exp(constrain(event.deltaY,-240,240)*.0015));},{passive:false});
canvas.addEventListener('keydown',event=>{
  const actions={ArrowLeft:()=>yaw+=.14,ArrowRight:()=>yaw-=.14,ArrowUp:()=>pitch=constrain(pitch+.12,.07,1.53),ArrowDown:()=>pitch=constrain(pitch-.12,.07,1.53),'+':()=>zoom(.88),'=':()=>zoom(.88),'-':()=>zoom(1.14),Home:()=>resetView()};
  if(actions[event.key]){event.preventDefault();actions[event.key]();}
});
const markerPosition = new THREE.Vector3();
function placeMarkers() {
  if(mode!=='parts')return;
  const ratio=Number($('split').value);
  groups.forEach((group,i)=>{
    markerPosition.set(...markerOffsets[i]).applyMatrix4(group.matrixWorld).project(camera);
    const x=(markerPosition.x+1)*.5*view.clientWidth,y=(1-markerPosition.y)*.5*view.clientHeight;
    markers[i].hidden=(ratio<40&&i>0&&i<5)||x<20||x>view.clientWidth-20||y<23||y>view.clientHeight-26||markerPosition.z>1;
    markers[i].style.left=x+'px'; markers[i].style.top=y+'px';
  });
}
let lastTime=performance.now(), lastSize='';
function resize(){
  const width=view.clientWidth,height=view.clientHeight;
  const size=width+'×'+height;
  if(size===lastSize||!width||!height)return;
  const oldAspect=camera.aspect;
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  renderer?.setSize(width,height,false);
  if(!lastSize||Math.abs(camera.aspect-oldAspect)>.18)resetView();
  lastSize=size;
}
new ResizeObserver(resize).observe(view);
// 效能：分頁隱藏或 3D 區塊捲出畫面時暫停渲染
let viewVisible = true;
if ('IntersectionObserver' in window) new IntersectionObserver(e => { viewVisible = e[0].isIntersecting; }).observe(view);
function frame(time) {
  if (document.hidden || (!viewVisible && mode !== 'how')) { lastTime = time; requestAnimationFrame(frame); return; }
  const delta=Math.min(.05,(time-lastTime)/1000);
  lastTime=time;
  if(mode==='how')drawWave(time);
  if(renderer){
    showroom.visible=mode!=='practice'; lobby.visible=mode==='practice';
    if(lobby.visible)positionLobby(time);else positionModel(time,delta);
    const arm=distance*Math.cos(pitch);
    camera.position.set(arm*Math.sin(yaw),targetY+distance*Math.sin(pitch),arm*Math.cos(yaw));
    camera.lookAt(0,targetY,0);
    renderer.render(world,camera);
    placeMarkers();
  }
  requestAnimationFrame(frame);
}
choosePart(0,false);
setHow(0,false);
setPractice(0,false);
buildQuiz();
save();
resetView();
if(!renderer) $('spots').hidden=true;
requestAnimationFrame(frame);
