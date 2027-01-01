// Onderdelen van een beeld, één voor één te maken (zie slow.js): typen gaat door terwijl het volgende beeld klaargezet wordt.
import { slow } from '../slow.js';

/* makers: { naam: functie, generator of een eerder onderdeel uit slow() }. all() geeft alles af, all.pieces zijn de losse hapjes voor gently. */
export function portions(makers) {
  const made=Object.entries(makers).map(([name,make])=>[name,slow(function*(){ if (make.step) { while (!make.step()) yield; } const r=make(); return typeof r?.next==='function'?yield* r:r; })]);
  let value; const all=()=>value??=Object.fromEntries(made.map(([name,f])=>[name,f()]));
  all.pieces=made.map(([,f])=>f); return all;
}
// Rondom de oorsprong, maar fijner aan de kant van de kijker (hoek 0 = +z).
export const facing=(t,k)=>t-k*Math.sin(t);
/* De schaduw tekent alleen wat in het schaduwvlak valt: part() geeft hoeveel hoekpunten of exemplaren er meedoen. */
export function shadowPart(mesh, part) {
  const g=mesh.geometry; let count;
  if (mesh.isInstancedMesh) { mesh.onBeforeShadow=()=>{ count=mesh.count; mesh.count=Math.min(count,part()); }; mesh.onAfterShadow=()=>{ mesh.count=count; }; }
  else { mesh.onBeforeShadow=()=>{ const [from,n]=part(); g.setDrawRange(from,n); }; mesh.onAfterShadow=()=>g.setDrawRange(0,g.userData.main??Infinity); }
}
