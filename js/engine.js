const sum = (a) => a.reduce((n, x) => n + x, 0),
  clamp = (n, max) => Math.max(0, Math.min(n, max)),
  round = Math.round;
const SQUAD_COUNT = 6;
const FRONT_DAMAGE = 0.85,
  FRONT_TARGET_SHARE = 0.8,
  BACK_OUTPUT = 1.12;
// Each element distribution selects exactly one bonus, independent of which element is repeated.
const formationPatterns = [
  { key: '5', name: 'รวมใจธาตุเดียว', bonus: { atk: 22, crit: 8 } },
  { key: '41', name: 'สี่ผู้พิทักษ์', bonus: { atk: 15, hp: 12 } },
  { key: '32', name: 'สองพลังประสาน', bonus: { atk: 12, def: 18 } },
  { key: '311', name: 'สามแกนนำ', bonus: { atk: 10, spd: 8 } },
  { key: '221', name: 'สองคู่คุ้มกัน', bonus: { hp: 15, def: 15 } },
  { key: '2111', name: 'จังหวะสี่ธาตุ', bonus: { crit: 12, spd: 10 } },
  { key: '11111', name: 'พรห้าธาตุ', bonus: { hp: 10, atk: 10, def: 10, spd: 5 } },
];
function formationRow(slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= TEAM_SIZE) return null;
  return slot < 3 ? 'back' : 'front';
}
function formationBonuses(team) {
  const counts = Array(elements.length).fill(0);
  for (const id of team) counts[heroes[id].e]++;
  const key = counts
    .filter(Boolean)
    .sort((a, b) => b - a)
    .join('');
  return formationPatterns.find((pattern) => pattern.key === key) ?? { key: '', name: '', bonus: {} };
}
// A single inventory row has one independent wearer per battle mode.
const STORY_GEAR = 'owner',
  FARM_GEAR = 'farmOwner';
