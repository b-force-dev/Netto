// Nevel telt vanaf het onderwerp. In een smalle strook staat de camera veel verder weg; zonder dit verdwijnt het onderwerp in de mist.
export function retreat(scene, normal) { // normal: de afstand van de camera in een gewoon beeld
  const fog=scene.fog, before=scene.onBeforeRender, { near,far,density }=fog;
  scene.onBeforeRender=function (r,s,cam,...rest) {
    before.call(this,r,s,cam,...rest);
    const d=Math.max(normal,cam.position.length());
    if (fog.isFogExp2) fog.density=(fog.thick??density)*normal/d; // thick: voor een beeld dat zelf de dikte regelt
    else { fog.near=near+d-normal; fog.far=far+d-normal; }
  };
}
