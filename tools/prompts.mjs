// Every prompt, and the English Wikipedia categories its accepted answers come from.
// any: an article in at least one of these (subcategories included)
// depth: how many levels of subcategory to follow (6 if not given)
// all: and in every one of these    not: and in none of these
// add: article titles put in by hand. Titles taken out by hand are in drop.txt
const P = [];
const cat = (c) => (id, q, n, any, rest = {}) => P.push({ id: `${c}-${id}`, c, q, n, any: [any].flat(), ...rest });
const UK = 'the United Kingdom', US = 'the United States', SU = 'the Soviet Union';

const AFV = ['Armoured fighting vehicles', 'Tanks', 'Main battle tanks', 'Light tanks', 'Medium tanks', 'Heavy tanks', 'Armoured personnel carriers', 'Infantry fighting vehicles', 'Tank destroyers', 'Assault guns', 'Armoured cars', 'Scout cars', 'Reconnaissance vehicles', 'Self-propelled artillery', 'Self-propelled howitzers', 'Self-propelled anti-aircraft weapons', 'Half-tracks', 'Armoured recovery vehicles', 'Mine-resistant ambush protected vehicles', 'Infantry mobility vehicles'];
const allAfv = (country) => AFV.map((k) => `${k} of ${country}`);

const a = cat('armour');
a('ww2-uk', 'Name a British tank of the Second World War', 'prototypes count', `World War II tanks of ${UK}`, { add: ['Sherman Firefly', '17-pdr SP Achilles'] });
a('ww2-de', 'Name a German tank of the Second World War', 'prototypes and unbuilt designs count', 'World War II tanks of Germany');
a('ww2-su', 'Name a Soviet tank of the Second World War', 'prototypes count', `World War II tanks of ${SU}`);
a('ww2-us', 'Name an American tank of the Second World War', 'prototypes count', `World War II tanks of ${US}`);
a('ww2-jp', 'Name a Japanese tank of the Second World War', 'prototypes count', 'World War II tanks of Japan');
a('ww2-fr', 'Name a French tank of the Second World War', 'prototypes count', 'World War II tanks of France');
a('ww1', 'Name a tank of the First World War', 'prototypes and unbuilt designs count', ['France', 'Germany', 'Italy', 'Russia', UK, US].map((c) => `World War I tanks of ${c}`));
a('interwar', 'Name a tank from between the World Wars', 'any country', ['Tanks of the interwar period', ...['Germany', SU, UK, US].map((c) => `Interwar tanks of ${c}`)]);
a('mbt', 'Name a main battle tank', 'any country, any year', 'Main battle tanks');
a('light', 'Name a light tank', 'any country, any year', 'Light tanks');
a('medium', 'Name a medium tank', 'any country, any year', 'Medium tanks');
a('heavy', 'Name a heavy tank', 'any country, any year', ['Heavy tanks', 'Super-heavy tanks']);
a('superheavy', 'Name a super-heavy tank', 'unbuilt designs count', 'Super-heavy tanks');
a('tankette', 'Name a tankette', 'any country, any year', 'Tankettes');
a('amphib-tank', 'Name an amphibious tank', 'any country, any year', 'Amphibious tanks');
a('td', 'Name a tank destroyer', 'any country, any year', 'Tank destroyers');
a('assault-gun', 'Name an assault gun', 'any country, any year', 'Assault guns');
a('spg', 'Name a self-propelled gun, howitzer or rocket launcher', 'tracked or wheeled', ['Self-propelled howitzers', 'Self-propelled artillery']);
a('spaag', 'Name a self-propelled anti-aircraft weapon', 'gun and missile vehicles both count', 'Self-propelled anti-aircraft weapons');
a('armoured-car', 'Name an armoured car', 'military ones, any year', ['Armoured cars', 'Armoured cars by country', 'Armoured cars by period']);
a('ac-ww2', 'Name an armoured car of the Second World War', 'any country', 'World War II armoured cars');
a('apc', 'Name an armoured personnel carrier', 'wheeled or tracked', ['Armoured personnel carriers', 'Wheeled armoured personnel carriers', 'Tracked armoured personnel carriers', 'Amphibious armoured personnel carriers']);
a('apc-wheeled', 'Name a wheeled armoured personnel carrier', 'any country, any year', 'Wheeled armoured personnel carriers');
a('apc-tracked', 'Name a tracked armoured personnel carrier', 'any country, any year', 'Tracked armoured personnel carriers');
a('ifv', 'Name an infantry fighting vehicle', 'any country, any year', 'Infantry fighting vehicles');
a('mrap', 'Name a mine-resistant vehicle', 'MRAPs and similar', 'Mine-resistant ambush protected vehicles');
a('halftrack', 'Name a military half-track', 'any country, any year', 'Half-tracks');
a('recon', 'Name an armoured reconnaissance vehicle', 'any country, any year', 'Reconnaissance vehicles');
a('arv', 'Name an armoured recovery vehicle', 'any country, any year', 'Armoured recovery vehicles');
a('engineer', 'Name a military engineering vehicle', 'bridge-layers and mine-clearers count', ['Military engineering vehicles', 'Armoured vehicle-launched bridges']);
a('amphib', 'Name an amphibious military vehicle', 'any country, any year', ['Amphibious military vehicles', 'Amphibious armoured fighting vehicles']);
a('airborne', 'Name an armoured vehicle made for airborne troops', 'any country, any year', ['Airborne fighting vehicles', 'Airborne tanks']);
a('cold-su', 'Name a Soviet armoured vehicle of the Cold War', 'tanks, carriers and guns count', `Cold War armoured fighting vehicles of ${SU}`);
a('cold-us', 'Name an American armoured vehicle of the Cold War', 'tanks, carriers and guns count', `Cold War armored fighting vehicles of ${US}`);
a('cold-uk', 'Name a British armoured vehicle of the Cold War', 'tanks, carriers and guns count', `Cold War armoured fighting vehicles of ${UK}`);
a('fr', 'Name a French armoured fighting vehicle', 'any type, any year', allAfv('France'));
a('il', 'Name an Israeli armoured fighting vehicle', 'any type, any year', allAfv('Israel'));
a('za', 'Name a South African military vehicle', 'any type, any year', [...allAfv('South Africa'), 'Military vehicles of South Africa', 'Armoured personnel carriers of South Africa', 'Self-propelled artillery of South Africa']);
a('se', 'Name a Swedish armoured fighting vehicle', 'any type, any year', allAfv('Sweden'));
a('cn', 'Name a Chinese armoured fighting vehicle', 'any type, any year', allAfv('China'));

