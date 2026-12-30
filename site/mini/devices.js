import * as THREE from 'three';
import { blot } from '../studio.js';
import { tau } from './kit.js';
import { distanceRows } from './counted.js';

function screen(parent,kit,w,h,x,y,z,width=512,height=512) {
  const panel=document.createElement('canvas');
  panel.width=width;panel.height=height;
  const map=new THREE.CanvasTexture(panel);map.colorSpace=THREE.SRGBColorSpace;
  const face=kit.mesh(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}),x,y,z);
  return {x:panel.getContext('2d'),face,set:()=>{map.needsUpdate=true;}};
}

// Deze raket is een eigen motief. Iedere rij heeft de hoogte van precies één pixel.
function sprite(g,kit) {
  const {x,set}=screen(g,kit,3.542,2.973,0,.129,.924,640,544);
  return n=>{
    x.fillStyle='#181942';x.fillRect(0,0,640,544);
    for(let i=0;i<34;i++){
      const u=(i*163)%640,v=(i*277)%544;
      x.fillStyle=i%2?'#8a79dc':'#fcf3c7';x.fillRect(u,v,4,4);
    }
    const rows=Math.min(472,n||472),step=Math.min(67,472/rows);
    const cols=2*Math.ceil(rows*.34)+1,px=step>.95?Math.max(.49,step-.9):step;
    for(let j=0;j<rows;j++){
      const h=(j+.5)/rows;
      const y=272+(j-rows*.5)*step;
      if(n){
        x.fillStyle=j%5===4?'#ffe075':'#5894ff';
        x.fillRect(47,y+step*.059,j%5===4?33:18,Math.max(1,step*.8));
      }
      const half=h<.211?h*.77:.162+.042*Math.sin((h-.213)*5.711);
      for(let k=0;k<cols;k++){
        const u=(k-(cols-1)/2)/rows;
        let color;
        if(h<.809&&Math.abs(u)<half)color=h<.21||h>.715?'#ff6654':u>.062?'#a1c9ea':'#fcf8df';
        if(h>.497&&h<.801&&Math.abs(u)>.143&&Math.abs(u)<(h-.336)*.72)color='#f55649';
        if(h>=.8&&Math.abs(u)<(.994-h)*.716)color=Math.abs(u)<(.985-h)*.368?'#fff092':'#ff922d';
        const r=Math.hypot(u,h-.422);
        if(r<.121)color=r<.082?'#2adcdf':'#37488f';
        if(!color&&k===(cols-1)/2)color=j===0?'#ff7667':'#ffc635';
        if(!color)continue;
        x.fillStyle=color;
        x.fillRect(337+(k-cols*.5)*step,y,px,px);
      }
    }
    set();
  };
}

function arcade(root,kit) {
  const {group,box,ball,rod,disc,plate,solid}=kit;
  const body=group(root),cab=group(body);
  const dark='#1a1936',violet='#673bb7',pink='#ec4681',yellow='#ffc340',sky='#46dacc';
  box(cab,dark,0,-.116,0,4.087,5.882,1.817,.199);
  box(cab,violet,0,2.474,.365,4.268,.942,2.176,.121);
  box(cab,dark,0,2.478,1.459,3.808,.694,.066,.081);
  for(const s of [-1,1]){
    const panel=plate(cab,violet,[[-1.064,-3.014],[1.031,-3.014],[1.631,-1.815],[1.627,-1.42],[1.112,-1.149],[1.111,1.792],[1.454,2.181],[1.458,2.976],[-1.064,2.981]],.136,.069);
    panel.position.x=s*2.087;panel.rotation.y=-Math.PI/2;
    box(cab,pink,s*2.094,.181,1.156,.169,3.464,.071,.032);
    for(let j=0;j<3;j++){
      box(cab,[pink,yellow,sky][j],s*2.219,-.224+j*.365,.084,.034,.193,1.834).rotation.x=.473;
      box(cab,[sky,yellow,pink][j],s*(1.343-j*.339),2.479,1.513,.193,.431,.022,.021).rotation.z=-.466;
    }
  }
  const spark=Array.from({length:10},(_,i)=>{const a=i*tau/10,r=i%2?.169:.327;return [Math.sin(a)*r,Math.cos(a)*r];});
  plate(cab,yellow,spark,.039,.023).position.set(0,2.465,1.558);
  box(cab,pink,0,-1.753,1.167,4.261,.363,1.455,.073);
  box(cab,dark,0,-1.536,1.163,4.147,.084,1.359,.054);
  box(cab,'#4e3197',0,-2.433,1.124,3.987,1.019,.387,.059);
  box(cab,dark,0,-2.412,1.367,1.072,.74,.203,.079);
  for(const s of [-1,1]){
    box(cab,'#bcafc6',s*.239,-2.397,1.482,.278,.519,.031,.062);
    box(cab,dark,s*.239,-2.397,1.512,.062,.357,.031);
  }
  for(const [x,z,c] of [[.431,1.534,pink],[.971,1.493,yellow],[1.437,1.248,sky]]){
    disc(cab,dark,x,-1.434,z,.238,.091);
    disc(cab,c,x,-1.366,z,.193,.133);
  }
  disc(cab,sky,-1.247,-1.427,1.447,.421,.104);
  disc(cab,dark,-1.247,-1.357,1.447,.351,.135);
  rod(cab,'#acb8d7',[-1.247,-1.328,1.447],[-1.389,-.783,1.477],.073);
  ball(cab,'#ff334d',-1.389,-.771,1.482,.299);
  solid(cab);
  const draw=sprite(body,kit);
  blot(root,3.621,2.231,'#16183a',.507,-3.187);
  return {
    height:8.871,width:7.981,dir:[3.11,2.058,10],halo:'#f693df',set:draw,
    update(t){body.rotation.y=.07*Math.sin(.53*t);},
  };
}

