(function () {
  'use strict';
  if (!window.SK || !window.SK.DATA) return;

  var W = window.SK.DATA.WEAPONS;
  var POOLS = window.SK.DATA.LOOT_POOLS;

  var ARSENAL = [
    // 1. Pistols & Dual Pistols (8)
    { id: 'old_revolver', name: '左輪手槍', type: 'gun', spriteKind: 'pistol', rarity: 'common', dmg: 6, energy: 1, rate: 0.34, speed: 580, spread: 0.05, count: 1, crit: 15, color: '#e6c36a', size: 4, sfx: 'pistol' },
    { id: 'desert_eagle', name: '沙漠之鷹', type: 'gun', spriteKind: 'pistol', rarity: 'uncommon', dmg: 10, energy: 2, rate: 0.36, speed: 640, spread: 0.04, count: 1, crit: 22, color: '#ffd166', size: 5, sfx: 'pistol' },
    { id: 'golden_revolver', name: '黃金左輪', type: 'gun', spriteKind: 'pistol', rarity: 'rare', dmg: 14, energy: 2, rate: 0.28, speed: 680, spread: 0.03, count: 1, crit: 35, color: '#ffdf4d', size: 5, sfx: 'pistol', pierce: true },
    { id: 'frost_eagle', name: '冰霜之鷹', type: 'gun', spriteKind: 'pistol', rarity: 'rare', dmg: 11, energy: 2, rate: 0.32, speed: 620, spread: 0.05, count: 1, crit: 25, color: '#66e0ff', size: 5, sfx: 'freeze', freeze: true, bulletShape: 'ice' },
    { id: 'flame_eagle', name: '烈焰之鷹', type: 'gun', spriteKind: 'pistol', rarity: 'rare', dmg: 12, energy: 2, rate: 0.32, speed: 620, spread: 0.05, count: 1, crit: 24, color: '#ff6b2b', size: 5, sfx: 'pistol', burn: true, scorch: true, bulletShape: 'flame' },
    { id: 'poison_eagle', name: '劇毒之鷹', type: 'gun', spriteKind: 'pistol', rarity: 'rare', dmg: 11, energy: 2, rate: 0.31, speed: 610, spread: 0.05, count: 1, crit: 22, color: '#52e068', size: 5, sfx: 'pistol', poison: true, bulletShape: 'orb' },
    { id: 'gemini_pistols', name: '雙子星手槍', type: 'gun', spriteKind: 'dual_pistol', rarity: 'epic', dmg: 12, energy: 3, rate: 0.22, speed: 660, spread: 0.12, count: 2, crit: 28, color: '#c77dff', size: 4, sfx: 'pistol', bulletShape: 'star' },
    { id: 'plasma_eagle', name: '等離子之鷹', type: 'gun', spriteKind: 'pistol', rarity: 'epic', dmg: 18, energy: 3, rate: 0.30, speed: 700, spread: 0.03, count: 1, crit: 32, color: '#38f2ff', size: 6, sfx: 'plasma', pierce: true, bulletShape: 'plasma' },

    // 2. SMGs & Assault Rifles (10)
    { id: 'smg_m1', name: '衝鋒槍一代', type: 'gun', spriteKind: 'smg', rarity: 'common', dmg: 4, energy: 1, rate: 0.12, speed: 560, spread: 0.14, count: 1, crit: 8, color: '#f4d35e', size: 3, sfx: 'shoot' },
    { id: 'ak_47', name: 'AK-47', type: 'gun', spriteKind: 'rifle', rarity: 'common', dmg: 6, energy: 1, rate: 0.16, speed: 600, spread: 0.10, count: 1, crit: 12, color: '#ffb74d', size: 4, sfx: 'shoot' },
    { id: 'frost_smg', name: '冰霜衝鋒槍', type: 'gun', spriteKind: 'smg', rarity: 'uncommon', dmg: 6, energy: 1, rate: 0.13, speed: 580, spread: 0.13, count: 1, crit: 14, color: '#7be8ff', size: 4, sfx: 'freeze', freeze: true, bulletShape: 'ice' },
    { id: 'smg_m4', name: '衝鋒槍四代', type: 'gun', spriteKind: 'smg', rarity: 'rare', dmg: 8, energy: 2, rate: 0.10, speed: 620, spread: 0.12, count: 1, crit: 18, color: '#ff9e44', size: 4, sfx: 'shoot' },
    { id: 'toxic_gas_rifle', name: '毒氣步槍', type: 'gun', spriteKind: 'rifle', rarity: 'rare', dmg: 10, energy: 2, rate: 0.18, speed: 590, spread: 0.08, count: 1, crit: 16, color: '#66ff66', size: 5, sfx: 'shoot', poison: true, bulletShape: 'orb' },
    { id: 'assault_rifle_pro', name: '突擊步槍Pro', type: 'gun', spriteKind: 'rifle', rarity: 'epic', dmg: 12, energy: 3, rate: 0.16, speed: 680, spread: 0.09, count: 2, crit: 22, color: '#4dabff', size: 4, sfx: 'shoot', bulletShape: 'bolt' },
    { id: 'thunder_smg', name: '雷電衝鋒槍', type: 'gun', spriteKind: 'smg', rarity: 'epic', dmg: 12, energy: 2, rate: 0.12, speed: 650, spread: 0.12, count: 1, crit: 20, color: '#7df9ff', size: 4, sfx: 'lightning', chainLightning: 2, bulletShape: 'bolt' },
    { id: 'hive_rifle', name: '蜂巢步槍', type: 'gun', spriteKind: 'rifle', rarity: 'epic', dmg: 14, energy: 3, rate: 0.24, speed: 560, spread: 0.08, count: 1, crit: 18, color: '#ffc93c', size: 5, sfx: 'shoot', homing: true, splitOnHit: 3, bulletShape: 'star' },
    { id: 'golden_ak_47', name: '黃金AK-47', type: 'gun', spriteKind: 'rifle', rarity: 'legendary', dmg: 18, energy: 2, rate: 0.13, speed: 700, spread: 0.06, count: 1, crit: 34, color: '#ffd700', size: 5, sfx: 'shoot', pierce: true },
    { id: 'phantom_assault', name: '幻影突擊槍', type: 'gun', spriteKind: 'rifle', rarity: 'legendary', dmg: 20, energy: 3, rate: 0.15, speed: 660, spread: 0.07, count: 2, crit: 30, color: '#b388ff', size: 5, sfx: 'plasma', waveMotion: true, pierce: true, bulletShape: 'plasma' },

    // 3. Shotguns (8)
    { id: 'shotgun_m1', name: '獵槍', type: 'shotgun', spriteKind: 'shotgun', rarity: 'common', dmg: 4, energy: 2, rate: 0.65, speed: 520, spread: 0.26, count: 4, crit: 10, color: '#f2b880', size: 4, sfx: 'shotgun' },
    { id: 'shotgun_m2', name: '散彈槍二代', type: 'shotgun', spriteKind: 'shotgun', rarity: 'uncommon', dmg: 5, energy: 3, rate: 0.62, speed: 550, spread: 0.30, count: 5, crit: 14, color: '#ffa94d', size: 4, sfx: 'shotgun' },
    { id: 'shotgun_m3', name: '散彈槍三代', type: 'shotgun', spriteKind: 'shotgun', rarity: 'rare', dmg: 6, energy: 4, rate: 0.60, speed: 570, spread: 0.34, count: 7, crit: 18, color: '#ff8533', size: 4, sfx: 'shotgun' },
    { id: 'flame_shotgun', name: '火焰散彈槍', type: 'shotgun', spriteKind: 'shotgun', rarity: 'rare', dmg: 6, energy: 4, rate: 0.58, speed: 540, spread: 0.30, count: 5, crit: 20, color: '#ff5722', size: 5, sfx: 'shotgun', burn: true, scorch: true, bulletShape: 'flame' },
    { id: 'knights_fist_pro', name: '騎士之拳Pro', type: 'shotgun', spriteKind: 'shotgun', rarity: 'epic', dmg: 8, energy: 5, rate: 0.52, speed: 600, spread: 0.28, count: 6, crit: 24, color: '#ffcf56', size: 5, sfx: 'shotgun', shockwave: true, bulletShape: 'orb' },
    { id: 'glacier_shotgun', name: '冰川散彈槍', type: 'shotgun', spriteKind: 'shotgun', rarity: 'epic', dmg: 8, energy: 5, rate: 0.56, speed: 570, spread: 0.32, count: 6, crit: 24, color: '#5ce1e6', size: 5, sfx: 'freeze', freeze: true, bulletShape: 'ice' },
    { id: 'thunder_shotgun', name: '雷霆散彈槍', type: 'shotgun', spriteKind: 'shotgun', rarity: 'legendary', dmg: 10, energy: 6, rate: 0.54, speed: 620, spread: 0.32, count: 6, crit: 28, color: '#4deeea', size: 5, sfx: 'lightning', chainLightning: 3, bulletShape: 'bolt' },
    { id: 'sakura_shotgun', name: '櫻花散彈槍', type: 'shotgun', spriteKind: 'shotgun', rarity: 'legendary', dmg: 9, energy: 6, rate: 0.56, speed: 580, spread: 0.30, count: 5, crit: 32, color: '#ff9ecd', size: 5, sfx: 'shotgun', splitOnHit: 4, bulletShape: 'star' },

    // 4. Snipers & Railguns (10)
    { id: 'rusty_sniper', name: '老舊狙擊槍', type: 'gun', spriteKind: 'sniper', rarity: 'common', dmg: 8, energy: 2, rate: 0.72, speed: 820, spread: 0.02, count: 1, crit: 30, color: '#d9c2a3', size: 4, sfx: 'sniper', pierce: true },
    { id: 'iron_railgun', name: '磁軌砲', type: 'gun', spriteKind: 'railgun', rarity: 'uncommon', dmg: 12, energy: 4, rate: 0.70, speed: 860, spread: 0.02, count: 1, crit: 26, color: '#6ec6ff', size: 6, sfx: 'railgun', pierce: true, bulletShape: 'bolt' },
    { id: 'frost_railgun', name: '冰霜磁軌砲', type: 'gun', spriteKind: 'railgun', rarity: 'rare', dmg: 16, energy: 5, rate: 0.68, speed: 860, spread: 0.02, count: 1, crit: 30, color: '#80f0ff', size: 6, sfx: 'railgun', freeze: true, pierce: true, bulletShape: 'ice' },
    { id: 'wraith_sniper', name: '魅影狙擊槍', type: 'gun', spriteKind: 'sniper', rarity: 'rare', dmg: 18, energy: 4, rate: 0.66, speed: 880, spread: 0.02, count: 1, crit: 40, color: '#a380ff', size: 5, sfx: 'sniper', pierce: true, waveMotion: true, bulletShape: 'plasma' },
    { id: 'bouncing_railgun', name: '彈跳磁軌砲', type: 'gun', spriteKind: 'railgun', rarity: 'epic', dmg: 22, energy: 6, rate: 0.68, speed: 840, spread: 0.02, count: 1, crit: 34, color: '#4dffb8', size: 7, sfx: 'railgun', pierce: true, splitOnHit: 4, bulletShape: 'plasma' },
    { id: 'thunder_railgun', name: '雷霆磁軌砲', type: 'gun', spriteKind: 'railgun', rarity: 'epic', dmg: 24, energy: 6, rate: 0.72, speed: 900, spread: 0.01, count: 1, crit: 36, color: '#5cd6ff', size: 7, sfx: 'railgun', pierce: true, chainLightning: 4, bulletShape: 'bolt' },
    { id: 'armor_piercing_sniper', name: '穿甲重狙', type: 'gun', spriteKind: 'sniper', rarity: 'epic', dmg: 28, energy: 6, rate: 0.85, speed: 940, spread: 0.01, count: 1, crit: 48, color: '#ff9944', size: 6, sfx: 'sniper', pierce: true, shockwave: true },
    { id: 'aurora_rail', name: '極光', type: 'laser', spriteKind: 'laser', rarity: 'legendary', dmg: 38, energy: 7, rate: 0.78, speed: 920, spread: 0.01, count: 1, crit: 45, color: '#66ffe0', size: 7, sfx: 'laser', pierce: true, multiLaser: 2, width: 10 },
    { id: 'soul_calibre', name: '靈魂校準', type: 'gun', spriteKind: 'sniper', rarity: 'mythic', dmg: 68, energy: 9, rate: 0.92, speed: 950, spread: 0.01, count: 1, crit: 65, color: '#ffe680', size: 7, sfx: 'sniper', pierce: true, shockwave: true, bulletShape: 'star' },
    { id: 'black_hole_sniper', name: '黑洞狙擊槍', type: 'gun', spriteKind: 'sniper', rarity: 'mythic', dmg: 58, energy: 10, rate: 0.98, speed: 880, spread: 0.01, count: 1, crit: 55, color: '#7a4dff', size: 9, sfx: 'plasma', pierce: true, explosive: true, shockwave: true, bulletShape: 'orb' },

    // 5. Heavy, Gatlings & Explosive Launchers (12)
    { id: 'rocket_launcher_m1', name: '火箭筒M1', type: 'gun', spriteKind: 'bazooka', rarity: 'common', dmg: 8, energy: 4, rate: 0.85, speed: 420, spread: 0.06, count: 1, crit: 10, color: '#ff7043', size: 7, sfx: 'explosion', explosive: true, scorch: true, bulletShape: 'missile' },
    { id: 'grenade_launcher_m2', name: '榴彈發射器', type: 'gun', spriteKind: 'launcher', rarity: 'uncommon', dmg: 12, energy: 4, rate: 0.72, speed: 440, spread: 0.08, count: 1, crit: 14, color: '#ff944d', size: 7, sfx: 'explosion', explosive: true, scorch: true, bulletShape: 'orb' },
    { id: 'pyro_flamethrower', name: '火焰噴射器', type: 'gun', spriteKind: 'rifle', rarity: 'uncommon', dmg: 6, energy: 1, rate: 0.09, speed: 380, spread: 0.24, count: 1, crit: 12, color: '#ff521b', size: 6, sfx: 'shoot', burn: true, scorch: true, bulletShape: 'flame' },
    { id: 'frost_mortar', name: '冰霜迫擊砲', type: 'gun', spriteKind: 'launcher', rarity: 'rare', dmg: 16, energy: 5, rate: 0.82, speed: 400, spread: 0.08, count: 1, crit: 18, color: '#66d9ff', size: 8, sfx: 'freeze', explosive: true, freeze: true, shockwave: true, bulletShape: 'ice' },
    { id: 'sawblade_launcher', name: '鋸片發射器', type: 'gun', spriteKind: 'launcher', rarity: 'rare', dmg: 15, energy: 4, rate: 0.48, speed: 560, spread: 0.05, count: 1, crit: 26, color: '#cfd8dc', size: 8, sfx: 'shoot', pierce: true, splitOnHit: 2, bulletShape: 'saw' },
    { id: 'venom_gatling', name: '劇毒加特林', type: 'gun', spriteKind: 'gatling', rarity: 'epic', dmg: 7, energy: 2, rate: 0.09, speed: 620, spread: 0.22, count: 2, crit: 16, color: '#55ee66', size: 4, sfx: 'gatling', poison: true, bulletShape: 'orb' },
    { id: 'blue_fire_gatling', name: '藍火加特林', type: 'gun', spriteKind: 'gatling', rarity: 'legendary', dmg: 9, energy: 2, rate: 0.08, speed: 660, spread: 0.20, count: 2, crit: 22, color: '#33b5ff', size: 4, sfx: 'gatling', burn: true, scorch: true, bulletShape: 'flame' },
    { id: 'homing_missile_pod', name: '追蹤導彈發射器', type: 'gun', spriteKind: 'launcher', rarity: 'legendary', dmg: 18, energy: 7, rate: 0.78, speed: 460, spread: 0.28, count: 3, crit: 20, color: '#ff6659', size: 7, sfx: 'explosion', homing: true, explosive: true, scorch: true, bulletShape: 'missile' },
    { id: 'plasma_cannon', name: '電漿加農砲', type: 'gun', spriteKind: 'railgun', rarity: 'legendary', dmg: 36, energy: 8, rate: 0.84, speed: 640, spread: 0.03, count: 1, crit: 32, color: '#40f9ff', size: 10, sfx: 'plasma', explosive: true, shockwave: true, chainLightning: 2, bulletShape: 'plasma' },
    { id: 'rainbow_gatling', name: '彩虹加特林', type: 'gun', spriteKind: 'gatling', rarity: 'mythic', dmg: 10, energy: 3, rate: 0.08, speed: 680, spread: 0.24, count: 3, crit: 28, color: '#ff66cc', size: 5, sfx: 'gatling', burn: true, freeze: true, poison: true, bulletShape: 'star' },
    { id: 'super_buddy_nuke', name: '核彈發射器', type: 'gun', spriteKind: 'bazooka', rarity: 'mythic', dmg: 75, energy: 12, rate: 1.1, speed: 360, spread: 0.04, count: 1, crit: 40, color: '#ffea00', size: 12, sfx: 'explosion', explosive: true, shockwave: true, scorch: true, burn: true, poison: true, bulletShape: 'missile' },
    { id: 'orbital_laser_designator', name: '衛星雷射標記器', type: 'laser', spriteKind: 'laser', rarity: 'mythic', dmg: 46, energy: 10, rate: 0.88, speed: 900, spread: 0.02, count: 1, crit: 42, color: '#ff4081', size: 9, sfx: 'laser', multiLaser: 3, width: 14, pierce: true, burn: true, scorch: true, shockwave: true }
  ];

  function addUnique(pool, id) {
    if (Array.isArray(pool) && pool.indexOf(id) === -1) pool.push(id);
  }

  for (var i = 0; i < ARSENAL.length; i++) {
    var def = ARSENAL[i];
    if (!W[def.id]) W[def.id] = def;
    if (POOLS) {
      var r = def.rarity;
      if (r === 'common' || r === 'uncommon' || r === 'rare') addUnique(POOLS[0], def.id);
      if (r === 'uncommon' || r === 'rare' || r === 'epic') addUnique(POOLS[1], def.id);
      if (r === 'rare' || r === 'epic' || r === 'legendary' || r === 'mythic') addUnique(POOLS[2], def.id);
    }
  }
})();