const f = cat('aircraft');
f('ww2-uk-ftr', 'Name a British fighter first built in the 1930s or 1940s', 'prototypes count', ['1930s British fighter aircraft', '1940s British fighter aircraft']);
f('ww2-de-ftr', 'Name a German fighter first built in the 1930s or 1940s', 'prototypes count', ['1930s German fighter aircraft', '1940s German fighter aircraft']);
f('ww2-us-ftr', 'Name an American fighter first built in the 1930s or 1940s', 'prototypes count', ['1930s United States fighter aircraft', '1940s United States fighter aircraft']);
f('ww2-jp-ftr', 'Name a Japanese fighter first built in the 1930s or 1940s', 'prototypes count', ['1930s Japanese fighter aircraft', '1940s Japanese fighter aircraft']);
f('ww2-su-ftr', 'Name a Soviet fighter first built in the 1930s or 1940s', 'prototypes count', ['1930s Soviet fighter aircraft', '1940s Soviet fighter aircraft']);
f('ww2-us-bmr', 'Name an American bomber first built in the 1930s or 1940s', 'prototypes count', ['1930s United States bomber aircraft', '1940s United States bomber aircraft']);
f('ww2-uk-bmr', 'Name a British bomber first built in the 1930s or 1940s', 'prototypes count', ['1930s British bomber aircraft', '1940s British bomber aircraft']);
f('ww2-de-bmr', 'Name a German bomber first built in the 1930s or 1940s', 'prototypes count', ['1930s German bomber aircraft', '1940s German bomber aircraft']);
f('ww1-ftr', 'Name a fighter first built in the 1910s', 'any country', '1910s fighter aircraft');
f('ww1-bmr', 'Name a bomber first built in the 1910s', 'any country', '1910s bomber aircraft');
f('cold-us-ftr', 'Name an American fighter first built in the 1950s, 60s or 70s', 'prototypes count', ['1950s United States fighter aircraft', '1960s United States fighter aircraft', '1970s United States fighter aircraft']);
f('cold-su-ftr', 'Name a Soviet fighter first built in the 1950s, 60s or 70s', 'prototypes count', ['1950s Soviet fighter aircraft', '1960s Soviet fighter aircraft', '1970s Soviet fighter aircraft']);
f('cold-uk', 'Name a British military aircraft first built in the 1950s', 'any role', ['1950s British fighter aircraft', '1950s British bomber aircraft', '1950s British military transport aircraft', '1950s British military trainer aircraft', '1950s British military reconnaissance aircraft', '1950s British attack aircraft', '1950s British military utility aircraft', '1950s British anti-submarine aircraft']);
f('modern-ftr', 'Name a fighter first built in 1980 or later', 'any country', ['1980s fighter aircraft', '1990s fighter aircraft', '2000s fighter aircraft', '2010s fighter aircraft', '2020s fighter aircraft']);
f('strategic', 'Name a strategic bomber', 'any country, any year', 'Strategic bombers');
f('stealth', 'Name a stealth aircraft', 'drones and prototypes count', 'Stealth aircraft');
f('attack-heli', 'Name an attack helicopter', 'any country, any year', 'Attack helicopters');
f('mil-heli', 'Name a military helicopter', 'any country, any year', 'Military helicopters');
f('uav', 'Name a military drone', 'any country, any year', 'Unmanned military aircraft');
f('carrier', 'Name an aircraft that operates from aircraft carriers', 'any country, any year', 'Carrier-based aircraft');
f('seaplane', 'Name a military flying boat', 'any country, any year', 'Flying boats', { all: ['Military aircraft'] });
f('transport', 'Name a military transport aircraft', 'any country, any year', 'Military transport aircraft');
f('trainer', 'Name a military trainer aircraft', 'any country, any year', 'Military trainer aircraft');
f('aew', 'Name an airborne early warning aircraft', 'any country, any year', 'AWACS aircraft');
f('tanker', 'Name a tanker aircraft used for air-to-air refuelling', 'any country, any year', 'Military tanker aircraft');
f('patrol', 'Name a maritime patrol aircraft', 'any country, any year', 'Patrol aircraft');
f('vtol', 'Name an aircraft, not a helicopter, that can take off vertically', 'jets and tiltrotors count', ['VTOL aircraft', 'Tiltrotor aircraft'], { depth: 1, not: ['Helicopters'] });
f('lockheed', 'Name a Lockheed or Lockheed Martin aircraft', 'civil ones count too', ['Lockheed aircraft', 'Lockheed Martin aircraft']);
f('boeing', 'Name a Boeing aircraft', 'civil ones count too', 'Boeing aircraft');
f('mig', 'Name a Mikoyan-Gurevich or Mikoyan (MiG) aircraft', 'any year', ['Mikoyan aircraft', 'Mikoyan-Gurevich aircraft']);
f('sukhoi', 'Name a Sukhoi aircraft', 'any year', 'Sukhoi aircraft');
f('tupolev', 'Name a Tupolev aircraft', 'civil ones count too', 'Tupolev aircraft');
f('hawker', 'Name a Hawker or Hawker Siddeley aircraft', 'civil ones count too', ['Hawker aircraft', 'Hawker Siddeley aircraft']);
f('dehav', 'Name a de Havilland aircraft', 'civil ones count too', 'De Havilland aircraft');
f('grumman', 'Name a Grumman aircraft', 'civil ones count too', ['Grumman aircraft', 'Northrop Grumman aircraft']);
f('messer', 'Name a Messerschmitt aircraft', 'prototypes count', 'Messerschmitt aircraft');
f('junkers', 'Name a Junkers aircraft', 'civil ones count too', 'Junkers aircraft');
f('mitsu', 'Name a Mitsubishi aircraft', 'civil ones count too', 'Mitsubishi aircraft');
f('dassault', 'Name a Dassault aircraft', 'the firm’s earlier Bloch aircraft count too', ['Dassault aircraft']);
f('glider', 'Name a military glider', 'any country, any year', 'Military gliders');

