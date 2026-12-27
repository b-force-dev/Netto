const stories = [
  {
    title: 'Storm watch', unit: 'flashes', answer: 44,
    question: 'How many <em>lightning flashes</em> happen on Earth every second?',
    fact: 'Around 44 flashes every second worldwide. That’s about 2,640 in just one minute.',
    jokes: ['Just one? It found me.', 'I think I can smell my eyebrows.', 'That explains my new hairdo.', 'Is my tail still on fire?'],
    quips: ['I should’ve been a radio host.', 'Anyone else smell toast?', 'My umbrella just resigned.']
  },
  {
    title: 'Puppy patrol', unit: 'puppies', answer: 24,
    question: 'How many <em>puppies</em> were in the largest litter ever?',
    fact: 'All 24 puppies were born to one mother in 2004. Her name was Tia, a Neapolitan mastiff.',
    jokes: ['One puppy? Tell that to the other 23!', 'Send help. And 24 tiny leashes.', 'Who sent a cat to cover this?', 'I’m going to need a bigger lap.'],
    quips: ['I was promised kittens.', 'Stop licking the microphone!', 'Who’s a good… oh, all of you.']
  },
  {
    title: 'Supersonic', unit: 'aircraft', answer: 20,
    question: 'How many <em>Concorde aircraft</em> were ever built?',
    fact: 'Of the 20 built, 14 entered commercial service. British Airways and Air France flew seven each.',
    jokes: ['One would’ve been loud enough.', 'I can hear colours now.', 'My whiskers just broke the sound barrier.', 'Did you order an air force?'],
    quips: ['Testing, testing… can you hear me?', 'I left my earplugs at home.', 'Is that my ride?']
  }
];
const $ = id => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const fmt = n => n.toLocaleString('en-US');
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const guesses = ['', '', ''];
let page = 0, mode = 'edit', overwrite = false, replay = false, tipTimer, quip = 0;
let audio, gain;
const sound = $('sound');
function note(from,to,length,delay=0,wave='sine',volume=.1) {
  if (!audio || sound.getAttribute('aria-pressed')==='false') return;
  const start = audio.currentTime+delay;
  const oscillator = audio.createOscillator(), envelope = audio.createGain();
  oscillator.type=wave;
  oscillator.frequency.setValueAtTime(from,start);
  oscillator.frequency.exponentialRampToValueAtTime(to,start+length);
  envelope.gain.setValueAtTime(.0001,start);
  envelope.gain.linearRampToValueAtTime(volume,start+.012);
  envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
  oscillator.connect(envelope).connect(gain);
  oscillator.start(start);
  oscillator.stop(start+length+.02);
}
sound.onclick = () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return say('Sound is unavailable.');
  if (!audio) {
    audio = new Audio();
    gain = audio.createGain();
    gain.connect(audio.destination);
  }
  audio.resume();
  const on = sound.getAttribute('aria-pressed')==='false';
  sound.setAttribute('aria-pressed',String(on));
  gain.gain.value=on?1:0;
  note(450,900,.25);
};
function soundtrack() {
  if (mode==='recap') {
    [392,494,587,784].forEach((f,i)=>note(f,f,.4,i*.1,'triangle',.2));
  } else if (mode==='live') {
    if (page===0) {
      note(1200,55,.28,0,'sawtooth',.06);
      note(150,29,1,.1,'triangle',.32);
    } else if (page===1) {
      for (let i=0;i<8;i++) note(280+i*47,670+i*70,.18,i*.135,'triangle',.15);
    } else {
      note(150,1100,.75,0,'sawtooth',.035);
      note(600,60,.93,.35,'triangle',.13);
    }
  } else note(332,545,.16);
}
function say(text, duration=2450) {
  clearTimeout(tipTimer);
  $('bubble').textContent = text;
  $('bubble').hidden = !text;
  if(text && duration) tipTimer=setTimeout(()=>say(''),duration);
}
$('miso').onclick = () => {
  const lines=mode==='recap'?['Can we keep him?', 'Back to you, studio!']:stories[page].quips;
  say(lines[quip++%lines.length]);
  note(540,950,.15);
  note(640,350,.17,.1);
  if (!motion.matches) $('art').querySelector('.head').animate(
    [{transform:'translateY(0)'},{transform:'translateY(-13px)'},{transform:'translateY(0)'}],{duration:280});
};
$('help').onclick=()=>$('instructions').parentElement.showModal();

