import { areaAt } from './map.js?v=3';
// What each kind of round shows: its scene, its units, its zones and the facts along the way.
// A fact is [how far, text, Wikipedia article or web address]. Each was checked against that source in December 2026.
const num = (n) => Math.round(n).toLocaleString('en-GB');
const dist = (unit) => ({ label: 'DISTANCE', value: (pos) => pos, unit, fmt: (pos) => num(pos) + (unit === 'm' ? 'm' : ' ' + unit), gain: (points) => num(points * 10) + (unit === 'm' ? 'm' : ' ' + unit) });
const LAND = [[0, 'HOME DEPOT'], [1000, 'OPEN FIELDS'], [2000, 'RUINED TOWN'], [3000, 'RIVER CROSSING'], [4000, 'DEEP FOREST'], [5000, 'MOUNTAIN PASS'], [6000, 'ENEMY LINES'], [7000, 'ENEMY HQ']];

export const MODES = {
  armour: {
    scene: 'tank', ...dist('m'), goal: 'the enemy HQ', zones: LAND,
    facts: [
      [90, 'Little Willie, built in 1915, was the first completed tank prototype. It survives at The Tank Museum in Bovington.', 'Little Willie'],
      [188, 'Germany’s Maus weighed about 188 tonnes. It is the heaviest fully enclosed armoured vehicle ever built.', 'Panzer VIII Maus'],
      [490, 'About 49,000 M4 Shermans were built, more than any other American tank of the Second World War.', 'M4 Sherman'],
      [650, 'Germany’s Goliath, a small tracked bomb, was steered from a joystick box along 650m of cable.', 'Goliath tracked mine'],
      [920, 'An RPG-7 rocket that has not hit anything blows itself up after about 920m.', 'RPG-7'],
      [1347, 'Only 1,347 Tiger I tanks were built. The Soviet Union’s T-34 passed 84,000.', 'Tiger I'],
      [2000, 'The MILAN missile could hit a tank from here: its usual maximum range is 2,000m.', 'MILAN'],
      [2500, 'The Javelin missile reaches 2,500m with its original launch unit, and 4,000m with the newer one.', 'FGM-148 Javelin'],
      [3200, 'About 84,070 T-34s are thought to have been built. Only the later T-54/T-55 family beat it.', 'T-34'],
      [3750, 'Most TOW missiles trail a guidance wire 3,750m long.', 'BGM-71 TOW'],
      [4300, 'Britain sent 476 tanks into the Battle of Cambrai in November 1917.', 'Battle of Cambrai (1917)'],
      [5000, 'Some Russian tanks can fire a guided missile, the 9M119, up to 5,000m through their main gun.', '9M119 Svir/Refleks'],
      [5100, 'In 1991 a British Challenger 1 hit an Iraqi tank from about 5,100m. It is believed to be the longest tank-on-tank kill.', 'Challenger 1'],
      [6000, 'Flat out at 3.7 mph, a British tank of 1916 would have needed about an hour to get this far.', 'British heavy tanks of the First World War'],
      [7000, 'The Renault FT of 1917 had a top speed of 7 km/h, so this advance would take it an hour.', 'Renault FT'],
    ],
  },
  aircraft: {
    scene: 'plane', ...dist('km'), goal: 'the enemy airbase',
    zones: [[0, 'HOME AIRFIELD'], [1000, 'FARMLAND'], [2000, 'OPEN SEA'], [3000, 'FAR OCEAN'], [4000, 'HIGH PEAKS'], [5000, 'DESERT'], [6000, 'FRONT LINE'], [7000, 'ENEMY AIRBASE']],
    facts: [
      [10, 'The Wright brothers’ first powered flight went 37 metres, less than the wingspan of a Boeing 747.', 'Wright Flyer'],
      [37, 'Louis Blériot flew about this far in 1909 to make the first aeroplane crossing of the English Channel.', 'https://airandspace.si.edu/stories/editorial/bleriots-cross-channel-flight'],
      [370, 'Japan’s carriers were about this far from Oahu, 230 miles, when they launched the attack on Pearl Harbor.', 'https://www.nps.gov/articles/pearlattackww2.htm'],
      [617, 'No. 617 Squadron, the Dam Busters, sent 19 Lancasters to attack German dams with bouncing bombs in 1943.', 'Operation Chastise'],
      [1127, 'In 1947 Chuck Yeager broke the sound barrier in the Bell X-1 at Mach 1.06, about 1,127 km/h.', 'Bell X-1'],
      [1200, 'About how far the USS Hornet was from Japan when 16 bombers took off for the Doolittle Raid of 1942.', 'Doolittle Raid'],
      [1600, 'Israeli F-16s flew over 1,600 km to bomb an Iraqi nuclear reactor in 1981.', 'Operation Opera'],
      [1955, 'The B-52 bomber has been in US Air Force service since 1955.', 'Boeing B-52 Stratofortress'],
      [2400, 'At Taranto in 1940, 21 Swordfish biplanes made the first all-aircraft ship-to-ship naval attack.', 'Battle of Taranto'],
      [3040, 'Alcock and Brown flew this far in 1919, the first non-stop Atlantic flight. They landed in an Irish bog.', 'Transatlantic flight of Alcock and Brown'],
      [3701, 'In 1990 an SR-71 Blackbird crossed the United States, 3,701 km, in 64 minutes and 20 seconds.', 'Lockheed SR-71 Blackbird'],
      [4000, 'Israeli transport planes flew over 4,000 km to Entebbe in Uganda in 1976 and rescued 102 hostages.', 'Entebbe raid'],
      [5571, 'An SR-71 flew this far, New York to London, in under 1 hour 55 minutes in 1974.', 'Lockheed SR-71 Blackbird'],
      [5800, 'Charles Lindbergh flew this far alone in 1927, from New York to Paris, in 33 and a half hours.', 'Spirit of St. Louis'],
      [6100, 'About how far Vulcan bombers flew to raid the Falklands in 1982. Then they flew back: 16 hours in all.', 'Operation Black Buck'],
    ],
  },
  ships: {
    scene: 'ship', ...dist('nmi'), goal: 'the enemy harbour',
    zones: [[0, 'HOME PORT'], [1000, 'COASTAL WATERS'], [2000, 'OPEN OCEAN'], [3000, 'ICE FIELD'], [4000, 'STORM BELT'], [5000, 'ISLAND CHAIN'], [6000, 'MINEFIELD'], [7000, 'ENEMY HARBOUR']],
    facts: [
      [13, 'HMS Warspite hit a moving Italian battleship from about this far, 26,000 yards, in 1940.', 'https://www.guinnessworldrecords.com/world-records/longest-range-hit-by-a-ships-gun'],
      [18, 'The width of the Strait of Dover. In 1940 over 800 vessels brought 338,226 soldiers back from Dunkirk.', 'Dunkirk evacuation'],
      [180, 'HMS Victory, in service since 1778, is the world’s oldest naval vessel still in commission.', 'HMS Victory'],
      [300, 'The battleship Bismarck sank about this far west of Brest, in France, in May 1941.', 'Last battle of Bismarck'],
      [550, 'HMS Dreadnought is the only battleship confirmed to have sunk a submarine. She rammed it in 1915.', 'HMS Dreadnought (1906)'],
      [792, 'An Iowa-class battleship could cover this much sea in a single day at its top speed of 33 knots.', 'Iowa-class battleship'],
      [1500, 'The first submerged trip round the world was made in 1960 by the nuclear submarine USS Triton.', 'USS Triton (SSRN-586)'],
      [1958, 'On 3 August 1958 USS Nautilus became the first submarine to pass under the North Pole.', 'Operation Sunshine (USS Nautilus)'],
      [2150, 'USS Indianapolis averaged 29 knots for 74½ hours from San Francisco to Pearl Harbor in 1945: about this far.', 'USS Indianapolis (CA-35)'],
      [3000, 'From 1907 to 1909 the “Great White Fleet” of 16 US battleships sailed right round the world.', 'Great White Fleet'],
      [3770, 'The deepest wreck ever found, USS Samuel B. Roberts, lies 3,770 fathoms down: 6,895 metres.', 'USS Samuel B. Roberts (DE-413)'],
      [4800, 'Russia’s fleet sailed 18,000 nautical miles from the Baltic in 1904–05, then was crushed at Tsushima.', 'Battle of Tsushima'],
      [6600, 'In 1898 the battleship USS Oregon steamed over twice this far round South America in 66 days.', 'USS Oregon (BB-3)'],
    ],
  },
  equipment: {
    scene: 'soldier', ...dist('m'), goal: 'the enemy HQ', zones: LAND,
    facts: [
      [60, 'The bazooka was named after a comedian’s home-made musical instrument, because the two looked alike.', 'Bazooka'],
      [105, 'Britain’s PIAT anti-tank weapon had to be fired from about this close: 115 yards.', 'PIAT'],
      [274, 'In about 1914 a British instructor is said to have hit a target this far off 38 times in a minute, with a bolt-action rifle.', 'Mad minute'],
      [366, 'It has been suggested that a skilled medieval archer’s light flight arrow could reach 400 yards: about this far.', 'English longbow'],
      [620, 'Over 22 million M1 helmets were made in the United States by September 1945.', 'M1 helmet'],
      [947, 'About 75 million AK-47s are thought to have been made, and 100 million Kalashnikov-type rifles in all.', 'AK-47'],
      [1300, 'Britain had made its first million Brodie helmets by the summer of 1916.', 'Brodie helmet'],
      [1700, 'Over 17 million Lee–Enfield rifles are estimated to have been made.', 'Lee–Enfield'],
      [1800, 'The listed effective range of the Barrett M82 rifle.', 'Barrett M82'],
      [2286, 'US Marine Carlos Hathcock’s sniper shot from this far in 1967 stayed the record until 2002.', 'Longest recorded sniper kills'],
      [3540, 'A Canadian sniper made a record shot from this far in Iraq in 2017.', 'Longest recorded sniper kills'],
      [3800, 'In 2023 Viacheslav Kovalskyi, a 58-year-old Ukrainian, broke the sniper record from this far.', 'Longest recorded sniper kills'],
      [4800, 'About the greatest range of a Stinger missile, which one soldier can fire from the shoulder.', 'FIM-92 Stinger'],
      [5650, 'About the maximum range of the British L16 81mm mortar.', 'L16 81mm mortar'],
      [6500, 'Germany’s Paris Gun of 1918 could fire a shell twenty times this far: 130 km.', 'Paris Gun'],
    ],
  },
  map: {
    scene: 'map', label: 'TERRITORY', value: areaAt, unit: 'km²', fmt: (pos) => num(areaAt(pos)) + ' km²', gain: (points) => num(points * 1000) + ' km²', goal: 'the whole continent',
    zones: [[0, 'TINY STATE'], [500, 'SMALL COUNTRY'], [1500, 'RISING POWER'], [2800, 'REGIONAL POWER'], [4000, 'MAJOR POWER'], [5200, 'GREAT POWER'], [6400, 'NEAR-TOTAL CONTROL'], [7000, 'WHOLE CONTINENT']],
    facts: [
      [316, 'You start the size of Malta. The whole island was awarded the George Cross in 1942 for holding out under siege.', 'Malta'],
      [2586, 'The size of Luxembourg, which Germany invaded on 10 May 1940.', 'Luxembourg'],
      [12173, 'The size of the Falkland Islands, fought over by Argentina and Britain for 74 days in 1982.', 'Falklands War'],
      [17818, 'The size of Kuwait. Iraq overran it in about two days in August 1990.', 'Iraqi invasion of Kuwait'],
      [27000, 'The size of Crimea, which Russia seized from Ukraine in 2014.', 'Crimea'],
      [35000, 'About how much land Finland gave up to the Soviet Union in 1940 after the Winter War: 9% of the country.', 'Winter War'],
      [43094, 'The size of Denmark. Germany’s ground campaign there in 1940 lasted about six hours.', 'German invasion of Denmark (1940)'],
      [60000, 'The size of the Sinai Peninsula, which Israel captured from Egypt in the Six-Day War of 1967.', 'Sinai Peninsula'],
      [70000, 'About how much of its land in Europe Germany lost after the First World War: 13%.', 'https://encyclopedia.ushmm.org/content/en/article/world-war-i-treaties-and-reparations'],
      [76770, 'The Gadsden Purchase: how much land the United States bought from Mexico in 1854, for $10 million.', 'Gadsden Purchase'],
      [83879, 'The size of Austria, which Nazi Germany took over in March 1938 without a battle.', 'Anschluss'],
      [103125, 'The size of Iceland. Britain invaded it in 1940 with just 746 marines.', 'Invasion of Iceland'],
      [117000, 'About how much of Ukraine Russia held in December 2026, Crimea included: roughly 19% of the country.', 'https://www.russiamatters.org/news/russia-ukraine-war-report-card/russia-ukraine-war-report-card-dec-23-2026'],
      [244376, 'The size of the United Kingdom.', 'United Kingdom'],
      [301340, 'The size of Italy, where the Allies fought from 1943 to 1945.', 'Italy'],
      [385207, 'The size of Norway, which held out against Germany for two months in 1940.', 'Norway'],
      [551500, 'The size of mainland France with Corsica. Germany defeated it in six weeks in 1940.', 'Battle of France'],
      [603628, 'The size of Ukraine, with its internationally recognised borders.', 'Ukraine'],
      [652864, 'The size of Afghanistan. Soviet troops left in 1989 after almost ten years of war.', 'Afghanistan'],
      [695662, 'The size of Texas, which joined the United States in 1845.', 'Texas annexation'],
    ],
  },
};
export const modeOf = (round) => MODES[round?.mode === 'category' ? round.cat : 'map'];
export const zoneAt = (mode, pos) => mode.zones.filter(([at]) => at <= pos).at(-1)[1];
/** Facts passed on the way from one position to another. The first move also counts the starting line. */
export const factsBetween = (mode, from, to) => mode.facts.filter(([at]) => at <= mode.value(to) && (from === 0 ? to > 0 : at > mode.value(from)));