function pencil(parent,kit) {
  const {group,disc,box,solid}=kit;
  const g=group(parent,2.369,-.438,.643);
  g.rotation.z=-.466;
  disc(g,'#f9b222',0,.174,0,.209,3.717,.209,6);
  box(g,'#ffec93',-.094,.173,.16,.036,3.719,.044);
  disc(g,'#e7be8c',0,-1.972,0,.043,.639,.209,6);
  disc(g,'#233047',0,-2.337,0,.007,.219,.075,6);
  disc(g,'#e26066',0,2.42,0,.203,.345,.202);
  disc(g,'#c7d7e9',0,2.154,0,.227,.303);
  for(const y of [2.068,2.211])disc(g,'#8092b9',0,y,0,.23,.041);
  return solid(g);
}

// Iedere minuut krijgt een streep langs de rand. De bovenste streep is het begin van de klok.
function minuteMarks(parent,kit) {
  const scale=kit.group(parent,0,0,.154);
  const marks=kit.batch(scale,new THREE.BoxGeometry(1,1,1),'#ffffff',720);
  const distant=kit.group(scale);
  const surface=new THREE.RingGeometry(1.909,2.724,144,1);
  const uv=surface.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(i%145)/144,i<145?0:1);
  const extra=distanceRows(distant,kit,x=>{x.fillStyle='#ffde71';x.fillRect(14,8,66,80);},{surface,circular:true});
  return n=>{
    distant.visible=n>720;
    marks.mesh.visible=!distant.visible;
    if(distant.visible)return extra(n,14.126,.863,120,.672);
    const rows=Math.max(1,Math.ceil(n/60));
    marks.update(n,(o,i)=>{
      const row=Math.floor(i/60),r=2.081+row*.742/rows;
      const a=i/60*tau,major=i%5===0;
      o.position.set(r*Math.sin(a),r*Math.cos(a),0);
      o.rotation.z=-a;
      o.scale.set(major?.122:.084,Math.min(major?.326:.236,.544/rows),.097);
      return major?'#ff8b38':row%2?'#ffdf67':'#fffbdd';
    });
  };
}

function smile(root,kit) {
  const {group,ball,rod,disc,ring,curve,solid}=kit;
  const sheet=group(root,-.299,.079,.01),body=group(sheet);
  const navy='#2d2040',sun='#ffce31',orange='#f09822';
  const face=(c,z,r,d)=>disc(body,c,0,0,z,r,d,r,72).rotation.x=Math.PI/2;
  face('#131f48',-.234,2.798,.38);
  face('#29396c',-.015,2.78,.179);
  ring(body,'#8894b7',0,0,.065,2.763,.044);
  face(orange,.152,1.861,.157);face(sun,.241,1.846,.169);
  ring(body,'#ffe161',0,0,.312,1.791,.051);
  for(const s of [-1,1]){
    const x=s*.631;
    curve(body,navy,[[x-.241,.276,.357],[x-.155,.473,.354],[x,.559,.36],[x+.173,.478,.358],[x+.245,.274,.357]],.076);
    ball(body,'#ff9251',s*.945,-.177,.351,.246,.129,.034);
    ball(body,navy,s*.877,-.397,.354,.091,.092,.075);
  }
  curve(body,navy,[[-.875,-.398,.352],[-.572,-.719,.355],[0,-.897,.356],[.572,-.719,.355],[.875,-.398,.352]],.089);
  rod(body,'#91a7c7',[0,2.759,-.148],[0,2.986,-.148],.122);
  disc(body,'#ff5938',0,3.013,-.148,.306,.174);
  solid(body);
  const stroke=minuteMarks(sheet,kit);
  const pen=pencil(root,kit);
  return {
    height:7.497,width:8.489,dir:[1.751,1.651,10],halo:'#fff4a8',
    set:stroke,
    update(t){pen.position.y=-.438+.077*Math.sin(t*1.41);sheet.rotation.y=.041+.105*Math.sin(t*.52);},
  };
}