const gearModes = [STORY_GEAR, FARM_GEAR];
const inUse = (item) => item.owner >= 0 || item.farmOwner >= 0;
const filmDefaults = {
  intro: true,
  ultimate: true,
  slow: true,
  camera: true,
  shake: true,
  full: true,
  idle: true,
};
const fresh = () => ({
  film: { ...filmDefaults },
  version: 5,
  frameId: 0,
  lastItemNumber: equipment.length,
  soldUpgrades: 0,
  soldMax: 0,
  lastFarm: null,
  lastRaid: null,
  gemFarmDay: '',
  gemFarmWins: 0,
  hardStars: 0,
  airaStars: 0,
  twinStars: 0,
  argusStars: 0,
  vesperaStars: 0,
  items: equipment.map(() => ({ owner: -1, farmOwner: -1, plus: 0 })),
  name: 'นักเดินทาง',
  avatarId: 0,
  awakeAvatar: false,
  awakened: false,
  tideAwakened: false,
  floraAwakened: false,
  lionAwakened: false,
  lunaAwakened: false,
  stones: 0,
  gold: 1200,
  gems: 500,
  team: [...starterTeam],
  squads: Array(SQUAD_COUNT).fill(null),
  activeSquad: null,
  roster: heroes.map((h) => ({ lv: starterTeam.includes(h.id) ? 1 : 0, bond: 0, star: h.rarity, copies: 0 })),
  stars: Array(stages.length).fill(0),
  claims: [],
  wins: 0,
  pulls: 0,
  pity: 0,
  sound: true,
  music: false,
  fast: false,
});
function ownsHero(g, id) {
  return Number.isInteger(id) && id >= 0 && id < heroes.length && g.roster[id]?.lv > 0;
}
function validTeam(g, team) {
  return (
    Array.isArray(team) &&
    team.length === TEAM_SIZE &&
    new Set(team).size === TEAM_SIZE &&
    [...team].every((id) => ownsHero(g, id))
  );
}
const validSquadSlot = (index) => Number.isInteger(index) && index >= 0 && index < SQUAD_COUNT;
function squadSnapshot(team, index, name) {
  const label = typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
  return { name: [...label].slice(0, 20).join('').trim() || 'ทีม ' + (index + 1), team: [...team] };
}
function activeSquad(g) {
  const matches = (squad) => squad?.team.every((id, i) => id === g.team[i]);
  // Two presets may deliberately share a lineup. Prefer the last one the player chose.
  if (validSquadSlot(g.activeSquad) && matches(g.squads[g.activeSquad])) return g.activeSquad;
  const index = g.squads.findIndex(matches);
  return index < 0 ? null : index;
}
function saveSquad(g, index, name) {
  if (!validSquadSlot(index) || !validTeam(g, g.team)) return false;
  g.squads[index] = squadSnapshot(g.team, index, name);
  g.activeSquad = index;
  return true;
}
function useSquad(g, index) {
  if (!validSquadSlot(index) || !validTeam(g, g.squads[index]?.team)) return false;
  g.team = [...g.squads[index].team];
  g.activeSquad = index;
  return true;
}
function deleteSquad(g, index) {
  if (!validSquadSlot(index) || !g.squads[index]) return false;
  g.squads[index] = null;
  g.activeSquad = activeSquad(g);
  return true;
}
function setAvatar(g, id, awake = false) {
  if (!ownsHero(g, id) || typeof awake !== 'boolean' || (awake && !isAwake(g, id))) return false;
  g.avatarId = id;
  g.awakeAvatar = awake;
  return true;
}
function awakeCost(id) {
  return awakeCosts[heroes[id]?.rarity] ?? 0;
}
function isAwake(g, id) {
  return Number.isInteger(id) && !!awakenings[id] && g[awakenings[id].key] === true && ownsHero(g, id) && g.roster[id].star === 6;
}
function awaken(g, id) {
  if (!Number.isInteger(id) || !awakenings[id] || !ownsHero(g, id) || g.roster[id].star !== 6 || isAwake(g, id)) return false;
  const price = awakeCost(id);
  if (!Number.isSafeInteger(g.stones) || g.stones < price) return false;
  g.stones -= price;
  g[awakenings[id].key] = true;
  return true;
}
function heroKit(g, id) {
  return isAwake(g, id) ? awakenings[id].kit : kits[id];
}
function heroPassive(g, id) {
  return isAwake(g, id) ? awakenings[id].passive : heroes[id].passive;
}
function unlockedFrame(g, id) {
  if (!Number.isInteger(id) || !frames[id]) return false;
  const f = frames[id];
  return id === 0 || (f.stage != null ? g.stars[f.stage] > 0 : g.claims.includes(f.task));
}
function frameHint(id) {
  const f = frames[id];
  return id === 0
    ? 'มีให้ตั้งแต่เริ่มเกม'
    : f.stage != null
      ? 'ผ่านด่าน ' + stages[f.stage].code + ' · ' + stages[f.stage].name
      : 'รับรางวัลภารกิจ “' + tasks[f.task][0] + '”';
}
function progress(g) {
  let worn = 0,
    forged = 0,
    master = 0,
    set = 0;
  const counts = Array(gearModes.length * heroes.length * collections.length).fill(0);
  for (let i = 0; i < g.items.length; i++) {
    const x = g.items[i];
    if (x.plus >= MASTER_FORGE_LEVEL) master++;
    forged += x.plus;
    if (!inUse(x)) continue;
    worn++;
    const group = gearAt(g, i).set;
    gearModes.forEach((mode, k) => {
      if (x[mode] < 0) return;
      const index = (k * heroes.length + x[mode]) * collections.length + group;
      if (++counts[index] === 3) set = 1;
    });
  }
  return {
    wins: g.wins,
    worn,
    gear: equipment.filter((e) => g.stars[e.stage]).length,
    forged: forged + g.soldUpgrades,
    master: master + g.soldMax,
    promoted: sum(g.roster.map((r, i) => r.star - heroes[i].rarity)),
    maxstars: g.roster.filter((r) => r.star === 6).length,
    trained: g.roster.filter((r) => r.lv >= 30).length,
    power: Math.max(teamScore(g), teamScore(g, g.team, FARM_GEAR)),
    set,
    pulls: g.pulls,
    own: g.roster.filter((r) => r.lv).length,
    levels: sum(g.roster.map((r) => Math.max(0, r.lv - 1))),
    stars: sum(g.stars),
    clear: g.stars.filter(Boolean).length,
  };
}
const AUTO_FARM_LEVEL = 25;
const playerLevel = (g) => 1 + g.stars.filter(Boolean).length;
const autoFarmAllowed = (g) => playerLevel(g) >= AUTO_FARM_LEVEL;
const autoFarmLabel = (g) => autoFarmAllowed(g) ? 'ฟาร์มอัตโนมัติ' : 'ปลดล็อกที่ Lv. ' + AUTO_FARM_LEVEL;
const hardAllowed = (g) => stages.every((_, i) => g.stars[i] > 0);
function readSave(data) {
  const g = JSON.parse(data),
    valid = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n <= max;
  if (
    ![1, 2, 3, 4, 5].includes(g.version) ||
    typeof g.name !== 'string' ||
    !g.name.trim() ||
    g.name.length > 28 ||
    !['gold', 'gems', 'wins', 'pulls'].every((k) => valid(g[k])) ||
    !valid(g.pity, 9) ||
    !['sound', 'music', 'fast'].every((k) => typeof g[k] === 'boolean')
  )
    throw Error('save');
  const legacy = g.version < 5;
  if (
    !Array.isArray(g.roster) ||
    (legacy ? g.roster.length !== 12 : ![25, heroes.length].includes(g.roster.length)) ||
    !g.roster.every((r) => valid(r.lv, MAX_LEVEL) && valid(r.bond, 5)) ||
    !Array.isArray(g.team) ||
    g.team.length !== (legacy ? 3 : TEAM_SIZE) ||
    new Set(g.team).size !== g.team.length ||
    !g.team.every((i) => valid(i, g.roster.length - 1) && g.roster[i].lv)
  )
    throw Error('team');
  const savedRosterSize = g.roster.length;
  // Older saves displayed the first team member. Keep that portrait when migrating.
  if (!ownsHero(g, g.avatarId)) g.avatarId = g.team[0];
  if (
    !Array.isArray(g.stars) ||
    (g.version === 1 ? g.stars.length !== 15 : ![30, stages.length].includes(g.stars.length)) ||
    !g.stars.every((v, i) => valid(v, 3) && (!i || !v || g.stars[i - 1])) ||
    !Array.isArray(g.claims) ||
    !g.claims.every((i) => valid(i, (legacy ? 24 : tasks.length) - 1))
  )
    throw Error('stage');
  g.stars.push(...Array(stages.length - g.stars.length).fill(0));
  if (g.version === 1) {
    g.items = equipment.map(() => ({ owner: -1, farmOwner: -1, plus: 0 }));
    g.roster.forEach((r, i) => {
      r.star = heroes[i].rarity;
      r.copies = r.bond;
    });
    g.version = 2;
  }
  if (savedRosterSize < heroes.length) {
    const newcomers = fresh().roster.slice(savedRosterSize);
    if (legacy) {
      // Keep the original three intact and train the two recruits to their average level.
      const level = round(sum(g.team.map((id) => g.roster[id].lv)) / g.team.length);
      newcomers[0].lv = newcomers[1].lv = level;
      g.team.push(12, 13);
    }
    g.roster.push(...newcomers);
  }
  if (!unlockedFrame(g, g.frameId)) g.frameId = 0;
  if (
    g.roster.some(
      (r, i) =>
        !valid(r.star, 6) ||
        r.star < heroes[i].rarity ||
        !valid(r.copies) ||
        (!r.lv && (r.star !== heroes[i].rarity || r.copies || r.bond)),
    )
  )
    throw Error('rank');
  // A pre-awakening save can already own a six-star Kai. The upgrade remains optional.
  if (g.hardStars === undefined) g.hardStars = 0;
  if (!valid(g.hardStars, 3)) throw Error('hard stars');
  if (g.airaStars === undefined) g.airaStars = 0;
  if (!valid(g.airaStars, 3) || (g.airaStars && !g.hardStars)) throw Error('aira stars');
  if (g.twinStars === undefined) g.twinStars = 0;
  if (!valid(g.twinStars, 3) || (g.twinStars && !g.airaStars)) throw Error('twin stars');
  if (g.argusStars === undefined) g.argusStars = 0;
  if (!valid(g.argusStars, 3) || (g.argusStars && !g.twinStars)) throw Error('argus stars');
  if (g.vesperaStars === undefined) g.vesperaStars = 0;
  if (!valid(g.vesperaStars, 3) || (g.vesperaStars && !g.argusStars)) throw Error('vespera stars');
  if (g.stones === undefined) g.stones = 0;
  if (!valid(g.stones)) throw Error('stones');
  awakenings.forEach(({ key }, id) => {
    if (g[key] === undefined) g[key] = false;
    if (typeof g[key] !== 'boolean' || (g[key] && !isAwake(g, id))) throw Error('awakening');
  });
  g.awakeAvatar = g.awakeAvatar === true && isAwake(g, g.avatarId);
  // Presets are optional. Drop only an invalid slot, never the rest of the account.
  const squads = Array.isArray(g.squads) ? g.squads : [];
  g.squads = Array.from({ length: SQUAD_COUNT }, (_, index) => {
    const squad = squads[index];
    return validTeam(g, squad?.team) ? squadSnapshot(squad.team, index, squad.name) : null;
  });
  g.activeSquad = activeSquad(g);
  if (
    !Array.isArray(g.items) ||
    g.items.length < equipment.length ||
    (g.version === 2 && g.items.length !== equipment.length)
  )
    throw Error('inventory');
  if (g.version < 4) {
    g.lastItemNumber = g.items.length;
    g.soldUpgrades = g.soldMax = 0;
    g.lastFarm = null;
    g.version = 4;
  }
  if (
    !valid(g.lastItemNumber) ||
    !valid(g.soldUpgrades) ||
    !valid(g.soldMax) ||
    g.soldMax * MASTER_FORGE_LEVEL > g.soldUpgrades
  )
    throw Error('history');
  g.lastItemNumber = Math.max(g.lastItemNumber, g.items.length);
  const used = new Set();
  let previous = equipment.length;
  for (let i = 0; i < g.items.length; i++) {
    const item = g.items[i];
    if (
      !item ||
      !valid(item.plus, MAX_FORGE) ||
      (item.unlockedAt !== undefined && !valid(item.unlockedAt, g.lastItemNumber))
    )
      throw Error('item');
    // Legacy saves start with their existing equipment in both modes.
    if (item.farmOwner === undefined) item.farmOwner = item.owner;
    if (item.forgeFails !== undefined && (!valid(item.forgeFails,20) || (!ownedGear(g,i) && item.forgeFails) || (item.plus===MAX_FORGE && item.forgeFails))) throw Error('forge pity');
    if (item.pinned !== undefined && typeof item.pinned !== 'boolean') throw Error('lock');
    if (
      item.sold !== undefined &&
      (item.sold !== true || i >= equipment.length || !g.stars[equipment[i].stage] || item.pinned)
    )
      throw Error('sale');
    if (i >= equipment.length) {
      item.serial ??= i + 1;
      if (!valid(item.serial, g.lastItemNumber) || item.serial <= previous) throw Error('serial');
      previous = item.serial;
      if (
        !valid(item.base, equipment.length - 1) ||
        !valid(item.rare, grades.length - 1) ||
        item.rare === 0 ||
        !item.sub ||
        Array.isArray(item.sub) ||
        typeof item.sub !== 'object' ||
        Object.keys(item.sub).length !== item.rare
      )
        throw Error('loot');
      for (const [key, v] of Object.entries(item.sub)) {
        const [low, high] = rollRange(item.rare, key);
        if (!Object.hasOwn(statNames, key) || !valid(v, high) || v < low) throw Error('roll');
      }
    }
    const e = gearAt(g, i);
    if (!ownedGear(g, i) && (item.plus || inUse(item) || item.pinned)) throw Error('locked');
    for (const mode of gearModes) {
      const wearer = item[mode];
      if (wearer === -1) continue;
      if (!valid(wearer, savedRosterSize - 1) || !g.roster[wearer].lv) throw Error('item');
      const slot = mode + ':' + wearer + ':' + e.slot;
      if (used.has(slot)) throw Error('duplicate slot');
      used.add(slot);
    }
  }
  g.version = 5;
  if (g.gemFarmDay === undefined) g.gemFarmDay = '';
  if (g.gemFarmWins === undefined) g.gemFarmWins = 0;
  if (typeof g.gemFarmDay !== 'string' || !/^(?:\d{4}-\d{2}-\d{2})?$/.test(g.gemFarmDay) ||
      !valid(g.gemFarmWins, gemDailyLimit)) throw Error('gem farm');
  if (g.lastFarm !== null) validateLastFarm(g, valid);
  // Older saves only tracked the latest equipment run.
  if (g.lastRaid === undefined) g.lastRaid = null;
  if (g.lastRaid !== null) {
    const r = g.lastRaid;
    if (
      !r ||
      !raidAllowed(g) ||
      !validRunGoal(r.goal) ||
      !valid(r.done, r.goal) ||
      !valid(r.wins, Math.min(r.done, g.wins))
    )
      throw Error('raid report');
    g.lastRaid = { goal: r.goal, done: r.done, wins: r.wins };
  }
  g.film = Object.fromEntries(
    Object.entries(filmDefaults).map(([key, base]) => [
      key,
      typeof g.film?.[key] === 'boolean' ? g.film[key] : base,
    ]),
  );
  return g;
}
function ready(g, i) {
  let t = tasks[i];
  return !g.claims.includes(i) && progress(g)[t[2]] >= t[3];
}
function claim(g, i) {
  if (!ready(g, i)) return false;
  g.claims.push(i);
  g.gold += tasks[i][4];
  g.gems += tasks[i][5];
  return true;
}
function draw(g, n, rnd = Math.random) {
  if (![1, 5].includes(n) || g.gems < 100 * n) return [];
  g.gems -= n * 100;
  return Array.from({ length: n }, () => {
    const roll = rnd(),
      tier = g.pity >= 9 || roll < 0.08 ? 2 : roll < 0.4 ? 1 : 0;
    g.pity = tier === 2 ? 0 : g.pity + 1;
    g.pulls++;
    // When a tier has missing heroes, prioritize a missing hero in that tier.
    let pool = heroes.filter((h) => h.rarity === tier + 3),
      missing = pool.filter((h) => !g.roster[h.id].lv);
    if (missing.length) pool = missing;
    const id = pool[Math.floor(rnd() * pool.length)].id,
      r = g.roster[id];
    if (!r.lv) {
      r.lv = 1;
      return { id, tag: 'ใหม่' };
    }
    r.bond = Math.min(5, r.bond + 1);
    if (r.star === 6) {
      g.gold += 350;
      return { id, tag: '+350 ทอง' };
    }
    r.copies++;
    return { id, tag: 'ตัวซ้ำ +1 · มี ' + r.copies };
  });
}
const cost = (lv) => 65 + lv * 18 + Math.max(0, lv - 20) * 14;
function upgrade(g, id) {
  const r = g.roster[id];
  if (!r.lv || r.lv >= MAX_LEVEL || g.gold < cost(r.lv)) return false;
  g.gold -= cost(r.lv);
  r.lv++;
  return true;
}
function needed(g, id) {
  const base = heroes[id].rarity;
  return copyCosts[base][g.roster[id].star - base] || 0;
}
function promote(g, id) {
  const r = g.roster[id],
    need = needed(g, id);
  if (!r.lv || !need || r.copies < need) return false;
  r.copies -= need;
  r.star++;
  if (r.star === 6) {
    g.gold += r.copies * 350;
    r.copies = 0;
  }
  return true;
}
function equipped(g, id, mode = STORY_GEAR) {
  const result = [];
  for (let i = 0; i < g.items.length; i++) if (g.items[i][mode] === id) result.push(gearAt(g, i));
  return result;
}
function sameSet(g, id, set, mode = STORY_GEAR) {
  return equipped(g, id, mode).filter((e) => e.set === set).length;
}
const forgePrices = [130, 225, 350, 510, 700, 900, 1100, 1300, 1500, 1700, 1950, 2200, 2450, 2700, 2950];
const MAX_FORGE = forgePrices.length;
// The original +5 milestone also counts sold items, recorded in old saves as soldMax.
const MASTER_FORGE_LEVEL = 5;
function modifier(e, plus) {
  // Preserve the original five steps and taper gains for the additional ten.
  const early = Math.min(plus, 5),
    late = plus - early,
    main = early * 3 + late * 2,
    minor = early + Math.floor(late / 2);
  return [
    { atk: 7 + main, crit: 2 + minor },
    { hp: 9 + main, def: 7 + main },
    { spd: 4 + early * 2 + late, atk: 3 + minor },
  ][e.slot];
}
const forgeCost = (p) => forgePrices[p];
// Quote only the levels this balance can pay for. Each step still goes through forge().
function forgePlan(plus, gold) {
  let end = plus,
    cost = 0;
  while (end < MAX_FORGE && cost + forgeCost(end) <= gold) {
    cost += forgeCost(end);
    end++;
  }
  return { end, cost };
}
const forgeRates=[100,100,100,95,90,80,70,60,55,50,45,40,35,30,25,20];
function forgeRate(item){return Math.min(100,(forgeRates[item.plus]??100)+5*(item.forgeFails||0))}
function forge(g, index, rng=Math.random) {
  const item = g.items[index];
  if (!Number.isInteger(index) || !item || item.plus >= MAX_FORGE || !ownedGear(g, index)) return false;
  const price = forgeCost(item.plus);
  if (g.gold < price) return false;
  g.gold -= price;
  if(rng()*100 < forgeRate(item)){
    item.plus++;delete item.forgeFails;
  }else item.forgeFails=(item.forgeFails||0)+1;
  return true;
}
function wear(g, id, index, transfer = false, mode = STORY_GEAR) {
  if (!gearModes.includes(mode) || !ownsHero(g, id) || !Number.isInteger(index) || !ownedGear(g, index))
    return false;
  const item = g.items[index],
    owner = item[mode];
  if (!transfer && owner >= 0 && owner !== id) return false;
  if (owner === id) {
    item[mode] = -1;
    return true;
  }
  const slot = gearAt(g, index).slot;
  for (const other of equipped(g, id, mode)) if (other.slot === slot) g.items[other.id][mode] = -1;
  item[mode] = id;
  return true;
}
function unequipAll(g, mode, id = null) {
  if (!gearModes.includes(mode) || (id !== null && !ownsHero(g, id))) return 0;
  let removed = 0;
  for (const item of g.items) {
    if (item[mode] >= 0 && (id === null || item[mode] === id)) {
      item[mode] = -1;
      removed++;
    }
  }
  return removed;
}
function gearAt(g, id) {
  if (!Number.isInteger(id) || !g.items[id]) return null;
  const item = g.items[id],
    story = id < equipment.length,
    base = story ? id : item.base;
  return { ...equipment[base], id, base, rare: story ? 0 : item.rare, sub: story ? {} : item.sub };
}
function ownedGear(g, id) {
  return !!g.items[id] && !g.items[id].sold && (id >= equipment.length || !!g.stars[equipment[id].stage]);
}
function allGear(g, includeLocked = false) {
  const list = [];
  for (let i = 0; i < g.items.length; i++)
    if (!g.items[i].sold && (includeLocked || ownedGear(g, i))) list.push(gearAt(g, i));
  return list;
}
function rollLoot(farm, rnd = Math.random) {
  const r = farms[farm.tier].rates;
  let roll = rnd() * 100,
    rare = 1;
  while (rare < grades.length - 1 && roll >= r[rare - 1]) {
    roll -= r[rare - 1];
    rare++;
  }
  const base = farm.set + 4 * Math.floor(rnd() * 3),
    keys = Object.keys(statNames),
    sub = {};
  for (let i = 0; i < rare; i++) {
    const key = keys.splice(Math.floor(rnd() * keys.length), 1)[0];
    const [low, high] = rollRange(rare, key);
    sub[key] = low + Math.floor(rnd() * (high - low + 1));
  }
  return { owner: -1, farmOwner: -1, plus: 0, base, rare, sub };
}
function zeroMods() {
  return { hp: 0, atk: 0, def: 0, crit: 0, spd: 0 };
}
function addMods(a, b) {
  for (const k of Object.keys(b)) a[k] += b[k];
  return a;
}
function itemMods(g, e) {
  return addMods(addMods(zeroMods(), modifier(e, g.items[e.id].plus)), e.sub);
}
function setMods(kit) {
  const bonus = zeroMods(),
    counts = [0, 0, 0, 0];
  for (const e of kit)
    if (e) {
      let n = ++counts[e.set];
      if (n >= 2) addMods(bonus, collections[e.set][n]);
    }
  return bonus;
}
function modifiers(g, id, kit = equipped(g, id)) {
  const bonus = setMods(kit);
  for (const e of kit) addMods(bonus, itemMods(g, e));
  return bonus;
}
function stats(g, id, bonus = modifiers(g, id)) {
  const h = heroes[id],
    { lv, bond, star } = g.roster[id],
    n = Math.max(0, lv - 1),
    k = star - h.rarity;
  const f = (1 + 0.115 * n + 0.045 * Math.max(0, n - 19)) * (1 + 0.045 * bond) * (1 + 0.12 * k);
  return {
    ...h,
    hp: round(h.hp * f * (1 + bonus.hp / 100)),
    atk: round(h.atk * f * (1 + bonus.atk / 100)),
    def: round(h.def * (1 + 0.067 * n + 0.015 * Math.max(0, n - 19)) * (1 + 0.1 * k) * (1 + bonus.def / 100)),
    spd: h.spd + 2 * k + bonus.spd,
    crit: h.crit + 2 * k + bonus.crit,
    lv: lv || 1,
    bond,
    star,
  };
}
function kitStats(g, id, mode = STORY_GEAR) {
  return stats(g, id, modifiers(g, id, equipped(g, id, mode)));
}
// Within the same set and slot, an item inferior in every stat cannot improve a kit.
// Upper bounds for the remaining slots let us skip whole groups without missing a set bonus.
function bestEquipment(g, id, mode = STORY_GEAR) {
  if (!g.roster[id]?.lv) return [];
  let current = equipped(g, id, mode),
    best = current,
    score = rating(stats(g, id, modifiers(g, id, current)));
  const keys = Object.keys(statNames),
    dominates = (a, b) => keys.every((k) => a[k] >= b[k]);
  const slots = slotNames.map(() => new Map());
  for (const e of allGear(g)) {
    const owner = g.items[e.id][mode];
    if (owner !== -1 && owner !== id) continue;
    const groups = slots[e.slot],
      bonus = itemMods(g, e);
    const group = groups.get(e.set) || { set: e.set, choices: [], max: zeroMods() };
    if (group.choices.some((v) => dominates(v.bonus, bonus))) continue;
    group.choices = group.choices.filter((v) => !dominates(bonus, v.bonus));
    group.choices.push({ e, bonus });
    for (const k of keys) group.max[k] = Math.max(group.max[k], bonus[k]);
    groups.set(e.set, group);
  }
  const groups = slots.map((s) => (s.size ? [...s.values()] : [null]));
  for (const a of groups[0])
    for (const b of groups[1])
      for (const c of groups[2]) {
        const trio = [a, b, c].filter(Boolean);
        const ceiling = trio.map((_, i) => trio.slice(i).reduce((acc, x) => addMods(acc, x.max), zeroMods()));
        function search(depth, bonus, kit) {
          if (depth === trio.length) {
            const n = rating(stats(g, id, bonus));
            if (n > score) {
              score = n;
              best = kit;
            }
            return;
          }
          if (rating(stats(g, id, addMods({ ...bonus }, ceiling[depth]))) <= score) return;
          for (const x of trio[depth].choices)
            search(depth + 1, addMods({ ...bonus }, x.bonus), [...kit, x.e]);
        }
        search(0, setMods(trio), []);
      }
  return best;
}
function autoEquip(g, id, mode = STORY_GEAR) {
  if (!gearModes.includes(mode) || !ownsHero(g, id)) return false;
  const kit = bestEquipment(g, id, mode);
  if (!kit.some((e) => g.items[e.id][mode] !== id)) return false;
  for (const e of kit) if (g.items[e.id][mode] !== id) wear(g, id, e.id, false, mode);
  return true;
}
function battleStats(g, id, team = g.team, formation = formationBonuses(team), mode = STORY_GEAR) {
  // Gear comparisons and the collection use the unmodified stats, never a saved snapshot.
  const h = kitStats(g, id, mode);
  h.awakened = isAwake(g, id);
  h.kit = heroKit(g, id);
  h.passive = heroPassive(g, id);
  h.row = formationRow(team.indexOf(id));
  if (h.row) {
    for (const [key, value] of Object.entries(formation.bonus)) {
      h[key] = key === 'spd' || key === 'crit' ? h[key] + value : round((h[key] * (100 + value)) / 100);
    }
  }
  return h;
}
const rowOutput = (h) => (h.row === 'back' ? BACK_OUTPUT : 1);
function rating(h) {
  const durability = (h.hp * (1 + h.def / 200)) / (h.row === 'front' ? FRONT_DAMAGE : 1);
  const damage =
    h.atk * rowOutput(h) * 4 * (1 + h.crit * (h.id === 6 ? 0.009 : h.id === 21 ? 0.0075 : 0.005));
  return round((durability + damage) * (0.8 + h.spd / 500) + h.spd);
}
function teamScore(g, team = g.team, mode = STORY_GEAR) {
  const formation = formationBonuses(team);
  return sum(team.map((id) => rating(battleStats(g, id, team, formation, mode))));
}
function expectedPower(i) {
  const lv = levelCurve[i],
    reference = fresh();
  reference.team.forEach((id) => (reference.roster[id].lv = Math.min(lv, MAX_LEVEL)));
  return (
    round(
      (teamScore(reference) *
        (i < 15 ? 0.85 : i < 20 ? 1.0 : i < 25 ? 1.14 : i < 30 ? 1.26 : 1.3 + (i - 30) * 0.055) *
        (stages[i].boss ? 1.05 : 1)) /
        50,
    ) * 50
  );
}
function raidBoss(g) {
  const scale = Math.max(1, teamScore(g, g.team, FARM_GEAR) / raidInfo.power);
  return {
    ...raidInfo,
    id: monsters.length,
    name: raidInfo.boss,
    fx: 'boss',
    hp: round(raidInfo.hp * scale),
  };
}
function enemy(i, id) {
  if (i >= 15) {
    const m = monsters[id],
      lv = levelCurve[i],
      t = lv - 16,
      boss = m.fx === 'boss';
    const health = (boss ? 3.18 : 5.55) * (1 + 0.055 * t + 0.00195 * t * t);
    const attack = (boss ? 3.96 : 4.45) * (1 + 0.052 * t + 0.0016 * t * t);
    return {
      ...m,
      lv,
      hp: round(m.hp * health),
      atk: round(m.atk * attack),
      def: round(m.def * (1.81 + 0.045 * t)),
      spd: m.spd + Math.floor(t * 0.49),
      crit: 8 + Math.floor(t / 5),
    };
  }

  const m = monsters[id],
    scale = i < 3 ? 0.9 + i * 0.08 : 1 + (i - 2) * 0.153;
  const pressure =
    i === 0 ? 1 : i === 14 ? 1.08 : i === 13 ? 1.28 : i % 5 === 4 ? 1.37 : 1.27 + Math.min(0.4, i * 0.054);
  return {
    ...m,
    hp: round(m.hp * scale * pressure),
    atk: round(m.atk * scale * (i === 0 ? 1 : i === 14 ? 1.19 : i === 13 ? 1.34 : 1.41)),
    def: round(m.def * (1 + 0.054 * i)),
    lv: i + 1,
  };
}
const hardStarKeys = ['hardStars','airaStars','twinStars','argusStars','vesperaStars'];
const hardStarKey = i => hardStarKeys[i];
const hardOpen = (g, i) => Number.isInteger(i) && i >= 0 && i < hardStages.length &&
  hardAllowed(g) && hardStarKeys.slice(0,i).every(key => g[key] > 0);
