// Midnight Pantry Rescue Recipe Card — deterministic entry writer.
// Gate: UTF-8 text, 1-1000 chars, not only whitespace. Brief target: 600-950
// chars, several lines, ingredients + exact ratios + step method + one pro tip.
// Judge (in order): 1 practical midnight pantry dish from staples on hand,
// 2 exact ratios/method/pro tip specific enough to cook without guessing,
// 3 clarity on a single bleary-eyed pass (quantities, heat, timing),
// 4 flavour + usefulness (genuinely good at midnight, solves a real problem),
// 5 economy (every line earns its place, no padding or vague seasoning).
//
// CANDIDATES (22, across 5 families), scored 1-5 on
// [practical, ratios/method/tip, clarity, flavour/usefulness, economy]:
// Family A — Pasta/noodles:
//  A1 Peanut-chili spaghetti + fried egg        [5,5,5,5,5] total 25
//  A2 Aglio e olio (garlic, chili, olive oil)   [5,4,5,3,5] total 22
//  A3 Sardine-tomato pasta                      [4,5,4,4,4] total 21
//  A4 Tuna-lemon pasta, capers if stocked       [4,4,4,4,4] total 20
//  A5 Cacio e pepe from hard-cheese ends        [3,4,4,4,5] total 20
// Family B — Rice/grains:
//  B1 Egg fried rice, frozen peas, soy          [5,4,5,4,4] total 22
//  B2 Tuna rice bowl, mayo + soy + chili        [5,4,5,4,5] total 23
//  B3 Chickpea coconut rice                     [4,4,4,4,4] total 20
//  B4 Savoury oat congee, egg + soy + sesame    [5,4,4,3,5] total 21
// Family C — Eggs/bread:
//  C1 Canned-tomato shakshuka + toast           [4,5,4,5,4] total 22
//  C2 Cheese-and-egg crispy toast               [5,3,5,3,5] total 21
//  C3 Egg-drop soup, corn, white pepper         [5,4,5,3,5] total 22
//  C4 Savoury French toast, chili + soy         [4,4,4,3,5] total 20
// Family D — Beans/soup/tortilla:
//  D1 White-bean soup, garlic + lemon           [5,4,4,4,4] total 21
//  D2 Chickpea curry, canned tomato + rice      [4,5,4,5,3] total 21
//  D3 Black-bean quesadilla, cheese + salsa     [4,4,5,4,4] total 21
//  D4 Red-lentil soup, cumin + lemon            [5,4,4,4,4] total 21
// Family E — Potato/tin heroes:
//  E1 Crispy tinned-potato hash + egg           [4,4,4,4,4] total 20
//  E2 Corn fritters from tinned corn + flour    [4,4,4,4,4] total 20
//  E3 Baked beans on toast, upgraded w/ chili   [5,3,5,3,5] total 21
//  E4 Tuna-potato cakes, breadcrumbs            [4,4,3,4,4] total 19
//  E5 Instant-noodle egg drop, packet + greens  [5,3,5,3,5] total 21
//
// PAIRWISE TOP 5 (A1, B2, A2, B1, C1), judged in criteria order:
//  A1 vs B2: both pure-pantry; A1 wins flavour (warm peanut-chili sauce,
//    runny yolk) and tip strength (emulsion order) over cold tuna-mayo.
//  A1 vs A2: A2 is simpler but plain and protein-free; A1 wins flavour and
//    usefulness (a full meal) at equal clarity.
//  A1 vs B1: B1 needs cooked leftover rice or a 15-min rice cook; A1 starts
//    from dry spaghetti in 10 min, wins practicality and timing clarity.
//  A1 vs C1: C1 is delicious but wants onion/bread and a lidded pan watched
//    for egg set; A1 is one pot, fewer fresh items, faster — wins 1 and 3.
//  B2 vs C1: B2 faster and clearer; C1 tastier. B2 edges it on criteria 1-3.
//  Winner: A1 peanut-chili spaghetti with a crisp fried egg.
//
// COMPRESSION, 3 WAYS (applied to the winner, meaning preserved):
//  1. Label lines ("You need:", "Pro tip:") replace prose transitions.
//  2. Dual units only where they prevent guessing (g + tbsp/ml + cup);
//     drop every adjective that does not change an action or a taste check.
//  3. Merge parallel work into the boil step ("while it cooks, fry egg")
//     so timing reads in one pass with no separate timeline.
// Result kept inside 600-950 chars: long enough for exact ratios and heat/
// timing, short enough to scan in seconds, per the judge's economy note.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const CARD = [
  "Midnight Peanut-Chili Noodles - 1 hungry cook, 10 minutes",
  "You need: 100g spaghetti; 1 egg; 2 tbsp (32g) peanut butter; 1 tbsp soy sauce; 2 tsp rice vinegar or lemon juice; 1-2 tsp chili crisp; 1 tsp sugar; 1 garlic clove, grated (or 1/4 tsp garlic powder); salt; 1 tsp oil.",
  "1. Boil spaghetti in salted water, 1 min shy of packet time. Save 120ml (1/2 cup) cooking water; drain.",
  "2. Meanwhile fry egg in oil over medium heat, 2-3 min: crisp edges, runny yolk. Set aside.",
  "3. Off heat in the warm pot, whisk peanut butter with 80ml hot water till glossy; whisk in soy, vinegar, chili, sugar, garlic.",
  "4. Return noodles. Toss 30 seconds, splashing in water till sauce clings like cream, not soup. Taste: vinegar = bright, soy = salt.",
  "5. Bowl, egg on top, extra chili. Break the yolk through the noodles and eat.",
  "Pro tip: peanut butter + hot water first, soy after - it emulsifies silky, never clumps; vinegar last stays bright, not flat.",
].join("\n") + "\n";

function validate(text: string): void {
  const chars = [...text].length;
  if (chars < 600 || chars > 950) {
    throw new Error(`card must be 600-950 chars, got ${chars}`);
  }
  if (chars > 1000) throw new Error(`gate cap 1000 exceeded: ${chars}`);
  if (!text.trim()) throw new Error("card is only whitespace");
  const lines = text.trimEnd().split("\n");
  if (lines.length < 5) throw new Error("card must span several lines");
  for (const needle of ["You need:", "100g", "1.", "2.", "3.", "4.", "5.", "Pro tip:"]) {
    if (!text.includes(needle)) throw new Error(`card missing: ${needle}`);
  }
  // Determinism guard: no Date, Math.random, or environment-dependent text.
}

validate(CARD);

const out = process.env.MAKEFUN_OUTPUT_DIR
  ? `${process.env.MAKEFUN_OUTPUT_DIR}/entry.txt`
  : "/output/entry.txt";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, CARD, "utf8");
console.log(`wrote ${[...CARD].length} chars to ${out}`);