const s = cat('ships');
s('bb-uk', 'Name a Royal Navy battleship', 'steam era, by ship or class name', ['Battleships of the Royal Navy', `Battleships of ${UK}`]);
s('bb-us', 'Name a United States Navy battleship', 'by ship or class name', ['Battleships of the United States Navy', 'Battleships of the United States']);
s('bb-de', 'Name a German battleship', 'any era, by ship or class name', ['Battleships of the Imperial German Navy', 'Battleships of the Kriegsmarine', 'Battleships of Germany']);
s('bb-jp', 'Name a Japanese battleship', 'by ship or class name', ['Battleships of the Imperial Japanese Navy', 'Battleships of Japan']);
s('bb-fr', 'Name a French battleship', 'by ship or class name', ['Battleships of the French Navy', 'Battleships of France']);
s('bb-it', 'Name an Italian battleship', 'by ship or class name', ['Battleships of the Regia Marina', 'Battleships of Italy']);
s('bb-ru', 'Name a Russian or Soviet battleship', 'by ship or class name', ['Battleships of the Imperial Russian Navy', 'Battleships of Russia', `Battleships of ${SU}`]);
s('bc', 'Name a battlecruiser', 'by ship or class name', ['Battlecruisers', 'Battlecruiser classes']);
s('cv-us', 'Name a United States Navy aircraft carrier', 'by ship or class name', ['Aircraft carriers of the United States Navy', 'Aircraft carriers of the United States']);
s('cv-uk', 'Name a Royal Navy aircraft carrier', 'by ship or class name', ['Aircraft carriers of the Royal Navy', `Aircraft carriers of ${UK}`]);
s('cv-jp', 'Name a Japanese aircraft carrier', 'by ship or class name', ['Aircraft carriers of the Imperial Japanese Navy', 'Aircraft carriers of Japan']);
s('cve', 'Name an escort carrier', 'any navy, by ship or class name', 'Escort carriers');
s('ssn-cls', 'Name a class of nuclear-powered submarine', 'any navy', ['Nuclear-powered submarines'], { re: 'class' });
s('ssbn', 'Name a ballistic missile submarine', 'any navy, by ship or class name', 'Ballistic missile submarines');
s('uboat-type', 'Name a type or class of German submarine', 'any era', ['Submarine classes', 'Submarines of Germany', 'World War I submarines of Germany', 'World War II submarines of Germany', 'Cold War submarines of Germany'], { re: '(German Type|Type .* submarine)' });
s('ss-uk', 'Name a class of Royal Navy submarine', 'any era', ['Submarine classes of the British Royal Navy', 'Submarines of the Royal Navy'], { re: 'class' });
s('ss-us', 'Name a class of United States Navy submarine', 'any era', ['Submarine classes of the United States Navy', 'Submarines of the United States Navy'], { re: 'class' });
s('dd-uk', 'Name a class of Royal Navy destroyer', 'any era', 'Destroyers of the Royal Navy', { re: 'class' });
s('dd-us', 'Name a class of United States Navy destroyer', 'any era', 'Destroyers of the United States Navy', { re: 'class' });
s('dd-jp', 'Name a class of Japanese destroyer', 'any era', ['Destroyers of the Imperial Japanese Navy', 'Destroyers of Japan', 'Destroyers of the Japan Maritime Self-Defense Force'], { re: 'class' });
s('ff', 'Name a class of frigate', 'any navy, any era', 'Frigate classes', { re: 'class', depth: 0 });
s('corvette', 'Name a class of corvette', 'any navy, any era', 'Corvette classes', { re: 'class', depth: 0 });
s('ca-uk', 'Name a class of Royal Navy cruiser', 'any era', 'Cruisers of the Royal Navy', { re: 'class' });
s('ca-us', 'Name a United States Navy cruiser', 'by ship or class name', ['Cruisers of the United States Navy']);
s('ca-de', 'Name a German cruiser', 'any era, by ship or class name', ['Cruisers of the Imperial German Navy', 'Cruisers of the Kriegsmarine', 'Cruisers of Germany']);
s('ironclad', 'Name an ironclad warship', 'any navy, by ship or class name', ['Ironclad warships', 'Ironclad classes']);
s('monitor', 'Name a monitor warship', 'any navy, by ship or class name', ['Monitor classes', 'Monitors by navy', 'Monitors by period']);
s('sol-uk', 'Name a Royal Navy ship of the line', 'sailing battleships', 'Ships of the line of the Royal Navy');
s('frig-sail', 'Name a sailing frigate of the United States Navy', 'by ship name', 'Sailing frigates of the United States Navy');
s('museum', 'Name a museum ship in the United States', 'warships and civil ships count', 'Museum ships in the United States');
s('amphib', 'Name a class of amphibious warfare ship', 'any navy', ['Amphibious warfare vessel classes', 'Amphibious warfare vessels'], { re: 'class' });
s('mine', 'Name a class of mine warfare ship', 'minesweepers, minehunters and minelayers', 'Mine warfare vessel classes', { re: 'class' });
s('pearl', 'Name a ship that was at Pearl Harbor when it was attacked', 'by ship name', ['Ships present during the attack on Pearl Harbor']);
s('sol-fr', 'Name a French Navy ship of the line', 'sailing battleships', ['Ships of the line of the French Navy', 'Ships of the line of France']);
s('ss-ru', 'Name a class of Russian or Soviet submarine', 'any era, NATO names count', 'Submarine classes of the Russian and Soviet Navy', { re: 'class|submarine' });
s('ca-jp', 'Name a Japanese cruiser', 'any era, by ship or class name', ['Cruisers of the Imperial Japanese Navy', 'Cruisers of Japan']);
s('types', 'Name a type of warship', 'a kind of ship, not a class or a named ship', [], { add: ['Battleship', 'Pre-dreadnought battleship', 'Dreadnought', 'Battlecruiser', 'Cruiser', 'Heavy cruiser', 'Light cruiser', 'Armored cruiser', 'Protected cruiser', 'Scout cruiser', 'Unprotected cruiser', 'Torpedo cruiser', 'Armed merchantman', 'Destroyer', 'Destroyer escort', 'Destroyer leader', 'Frigate', 'Corvette', 'Sloop-of-war', 'Submarine', 'Attack submarine', 'Ballistic missile submarine', 'Midget submarine', 'Aircraft carrier', 'Escort carrier', 'Light aircraft carrier', 'Helicopter carrier', 'Seaplane tender', 'Amphibious assault ship', 'Landing Ship, Tank', 'Landing craft', 'Dock landing ship', 'Littoral combat ship', 'Minesweeper', 'Minehunter', 'Minelayer', 'Gunboat', 'River gunboat', 'Torpedo boat', 'Fast attack craft', 'Missile boat', 'Patrol boat', 'Submarine chaser', 'Monitor (warship)', 'Ironclad warship', 'Ship of the line', 'Man-of-war', 'Galleon', 'Carrack', 'Galley', 'Galleass', 'Trireme', 'Bireme', 'Liburna', 'Dromon', 'Longship', 'Fire ship', 'Bomb vessel', 'Brig', 'Post ship', 'Xebec', 'Turtle ship', 'Panokseon', 'Atakebune', 'Q-ship', 'Coastal defence ship', 'Arsenal ship', 'Guided-missile destroyer', 'Aviso', 'Razee'] });
s('hospital', 'Name a hospital ship', 'any country', 'Hospital ships');
s('galleon', 'Name a galleon or carrack', 'by ship name', ['Galleons', 'Carracks', 'Galleons of Spain']);
s('raider', 'Name an auxiliary cruiser or commerce raider', 'any navy, by ship name', ['Auxiliary cruisers', 'Commerce raiders']);

