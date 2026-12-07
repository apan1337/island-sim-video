// The episode as a list of narration beats. Each beat's `say` is verbatim narration (checked against
// script.md by scripts/check-storyboard.mjs). Timing comes from the section timestamps in the script,
// split across beats by word count. Replace with real voiceover timings once a recording exists.
import type { Side } from './history';

export type Shot =
  | 'overview' | 'top' | 'west' | 'east' | 'north' | 'south' | 'center' | 'front' | 'rebels'
  | `town:${string}` | `capital:${Side}`;

export type Tone = 'neutral' | 'tech' | 'plague' | 'war' | 'peace' | 'reform-ok' | 'reform-fail' | 'death' | 'civil' | 'money' | 'milestone';

export interface Card { kicker: string; title: string; tone?: Tone; side?: Side }
export interface SideStats { pop?: string; towns?: string; life?: string }
export interface Panel { id: string; year: number; ten: SideStats; hundred: SideStats; note?: string }
export interface Callout { side: Side; big: string; small: string }
export interface LedgerRow { label: string; ten: string; hundred: string; note?: string }
export type RunsStat = 'intro' | 'grid' | 'pop' | 'life' | 'deaths' | 'wars' | 'side' | 'quote';
export type RulesPanel = 'map' | 'shared' | 'ten' | 'hundred' | 'cost';

export interface Beat {
  say: string;
  year?: number;          // world year reached at the start of this beat (story sections)
  shot?: Shot;
  card?: Card;
  panel?: Panel;
  callout?: Callout;
  ledger?: LedgerRow;
  verdict?: 'question' | 'hundred' | 'ten' | 'cost';
  runs?: RunsStat;
  rules?: RulesPanel;
  title?: 'main' | 'sub';
  question?: string;
  label?: string;         // highlight a named town
}

export type Screen = 'coldopen' | 'title' | 'rules' | 'story' | 'ledger' | 'runs' | 'question' | 'timelapse';
export interface Section { at: string; name: string; screen: Screen; holdYear?: number; beats: Beat[] }

const tech = (year: number, side: Side, title: string): Card => ({ kicker: `YEAR ${year}`, title, tone: 'tech', side });
const plague = (year: number, side: Side, deaths: string): Card => ({ kicker: `YEAR ${year} · PLAGUE`, title: `${deaths} dead`, tone: 'plague', side });

const P100: Panel = { id: 'p100', year: 100, ten: { pop: '66', towns: '2', life: '39' }, hundred: { pop: '989', towns: '13', life: '38' } };
const P200: Panel = { id: 'p200', year: 200, ten: { pop: '355', towns: '6', life: '43' }, hundred: { pop: '5,689', towns: '47', life: '39' } };
const P300: Panel = { id: 'p300', year: 300, ten: { pop: '2,437', towns: '27', life: '54' }, hundred: { pop: '12,033', towns: '78', life: '40' } };
const P400: Panel = { id: 'p400', year: 400, ten: { pop: '7,548', towns: '56', life: '57' }, hundred: { pop: '16,556', towns: '108', life: '41' } };
const P500: Panel = { id: 'p500', year: 500, ten: { pop: '13,488', towns: '86', life: '61' }, hundred: { pop: '24,077', towns: '136', life: '42' } };
const P600: Panel = { id: 'p600', year: 600, ten: { pop: '18,921', towns: '115', life: '61' }, hundred: { pop: '30,745', towns: '169', life: '49' } };
const P700: Panel = { id: 'p700', year: 700, ten: { pop: '35,206' }, hundred: { pop: '42,917' } };
const P800: Panel = { id: 'p800', year: 800, ten: { pop: '73,983' }, hundred: { pop: '72,686' }, note: 'For the first time, the Ten are bigger' };
const P900: Panel = { id: 'p900', year: 900, ten: { pop: '110,067', life: '79' }, hundred: { pop: '124,859', life: '49' } };

