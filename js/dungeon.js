/**
 * Soul Knight Pro — Tilemap-Based Living Room & Dungeon World Generator
 * Unified 2D grid[row][col] architecture with 4-tile-wide corridors,
 * per-room boundary doors, obstacle collision, and BFS connectivity verification.
 */
(function () {
  'use strict';

  const root = typeof window !== 'undefined' ? window : globalThis;
  root.SK = root.SK || {};

  // =========================================================================
  // Tile Constants
  // =========================================================================
  const TILE = 32;
  const T_VOID = 0;
  const T_FLOOR = 1;
  const T_WALL = 2;
  const T_DOOR_OPEN = 3;
  const T_DOOR_LOCKED = 4;
  const T_SPIKE = 5;

  const CORRIDOR_WIDTH = 4; // 4 tiles = 128px wide Soul Knight stone corridors
  const CELL_W = 28;        // Macro grid horizontal pitch (tiles)
  const CELL_H = 24;        // Macro grid vertical pitch (tiles)
  const GRID_MARGIN = 4;    // Outer void/wall border margin (tiles)

  // Cardinal directions
  const DIRS = [
    { name: 'N', dx: 0, dy: -1, opp: 'S' },
    { name: 'S', dx: 0, dy: 1,  opp: 'N' },
    { name: 'E', dx: 1, dy: 0,  opp: 'W' },
    { name: 'W', dx: -1, dy: 0, opp: 'E' }
  ];

  const DEFAULT_WEAPONS = [
    'bad_pistol', 'smg_m1', 'shotgun_m1', 'ak47', 'snow_fox_l',
    'laser_fish', 'plasma_eagle', 'flame_blaster', 'frost_bow', 'katana'
  ];

  const DEFAULT_DRINKS = [
    { id: 'milk',          name: '牛奶',     desc: '防禦 +1',       cost: 5 },
    { id: 'coffee',        name: '咖啡',     desc: '攻速 +8%',      cost: 5 },
    { id: 'tea',           name: '茶',       desc: '天賦槽 +1',     cost: 5 },
    { id: 'bloody_mary',   name: '血腥瑪麗', desc: '暴擊 +8%',      cost: 5 },
    { id: 'coconut_water', name: '椰子水',   desc: '護盾上限 +1',   cost: 5 }
  ];

  const DEFAULT_STATUES = [
    { id: 'paladin',   name: '聖騎士雕像', desc: '施放技能時獲得一層護盾' },
    { id: 'knight',    name: '騎士雕像',   desc: '施放技能時召喚小騎士助戰' },
    { id: 'elf',       name: '精靈雕像',   desc: '施放技能時釋放清彈衝擊波' },
    { id: 'wizard',    name: '巫師雕像',   desc: '施放技能時發射追蹤魔彈' },
    { id: 'assassin',  name: '刺客雕像',   desc: '施放技能時投擲三枚飛刀' },
    { id: 'berserker', name: '狂戰士雕像', desc: '施放技能時強化子彈體積與傷害' }
  ];

  // =========================================================================
  // Utility Helpers
  // =========================================================================
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    if (!arr || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function isTileWalkable(t) {
    return t === T_FLOOR || t === T_DOOR_OPEN || t === T_SPIKE;
  }

  const RARITY_WEIGHTS_BY_BIOME = [
    { common: 45, uncommon: 38, rare: 15, epic: 2, legendary: 0, mythic: 0 },
    { common: 10, uncommon: 28, rare: 36, epic: 20, legendary: 6, mythic: 0 },
    { common: 0,  uncommon: 8,  rare: 26, epic: 34, legendary: 22, mythic: 10 }
  ];

  const SHOP_RARITY_PRICE = {
    common:    { base: 18, perBiome: 4 },
    uncommon:  { base: 26, perBiome: 5 },
    rare:      { base: 36, perBiome: 6 },
    epic:      { base: 52, perBiome: 8 },
    legendary: { base: 72, perBiome: 10 },
    mythic:    { base: 96, perBiome: 12 }
  };

  function getWeaponShopCost(weaponDef, biomeIdx) {
    const scale = Math.max(1, biomeIdx || 1);
    const r = (weaponDef && weaponDef.rarity) || 'common';
    const tier = SHOP_RARITY_PRICE[r] || SHOP_RARITY_PRICE.common;
    return tier.base + scale * tier.perBiome;
  }

  function pickWeaponId(lootPool, weaponsMap, biomeIdx) {
    const bIdx = Math.max(0, Math.min(2, (biomeIdx || 1) - 1));
    const weights = RARITY_WEIGHTS_BY_BIOME[bIdx];
    const source = (Array.isArray(lootPool) && lootPool.length > 0)
      ? lootPool
      : (weaponsMap && typeof weaponsMap === 'object' ? Object.keys(weaponsMap) : DEFAULT_WEAPONS);

    if (weaponsMap && typeof weaponsMap === 'object' && source.length > 0) {
      let totalW = 0;
      const entries = [];
      for (let i = 0; i < source.length; i++) {
        const raw = source[i];
        const id = typeof raw === 'string' ? raw : (raw && raw.id);
        if (!id) continue;
        const def = weaponsMap[id];
        const w = def ? (weights[def.rarity] !== undefined ? weights[def.rarity] : 10) : 10;
        if (w > 0) {
          totalW += w;
          entries.push({ id: id, w: w });
        }
      }
      if (totalW > 0) {
        let roll = Math.random() * totalW;
        for (let i = 0; i < entries.length; i++) {
          roll -= entries[i].w;
          if (roll <= 0) return entries[i].id;
        }
        return entries[entries.length - 1].id;
      }
    }

    if (source.length > 0) {
      const item = pick(source);
      return typeof item === 'string' ? item : (item && item.id) || DEFAULT_WEAPONS[0];
    }
    return pick(DEFAULT_WEAPONS);
  }

  function pickDrink(drinks) {
    if (Array.isArray(drinks) && drinks.length > 0) {
      const d = pick(drinks);
      return typeof d === 'string' ? { id: d, name: d, cost: 5 } : Object.assign({ cost: 5 }, d);
    }
    return Object.assign({}, pick(DEFAULT_DRINKS));
  }

  function pickStatue(statues) {
    if (Array.isArray(statues) && statues.length > 0) {
      const s = pick(statues);
      return typeof s === 'string' ? { id: s, name: s } : Object.assign({}, s);
    }
    return Object.assign({}, pick(DEFAULT_STATUES));
  }

  function makeGrid(rows, cols, fillVal) {
    const g = new Array(rows);
    for (let r = 0; r < rows; r++) {
      const row = new Array(cols);
      row.fill(fillVal);
      g[r] = row;
    }
    return g;
  }

  function nextIdFactory(prefix) {
    let n = 1;
    return function () {
      return prefix + '_' + (n++);
    };
  }

  // =========================================================================
  // Shared World Instance Methods
  // =========================================================================
  function attachWorldMethods(world) {
    world.tileSize = TILE;

    world.tileAt = function tileAt(col, row) {
      if (row < 0 || row >= world.rows || col < 0 || col >= world.cols) {
        return T_VOID;
      }
      return world.grid[row][col];
    };

    world.tileAtWorld = function tileAtWorld(wx, wy) {
      const col = Math.floor(wx / TILE);
      const row = Math.floor(wy / TILE);
      return world.tileAt(col, row);
    };

    world.isWalkable = function isWalkable(wx, wy, rad, ignoreObstacles) {
      const r = typeof rad === 'number' && rad > 0 ? rad : 0;

      // 1. Exact circle-vs-tile AABB check against T_WALL / T_VOID / T_DOOR_LOCKED
      //    without inflating radius beyond rad
      if (r === 0) {
        if (!isTileWalkable(world.tileAtWorld(wx, wy))) return false;
      } else {
        const minCol = Math.floor((wx - r) / TILE);
        const maxCol = Math.floor((wx + r) / TILE);
        const minRow = Math.floor((wy - r) / TILE);
        const maxRow = Math.floor((wy + r) / TILE);
        const rSq = r * r;

        for (let row = minRow; row <= maxRow; row++) {
          for (let col = minCol; col <= maxCol; col++) {
            if (isTileWalkable(world.tileAt(col, row))) continue;
            const tx0 = col * TILE;
            const ty0 = row * TILE;
            const closestX = Math.max(tx0, Math.min(wx, tx0 + TILE));
            const closestY = Math.max(ty0, Math.min(wy, ty0 + TILE));
            const dx = wx - closestX;
            const dy = wy - closestY;
            if (dx * dx + dy * dy < rSq) return false;
          }
        }
      }

      // 2. Active solid obstacles only (forgiving 0.76 hitbox scale: halfW = w*0.38, halfH = h*0.38)
      //    Strictly skips destroyed or non-solid obstacles; never collides with decor/interactables
      if (!ignoreObstacles && world.obstacles && world.obstacles.length > 0) {
        const rSq = r * r;
        for (let i = 0; i < world.obstacles.length; i++) {
          const obs = world.obstacles[i];
          if (!obs || obs.destroyed || !obs.solid) continue;
          if (obs.destructible && typeof obs.hp === 'number' && obs.hp <= 0) continue;

          const halfW = (obs.w || TILE) * 0.38;
          const halfH = (obs.h || TILE) * 0.38;
          if (r === 0) {
            if (Math.abs(wx - obs.x) < halfW && Math.abs(wy - obs.y) < halfH) return false;
          } else {
            const closestX = Math.max(obs.x - halfW, Math.min(wx, obs.x + halfW));
            const closestY = Math.max(obs.y - halfH, Math.min(wy, obs.y + halfH));
            const dx = wx - closestX;
            const dy = wy - closestY;
            if (dx * dx + dy * dy < rSq) return false;
          }
        }
      }

      return true;
    };

    world.getRoomAt = function getRoomAt(wx, wy) {
      const col = Math.floor(wx / TILE);
      const row = Math.floor(wy / TILE);
      for (let i = 0; i < world.rooms.length; i++) {
        const rm = world.rooms[i];
        if (col >= rm.tx && col < rm.tx + rm.tw && row >= rm.ty && row < rm.ty + rm.th) {
          return rm;
        }
      }
      return null;
    };

    world.lockRoom = function lockRoom(room) {
      if (!room || !room.doorTiles) return 0;
      let count = 0;
      for (let i = 0; i < room.doorTiles.length; i++) {
        const dt = room.doorTiles[i];
        if (dt.row >= 0 && dt.row < world.rows && dt.col >= 0 && dt.col < world.cols) {
          world.grid[dt.row][dt.col] = T_DOOR_LOCKED;
          count++;
        }
      }
      room.locked = true;
      return count;
    };

    world.unlockRoom = function unlockRoom(room) {
      if (!room || !room.doorTiles) return 0;
      let count = 0;
      for (let i = 0; i < room.doorTiles.length; i++) {
        const dt = room.doorTiles[i];
        if (dt.row >= 0 && dt.row < world.rows && dt.col >= 0 && dt.col < world.cols) {
          world.grid[dt.row][dt.col] = T_DOOR_OPEN;
          count++;
        }
      }
      room.locked = false;
      return count;
    };

    world.verifyConnectivity = function verifyConnectivity() {
      const start = world.startRoom || world.rooms[0];
      if (!start) {
        throw new Error('[SK.WORLD] verifyConnectivity failed: no startRoom defined.');
      }

      const rows = world.rows;
      const cols = world.cols;
      const sc = start.centerCol;
      const sr = start.centerRow;

      if (!isTileWalkable(world.tileAt(sc, sr))) {
        const msg = '[SK.WORLD] verifyConnectivity failed: startRoom center (' + sc + ',' + sr + ') is not walkable (tile=' + world.tileAt(sc, sr) + ').';
        console.error(msg);
        throw new Error(msg);
      }

      const visited = new Uint8Array(rows * cols);
      const queueCol = new Int32Array(rows * cols);
      const queueRow = new Int32Array(rows * cols);
      let head = 0;
      let tail = 0;

      visited[sr * cols + sc] = 1;
      queueCol[tail] = sc;
      queueRow[tail] = sr;
      tail++;

      const dc4 = [1, -1, 0, 0];
      const dr4 = [0, 0, 1, -1];

      while (head < tail) {
        const c = queueCol[head];
        const r = queueRow[head];
        head++;

        for (let k = 0; k < 4; k++) {
          const nc = c + dc4[k];
          const nr = r + dr4[k];
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const idx = nr * cols + nc;
          if (visited[idx]) continue;
          if (!isTileWalkable(world.grid[nr][nc])) continue;
          visited[idx] = 1;
          queueCol[tail] = nc;
          queueRow[tail] = nr;
          tail++;
        }
      }

      const unreachable = [];
      for (let i = 0; i < world.rooms.length; i++) {
        const rm = world.rooms[i];
        const idx = rm.centerRow * cols + rm.centerCol;
        if (!visited[idx]) {
          unreachable.push(rm.id + '(' + rm.type + '@' + rm.gx + ',' + rm.gy + ')');
        }
      }

      if (unreachable.length > 0) {
        const msg = '[SK.WORLD] verifyConnectivity FAILED on biome=' + world.biomeIdx +
          ' level=' + world.levelIdx + ': unreachable rooms -> ' + unreachable.join(', ');
        console.error(msg);
        throw new Error(msg);
      }

      return true;
    };

    return world;
  }

  // =========================================================================
  // Auto-Wall Surround Pass (Never Overwrites Floor or Door Tiles)
  // =========================================================================
  function buildSurroundingWalls(grid, rows, cols) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== T_VOID) continue;
        let touchesWalkable = false;
        for (let dr = -1; dr <= 1 && !touchesWalkable; dr++) {
          const nr = r + dr;
          if (nr < 0 || nr >= rows) continue;
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = c + dc;
            if (nc < 0 || nc >= cols) continue;
            if (isTileWalkable(grid[nr][nc])) {
              touchesWalkable = true;
              break;
            }
          }
        }
        if (touchesWalkable) {
          grid[r][c] = T_WALL;
        }
      }
    }
  }

  // =========================================================================
  // 1. Authentic Soul Knight Living Room (Lobby)
  // =========================================================================
  function createLobby(options) {
    const opts = options || {};
    const cols = 20;
    const rows = 13;
    const grid = makeGrid(rows, cols, T_WALL);

    // Compact cozy tavern interior: cols 1..18, rows 1..11 (walls on outer border 0, 19, 0, 12)
    for (let r = 1; r <= rows - 2; r++) {
      for (let c = 1; c <= cols - 2; c++) {
        grid[r][c] = T_FLOOR;
      }
    }

    // Top-center Grand Dungeon Gate threshold (4 tiles wide: cols 8..11 at row 1)
    const gateDoorTiles = [];
    for (let c = 8; c <= 11; c++) {
      grid[1][c] = T_DOOR_OPEN;
      gateDoorTiles.push({ col: c, row: 1, dir: 'N' });
    }

    const nextObs = nextIdFactory('lobby_obs');
    const nextInt = nextIdFactory('lobby_int');

    const lobbyRoom = {
      id: 'lobby_main',
      type: 'lobby',
      gx: 0,
      gy: 0,
      tx: 1,
      ty: 1,
      tw: cols - 2,
      th: rows - 2,
      x: 1 * TILE,
      y: 1 * TILE,
      w: (cols - 2) * TILE,
      h: (rows - 2) * TILE,
      centerCol: 10,
      centerRow: 6,
      cx: 10 * TILE,
      cy: 6 * TILE,
      cleared: true,
      visited: true,
      locked: false,
      doorTiles: gateDoorTiles,
      doors: { N: true, S: false, E: false, W: false },
      obstacles: [],
      interactables: [],
      spikes: []
    };

    const obstacles = [];
    const interactables = [];
    const decor = [];

    function addObstacle(o) {
      const obj = Object.assign({
        id: nextObs(),
        solid: true,
        destructible: false,
        destroyed: false,
        roomId: lobbyRoom.id
      }, o);
      obstacles.push(obj);
      lobbyRoom.obstacles.push(obj);
      return obj;
    }

    function addInteractable(it) {
      const obj = Object.assign({
        id: nextInt(),
        radius: 30,
        used: false,
        roomId: lobbyRoom.id
      }, it);
      interactables.push(obj);
      lobbyRoom.interactables.push(obj);
      return obj;
    }

    // --- 4-tile Red Carpet leading down from the Grand Dungeon Gate (col 8..11, row 1..7) ---
    decor.push({
      type: 'red_carpet',
      tx: 8,
      ty: 1,
      tw: 4,
      th: 7,
      x: 8 * TILE,
      y: 1 * TILE,
      w: 4 * TILE,
      h: 7 * TILE
    });

    // Warm wing rugs (non-solid decor)
    decor.push({
      type: 'wing_rug',
      side: 'left',
      x: 1.5 * TILE,
      y: 2.0 * TILE,
      w: 6.0 * TILE,
      h: 9.0 * TILE
    });
    decor.push({
      type: 'wing_rug',
      side: 'right',
      x: 12.5 * TILE,
      y: 2.0 * TILE,
      w: 6.0 * TILE,
      h: 9.0 * TILE
    });

    // --- Top-Center: Grand Dungeon Gate & 2 Flanking Warm Torches ---
    addInteractable({
      type: 'lobby_gate',
      x: 10 * TILE,
      y: 1.5 * TILE,
      w: 4 * TILE,
      h: 1.5 * TILE,
      radius: 44,
      label: '地牢大門 (出發 1-1)'
    });

    decor.push({ type: 'torch', x: 7.5 * TILE, y: 1.4 * TILE });
    decor.push({ type: 'torch', x: 12.5 * TILE, y: 1.4 * TILE });

    // --- Left Wing (col 2..7): Starter Gold Chest, Bookshelf, Safe ---
    const starterWeapon = pickWeaponId(opts.lootPool, opts.weaponsMap);
    addInteractable({
      type: 'chest_gold',
      subtype: 'starter',
      isStarter: true,
      weaponId: starterWeapon,
      opened: false,
      x: 3.0 * TILE,
      y: 2.5 * TILE,
      w: 1.2 * TILE,
      h: 1.0 * TILE,
      radius: 32,
      label: '起手黃金寶箱 (免費隨機武器)'
    });

    addObstacle({
      type: 'bookshelf',
      x: 5.5 * TILE,
      y: 1.8 * TILE,
      w: 2.2 * TILE,
      h: 0.9 * TILE,
      label: '公會書架'
    });

    addInteractable({
      type: 'safe',
      x: 2.5 * TILE,
      y: 6.5 * TILE,
      w: 1.2 * TILE,
      h: 1.2 * TILE,
      radius: 32,
      rewardCoins: 25,
      label: '保險箱 (領取初始金幣)'
    });

    // --- Right Wing (col 12..17): Gashapon, Vending Machine, Upgrade Forge, Pet Cat Bed ---
    addInteractable({
      type: 'gasha',
      x: 14.5 * TILE,
      y: 2.5 * TILE,
      w: 1.3 * TILE,
      h: 1.4 * TILE,
      radius: 34,
      cost: 15,
      label: '扭蛋機 (15 金幣抽獎)'
    });

    const lobbyDrink = pickDrink(opts.drinks);
    addInteractable({
      type: 'vending',
      x: 17.0 * TILE,
      y: 2.5 * TILE,
      w: 1.3 * TILE,
      h: 1.5 * TILE,
      radius: 34,
      cost: lobbyDrink.cost || 5,
      drink: lobbyDrink,
      label: '飲料販賣機 (' + (lobbyDrink.name || '增益飲料') + ')'
    });

    addInteractable({
      type: 'forge',
      x: 17.0 * TILE,
      y: 6.5 * TILE,
      w: 1.8 * TILE,
      h: 1.2 * TILE,
      radius: 36,
      label: '鍛造工作台'
    });

    decor.push({
      type: 'pet_bed',
      x: 16.5 * TILE,
      y: 10.0 * TILE,
      w: 1.6 * TILE,
      h: 1.2 * TILE,
      label: '貓咪小窩'
    });
    addInteractable({
      type: 'pet_bed',
      x: 16.5 * TILE,
      y: 10.0 * TILE,
      w: 1.6 * TILE,
      h: 1.2 * TILE,
      radius: 28,
      label: '撸貓 (寵物小窩)'
    });

    // --- Center-Bottom Lounge (col 7..13, row 8..11): Cozy Red Sofa, Trash Can, TV ---
    addObstacle({
      type: 'sofa',
      x: 10.0 * TILE,
      y: 8.5 * TILE,
      w: 3.4 * TILE,
      h: 1.1 * TILE,
      label: '公會沙發'
    });

    addInteractable({
      type: 'trash_can',
      x: 12.8 * TILE,
      y: 8.5 * TILE,
      w: 0.9 * TILE,
      h: 0.9 * TILE,
      radius: 26,
      label: '垃圾桶 (丟棄武器)'
    });

    addInteractable({
      type: 'tv',
      x: 10.0 * TILE,
      y: 10.8 * TILE,
      w: 1.8 * TILE,
      h: 1.0 * TILE,
      radius: 34,
      rewardCoins: 20,
      label: '電視 (領取 20 金幣)'
    });

    // --- 6 Hero Lounging Spots around the Cozy Tavern (zero overlap with walls/obstacles) ---
    const heroSpots = [
      { index: 0, id: 'knight',    x: 7.2 * TILE,  y: 8.6 * TILE,  facing: 1,  area: 'sofa_left',   label: '騎士' },
      { index: 1, id: 'rogue',     x: 12.6 * TILE, y: 10.5 * TILE, facing: -1, area: 'tv_lounge',   label: '遊俠' },
      { index: 2, id: 'wizard',    x: 5.5 * TILE,  y: 4.0 * TILE,  facing: 1,  area: 'bookshelf',   label: '法師' },
      { index: 3, id: 'assassin',  x: 3.5 * TILE,  y: 9.5 * TILE,  facing: 1,  area: 'left_lounge', label: '刺客' },
      { index: 4, id: 'paladin',   x: 14.5 * TILE, y: 5.2 * TILE,  facing: -1, area: 'right_wing',  label: '聖騎士' },
      { index: 5, id: 'alchemist', x: 14.8 * TILE, y: 8.2 * TILE,  facing: -1, area: 'forge_wing',  label: '煉金術士' }
    ];

    const world = {
      isLobby: true,
      biomeIdx: 0,
      levelIdx: 0,
      biome: { id: 'lobby', name: '騎士之家 (Living Room)' },
      cols: cols,
      rows: rows,
      width: cols * TILE,
      height: rows * TILE,
      grid: grid,
      rooms: [lobbyRoom],
      corridors: [],
      startRoom: lobbyRoom,
      bossRoom: null,
      portalRoom: null,
      spawn: { x: 10 * TILE, y: 5.5 * TILE },
      obstacles: obstacles,
      interactables: interactables,
      decor: decor,
      heroSpots: heroSpots,
      spikes: []
    };

    attachWorldMethods(world);
    world.verifyConnectivity();
    return world;
  }

  // =========================================================================
  // 2. Authentic Soul Knight Dungeon Floor Generator
  // =========================================================================
  function buildNormalRoomGraph(targetCount) {
    // Macro grid branching tree rooted at (0, 0)
    const nodes = new Map();
    const edges = [];

    function key(gx, gy) {
      return gx + ',' + gy;
    }

    function addNode(gx, gy) {
      const k = key(gx, gy);
      const node = { gx: gx, gy: gy, key: k, neighbors: [], dist: 0 };
      nodes.set(k, node);
      return node;
    }

    const startNode = addNode(0, 0);
    const list = [startNode];

    let guard = 0;
    while (list.length < targetCount && guard < 400) {
      guard++;
      // Enforce strictly 1 exit from startNode: once startNode connects to the first room, only branch from subsequent rooms
      const pool = list.length >= 2 ? list.slice(1) : list;
      const base = Math.random() < 0.65 ? pool[pool.length - 1] : pick(pool);
      const dirs = shuffle(DIRS);
      for (let i = 0; i < dirs.length; i++) {
        const d = dirs[i];
        const nx = base.gx + d.dx;
        const ny = base.gy + d.dy;
        const nk = key(nx, ny);
        if (nodes.has(nk)) continue;

        // Avoid overcrowded 2x2 clusters so the minimap reads cleanly like Soul Knight
        let adjCount = 0;
        for (let j = 0; j < DIRS.length; j++) {
          if (nodes.has(key(nx + DIRS[j].dx, ny + DIRS[j].dy))) adjCount++;
        }
        if (adjCount > 1 && Math.random() < 0.8) continue;

        const child = addNode(nx, ny);
        base.neighbors.push({ node: child, dir: d.name });
        child.neighbors.push({ node: base, dir: d.opp });
        edges.push({ a: base, b: child, dir: d.name });
        list.push(child);
        break;
      }
    }

    // BFS from startNode to compute exact graph distances
    const q = [startNode];
    const seen = new Set([startNode.key]);
    startNode.dist = 0;
    while (q.length > 0) {
      const cur = q.shift();
      for (let i = 0; i < cur.neighbors.length; i++) {
        const nb = cur.neighbors[i].node;
        if (!seen.has(nb.key)) {
          seen.add(nb.key);
          nb.dist = cur.dist + 1;
          q.push(nb);
        }
      }
    }

    // Attach a dedicated standalone Portal Room connected ONLY to the farthest node
    attachStandalonePortalNode(list, edges, startNode);

    return { nodes: list, edges: edges, startNode: startNode, finalCombatNode: list._finalCombatNode, portalNode: list._portalNode };
  }

  function attachStandalonePortalNode(list, edges, startNode) {
    const occupied = new Set(list.map(function (n) { return n.key; }));
    const candidates = list
      .filter(function (n) { return n !== startNode; })
      .sort(function (a, b) { return b.dist - a.dist; });

    let finalCombatNode = null;
    let chosenDir = null;

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const freeDirs = DIRS.filter(function (d) {
        return !occupied.has((cand.gx + d.dx) + ',' + (cand.gy + d.dy));
      });
      if (freeDirs.length > 0) {
        finalCombatNode = cand;
        freeDirs.sort(function (d1, d2) {
          const m1 = Math.abs((cand.gx + d1.dx) - startNode.gx) + Math.abs((cand.gy + d1.dy) - startNode.gy);
          const m2 = Math.abs((cand.gx + d2.dx) - startNode.gx) + Math.abs((cand.gy + d2.dy) - startNode.gy);
          return m2 - m1;
        });
        chosenDir = freeDirs[0];
        break;
      }
    }

    if (!finalCombatNode || !chosenDir) return;

    const px = finalCombatNode.gx + chosenDir.dx;
    const py = finalCombatNode.gy + chosenDir.dy;
    const portalNode = {
      gx: px,
      gy: py,
      key: px + ',' + py,
      neighbors: [{ node: finalCombatNode, dir: chosenDir.opp }],
      dist: finalCombatNode.dist + 1
    };

    finalCombatNode.neighbors.push({ node: portalNode, dir: chosenDir.name });
    list.push(portalNode);
    edges.push({ a: finalCombatNode, b: portalNode, dir: chosenDir.name });
    list._finalCombatNode = finalCombatNode;
    list._portalNode = portalNode;
  }

  function buildBossRoomGraph() {
    // Classic Soul Knight boss floor: Start (strictly 1 exit) -> Prep Room (Treasure/Shop) -> Boss Arena
    // Portal / Magic Stone spawns directly in the center of the Boss Arena upon defeating the Boss.
    const startNode = { gx: 0, gy: 0, key: '0,0', neighbors: [], dist: 0 };
    const sideNode = { gx: 0, gy: -1, key: '0,-1', neighbors: [], dist: 1 };
    const bossNode = { gx: 0, gy: -2, key: '0,-2', neighbors: [], dist: 2 };

    startNode.neighbors.push({ node: sideNode, dir: 'N' });
    sideNode.neighbors.push({ node: startNode, dir: 'S' });

    sideNode.neighbors.push({ node: bossNode, dir: 'N' });
    bossNode.neighbors.push({ node: sideNode, dir: 'S' });

    const edges = [
      { a: startNode, b: sideNode, dir: 'N' },
      { a: sideNode, b: bossNode, dir: 'N' }
    ];

    return {
      nodes: [startNode, sideNode, bossNode],
      edges: edges,
      startNode: startNode,
      sideNode: sideNode,
      bossNode: bossNode,
      portalNode: null
    };
  }

  function assignNormalRoomTypes(graph) {
    const nodes = graph.nodes;
    const start = graph.startNode;
    start.roomType = 'start';

    if (graph.portalNode) {
      graph.portalNode.roomType = 'portal';
    }
    if (graph.finalCombatNode) {
      // Player must clear this final combat room to unlock the door into the standalone Portal Room
      graph.finalCombatNode.roomType = 'combat';
    }

    // Remaining unassigned rooms
    const remaining = nodes.filter(function (n) {
      return !n.roomType;
    });

    // Prefer leaf nodes (degree === 1) for side rooms (treasure, shop, special)
    remaining.sort(function (a, b) {
      const degDiff = a.neighbors.length - b.neighbors.length;
      if (degDiff !== 0) return degDiff;
      return b.dist - a.dist;
    });

    const specialTypes = ['treasure', 'shop', 'special'];
    for (let i = 0; i < specialTypes.length && remaining.length > 0; i++) {
      const chosen = remaining.shift();
      chosen.roomType = specialTypes[i];
    }

    // All remaining rooms are combat rooms
    for (let i = 0; i < remaining.length; i++) {
      remaining[i].roomType = 'combat';
    }
  }

  function pickRoomDimensions(roomType) {
    if (roomType === 'boss') {
      return { tw: 21, th: 17 };
    }
    if (roomType === 'start') {
      return { tw: 15, th: 13 };
    }
    if (roomType === 'treasure' || roomType === 'shop' || roomType === 'special') {
      return { tw: 15, th: 13 };
    }
    if (roomType === 'portal') {
      return { tw: 13, th: 11 };
    }
    // Combat rooms: varied 15x13 to 19x15 (odd sizes for clean centering)
    return pick([
      { tw: 15, th: 13 },
      { tw: 17, th: 13 },
      { tw: 17, th: 15 },
      { tw: 19, th: 15 }
    ]);
  }

  function isNearDoorOrCenter(room, col, row, doorClearance, centerClearance) {
    if (
      Math.abs(col - room.centerCol) <= centerClearance &&
      Math.abs(row - room.centerRow) <= centerClearance
    ) {
      return true;
    }
    for (let i = 0; i < room.doorTiles.length; i++) {
      const dt = room.doorTiles[i];
      if (Math.abs(col - dt.col) <= doorClearance && Math.abs(row - dt.row) <= doorClearance) {
        return true;
      }
    }
    return false;
  }

  function populateCombatRoom(room, grid, world, nextObs, biomeIdx, levelIdx) {
    const occupied = new Set();
    function mark(c, r) {
      occupied.add(c + ',' + r);
    }
    function isFree(c, r) {
      if (c <= room.tx || c >= room.tx + room.tw - 1) return false;
      if (r <= room.ty || r >= room.ty + room.th - 1) return false;
      if (occupied.has(c + ',' + r)) return false;
      if (isNearDoorOrCenter(room, c, r, 3, 2)) return false;
      return true;
    }

    function addObs(type, subtype, col, row, opts) {
      const isDestructible =
        type === 'crate' ||
        type === 'barrel_red' ||
        type === 'barrel_ice' ||
        type === 'barrel_poison';
      const o = Object.assign({
        id: nextObs(),
        type: type,
        subtype: subtype || null,
        col: col,
        row: row,
        x: (col + 0.5) * TILE,
        y: (row + 0.5) * TILE,
        w: TILE - 4,
        h: TILE - 4,
        solid: true,
        destructible: isDestructible,
        destroyed: false,
        hp: isDestructible ? 1 : Infinity,
        maxHp: isDestructible ? 1 : Infinity,
        roomId: room.id
      }, opts || {});
      room.obstacles.push(o);
      world.obstacles.push(o);
      mark(col, row);
      return o;
    }

    // 1. Symmetric strategic cover pillars (4-corner or 2-flank tactical layout)
    const ox = Math.floor(room.tw * 0.28);
    const oy = Math.floor(room.th * 0.28);
    const pillarOffsets = [
      [-ox, -oy], [ox, -oy], [-ox, oy], [ox, oy]
    ];
    for (let i = 0; i < pillarOffsets.length; i++) {
      const pc = room.centerCol + pillarOffsets[i][0];
      const pr = room.centerRow + pillarOffsets[i][1];
      if (isFree(pc, pr)) {
        addObs('pillar', 'stone', pc, pr, { w: TILE, h: TILE });
      }
    }

    // 2. Destructible wooden crates (2-4)
    const crateCount = randInt(2, 4);
    for (let i = 0; i < crateCount; i++) {
      for (let tries = 0; tries < 20; tries++) {
        const c = randInt(room.tx + 2, room.tx + room.tw - 3);
        const r = randInt(room.ty + 2, room.ty + room.th - 3);
        if (isFree(c, r)) {
          addObs('crate', 'wood', c, r, { w: 28, h: 28 });
          break;
        }
      }
    }

    // 3. Elemental barrels: barrel_red, barrel_ice, barrel_poison (2-3 per combat room, 1-hit destructible)
    const barrelTypes = ['barrel_red', 'barrel_ice', 'barrel_poison'];
    const barrelCount = randInt(2, 3);
    for (let i = 0; i < barrelCount; i++) {
      const bType = barrelTypes[(i + biomeIdx + levelIdx) % barrelTypes.length];
      for (let tries = 0; tries < 20; tries++) {
        const c = randInt(room.tx + 2, room.tx + room.tw - 3);
        const r = randInt(room.ty + 2, room.ty + room.th - 3);
        if (isFree(c, r)) {
          addObs(bType, bType, c, r, { w: 26, h: 26, hp: 1, maxHp: 1 });
          break;
        }
      }
    }

    // 4. Rhythmic floor spike traps (2-4 tiles in symmetrical or strip clusters)
    const spikeSpots = [
      { c: room.centerCol - 3, r: room.centerRow },
      { c: room.centerCol + 3, r: room.centerRow },
      { c: room.centerCol, r: room.centerRow - 3 },
      { c: room.centerCol, r: room.centerRow + 3 }
    ];
    for (let i = 0; i < spikeSpots.length; i++) {
      const sp = spikeSpots[i];
      if (isFree(sp.c, sp.r)) {
        grid[sp.r][sp.c] = T_SPIKE;
        mark(sp.c, sp.r);
        const spikeObj = {
          col: sp.c,
          row: sp.r,
          x: (sp.c + 0.5) * TILE,
          y: (sp.r + 0.5) * TILE,
          phase: (i % 2) * 1.5,
          period: 3.0,
          activeDuration: 1.2,
          roomId: room.id
        };
        room.spikes.push(spikeObj);
        world.spikes.push(spikeObj);
      }
    }

    // 5. Flanking wall torches in combat rooms (non-blocking atmospheric decor)
    if (Array.isArray(world.decor)) {
      world.decor.push(
        { type: 'torch', x: (room.tx + 2.2) * TILE, y: (room.ty + 0.6) * TILE },
        { type: 'torch', x: (room.tx + room.tw - 2.2) * TILE, y: (room.ty + 0.6) * TILE }
      );
    }
  }

  function populateBossRoom(room, world, nextObs) {
    // 21x17 Boss Arena with 4 corner cover pillars & elemental barrels
    const ox = 5;
    const oy = 4;
    const corners = [
      { dc: -ox, dr: -oy, barrel: 'barrel_red',    bdc: 1, bdr: 0 },
      { dc:  ox, dr: -oy, barrel: 'barrel_ice',    bdc: -1, bdr: 0 },
      { dc: -ox, dr:  oy, barrel: 'barrel_poison', bdc: 1, bdr: 0 },
      { dc:  ox, dr:  oy, barrel: 'barrel_red',    bdc: -1, bdr: 0 }
    ];

    for (let i = 0; i < corners.length; i++) {
      const c = corners[i];
      const pc = room.centerCol + c.dc;
      const pr = room.centerRow + c.dr;
      const pillar = {
        id: nextObs(),
        type: 'pillar',
        subtype: 'boss_pillar',
        col: pc,
        row: pr,
        x: (pc + 0.5) * TILE,
        y: (pr + 0.5) * TILE,
        w: TILE,
        h: TILE,
        solid: true,
        destructible: false,
        destroyed: false,
        hp: Infinity,
        maxHp: Infinity,
        roomId: room.id
      };
      room.obstacles.push(pillar);
      world.obstacles.push(pillar);

      const bc = pc + c.bdc;
      const br = pr + c.bdr;
      const barrel = {
        id: nextObs(),
        type: c.barrel,
        subtype: c.barrel,
        col: bc,
        row: br,
        x: (bc + 0.5) * TILE,
        y: (br + 0.5) * TILE,
        w: 26,
        h: 26,
        solid: true,
        destructible: true,
        destroyed: false,
        hp: 1,
        maxHp: 1,
        roomId: room.id
      };
      room.obstacles.push(barrel);
      world.obstacles.push(barrel);
    }

    // Corner atmospheric wall torches (non-blocking decor)
    if (Array.isArray(world.decor)) {
      world.decor.push(
        { type: 'torch', x: (room.tx + 2.5) * TILE, y: (room.ty + 0.6) * TILE },
        { type: 'torch', x: (room.tx + room.tw - 2.5) * TILE, y: (room.ty + 0.6) * TILE },
        { type: 'torch', x: (room.tx + 2.5) * TILE, y: (room.ty + room.th - 0.8) * TILE },
        { type: 'torch', x: (room.tx + room.tw - 2.5) * TILE, y: (room.ty + room.th - 0.8) * TILE }
      );
    }
  }

  function populateTreasureRoom(room, world, nextInt, lootPool, weaponsMap, biomeIdx) {
    const chest = {
      id: nextInt(),
      type: 'chest_gold',
      weaponId: pickWeaponId(lootPool, weaponsMap, biomeIdx),
      opened: false,
      x: room.cx,
      y: room.cy,
      w: 36,
      h: 32,
      radius: 34,
      label: '黃金寶箱',
      roomId: room.id
    };
    room.interactables.push(chest);
    world.interactables.push(chest);
  }

  function populateShopRoom(room, world, nextInt, lootPool, weaponsMap, biomeIdx) {
    const scale = Math.max(1, biomeIdx || 1);
    const trader = {
      id: nextInt(),
      type: 'trader',
      x: room.cx,
      y: room.cy - 2.2 * TILE,
      w: 32,
      h: 32,
      radius: 30,
      label: '地牢商人',
      roomId: room.id
    };
    room.interactables.push(trader);
    world.interactables.push(trader);

    const shopWeapon = pickWeaponId(lootPool, weaponsMap, biomeIdx);
    const shopWeaponDef = weaponsMap && weaponsMap[shopWeapon];
    const items = [
      {
        id: nextInt(),
        type: 'shop_item',
        itemKind: 'hp_potion',
        name: '生命藥水',
        cost: 12 + scale * 4,
        heal: 2,
        purchased: false,
        x: room.cx - 2.5 * TILE,
        y: room.cy + 0.8 * TILE,
        radius: 26,
        label: '生命藥水',
        roomId: room.id
      },
      {
        id: nextInt(),
        type: 'shop_item',
        itemKind: 'energy_potion',
        name: '能量藥水',
        cost: 10 + scale * 3,
        energy: 60,
        purchased: false,
        x: room.cx,
        y: room.cy + 0.8 * TILE,
        radius: 26,
        label: '能量藥水',
        roomId: room.id
      },
      {
        id: nextInt(),
        type: 'shop_item',
        itemKind: 'weapon',
        weaponId: shopWeapon,
        name: (shopWeaponDef && shopWeaponDef.name) || '隨機武器',
        cost: getWeaponShopCost(shopWeaponDef, biomeIdx),
        purchased: false,
        x: room.cx + 2.5 * TILE,
        y: room.cy + 0.8 * TILE,
        radius: 26,
        label: '武器商品',
        roomId: room.id
      }
    ];

    for (let i = 0; i < items.length; i++) {
      room.interactables.push(items[i]);
      world.interactables.push(items[i]);
    }
  }

  function populateSpecialRoom(room, world, nextInt, statues, biomeIdx) {
    const scale = Math.max(1, biomeIdx || 1);
    const variant = pick(['statue', 'mercenary', 'reforge']);
    room.specialType = variant;

    if (variant === 'statue') {
      const statueDef = pickStatue(statues);
      const obj = {
        id: nextInt(),
        type: 'statue',
        statueId: statueDef.id,
        statue: statueDef,
        cost: 15 + scale * 5,
        used: false,
        x: room.cx,
        y: room.cy,
        w: 40,
        h: 48,
        radius: 36,
        label: statueDef.name || '神秘雕像',
        roomId: room.id
      };
      room.interactables.push(obj);
      world.interactables.push(obj);
    } else if (variant === 'mercenary') {
      const obj = {
        id: nextInt(),
        type: 'mercenary',
        cost: 18 + scale * 6,
        hired: false,
        used: false,
        x: room.cx,
        y: room.cy,
        w: 32,
        h: 32,
        radius: 34,
        label: '僱傭兵 (招募同伴)',
        roomId: room.id
      };
      room.interactables.push(obj);
      world.interactables.push(obj);
    } else {
      const obj = {
        id: nextInt(),
        type: 'reforge',
        cost: 12 + scale * 4,
        used: false,
        x: room.cx,
        y: room.cy,
        w: 40,
        h: 40,
        radius: 36,
        label: '重鑄熔爐 (重鑄當前武器)',
        roomId: room.id
      };
      room.interactables.push(obj);
      world.interactables.push(obj);
    }
  }

  function generateMagicStoneSanctuary(biomeDef) {
    const startTw = 11;
    const startTh = 9;
    const sanctTw = 17;
    const sanctTh = 13;
    const corrW = 3;
    const corrH = 7;

    const cols = GRID_MARGIN * 2 + sanctTw;
    const rows = GRID_MARGIN + sanctTh + corrH + startTh + GRID_MARGIN;
    const grid = makeGrid(rows, cols, T_VOID);

    const centerCol = Math.floor(cols / 2);

    // Top room: Grand Magic Stone Sanctuary (17x13)
    const sanctTx = centerCol - Math.floor(sanctTw / 2);
    const sanctTy = GRID_MARGIN;
    const sanctCenterRow = sanctTy + Math.floor(sanctTh / 2);

    // Grand 3-tile-wide vertical corridor
    const corrRStart = sanctTy + sanctTh;
    const corrREnd = corrRStart + corrH - 1;
    const corrCStart = centerCol - Math.floor(corrW / 2);
    const corrCEnd = corrCStart + corrW - 1;

    // Bottom room: Ceremonial Start Room (11x9)
    const startTx = centerCol - Math.floor(startTw / 2);
    const startTy = corrREnd + 1;
    const startCenterRow = startTy + Math.floor(startTh / 2);

    const startRoom = {
      id: 'room_0_start',
      type: 'start',
      gx: 0,
      gy: 1,
      dist: 0,
      tx: startTx,
      ty: startTy,
      tw: startTw,
      th: startTh,
      x: startTx * TILE,
      y: startTy * TILE,
      w: startTw * TILE,
      h: startTh * TILE,
      centerCol: centerCol,
      centerRow: startCenterRow,
      cx: (centerCol + 0.5) * TILE,
      cy: (startCenterRow + 0.5) * TILE,
      cleared: true,
      visited: true,
      locked: false,
      isBoss: false,
      waves: 0,
      portalSpawned: false,
      portalPos: null,
      doors: { N: true, S: false, E: false, W: false },
      doorTiles: [],
      obstacles: [],
      interactables: [],
      spikes: []
    };

    const sanctuaryRoom = {
      id: 'room_1_sanctuary',
      type: 'sanctuary',
      gx: 0,
      gy: 0,
      dist: 1,
      tx: sanctTx,
      ty: sanctTy,
      tw: sanctTw,
      th: sanctTh,
      x: sanctTx * TILE,
      y: sanctTy * TILE,
      w: sanctTw * TILE,
      h: sanctTh * TILE,
      centerCol: centerCol,
      centerRow: sanctCenterRow,
      cx: (centerCol + 0.5) * TILE,
      cy: (sanctCenterRow + 0.5) * TILE,
      cleared: true,
      visited: false,
      locked: false,
      isBoss: false,
      waves: 0,
      portalSpawned: true,
      portalPos: { x: (centerCol + 0.5) * TILE, y: (sanctCenterRow + 0.5) * TILE },
      doors: { N: false, S: true, E: false, W: false },
      doorTiles: [],
      obstacles: [],
      interactables: [],
      spikes: []
    };

    const rooms = [startRoom, sanctuaryRoom];

    // Pass 1: Carve both room interiors as T_FLOOR
    for (let i = 0; i < rooms.length; i++) {
      const rm = rooms[i];
      for (let r = rm.ty; r < rm.ty + rm.th; r++) {
        for (let c = rm.tx; c < rm.tx + rm.tw; c++) {
          grid[r][c] = T_FLOOR;
        }
      }
    }

    // Pass 2: Carve 3-tile-wide grand vertical corridor
    for (let r = corrRStart; r <= corrREnd; r++) {
      for (let c = corrCStart; c <= corrCEnd; c++) {
        grid[r][c] = T_FLOOR;
      }
    }
    for (let c = corrCStart; c <= corrCEnd; c++) {
      sanctuaryRoom.doorTiles.push({ col: c, row: corrRStart, dir: 'S' });
      startRoom.doorTiles.push({ col: c, row: corrREnd, dir: 'N' });
      grid[corrRStart][c] = T_DOOR_OPEN;
      grid[corrREnd][c] = T_DOOR_OPEN;
    }

    const corridors = [
      {
        orientation: 'V',
        fromRoomId: sanctuaryRoom.id,
        toRoomId: startRoom.id,
        tx: corrCStart,
        ty: corrRStart,
        tw: corrW,
        th: corrH,
        x: corrCStart * TILE,
        y: corrRStart * TILE,
        w: corrW * TILE,
        h: corrH * TILE
      }
    ];

    // Pass 3: Auto-wall surrounding tiles
    buildSurroundingWalls(grid, rows, cols);

    const world = {
      isLobby: false,
      biomeIdx: 3,
      levelIdx: 6,
      isBossFloor: false,
      biome: biomeDef || { id: 'volcano', name: '魔法石聖殿' },
      cols: cols,
      rows: rows,
      width: cols * TILE,
      height: rows * TILE,
      grid: grid,
      rooms: rooms,
      corridors: corridors,
      startRoom: startRoom,
      bossRoom: null,
      portalRoom: sanctuaryRoom,
      spawn: { x: startRoom.cx, y: startRoom.cy },
      obstacles: [],
      interactables: [],
      decor: [],
      heroSpots: [],
      spikes: []
    };

    // 4 symmetric ceremonial pillars near the 4 inner corners of sanctuaryRoom
    const nextObs = nextIdFactory('obs');
    const pillarOffsets = [[-5, -3], [5, -3], [-5, 3], [5, 3]];
    for (let p = 0; p < pillarOffsets.length; p++) {
      const pc = sanctuaryRoom.centerCol + pillarOffsets[p][0];
      const pr = sanctuaryRoom.centerRow + pillarOffsets[p][1];
      const pillar = {
        id: nextObs(),
        type: 'pillar',
        subtype: 'stone',
        col: pc,
        row: pr,
        x: (pc + 0.5) * TILE,
        y: (pr + 0.5) * TILE,
        w: TILE,
        h: TILE,
        solid: true,
        destructible: false,
        destroyed: false,
        hp: Infinity,
        maxHp: Infinity,
        roomId: sanctuaryRoom.id
      };
      sanctuaryRoom.obstacles.push(pillar);
      world.obstacles.push(pillar);
    }

    // Place the Magic Stone interactable at the exact center of sanctuaryRoom
    const magicStone = {
      id: 'magic_stone_3_6',
      type: 'magic_stone',
      x: sanctuaryRoom.cx,
      y: sanctuaryRoom.cy,
      radius: 40,
      used: false,
      label: '魔法石 (奪回通關)',
      roomId: sanctuaryRoom.id
    };
    sanctuaryRoom.interactables.push(magicStone);
    world.interactables.push(magicStone);

    attachWorldMethods(world);
    world.verifyConnectivity();

    return world;
  }

  function generateDungeonFloor(biomeIdx, levelIdx, biomeDef, lootPool, drinks, statues, weaponsMap) {
    const bIdx = typeof biomeIdx === 'number' ? biomeIdx : 1;
    const lIdx = typeof levelIdx === 'number' ? levelIdx : 1;
    if (bIdx === 3 && lIdx === 6) {
      return generateMagicStoneSanctuary(biomeDef);
    }
    const isBossFloor = lIdx === 5;

    // 1. Build macro room graph
    let graph;
    if (isBossFloor) {
      graph = buildBossRoomGraph();
      graph.startNode.roomType = 'start';
      graph.sideNode.roomType = Math.random() < 0.5 ? 'treasure' : 'shop';
      graph.bossNode.roomType = 'boss';
    } else {
      // 7 core rooms (1 start + 3 combat + 1 treasure + 1 shop + 1 special) + 1 attached standalone portal room = 8 rooms
      graph = buildNormalRoomGraph(7);
      assignNormalRoomTypes(graph);
    }

    // 2. Compute bounding box of macro grid
    let minGx = Infinity, maxGx = -Infinity;
    let minGy = Infinity, maxGy = -Infinity;
    for (let i = 0; i < graph.nodes.length; i++) {
      const n = graph.nodes[i];
      if (n.gx < minGx) minGx = n.gx;
      if (n.gx > maxGx) maxGx = n.gx;
      if (n.gy < minGy) minGy = n.gy;
      if (n.gy > maxGy) maxGy = n.gy;
    }

    const spanX = maxGx - minGx + 1;
    const spanY = maxGy - minGy + 1;
    const cols = spanX * CELL_W + GRID_MARGIN * 2;
    const rows = spanY * CELL_H + GRID_MARGIN * 2;
    const grid = makeGrid(rows, cols, T_VOID);

    // 3. Instantiate room objects centered inside their macro cells
    const nodeToRoom = new Map();
    const rooms = [];
    let startRoom = null;
    let bossRoom = null;
    let portalRoom = null;

    for (let i = 0; i < graph.nodes.length; i++) {
      const n = graph.nodes[i];
      const dims = pickRoomDimensions(n.roomType);
      const cellCenterCol = GRID_MARGIN + (n.gx - minGx) * CELL_W + Math.floor(CELL_W / 2);
      const cellCenterRow = GRID_MARGIN + (n.gy - minGy) * CELL_H + Math.floor(CELL_H / 2);
      const tx = cellCenterCol - Math.floor(dims.tw / 2);
      const ty = cellCenterRow - Math.floor(dims.th / 2);

      const isCombatLike = n.roomType === 'combat' || n.roomType === 'boss';
      const room = {
        id: 'room_' + i + '_' + n.roomType,
        type: n.roomType,
        gx: n.gx,
        gy: n.gy,
        dist: n.dist,
        tx: tx,
        ty: ty,
        tw: dims.tw,
        th: dims.th,
        x: tx * TILE,
        y: ty * TILE,
        w: dims.tw * TILE,
        h: dims.th * TILE,
        centerCol: cellCenterCol,
        centerRow: cellCenterRow,
        cx: (cellCenterCol + 0.5) * TILE,
        cy: (cellCenterRow + 0.5) * TILE,
        cleared: !isCombatLike,
        visited: n.roomType === 'start',
        locked: false,
        isBoss: n.roomType === 'boss',
        waves: n.roomType === 'combat' ? (lIdx >= 3 ? 2 : 1) : (n.roomType === 'boss' ? 1 : 0),
        portalSpawned: n.roomType === 'portal',
        portalPos: n.roomType === 'portal'
          ? { x: (cellCenterCol + 0.5) * TILE, y: (cellCenterRow + 0.5) * TILE }
          : null,
        doors: { N: false, S: false, E: false, W: false },
        doorTiles: [],
        obstacles: [],
        interactables: [],
        spikes: []
      };

      nodeToRoom.set(n, room);
      rooms.push(room);

      if (n.roomType === 'start') startRoom = room;
      if (n.roomType === 'boss') bossRoom = room;
      if (n.roomType === 'portal') portalRoom = room;

      // Pass 1: Carve room interior as T_FLOOR
      for (let r = ty; r < ty + dims.th; r++) {
        for (let c = tx; c < tx + dims.tw; c++) {
          grid[r][c] = T_FLOOR;
        }
      }
    }

    // Pass 2: Carve 4-tile-wide corridors between connected rooms & record boundary doorTiles
    const corridors = [];
    const halfCorr = Math.floor(CORRIDOR_WIDTH / 2); // 2 -> [-2, -1, 0, 1]

    for (let i = 0; i < graph.edges.length; i++) {
      const edge = graph.edges[i];
      const rA = nodeToRoom.get(edge.a);
      const rB = nodeToRoom.get(edge.b);

      if (rA.gy === rB.gy) {
        // Horizontal corridor
        const left = rA.gx < rB.gx ? rA : rB;
        const right = rA.gx < rB.gx ? rB : rA;
        left.doors.E = true;
        right.doors.W = true;

        const cStart = left.tx + left.tw;
        const cEnd = right.tx - 1;
        const rStart = left.centerRow - halfCorr;
        const rEnd = rStart + CORRIDOR_WIDTH - 1;

        for (let r = rStart; r <= rEnd; r++) {
          for (let c = cStart; c <= cEnd; c++) {
            grid[r][c] = T_FLOOR;
          }
          left.doorTiles.push({ col: cStart, row: r, dir: 'E' });
          right.doorTiles.push({ col: cEnd, row: r, dir: 'W' });
        }

        corridors.push({
          orientation: 'H',
          fromRoomId: left.id,
          toRoomId: right.id,
          tx: cStart,
          ty: rStart,
          tw: cEnd - cStart + 1,
          th: CORRIDOR_WIDTH,
          x: cStart * TILE,
          y: rStart * TILE,
          w: (cEnd - cStart + 1) * TILE,
          h: CORRIDOR_WIDTH * TILE
        });
      } else {
        // Vertical corridor
        const top = rA.gy < rB.gy ? rA : rB;
        const bottom = rA.gy < rB.gy ? rB : rA;
        top.doors.S = true;
        bottom.doors.N = true;

        const rStart = top.ty + top.th;
        const rEnd = bottom.ty - 1;
        const cStart = top.centerCol - halfCorr;
        const cEnd = cStart + CORRIDOR_WIDTH - 1;

        for (let r = rStart; r <= rEnd; r++) {
          for (let c = cStart; c <= cEnd; c++) {
            grid[r][c] = T_FLOOR;
          }
        }
        for (let c = cStart; c <= cEnd; c++) {
          top.doorTiles.push({ col: c, row: rStart, dir: 'S' });
          bottom.doorTiles.push({ col: c, row: rEnd, dir: 'N' });
        }

        corridors.push({
          orientation: 'V',
          fromRoomId: top.id,
          toRoomId: bottom.id,
          tx: cStart,
          ty: rStart,
          tw: CORRIDOR_WIDTH,
          th: rEnd - rStart + 1,
          x: cStart * TILE,
          y: rStart * TILE,
          w: CORRIDOR_WIDTH * TILE,
          h: (rEnd - rStart + 1) * TILE
        });
      }
    }

    // Pass 3: Stamp 1-tile thick T_DOOR_OPEN strips right at every room boundary
    for (let i = 0; i < rooms.length; i++) {
      const rm = rooms[i];
      for (let j = 0; j < rm.doorTiles.length; j++) {
        const dt = rm.doorTiles[j];
        grid[dt.row][dt.col] = T_DOOR_OPEN;
      }
    }

    // Pass 4: Auto-wall every T_VOID tile touching any walkable tile
    buildSurroundingWalls(grid, rows, cols);

    // 4. Assemble world object and populate room contents
    const world = {
      isLobby: false,
      biomeIdx: bIdx,
      levelIdx: lIdx,
      isBossFloor: isBossFloor,
      biome: biomeDef || { id: 'biome_' + bIdx, name: 'Biome ' + bIdx },
      cols: cols,
      rows: rows,
      width: cols * TILE,
      height: rows * TILE,
      grid: grid,
      rooms: rooms,
      corridors: corridors,
      startRoom: startRoom,
      bossRoom: bossRoom,
      portalRoom: portalRoom || bossRoom,
      spawn: { x: startRoom.cx, y: startRoom.cy },
      obstacles: [],
      interactables: [],
      decor: [],
      heroSpots: [],
      spikes: []
    };

    const nextObs = nextIdFactory('obs');
    const nextInt = nextIdFactory('int');

    for (let i = 0; i < rooms.length; i++) {
      const rm = rooms[i];
      if (rm.type === 'combat') {
        populateCombatRoom(rm, grid, world, nextObs, bIdx, lIdx);
      } else if (rm.type === 'boss') {
        populateBossRoom(rm, world, nextObs);
      } else if (rm.type === 'treasure') {
        populateTreasureRoom(rm, world, nextInt, lootPool, weaponsMap, bIdx);
      } else if (rm.type === 'shop') {
        populateShopRoom(rm, world, nextInt, lootPool, weaponsMap, bIdx);
      } else if (rm.type === 'special') {
        populateSpecialRoom(rm, world, nextInt, statues, bIdx);
      } else if (rm.type === 'portal') {
        // 4 ceremonial corner pillars in the dedicated Portal Sanctuary
        const ox = Math.floor(rm.tw * 0.28);
        const oy = Math.floor(rm.th * 0.28);
        const pts = [[-ox, -oy], [ox, -oy], [-ox, oy], [ox, oy]];
        for (let p = 0; p < pts.length; p++) {
          const pc = rm.centerCol + pts[p][0];
          const pr = rm.centerRow + pts[p][1];
          if (!isNearDoorOrCenter(rm, pc, pr, 2, 2)) {
            const pillar = {
              id: nextObs(),
              type: 'pillar',
              subtype: 'stone',
              col: pc,
              row: pr,
              x: (pc + 0.5) * TILE,
              y: (pr + 0.5) * TILE,
              w: TILE,
              h: TILE,
              solid: true,
              destructible: false,
              destroyed: false,
              hp: Infinity,
              maxHp: Infinity,
              roomId: rm.id
            };
            rm.obstacles.push(pillar);
            world.obstacles.push(pillar);
          }
        }
        // Immediately place the Magic Stone (3-5) or Portal (all other floors) in the center
        const isFinalFloor = bIdx === 3 && lIdx === 5;
        const sanctuaryTarget = isFinalFloor
          ? {
              id: nextInt(),
              type: 'magic_stone',
              x: rm.cx,
              y: rm.cy,
              radius: 40,
              label: '觸碰【魔法石】通關！',
              roomId: rm.id
            }
          : {
              id: nextInt(),
              type: 'portal',
              x: rm.cx,
              y: rm.cy,
              radius: 36,
              label: isBossFloor ? '前往下一個大關' : '進入下一關傳送門',
              roomId: rm.id
            };
        rm.interactables.push(sanctuaryTarget);
        world.interactables.push(sanctuaryTarget);
      }
    }

    attachWorldMethods(world);

    // 5. Mandatory BFS connectivity verification across all rooms
    world.verifyConnectivity();

    return world;
  }

  // =========================================================================
  // Export to window.SK.WORLD
  // =========================================================================
  root.SK.WORLD = {
    TILE: TILE,
    T_VOID: T_VOID,
    T_FLOOR: T_FLOOR,
    T_WALL: T_WALL,
    T_DOOR_OPEN: T_DOOR_OPEN,
    T_DOOR_LOCKED: T_DOOR_LOCKED,
    T_SPIKE: T_SPIKE,
    CORRIDOR_WIDTH: CORRIDOR_WIDTH,
    isTileWalkable: isTileWalkable,
    createLobby: createLobby,
    generateDungeonFloor: generateDungeonFloor
  };
})();
