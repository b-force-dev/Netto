// Een puzzel is data. Vragen, antwoorden, eenheden, feiten en bronnen komen uit data/netto_puzzels_definitief.js.
// world  = hoe je het getal ziet gebeuren: rate (per seconde), litter, dogs, fleet, flight (liggend), tower (staand)
// open   = welk echt antwoord eerst opengaat. Bij × en ÷: kies een factor, zodat het totaal altijd in hele stukken past.
// notes  = droge reactie vanaf dat getal, zonder te verklappen of het klopt
// gap    = hoe je zegt dat het derde getal te laag of te hoog is; zonder gap: too few / too many
// fix    = kloppend maken: tray (aantallen) of stack (lengtes);  finale = fetch (−) of stack (×)
export const PUZZLES = [
  {
    id: 1, op: '−', open: 0, fix: 'tray', finale: 'fetch', things: { total: 'bolt', first: 'puppy', second: 'jet' }, words: ['flashes', 'puppies', 'Concordes'],
    items: [
      { world: 'rate', icon: 'bolt', q: 'How many lightning flashes happen on Earth every second?', truth: 44, unit: ['flash a second', 'flashes a second'], short: 'lightning flashes a second', src: 'https://en.wikipedia.org/wiki/Lightning',
        first: 'Type any number. It will happen.', notes: [[1, 'One flash. What a calm planet.'], [2, 'Easy to keep track of.'], [10, 'Keep away from tall trees.'], [100, 'Nobody is sleeping tonight.'], [1000, 'The planet would like a word with you.']], real: 'Now the real Earth. One second, slowed down.', fact: 'live' },
      { world: 'litter', icon: 'paw', q: 'How many puppies were in the largest litter ever?', truth: 24, unit: ['puppy', 'puppies'], short: 'puppies in one litter', src: 'https://www.guinnessworldrecords.com/world-records/largest-litter-dog',
        first: 'This is mum. How bad is it?', notes: [[1, 'One puppy. Mum can live with that.'], [2, 'A tidy little basket.'], [8, 'That’s a lot of names to think of.'], [40, 'You’re going to need a bigger garden.'], [300, 'Mum needs a moment.']], fact: 'All born to Tia, a Neapolitan mastiff, in 2004.' },
      { world: 'fleet', icon: 'jet', q: 'How many Concorde aircraft were ever built?', truth: 20, unit: ['aircraft', 'aircraft'], short: 'Concordes ever built', src: 'https://simpleflying.com/concorde-flew-supersonic-27-years-only-20-ever-built/',
        first: 'Fill the sky.', notes: [[1, 'One. A very exclusive airline.'], [2, 'Small club. Loud club.'], [10, 'The neighbours have complained.'], [100, 'Someone has to park all of these.'], [500, 'Air traffic control has gone home.']], fact: '14 entered commercial service: 7 with British Airways, 7 with Air France.' },
    ],
    beats: { a: '44 flashes.', b: 'Puppies love to fetch.', more: 'Oh. There are more.', all: 'And that’s all of them.', lift: '20 flashes left. Watch.', done: 'Every flash has a home.' },
  },
  {
    id: 13, op: '×', open: 0, fix: 'stack', finale: 'stack', words: ['dogs', 'm flown', 'm of rocket'], gap: [' m too short', ' m too tall'],
    items: [
      { world: 'dogs', quiet: true, icon: 'dog', q: 'How many dogs survived the sinking of the Titanic?', truth: 3, unit: ['dog', 'dogs'], short: 'dogs survived the Titanic', src: 'https://www.akc.org/expert-advice/news/remembering-dogs-titanic/',
        first: 'Type any number.', notes: [[1, 'One very good dog.'], [2, 'Good dogs. All of them.'], [30, 'That’s a lot of good dogs.']], real: 'Now the real number.', fact: 'The dogs were all tiny and stayed in cabins with their owners.' },
      { world: 'flight', icon: 'flyer', q: 'How many metres did the Wright Flyer fly on its first powered flight in 1903?', truth: 37, unit: ['metre', 'metres'], short: 'metres, the first powered flight', src: 'https://en.wikipedia.org/wiki/Wright_Flyer',
        first: 'Everything here is to scale.', notes: [[1, 'One metre. That’s a hop.'], [2, 'You could have walked it.'], [16, 'Hold on to your hat.'], [200, 'Time to enjoy the view.'], [1000, 'Did they pack sandwiches?']], fact: 'It lasted 12 seconds.' },
      { world: 'tower', icon: 'rocket', q: 'How tall was the rocket that took people to the Moon?', truth: 111, unit: ['metre', 'metres'], short: 'metres of Moon rocket', src: 'https://en.wikipedia.org/wiki/Saturn_V',
        first: 'This is you. How tall is the rocket?', notes: [[1, 'One metre. Mind your head, astronauts.'], [2, 'Cosy in there.'], [30, 'Don’t look down.'], [300, 'Bring a coat for the top.'], [1000, 'At this size you could take the stairs to the Moon.']], fact: 'The Saturn V, with Apollo on top. Taller than the Statue of Liberty including its pedestal.' },
    ],
    beats: { a: '3 dogs. One flight each.', b: 'Off goes the first.', more: 'Still going.', all: 'And it’s down.', lift: 'Now stack them.', done: 'Exactly as tall as the rocket.' },
  },
];
