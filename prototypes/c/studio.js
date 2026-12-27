// Original vector scenery. The camera frames 600 × 400, with overscan on each side.
const studio = (() => {
  const repeat = (n, draw) => Array.from({length: n}, (_, i) => draw(i)).join('');
  const place = (id, x, y, scale = 1) =>
    `<use href="#${id}" transform="translate(${x} ${y}) scale(${scale})"/>`;
  const sky = (a,b,c) => `<defs><linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="${a}"/><stop offset=".58" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
    </linearGradient></defs><rect x="-500" y="-75" width="1600" height="465" fill="url(#sky)"/>`;
  const clouds = `<path id="cloud" d="M-120 0q1-25 34-22c-2-29 34-35 47-24 13-65 104-53 104 3 26-11 45 4 47 20q26-3 31 23Z"/>`;
  const jet = `<g id="jet" stroke="#131b3d" stroke-width="4" stroke-linejoin="round">
      <path d="M-125-9l-30-63 35 1 57 60 18 2-36-40 20 1 87 40" fill="#f3f6ff"/>
      <path d="M-145-52l-7-15h29l13 15" stroke="none" fill="#fa4649"/>
      <path fill="#fffdf3" d="M-165-8Q72-22 115-10l20 9 44 14-50-1-30-3H-123Z"/>
      <path d="M-137 1H121l17 7-42-2h-212" fill="#a2c6ec" stroke="none"/>
      <path d="M99-10l16 2 10 5h-20Z" fill="#151a40" stroke-width="2"/>
      <path stroke-dasharray="2 7" d="M-103-4H83"/>
      <path d="M33 1C-35 5-57 60-124 64l33-52-43-6Z" fill="#eaf7ff"/>
      <path d="M-79 19l-16 29 24-9 13-21" fill="#7998cf"/>
    </g>`;

  function dog(i) {
    const [coat,ear] = [['#edaa66','#864135'],['#fff3da','#a9512d'],['#8d7376','#544056'],['#f5c99c','#c0754b']][i];
    return `<g id="dog${i}" stroke="#201935" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="27" rx="26" ry="27" fill="${coat}"/>
      <path d="M-22 26q23 10 44 0" stroke="${i%2?'#ff5361':'#28c4c6'}" stroke-width="7"/>
      <path d="M-35-5C-34-49 34-49 35-5Q41 29 0 29T-35-5" fill="${coat}"/>
      ${[-1,1].map(s=>`<g transform="scale(${s} 1)">
        <path d="M17-29C27-42 51-20 48 4Q40 23 30 1Z" fill="${ear}"/>
        <ellipse cx="15" cy="-6" rx="5" ry="7" fill="#201935" stroke="none"/>
        <circle cx="14" cy="-8" r="1.7" fill="white" stroke="none"/>
        <ellipse cx="23" cy="41" rx="12" ry="10" fill="${coat}"/>
      </g>`).join('')}
      <ellipse cy="11" rx="20" ry="14" fill="#fff3dc" stroke="none"/>
      <path d="M-7 11v9q7 13 14 0v-9" fill="#fd797a" stroke-width="3"/>
      <path d="M-7 3q7-3 14 0Q0 15-7 3" fill="#241a32"/>
      <path d="M-12 11q6 6 12-2 6 8 12 2" fill="none" stroke-width="3"/>
    </g>`;
  }

  function skyline(base, color, windows, step, seed) {
    return repeat(36, i => {
      const x = (i-8)*step;
      const h = 30 + (i*71 + seed*33) % 110;
      return `<g transform="translate(${x} ${base-h})">
        <path fill="${color}" d="M0 0h${step+1}v${h}H0ZM8 0v-10h18V0Z"/>
        ${i%5===1 ? '<path stroke="#302962" stroke-width="4" d="M17 0v-38"/><circle cx="17" cy="-38" r="3" fill="#ff6374"/>':''}
        ${repeat(Math.floor(h/16), j=>`<path d="M5 ${j*16+8}h${step-8}" stroke="${windows}" opacity="${(j*13+i*47)%10/11}" stroke-width="5" stroke-dasharray="6 5"/>`)}
      </g>`;
    });
  }

  function storm() {
    return sky('#201944','#5042b4','#ff83b3') + `
      <defs>
        <radialGradient id="aura"><stop stop-color="#ffe79b"/><stop offset=".34" stop-color="#ff9be8" stop-opacity=".6"/><stop offset="1" stop-color="#b079ff" stop-opacity="0"/></radialGradient>
        <path id="fork" d="M181 40l-73 115 56-10-66 125 110-154-59 13 62-89Z"/>
        <pattern id="rain" width="129" height="129" patternUnits="userSpaceOnUse">
          <path stroke="#bcecff" stroke-linecap="round" stroke-width="2" d="M33 5l-10 21m47 21-4 9m41-27-4 9m-6 44-13 27M40 95l-6 13M13 57l-6 13"/>
        </pattern>
      </defs>
      <ellipse cx="150" cy="143" rx="228" ry="208" fill="url(#aura)"/>
      <g fill="#8160ce">${place('cloud',0,168,1.1)}${place('cloud',587,143,1.45)}${place('cloud',-172,137,2)}</g>
      <g fill="#433795">${place('cloud',-28,180,1.1)}${place('cloud',589,159,1.42)}</g>
      ${skyline(346,'#654292','#ffafc8',42,1)}
      <g class="bolt prop">
        <path d="M146 118l-56 29-8 39-66 38 59-46 6-37ZM156 162l39 26-2 21 29 30-35-25-3-21Z" fill="#fff6c1"/>
        <use href="#fork" fill="#fff" stroke="#ffa94d" stroke-width="14" opacity=".34"/>
        <use href="#fork" fill="#ffffec" stroke="#ffe62a" stroke-width="6" stroke-linejoin="round"/>
      </g>
      <g transform="rotate(180 300 44)" fill="#342869" stroke="#9868d1" stroke-width="7">
        ${place('cloud',10,0,1.7)}${place('cloud',260,18,1.25)}${place('cloud',464,8,1.05)}${place('cloud',644,-17,2)}
      </g>
      <path fill="#252054" d="M-500-200H960V82H630Q570 190 489 87Q393 135 320 58Q255 124 184 64Q130 109 88 64Q-14 186-100 87h-400Z"/>
      ${skyline(384,'#25245b','#ffd979',53,2)}
      <path fill="#171943" d="M-500 370H950V700H-500z"/>
      <path stroke="#9396ed" stroke-width="4" d="M-500 377h1520M-500 387h1520"/>
      <rect x="-360" y="-250" width="1400" height="980" fill="url(#rain)" class="rain" opacity=".52"/>`;
  }

  function park(live) {
    return sky('#378de5','#8ee5ee','#fff5b9') + `
      <circle cx="113" cy="108" r="80" fill="#fff7a4"/>
      <g fill="#f5fffb">${place('cloud',12,162,1.1)}${place('cloud',560,125,1.45)}</g>
      <path fill="#6abe90" d="M-400 340Q0 110 340 234Q620 118 920 300V480H-400Z"/>
      <path fill="#38a47d" d="M-400 194Q60 288 160 249T540 228L940 180V510H-400Z"/>
      ${repeat(15,i=>`<circle cx="${i*85-250}" cy="${232+(i*29)%65}" r="77" fill="#177a6d"/><circle cx="${i*85-250}" cy="${248+(i*29)%65}" r="75" fill="#245261"/>`)}
      <path stroke="#865042" stroke-width="33" d="M-400 286H980"/>
      ${repeat(26,i=>`<path d="M${i*53-350} 440v-171l22-22 22 22v171" fill="#e5a56e" stroke="#a9574c" stroke-width="4"/>`)}
      <path fill="#afe164" d="M-400 333Q50 293 300 328T990 322V660H-400Z"/>
      ${live?'':puppies(5)}`;
  }

  function puppies(count) {
    const spots=[[86,276,1.22],[506,304,1.12],[171,325,1],[-20,310,1.4],[605,277,1.5]];
    return repeat(count,i=>{
      const [x,y,s]=spots[i] || [(i*97)%594,242-(i-5)*10,.96];
      return `<g class="prop" transform="translate(${x} ${y}) scale(${s})"><g class="hop" style="animation-delay:-${i*.3}s">${place('dog'+i%4,0,0)}</g></g>`;
    });
  }

  function runway() {
    return sky('#4152af','#ff947c','#ffe88a') + `
      <circle cx="486" cy="183" r="91" fill="#fff2b0"/>
      <g fill="#ffd6a5">${place('cloud',-36,173,1)}${place('cloud',562,224,1.3)}</g>
      <path d="M-200 315L76 239 174 266 420 233 500 248 730 181 970 360H-200Z" fill="#a25984"/>
      <g fill="#393765" stroke="#21254d" stroke-width="5">
        <path d="M-500 281H870V370H-500ZM90 310V200h38v110"/>
        <path d="M62 164h93l-14 39H75Z" fill="#70c8e0"/>
        <path d="M109 164v-55m21 55v-28M57 168h104v-11H57Zm34 0 6 35m30-35-6 35"/>
        <circle cx="109" cy="110" r="6" fill="#ff5351"/>
      </g>
      <path stroke="#ffca95" stroke-width="9" stroke-dasharray="18 7" d="M-400 302H900"/>
      <path fill="#665578" d="M-400 345H900V600H-400Z"/>
      <path stroke="#ffc28e" stroke-width="10" stroke-dasharray="64 43" d="M-400 367H900"/>
      <g class="prop" transform="translate(155 100) rotate(-13) scale(.8)"><g class="cruise">
        <path d="M-142-7h-660M-145 5h-800" stroke="#fff4dd" stroke-width="5" opacity=".65"/>
        ${place('jet',0,0)}
      </g></g>`;
  }
  function eyes(mood) {
    return [-1,1].map(side=>`<g transform="translate(${side*47} -6)">
      <g class="blink">
        ${mood==='joy' ? '<path d="M-26 5q23-43 52 0" fill="none" stroke-width="10"/>' :
          `<ellipse rx="34" ry="40" fill="#fffff8" stroke-width="6"/>
          <g class="pupil">
            <ellipse cx="-8" cy="2" rx="${mood==='shock'?7:17}" ry="${mood==='shock'?10:24}" fill="#151329" stroke="none"/>
            <circle cx="-13" cy="-8" r="${mood==='shock'?0:6}" fill="white" stroke="none"/>
          </g>`}
      </g>
      <path d="M-16 -57q16 -12 31 -6" transform="rotate(${side*(mood==='shock'?24:10)} 0 -60)" fill="none" stroke-width="8"/>
    </g>`).join('');
  }

  function cat(mood, soot) {
    const mouth = mood==='joy' ?
      '<path d="M-22 41q22 48 44 0Z" fill="#ed5063"/>' :
      mood==='shock' ? '<ellipse cy="50" rx="13" ry="16" fill="#29182d"/>' :
      '<path d="M-21 39q13 10 21-4 9 14 21 4" fill="none"/>';
    return `<g stroke="#19162f" stroke-linecap="round" stroke-linejoin="round" stroke-width="7">
      <!-- Oilskin jacket, turned-up collar and zipper -->
      <path fill="#f59012" d="M-83 82C-155 44-154 123-103 145Q-152 172-139 295H150Q160 192 109 141C159 84 127 50 83 77Z"/>
      <path fill="#ffcc18" d="M-79 85Q-134 69-131 103L-86 145Q-128 158-121 269H138Q140 178 96 151L122 103Q121 81 80 96Z" stroke="none"/>
      <path d="M-83 84Q10 178 96 81L83 143 1 173-89 127Z" fill="#de621d"/>
      <path d="M-135 97Q-98 144-7 153L-41 179-87 148M130 94Q104 144-7 153L33 183 103 144" fill="#ffdd30"/>
      <path d="M-7 155V280M-25 168v112M80 167q22 18 21 77" stroke-width="6" fill="none"/>
      <path d="M-17 172v31" stroke="#fcf5dd" stroke-width="10"/>
      <path d="M56 178v37" stroke="#2b2132" stroke-width="5"/><circle cx="56" cy="215" r="7" fill="#fcf5dd" stroke-width="4"/>
      <g class="head">
        <path fill="${soot?'#645673':'#ff8b28'}" d="M-114-14Q-129-80-112-139Q-100-155-47-94Q-24-101-9-98L-15-112Q2-112 14-99L23-110 32-96 56-90Q106-152 120-132Q138-78 119-8L132 9 120 11 133 36 114 37C97 118-94 114-117 40L-136 37-123 15-138 12Z"/>
        <path d="M-102-116Q-108-81-99-57L-69-82ZM105-112Q110-83 103-53L76-82Z" fill="#ff9388" stroke-width="5"/>
        <path d="M-37-91l15 28q8 6 8-7l-4-25M-3-93l9 35q4 9 9 0l6-36M33-91l-6 28q0 12 9 1l12-25M-111-35l25 13-27 4M-113-5l26 7-25 10M117-34L90-20l24 2M117-5L89 4l29 8" fill="#bf4725" stroke="none"/>
        <path d="M-113 32Q-64 39-39 17Q0-8 39 17Q74 37 112 31C94 112-94 110-113 32" stroke="none" fill="${soot?'#ab91a1':'#fff4cf'}"/>
        <path d="M-105 36l-49-9m52 25-42 14m249-31 45-10m-48 24 48 12" fill="none" stroke-width="5"/>
        <path d="M-90 24l16 5m145 0 16-6" stroke="#fc6960" stroke-width="10"/>
        ${eyes(mood)}
        <path d="M-10 24q10-6 20 0L0 34Z" fill="#56263d" stroke-width="6"/>
        ${mouth}
        ${soot ? '<g class="smoke" fill="#e1def7" stroke="none"><circle cx="9" cy="-124" r="12"/><circle cx="2" cy="-145" r="17"/><circle cx="16" cy="-161" r="18"/></g>' :
          '<path d="M97-52Q74-21 98-21Q117-23 97-52Z" fill="#8de5ff" stroke-width="4"/>'}
      </g>
      <g class="mic">
        <path d="M-157 106L-131 97-85 225-109 234Z" fill="#47436f"/>
        <g transform="translate(-152 94) rotate(-19)">
          <circle r="41" fill="#393960"/>
          <path d="M-36 4Q-4 32 37 4Q26 34 3 35Q-30 36-36 4" stroke="none" fill="#252041"/>
          <path d="M-26-10q6-15 25-17" stroke="#7975aa" fill="none"/>
          <rect x="-35" y="23" width="70" height="52" rx="7" fill="#335bff"/>
          <path fill="#fff" stroke="none" d="M-22 65l9-33h12l10 18 4-18h11l-9 33H4L-6 46-11 65Z"/>
        </g>
        <path d="M-134 148q-52 30 3 58l31-5q26-8 14-35-16-29-48-18Z" fill="#fff4cc"/>
        <path d="M-143 158q12-1 16 11m-23 6q14 1 15 11" fill="none" stroke-width="5"/>
      </g>
    </g>`;
  }

  function impact(index, level) {
    if(index===0) return `<g class="strike"><use href="#fork" transform="translate(121 -276) scale(2.2 1.65)" fill="#ffffb6" stroke="#ffca3f" stroke-width="5"/></g>
      <g class="sparks">${repeat(level===1?6:14,i=>`<path transform="rotate(${i*360/14} 354 211)" d="M348 57l16-34-18 6 11-27" fill="none" stroke="#fff876" stroke-width="6"/>`)}</g>`;
    if(index===1) return repeat(24,i=>{
      const row = Math.floor(i/8);
      const x = 38+(i%8)*75+(i*17)%9-4, y = 278+row*48+(i*11)%15-7;
      return `<g transform="translate(${x} ${y}) rotate(${(i*19)%31-15})">
        <g class="drop" style="--delay:${i*43}ms">${place('dog'+(i+row)%4,0,0,.81+row*.085)}</g></g>`;
    });
    return `<g class="flyby" transform="translate(300 147) rotate(-10)">${place('jet',0,0,2.4)}</g>`;
  }

  // At the recap a stowaway from story two joins Miso on camera.
  function frame(index, live, level, recap) {
    const mood = recap?'joy':live?['shock','joy','shock'][index]:'ready';
    const scenery = [storm,park,runway][index];
    return `<svg viewBox="0 0 600 400" xmlns="http://www.w3.org/2000/svg">
      <defs>${clouds}${jet}${repeat(4,dog)}</defs>
      ${scenery(live)}
      <g id="extras"></g>
      <g transform="translate(352 201)">
        <g class="reporter ${live?['zap','buried','whoosh'][index]:''}">
          <g class="breathing">${cat(mood,live && index===0)}</g>
        </g>
      </g>
      ${live?impact(index,level):''}
      ${recap?place('dog1',468,305,1.8):''}
    </svg>`;
  }
  function icon(i) {
    const symbol = [
      '<path d="M22 1 7 22h10l-4 17 20-24H22l6-14Z" fill="#ffda38" stroke="#ffac29" stroke-width="1.5" stroke-linejoin="round"/>',
      '<defs>'+dog(1).replace('dog1','puppyIcon')+'</defs>'+place('puppyIcon',20,18,.4),
      '<g transform="translate(20 20) rotate(-25) scale(.115)">'+jet.replace('id="jet"','')+'</g>'
    ][i];
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${symbol}</svg>`;
  }
  // Preview the scale of the estimate without spawning thousands of objects.
  function preview(index,value) {
    const extras=document.getElementById('extras');
    const count=Math.min(14,Number(value));
    extras.parentElement.classList.toggle('estimating',value!=='');
    if (!value) {
      extras.innerHTML='';
    } else if(index===1) {
      extras.innerHTML=puppies(count);
    } else if(index===0) {
      extras.innerHTML=repeat(Math.min(count,9),i=>{
        const x=[0,432,-74,311,130,80,360,235,510][i];
        const scale=i===0?1:.42+(i%4)*.1;
        return `<g transform="translate(${x} ${i?63:0}) scale(${scale})">
          <use href="#fork" class="bolt" fill="#fffccb" stroke="#ffdc39" stroke-width="5" style="animation-delay:-${i*.44}s"/>
        </g>`;
      });
    } else {
      extras.innerHTML=repeat(count,i=>{
        const x=i===0?132:((i*221)%590);
        const y=i===0?116:32+((i*67)%221);
        return `<g transform="translate(${x} ${y}) rotate(-13) scale(${i ? .29 : .71})">
          <g class="cruise" style="animation-delay:-${i*.8}s">${place('jet',0,0)}</g>
        </g>`;
      });
    }
  }
  return {frame,icon,preview};
})();
