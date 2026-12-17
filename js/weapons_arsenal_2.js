(function () {
  'use strict';

  if (!window.SK || !window.SK.DATA) return;

  var W = window.SK.DATA.WEAPONS;
  var POOLS = window.SK.DATA.LOOT_POOLS;
  if (!W) return;

  var NEW_WEAPONS = {
    // 1. Swords, Katanas & Greatswords (12)
    knight_longsword: { id: 'knight_longsword', name: '騎士長劍', type: 'melee', spriteKind: 'sword', rarity: 'common', dmg: 10, energy: 0, rate: 0.42, range: 54, arc: 1.8, crit: 12, color: '#cbd5e1', sfx: 'melee' },
    twin_blade_greatsword: { id: 'twin_blade_greatsword', name: '雙刃大劍', type: 'melee', spriteKind: 'greatsword', rarity: 'uncommon', dmg: 16, energy: 0, rate: 0.58, range: 64, arc: 2.2, crit: 15, color: '#94a3b8', sfx: 'melee' },
    blood_blade: { id: 'blood_blade', name: '血刃', type: 'melee', spriteKind: 'katana', rarity: 'epic', dmg: 15, energy: 0, rate: 0.34, range: 60, arc: 2.0, crit: 25, color: '#dc2626', sfx: 'melee', lifesteal: true },
    crystal_crab_katana: { id: 'crystal_crab_katana', name: '晶蟹太刀', type: 'melee', spriteKind: 'katana', rarity: 'legendary', dmg: 18, energy: 2, rate: 0.44, range: 66, arc: 2.3, crit: 30, color: '#38bdf8', sfx: 'freeze', iceSpikes: true, freeze: true },
    flame_greatsword: { id: 'flame_greatsword', name: '火焰巨劍', type: 'melee', spriteKind: 'greatsword', rarity: 'epic', dmg: 22, energy: 2, rate: 0.62, range: 68, arc: 2.3, crit: 18, color: '#f97316', sfx: 'melee', burn: true, scorch: true },
    thunder_warblade: { id: 'thunder_warblade', name: '雷電戰刃', type: 'melee', spriteKind: 'sword', rarity: 'rare', dmg: 14, energy: 1, rate: 0.38, range: 58, arc: 1.9, crit: 22, color: '#38bdf8', sfx: 'lightning', chainLightning: 2 },
    lightsaber_blue: { id: 'lightsaber_blue', name: '光劍·藍', type: 'melee', spriteKind: 'lightsaber', rarity: 'rare', dmg: 13, energy: 0, rate: 0.32, range: 62, arc: 2.2, crit: 18, color: '#3b82f6', sfx: 'saber' },
    lightsaber_purple: { id: 'lightsaber_purple', name: '光劍·紫', type: 'melee', spriteKind: 'lightsaber', rarity: 'epic', dmg: 17, energy: 1, rate: 0.30, range: 66, arc: 2.4, crit: 28, color: '#a855f7', sfx: 'saber', chainLightning: 2 },
    lightsaber_gold: { id: 'lightsaber_gold', name: '光劍·土豪金', type: 'melee', spriteKind: 'lightsaber', rarity: 'mythic', dmg: 24, energy: 3, rate: 0.28, range: 82, arc: 3.1, crit: 35, color: '#facc15', sfx: 'saber', shockwave: true },
    executioner_axe: { id: 'executioner_axe', name: '斬首者', type: 'melee', spriteKind: 'axe', rarity: 'rare', dmg: 20, energy: 0, rate: 0.56, range: 60, arc: 2.1, crit: 25, color: '#64748b', sfx: 'melee' },
    caliburn_greatsword: { id: 'caliburn_greatsword', name: '咖哩棒', type: 'melee', spriteKind: 'greatsword', rarity: 'mythic', dmg: 34, energy: 6, rate: 0.68, range: 86, arc: 2.8, crit: 32, color: '#fde047', sfx: 'saber', shockwave: true },
    phantom_scythe: { id: 'phantom_scythe', name: '幽靈鐮刀', type: 'melee', spriteKind: 'scythe', rarity: 'epic', dmg: 19, energy: 1, rate: 0.48, range: 70, arc: 2.5, crit: 24, color: '#8b5cf6', sfx: 'melee', lifesteal: true },

    // 2. Hammers, Axes, Spears & Daggers (10)
    iron_warhammer: { id: 'iron_warhammer', name: '戰錘', type: 'melee', spriteKind: 'hammer', rarity: 'common', dmg: 14, energy: 0, rate: 0.65, range: 52, arc: 2.0, crit: 10, color: '#9ca3af', sfx: 'hammer', shockwave: true },
    mjolnir_hammer: { id: 'mjolnir_hammer', name: '雷神戰錘', type: 'melee', spriteKind: 'hammer', rarity: 'legendary', dmg: 24, energy: 3, rate: 0.55, range: 64, arc: 2.4, crit: 25, color: '#60a5fa', sfx: 'lightning', chainLightning: 3, shockwave: true },
    explosive_warhammer: { id: 'explosive_warhammer', name: '爆炸戰錘', type: 'melee', spriteKind: 'hammer', rarity: 'epic', dmg: 26, energy: 3, rate: 0.72, range: 60, arc: 2.3, crit: 18, color: '#ef4444', sfx: 'explosion', explosive: true, scorch: true, shockwave: true },
    frost_greataxe: { id: 'frost_greataxe', name: '冰霜巨斧', type: 'melee', spriteKind: 'axe', rarity: 'rare', dmg: 19, energy: 1, rate: 0.58, range: 62, arc: 2.2, crit: 18, color: '#67e8f9', sfx: 'freeze', freeze: true },
    flame_spear: { id: 'flame_spear', name: '烈焰長矛', type: 'melee', spriteKind: 'spear', rarity: 'uncommon', dmg: 14, energy: 1, rate: 0.44, range: 76, arc: 1.4, crit: 20, color: '#fb923c', sfx: 'melee', burn: true },
    thunder_spear: { id: 'thunder_spear', name: '雷霆長槍', type: 'melee', spriteKind: 'spear', rarity: 'rare', dmg: 16, energy: 1, rate: 0.42, range: 78, arc: 1.45, crit: 22, color: '#38bdf8', sfx: 'lightning', chainLightning: 2 },
    shadow_dagger: { id: 'shadow_dagger', name: '暗影匕首', type: 'melee', spriteKind: 'dagger', rarity: 'uncommon', dmg: 8, energy: 0, rate: 0.18, range: 44, arc: 1.4, crit: 45, color: '#475569', sfx: 'melee' },
    venom_dagger: { id: 'venom_dagger', name: '劇毒短刃', type: 'melee', spriteKind: 'dagger', rarity: 'rare', dmg: 9, energy: 0, rate: 0.20, range: 46, arc: 1.45, crit: 35, color: '#22c55e', sfx: 'melee', poison: true },
    vampire_fang_dagger: { id: 'vampire_fang_dagger', name: '吸血短劍', type: 'melee', spriteKind: 'dagger', rarity: 'epic', dmg: 11, energy: 0, rate: 0.22, range: 48, arc: 1.5, crit: 32, color: '#e11d48', sfx: 'melee', lifesteal: true },
    reaper_scythe: { id: 'reaper_scythe', name: '死神之鐮', type: 'melee', spriteKind: 'scythe', rarity: 'mythic', dmg: 28, energy: 4, rate: 0.52, range: 84, arc: 3.0, crit: 38, color: '#a855f7', sfx: 'melee', lifesteal: true, shockwave: true },

    // 3. Bows & Crossbows (8)
    hunter_bow: { id: 'hunter_bow', name: '獵弓', type: 'bow', spriteKind: 'bow', rarity: 'common', dmg: 11, energy: 1, rate: 0.48, speed: 620, spread: 0.04, count: 1, size: 5, crit: 20, color: '#d97706', sfx: 'bow', bulletShape: 'arrow' },
    composite_bow: { id: 'composite_bow', name: '複合弓', type: 'bow', spriteKind: 'bow', rarity: 'uncommon', dmg: 15, energy: 2, rate: 0.45, speed: 700, spread: 0.03, count: 1, size: 5, crit: 28, color: '#a16207', sfx: 'bow', pierce: true, bulletShape: 'arrow' },
    frost_bow: { id: 'frost_bow', name: '冰霜之弓', type: 'bow', spriteKind: 'bow', rarity: 'rare', dmg: 16, energy: 2, rate: 0.50, speed: 660, spread: 0.04, count: 1, size: 6, crit: 25, color: '#38bdf8', sfx: 'freeze', freeze: true, bulletShape: 'ice' },
    flame_bow: { id: 'flame_bow', name: '火焰之弓', type: 'bow', spriteKind: 'bow', rarity: 'rare', dmg: 17, energy: 2, rate: 0.48, speed: 660, spread: 0.04, count: 1, size: 6, crit: 25, color: '#f97316', sfx: 'bow', burn: true, scorch: true, bulletShape: 'flame' },
    hero_bow: { id: 'hero_bow', name: '英雄弓', type: 'bow', spriteKind: 'bow', rarity: 'epic', dmg: 13, energy: 3, rate: 0.52, speed: 680, spread: 0.22, count: 3, size: 6, crit: 30, color: '#eab308', sfx: 'bow', pierce: true, bulletShape: 'arrow' },
    star_bow: { id: 'star_bow', name: '群星之弓', type: 'bow', spriteKind: 'bow', rarity: 'mythic', dmg: 22, energy: 6, rate: 0.58, speed: 740, spread: 0.06, count: 1, size: 8, crit: 40, color: '#c084fc', sfx: 'magic', splitOnHit: 4, chainLightning: 3, freeze: true, burn: true, bulletShape: 'star' },
    windforce_bow: { id: 'windforce_bow', name: '風之力', type: 'bow', spriteKind: 'bow', rarity: 'epic', dmg: 16, energy: 2, rate: 0.34, speed: 820, spread: 0.02, count: 1, size: 5, crit: 35, color: '#34d399', sfx: 'bow', homing: true, pierce: true, bulletShape: 'arrow' },
    magic_bow: { id: 'magic_bow', name: '魔法弓', type: 'bow', spriteKind: 'bow', rarity: 'legendary', dmg: 10, energy: 5, rate: 0.56, speed: 640, spread: 0.36, count: 5, size: 5, crit: 28, color: '#818cf8', sfx: 'magic', homing: true, bulletShape: 'arrow' },

    // 4. Elemental Staves & Wands (10)
    staff_of_flame: { id: 'staff_of_flame', name: '火焰法杖', type: 'magic', spriteKind: 'staff', rarity: 'uncommon', dmg: 8, energy: 3, rate: 0.55, speed: 460, spread: 0.35, count: 5, size: 6, crit: 15, color: '#f97316', sfx: 'magic', burn: true, bulletShape: 'flame' },
    staff_of_frost: { id: 'staff_of_frost', name: '冰霜法杖', type: 'magic', spriteKind: 'staff', rarity: 'rare', dmg: 10, energy: 4, rate: 0.58, speed: 480, spread: 0.30, count: 4, size: 6, crit: 18, color: '#38bdf8', sfx: 'freeze', freeze: true, iceSpikes: true, bulletShape: 'ice' },
    staff_of_thunder: { id: 'staff_of_thunder', name: '閃電法杖', type: 'magic', spriteKind: 'staff', rarity: 'epic', dmg: 12, energy: 4, rate: 0.50, speed: 560, spread: 0.25, count: 3, size: 6, crit: 22, color: '#facc15', sfx: 'lightning', chainLightning: 3, bulletShape: 'bolt' },
    staff_of_plague: { id: 'staff_of_plague', name: '劇毒法杖', type: 'magic', spriteKind: 'staff', rarity: 'rare', dmg: 8, energy: 3, rate: 0.52, speed: 440, spread: 0.38, count: 5, size: 6, crit: 14, color: '#4ade80', sfx: 'magic', poison: true, bulletShape: 'orb' },
    staff_of_shooting_stars: { id: 'staff_of_shooting_stars', name: '隕石法杖', type: 'magic', spriteKind: 'staff', rarity: 'mythic', dmg: 26, energy: 10, rate: 0.85, speed: 420, spread: 0.40, count: 3, size: 11, crit: 25, color: '#fb7185', sfx: 'explosion', explosive: true, burn: true, scorch: true, bulletShape: 'star' },
    fine_magic_staff: { id: 'fine_magic_staff', name: '精緻法杖', type: 'magic', spriteKind: 'staff', rarity: 'epic', dmg: 9, energy: 4, rate: 0.62, speed: 400, spread: 0.45, count: 6, size: 6, crit: 16, color: '#a78bfa', sfx: 'magic', radial: true, bulletShape: 'orb' },
    necromancer_wand: { id: 'necromancer_wand', name: '死靈法杖', type: 'magic', spriteKind: 'wand', rarity: 'legendary', dmg: 13, energy: 4, rate: 0.44, speed: 500, spread: 0.20, count: 2, size: 6, crit: 24, color: '#9333ea', sfx: 'magic', lifesteal: true, homing: true, bulletShape: 'orb' },
    holy_wand: { id: 'holy_wand', name: '聖光魔杖', type: 'magic', spriteKind: 'wand', rarity: 'rare', dmg: 14, energy: 2, rate: 0.36, speed: 640, spread: 0.06, count: 1, size: 6, crit: 42, color: '#fef08a', sfx: 'magic', pierce: true, bulletShape: 'star' },
    glacier_wand: { id: 'glacier_wand', name: '寒冰魔杖', type: 'magic', spriteKind: 'wand', rarity: 'epic', dmg: 14, energy: 3, rate: 0.48, speed: 540, spread: 0.08, count: 1, size: 7, crit: 22, color: '#67e8f9', sfx: 'freeze', splitOnHit: 3, freeze: true, bulletShape: 'ice' },
    tempest_wand: { id: 'tempest_wand', name: '風暴魔杖', type: 'magic', spriteKind: 'wand', rarity: 'legendary', dmg: 13, energy: 4, rate: 0.40, speed: 580, spread: 0.18, count: 2, size: 6, crit: 26, color: '#22d3ee', sfx: 'lightning', waveMotion: true, chainLightning: 2, bulletShape: 'bolt' },

    // 5. Laser Cannons & Weird/Mythic Weapons (8)
    judgement_laser: { id: 'judgement_laser', name: '審判之雷射', type: 'laser', spriteKind: 'laser', rarity: 'epic', dmg: 16, energy: 5, rate: 0.52, width: 10, crit: 24, color: '#f59e0b', sfx: 'laser', multiLaser: 2 },
    rainbow_laser: { id: 'rainbow_laser', name: '彩虹雷射', type: 'laser', spriteKind: 'laser', rarity: 'mythic', dmg: 20, energy: 8, rate: 0.48, width: 14, crit: 30, color: '#ec4899', sfx: 'laser', multiLaser: 3, burn: true, freeze: true },
    freeze_laser_gun: { id: 'freeze_laser_gun', name: '冰霜雷射槍', type: 'laser', spriteKind: 'laser', rarity: 'rare', dmg: 13, energy: 3, rate: 0.44, width: 8, crit: 20, color: '#38bdf8', sfx: 'freeze', freeze: true },
    ion_laser_cannon: { id: 'ion_laser_cannon', name: '電離子雷射', type: 'laser', spriteKind: 'laser', rarity: 'legendary', dmg: 18, energy: 5, rate: 0.46, width: 11, crit: 26, color: '#6366f1', sfx: 'plasma', chainLightning: 3 },
    golden_boomerang: { id: 'golden_boomerang', name: '黃金迴旋鏢', type: 'gun', spriteKind: 'orb', rarity: 'rare', dmg: 12, energy: 1, rate: 0.42, speed: 540, spread: 0.05, count: 1, size: 7, crit: 22, color: '#facc15', sfx: 'boomerang', boomerang: true, pierce: true, bulletShape: 'saw' },
    thunder_shuriken: { id: 'thunder_shuriken', name: '雷霆飛鏢', type: 'gun', spriteKind: 'orb', rarity: 'epic', dmg: 11, energy: 2, rate: 0.34, speed: 600, spread: 0.14, count: 2, size: 6, crit: 28, color: '#38bdf8', sfx: 'throw', boomerang: true, chainLightning: 2, bulletShape: 'star' },
    emperor_fish: { id: 'emperor_fish', name: '鹹魚王', type: 'melee', spriteKind: 'fish', rarity: 'legendary', dmg: 22, energy: 2, rate: 0.46, range: 68, arc: 2.5, crit: 30, color: '#7dd3fc', sfx: 'freeze', freeze: true, shockwave: true },
    unicorn_beam: { id: 'unicorn_beam', name: '彩虹獨角獸光束', type: 'laser', spriteKind: 'laser', rarity: 'mythic', dmg: 22, energy: 9, rate: 0.45, width: 15, crit: 34, color: '#f472b6', sfx: 'plasma', multiLaser: 3, chainLightning: 2 }
  };

  var BIOME_RARITIES = [
    { common: true, uncommon: true, rare: true },
    { uncommon: true, rare: true, epic: true },
    { rare: true, epic: true, legendary: true, mythic: true }
  ];

  var ids = Object.keys(NEW_WEAPONS);
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i];
    var weapon = NEW_WEAPONS[id];
    if (!W[id]) W[id] = weapon;
    if (POOLS) {
      for (var b = 0; b < BIOME_RARITIES.length; b++) {
        if (BIOME_RARITIES[b][weapon.rarity] && Array.isArray(POOLS[b])) {
          if (POOLS[b].indexOf(id) === -1) POOLS[b].push(id);
        }
      }
    }
  }
})();
