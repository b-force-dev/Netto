// Kleine rekenhulpjes voor beelden die met de gok meegroeien.

// Zonder beweging (dt = 0) staat alles meteen op zijn plek.
export const glide = (dt, speed=7) => dt ? 1-Math.exp(-dt*speed) : 1;

// Tot `exact` klopt het aantal precies. Daarna groeit het steeds langzamer door, tot hooguit `most`.
export function tamed(n, exact, most) {
  if (n <= exact) return n;
  const over = n-exact, room = most-exact;
  return exact+room*over/(over+room);
}