function message(parent,kit){
  const {x,set,face}=screen(parent,kit,2.717,2.067,0,1.097,.664,576,432);
  const many=kit.group(parent,0,1.097,.678);
  const lines=distanceRows(many,kit,x=>{
    x.font='bold 92px monospace';x.textAlign='center';x.textBaseline='middle';
    x.fillStyle='#284838';x.fillText('A',48,49);
  });
  return n=>{
    many.visible=n>420;
    face.visible=!many.visible;
    if(many.visible)return lines(n,2.617,1.957,29,.709);
    x.fillStyle='#c2df93';x.fillRect(0,0,576,432);
    x.strokeStyle='#385337';x.lineWidth=16;
    x.fillStyle='#304f39';
    if(n===0){
      x.strokeRect(139,113,298,206);
      x.beginPath();x.moveTo(143,123);x.lineTo(288,235);x.lineTo(433,123);x.stroke();
      for(const s of [-1,1]){
        x.beginPath();x.moveTo(288+144*s,316);x.lineTo(288+39*s,207);x.stroke();
      }
    }else{
      const cols=Math.min(n,Math.ceil(Math.sqrt(n*1.94))),rows=Math.ceil(n/cols);
      const size=Math.min(152,547/cols,401/rows*.716);
      x.font='bold '+(size*1.405)+'px monospace';
      x.textBaseline='middle';x.textAlign='center';
      for(let i=0;i<n;i++){
        const a=i%cols,b=Math.floor(i/cols);
        x.fillText('Netto!'[i%6],288+(a-(cols-1)/2)*size,213+(b-(rows-1)/2)*size/.716);
      }
    }
    set();
  };
}

function phone(root,kit,item) {
  const {group,box,disc,solid,sign}=kit;
  const mobile=group(root),body=group(mobile);
  const ink='#192445',metal='#adbed1',dark='#131930';
  box(body,dark,0,0,-.083,3.561,6.519,1.146,.529);
  box(body,ink,0,.018,.065,3.588,6.472,1.176,.511);
  box(body,metal,0,.198,.407,3.331,5.846,.555,.267);
  box(body,ink,0,1.121,.571,3.193,2.737,.295,.206);
  box(body,'#2c402f',0,1.093,.736,2.863,2.221,.105,.061);
  box(body,'#b3d58f',0,1.093,.784,2.752,2.097,.035,.041);
  for(let i=0;i<3;i++)box(body,dark,0,2.677+i*.101,.692,.927,.063,.071,.032);
  for(const s of [-1,1]){
    const keys=box(body,ink,1.066*s,-.684,.694,.816,.522,.184,.146);
    keys.rotation.z=s*.094;
    // Op het startscherm staan er rekentekens op de toetsen: + en −, en onderaan × en ÷.
    if(item.signs)sign(body,s<0?'#64eea1':'#ff5647',s<0?'+':'−',1.066*s,-.684,.793,.28,.056).rotation.z=s*.094;
    else box(body,s<0?'#64eea1':'#ff5647',1.066*s,-.684,.793,.461,.089,.056,.031).rotation.z=s*.094;
  }
  for(const [color,r,z] of [[dark,.496,.741],[metal,.396,.828],[ink,.251,.896]])disc(body,color,0,-.672,z,r,.141).rotation.x=Math.PI/2;
  box(body,'#566886',0,-1.995,.636,3.036,1.921,.222,.174);
  solid(body);
  const keypad=group(mobile);
  for(let i=0;i<12;i++){
    const u=(i%3-1)*.924,v=-1.372-.423*Math.floor(i/3);
    box(keypad,'#dfe5ec',u,v,.793,.784,.353,.152,.108);
    const {x,set}=screen(mobile,kit,.245,.242,u,v,.874,48,48);
    x.fillStyle='#dfe5ec';x.fillRect(0,0,48,48);
    x.fillStyle=dark;x.font='bold 41px Arial';x.textBaseline='middle';x.textAlign='center';
    x.fillText((item.signs?'123456789×0÷':'123456789*0#')[i],24,26);set();
  }
  solid(keypad);
  const image=group(mobile,0,0,.149);
  const write=message(image,kit);
  blot(root,2.895,1.534,'#122c43',.492,-3.518);
  return {
    height:8.117,width:6.472,dir:[2.784,1.118,10],halo:'#88ffaa',
    set:write,
    update(t){mobile.rotation.set(-.033,.109*Math.sin(t*.521),-.075);mobile.position.y=.091*Math.sin(t*1.029);},
  };
}

export default [arcade,smile,phone];
