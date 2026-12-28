// Licht, materiaal, achtergrond en schaduw voor de eigen werelden. Zelfde sfeer als de kleine modellen in mini/.
import * as THREE from 'three';

/* Mat, met glans per punt (aGloss 0..1) voor ogen, lak en glas. extra: stukje code dat de punten beweegt. */
export function matte(options = {}, extra) {
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.76, ...options });
  m.onBeforeCompile = sh => {
    if (extra) Object.assign(sh.uniforms, extra.uniforms);
    sh.vertexShader = 'attribute float aGloss;\nvarying float vGloss;\n' + (extra?.head || '') + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (extra?.normal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;\n' + (extra?.body || ''));
    sh.fragmentShader = 'varying float vGloss;\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .24, vGloss);');
  };
  m.customProgramCacheKey = () => 'matte' + (extra?.key || '');
  return m;
}

// Warm hoofdlicht, zachte lucht en een koel randlicht van achteren.
export function daylight(scene, { sky = '#f4f9ff', ground = '#7b8dbc', key = 2.85, warm = '#fff4de', rim = '#a1dcff', edge = 2.35, from = [-4, 9, 7] } = {}) {
  scene.add(new THREE.HemisphereLight(sky, ground, 1.5));
  const sun = new THREE.DirectionalLight(warm, key), back = new THREE.DirectionalLight(rim, edge);
  sun.position.set(...from);
  back.position.set(6, 4, -6);
  scene.add(sun, back);
  return { sun, back };
}

const quad = 'varying vec2 uv2; void main(){ uv2 = position.xy*.5+.5; gl_Position = vec4(position.xy,1.,1.); }';
const grain = 'float grain(vec2 p){ return (fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }';

/* Achtergrond in de kleur van de pagina, met een lichtkring achter het onderwerp. */
export function halo(stage, scene, bg, glow, strength = .42) {
  const u = { paper:{ value:new THREE.Color(bg) }, glow:{ value:new THREE.Color(glow) }, mid:{ value:new THREE.Vector4(.5, .5, 1, 1) }, power:{ value:strength } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest:false, depthWrite:false, uniforms:u, vertexShader:quad,
    fragmentShader:`varying vec2 uv2; uniform vec3 paper, glow; uniform vec4 mid; uniform float power; ${grain}
      void main(){
        float d = length((uv2 - mid.xy) * mid.zw), k = pow(clamp(1. - d, 0., 1.), 1.6);
        gl_FragColor = vec4(paper + glow * k * power, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += grain(gl_FragCoord.xy);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -10;
  m.onBeforeRender = () => {
    const { rect:r, W, H } = stage, size = Math.max(r.h * .78, Math.min(r.w, r.h) * .8);
    u.mid.value.set((r.x + r.w / 2) / W, 1 - (r.y + r.h * .52) / H, W / size, H / size);
  };
  scene.background = new THREE.Color(bg);
  scene.userData.paper = c => { u.paper.value.set(c); scene.background.set(c); scene.fog?.color.set(c); };
  scene.add(m);
  return u;
}

/* Lucht van onder naar boven. stops: [hoogte 0..1, kleur], sun: plek en kleur van een gloed. */
export function sky(scene, stops, sun = null) {
  const u = { c:{ value:stops.map(s => new THREE.Color(s[1])) }, h:{ value:stops.map(s => s[0]) },
    sun:{ value:new THREE.Vector4(...(sun?.at || [.5, .5]), sun?.size || 1, sun?.power || 0) }, tint:{ value:new THREE.Color(sun?.color || '#fff') }, aspect:{ value:1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest:false, depthWrite:false, uniforms:u, vertexShader:quad,
    fragmentShader:`varying vec2 uv2; uniform vec3 c[${stops.length}]; uniform float h[${stops.length}]; uniform vec4 sun; uniform vec3 tint; uniform float aspect; ${grain}
      void main(){
        vec3 q = c[0];
        ${stops.slice(1).map((_, i) => `q = mix(q, c[${i+1}], smoothstep(h[${i}], h[${i+1}], uv2.y));`).join('\n')}
        float d = length((uv2 - sun.xy) * vec2(aspect, 1.)) / sun.z;
        q += tint * sun.w * (exp(-d * 5.) + .35 * exp(-d * 1.7));
        gl_FragColor = vec4(q, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += grain(gl_FragCoord.xy);
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -10;
  m.onBeforeRender = r => { const s = r.domElement; u.aspect.value = s.width / s.height; };
  scene.add(m);
  return u;
}

// Zachte vlek op de grond. Eén plaatje voor alles, geen echte schaduwberekening.
let spot;
export function blotTexture() {
  if (spot) return spot;
  const c = document.createElement('canvas'), n = c.width = c.height = 128, x = c.getContext('2d');
  const g = x.createRadialGradient(n/2, n/2, 0, n/2, n/2, n/2);
  for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(Math.cos(i / 10 * Math.PI) * .5 + .5) ** 1.15})`);
  x.fillStyle = g;
  x.fillRect(0, 0, n, n);
  return spot = new THREE.CanvasTexture(c);
}
export const blotMaterial = (color = '#1b1030', opacity = .34) => new THREE.MeshBasicMaterial({
  map:blotTexture(), color, opacity, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2,
});
export const blotGeo = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
export function blot(parent, w, d, color, opacity, y = .02) {
  const m = new THREE.Mesh(blotGeo(), blotMaterial(color, opacity));
  m.scale.set(w, 1, d);
  m.position.y = y;
  m.renderOrder = 1;
  parent.add(m);
  return m;
}
