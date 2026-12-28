import { racePoint, shuffled } from './rules.js';

export const themes = {
  all: [],
  nature: ['mountain', 'cat', 'globe', 'heart', 'bee'],
  science: ['atom', 'phone', 'planet', 'math', 'tower', 'car'],
  culture: ['time', 'book', 'music', 'art', 'film', 'pillar'],
  sport: ['ball', 'pixels'],
};

export function course(pool, theme) {
  const keys = themes[theme] || [];
  const levels = ['easy', 'intermediate', 'hard', 'extremely-hard'];
  return shuffled(pool)
    .filter(p => !keys.length || p.items.some(it => keys.includes(it.art)))
    .sort((a,b) => levels.indexOf(a.level) - levels.indexOf(b.level))
    .map(p => p.id);
}

export function startMatch(pool, options, now = Date.now()) {
  const ids = course(pool, options.theme);
  return {
    ...options, id:String(now), queue:options.type === 'live' ? ids.slice(0, options.rounds) : ids,
    entries:[], points:0, run:0, streak:0, until:now + options.duration * 1000,
  };
}

export function addEntry(state, puzzle, result, expired = false) {
  if (state.pending || state.queue[state.entries.length] !== puzzle.id) return false;
  const exact = puzzle.items.map(it => it.truth);
  const point = expired ? 0 : state.type === 'live' ? result.score : +racePoint(result.guesses, exact, state.tolerance);
  state.points += point;
  state.run = point ? state.run + 1 : 0;
  state.streak = Math.max(state.run, state.streak);
  state.entries.push({ id:puzzle.id, guesses:result.guesses, score:result.score, expired, point });
  state.pending = true;
  delete state.draft;
  return true;
}

export function advance(state, now = Date.now()) {
  if (!state.pending || state.entries.length >= state.queue.length) return false;
  state.pending = false;
  if (state.type === 'live') state.until = now + state.duration * 1000;
  return true;
}

// Alleen voor de duidelijk gemarkeerde lokale demokamers. Geen spelers van buiten.
export const samplePlayers = ['Nova','Pip','Lou'];
export function demoRank(state, you) {
  const rivals = samplePlayers.slice(0,state.rivals).map((name,i) => ({
    name, sample:true,
    points:state.entries.reduce((n,_,j) => n + (state.type === 'live'
      ? 50 + ((i + 1) * 13 + j * 17) % 46
      : Number((j + i) % 3 !== 0)),0),
  }));
  return [{ name:you, points:state.points }, ...rivals].sort((a,b) => b.points - a.points);
}
