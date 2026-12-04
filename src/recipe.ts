// Babcia's recipe. The planned steps are what is written on the card. The rest is what she remembers while you
// cook: those steps are not on the card until their turn comes, and then they are squeezed in, in red.
import type { Item } from './art';

export type Kind = 'cloth' | 'board' | 'slice' | 'wait' | 'butter' | 'drag' | 'wash' | 'chop' | 'salt' | 'halve' | 'eat';

export interface Step {
  kind: Kind;
  planned: boolean;
  title: string; // as written on the card
  say: string; // Babcia, when its turn comes
  hint: string; // what to do with the pointer
  done?: string; // Babcia, when it is finished
  nag?: string; // Babcia, when it takes too long
  need?: number;
  item?: Item;
  thin?: boolean; // the slice of bread that will not do
}

const SALT: Omit<Step, 'planned'> = {
  kind: 'salt',
  title: 'Salt',
  say: 'Salt. A tomato without salt is a wet apple.',
  hint: 'Pick up the salt and shake it over the kanapka',
  done: 'Enough. Think of your blood pressure.',
  nag: 'Shake it. It is salt, not a candle.',
  need: 8,
};
const HALVE: Omit<Step, 'planned'> = {
  kind: 'halve',
  title: 'Cut it in half, diagonally',
  say: 'Cut it in half. Diagonally. We are not animals.',
  hint: 'Drag across the kanapka from corner to corner',
};
const EAT: Omit<Step, 'planned'> = {
  kind: 'eat',
  title: 'Eat',
  say: 'Now eat. Sit down when you eat.',
  hint: 'Tap the kanapka to take a bite',
  nag: 'Eat. It is getting cold. It was never warm, but still.',
  need: 5,
};

// The first kanapka: four steps on the card, fifteen in the end.
const FIRST: readonly Step[] = [
  {
    kind: 'cloth',
    planned: false,
    title: 'Lay the oilcloth',
    say: 'On the bare table? Were you raised in a barn? First the oilcloth.',
    hint: 'Rub the table to spread the oilcloth',
    done: 'There. Now it looks like a home.',
    nag: 'All of it. The table has corners too.',
  },
  {
    kind: 'board',
    planned: false,
    title: 'Fetch the cutting board',
    say: 'And the board. Nobody cuts on this oilcloth. It is from 1987.',
    hint: 'Tap the cutting board',
  },
  {
    kind: 'slice',
    planned: true,
    title: 'Take a slice of bread',
    say: 'Now the bread. Slice it.',
    hint: 'Drag across the loaf to cut a slice',
    thin: true,
  },
  {
    kind: 'slice',
    planned: false,
    title: 'Slice it again. Thicker',
    say: 'What is that, paper? Thicker. Who are you saving it for?',
    hint: 'Drag across the loaf again',
    done: 'That is a slice. The thin one is for the birds.',
  },
  {
    kind: 'wait',
    planned: false,
    title: 'Wait for the butter to soften',
    say: 'The butter is from the fridge. It is a brick. We wait.',
    hint: 'Wait. Do not poke the butter',
    done: 'Now it is butter.',
    need: 7,
  },
  {
    kind: 'butter',
    planned: true,
    title: 'Butter it',
    say: 'Butter, not margarine, I can tell. To the very edges.',
    hint: 'Rub the bread to spread the butter',
    done: 'Fine.',
    nag: 'The corner. THE CORNER.',
  },
  { kind: 'drag', planned: true, title: 'Yellow cheese', say: 'Cheese.', hint: 'Drag a slice of cheese onto the bread', item: 'cheese', need: 1 },
  {
    kind: 'drag',
    planned: false,
    title: 'More cheese',
    say: 'One slice? You look pale. Another.',
    hint: 'Drag another slice of cheese onto the bread',
    item: 'cheese',
    need: 1,
  },
  {
    kind: 'drag',
    planned: false,
    title: 'One more, for strength',
    say: 'And one more. For strength.',
    hint: 'Drag one more slice of cheese onto the bread',
    item: 'cheese',
    need: 1,
  },
  {
    kind: 'wash',
    planned: false,
    title: 'Wash the tomato',
    say: 'The tomato. Wash it first. It has been places.',
    hint: 'Rub the tomato until it is clean',
    done: 'Now it shines.',
  },
  {
    kind: 'chop',
    planned: false,
    title: 'Slice the tomato',
    say: 'Slice it. Gently. It is not a stress ball.',
    hint: 'Drag across the tomato, three times',
    need: 3,
  },
  {
    kind: 'drag',
    planned: true,
    title: 'Tomato',
    say: 'On the cheese. Three slices. Not two.',
    hint: 'Drag the tomato slices onto the kanapka',
    item: 'tomato',
    need: 3,
  },
  { ...SALT, planned: false },
  { ...HALVE, planned: false },
  { ...EAT, planned: false, title: 'Eat. Sitting down' },
];

// What every later kanapka gets on top, one more thing each time.
const EXTRAS: readonly { item: Item; need: number; title: string; say: string }[] = [
  { item: 'pickle', need: 3, title: 'Ogórek kiszony', say: 'Ogórek kiszony. For vitamins.' },
  { item: 'egg', need: 2, title: 'An egg', say: 'An egg. You need protein.' },
  { item: 'kotlet', need: 1, title: 'A kotlet from yesterday', say: 'A kotlet from yesterday. Do not argue.' },
];
const KOTLET = { item: 'kotlet' as const, need: 1, title: 'Another kotlet', say: 'Another kotlet. You are still thin.' };

export function recipeFor(no: number): readonly Step[] {
  if (no === 1) return FIRST;
  const steps: Step[] = [
    { kind: 'slice', planned: true, title: 'A slice of bread', say: 'Bread. Thick, like I showed you.', hint: 'Drag across the loaf to cut a slice' },
    { kind: 'butter', planned: true, title: 'Butter, to the edges', say: 'Butter. Edges.', hint: 'Rub the bread to spread the butter', nag: 'The corner. THE CORNER.' },
    { kind: 'drag', planned: true, title: 'Cheese, three slices', say: 'Cheese. Three. You know why.', hint: 'Drag three slices of cheese onto the bread', item: 'cheese', need: 3 },
    { kind: 'drag', planned: true, title: 'Tomato, three slices', say: 'Tomato. I sliced more while you were eating.', hint: 'Drag the tomato slices onto the kanapka', item: 'tomato', need: 3 },
  ];
  // Whatever she added before is on the card by now. This time's addition is not.
  for (let k = 0; k < no - 1; k++) {
    const extra = EXTRAS[k] ?? KOTLET;
    const what = extra.need > 1 ? 'slices' : extra.item;
    steps.push({ kind: 'drag', planned: k < no - 2, ...extra, hint: `Drag the ${extra.item} ${extra.need > 1 ? what : ''} onto the kanapka`.replace('  ', ' ') });
  }
  steps.push({ ...SALT, planned: true }, { ...HALVE, planned: true }, { ...EAT, planned: true });
  return steps;
}

// How long she says it will take, each time one more step turns up.
export const ESTIMATES = ['2 min', '5 min', '10 min', 'a quarter of an hour', 'half an hour', 'before the news', 'before dinner', 'today, probably', 'when it is ready', 'do not ask'];

export const NAGS = ['I am not getting any younger.', 'The cheese is starting to sweat.', 'Slowly, slowly. Just like your grandfather.'];

export const WAITING = 'When I was your age we waited three days for butter. And we were grateful.';
export const POKED = ['Do not poke it.', 'It softens slower when you look at it.', 'I said do not poke it.'];
