// Answer matching. Shared by the game and by tools/build.mjs, so both agree on what counts as equal.
const ROMAN = { ii: 2, iii: 3, iv: 4, vi: 6, vii: 7, viii: 8, ix: 9, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16 };
const SINGLE = { i: 1, v: 5, x: 10 };
const BEFORE_SINGLE = new Set(['mk', 'panzer', 'tiger', 'pzkpfw', 'kpfw', 'type', 'kv', 'class']);

/** Reduce text to a comparison key: "Pz.Kpfw. IV" -> "pzkpfw4", "F-22 Raptor" -> "f22raptor". */
export function key(text) {
  const words = text.toLowerCase()
    .replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/æ/g, 'ae').replace(/đ/g, 'd')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/['’‘ʻ`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  if (words[0] === 'the' && words.length > 1) words.shift();
  return words.map((w, i) => {
    if (w === 'mark') return 'mk';
    if (i > 0 && ROMAN[w]) return String(ROMAN[w]);
    if (i > 0 && SINGLE[w] && BEFORE_SINGLE.has(words[i - 1] === 'mark' ? 'mk' : words[i - 1])) return String(SINGLE[w]);
    return w;
  }).join('');
}

/** Edit distance (with swapped neighbours counting as one), giving up above max. */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      row.push(v);
      low = Math.min(low, v);
    }
    if (low > max) return max + 1;
    before = prev; prev = row;
  }
  return prev[b.length];
}

const digits = (k) => (k.match(/\d+/g) || []).join(',');
const letters = (k) => k.replace(/\d+/g, '');

/**
 * Find the accepted answer that was typed, or null. Spelling must be right (see suggest).
 * items: [entityId, tier][]; entities: {t, v, a}[]. When a short name fits several
 * answers, the most-viewed (so lowest-scoring) one is used.
 */
export function findAnswer(input, items, entities) {
  const k = key(input);
  if (k.length < 2) return null;
  let best = null;
  const better = (it) => !best || entities[it[0]].v > entities[best[0]].v;
  for (const it of items) if (key(entities[it[0]].t) === k) return it;
  for (const it of items) if (entities[it[0]].a.includes(k) && better(it)) best = it;
  return best;
}

/**
 * The accepted answer to offer as "Did you mean", or null if nothing is close enough.
 * known: Set of every key in the game, so a real but wrong answer never gets a suggestion.
 */
export function suggest(input, items, entities, known) {
  const k = key(input);
  let best = null;
  const better = (it) => !best || entities[it[0]].v > entities[best[0]].v;
  if (known.has(k)) return null;
  const len = letters(k).length;
  if (len < 5) return null;
  const max = len >= 9 ? 2 : 1;
  const d = digits(k);
  let bestDist = max + 1;
  for (const it of items) {
    for (const alias of [key(entities[it[0]].t), ...entities[it[0]].a]) {
      if (digits(alias) !== d || letters(alias).length < 5) continue;
      const dist = distance(k, alias, max);
      if (dist < bestDist || (dist === bestDist && dist <= max && better(it))) { bestDist = dist; best = it; }
    }
  }
  return best;
}