function hardEnemy(id, stage=0) {
  if (id===vesperaTrial.pack[0]) return {
    id, name:'เวสเพรา ราชินีเงาดาว', art:'vespera', e:4, lv:vesperaTrial.level, fx:'boss',
    hp:251000, atk:8300, def:245, spd:161, crit:8, normal:'หนามราตรี',
    special:'กระจกบันทึกเงา', vespera:true,
    mirrors:{active:false, casts:0, due:vesperaTrial.firstRound, first:null, last:null},
  };
  if (id===argusTrial.pack[0]) return {
    id, name:'อาร์กัส ผู้ชั่งวิญญาณ', art:'argus', e:3, lv:argusTrial.level, fx:'boss',
    hp:245000, atk:7400, def:230, spd:154, crit:8, normal:'ค้อนตุลาการ',
    special:'คำพิพากษาสองคม', argus:true, judging:false, sealed:'',
  };
  if (twinTrial.pack.slice(0,2).includes(id)) {
    const fire = id === twinTrial.pack[0];
    return {
      id, lv:twinTrial.level, twin:true, fx:'boss', crit:8, fireRole:fire, chanting:false,
      ...(fire ? { name:'เพลิง', art:'flame', e:0, hp:225000, atk:5650, def:187, spd:163, normal:'เขี้ยวอัคคี', mult:1.3 } :
        { name:'เงา', art:'tide', e:1, hp:190000, atk:5400, def:212, spd:138, normal:'เขี้ยววารี', mult:1.35 }),
    };
  }
  if (stage === twinTrial.i) {
    const [hp,atk,def,spd] = id===3 ? [32500,3250,135,158] : [40500,3430,170,145];
    return {...monsters[id], hp, atk, def, spd, lv:twinTrial.level, attendant:true};
  }
  if (id === airaTrial.pack[0]) return {
    id, name: 'ไอรา อินทรีทวนลม', art: 'aira', e: 2, lv: airaTrial.level, fx: 'boss',
    hp: 238000, atk: 6400, def: 190, spd: 149, crit: 8, normal: 'กรงเล็บวายุ',
    special: 'สายลมถอนราก', aira: true, nextRow: 'front', gust: false, stagger: false,
  };
  const [hp, atk, def, spd] = hardTrial.stats[id];
  const m = { ...monsters[id], lv: hardTrial.level, hp, atk, def, spd, crit: 8 };
  if (m.fx === 'boss') Object.assign(m, { phase: 1, special: 'มหาพายุ', crit: 0 });
  return m;
}
function hardPrize(g, i = 0) {
  if (i === 4) return g.vesperaStars ? { first:false, gold:6500, gems:140 } : { first:true, gold:36000, gems:1800 };
  if (i === 3) return g.argusStars ? { first:false, gold:6000, gems:130 } : { first:true, gold:32000, gems:1600 };
  if (i === 2) return g.twinStars ? { first:false, gold:5500, gems:120 } : { first:true, gold:28000, gems:1400 };
  if (i === 1) return g.airaStars ? { first: false, gold: 5000, gems: 110 } : { first: true, gold: 24000, gems: 1200 };
  return g.hardStars ? { first: false, gold: 4500, gems: 100 } : { first: true, gold: 20000, gems: 1000 };
}
function prize(g, i) {
  let first = !g.stars[i],
    boss = stages[i].boss;
  const drop = first ? equipment.find((e) => e.stage === i)?.id : undefined;
  if (i >= 15)
    return {
      first,
      drop,
      gold: first ? 3100 + (i - 15) * 325 + (boss ? 1400 : 0) : 1000 + (i - 15) * 100,
      gems: first ? (boss ? 500 : 200) : boss ? 100 : 60,
    };
  return {
    first,
    drop,
    gold: first ? 550 + i * 76 + (boss ? 370 : 0) : 190 + 30 * i,
    gems: first ? (boss ? 300 : 100) : boss ? 25 : 15,
  };
}
function win(g, b, rnd = Math.random) {
  if (b.over !== 'win' || b.reward) return;
  if (b.hard) {
    if (!hardOpen(g, b.i)) return;
    const survive = b.heroes.filter(alive).length;
    const stars = 1 + (survive === b.heroes.length) + (b.round <= battleStage(b).limit);
    b.reward = { ...hardPrize(g, b.i), stars, survive };
    const key = hardStarKey(b.i);
    g[key] = Math.max(g[key], stars);
    g.gold += b.reward.gold;
    g.gems += b.reward.gems;
    g.wins++;
    return;
  }
  if (b.raid) {
    if (!raidAllowed(g) || b.farm) return;
    g.stones += raidInfo.stones;
    g.wins++;
    b.reward = { stones: raidInfo.stones };
    return;
  }
  if (b.farm) {
    if (b.farm.kind) {
      if (!currencyAllowed(g, b.farm)) return;
      const {kind, tier} = b.farm;
      const amount = currencyDungeons[kind].reward[tier];
      if (kind === 'gems') {
        g.gemFarmWins = gemDailyUsed(g) + 1;
        g.gemFarmDay = currencyDay();
      }
      g[kind] += amount;
      g.wins++;
      b.reward = { [kind]: amount };
      return;
    }
    if (!farmAllowed(g, b.farm.tier, b.farm.set)) return;
    const gold = farms[b.farm.tier].gold;
    const serial = (g.lastItemNumber = Math.max(g.lastItemNumber, g.items.length) + 1);
    const drop = g.items.push({ ...rollLoot(b.farm, rnd), serial }) - 1;
    g.wins++;
    g.gold += gold;
    b.reward = { gold, drop };
    return;
  }
  const i = b.i,
    survive = b.heroes.filter(alive).length;
  const stars = 1 + (survive === b.heroes.length) + (b.round <= 7),
    r = prize(g, i);
  if (r.drop != null) g.items[r.drop].unlockedAt = Math.max(g.lastItemNumber, g.items.length);
  g.stars[i] = Math.max(g.stars[i], stars);
  g.wins++;
  g.gold += r.gold;
  g.gems += r.gems;
  b.reward = { ...r, stars, survive };
}
function makeUnit(data, idx, foe) {
  return {
    ...data,
    idx,
    foe,
    max: data.hp,
    cd: 0,
    solar: 0,
    energy: !foe && data.id === 1 ? (data.awakened ? 75 : 50) : !foe && data.id === 25 ? 35 : 20,
    shield: 0,
    burn: 0,
    embers: 0,
    slow: 0,
    frozen: false,
    thawed: false,
    dot: 0,
    buff: 0,
    weak: 0,
    crack: 0,
    protect: 0,
    turns: 0,
    revived: false,
    regen: 0,
    regenPower: 0,
    nature: 0,
    immune: 0,
    lifeSeed: false,
    seedSpent: false,
    challenge: 0,
    intercept: 0,
    crest: 0,
    moonMark: 0,
    tempo: 0,
    encore: 0,
  };
}
function start(g, i, farm = null, raid = false, hard = false) {
  if (hard && !hardAllowed(g)) throw Error('hard locked');
  if (hard && (!hardOpen(g, i) || farm || raid)) throw Error('invalid hard stage');
  if (raid) {
    if (farm || !raidAllowed(g)) throw Error('raid locked');
    i = levelCurve.indexOf(raidInfo.lv);
  }
  if (farm) {
    if (!battleFarmAllowed(g, farm)) throw Error('farm locked');
    i = farms[farm.tier].stage;
  }
  const formation = formationBonuses(g.team),
    allies = g.team.map((id, n) =>
      makeUnit(battleStats(g, id, g.team, formation, farm || raid ? FARM_GEAR : STORY_GEAR), n, false),
    ),
    foes = raid
      ? [makeUnit(raidBoss(g), allies.length, true)]
      : farm?.kind ? currencyFoes(i, farm).map((unit, n) => makeUnit(unit, allies.length + n, true))
      : battleStage({ i, farm, hard }).pack.map((id, n) =>
          makeUnit(hard ? hardEnemy(id, i) : enemy(i, id), allies.length + n, true),
        );
  if (hard && i === 0) foes.find((a) => a.phase).shield = hardTrial.armor;
  if (g.team.includes(7)) allies.forEach((a) => (a.shield = round(0.12 * a.max)));
  if (g.team.includes(17)) allies.forEach((a) => energy(a, 10));
  const lion = allies.find((a) => a.id === 12);
  if (lion) lion.shield = round(lion.max * (lion.awakened ? 0.3 : 0.2));
  const b = {
    i,
    formation,
    hard,
    mirrors: hard && i === 4 ? foes[0].mirrors : null,
    judge: hard && i === 3 ? foes[0] : null,
    twins: hard && i === 2 ? { deadline:0, revives:0 } : null,
    wind: hard && i === 1 ? { rows: [], anchored: [] } : null,
    raid,
    farm: farm ? { ...farm } : null,
    heroes: allies,
    foes,
    units: allies.concat(foes),
    round: 0,
    order: [],
    now: null,
    target: allies.length,
    over: '',
    log: [],
    events: [],
  };
  advance(b);
  return b;
}
function currencyFoes(i, farm) {
  const d = currencyDungeons[farm.kind];
  return [0, 1, 0, 1, 1].map((slot, n) => {
    const [name, art, e, template] = d.foes[slot];
    return {...enemy(i, template), id: monsters.length + 1 + slot, name, art, e,
      normal: 'โจมตี', special: farm.kind === 'gold' ? 'พลังแสงทอง' : 'ระเบิดผลึก', fx: slot === 0 ? 'splash' : ''};
  });
}
const alive = (a) => a.hp > 0,
  ratio = (a) => a.hp / a.max;
