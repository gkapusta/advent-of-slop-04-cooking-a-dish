# A Simple Kanapka

Day 4 of [Advent of AI Slop](https://advent-of-slop.quesma.com): "Cooking a dish".

Live: https://gkapusta.github.io/advent-of-slop-04-cooking-a-dish/

![The recipe card with steps added in red, and the kanapka in progress](public/preview.png)

Babcia's recipe for kanapka z żółtym serem i pomidorem, a sandwich with yellow cheese and tomato. The card says four
steps and two minutes. You do every step by hand on the kitchen table: slice the bread, spread the butter, drag the
cheese, shake the salt.

While you cook, she remembers the steps she left out. "On the bare table? First the oilcloth." "Thicker." "The
butter is from the fridge. We wait." Each one is squeezed into the card in red, the progress bar goes backwards, and
the time estimate slips from "2 min" to "do not ask". The first kanapka takes fifteen steps. At the end the card
compares what was planned with what happened.

Then she makes you another one. Every next kanapka gets one more layer: ogórek kiszony, an egg, a kotlet from
yesterday, and then more kotlety.

## Sources

No external data, pictures, sounds or fonts. Everything is drawn in code on a canvas. The portrait of Babcia is
reused from my day 2 entry,
[Babcia Made You a Sweater](https://github.com/gkapusta/advent-of-slop-02-ugly-sweater).

## How it was made

- Model: Claude Fable 5.2.
- Agent: Claude Code.
- Tokens used: not recorded.

The dish and the idea of making it a joke came from me. The concept, the script, the drawings and the code were
written by the agent in one session, and tested by it with a scripted playthrough in headless Chrome.

## Development

Vite and TypeScript, no runtime dependencies.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

The recipe is in `src/recipe.ts`. Every push to `main` publishes the page on GitHub Pages. Details for agents:
[AGENTS.md](AGENTS.md).
