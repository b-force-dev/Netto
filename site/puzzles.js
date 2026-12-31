// Een puzzel is data. Vragen, antwoorden, feiten en bronnen komen uit data/netto_puzzels_definitief.js.
// De eerste tekening en de 3D-wereld delen hun achtergrond.
export const worldColours = {
  rate:'earth', litter:'pups', fleet:'jets', dogs:'dogs', flight:'flight', tower:'indigo',
  'time-elephant':'zoo', 'time-flyer':'lagoon', 'time-paper':'sky',
  relay:'relay', fetch:'earth', stack:'stack',
};

// world = hoe je het getal ziet gebeuren; fix = beeld bij kloppend maken; finale = de dingen doen de som
export const PUZZLES = [
  {
    id: 1, hint: 0, op: '−', fix: 'tray', finale: 'fetch', things: { total: 'bolt', first: 'puppy', second: 'jet' },
    items: [
      { world: 'rate', name: 'Flashes', lab: 'per second', q: 'How many lightning flashes happen on Earth every second?', truth: 44, u: 'flashes', one: 'flash', is: 'lightning flashes every second', fact: 'That is 2,640 every minute.', src: 'https://en.wikipedia.org/wiki/Lightning' },
      { world: 'litter', name: 'Puppies', lab: 'in one litter', q: 'How many puppies were in the largest litter ever?', truth: 24, u: 'puppies', one: 'puppy', is: 'puppies in one litter', fact: 'All born to Tia, a Neapolitan mastiff, in 2004.', src: 'https://www.guinnessworldrecords.com/world-records/largest-litter-dog' },
      { world: 'fleet', name: 'Concordes', lab: 'ever built', q: 'How many Concorde aircraft were ever built?', truth: 20, u: 'aircraft', is: 'Concordes ever built', fact: '14 entered commercial service.', src: 'https://simpleflying.com/concorde-flew-supersonic-27-years-only-20-ever-built/' },
    ],
    beats: { a: '44 flashes', b: 'Each puppy takes one flash', lift: '20 flashes are left', done: '44 − 24 = 20' },
  },
  {
    id: 13, hint: 0, op: '×', fix: 'stack', finale: 'stack', gap: ' m',
    items: [
      { world: 'dogs', name: 'Titanic dogs', lab: 'survived', q: 'How many dogs survived the sinking of the Titanic?', truth: 3, u: 'dogs', one: 'dog', is: 'dogs survived the Titanic', fact: 'All were small and stayed in cabins with their owners.', src: 'https://www.akc.org/expert-advice/news/remembering-dogs-titanic/' },
      { world: 'flight', name: 'First flight', lab: 'metres', q: 'How many metres did the Wright Flyer fly on its first powered flight in 1903?', truth: 37, u: 'metres', one: 'metre', is: 'metres, the first powered flight', fact: 'That is shorter than the wingspan of a Boeing 747.', src: 'https://en.wikipedia.org/wiki/Wright_Flyer' },
      { world: 'tower', name: 'Moon rocket', lab: 'metres', q: 'How tall was the Saturn V, the rocket that first took people to the Moon?', truth: 111, u: 'metres', one: 'metre', is: 'metres, the Moon rocket', fact: 'The Saturn V was taller than the Statue of Liberty including its pedestal.', src: 'https://en.wikipedia.org/wiki/Saturn_V' },
    ],
    beats: { a: '3 dogs, one flight each', b: 'The first flight', lift: 'Three flights, stacked', done: '3 × 37 = 111' },
  },
  {
    id: 5, hint: 0, op: '+', fix: 'lanes', finale: 'relay', gap: ' s', acts: ['elephant', 'flyer', 'paper'], time: { lap: 60, rate: 1, unit: ' s' },
    items: [
      { world: 'time-elephant', name: 'First video', lab: 'seconds', q: 'How long is the first video ever uploaded to YouTube?', truth: 19, u: 'seconds', one: 'second', is: 'seconds, the first YouTube video', fact: 'YouTube co-founder Jawed Karim talks about elephants at San Diego Zoo.', speed: 6, src: 'https://blog.youtube/news-and-events/youtube-to-z-happybirthdayyoutube/' },
      { world: 'time-flyer', name: 'First flight', lab: 'seconds', q: 'How many seconds did the Wright brothers’ first successful powered flight last?', truth: 12, u: 'seconds', one: 'second', is: 'seconds, the first powered flight', fact: 'It was 17 December 1903.', src: 'https://www.nps.gov/articles/firstflight.htm' },
      { world: 'time-paper', name: 'Paper plane', lab: 'seconds', q: 'What’s the longest time a paper plane has stayed in the air?', truth: 31, u: 'seconds', one: 'second', is: 'seconds, the longest paper plane flight', fact: 'Set by a team from China in 2026.', src: 'https://www.guinnessworldrecords.com/world-records/longest-time-flying-a-paper-aircraft' },
    ],
    beats: { a: 'First the video', lift: 'Then the flight', done: '19 + 12 = 31' },
  },
];