function affinity(a, d) {
  return counter[a.e] === d.e ? 1.35 : counter[d.e] === a.e ? 0.8 : 1;
}
function intent(a) {
  if (a.vespera) {
    const m=a.mirrors;
    if (!m.active) return {name:a.normal,mult:1.38,fx:'',all:false};
    return {name:m.casts?'ห้องกระจกคู่':a.special,mult:0,fx:'mirror',all:m.first?.k===2 || m.last?.k===2};
  }
  if (a.argus) {
    if (!a.judging) return { name:a.normal, mult:1.5, fx:'', all:false };
    return {name:a.sealed==='blade'?'ตะเกียงดูดพลัง':a.sealed==='lamp'?'ดาบพิพากษา':a.special,
      mult:a.sealed==='blade'?0:argusTrial.bladeMult, fx:'verdict', all:a.sealed!=='blade'};
  }
  if (a.twin) {
    if (a.chanting) return {name:'พิธีคืนวิญญาณ', mult:0, fx:'ritual', all:false};
    if (a.fireRole && a.twinRound % 3 === 2) return {name:'เพลิงไล่ล่า',mult:1.6,fx:'burn',burnRate:.32,all:false};
    if (!a.fireRole && a.twinRound % 3 === 0) return {name:'คลื่นดับแรง',mult:2.5,fx:'weak',all:true};
    return {name:a.normal,mult:a.mult,fx:'',all:false};
  }
  if (a.aira) {
    if (a.gust) return { name: a.special, mult: airaTrial.gustMult, fx: 'gust', all: true };
    if (a.stagger) return { name: 'เสียหลัก · งดโจมตี', mult: 0, fx: '', all: false };
    return { name: a.normal, mult: 1.75, fx: '', all: false };
  }
  const charged = (a.turns + 1) % 3 === 0;
  if (a.phase && charged) {
    if (a.cancelled) return { name: 'พายุสลาย', mult: 0.6, fx: '', all: false };
    return {
      name: a.phase === 2 ? 'พายุคลั่ง' : a.special,
      mult: a.phase === 2 ? 4.6 : 3.5,
      fx: 'boss',
      all: true,
    };
  }
  return {
    name: charged ? a.special : a.normal,
    mult: charged ? (a.fx === 'boss' ? 1.65 : a.fx === 'splash' ? 1.08 : 1.48) : 1,
    fx: charged ? a.fx : '',
    all: charged && ['boss', 'splash'].includes(a.fx),
  };
}
function tell(b, t) {
  b.log.unshift(t);
  b.log = b.log.slice(0, 50);
}
function float(b, u, text, type = '') {
  b.events.push({ idx: u.idx, text, type });
}
function energy(a, n) {
  a.energy = clamp(a.energy + n, 100);
}
function mostInjured(b) {
  return b.heroes.filter(alive).reduce((x,y) => ratio(y) < ratio(x) ? y : x);
}
function heal(b, a, n) {
  // Revivals have a fixed HP amount. Nature boosts healing received while alive.
  let value = Math.min(a.max - a.hp, round(n * (alive(a) && a.nature ? 1.3 : 1)));
  a.hp += value;
  if (value > 0) float(b, a, '+' + value, 'good');
}
function barrier(b, a, n) {
  let diff = Math.max(0, round(n) - a.shield);
  a.shield += diff;
  if (diff) float(b, a, 'โล่ +' + diff, 'blue');
}
function harm(b, d, n, kind, shared = false) {
  const shield = Math.min(n, d.shield);
  d.shield -= shield;
  let lost = Math.min(d.hp, n - shield);
  if (d.phase && shield && !d.shield) {
    if (intent(d).all) d.cancelled = true;
    tell(b, d.cancelled ? 'เกราะแตก · ขัดจังหวะพายุสำเร็จ' : 'เกราะมังกรแตก');
  }
  if (d.phase === 1 && d.hp - lost <= d.max / 2) {
    lost = d.hp - d.max / 2;
    d.phase = 2;
    d.shield = hardTrial.armor;
    tell(b, 'มังกรวายุเข้าสู่ระยะ 2 · สร้างเกราะใหม่และเพิ่มพลังพายุ');
  }
  d.hp -= lost;
  if (!d.foe && !shared) energy(d, 12);
  float(b, d, lost ? (kind === 'crit' ? lost + '!' : '−' + lost) : 'กันได้', kind);
  if (!alive(d)) {
    if (d.lifeSeed) {
      d.lifeSeed = false;
      d.seedSpent = true;
      clearDebuffs(d);
      heal(b, d, d.max * 0.35);
      tell(b, 'เมล็ดแห่งชีวิตช่วย ' + d.name + ' · ฟื้น 35% HP');
      float(b, d, 'เมล็ดแห่งชีวิต', 'good');
    } else if (!d.foe && d.id === 10 && !d.revived) {
      d.revived = true;
      clearDebuffs(d);
      heal(b, d, d.max * 0.4);
      tell(b, d.name + ' เกิดใหม่');
    } else {
      d.nature = d.immune = d.regen = d.regenPower = 0;
      d.challenge = d.intercept = d.crest = 0;
      d.tempo = d.encore = d.moonMark = 0;
      tell(b, d.name + ' ล้มลง');
    }
  }
  return lost;
}
const revivePercent = state => twinTrial.revive[Math.min(state.revives,twinTrial.revive.length-1)];
// Called between complete commands, including after a lethal start-of-turn burn.
function checkThread(b) {
  const pair = b.foes.filter(u=>u.twin && alive(u));
  if (!pair.length) {
    if (!b.over) tell(b, 'ด้ายผูกวิญญาณขาด · ผู้พิทักษ์สลายไป');
    for (const u of b.foes) if (u.attendant) u.hp=0;
    b.twins.deadline=0;
  } else if (pair.length===1 && !b.twins.deadline) {
    const fallen=b.foes.find(u=>u.twin && !alive(u));
    b.twins.deadline=b.round+1;
    pair[0].chanting=true;
    tell(b, pair[0].name+' เริ่มชุบ'+fallen.name+' · โค่นให้ทันจบรอบ '+b.twins.deadline);
  }
}
function endTwinRound(b) {
  const state=b.twins;
  if (!state.deadline || b.round<state.deadline) return;
  const fallen=b.foes.find(u=>u.twin && !alive(u)), pct=revivePercent(state);
  clearDebuffs(fallen);
  fallen.hp=round(fallen.max*pct/100);
  state.deadline=0;
  state.revives++;
  for(const u of b.foes.filter(u=>u.twin)) {
    u.chanting=false;
    u.fireRole=!u.fireRole;
  }
  float(b,fallen,'คืนชีพ '+pct+'%','good');
  tell(b,fallen.name+' ฟื้น '+pct+'% · สลับหน้าที่ ไฟ → '+b.foes.find(u=>u.fireRole).name+' / คลื่น → '+b.foes.find(u=>u.twin&&!u.fireRole).name);
}
function finished(b) {
  if (b.twins) checkThread(b);
  if (b.judge && !alive(b.judge)) {
    b.judge.judging=false;
    b.judge.sealed=b.sealTarget='';
  }
  if (!b.foes.some(alive)) b.over = 'win';
  else if (!b.heroes.some(alive)) b.over = 'lose';
  if (b.over && b.mirrors) {
    b.mirrors.active=false;
    b.mirrors.first=b.mirrors.last=null;
  }
  return !!b.over;
}
// Speed changes affect only units still waiting. Nobody acts twice in a round.
const turnSpeed = u => round(u.spd * (u.slow ? (100 - chillPercent) / 100 : 1) * (u.tempo ? 1.25 : 1));
// Keep warning and delayed turns in their own groups even after haste/slow.
const bySpeed = (a, d) => (a.queueGroup || 0) - (d.queueGroup || 0) || turnSpeed(d) - turnSpeed(a) || a.idx - d.idx;
const canFreeze = d => d.foe && d.fx !== 'boss' && !d.frozen && !d.thawed;
function turnEnd(a) {
  a.turns++;
  if (a.phase) a.cancelled = false;
  for (const key of ['weak', 'crack', 'buff', 'slow', 'nature', 'immune', 'challenge', 'intercept', 'crest', 'tempo', 'encore', 'moonMark']) a[key] = Math.max(0, a[key] - 1);
}
function clearDebuffs(a) {
  a.burn = a.crack = a.weak = a.slow = a.embers = a.moonMark = 0;
  a.solarBurn = a.frozen = false;
}
const windRow = row => row === 'front' ? 'แถวหน้า' : 'แถวหลัง';
function needsAnchor(b, a) {
  return !!b.wind && !a.foe && b.wind.rows.includes(a.row) && !b.wind.anchored.includes(a.row);
}
function windRound(b) {
  const boss = b.foes[0], wind = b.wind;
  wind.rows = [];
  wind.anchored = [];
  for (const h of b.heroes) h.queueGroup = h.delayedRound === b.round ? 1 : 0;
  if (b.round >= airaTrial.enrageRound) {
    boss.atk = round(boss.atk * 1.1);
    tell(b, 'ลมทวีแรง · ATK ไอรา +10% เป็น ' + boss.atk);
  }
  boss.gust = b.round % airaTrial.interval === 0;
  boss.queueGroup = boss.gust ? 2 : 0;
  if (!boss.gust) return;
  const rows = ['front','back'].filter(row => b.heroes.some(h => alive(h) && h.row === row));
  wind.rows = ratio(boss) <= airaTrial.doubleAt ? rows : [rows.includes(boss.nextRow) ? boss.nextRow : rows[0]];
  boss.nextRow = wind.rows[0] === 'front' ? 'back' : 'front';
  tell(b, 'สายลมถอนราก → ' + wind.rows.map(windRow).join(' และ ') + ' · ตั้งรับแถวละ 1 คนก่อนจบรอบ');
}
function resolveGust(b, boss, skill, rng) {
  b.last.wind = { ...b.wind };
  const targets = b.heroes.filter(h => alive(h) && needsAnchor(b, h));
  b.last.targets = targets.map(h => h.idx);
  if (!targets.length) {
    boss.stagger = true;
    b.last.title = 'ลมสะท้อน · ไอราเสียหลัก';
    float(b, boss, 'เสียหลัก', 'blue');
    tell(b, 'สมอต้านลมสำเร็จ · ไอราพลาดการโจมตีครั้งถัดไป');
  } else {
    for (const h of targets) {
      h.delayedRound = b.round + 1;
      hit(b, boss, h, skill, rng);
    }
    tell(b, 'ถูกลมพัดไปท้ายคิวรอบ ' + (b.round + 1) + ' · ' + targets.map(h=>h.name).join(' / '));
  }
}
const sealNames = {blade:'ดาบ', lamp:'ตะเกียง'};
function judgmentRound(b) {
  const boss=b.judge;
  b.sealTarget=boss.sealed='';
  boss.judging=b.round % argusTrial.interval === 0;
  // Resolve after everyone else, even if tempo or slow re-sorts the queue.
  boss.queueGroup=boss.judging ? 2 : 0;
  if (b.round>=argusTrial.enrageRound) {
    boss.atk=round(boss.atk*1.1);
    tell(b,'ตาชั่งทวีแรง · ATK อาร์กัส +10% เป็น '+boss.atk);
  }
  if (boss.judging) tell(b,'อาร์กัสยกตาชั่ง · เลือกตราแล้วโจมตีปกติเพื่อผนึก 1 ฝั่งก่อนจบรอบ');
}
function chooseSeal(b, key) {
  if (b.over || !b.judge?.judging || b.judge.sealed || b.now.foe ||
      !['blade','lamp',''].includes(key)) return false;
  b.sealTarget=key;
  return true;
}
function lampVictim(b, project=false) {
  // A basic seal action gains EN before judgment. Equal energy favors the first slot.
  let victim=null, amount=-1;
  for(const d of b.heroes.filter(alive)) {
    const gain=project && b.now===d ? 32+(d.id===23?10:0) : 0;
    const value=Math.min(100,d.energy+gain);
    if(value>amount) {victim=d;amount=value}
  }
  return {victim, drain:Math.min(amount,argusTrial.drainEN)};
}
function passVerdict(b, boss, s, rng) {
  b.last.verdict=boss.sealed || 'both';
  if (boss.sealed!=='lamp') {
    const {victim,drain}=lampVictim(b);
    energy(victim,-drain);
    b.last.drained=victim.idx;
    float(b,victim,'−'+drain+' EN','blue');
    tell(b,'ตะเกียงดูด '+drain+' EN จาก'+victim.name);
  }
  b.last.targets=[];
  if (boss.sealed!=='blade') {
    for(const h of b.heroes.filter(alive)) {
      if(!alive(h))continue;
      b.last.targets.push(h.idx);
      hit(b,boss,h,s,rng);
    }
  }
  boss.judging=false;
  boss.sealed='';
}
function mirrorRound(b) {
  const m=b.mirrors, boss=b.foes[0];
  if (b.round>=vesperaTrial.enrageRound) {
    boss.atk=round(boss.atk*1.1);
    tell(b,'ดาวดับแสง · ATK เวสเพรา +10% เป็น '+boss.atk);
  }
  if (b.round===m.due) {
    m.active=true;
    tell(b,m.casts?'กระจกคู่เปิด · ล็อกท่าแรกและสะท้อนท่าสุดท้าย':'กระจกเปิด · สะท้อนท่าสุดท้ายของทีม');
  }
  boss.queueGroup=m.active ? 2 : 0;
}
function mirrorCloser(b) {
  if (!b.mirrors?.active || b.now.foe) return null;
  return b.order.filter(u=>!u.foe && alive(u)).at(-1) || b.now;
}
function recordShadow(b,a,k) {
  const m=b.mirrors;
  const lock=m.casts>0 && !m.first;
  m[lock?'first':'last']={idx:a.idx,k};
  tell(b,(lock?'ล็อกบานซ้าย':m.casts?'เขียนบานขวา':'บันทึกเงา')+' · '+a.name+' ใช้'+mirrorMoves[k]+' → '+mirrorEffects[k]);
}
function reflectShadows(b,boss,rng) {
  const m=b.mirrors;
  b.last.reflections=[];
  b.last.targets=[];
  if (!m.last) {
    // Even one surviving hero gets separate opening and closing commands.
    b.last.title='รอภาพถัดไป';
    tell(b,'กระจกยังไม่ครบ · บันทึกต่อในรอบหน้า');
    return;
  }
  const images=[m.first,m.last].filter(Boolean);
  for (const image of images) {
    const {idx,k}=image, owner=b.heroes[idx];
    const targets=[];
    if (b.last.reflections.length) b.last.secondEvent=b.events.length;
    b.last.reflections.push({...image,targets});
    const allies=b.heroes.filter(alive);
    tell(b,'สะท้อน'+mirrorMoves[k]+'ของ'+owner.name+' · '+mirrorEffects[k]);
    if (k===0 || k===2) {
      const victims=k===0?[owner]:allies;
      if (k===0 && !alive(owner)) tell(b,'แทงเงาพลาด · '+owner.name+' ล้มแล้ว');
      for (const d of victims) {
        if (!alive(d)) continue;
        targets.push(d.idx);
        hit(b,boss,d,{name:mirrorEffects[k],mult:k===0?vesperaTrial.stabMult:vesperaTrial.waveMult},rng);
      }
    } else if (k===1) {
      for (const d of allies) if (d.cd>0 && d.cd<vesperaTrial.cdCap) {
        d.cd++;
        targets.push(d.idx);
        float(b,d,'คูลดาวน์ +1','blue');
      }
    } else if (k===3) {
      boss.protect=1;
      targets.push(boss.idx);
      float(b,boss,'ตั้งรับ 64%','good');
    } else if (k===4) {
      for (const d of allies) {
        if (!vesperaTrial.purge.some(key=>d[key])) continue;
        for (const key of vesperaTrial.purge) d[key]=0;
        d.regenPower=0;
        targets.push(d.idx);
        float(b,d,'ลบพร','blue');
      }
    }
    b.last.targets.push(...targets);
    if (!b.heroes.some(alive)) break;
  }
  b.last.title=b.last.reflections.map(x=>mirrorEffects[x.k]).join(' → ');
  m.casts++;
  m.active=false;
  m.first=m.last=null;
  m.due=b.round+vesperaTrial.interval;
}
function advance(b) {
  while (!finished(b)) {
    if (!b.order.length) {
      if (b.twins) endTwinRound(b);
      b.round++;
      tell(b, 'รอบที่ ' + b.round);
      if (b.twins) {
        if (b.round >= twinTrial.enrageRound) tell(b,'ด้ายบีบรัด · ATK จิ้งจอกแฝด +10%');
        for(const u of b.foes.filter(u=>u.twin)) {
          u.twinRound=b.round;
          if (b.round >= twinTrial.enrageRound) u.atk=round(u.atk*1.1);
        }
      }
      if (b.wind) windRound(b);
      if (b.judge) judgmentRound(b);
      if (b.mirrors) mirrorRound(b);
      b.order = b.units.filter(alive).sort(bySpeed);
    }
    let a = b.order.shift();
    if (!alive(a)) continue;
    a.protect = 0;
    a.cd = clamp(a.cd - 1, 3);
    if (a.burn) {
      a.burn--;
      tell(b, a.name + ' ถูกเผาไหม้ ' + a.dot);
      harm(b, a, a.dot, 'burn');
      if (!alive(a)) continue;
      if (a.solarBurn && a.embers < maxEmbers) {
        a.embers++;
        tell(b, a.name + ' · ไฟสะสม ' + a.embers + '/' + maxEmbers);
      }
    }
    if (a.frozen) {
      tell(b, a.name + ' ถูกแช่แข็ง · ข้าม ' + intent(a).name);
      const applied = b.events.find(e => e.idx === a.idx && e.type === 'ice');
      if (applied) applied.text = 'ข้ามเทิร์น';
      else float(b, a, 'ข้ามเทิร์น', 'ice');
      a.frozen = false;
      a.thawed = true;
      turnEnd(a);
      continue;
    }
    if (a.regen) {
      a.regen--;
      heal(b, a, a.regenPower);
    }
    if (!a.foe && a.id === 2) {
      if (a.awakened) {
        const ally = mostInjured(b);
        ally.nature = 2;
        tell(b, 'พรแห่งธรรมชาติ → ' + ally.name + ' · รับการรักษา +30%');
      }
      heal(b, a, a.max * 0.06);
    }
    if (!a.foe && a.id === 15 && ratio(a) < 0.5) barrier(b, a, a.max * 0.15);
    if (!a.foe && a.id === 20) energy(a, 8);
    if (!a.foe && a.id === 11) barrier(b, a, a.max * 0.1);
    if (a.phase && a.turns >= 24) {
      a.atk = round(a.atk * 1.08);
      tell(b, 'พายุทวีแรง · ATK มังกร +8%');
    }
    b.now = a;
    if (!alive(b.units[b.target])) b.target = b.foes.find(alive).idx;
    return;
  }
}
function legal(a, k) {
  if (k === 4) return !a.foe && !!a.awakened && a.solar >= 100;
  return !a.foe && [0, 1, 2, 3].includes(k) && !(k === 1 && a.cd > 0) && !(k === 2 && a.energy < 100);
}
function hit(b, a, d, s, rng) {
  const id = a.foe ? -1 : a.id;
  const atk = a.atk * rowOutput(a) * (a.weak ? 0.7 : 1) * (a.buff ? 1.25 : 1);
  // Resolve the bonus as part of the same hit, including the HARD boss phase cap.
  const stacks = s.detonate ? d.embers : 0;
  const extra = stacks ? stacks * s.detonate : 0;
  if (stacks) {
    d.embers = 0;
    tell(b, d.name + ' · ระเบิดไฟ ' + stacks + ' ชั้น (+' + extra + '% ATK)');
  }
  let coef = ((s.mult + extra / 100) * affinity(a, d) * 100) / (100 + d.def * (d.crack ? 0.4 : 1));
  if (d.row === 'front') coef *= FRONT_DAMAGE;
  if (d.protect) coef *= 0.36;
  if (!d.foe && d.id === 3) coef *= 0.8;
  if (id === 0 && d.burn) coef *= a.awakened ? 1.45 : 1.3;
  if (id === 4 && d.crack) coef *= 1.3;
  if (id === 5 && affinity(a, d) > 1) coef *= 1.25;
  if (!d.foe && d.id === 22) coef *= 0.85;
  if (id === 14 && ratio(d) < 0.5) coef *= 1.25;
  if (id === 18 && d.weak) coef *= 1.3;
  if (id === 19 && ratio(a) < 0.6) coef *= 1.35;
  if (d.moonMark) coef *= 1.2;
  if (id === 24 && (d.moonMark || d.weak || d.crack || d.burn || d.slow || d.frozen || d.embers)) coef *= 1.22;
  if (s.fx === 'execute' && ratio(d) < 0.5) coef *= 1.4;
  let crit = rng() * 100 < a.crit + (s.fx === 'focus' ? 40 : 0);
  if (crit) {
    coef *= id === 6 ? 1.9 : id === 21 ? 1.75 : 1.5;
    if (id === 21) energy(a, 5);
  }
  // Leon scales from effective DEF. Incoming hits are resolved before ordinary shields.
  const defense = a.def * (a.crack ? .4 : 1);
  let value = round((atk + (s.defScale ? defense * s.defScale / s.mult : 0)) * coef);
  if (a.foe && !d.foe) {
    if (d.id === 12 && d.awakened) d.solar = clamp(d.solar + 5, 100);
    if (d.crest) {
      d.crest = 0;
      float(b, d, 'ตราราชัน', 'block');
      tell(b, 'ตราราชัน · ' + d.name + ' ป้องกัน ' + s.name);
      return;
    }
    if (d.challenge) value = round(value * .7);
    const guardian = b.heroes.find(u => u !== d && u.intercept && alive(u));
    if (guardian && value > 0) {
      const share = round(value * .4);
      value -= share;
      // Shared damage never triggers another interception, EN gain or secondary effects.
      const cost = round(share * .5);
      if (cost) {
        harm(b, guardian, cost, 'blue', true);
        tell(b, guardian.name + ' คุ้มกัน ' + d.name + ' · รับแทน ' + cost);
      }
    }
  }
  const hadSeed = d.lifeSeed;
  const lost = harm(b, d, value, crit ? 'crit' : affinity(a, d) > 1 ? 'strong' : '');
  if (stacks) float(b, d, 'ระเบิดไฟ ×' + stacks, 'flare');
  tell(
    b,
    a.name +
      ' → ' +
      d.name +
      '  −' +
      lost +
      (crit ? '  คริติคอล' : '') +
      (affinity(a, d) > 1 ? '  ชนะธาตุ' : ''),
  );
  if (id === 9) heal(b, a, lost * 0.2);
  if (!alive(d)) {
    if (id === 23) energy(a, 25);
    return;
  }
  if (hadSeed && !d.lifeSeed) return;
  if (d.immune && (['burn', 'weak', 'break', 'lullaby'].includes(s.fx) || s.chill || s.freeze)) {
    tell(b, d.name + ' · ภูมิคุ้มกันป้องกันสถานะลบ');
    float(b, d, 'ภูมิคุ้มกัน', 'good');
    return;
  }
  if (s.fx === 'burn' && (d.foe || d.id !== 22)) {
    // A standard burn from an ally cannot erase Kai's four-turn solar burn.
    if (!d.burn || !d.solarBurn || s.burnTurns) {
      d.solarBurn = !!s.burnTurns;
      d.burn = s.burnTurns ?? 2;
      d.dot = round(atk * (s.burnRate ?? 0.4));
    }
  }
  if (s.fx === 'moonMark') {
    d.moonMark = 2;
    float(b,d,'ตราจันทร์','blue');
    tell(b,d.name + ' · ตราจันทร์ รับดาเมจตรง +20% นาน 2 เทิร์น');
  }
  if (s.fx === 'break') d.crack = 2;
  if (s.fx === 'weak' || s.fx === 'lullaby') d.weak = Math.max(d.weak, s.fx === 'lullaby' ? 3 : 2);
  const freeze = s.freeze === 'all' || (s.freeze === 'selected' && d.idx === b.target);
  if (freeze && canFreeze(d)) {
    d.frozen = true;
    tell(b, d.name + ' · แช่แข็ง 1 เทิร์น');
    float(b, d, 'แช่แข็ง', 'ice');
  } else if (s.chill || freeze) {
    d.slow = chillTurns;
    tell(b, d.name + (freeze ? ' ต้านแช่แข็ง · ' : ' · ') + 'SPD −' + chillPercent + '% นาน ' + chillTurns + ' เทิร์น');
    float(b, d, 'SPD −' + chillPercent + '%', 'ice');
  }
}
// Pick a living row first, then a uniform member of it. Empty rows get no weight.
function foeTarget(opponents, rng) {
  const challenger = opponents.find(u => u.challenge && alive(u));
  if (challenger) return challenger;
  const front = opponents.filter((u) => u.row === 'front');
  const back = opponents.filter((u) => u.row === 'back');
  const row = !front.length ? back : !back.length || rng() < FRONT_TARGET_SHARE ? front : back;
  return row[Math.floor(rng() * row.length)];
}
function grantLunarEnergy(b,d,n,source) {
  const gain = Math.min(100 - d.energy,n);
  if (gain <= 0) return;
  energy(d,gain);
  float(b,d,'+' + gain + ' EN','blue');
  tell(b,source + ' → ' + d.name + ' +' + gain + ' EN');
}
function action(b, k = 0, rng = Math.random) {
  if (b.over) return false;
  const a = b.now;
  if (!a.foe && !legal(a, k)) return false;
  b.events = [];
  const seal = !a.foe && !k && b.judge?.judging && !b.judge.sealed && b.sealTarget;
  if (b.judge) b.sealTarget='';
  const s = seal ? {name:'ผนึก'+sealNames[seal],fx:'seal'} : a.foe ? intent(a) : k === 3 ? { name: 'ตั้งรับ', fx: 'guard' } : a.kit[k === 4 ? 3 : k];
  const opponents = (a.foe ? b.heroes : b.foes).filter(alive);
  b.last = { actor: a.idx, title: s.name, e: a.e, k: a.foe ? 0 : k };
  tell(b, a.name + '  •  ' + s.name);
  if (!a.foe) {
    if (a.awakened) a.solar = k === 4 ? 0 : clamp(a.solar + solarGains[k], 100);
    if (k === 2) {
      a.energy = 0;
      if (a.encore) {
        a.encore = 0;
        energy(a,35);
        float(b,a,'เสียงสะท้อน +35 EN','blue');
        tell(b,'เสียงสะท้อน → ' + a.name + ' +35 EN');
      }
      const luna = b.heroes.find(u => u.id === 13 && u.awakened && alive(u) && u !== a);
      if (luna) grantLunarEnergy(b,luna,8,'เงาเร่งเร้า');
    } else if (k !== 4) energy(a, k === 3 ? 40 : k === 0 ? 32 : 28);
    if (k === 1) a.cd = 3;
    if (k === 1 && a.id === 13) energy(a, 12);
    if (k === 0 && a.id === 23) energy(a, 10);
  }
  if (k === 3 && needsAnchor(b, a)) {
    b.wind.anchored.push(a.row);
    tell(b, a.name + ' ปักสมอ · ' + windRow(a.row) + 'ยึดแล้ว');
    float(b, a, 'ยึด' + windRow(a.row), 'good');
  }
  if (a.vespera && b.mirrors.active) reflectShadows(b,a,rng);
  else if (seal) {
    b.judge.sealed=b.last.seal=seal;
    b.last.targets=[];
    float(b,a,s.name,'good');
    tell(b,'เหลือ'+(seal==='blade'?'ตะเกียงดูด EN':'ดาบฟันทั้งทีม')+' · ผนึกเพิ่มไม่ได้ในรอบนี้');
  } else if (a.argus && a.judging) passVerdict(b,a,s,rng);
  else if (a.aira && a.gust) resolveGust(b, a, s, rng);
  else if (a.aira && a.stagger) {
    a.stagger = false;
    float(b, a, 'งดโจมตี', 'blue');
  } else if (s.mult) {
    const burning = a.twin && !a.fireRole && !s.all && !opponents.some(u=>u.challenge)
      ? opponents.filter(u=>u.burn) : [];
    const targets = s.all ? opponents : [a.foe ? foeTarget(burning.length ? burning : opponents, rng) : b.units[b.target]];
    if (s.targets === 2 && opponents.length > 1) {
      // Keep the selected target, then wrap around to the next living foe.
      targets.push(opponents[(opponents.indexOf(targets[0]) + 1) % opponents.length]);
    }
    b.last.targets = targets.map((d) => d.idx);
    for (const d of targets) hit(b, a, d, s, rng);
  }
  if (s.chill || s.freeze) b.order.sort(bySpeed);
  a.thawed = false;
  turnEnd(a);
  if (!a.foe) {
    const base = a.atk * rowOutput(a);
    if (s.fx === 'challenge') {
      a.challenge = 2;
      barrier(b, a, a.max * .2);
      float(b, a, 'ยั่วยุ', 'blue');
    }
    if (s.fx === 'intercept') a.intercept = 2;
    if (s.fx === 'leafGift') heal(b, mostInjured(b), base * 0.65);
    if (s.fx === 'echo') {
      const ally = b.heroes.filter(u => u !== a && alive(u)).sort((x, y) => x.energy - y.energy)[0];
      if (ally && ally.energy < 100) {
        const gain = Math.min(15, 100 - ally.energy);
        energy(ally, gain);
        float(b, ally, '+' + gain + ' EN', 'blue');
        tell(b, s.name + ' → ' + ally.name + ' +' + gain + ' EN');
      }
    }
    const p = base * (a.id === 8 ? 1.25 : 1);
    if (s.fx === 'guard') {
      a.protect = 1;
      float(b, a, 'ตั้งรับ', 'blue');
    }
    for (let d of b.heroes) {
      if (s.fx === 'worldTree') {
        const fallen = !alive(d);
        if (fallen) clearDebuffs(d);
        heal(b, d, d.max * 0.5);
        if (fallen) tell(b, 'พฤกษาคืนโลก · ชุบชีวิต' + d.name);
        if (!d.seedSpent) d.lifeSeed = true;
        continue;
      }
      if (s.fx === 'revive' && !alive(d)) {
        clearDebuffs(d);
        heal(b, d, d.max * 0.35);
      }
      if (!alive(d)) continue;
      if (s.quicken && d !== a && d.cd > 0) {
        d.cd--;
        float(b,d,'คูลดาวน์ −1','blue');
        tell(b,s.name + ' → ' + d.name + ' · คูลดาวน์เหลือ ' + d.cd);
      }
      const healing = a.id === 16 && ratio(d) < 0.5 ? p * 1.3 : p;
      switch (s.fx) {
        case 'tempo':
          d.tempo = 2;
          if (d !== a) grantLunarEnergy(b,d,45,s.name);
          break;
        case 'rewind':
          if (d !== a) {
            d.cd = 0;
            d.encore = 2;
            grantLunarEnergy(b,d,100,s.name);
            const gain = d.awakened ? Math.min(20,100-d.solar) : 0;
            d.solar += gain;
            float(b,d,gain ? 'เกจม่วง +' + gain : 'เสียงสะท้อน','blue');
            tell(b,d.name + ' · สกิลพร้อม · เสียงสะท้อน 2 เทิร์น' + (gain ? ' · เกจม่วง +' + gain : ''));
          }
          break;
        case 'intercept':
          barrier(b, d, a.max * .22);
          break;
        case 'citadel':
          d.crest = 2;
          barrier(b, d, a.max * .35);
          break;
        case 'garden':
          heal(b, d, base * 1.35);
          d.regen = 3;
          d.regenPower = base * 0.45;
          break;
        case 'wings':
          clearDebuffs(d);
          heal(b, d, base * 2.3);
          d.immune = 2;
          break;
        case 'returnTide':
          heal(b, d, (d.max - d.hp) / 2);
          break;
        case 'heal':
          heal(b, d, healing * 1.1);
          break;
        case 'light':
          heal(b, d, p * 0.95);
          barrier(b, d, base * 0.55);
          break;
        case 'spring':
          clearDebuffs(d);
          heal(b, d, p * 2.05);
          break;
        case 'revive':
          heal(b, d, p * 1.55);
          break;
        case 'shield':
          barrier(b, d, p * 1.25);
          break;
        case 'fort':
          barrier(b, d, p * 1.7);
          break;
        case 'song':
          heal(b, d, healing * 0.75);
          d.buff = 2;
          break;
        case 'rally':
          if (d !== a) {
            energy(d, 40);
            float(b, d, '+40 EN', 'blue');
          }
          break;
      }
    }
  }
  if (!a.foe && b.mirrors?.active) recordShadow(b,a,k);
  if (s.fx === 'tempo') b.order.sort(bySpeed);
  advance(b);
  return true;
}
function autoPick(b) {
  const k = chooseMove(b), a = b.now;
  if (!a.foe && b.mirrors?.active) {
    const m=b.mirrors, opening=m.casts && !m.first, closing=mirrorCloser(b)===a;
    if (opening || closing) {
      const wave=m.first?.k===2, strip=m.first?.k===4;
      if (k===2 || k===0 || (k===4 && wave)) {
        if (!wave && !strip && (a.crest || (a.id===12 && ratio(a)>.7))) return 0;
        return legal(a,1) ? 1 : 3;
      }
    }
  }
  if (b.judge?.judging && !a.foe && !b.judge.sealed) {
    b.sealTarget='';
    if (k===0 || !b.order.some(u=>!u.foe && alive(u))) {
      const safe=b.heroes.filter(alive).every(h=>h.crest || (h.protect && h.shield>=h.max*.5));
      chooseSeal(b,safe?'lamp':'blade');
      return 0;
    }
  }
  if (b.twins && !a.foe) {
    const pair=b.foes.filter(u=>u.twin && alive(u));
    if (b.twins.deadline || !b.foes.some(u=>u.attendant && alive(u))) {
      b.target=pair.sort((u,v)=>ratio(v)-ratio(u))[0].idx;
      if (b.twins.deadline) {
        // Spend burst skills before the other fox returns. Retain a ready party revive.
        if (k===4 && a.id===2 && b.heroes.some(u=>!alive(u))) return k;
        const ready=[4,2,1,0].filter(move=>legal(a,move));
        const power=move=>a.kit[move===4?3:move]?.mult || 0;
        return ready.sort((x,y)=>power(y)-power(x))[0];
      }
    }
  }
  if (needsAnchor(b, a)) {
    const last = !b.order.some(u => !u.foe && u.row === a.row && alive(u) && (!u.burn || u.hp + u.shield > u.dot || u.lifeSeed));
    if (k === 0 || last) return 3;
  }
  return k;
}
function chooseMove(b) {
  let a = b.now;
  if (a.foe) return 0;
  const allies = b.heroes.filter(alive),
    hurt = Math.min(...allies.map(ratio)),
    foes = b.foes.filter(alive);
  b.target = foes.sort((x, y) => x.hp / affinity(a, x) - y.hp / affinity(a, y))[0].idx;
  if (a.awakened && a.id === 13) {
    const friends = allies.filter(d => d !== a);
    // Let allies spend full meters before rewinding them.
    if (legal(a,4) && friends.some(d => d.energy < 60 || d.cd >= 2 ||
        (d.awakened && d.solar >= 80 && d.solar < 100))) return 4;
    if (legal(a,2)) return 2;
    if (legal(a,4) && friends.some(d => d.energy < 100 || d.cd > 0)) return 4;
    const main = foes.reduce((x,y)=>x.hp+x.shield >= y.hp+y.shield ? x : y);
    b.target = main.idx;
    if (legal(a,1) && (!main.crack || friends.some(d => d.cd > 0))) return 1;
    return 0;
  }
  if (a.awakened && a.id === 12) {
    const splash = foes.some(u => !u.frozen && intent(u).all);
    if (legal(a, 4) && (splash || hurt < .55 || !legal(a, 2))) return 4;
    if (legal(a, 2) && (splash || hurt < .8 || !a.intercept)) return 2;
    if (legal(a, 1) && ratio(a) > .3 && foes.some(u => !u.frozen && !intent(u).all)) return 1;
    if (ratio(a) < .25 && a.intercept) return 3;
    return 0;
  }
  if (a.awakened && a.id === 2) {
    const danger = foes.some(d => !d.frozen && intent(d).all);
    if (legal(a, 4) && (allies.length < b.heroes.length || hurt < 0.35 ||
        (danger && allies.some(d => !d.lifeSeed && !d.seedSpent)))) return 4;
    if (legal(a, 2) && (hurt < 0.6 || allies.some(d => d.burn || d.crack || d.weak) ||
        foes.some(d => !d.frozen && ['weak','burn','break'].includes(intent(d).fx) && allies.some(u => !u.immune)))) return 2;
    if (legal(a, 1) && (danger || hurt < 0.85)) return 1;
    return 0;
  }
  if (legal(a, 4)) return 4;
  // When the whole pack is fresh, prime a durable target before spending the ultimate.
  if (a.awakened && a.id === 0 && legal(a, 2) && legal(a, 1) &&
      foes.every(d => !d.embers && !d.burn) && foes.some(d => d.hp + d.shield > 6 * a.atk))
    return 1;
  if (legal(a, 2) && a.kit[2].freeze === 'selected') {
    // Interrupt a pending special before a normal attack. Fall back to a boss slow.
    const priority = d => (intent(d).fx ? 4 : 0) + (b.order.includes(d) ? 2 : 0) + (intent(d).all ? 1 : 0);
    const target = foes.filter(canFreeze).sort((x, y) => priority(y) - priority(x))[0]
      ?? foes.find(d => d.fx === 'boss') ?? foes[0];
    b.target = target.idx;
    return 2;
  }
  if (
    legal(a, 2) &&
    (a.kit[2].mult || hurt < 0.58 || (a.kit[2].fx === 'revive' && allies.length < b.heroes.length))
  )
    return 2;
  if (legal(a, 1) && (a.job !== 2 || hurt < 0.79)) return 1;
  return 0;
}

