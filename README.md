<h1 align="center">Netto</h1>

<p align="center"><b>Three questions. One sum.</b><br>
A daily guessing game about surprising numbers.</p>

<p align="center"><a href="https://b-force-dev.github.io/Netto/"><b>▶ Play Netto</b></a></p>

<p align="center"><a href="https://b-force-dev.github.io/Netto/"><img src="docs/images/home.webp" alt="The Netto homepage with The Daily and a plane on the river" width="840"></a></p>

## How it works

How many lightning flashes happen on Earth every second? How many puppies were in the largest litter ever? And how many Concordes were built?

You probably don't know. But the three answers always form a sum:

> **lightning flashes − puppies = Concordes**

So if you have a feeling for two of them, you can work out the third.

1. **Guess**, one question at a time. Leave one open if you have no idea.
2. **Make your sum fit.** You can change every number until it does.
3. **One chance.** Lock it in and watch the real numbers appear. The closer you are, the higher your score out of 100.

<p align="center"><img src="docs/images/question.webp" alt="A question about lightning, with a globe" width="840"></p>

## Every number comes alive

Change your guess and the picture changes with it. The rabbit outgrows its bed, the hiccup patient's beard gets longer every year, and more people climb onto the wings of the plane on the Hudson.

<p align="center"><img src="docs/images/scenes.webp" alt="Six 3D scenes: a giant rabbit on a bed, the plane on the Hudson, a man with a very long beard, the Tower of Pisa, an astronaut with a beating heart, and lightning on the Empire State Building" width="840"></p>

At the end you see all three side by side, with the story and the source behind each answer.

<p align="center"><img src="docs/images/result.webp" alt="The result: three subjects shown as a sum" width="840"></p>

## Ways to play

| | |
|---|---|
| **Daily** | One puzzle a day, the same for everyone, with a streak |
| **Puzzles** | 18 puzzles on three levels, all in 3D |
| **Connections** | Three questions in a random order. Find the order and the sum that link them |
| **Chains** | Four questions in one longer sum |
| **Puzzle Race** | As many puzzles as you can before the clock runs out |

<p align="center"><img src="docs/images/library.webp" alt="The puzzle library" width="840"></p>

No account, no ads, in English and Dutch. It works just as well on your phone:

<p align="center">
  <img src="docs/images/phone-home.webp" alt="Homepage on a phone" width="250">
  <img src="docs/images/phone-question.webp" alt="A question on a phone" width="250">
  <img src="docs/images/phone-result.webp" alt="The result on a phone" width="250">
</p>

Looking for accounts, the leaderboard or live rounds? Those are in [Netto Classic](https://b-force-dev.github.io/Netto/classic.html).

## Run it yourself

```bash
python -m http.server 8765
# open http://127.0.0.1:8765/?lang=en
```

No build step: plain HTML, CSS and JavaScript with [three.js](https://threejs.org). How everything fits together is described in [docs/ontwikkelen.md](docs/ontwikkelen.md) (in Dutch).

## License

© 2026 Netto / B-Force. **All rights reserved.** You may play and share the site; reusing the code, puzzles, questions or design requires written permission. See [LICENSE](LICENSE).

Three.js (MIT), Archivo Black and Space Grotesk (OFL) keep their own licenses. The Mona Lisa photo is in the public domain (C2RMF, Wikimedia Commons).
