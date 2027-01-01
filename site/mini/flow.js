// Kleine rekenhulpjes voor beelden die met de gok meegroeien.

// Zonder beweging (dt = 0) staat alles meteen op zijn plek.
export const glide = (dt, speed=7) => dt ? 1-Math.exp(-dt*speed) : 1;

// Tot `exact` klopt het aantal precies. Daarna groeit het steeds langzamer door, tot hooguit `most`.
export function tamed(n, exact, most) {
  if (n <= exact) return n;
  const over = n-exact, room = most-exact;
  return exact+room*over/(over+room);
}

// Rond maat `mid` groeit de omgeving een beetje mee: het ding lijkt dan minder snel te groot of te klein. Veel kleiner of veel groter klopt het weer precies.
export function gently(size, mid, soft=.3) {
  const x = Math.log(size/mid);
  return size*Math.exp(-soft*x*Math.exp(-((x/2)**4)));
}