// A drop's displayed number remains stable after the inventory is compacted.
function itemNumber(g, id) {
  return id < equipment.length ? id + 1 : (g.items[id].serial ?? id + 1);
}
function setPinned(g, id, pinned) {
  if (!Number.isInteger(id) || !ownedGear(g, id) || typeof pinned !== 'boolean') return false;
  g.items[id].pinned = pinned;
  return true;
}
function sellable(g, id) {
  return Number.isInteger(id) && id >= 0 && ownedGear(g, id) && !inUse(g.items[id]) && !g.items[id].pinned;
}
function resale(g, id) {
  const piece = gearAt(g, id);
  let spent = 0;
  for (let j = 0; j < g.items[id].plus; j++) spent += forgeCost(j);
  return salePrices[piece.rare] + Math.floor(spent / 2);
}
function quoteSale(g, ids) {
  if (!ids.length || new Set(ids).size !== ids.length || ids.some((id) => !sellable(g, id))) return null;
  return {
    ids: ids.slice(),
    serials: ids.map((id) => itemNumber(g, id)),
    gold: sum(ids.map((id) => resale(g, id))),
  };
}
function sellItems(g, quote) {
  if (!quote) return 0;
  const checked = quoteSale(g, quote.ids);
  if (!checked || quote.gold !== checked.gold || checked.serials.some((n, i) => n !== quote.serials[i]))
    return 0;
  const chosen = new Set(checked.ids),
    remain = [];
  g.lastItemNumber = Math.max(g.items.length, g.lastItemNumber);
  for (const [i, item] of g.items.entries()) {
    if (chosen.has(i)) {
      g.soldUpgrades += item.plus;
      if (item.plus >= MASTER_FORGE_LEVEL) g.soldMax++;
      if (i < equipment.length) remain.push({ sold: true, owner: -1, farmOwner: -1, plus: 0 });
    } else
      remain.push(i >= equipment.length && item.serial === undefined ? { ...item, serial: i + 1 } : item);
  }
  g.items = remain;
  g.gold += checked.gold;
  return checked.gold;
}
function validateLastFarm(g, valid) {
  const r = g.lastFarm;
  if (
    !r ||
    !farmAllowed(g, r.tier, r.set) ||
    !validRunGoal(r.goal) ||
    !valid(r.done, r.goal) ||
    !Array.isArray(r.drops) ||
    r.drops.length > r.done
  )
    throw Error('farm report');
  let last = equipment.length,
    turn = 0;
  for (const x of r.drops) {
    if (
      !valid(x.serial, g.lastItemNumber) ||
      x.serial <= last ||
      !valid(x.turn, r.done) ||
      x.turn <= turn ||
      !valid(x.base, equipment.length - 1) ||
      x.base % 4 !== r.set ||
      !valid(x.rare, grades.length - 1) ||
      !x.rare ||
      !x.sub ||
      typeof x.sub !== 'object' ||
      Array.isArray(x.sub) ||
      Object.keys(x.sub).length !== x.rare
    )
      throw Error('report item');
    for (const [key, v] of Object.entries(x.sub)) {
      const [low, high] = rollRange(x.rare, key);
      if (!Object.hasOwn(statNames, key) || !valid(v, high) || v < low) throw Error('report stat');
    }
    last = x.serial;
    turn = x.turn;
  }
}
function validRunGoal(goal) {
  return Number.isInteger(goal) && goal >= 1 && goal <= MAX_RUNS;
}
function createRaidRun(g, goal) {
  if (!autoFarmAllowed(g)) return null;
  if (!raidAllowed(g) || !validRunGoal(goal)) return null;
  return (g.lastRaid = { goal, done: 0, wins: 0 });
}
function createRun(g, tier, set, goal) {
  if (!autoFarmAllowed(g)) return null;
  if (!farmAllowed(g, tier, set) || !validRunGoal(goal)) return null;
  return (g.lastFarm = { tier, set, goal, done: 0, drops: [] });
}
function farmStep(g, report) {
  if (!autoFarmAllowed(g)) return false;
  if (!report || !validRunGoal(report.goal) || report.done >= report.goal) return false;
  const raid = report === g.lastRaid;
  if (raid ? !raidAllowed(g) : report !== g.lastFarm || !farmAllowed(g, report.tier, report.set))
    return false;
  const b = raid ? start(g, 0, null, true) : start(g, 0, { tier: report.tier, set: report.set });
  let moves = 0;
  while (!b.over && moves++ < 1500) {
    if (!action(b, autoPick(b))) return false;
  }
  if (!b.over) return false;
  report.done++;
  if (b.over === 'win') {
    win(g, b);
    if (raid) {
      report.wins++;
      return true;
    }
    const { serial, base, rare, sub } = g.items[b.reward.drop];
    report.drops.push({ turn: report.done, serial, base, rare, sub: { ...sub } });
  }
  return true;
}
