import * as THREE from 'three';

// Een bord dat de dagen van je gok telt. Zo zie je dat het om dagen gaat.
export const board=()=>{
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=640; c.height=400;
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  let shown;
  return { map,show(n) {
    const text=n?n.toLocaleString('en-US',{ useGrouping:'always' }):'?'; if (text===shown) return; shown=text;
    x.fillStyle='#fff7e6'; x.fillRect(0,0,640,400); x.fillStyle='#d4562f'; x.fillRect(0,0,640,128);
    x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#fff7e6'; x.font='78px "Archivo Black",sans-serif'; x.fillText('DAY',320,70);
    x.fillStyle='#1b2a5c'; let size=210; do { x.font=size+'px "Archivo Black",sans-serif'; size-=8; } while (x.measureText(text).width>570);
    x.fillText(text,320,272); map.needsUpdate=true;
  } };
};