// Joke and edge answers, which get a "Too Clever" instead of a plain miss.
const JOKES = new Set(`x wing,y wing,a wing,tie fighter,tie bomber,millennium falcon,death star,star destroyer,imperial star destroyer,at at,at st,landspeeder,podracer,lightsaber,light saber,lightsabre,blaster,
starship enterprise,uss enterprise ncc 1701,klingon bird of prey,phaser,photon torpedo,tardis,sonic screwdriver,delorean,batmobile,batwing,batplane,batpod,tumbler,batarang,invisible jet,quinjet,helicarrier,iron man,iron man suit,captain americas shield,mjolnir,thors hammer,infinity gauntlet,
thunderbird 1,thunderbird 2,thunderbirds,thomas the tank engine,thomas the tank,yellow submarine,boaty mcboatface,black pearl,jolly roger,nautilus from 20000 leagues,uss boaty mcboatface,noahs ark,love boat,ss minnow,gilligans boat,flying dutchman,going merry,thousand sunny,
gundam,metal gear,metal gear rex,mecha,megazord,optimus prime,megatron,starscream,transformer,transformers,godzilla,mechagodzilla,scorpion tank,halo warthog,master chief,spartan laser,energy sword,bfg,bfg 9000,portal gun,gravity gun,ray gun,wunderwaffe,golden gun,diamond sword,wooden sword,creeper,tnt minecraft,pickaxe,rocket jump,holy hand grenade,holy hand grenade of antioch,excalibur,master sword,buster sword,keyblade,
fish tank,septic tank,water tank,petrol tank,gas tank,fuel tank,oil tank,think tank,shark tank,tank top,drunk tank,oxygen tank,toilet tank,toy tank,remote control tank,rc tank,cardboard tank,tank man,sherman williams,abraham lincoln,
paper plane,paper aeroplane,paper airplane,toy plane,jet pack,jetpack,magic carpet,flying carpet,broomstick,nimbus 2000,witchs broom,kite,balloon,party balloon,frisbee,boomerang,bird,pigeon,seagull,goose,duck,eagle eyed,superman,ufo,flying saucer,santas sleigh,santa,sleigh,flying car,flying pig,dragon,
rubber duck,rubber dinghy,rubber ducky,bathtub,bath tub,toy boat,paper boat,gravy boat,banana boat,pedalo,swan boat,dream boat,dreamboat,friendship,relationship,relation ship,ownership,leadership,championship,spaceship,space ship,submarine sandwich,sub sandwich,subway,starship troopers,shark,whale,dolphin,
water pistol,water gun,squirt gun,super soaker,nerf gun,nerf blaster,potato gun,spud gun,bb gun,pop gun,finger gun,finger guns,glue gun,nail gun,staple gun,heat gun,t shirt cannon,tshirt cannon,confetti cannon,snowball,pillow,spoon,wooden spoon,fork,banana,rolling pin,frying pan,saucepan,umbrella,toothpick,stapler,pen,sarcasm,words,harsh language,love,friendship is magic,fists,fist,my fists,bare hands,my bare hands,guns biceps,biceps,teeth,feet,stick,big stick,pointy stick,sharp stick,rock,stone,brick,lego,lego brick,mums slipper,moms slipper,slipper,flip flop,chancla,pineapple on pizza,sharks with lasers,
your mum,your mom,ur mum,ur mom,yo mama,my mum,my mom,my ex,my ex wife,my ex husband,my wife,my husband,my dad,your dad,your face,deez nuts,ligma,69,420,67,6 7,nice,lol,lmao,haha,poo,poop,fart,bum,butt,
idk,i dont know,i dunno,dunno,dont know,no idea,no clue,not a clue,nothing,none,nope,pass,skip,help,hello,test,asdf,qwerty,something,anything,a big one,big one,the big one,small one,the small one,a good one,a bad one,the best one,the other one,that one,one,yes,no,
google,chatgpt,claude,siri,alexa,ai,wikipedia,krillion,militon,krill`.split(',').map((s) => key(s.trim())));
/**
 * True for a joke or edge answer: something from the list above, or only words lifted from the
 * prompt itself ("battle tank"). Call it after findAnswer, so a real answer always counts.
 */
export function tooClever(input, question, known) {
  const words = input.toLowerCase().replace(/['’‘]/g, '').replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').trim().split(' ').filter((w, i, all) => all.length === 1 || !['a', 'an', 'the', 'some'].includes(w));
  if (!words[0]) return false;
  const stem = (w) => (w.length > 3 ? w.replace(/s$/, '') : w), asked = new Set(question.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').split(' ').map(stem));
  if (words.some((w) => w.length > 2) && words.every((w) => asked.has(stem(w)))) return true;
  const k = key(words.join(' '));
  return JOKES.has(k) && !known.has(k);
}
