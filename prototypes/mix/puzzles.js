// Een puzzel is data. Vragen, antwoorden, eenheden, feiten en bronnen komen uit data/netto_puzzels_definitief.js.
// world  = hoe je het getal ziet gebeuren: rate (per seconde), litter, dogs, fleet, flight (liggend), tower (staand)
// open   = welk echt antwoord eerst opengaat. Bij × en ÷: kies een factor, zodat het totaal altijd in hele stukken past.
// notes  = droge reactie vanaf dat getal, zonder te verklappen of het klopt
// gap    = eenheid achter "Your sum is off by 5"
// name   = zo noemt de uitslag het (many: true bij meervoud)
// time   = alleen bij tijd: lap (tikken per rondje van de klok), rate (tikken per seconde), unit, speed (false: niet zeggen hoeveel sneller)
// acts   = wie de drie tijden beleeft; zie ACTORS in time.js
// fix    = kloppend maken: tray (aantallen), stack (lengtes) of lanes (tijd);  finale = fetch (−), stack (×) of relay (+)
export const PUZZLES = [
  {
    id: 1, op: '−', open: 0, fix: 'tray', finale: 'fetch', things: { total: 'bolt', first: 'puppy', second: 'jet' }, words: ['flashes', 'puppies', 'Concordes'],
    items: [
      { world: 'rate', icon: 'bolt', q: 'How many lightning flashes happen on Earth every second?', truth: 44, unit: ['flash a second', 'flashes a second'], short: 'lightning flashes a second', src: 'https://en.wikipedia.org/wiki/Lightning',
        first: 'Type any number. It will happen.', notes: [[1, 'One flash. What a calm planet.'], [2, 'Easy to keep track of.'], [10, 'Keep away from tall trees.'], [100, 'Nobody is sleeping tonight.'], [1000, 'The planet would like a word with you.']], real: 'Now the real Earth. One second, slowed down.', fact: 'live' },
      { world: 'litter', icon: 'paw', q: 'How many puppies were in the largest litter ever?', truth: 24, unit: ['puppy', 'puppies'], short: 'puppies in one litter', name: 'the puppies', many: true, src: 'https://www.guinnessworldrecords.com/world-records/largest-litter-dog',
        first: 'This is mum. How bad is it?', notes: [[1, 'One puppy. Mum can live with that.'], [2, 'A tidy little basket.'], [8, 'That’s a lot of names to think of.'], [40, 'You’re going to need a bigger garden.'], [300, 'Mum needs a moment.']], fact: 'All born to Tia, a Neapolitan mastiff, in 2004.' },
      { world: 'fleet', icon: 'jet', q: 'How many Concorde aircraft were ever built?', truth: 20, unit: ['aircraft', 'aircraft'], short: 'Concordes ever built', name: 'the Concordes', many: true, src: 'https://simpleflying.com/concorde-flew-supersonic-27-years-only-20-ever-built/',
        first: 'Fill the sky.', notes: [[1, 'One. A very exclusive airline.'], [2, 'Small club. Loud club.'], [10, 'The neighbours have complained.'], [100, 'Someone has to park all of these.'], [500, 'Air traffic control has gone home.']], fact: '14 entered commercial service: 7 with British Airways, 7 with Air France.' },
    ],
    beats: { a: '44 flashes.', b: 'Puppies love to fetch.', more: 'Oh. There are more.', all: 'And that’s all of them.', lift: '20 flashes left. Watch.', done: 'Every flash has a home.' },
  },
  {
    id: 13, op: '×', open: 0, fix: 'stack', finale: 'stack', words: ['dogs', 'm flown', 'm of rocket'], gap: ' m',
    items: [
      { world: 'dogs', quiet: true, icon: 'dog', q: 'How many dogs survived the sinking of the Titanic?', truth: 3, unit: ['dog', 'dogs'], short: 'dogs survived the Titanic', src: 'https://www.akc.org/expert-advice/news/remembering-dogs-titanic/',
        first: 'Type any number.', notes: [[1, 'One very good dog.'], [2, 'Good dogs. All of them.'], [30, 'That’s a lot of good dogs.']], real: 'Now the real number.', fact: 'The dogs were all tiny and stayed in cabins with their owners.' },
      { world: 'flight', icon: 'flyer', q: 'How many metres did the Wright Flyer fly on its first powered flight in 1903?', truth: 37, unit: ['metre', 'metres'], short: 'metres, the first powered flight', name: 'the flight', src: 'https://en.wikipedia.org/wiki/Wright_Flyer',
        first: 'Everything here is to scale.', notes: [[1, 'One metre. That’s a hop.'], [2, 'You could have walked it.'], [16, 'Hold on to your hat.'], [200, 'Time to enjoy the view.'], [1000, 'Did they pack sandwiches?']], fact: 'It covered 120 feet.' },
      { world: 'tower', icon: 'rocket', q: 'How tall was the rocket that took people to the Moon?', truth: 111, unit: ['metre', 'metres'], short: 'metres of Moon rocket', name: 'the rocket', src: 'https://en.wikipedia.org/wiki/Saturn_V',
        first: 'This is you. How tall is the rocket?', notes: [[1, 'One metre. Mind your head, astronauts.'], [2, 'Cosy in there.'], [30, 'Don’t look down.'], [300, 'Bring a coat for the top.'], [1000, 'At this size you could take the stairs to the Moon.']], fact: 'The Saturn V, with Apollo on top. Taller than the Statue of Liberty including its pedestal.' },
    ],
    beats: { a: '3 dogs. One flight each.', b: 'Off goes the first.', more: 'Still going.', all: 'And it’s down.', lift: 'Now stack them.', done: 'Exactly as tall as the rocket.' },
  },
  {
    id: 5, op: '+', open: 0, fix: 'lanes', finale: 'relay', words: ['s of video', 's of flight', 's in the air'], gap: ' s', acts: ['elephant', 'flyer', 'paper'], time: { lap: 60, rate: 1, unit: ' s' },
    items: [
      { world: 'time-elephant', icon: 'elephant', q: 'How long is the first YouTube video ever?', truth: 19, unit: ['second', 'seconds'], short: 'seconds, the first YouTube video', src: 'https://blog.youtube/news-and-events/youtube-to-z-happybirthdayyoutube/',
        first: 'Type any number. Then live through it.', notes: [[1, 'Blink and you missed it.'], [2, 'Straight to the point.'], [10, 'It’s about elephants.'], [45, 'The elephant would like a break.'], [90, 'The elephant would like a lawyer.']], real: 'Now the real one. 4× speed.', speed: 4, fact: 'A visitor to San Diego Zoo explains what makes elephants so cool.' },
      { world: 'time-flyer', icon: 'flyer', q: 'How many seconds did the Wright brothers’ first successful powered flight last?', truth: 12, unit: ['second', 'seconds'], short: 'seconds, the first powered flight', name: 'the flight', src: 'https://www.nps.gov/articles/firstflight.htm',
        first: 'Ready for take-off.', notes: [[1, 'That’s a jump.'], [2, 'No time for a snack.'], [21, 'Time for one very small coffee.'], [60, 'Please return to your seat.']], fact: 'It was 17 December 1903.' },
      { world: 'time-paper', icon: 'paper', q: 'What’s the longest time a paper plane has stayed in the air?', truth: 31, unit: ['second', 'seconds'], short: 'seconds in the air on paper', name: 'the paper plane', src: 'https://www.guinnessworldrecords.com/world-records/longest-time-flying-a-paper-aircraft',
        first: 'Throw it.', notes: [[1, 'You throw like a brick.'], [2, 'Respectable. For an office.'], [10, 'Don’t breathe on it.'], [60, 'It has left the building.']], fact: 'Some members of the Chinese team also helped set the distance record for paper aircraft.' },
    ],
    beats: { a: '19 seconds of video. Go.', lift: 'Video over. Now the flight.', more: 'It’s still up.', done: 'Landed. Both at 31 seconds.' },
  },
];