export const SECTIONS: Section[] = [
  { at: '0:00', name: 'Cold open', screen: 'coldopen', holdYear: 1000, beats: [
    { say: 'On the west side of this island, there are 172 towns, families are big, and the churches are full.', shot: 'west',
      callout: { side: 'hundred', big: '172 towns', small: 'Big families · full churches' } },
    { say: 'On the east side, there are only 128 towns. But every single one of them is a city of more than a thousand people, and they live nineteen years longer.', shot: 'east',
      callout: { side: 'ten', big: '128 cities', small: 'Every one over 1,000 people · 19 years longer lives' } },
    { say: 'Both sides have been here for exactly one thousand years. And they did not start equal.', shot: 'overview',
      card: { kicker: '1,000 YEARS LATER', title: 'They did not start equal', tone: 'milestone' } },
  ] },

  { at: '0:26', name: 'Ten geniuses vs a hundred ordinary people', screen: 'title', holdYear: 0, beats: [
    { say: 'One side started with a hundred ordinary people. The other started with ten geniuses. One island, one thousand years.', shot: 'overview', title: 'main' },
    { say: "I'll run it from Year 0 to Year 1,000. Then I'll run it a hundred more times, because I don't trust the first answer.", shot: 'overview', title: 'sub' },
    { say: "Quick warning: this is a toy, not a prediction. Nobody here is worth more than anybody else. The rules are a cartoon of two bets: brains, or numbers. And every number you're about to hear comes from the simulation, not from me.",
      shot: 'top', card: { kicker: 'A TOY, NOT A PREDICTION', title: 'Two bets: brains, or numbers', tone: 'neutral' } },
  ] },

  { at: '1:00', name: 'The rules', screen: 'rules', holdYear: 0, beats: [
    { say: "Here's the island. A ring of land around a lagoon, with one small island in the middle: the Center Isle. Whoever builds boats first gets it.", shot: 'top', rules: 'map' },
    { say: 'Both sides play by the same rules of life. People farm, have kids, get sick. When a town gets crowded, a group packs up and founds a new one further along the ring. Leaders are elected. Wars can only start once the borders touch. And people can walk across the border to whichever side is doing better.', shot: 'overview', rules: 'shared' },
    { say: 'The Ten start in the east. Their bet is expertise. Taxes are 45%, and most of that money goes into schools, hospitals and transit. They invent fast. They reform constantly: if something can be done better, they redesign it, and sometimes the redesign blows up in their faces. They have small families, little religion, and a habit of questioning everything, including each other.', shot: 'east', rules: 'ten' },
    { say: "The Hundred start in the west. Their bet is numbers. Ten times the founders, big families, taxes at 25%: keep what you earn. They trust what's proven, so new ideas arrive slower and big reforms are rare. They stick together: strong communities, full churches, neighbours who share. And when someone pushes, they stand their ground.", shot: 'west', rules: 'hundred' },
    { say: 'Every one of those rules has a cost. The question is who pays first.', shot: 'overview', rules: 'cost' },
  ] },

  { at: '2:26', name: 'Year 0 to 100: the race begins', screen: 'story', beats: [
    { say: 'Year zero. The Ten choose their first leader: Theo Lindqvist, 30. The Hundred choose Tom Fenn, 54.', year: 0, shot: 'overview',
      card: { kicker: 'YEAR 0 · FIRST LEADERS', title: 'Theo Lindqvist, 30  ·  Tom Fenn, 54', tone: 'milestone' } },
    { say: 'One year in, the Hundred are already too many for one village. They found a second town, Oakstead.', year: 1, shot: 'town:Oakstead', label: 'Oakstead',
      card: { kicker: 'YEAR 1 · THE HUNDRED', title: 'A second town: Oakstead', tone: 'milestone', side: 'hundred' } },
    { say: "The Ten won't found their second town until year 97. When there are only ten of you, one village is plenty.", year: 30, shot: 'capital:ten',
      card: { kicker: 'THE TEN', title: 'One village until year 97', tone: 'neutral', side: 'ten' } },
    { say: 'Year 61. The Hundred get pottery. For the first time, food keeps through the winter. The Ten get it 43 years later.', year: 61, shot: 'west', card: tech(61, 'hundred', 'The Hundred get pottery') },
    { say: 'And in year 86, something nobody planned for. The Hundred build boats, sail across the lagoon, and plant their flag on the Center Isle.', year: 84, shot: 'center',
      card: tech(86, 'hundred', 'Boats: the Hundred take the Center Isle') },
    { say: "The Ten won't build a boat for another 159 years.", year: 92, shot: 'center' },
    { say: "Year 100. Let's check in.", year: 100, shot: 'overview', panel: P100 },
    { say: 'The Ten: 66 people, 2 towns, lifespan 39. The Hundred: 989 people, 13 towns, lifespan 38. Their biggest town is already Stoneford.', shot: 'overview', panel: P100, label: 'Stoneford' },
    { say: "On numbers, it isn't close. On lifespan, it's a tie. Hold on to that.", shot: 'overview', panel: P100 },
  ] },

  { at: '3:27', name: 'The first ideas', screen: 'story', beats: [
    { say: 'The Hundred spread around the ring like a tide.', year: 150, shot: 'top' },
    { say: 'Year 200. The Hundred: 5,689 people in 47 towns. The Ten: 355 people in 6 towns. Lifespan: 39 against 43. The gap in numbers keeps growing. But so does the gap in years.', year: 200, shot: 'top', panel: P200 },
    { say: 'Because in the east, something different is happening.', shot: 'east' },
    { say: 'Year 175. The Ten invent writing. The Hundred get it 8 years later.', shot: 'east', card: tech(175, 'ten', 'The Ten invent writing') },
    { say: "Three years after that, the Ten get their first plague. 17 dead. In a nation of a few hundred people, that's a lot of geniuses.", shot: 'capital:ten', card: plague(178, 'ten', '17') },
    { say: 'Year 222. The Ten invent medicine. The Hundred never will. Not in a thousand years.', year: 222, shot: 'east', card: tech(222, 'ten', 'The Ten invent medicine') },
    { say: 'Year 249. The Ten build walls, 50 years before the Hundred.', year: 249, shot: 'capital:ten', card: tech(249, 'ten', 'The Ten build walls') },
    { say: 'Then, in year 251, Ten leader Lina Holm is assassinated. When everyone thinks they know better, someone eventually decides they do.', year: 251, shot: 'capital:ten',
      card: { kicker: 'YEAR 251 · THE TEN', title: 'Leader Lina Holm is assassinated', tone: 'death', side: 'ten' } },
    { say: "But the Ten don't stop redesigning. In year 289, a big reform passes, and it works. Their towns are getting healthier every decade. And the Hundred are about to find out what a crowded town without medicine looks like.", year: 286, shot: 'east',
      card: { kicker: 'YEAR 289 · THE TEN', title: 'Big reform: it works', tone: 'reform-ok', side: 'ten' } },
  ] },

  { at: '4:37', name: 'Year 300: two ways of winning', screen: 'story', beats: [
    { say: 'Year 300.', year: 300, shot: 'overview', panel: P300 },
    { say: 'The Ten: 2,437 people, 27 towns, lifespan 54. The Hundred: 12,033 people, 78 towns, lifespan 40.', shot: 'overview', panel: P300 },
    { say: 'The Hundred are five times bigger. The Ten live fourteen years longer. Two different ways of winning.', shot: 'overview', panel: P300 },
    { say: "Year 327. The Ten open schools. The Hundred won't for 160 years.", year: 327, shot: 'east', card: tech(327, 'ten', 'The Ten open schools') },
    { say: "Year 336. Oakwick becomes the Hundred's first walled town.", year: 336, shot: 'town:Oakwick', label: 'Oakwick',
      card: { kicker: 'YEAR 336 · THE HUNDRED', title: 'Oakwick: the first walled town', tone: 'milestone', side: 'hundred' } },
    { say: 'Year 342. Another Ten reform passes, and it works. Two for two.', year: 342, shot: 'east',
      card: { kicker: 'YEAR 342 · THE TEN', title: 'Reform passes: two for two', tone: 'reform-ok', side: 'ten' } },
    { say: "But the Ten's habit of fixing things has a price. Year 366, a reform fails. Riots: 12 dead.", year: 366, shot: 'capital:ten',
      card: { kicker: 'YEAR 366 · THE TEN', title: 'Reform fails. Riots: 12 dead', tone: 'reform-fail', side: 'ten' } },
    { say: 'Eight years later, another one fails: 34 dead.', year: 374, shot: 'capital:ten',
      card: { kicker: 'YEAR 374 · THE TEN', title: 'Reform fails. Riots: 34 dead', tone: 'reform-fail', side: 'ten' } },
    { say: "The same year as that first failure, Quantahold becomes the Ten's first walled town. They're building walls against each other as much as anyone else.", year: 378, shot: 'town:Quantahold', label: 'Quantahold',
      card: { kicker: 'YEAR 366 · THE TEN', title: 'Quantahold: their first walled town', tone: 'milestone', side: 'ten' } },
    { say: 'Year 400. Check in. The Ten: 7,548 people, 56 towns, lifespan 57. The Hundred: 16,556 people, 108 towns, lifespan 41.', year: 399, shot: 'overview', panel: P400 },
    { say: 'And that same year, the bill comes due for the Hundred. Crowded towns, no medicine. Plague: 1,770 dead.', year: 401, shot: 'west', card: plague(400, 'hundred', '1,770') },
    { say: "Seventeen years later, the market crashes. A third of the Hundred's savings are gone overnight.", year: 417, shot: 'capital:hundred',
      card: { kicker: 'YEAR 417 · THE HUNDRED', title: 'Market crash: a third of savings gone', tone: 'money', side: 'hundred' } },
  ] },

  { at: '5:46', name: 'Civil wars', screen: 'story', beats: [
    { say: "Year 444. The Hundred invent printing. The Ten get it one year later. One. It's the closest race on the island.", year: 444, shot: 'overview', card: tech(444, 'hundred', 'The Hundred invent printing') },
    { say: 'Three years later, five Hundred towns declare independence. Civil war. It takes ten years to stitch them back together.', year: 447, shot: 'rebels',
      card: { kicker: 'YEAR 447 · THE HUNDRED', title: 'Civil war: five towns break away', tone: 'civil', side: 'hundred' } },
    { say: "Year 471. The Hundred finally try a big reform of their own. It fails. Riots: 89 dead. They won't try another one for the rest of the simulation.", year: 471, shot: 'capital:hundred',
      card: { kicker: 'YEAR 471 · THE HUNDRED', title: 'Reform fails. Riots: 89 dead', tone: 'reform-fail', side: 'hundred' } },
    { say: 'Year 476. The Ten invent gunpowder. The Hundred, 10 years later.', year: 476, shot: 'east', card: tech(476, 'ten', 'The Ten invent gunpowder') },
    { say: 'Year 500. Check in. The Ten: 13,488 people, 86 towns, lifespan 61. The Hundred: 24,077 people, 136 towns, lifespan 42.', year: 500, shot: 'top', panel: P500 },
    { say: 'Year 510, another plague in the west: 2,156 dead.', year: 510, shot: 'west', card: plague(510, 'hundred', '2,156') },
    { say: 'Year 527, Hundred leader Nell Hollis is assassinated.', year: 527, shot: 'capital:hundred',
      card: { kicker: 'YEAR 527 · THE HUNDRED', title: 'Leader Nell Hollis is assassinated', tone: 'death', side: 'hundred' } },
    { say: "And then a twist. Year 542: the Hundred get sanitation first. Clean water. Sewers. The Ten, who invented medicine three centuries earlier, won't get sanitation for another 130 years.", year: 541, shot: 'west',
      card: tech(542, 'hundred', 'The Hundred get sanitation first') },
    { say: "Watch what it does. At year 500, Hundred lifespan was 42. By year 600, it's 49. Sometimes the practical fix beats the clever one.", shot: 'west',
      card: { kicker: 'THE HUNDRED · LIFESPAN', title: 'Year 500: 42   →   Year 600: 49', tone: 'milestone', side: 'hundred' } },
    { say: 'Year 543. Meanwhile, a Ten reform works.', year: 543, shot: 'east',
      card: { kicker: 'YEAR 543 · THE TEN', title: 'Reform works', tone: 'reform-ok', side: 'ten' } },
    { say: 'Twelve years later, the next one fails: 89 dead.', year: 555, shot: 'capital:ten',
      card: { kicker: 'YEAR 555 · THE TEN', title: 'Reform fails. Riots: 89 dead', tone: 'reform-fail', side: 'ten' } },
    { say: 'Year 596. Plague finally hits the Ten hard: 1,087 dead.', year: 596, shot: 'east', card: plague(596, 'ten', '1,087') },
    { say: 'Year 600. The Ten: 18,921 people, 115 towns, lifespan 61. The Hundred: 30,745 people, 169 towns, lifespan 49. The land between them is almost gone.', year: 600, shot: 'top', panel: P600 },
    { say: "And in 615, it's the Ten's turn to split. Five towns declare independence. Twelve years of civil war. A nation of people who question everything eventually questions whether it should be one nation.", year: 615, shot: 'rebels',
      card: { kicker: 'YEAR 615 · THE TEN', title: 'Civil war: five towns break away', tone: 'civil', side: 'ten' } },
  ] },

  { at: '7:27', name: 'The island is full: the first war', screen: 'story', beats: [
    { say: 'Year 621. The last empty patch of land gets settled. The island is full. From here, towns grow up, not out.', year: 620, shot: 'top',
      card: { kicker: 'YEAR 621', title: 'The island is full', tone: 'milestone' } },
    { say: 'And that same year, with nowhere left to expand, the Hundred declare war.', year: 621.5, shot: 'front',
      card: { kicker: 'YEAR 621 · WAR 1', title: 'The Hundred declare war', tone: 'war', side: 'hundred' } },
    { say: 'Two years in, plague hits the Hundred again: 1,878 dead. They keep fighting.', year: 623, shot: 'west', card: plague(623, 'hundred', '1,878') },
    { say: 'War number one lasts 47 years. Forty-two battles. 247 dead. The Ten take five towns. The Hundred take five. Forty-seven years, and the map barely moves. On this island, defending is much easier than attacking.', year: 640, shot: 'front',
      card: { kicker: 'WAR 1 · 621 TO 668', title: '42 battles · 247 dead · 5 towns each way', tone: 'war' } },
    { say: 'Year 671. The Ten invent steam power. The Hundred never will.', year: 671, shot: 'east', card: tech(671, 'ten', 'The Ten invent steam power') },
    { say: 'Two years later, another Ten reform fails, the worst yet: 141 dead.', year: 673, shot: 'capital:ten',
      card: { kicker: 'YEAR 673 · THE TEN', title: 'Reform fails. Riots: 141 dead', tone: 'reform-fail', side: 'ten' } },
    { say: 'Year 698. The Hundred declare war again. Twelve years, 211 dead. The Ten take three towns, the Hundred take two.', year: 698, shot: 'front',
      card: { kicker: 'WAR 2 · 698 TO 710', title: '211 dead · Ten take 3, Hundred take 2', tone: 'war', side: 'hundred' } },
    { say: "In the middle of it, Ten leader Vera Kessler is assassinated. That's the second Ten leader killed in office.", year: 704, shot: 'capital:ten',
      card: { kicker: 'THE TEN', title: 'Leader Vera Kessler is assassinated', tone: 'death', side: 'ten' } },
    { say: 'Year 712. The Ten try again. Another big reform. This one works.', year: 712, shot: 'east',
      card: { kicker: 'YEAR 712 · THE TEN', title: 'Big reform: it works', tone: 'reform-ok', side: 'ten' } },
  ] },

  { at: '8:29', name: 'The flip', screen: 'story', beats: [
    { say: "Year 700. Check in. The Ten: 35,206 people. The Hundred: 42,917. At year 100, the gap was fifteen to one. It's almost gone.", year: 716, shot: 'overview', panel: P700 },
    { say: 'Year 740. The Ten turn on the lights. Electricity. The Hundred get it 84 years later.', year: 740, shot: 'east', card: tech(740, 'ten', 'The Ten get electricity') },
    { say: "With steam and electricity, the Ten's towns stop spreading and start rising. And something else is happening at the border.", year: 744, shot: 'town:Quantahold', label: 'Quantahold' },
    { say: 'Over the thousand years, 650 people cross from the Hundred to the Ten. Eight go the other way. People vote with their feet.', shot: 'front',
      card: { kicker: 'BORDER CROSSINGS · ALL 1,000 YEARS', title: '650 to the Ten  ·  8 to the Hundred', tone: 'neutral' } },
    { say: 'Year 746. Plague in the west: 1,157 dead.', year: 746, shot: 'west', card: plague(746, 'hundred', '1,157') },
    { say: "Year 760, plague in the east: 1,941 dead. Medicine helps. It doesn't make you immune.", year: 760, shot: 'east', card: plague(760, 'ten', '1,941') },
    { say: 'Year 770. The Hundred answer with railways, 21 years before the Ten.', year: 770, shot: 'west', card: tech(770, 'hundred', 'The Hundred build railways') },
    { say: 'And now, year 800.', year: 798, shot: 'overview' },
    { say: 'The Ten: 73,983 people. The Hundred: 72,686.', year: 800, shot: 'overview', panel: P800 },
    { say: 'For the first time in eight hundred years, the Ten are bigger.', shot: 'overview', panel: P800 },
    { say: 'Ten geniuses have caught a hundred ordinary people. But the Hundred have one thing the Ten never really had: each other. And the next hundred years are going to test that.', year: 815, shot: 'west' },
  ] },

  { at: '9:38', name: 'The worst decade', screen: 'story', beats: [
    { say: 'Year 826. Plague hits the Ten: 1,209 dead.', year: 826, shot: 'east', card: plague(826, 'ten', '1,209') },
    { say: 'Year 828. The Hundred declare war number three. It lasts three years. 133 dead. Nobody takes a single town.', year: 828, shot: 'front',
      card: { kicker: 'WAR 3 · 828 TO 831', title: '133 dead · no towns change hands', tone: 'war', side: 'hundred' } },
    { say: 'Year 848. Hundred leader Mae Fenn is assassinated.', year: 848, shot: 'capital:hundred',
      card: { kicker: 'YEAR 848 · THE HUNDRED', title: 'Leader Mae Fenn is assassinated', tone: 'death', side: 'hundred' } },
    { say: 'Two years later, the Hundred go to war again.', year: 850, shot: 'front',
      card: { kicker: 'YEAR 850 · WAR 4', title: 'The Hundred go to war again', tone: 'war', side: 'hundred' } },
    { say: 'War number four is the bloodiest so far. Twenty-five years. 1,729 dead. And this time the Ten win the map: they take seven towns and lose two.', year: 862, shot: 'front',
      card: { kicker: 'WAR 4 · 850 TO 875', title: '1,729 dead · Ten take 7, lose 2', tone: 'war' } },
    { say: 'Then comes the worst decade on the island.', year: 880, shot: 'overview' },
    { say: 'Year 882. Ten towns of the Ten declare independence. The biggest split either side ever has.', year: 882, shot: 'rebels',
      card: { kicker: 'YEAR 882 · THE TEN', title: 'Civil war: ten towns break away', tone: 'civil', side: 'ten' } },
    { say: 'Year 883. Plague tears through the Hundred: 10,516 dead. The worst single disaster in a thousand years.', year: 883, shot: 'west', card: plague(883, 'hundred', '10,516') },
    { say: "Year 884. And for the first and only time, it's the Ten who declare war.", year: 884, shot: 'front',
      card: { kicker: 'YEAR 884 · WAR 5', title: 'The Ten declare war', tone: 'war', side: 'ten' } },
    { say: 'Civil war at home. War on the border. Plague next door. All inside three years.', year: 885, shot: 'top' },
    { say: 'The Ten patch up their civil war in four years.', year: 886, shot: 'east',
      card: { kicker: 'YEAR 886 · THE TEN', title: 'Civil war over', tone: 'peace', side: 'ten' } },
    { say: 'Year 892, they pass one more reform, and it works.', year: 892, shot: 'east',
      card: { kicker: 'YEAR 892 · THE TEN', title: 'Reform works', tone: 'reform-ok', side: 'ten' } },
    { say: 'Then, in 897, their own plague: 5,130 dead.', year: 897, shot: 'east', card: plague(897, 'ten', '5,130') },
    { say: 'Year 899. The Ten invent the vaccine. The Hundred get it 12 years later.', year: 899, shot: 'east', card: tech(899, 'ten', 'The Ten invent the vaccine') },
    { say: 'Year 900. The Ten: 110,067 people, lifespan 79. The Hundred: 124,859 people, lifespan 49.', year: 900, shot: 'overview', panel: P900 },
    { say: 'The population lead has flipped back. Numbers are hard to beat.', shot: 'overview', panel: P900 },
    { say: "Year 903. War number five ends after 19 years. 1,455 dead. The Ten take five towns. The Hundred take six. It's the last war on the island.", year: 903, shot: 'front',
      card: { kicker: 'WAR 5 · 884 TO 903', title: '1,455 dead · Ten take 5, Hundred take 6', tone: 'peace' } },
  ] },

  { at: '11:12', name: 'The last century', screen: 'story', beats: [
    { say: 'The final hundred years are quieter.', year: 915, shot: 'overview' },
    { say: 'Year 929, plague hits the Ten: 2,389 dead.', year: 929, shot: 'east', card: plague(929, 'ten', '2,389') },
    { say: 'Two years later it hits the Hundred: 2,943 dead.', year: 931, shot: 'west', card: plague(931, 'hundred', '2,943') },
    { say: 'But now both sides have the vaccine, and it shows. Hundred lifespan, stuck at 49 for three hundred years, finally starts climbing.', year: 945, shot: 'west' },
    { say: 'Year 972. Ten leader Theo Sato is assassinated. The third Ten leader to die that way.', year: 972, shot: 'capital:ten',
      card: { kicker: 'YEAR 972 · THE TEN', title: 'Leader Theo Sato is assassinated', tone: 'death', side: 'ten' } },
    { say: 'And then, the clock runs out.', year: 990, shot: 'overview' },
  ] },

  { at: '11:39', name: 'Year 1,000: the final ledger', screen: 'ledger', holdYear: 1000, beats: [
    { say: 'Year one thousand.', shot: 'top' },
    { say: 'Population. The Ten: 139,486. The Hundred: 161,980.', ledger: { label: 'Population', ten: '139,486', hundred: '161,980' } },
    { say: 'Towns. The Ten: 128. The Hundred: 172.', ledger: { label: 'Towns', ten: '128', hundred: '172' } },
    { say: 'Cities over a thousand people. The Ten: all 128. The Hundred: zero.', ledger: { label: 'Cities over 1,000 people', ten: '128', hundred: '0' } },
    { say: 'Lifespan. The Ten: 79 years. The Hundred: 60.', ledger: { label: 'Lifespan', ten: '79', hundred: '60' } },
    { say: 'Inequality index. The Ten: 0.30. The Hundred: 0.52.', ledger: { label: 'Inequality index', ten: '0.30', hundred: '0.52' } },
    { say: 'Inventions. The Ten: 13, everything on the tech tree. The Hundred: 11. No medicine. No steam.', ledger: { label: 'Inventions', ten: '13 of 13', hundred: '11 of 13', note: 'no medicine, no steam' } },
    { say: 'Wars started. The Ten: 1. The Hundred: 4.', ledger: { label: 'Wars started', ten: '1', hundred: '4' } },
    { say: 'War deaths. The Ten: 1,827. The Hundred: 1,948.', ledger: { label: 'War deaths', ten: '1,827', hundred: '1,948' } },
    { say: 'Plague deaths. The Ten: 11,773. The Hundred: 20,420.', ledger: { label: 'Plague deaths', ten: '11,773', hundred: '20,420' } },
    { say: 'Civil wars. The Ten: 2, costing 1,628 lives. The Hundred: 1, costing 452.', ledger: { label: 'Civil wars (deaths)', ten: '2 (1,628)', hundred: '1 (452)' } },
    { say: 'Big reforms. The Ten tried 9, and 4 failed. The Hundred tried 1, and it failed.', ledger: { label: 'Big reforms (failed)', ten: '9 (4)', hundred: '1 (1)' } },
    { say: 'Riot deaths: 276 against 89.', ledger: { label: 'Riot deaths', ten: '276', hundred: '89' } },
    { say: 'Market crashes. The Ten: zero. The Hundred: one.', ledger: { label: 'Market crashes', ten: '0', hundred: '1' } },
    { say: 'Leaders. The Ten went through 102. The Hundred went through 127.', ledger: { label: 'Leaders', ten: '102', hundred: '127' } },
    { say: 'Border crossings. 650 people moved to the Ten. Eight moved to the Hundred.', ledger: { label: 'People who moved in', ten: '650', hundred: '8' } },
    { say: 'So who won?', verdict: 'question' },
    { say: 'It depends on what you count. More people, more towns, more land, and communities that almost never broke apart: that went to the Hundred.', verdict: 'hundred' },
    { say: 'Longer lives, bigger cities, every invention, fewer deaths, and more people choosing to move in: that went to the Ten.', verdict: 'ten' },
    { say: 'The Ten paid for their brains in riots and civil wars. The Hundred paid for their numbers in plague.', verdict: 'cost' },
  ] },

  { at: '13:06', name: 'I ran it 100 more times', screen: 'runs', holdYear: 1000, beats: [
    { say: "But that's one run. Maybe it was a fluke.", runs: 'intro' },
    { say: "It wasn't. Our story was a normal run, right in the middle of the pack. So I ran it a hundred more times, and in half of them I swapped which side of the island each group started on.", runs: 'grid' },
    { say: "The Hundred ended with more people in 80 out of 100 runs. On average, about 141,000 against the Ten's 114,000.", runs: 'pop' },
    { say: 'The Ten lived longer in all 100. Every single one. On average, 77 years against 62.', runs: 'life' },
    { say: 'The Ten had fewer total deaths in 81.', runs: 'deaths' },
    { say: 'The Hundred started more wars in 66. The Ten in 23. Across all the runs, the island averaged six wars per thousand years, anywhere from two to ten.', runs: 'wars' },
    { say: 'And the side of the island? It made no difference at all. West won 50 runs, east won 50. This time, it really was the rules.', runs: 'side' },
    { say: "Ten clever people can't out-breed a hundred. But they can out-live them.", runs: 'quote' },
  ] },

  { at: '14:09', name: 'Which rule did I get wrong?', screen: 'question', holdYear: 1000, beats: [
    { say: 'So: brains or numbers? I gave each side one bet and made them pay for it. Maybe I made the Ten too clever. Maybe I made the Hundred too stubborn.', shot: 'overview', question: 'Brains or numbers?' },
    { say: 'Tell me in the comments: which rule did I get wrong?', shot: 'overview', question: 'Which rule did I get wrong?' },
  ] },
];

export const TIMELAPSE_SECONDS = 20;