const keys=['1','2','3','4','5','6','7','8','9','Clear','0','Backspace'];
for(const key of keys) {
  const button = document.createElement('button');
  button.dataset.key=key;
  button.setAttribute('aria-label',key);
  button.innerHTML=key==='Backspace'?'<svg viewBox="0 0 24 24"><path d="M10 5h11v14H10l-7-7zM12 9l6 6m0-6-6 6"/></svg>':key;
  button.onclick=()=>type(key);
  $('pad').append(button);
}
const cells=stories.map(({unit},i)=>{
  if(i) $('equation').insertAdjacentHTML('beforeend',`<b>${i===1?'−':'='}</b>`);
  const btn=document.createElement('button');
  btn.innerHTML=studio.icon(i)+'<strong></strong><small>'+unit+'</small>';
  btn.onclick=()=>{
    if(mode==='recap'){
      replay=true;
      mode='live';
    }
    if(mode==='edit'||replay) change(i);
  };
  $('equation').append(btn);
  return btn;
});

function update() {
  if(mode==='edit')studio.preview(page,guesses[page]);
  cells.forEach((cell,i)=>{
    const editing=mode==='edit';
    const current=i===page && mode!=='recap';
    const revealed=replay||mode==='recap'||(mode==='live' && i<=page);
    const value=revealed?String(stories[i].answer):editing?guesses[i]:'';
    cell.disabled=mode==='live'&&!replay;
    cell.classList.toggle('selected',current);
    cell.classList.toggle('filled',revealed);
    cell.classList.toggle('long',value.length>3);
    const action=editing?'Estimate ':cell.disabled?'':'Replay ';
    cell.setAttribute('aria-label',action+stories[i].unit+' '+(value||'unknown'));
    cell.setAttribute('aria-current',String(current));
    cell.querySelector('strong').textContent=value||(editing&&current?'_':'?');
  });
  const button=$('next');
  if(mode==='edit'){
    const ready=guesses.every(Boolean);
    button.innerHTML=ready?'<i></i> Go live': 'Next story '+arrow;
    button.classList.toggle('ready',ready);
    button.setAttribute('aria-disabled',String(!guesses[page]));
  } else {
    button.classList.remove('ready');
    button.setAttribute('aria-disabled','false');
    button.innerHTML=mode==='recap'?'Play again '+arrow:(replay?'Back to recap':page===2?'Wrap up':'Next report')+' '+arrow;
  }
}
function difference(i) {
  const diff=Number(guesses[i])-stories[i].answer;
  return diff===0?'Spot on!':fmt(Math.abs(diff))+(diff>0?' too high':' too low');
}
function recap() {
  const exact=stories.filter((s,i)=>s.answer===Number(guesses[i])).length;
  const balanced=guesses[0]-guesses[1]===Number(guesses[2]);
  $('intro').innerHTML=`<h1>${exact===3?'Perfect broadcast!':'That’s a wrap!'}</h1>`;
  $('copy').innerHTML=`<div class="summary">${stories.map(({unit},i)=>`
    <div><span>${unit}<small>You guessed ${fmt(Number(guesses[i]))}</small></span><b>${difference(i)}</b></div>`).join('')}</div>
    <p>${balanced?'Your numbers fit the equation!':'Your guesses didn’t balance.'} Tap a number to replay its story.</p>`;
}
function render() {
  const editing=mode==='edit', live=mode==='live', summary=mode==='recap';
  const story=stories[page], guessed=Number(guesses[page]);
  const level=guessed===1?0:guessed<story.answer*.65?1:guessed>story.answer*1.5?3:2;
  let reaction=story.jokes[level];
  if(guessed===story.answer) {
    reaction=['You called it! I still got zapped.','Exactly! Did you count the tails?', 'Perfect landing!'][page];
  } else if(level===3) {
    reaction=fmt(guessed)+'? '+reaction;
  }
  document.body.dataset.mode=mode;
  $('screen').dataset.level=level;
  $('screen').classList.toggle('litter',live && page===1);
  $('art').innerHTML=studio.frame(page,live,level,summary);
  $('part').textContent=summary?'NN':`0${page+1} / 03`;
  $('headline').textContent=summary?'Signing off':story.title;
  $('signal').textContent=editing?'Miso cam':summary?'Off air':replay?'Replay':'Live';
  $('pad').hidden=!editing;
  $('copy').hidden=editing;
  say('');
  quip=0;
  if (summary) {
    recap();
  } else if (editing) {
    $('intro').innerHTML='<h1>'+story.question+'</h1>';
  } else {
    $('intro').innerHTML=`<h1><em>${story.answer}</em> ${story.unit}${page===0?' per second':''}!</h1>`;
    $('copy').innerHTML=`<div class="verdict"><span>Your guess <strong>${fmt(guessed)}</strong></span><b>${difference(page)}</b></div>
      <p>${story.fact}</p><blockquote><b>Miso</b> “${reaction}”</blockquote>`;
  }
  update();
}
function change(i) {
  page=i;
  overwrite=Boolean(guesses[i]);
  render();
  soundtrack();
}
function type(key) {
  if(mode!=='edit')return;
  let value=guesses[page];
  if(key==='Clear'||key==='Delete')value='';
  else if(key==='Backspace')value=value.slice(0,-1);
  else if(/^\d$/.test(key)){
    if(overwrite)value='';
    if(value.length>=6)return say('Six digits is my limit!');
    value=String(Number(value+key));
  } else return;
  overwrite=false;
  guesses[page]=value;
  update();
  note(390+Number(value.slice(-1))*38,610,.09);
  if(guesses.every(Boolean) && guesses[0]-guesses[1]===Number(guesses[2])) {
    say('The numbers fit! Roll tape!');
    note(760,960,.16,.09);
  }
  else if(Number(value)>=1000) say(['I can feel my fur buzzing.', 'That’s a LOT of dog food.', 'Where would we park them?'][page]);
  else if(value==='1') say(['One tiny zap?', 'A litter of one?', 'Just the one?'][page],1200);
  else say('');
  if(!motion.matches) {
    const head=$('art').querySelector('.head');
    head.animate([{transform:'rotate(-3deg)'},{transform:'rotate(0)'}],{duration:180});
  }
}
function advance() {
  if(mode==='edit') {
    if(!guesses[page])return say('Type your estimate first!');
    if(guesses.every(Boolean)){
      mode='live';
      change(0);
    } else {
      const next=[1,2].map(n=>(page+n)%3).find(i=>!guesses[i]);
      change(next);
    }
  } else if (mode==='live') {
    if(replay||page===2){
      replay=false;
      mode='recap';
      change(2);
    }else change(page+1);
  } else {
    guesses.fill('');
    mode='edit';
    change(0);
  }
}
$('next').onclick=advance;
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog').open||e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.key==='Enter'){
    if(e.target.matches('button:focus-visible') && !e.target.closest('#pad'))return;
    if(!e.repeat)advance();
  }else if(mode==='edit' && ['ArrowLeft','ArrowRight'].includes(e.key)) {
    change((page+(e.key==='ArrowRight'?1:2))%3);
  }else if(mode==='edit' && (/^\d$/.test(e.key)||['Delete','Backspace'].includes(e.key))) {
    type(e.key);
  }else return;
  e.preventDefault();
});
render();
