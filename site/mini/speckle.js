// Ruis uit een klein plaatje. De videokaart leest één punt, in plaats van vier of acht hoeken uit te rekenen bij elk beeldpunt.
// Dezelfde vloeiende korrel, maar veel lichter, en de shader is sneller klaar.
import * as THREE from 'three';

const N = 256, D = 32;
const grains = n => { const a = new Uint8Array(n); let s = 9301; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; a[i] = s >>> 7; } return a; };
const ready = t => { t.format = THREE.RedFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
// Dezelfde som als de formule in de shaders, dus rond nul liggen plassen en wolken waar ze altijd lagen.
const f = Math.fround, part = x => f(x - Math.floor(x));
const sums = {
  storm:[123.34, 456.21, (x, y) => { const d = f(x * (x + 45.32) + y * (y + 45.32)); return part(f(f(x + d) * f(y + d))); }],
  garden:[.1031, .1030, (x, y) => { const d = f(x * (y + 33.33) + y * (x + 33.33)), p = f(x + d), q = f(y + d); return part(f(f(f(p + q) * p) * 7)); }],
};
function lattice([kx, ky, sum]) {
  const a = new Uint8Array(N * N), half = N / 2, at = (i, k) => part(f((i < half ? i : i - N) * f(k)));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { a[j * N + i] = sum(at(i, kx), at(j, ky)) * 255 + .5; }
  return a;
}
const flat = {}; let deep;
// Geef deze mee als uniforms.
export const speckles = (kind = 'storm') => ({ value:flat[kind] ??= ready(new THREE.DataTexture(lattice(sums[kind]), N, N)) });
export const speckles3 = () => { if (!deep) { deep = ready(new THREE.Data3DTexture(grains(D ** 3), D, D, D)); deep.wrapR = THREE.RepeatWrapping; } return { value:deep }; };
// speck(vec2) en speck3(vec3) geven 0..1, met één heel getal per korrel.
export const SPECK = `uniform sampler2D speckles; float speck(vec2 p){ vec2 i=floor(p), f=p-i; return textureLod(speckles,(i+.5+f*f*(3.-2.*f))/${N}.,0.).r; }\n`;
// Zachte schaduw met minder metingen dan de zeventien van three.js. rough: de metingen draaien per beeldpunt, alleen goed voor vacht.
export const lean = (glsl, rough) => glsl.replace('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \((?:(?!shadow = )[\s\S])*?\) \* \( 1\.0 \/ 17\.0 \);/, rough
  ? `float turn=6.283*fract(52.983*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); vec2 o=vec2(cos(turn),sin(turn))*texelSize*shadowRadius, c=shadowCoord.xy;
    shadow=.25*(texture2DCompare(shadowMap,c+o,shadowCoord.z)+texture2DCompare(shadowMap,c-o,shadowCoord.z)+texture2DCompare(shadowMap,c+vec2(-o.y,o.x)*.5,shadowCoord.z)+texture2DCompare(shadowMap,c-vec2(-o.y,o.x)*.5,shadowCoord.z));`
  : `vec2 o=texelSize*shadowRadius, c=shadowCoord.xy; shadow=.2*(texture2DCompare(shadowMap,c,shadowCoord.z)+texture2DCompare(shadowMap,c+o*vec2(.9,.3),shadowCoord.z)+texture2DCompare(shadowMap,c-o*vec2(.9,.3),shadowCoord.z)+texture2DCompare(shadowMap,c+o*vec2(-.3,.9),shadowCoord.z)+texture2DCompare(shadowMap,c-o*vec2(-.3,.9),shadowCoord.z));`));
export const SPECK3 = `uniform highp sampler3D speckles3; float speck3(vec3 p){ vec3 i=floor(p), f=p-i; return textureLod(speckles3,(i+.5+f*f*(3.-2.*f))/${D}.,0.).r; }\n`;