const e = cat('equipment');
e('assault-rifle', 'Name an assault rifle', 'any country, any year', 'Assault rifles');
e('bolt', 'Name a bolt-action rifle', 'any country, any year', 'Bolt-action rifles');
e('smg', 'Name a submachine gun', 'any country, any year', 'Submachine guns');
e('mg', 'Name a machine gun', 'light, medium or heavy', 'Machine guns');
e('pistol', 'Name a semi-automatic pistol', 'any country, any year', 'Semi-automatic pistols');
e('sniper', 'Name a sniper rifle', 'any country, any year', 'Sniper rifles');
e('sam', 'Name a surface-to-air missile', 'any country, any year', 'Surface-to-air missiles');
e('atgm', 'Name an anti-tank guided missile', 'any country, any year', 'Anti-tank guided missiles');
e('aam', 'Name an air-to-air missile', 'any country, any year', 'Air-to-air missiles');
e('ashm', 'Name an anti-ship missile', 'any country, any year', ['Anti-ship missiles', 'Anti-ship cruise missiles']);
e('icbm', 'Name a ballistic missile', 'any range', 'Ballistic missiles', { not: ['Cruise missiles', 'Surface-to-air missiles'] });
e('torpedo', 'Name a torpedo', 'any country, any year', 'Torpedoes');
e('mrl', 'Name a multiple rocket launcher', 'any country, any year', 'Multiple rocket launchers');
e('atgun', 'Name an anti-tank gun', 'any country, any year', 'Anti-tank guns');
e('launcher', 'Name a shoulder-fired rocket launcher or recoilless weapon', 'guided missiles do not count', ['Anti-tank rockets', 'Recoilless rifles', 'Rocket-propelled grenade launchers'], { not: ['Anti-tank guided missiles', 'Surface-to-air missiles'] });
e('musket', 'Name a musket, flintlock or muzzle-loading gun', 'hand-held firearms, any country', ['Muskets', 'Rifled muskets', 'Muzzleloaders', 'Flintlock firearms']);
e('siege', 'Name a siege engine or piece of ancient artillery', 'types and famous examples both count', ['Siege engines', 'Ancient artillery', 'Medieval artillery']);
e('helmet', 'Name a combat helmet', 'any country, any era', ['Combat helmets', 'Medieval helmets', 'Ancient helmets', 'Ancient Greek helmets', 'Ancient Roman helmets']);
e('polearm', 'Name a polearm or spear', 'any country, any era', ['Polearms', 'Spears']);
e('sword', 'Name a type of sword or dagger', 'not a famous individual sword', ['Daggers', 'Ancient swords', 'European swords', 'Asian swords', 'African swords', 'Japanese sword types', 'Middle Eastern swords', 'Medieval European swords', 'Early Modern European swords', 'Renaissance-era swords', 'Modern European swords'], { not: ['Mythological swords', 'Fictional swords', 'Individual Japanese swords'] });

