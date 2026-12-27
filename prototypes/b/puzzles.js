// One entry per puzzle. `a` = the real answer. Facts come from data/netto_puzzels_definitief.js.
window.PUZZLES = [
  {
    id: 1, scene: "hill", op: "−",
    next: "Next: 3 dogs and a rocket",
    facts: [
      { icon: "spark", a: 44, unit: ["flash every second", "flashes every second"], short: "flashes a second",
        q: "How many lightning flashes happen on Earth every second?",
        truth: "44 lightning flashes", fact: "Every second, somewhere on Earth." , mum: "All that noise. For free." },
      { icon: "pup", a: 24, unit: ["puppy", "puppies"], short: "puppies, one litter",
        q: "How many puppies were in the largest litter ever?",
        truth: "24 puppies", fact: "All born to Tia, a Neapolitan mastiff, in 2004.", mum: "Hello. I’m Tia." },
      { icon: "plane", a: 20, unit: ["Concorde", "Concordes"], short: "Concordes built",
        q: "How many Concorde aircraft were ever built?",
        truth: "20 Concordes", fact: "Fourteen entered commercial service: seven with British Airways, seven with Air France.", mum: "Loud. Pointy. I respect it." }
    ],
    rule: "Every puppy eats one flash. Every Concorde needs one to fly.",
    broken(v) {
      const [a, b, c] = v, n = Netto.fmt;
      if (b > a) return `<em>${n(b - a)} ${b - a === 1 ? "puppy" : "puppies"}</em> with nothing to eat`;
      const r = a - b - c;
      return r > 0 ? `<em>${n(r)} ${r === 1 ? "flash" : "flashes"}</em> with nowhere to go`
                   : `<em>${n(-r)} ${r === -1 ? "Concorde" : "Concordes"}</em> without a flash`;
    },
    holds: "Every flash has a home.",
    lead: "44 flashes. 24 puppies ate one each. The other 20 each launched a Concorde."
  },
  {
    id: 13, scene: "rocket", op: "×",
    next: "Back to the storm",
    facts: [
      { icon: "belt", a: 3, unit: ["dog", "dogs"], short: "dogs survived",
        q: "How many dogs survived the sinking of the Titanic?",
        truth: "3 dogs", fact: "They were all tiny and stayed in cabins with their owners.", mum: "Tiny. Smart." },
      { icon: "flyer", a: 37, unit: ["metre", "metres"], short: "metres flown",
        q: "How many metres did the Wright Flyer fly on its first powered flight in 1903?",
        truth: "37 metres", fact: "The first powered flight lasted 12 seconds.", mum: "I’ve sneezed further." },
      { icon: "rocket", a: 111, unit: ["metre", "metres"], short: "metres of rocket",
        q: "How tall was the rocket that took people to the Moon, in metres?",
        truth: "111 metres", fact: "The Saturn V, with the Apollo spacecraft on top. Taller than the Statue of Liberty including its pedestal.", mum: "Who’s a tall boy." }
    ],
    rule: "Every dog makes one flight. Stack the flights: as tall as the rocket.",
    broken(v) {
      const r = v[0] * v[1] - v[2], n = Netto.fmt;
      return r > 0 ? `Your flights stick out <em>${n(r)} m</em> above the rocket` : `Your flights stop <em>${n(-r)} m</em> below the top`;
    },
    holds: "Exactly as tall as the rocket.",
    lead: "3 dogs, one 37-metre flight each. Stack those flights and you reach the top of a Moon rocket."
  }
];