// Real answers that Wikipedia keeps outside the categories above, checked against each article's own short description.
const MORE = {
  'armour-ifv': ['FV510 Warrior', 'Bionix (family of armoured fighting vehicles)', 'NM135', 'Begleitpanzer 57 AIFSV'],
  'armour-mbt': ['M47 Patton'],
  'armour-light': ['Panzer I', 'Panzer II', 'Stridsvagn 74', 'Char D1', 'Landsverk L-100 and 101', 'Landsverk L-5', 'Panzer I Ausf. F', 'Christie M1931'],
  'armour-medium': ['T-62', 'Char G1', 'Stridsvagn m/42', 'Landsverk L-10', 'Chrysler TV-8', '14TP', 'T42 medium tank', 'Landsverk L-30', 'VT tank'],
  'armour-heavy': ['A7V', 'FCM 1A', 'SOMUA SM'],
  'armour-td': ['SK-105 Kürassier', '44M Zrínyi I'],
  'armour-apc': ['Boxer (armoured fighting vehicle)', 'Bushmaster Protected Mobility Vehicle', 'BvS10', 'M3 half-track', 'Sd.Kfz. 250', 'RG-12', 'Bison and Coyote armoured vehicles', 'K200 KIFV', 'RCV-9', 'RG-19', 'Overvalwagen'],
  'armour-armoured-car': ['Ferret armoured car', 'KNDS Fennek', 'BA-64', 'Inguar-3'],
  'armour-spg': ['M56 Scorpion', 'Gun Carrier Mark I', 'M21 mortar carrier'],
  'armour-spaag': ['Pz. Sfl. IVc'],
  'armour-assault-gun': ['Infanterikanonvagn 91', "Canon d'assaut Lorraine", 'T28 super-heavy tank', 'Tortoise heavy assault tank'],
  'armour-mrap': ['Otokar Cobra', 'Medium Mine Protected Vehicle', 'BPM-97', 'Pookie (vehicle)', 'RG-35', 'Nurol Ejder', 'Iraqi Light Armored Vehicle', 'Didgori-3', 'Burraq MRAP vehicle', 'Hunter TR-12', 'Typhoon (armored fighting vehicles family)', 'Gila APC', 'KMRAP', 'VP11', 'Katmerciler Hızır', 'Mildef Tarantula HMAV', 'Temsah 1', 'Temsah 2', 'Temsah 4', 'Temsah 6', 'KrAZ Cougar', 'KrAZ Cobra'],
  'armour-arv': ['SOMUA MCG', 'FV434'],
  'ships-ironclad': ['HMS Scorpion (1863)', 'HMS Wivern (1863)', 'HMS Warrior (1860)', 'HMS Dreadnought (1875)', 'HMS Vanguard (1870)', 'HMS Colossus (1882)', 'HMS Black Prince (1861)', 'HMS Triumph (1870)', 'HMS Iron Duke (1870)', 'USS Passaic (1862)', 'USS Patapsco (1862)', 'HNLMS Buffel', 'USS Montauk (1862)', 'USS Camanche (1864)', 'USS Sangamon (1862)', 'HMS Resistance (1861)', 'HMS Prince Consort', 'HMS Ocean (1863)', 'HMS Royal Alfred', 'HMS Bellerophon (1865)', 'HMS Penelope (1867)', 'HMS Repulse (1868)', 'HMS Hercules (1868)', 'Audacious-class ironclad', 'HMS Hotspur (1870)', 'HMS Sultan (1870)', 'HMS Temeraire (1876)', 'HMS Orion (1879)', 'Ajax-class ironclad', 'HMS Inflexible (1876)', 'HMS Ajax (1880)', 'HMS Agamemnon (1879)', 'Colossus-class ironclad', 'HMS Edinburgh (1882)', 'HMS Hero (1885)', 'Passaic-class monitor', 'Casco-class monitor', 'Canonicus-class monitor', 'HMS Neptune (1874)', 'Italia-class ironclad', 'Re Umberto-class ironclad', 'Italian ironclad Re Umberto', 'Italian ironclad Sicilia', 'Italian ironclad Sardegna', 'Italian ironclad Italia', 'Ruggiero di Lauria-class ironclad', 'Italian ironclad Andrea Doria', 'Pará-class monitor', 'Milwaukee-class monitor', 'HMS Devastation (1871)', 'HMS Thunderer (1872)', 'HMS Captain (1869)', 'HMS Monarch (1868)', 'HMS Minotaur (1863)', 'HMS Agincourt (1865)', 'HMS Northumberland (1866)', 'HMS Achilles (1863)', 'HMS Hector (1862)', 'HMS Valiant (1863)', 'HMS Defence (1861)', 'HMS Royal Oak (1862)', 'HMS Royal Sovereign (1857)', 'HMS Lord Clyde', 'HMS Lord Warden', 'HMS Swiftsure (1870)', 'HMS Invincible (1869)', 'HMS Audacious (1869)', 'HMS Superb (1875)', 'HMS Belleisle (1876)', 'HMS Collingwood (1882)', 'HMS Victoria (1887)', 'HMVS Cerberus', 'Italian ironclad Enrico Dandolo', 'Italian ironclad Lepanto'],
  'ships-ssbn': ["L'Invincible-class submarine"],
  'ships-monitor': ['Russian monitor Novgorod', 'Rhein-class monitor', 'HDMS Gorm', 'Russian monitor Smerch', 'Russian monitor Vitse-admiral Popov'],
  'aircraft-uav': ['Baykar Bayraktar TB2', 'Elbit Hermes 450', 'IAI Heron', 'AeroVironment Switchblade', 'Sikorsky Cypher', 'Northrop BQM-74 Chukar', 'Boeing X-46', 'Boeing Insitu MQ-27 ScanEagle', 'Boeing X-50 Dragonfly', 'Lockheed Martin Desert Hawk', 'Northrop Grumman MQ-8 Fire Scout', 'Northrop Grumman Switchblade', 'Ryan Firebee', 'Tupolev Tu-123', 'Tupolev Tu-141', 'Northrop Grumman Bat', 'MMIST CQ-10 SnowGoose', 'ST Aero FanTail', 'AeroVironment SkyTote', 'Lockheed MQM-105 Aquila', 'Boeing Phantom Eye', 'KQ-X', 'IAI Panther', 'Naval Aircraft Factory TDN', 'Lockheed Martin X-56', 'Northrop Grumman MQ-8C Fire Scout', 'Baykar Bayraktar KALKAN', 'Baykar Bayraktar TB3', 'Rudrastra', 'Griffon Aerospace Valiant'],
  'aircraft-mil-heli': ['Sikorsky S-70', 'Sikorsky S-61', 'Kellett XR-10', 'Mil Mi-22 (1965)', 'HH-47 CSAR-X prototype'],
  'aircraft-vtol': ['Lockheed Martin F-35 Lightning II', 'Lockheed XV-4 Hummingbird', 'Sikorsky XV-2', 'Convair Model 200'],
  'equipment-mg': ['PK machine gun', 'Type 1 heavy machine gun', 'ARES FMG'],
  'equipment-assault-rifle': ['LMT Modular Ambidextrous Rifle System'],
  'equipment-smg': ['Gepard (submachine gun)'],
  'equipment-aam': ['Shahab-e-Saqeb (missile)'],
  'equipment-ashm': ['SUM-N-2 Grebe', 'LRAShM (missile)'],
  'equipment-icbm': ['MGM-31 Pershing', 'Persian Gulf (missile)', 'Kh-15'],
  'armour-ww2-de': ['Panzer II', 'Panzer I'],
  'armour-ww2-su': ['IS-2', 'IS-3'],
  'armour-ww2-fr': ['Char D2'],
  'armour-ww1': ['Renault FT', 'British heavy tanks of the First World War'],
  'armour-apc-wheeled': ['Boxer (armoured fighting vehicle)', 'Bushmaster Protected Mobility Vehicle'],
  'armour-recon': ['Fox armoured reconnaissance vehicle'],
  'aircraft-ww2-uk-ftr': ['De Havilland Mosquito'],
  'aircraft-ww2-de-bmr': ['Focke-Wulf Fw 200 Condor'],
  'aircraft-strategic': ['Boeing B-29 Superfortress', 'Convair B-36 Peacemaker', 'Avro Lancaster', 'Boeing B-17 Flying Fortress', 'Consolidated B-24 Liberator', 'Handley Page Halifax', 'Short Stirling', 'Boeing B-50 Superfortress', 'Tupolev Tu-4', 'Avro Lincoln'],
  'aircraft-seaplane': ['ShinMaywa US-2', 'Beriev Be-12'],
  'aircraft-aew': ['Fairey Gannet'],
  'ships-uboat-type': ['Type II submarine'],
  'ships-galleon': ['Vasa (ship)', 'Santa María (ship)', 'Nuestra Señora de Atocha', 'English ship Revenge (1577)'],
  'equipment-sniper': ['Accuracy International AWM', 'Accuracy International Arctic Warfare'],
  'equipment-launcher': ['Panzerfaust', 'PIAT', 'Mk 153 Shoulder-Launched Multipurpose Assault Weapon', 'Panzerschreck', 'Bazooka'],
  'equipment-atgun': ['Ordnance QF 17-pounder', 'Ordnance QF 2-pounder', 'Ordnance QF 6-pounder', '8.8 cm Flak 18/36/37/41', '37 mm gun M3'],
  'equipment-musket': ['Arquebus', 'Musket'],
  'equipment-polearm': ['Spear'],
  'equipment-sword': ['Dagger'],
  'equipment-helmet': ['Morion (helmet)'],
};
for (const p of P) if (MORE[p.id]) p.add = [...(p.add || []), ...MORE[p.id]];
// Articles that sit in a category above but do not fit the wording of the prompt. Tested against "Title | short description".
export const OMIT = {
  'ships-uboat-type': /^(Type 0\d\d|Japanese|Type [A-FJ]\d? submarine|Type A Mod|Type Large MS)/,
  'aircraft-aew': /^Ilyushin Il-76 \|/,
  'aircraft-cold-uk': /^Hawker Sea Fury \|/,
  'ships-bb-jp': /aircraft carrier/,
  'ships-raider': /crisis|Sinking/,
  // Wikipedia files the aircraft of firms bought later, or of a parent company, under the maker's name too
  'aircraft-lockheed': /^(?!.*(Lockheed|General Dynamics F-16|A-12 Avenger|MV-75))/,
  'aircraft-boeing': /^(?!.*(Boeing|McDonnell Douglas))/,
  'aircraft-hawker': /^(?!.*(Hawker|Harrier))/,
  'aircraft-messer': /^(?!(.*Messerschmitt|BFW M))/,
  'aircraft-mitsu': /^Kawanishi/,
  'aircraft-grumman': /^(?!.*Grumman|Northrop B-2|L3Harris EA-37B)/,
  'aircraft-junkers': /^Colombian/,
  'aircraft-dehav': /^(Hawker|British Aerospace|Canadair|Thruxton|Cierva)/,
  'aircraft-mil-heli': /^(Proxflyer|Unmanned Combat Armed Rotorcraft)/,
  'aircraft-vtol': /^Koun|helicopter aircraft$/,
  'armour-ww2-uk': /^FV300 Series/,
  'armour-ifv': /^(Sulu|Chaiseri|METİ|FV432|Bushmaster|BTR-3|K200|VPK-7829)|[Ii]nfantry mobility|multipurpose all-terrain/,
  'armour-spaag': /^Type 96 AA gun prime mover/,
  'armour-se': /[Cc]oastal artillery/,
  'ships-bb-uk': /[Ss]hip of the line/,
  'ships-bb-us': /^SMS/,
  'ships-cv-us': /^(HMS|French|Spanish)/,
  'ships-cv-uk': /^(HMS Orlionoch|HMS Aladar|(MV |SS )?Empire Mac)/,
  'ships-cv-jp': /destroyers?\b|Destroyer of|fleet oiler|Haruna-class|Shirane-class/,
  'ships-dd-us': /(German|Australian|Japan|Italian|Argentin|Brazil|Spanish|South Korean|Turkish|Greek|Norwegian|Taiwan|Republic of China|Mexican|Pakistan)/,
  'ships-dd-jp': /(patrol|torpedo) boat/,
  'ships-corvette': /brig|patrol vessel|gunboat/,
  'ships-ca-us': /[Gg]unboat|^(USS (Maine|Vesuvius|Mayflower|Panther)|SS )/,
  'ships-ca-jp': /Maru/,
  'ships-ca-de': /^SS |^Geier/,
  'ships-hospital': /^USS Qui Vive/,
  'ships-sol-uk': /storeship/,
  'equipment-launcher': /^Sondergerät/,
};
// Short names people say, where they are not part of a Wikipedia title or redirect.
export const NICKNAMES = {
  'Matilda II': ['Matilda', 'Matilda tank'], 'Fairey Battle': ['Battle'], 'Carl Gustaf 8.4 cm recoilless rifle': ['Carl Gustaf', 'Carl Gustav'], 'Submarine': ['U-boat'],
  'Char D2': ['D2'], 'ShinMaywa US-2': ['US-2'], 'Mk 153 Shoulder-Launched Multipurpose Assault Weapon': ['SMAW'], 'Type II submarine': ['Type II', 'Type 2'], 'Aircraft carrier': ['Carrier'],
  'Sherman Firefly': ['Firefly'], 'M3 Lee': ['Grant', 'Lee'], 'M4 Sherman': ['Sherman'], 'Type 97 Chi-Ha medium tank': ['Type 97'], 'Flakpanzer Gepard': ['Gepard'],
  'Panzerkampfwagen E-100': ['E-100', 'E100'], 'British heavy tanks of the First World War': ['Mark I', 'Mark I tank', 'Mark II tank', 'Mark III tank', 'Mother'], 'Renault FT': ['FT-17', 'Renault FT-17'],
  'Archer artillery system': ['Archer'], 'VBMR Griffon': ['Griffon'], 'EBRC Jaguar': ['Jaguar'], 'Combat Vehicle 90': ['CV90', 'CV 90', 'Strf 90'], 'Bushmaster Protected Mobility Vehicle': ['Bushmaster'], 'KNDS Fennek': ['Fennek'],
  "Véhicule de l'Avant Blindé": ['VAB'], 'Eitan AFV': ['Eitan'], 'BvS10': ['BvS 10'], 'Pansarbandvagn 302': ['Pbv 302'], 'Marder I': ['Marder'], 'Patria AMV': ['Patria'], 'Fox armoured reconnaissance vehicle': ['Fox'],
  'Nakajima Ki-84 Hayate': ['Frank'], 'Nakajima Ki-84': ['Frank'], 'Lockheed Martin F-35 Lightning II': ['F-35B', 'F-35A', 'F-35C'], 'Baykar Bayraktar TB2': ['TB2', 'Bayraktar'],
  'CSS Virginia': ['Merrimack', 'Merrimac'], 'PK machine gun': ['PKM', 'PK'], 'ArmaLite AR-15': ['AR-15'], 'Accuracy International AWM': ['AWM'], 'MGM-31 Pershing': ['Pershing'],
  'Bofors 37 mm anti-tank gun': ['Bofors 37', 'Bofors'], '37 mm gun M3': ['M3'], '8.8 cm Flak 18/36/37/41': ['88', 'Flak 88', 'Flak 36', '88mm', 'Flak 18'], 'Ordnance QF 17-pounder': ['17 pounder'], 'Ordnance QF 2-pounder': ['2 pounder'],
};
export default P;
