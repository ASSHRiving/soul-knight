(function () {
  'use strict';
  const SK = (window.SK = window.SK || {});
  const DATA = SK.DATA;
  const SPRITES = SK.SPRITES;
  const WORLD = SK.WORLD;
  const AUDIO = SK.AUDIO;
  const VFX = SK.VFX;
  const UI_ICONS = SK.UI_ICONS || { svg: () => '', mountAll: () => {} };

  const TILE = WORLD.TILE;
  const SAVE_KEY = 'soul_knight_pro_save_v2';
  const REVIVE_COST = 200;
  const MAX_BULLETS = 240;
  const MAX_PICKUPS = 120;
  const MAX_HAZARD_POOLS = 24;

  let saveData = { gems: 600, selectedHero: 'knight', upgrades: {}, bestStage: '1-1', clears: 0 };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        saveData = Object.assign(saveData, parsed);
        if (!saveData.upgrades) saveData.upgrades = {};
      }
    } catch (_) {}
  }
  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveData)); } catch (_) {}
  }
  loadSave();

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');

  const dom = {
    hudTL: document.getElementById('hud-top-left'),
    hudTR: document.getElementById('hud-top-right'),
    hudBot: document.getElementById('hud-bottom'),
    buffsRow: document.getElementById('buffs-row'),
    stageBadge: document.getElementById('stage-badge'),
    bossWrap: document.getElementById('boss-bar-wrap'),
    bossName: document.getElementById('boss-name'),
    bossFill: document.getElementById('boss-fill'),
    hpFill: document.getElementById('hp-fill'), hpText: document.getElementById('hp-text'),
    shFill: document.getElementById('sh-fill'), shText: document.getElementById('sh-text'),
    enFill: document.getElementById('en-fill'), enText: document.getElementById('en-text'),
    coinsVal: document.getElementById('coins-val'), gemsVal: document.getElementById('gems-val'),
    wSlot0: document.getElementById('w-slot-0'), wSlot1: document.getElementById('w-slot-1'),
    w0Icon: document.getElementById('w0-icon'), w1Icon: document.getElementById('w1-icon'),
    w0Name: document.getElementById('w0-name'), w0Dmg: document.getElementById('w0-dmg'), w0En: document.getElementById('w0-en'),
    w1Name: document.getElementById('w1-name'), w1Dmg: document.getElementById('w1-dmg'), w1En: document.getElementById('w1-en'),
    skillBtn: document.getElementById('skill-btn-hud'), skillCdOv: document.getElementById('skill-cd-overlay'),
    skillLabel: document.getElementById('skill-label'), skillSub: document.getElementById('skill-sub'),
    interactBtn: document.getElementById('interact-prompt'),
    lobbySelectBanner: document.getElementById('lobby-select-banner'),
    heroCardPopup: document.getElementById('hero-card-popup'),
    heroPortraitCanvas: document.getElementById('hero-portrait-canvas'),
    hcName: document.getElementById('hc-name'), hcLv: document.getElementById('hc-lv'),
    hcHp: document.getElementById('hc-hp'), hcSh: document.getElementById('hc-sh'),
    hcEn: document.getElementById('hc-en'), hcCrit: document.getElementById('hc-crit'),
    hcWeapon: document.getElementById('hc-weapon'),
    hcSkillName: document.getElementById('hc-skill-name'), hcSkillDesc: document.getElementById('hc-skill-desc'),
    btnHcUpgrade: document.getElementById('btn-hc-upgrade'),
    btnHcConfirm: document.getElementById('btn-hc-confirm'),
    btnHcClose: document.getElementById('btn-hc-close'),
    toast: document.getElementById('toast'),
    titleOv: document.getElementById('title-overlay'),
    heroModal: document.getElementById('hero-modal'), heroGrid: document.getElementById('hero-grid'),
    drinkModal: document.getElementById('drink-modal'), drinkGrid: document.getElementById('drink-grid'),
    buffModal: document.getElementById('buff-modal'), buffGrid: document.getElementById('buff-grid'),
    pauseModal: document.getElementById('pause-modal'), pauseTitle: document.getElementById('pause-title'), pauseInfo: document.getElementById('pause-info'),
    tutorialModal: document.getElementById('tutorial-modal'),
    endModal: document.getElementById('end-modal'), endPanel: document.getElementById('end-panel'),
    endKicker: document.getElementById('end-kicker'), endTitle: document.getElementById('end-title'),
    endSub: document.getElementById('end-sub'), endStats: document.getElementById('end-stats'),
    endMeta: document.getElementById('end-meta'), endWalletBar: document.getElementById('end-wallet-bar'),
    endWalletVal: document.getElementById('end-wallet-val'), btnEndRevive: document.getElementById('btn-end-revive'),
    btnEndReviveSub: document.getElementById('btn-end-revive-sub'), btnEndLobby: document.getElementById('btn-end-lobby'),
    touchWrap: document.getElementById('touch-controls'), joyZone: document.getElementById('joy-zone'), joyKnob: document.getElementById('joy-knob')
  };

  let gameState = 'TITLE'; // TITLE, LOBBY, PLAYING, BUFF_SELECT, PAUSED, VICTORY, GAMEOVER
  let pauseReturnState = 'PLAYING';
  let lobbySelected = false;
  let hoveredHeroId = null;
  let inspectedHeroId = null;
  let autoAim = true;
  let toastTimer = 0;
  let hitstop = 0;
  let critHitstopCd = 0;
  let explosionCountThisFrame = 0;
  let minimapTimer = 0;
  let minimapDirty = true;
  let shakeTime = 0, shakeMag = 0, shakeX = 0, shakeY = 0;
  let globalTime = 0;
  let cam = { x: 0, y: 0, zoom: 1.1 };
  let lockedEnemy = null;
  let dmgFlash = 0;
  let shieldHitFlash = 0;
  let shieldBreakFlash = 0;
  const muzzleFlash = { timer: 0, x: 0, y: 0, angle: 0, color: '#fff3a1' };
  const muzzleFlashDual = { timer: 0, x: 0, y: 0, angle: 0, color: '#fff3a1' };
  let keys = {};
  let mouse = { x: 0, y: 0, down: false, worldX: 0, worldY: 0, movedRecently: 0, inCanvas: true };
  let joy = { active: false, id: null, dx: 0, dy: 0 };
  let touchFire = false;

  function isAnyModalOpen() {
    return Boolean(
      (dom.titleOv && dom.titleOv.classList.contains('open')) ||
      (dom.heroModal && dom.heroModal.classList.contains('open')) ||
      (dom.drinkModal && dom.drinkModal.classList.contains('open')) ||
      (dom.buffModal && dom.buffModal.classList.contains('open')) ||
      (dom.pauseModal && dom.pauseModal.classList.contains('open')) ||
      (dom.tutorialModal && dom.tutorialModal.classList.contains('open')) ||
      (dom.endModal && dom.endModal.classList.contains('open')) ||
      (dom.heroCardPopup && dom.heroCardPopup.classList.contains('open'))
    );
  }

  function syncCanvasCursor() {
    if (isAnyModalOpen()) {
      canvas.style.cursor = 'default';
    } else if (gameState === 'PLAYING') {
      canvas.style.cursor = 'none';
    } else if (gameState === 'LOBBY') {
      canvas.style.cursor = hoveredHeroId ? 'pointer' : 'default';
    } else {
      canvas.style.cursor = 'default';
    }
  }

  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    mouse.down = false;
    touchFire = false;
    canvas.style.cursor = 'default';
  });

  let runStats = { kills: 0, roomsCleared: 0, bossesDefeated: 0, startTime: 0, coinsEarned: 0, revived: false, pendingEndGems: 0, gemsSettled: false };
  let stage = { biome: 1, level: 1 };
  let world = null; // current Lobby or Dungeon world object from SK.WORLD
  let player = null;
  let pet = null;
  let allies = []; // mercenaries & knight statue summons
  let bullets = [];
  let enemies = [];
  let pickups = [];
  let hazardPools = [];
  let spawnTelegraphs = [];
  let activeInteractable = null;
  let activeRoom = null;

  function showToast(msg, dur = 2.2) {
    dom.toast.textContent = msg;
    dom.toast.classList.add('show');
    toastTimer = dur;
  }

  function getHeroUpgrade(heroId) { return saveData.upgrades[heroId] || 0; }
  function cloneWeapon(id) {
    const base = DATA.WEAPONS[id] || DATA.WEAPONS.bad_pistol;
    return Object.assign({}, base);
  }
  function hasBuff(id) { return player && player.buffs.includes(id); }

  function createPlayer(heroId) {
    const def = DATA.HEROES.find(h => h.id === heroId) || DATA.HEROES[0];
    const upg = getHeroUpgrade(def.id);
    const maxHp = def.hp + Math.floor((upg + 1) / 2);
    const maxShield = def.shield + Math.floor(upg / 2);
    const maxEnergy = def.energy + upg * 20;
    return {
      heroId: def.id, def,
      x: 0, y: 0, r: 10,
      hp: maxHp, maxHp,
      shield: maxShield, maxShield,
      energy: maxEnergy, maxEnergy,
      crit: def.crit, speed: def.speed,
      dmgReduce: 0, fireRateBonus: 0,
      coins: 0,
      weapons: [cloneWeapon(def.starterWeapon), null],
      weaponIdx: 0,
      fireTimer: 0,
      aimAngle: 0,
      facing: 1,
      walkPhase: 0,
      invuln: 0,
      shieldRegenDelay: 0,
      shieldRegenTick: 0,
      skillCd: 0,
      skillMaxCd: def.skillCd * Math.pow(0.94, upg),
      skillActive: 0,
      skillRollDir: { x: 1, y: 0 },
      rogueCritBuff: 0,
      berserkBuff: 0,
      freeze: 0,
      poison: 0,
      swingTimer: 0,
      swingSign: 1,
      dashHitObs: new Set(),
      buffs: [],
      drinks: [],
      statueBuff: null,
      recoil: 0
    };
  }

  function createPet(x, y) {
    return { x, y, r: 8, facing: 1, walkPhase: 0, hp: 30, maxHp: 30, napping: false, napTimer: 0, atkCd: 0 };
  }

  // ============================================================
  // LOBBY & DUNGEON TRANSITIONS (PRESERVES LOBBY GEAR!)
  // ============================================================
  function closeHeroCardPopup() {
    inspectedHeroId = null;
    if (dom.heroCardPopup) {
      dom.heroCardPopup.classList.remove('open');
      dom.heroCardPopup.setAttribute('aria-hidden', 'true');
    }
  }

  function openHeroCardPopup(heroId) {
    const h = DATA.HEROES.find(x => x.id === heroId);
    if (!h || !dom.heroCardPopup) return;
    inspectedHeroId = h.id;
    const upg = getHeroUpgrade(h.id);
    const maxHp = h.hp + Math.floor((upg + 1) / 2);
    const maxSh = h.shield + Math.floor(upg / 2);
    const maxEn = h.energy + upg * 20;
    const starterW = DATA.WEAPONS[h.starterWeapon] || DATA.WEAPONS.bad_pistol;

    if (dom.heroPortraitCanvas) SPRITES.drawHeroToCanvas(dom.heroPortraitCanvas, h.id);
    if (dom.hcName) dom.hcName.textContent = h.name;
    if (dom.hcLv) dom.hcLv.textContent = `Lv.${upg + 1}`;
    if (dom.hcHp) dom.hcHp.textContent = `${maxHp}`;
    if (dom.hcSh) dom.hcSh.textContent = `${maxSh}`;
    if (dom.hcEn) dom.hcEn.textContent = `${maxEn}`;
    if (dom.hcCrit) dom.hcCrit.textContent = `${h.crit}%`;
    if (dom.hcWeapon) dom.hcWeapon.textContent = starterW.name;
    if (dom.hcSkillName) dom.hcSkillName.textContent = h.skillName;
    if (dom.hcSkillDesc) dom.hcSkillDesc.textContent = h.skillDesc;

    if (dom.btnHcUpgrade) {
      const cost = 150 + upg * 100;
      dom.btnHcUpgrade.innerHTML = upg >= 5 ? `${UI_ICONS.svg('star', 16)}已滿級` : `${UI_ICONS.svg('upgrade', 16)}升級 ${UI_ICONS.svg('gem', 14)} ${cost}`;
    }
    if (dom.btnHcConfirm) {
      dom.btnHcConfirm.innerHTML = lobbySelected ? `${UI_ICONS.svg('swap', 16)}切換英雄` : `${UI_ICONS.svg('sword', 16)}確認選擇`;
    }

    dom.heroCardPopup.classList.add('open');
    dom.heroCardPopup.setAttribute('aria-hidden', 'false');
    AUDIO.play('coin');
  }

  function confirmHeroCardSelection() {
    if (!inspectedHeroId) return;
    const chosenId = inspectedHeroId;
    saveData.selectedHero = chosenId;
    persistSave();
    closeHeroCardPopup();
    if (dom.lobbySelectBanner) dom.lobbySelectBanner.classList.remove('open');

    if (!lobbySelected) {
      lobbySelected = true;
      player = createPlayer(chosenId);
      const spot = world && world.heroSpots ? world.heroSpots.find(s => s.id === chosenId) : null;
      player.x = spot ? spot.x : (world ? world.spawn.x : 320);
      player.y = spot ? spot.y : (world ? world.spawn.y : 208);
      dom.hudTL.style.display = 'flex';
      dom.hudBot.style.display = 'flex';
      dom.buffsRow.style.display = 'flex';
      dom.stageBadge.textContent = '騎士客廳';
      AUDIO.play('skill');
      VFX.spawnParticles(player.x, player.y, player.def.color, 18, 120);
      showToast(`已選擇【${player.def.name}】！靠近上方地牢大門按 F 進入地牢`, 2.4);
    } else {
      switchLobbyHero(chosenId);
      AUDIO.play('skill');
      showToast(`已切換為【${player.def.name}】！`, 2.0);
    }
    updateHUD();
  }

  function returnToTitle() {
    gameState = 'TITLE';
    lobbySelected = false;
    hoveredHeroId = null;
    closeHeroCardPopup();
    dom.pauseModal.classList.remove('open');
    if (dom.tutorialModal) dom.tutorialModal.classList.remove('open');
    dom.heroModal.classList.remove('open');
    dom.drinkModal.classList.remove('open');
    dom.buffModal.classList.remove('open');
    dom.endModal.classList.remove('open');
    if (dom.lobbySelectBanner) dom.lobbySelectBanner.classList.remove('open');
    dom.bossWrap.style.display = 'none';
    miniCanvas.style.display = 'none';
    dom.hudTL.style.display = 'none';
    dom.hudTR.style.display = 'none';
    dom.hudBot.style.display = 'none';
    dom.buffsRow.style.display = 'none';
    dom.interactBtn.style.display = 'none';
    dom.stageBadge.style.display = 'none';
    dom.titleOv.classList.add('open');
    bullets = []; enemies = []; pickups = []; hazardPools = []; spawnTelegraphs = []; allies = [];
    VFX.clear();
    player = null;
    AUDIO.setTrack('title');
    syncCanvasCursor();
  }

  function openPauseMenu() {
    if (gameState !== 'PLAYING' && gameState !== 'LOBBY') return;
    pauseReturnState = gameState;
    gameState = 'PAUSED';
    const isLobbyPause = (pauseReturnState === 'LOBBY');
    const btnResume = document.getElementById('btn-resume');
    const btnBackLobby = document.getElementById('btn-back-lobby');
    if (dom.pauseTitle) dom.pauseTitle.innerHTML = isLobbyPause ? `${UI_ICONS.svg('gear', 24)}系統選單` : `${UI_ICONS.svg('pause', 24)}遊戲暫停`;
    if (dom.pauseInfo) dom.pauseInfo.textContent = isLobbyPause ? '當前位置：騎士客廳' : (stage.biome === 3 && stage.level === 6 ? '當前關卡：3-6 魔法石聖殿' : `當前關卡：${stage.biome}-${stage.level} ${world.biome.name}`);
    if (btnResume) btnResume.innerHTML = isLobbyPause ? `${UI_ICONS.svg('play', 16)}返回騎士客廳` : `${UI_ICONS.svg('play', 16)}繼續冒險`;
    if (btnBackLobby) btnBackLobby.style.display = isLobbyPause ? 'none' : '';
    dom.pauseModal.classList.add('open');
    syncCanvasCursor();
  }

  function closePauseMenu() {
    dom.pauseModal.classList.remove('open');
    if (dom.tutorialModal) dom.tutorialModal.classList.remove('open');
    gameState = pauseReturnState || 'PLAYING';
    syncCanvasCursor();
  }

  function enterLobby() {
    gameState = 'LOBBY';
    lobbySelected = false;
    hoveredHeroId = null;
    closeHeroCardPopup();
    dom.titleOv.classList.remove('open');
    dom.endModal.classList.remove('open');
    dom.pauseModal.classList.remove('open');
    if (dom.tutorialModal) dom.tutorialModal.classList.remove('open');
    dom.buffModal.classList.remove('open');
    dom.drinkModal.classList.remove('open');
    dom.heroModal.classList.remove('open');
    dom.bossWrap.style.display = 'none';
    miniCanvas.style.display = 'none';
    dom.hudTL.style.display = 'none';
    dom.hudTR.style.display = 'flex';
    dom.hudBot.style.display = 'none';
    dom.buffsRow.style.display = 'none';
    dom.interactBtn.style.display = 'none';
    dom.stageBadge.style.display = 'block';
    dom.stageBadge.textContent = '騎士客廳';
    if (dom.lobbySelectBanner) dom.lobbySelectBanner.classList.add('open');

    bullets = []; enemies = []; pickups = []; hazardPools = []; spawnTelegraphs = []; allies = [];
    VFX.clear();

    SPRITES.init();
    world = WORLD.createLobby();
    player = null;
    pet = createPet(world.width / 2 + 24, world.height / 2 + 12);
    resizeCanvas();
    updateCameraZoom();
    cam.x = world.width / 2;
    cam.y = world.height / 2;
    activeRoom = null;
    activeInteractable = null;

    dom.coinsVal.textContent = '0';
    dom.gemsVal.textContent = saveData.gems;

    if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(loop);
    }
    AUDIO.setTrack('lobby');
  }

  function enterDungeonFromLobby() {
    // CRITICAL: Preserves all weapons, coins, drinks & upgrades acquired in Lobby!
    AUDIO.init();
    lobbySelected = true;
    closeHeroCardPopup();
    if (dom.lobbySelectBanner) dom.lobbySelectBanner.classList.remove('open');
    dom.titleOv.classList.remove('open');
    dom.heroModal.classList.remove('open');
    dom.drinkModal.classList.remove('open');
    dom.endModal.classList.remove('open');
    dom.pauseModal.classList.remove('open');
    if (!player) player = createPlayer(saveData.selectedHero);
    runStats = { kills: 0, roomsCleared: 0, bossesDefeated: 0, startTime: performance.now(), coinsEarned: player.coins, revived: false, pendingEndGems: 0, gemsSettled: false };
    allies = [];
    loadStage(1, 1);
  }

  function startFreshQuickRun() {
    AUDIO.init();
    player = createPlayer(saveData.selectedHero);
    enterDungeonFromLobby();
  }

  function loadStage(biomeIdx, levelIdx) {
    stage = { biome: biomeIdx, level: levelIdx };
    const biomeDef = DATA.BIOMES[biomeIdx - 1];
    const pool = DATA.LOOT_POOLS[biomeIdx - 1];

    world = WORLD.generateDungeonFloor(biomeIdx, levelIdx, biomeDef, pool, DATA.DRINKS, DATA.STATUES, DATA.WEAPONS);
    if (!world.verifyConnectivity()) {
      // Fallback regeneration if ever needed
      world = WORLD.generateDungeonFloor(biomeIdx, levelIdx, biomeDef, pool, DATA.DRINKS, DATA.STATUES, DATA.WEAPONS);
    }

    gameState = 'PLAYING';
    lobbySelected = true;
    updateCameraZoom();
    closeHeroCardPopup();
    if (dom.lobbySelectBanner) dom.lobbySelectBanner.classList.remove('open');
    dom.hudTL.style.display = 'flex';
    dom.hudTR.style.display = 'flex';
    dom.hudBot.style.display = 'flex';
    dom.buffsRow.style.display = 'flex';
    dom.stageBadge.style.display = 'block';
    const isSanctuary = (biomeIdx === 3 && levelIdx === 6);
    dom.stageBadge.textContent = isSanctuary ? '3-6 · 魔法石聖殿' : `${biomeIdx}-${levelIdx} · ${biomeDef.name}${levelIdx === 5 ? ' [領主關]' : ''}`;
    miniCanvas.style.display = 'block';
    dom.bossWrap.style.display = 'none';

    bullets = []; enemies = []; pickups = []; hazardPools = []; spawnTelegraphs = [];
    VFX.clear();

    player.x = world.spawn.x;
    player.y = world.spawn.y;
    player.shield = player.maxShield;
    pet = createPet(player.x + 26, player.y + 8);
    for (const al of allies) { al.x = player.x - 24; al.y = player.y + 12; }
    cam.x = player.x; cam.y = player.y;
    activeRoom = world.startRoom;
    if (activeRoom) activeRoom.visited = true;

    AUDIO.setTrack(levelIdx === 5 ? 'dungeon' : 'dungeon');
    updateHUD();
    showToast(isSanctuary ? '進入 3-6 魔法石聖殿！奪回魔法石吧！' : `進入 ${biomeIdx}-${levelIdx} ${biomeDef.name}`, isSanctuary ? 3.0 : 2.0);
  }

  // ============================================================
  // COMBAT, ENCOUNTERS & AI
  // ============================================================
  function startRoomEncounter(room) {
    world.lockRoom(room);
    // Pull pet & allies inside the combat/boss room if they were lagging outside the doors
    if (player && room) {
      const minX = room.tx * 32 + 24;
      const maxX = (room.tx + room.tw) * 32 - 24;
      const minY = room.ty * 32 + 24;
      const maxY = (room.ty + room.th) * 32 - 24;
      const toCx = room.cx - player.x;
      const toCy = room.cy - player.y;
      const toLen = Math.hypot(toCx, toCy) || 1;
      const dirX = toCx / toLen;
      const dirY = toCy / toLen;
      const perpX = -dirY;
      const perpY = dirX;
      const companions = [];
      if (pet) companions.push(pet);
      for (const al of allies) if (al) companions.push(al);
      companions.forEach((u, idx) => {
        if (u.x < minX || u.x > maxX || u.y < minY || u.y > maxY) {
          const side = (idx % 2 === 0 ? 1 : -1) * (1 + Math.floor(idx / 2) * 0.5);
          const candidates = [
            [player.x + dirX * 18 + perpX * side * 14, player.y + dirY * 18 + perpY * side * 14],
            [player.x + dirX * 18, player.y + dirY * 18],
            [player.x + 18, player.y],
            [player.x - 18, player.y],
            [player.x, player.y + 18],
            [player.x, player.y - 18]
          ];
          let tx = player.x, ty = player.y;
          for (const [nx, ny] of candidates) {
            if (nx >= minX && nx <= maxX && ny >= minY && ny <= maxY && world.isWalkable(nx, ny, 10)) {
              tx = nx; ty = ny;
              break;
            }
          }
          u.x = tx;
          u.y = ty;
          VFX.spawnParticles(u.x, u.y, '#93c5fd', 8, 90);
        }
      });
    }
    AUDIO.play('gate_slam');
    if (room.type === 'boss') {
      spawnBoss(room);
    } else {
      spawnWave(room);
    }
  }

  function spawnWave(room) {
    const bDef = world.biome;
    const count = 4 + Math.floor(Math.random() * 3) + Math.floor(stage.level / 2);
    for (let i = 0; i < count; i++) {
      const eType = bDef.enemies[Math.floor(Math.random() * bDef.enemies.length)];
      let sx, sy, tries = 0;
      do {
        sx = room.x + 56 + Math.random() * (room.w - 112);
        sy = room.y + 56 + Math.random() * (room.h - 112);
        tries++;
      } while (tries < 25 && (dist(sx, sy, player.x, player.y) < 115 || !world.isWalkable(sx, sy, 14)));
      const isElite = (stage.biome >= 2 || stage.level >= 3) && Math.random() < 0.17;
      spawnTelegraphs.push({ x: sx, y: sy, timer: 0.72, eType, isElite, roomId: room.id });
    }
  }

  function spawnBoss(room) {
    const b = world.biome.boss;
    enemies.push({
      isBoss: true, bossId: b.id, enemyType: b.id, name: b.name,
      x: room.cx, y: room.cy - 64, r: b.radius || 28,
      hp: b.hp, maxHp: b.hp,
      color: b.color, accent: b.accent,
      speed: 100, dmg: 3, facing: 1, animPhase: 0,
      stateTimer: 1.35, patternIdx: 0,
      vx: 0, vy: 0, flash: 0, freeze: 0, burn: 0, poison: 0, stun: 0,
      roomId: room.id
    });
    dom.bossWrap.style.display = 'block';
    dom.bossName.innerHTML = `${UI_ICONS.svg('skull', 16)}<span>${b.name}</span>`;
    dom.bossFill.style.width = '100%';
    AUDIO.setTrack('boss');
    AUDIO.play('boss_roar');
    addShake(10, 0.3);
    showToast(`領主降臨：${b.name}！`, 2.4);
  }

  function checkRoomCleared(room) {
    if (!room || !room.locked) return;
    const rem = enemies.filter(e => e.roomId === room.id).length + spawnTelegraphs.filter(t => t.roomId === room.id).length;
    if (rem > 0) return;

    room.waves = Math.max(0, (room.waves || 1) - 1);
    if (room.waves > 0) {
      spawnWave(room);
      return;
    }

    world.unlockRoom(room);
    room.cleared = true;
    runStats.roomsCleared++;
    AUDIO.play('chest');

    if (hasBuff('vampire') && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 1);
      VFX.addFloatText(player.x, player.y - 22, '+1 HP', '#4ade80', false);
    }

    if (room.type === 'combat') {
      if (Math.random() < 0.72) {
        const chest = { id: 'rc_' + Date.now(), type: 'chest_wood', x: room.cx, y: room.cy, radius: 32, opened: false, label: '木寶箱', roomId: room.id };
        world.interactables.push(chest);
        room.interactables.push(chest);
      }
      if (world.portalRoom) {
        const bordersPortal = (world.corridors || []).some(c =>
          (c.fromRoomId === room.id && c.toRoomId === world.portalRoom.id) ||
          (c.toRoomId === room.id && c.fromRoomId === world.portalRoom.id)
        );
        if (bordersPortal) {
          showToast('通往傳送門房間的大門已開啟！', 2.6);
        }
      }
    } else if (room.type === 'boss') {
      dom.bossWrap.style.display = 'none';
      AUDIO.setTrack('dungeon');
      runStats.bossesDefeated++;
      const bossChest = { id: 'bc_' + Date.now(), type: 'chest_boss', x: room.cx - 72, y: room.cy, radius: 34, opened: false, label: '領主寶箱', roomId: room.id };
      world.interactables.push(bossChest);
      room.interactables.push(bossChest);
      if (stage.biome === 3 && stage.level === 5) {
        const portal = { id: 'bp_' + Date.now(), type: 'portal', x: room.cx, y: room.cy, radius: 38, label: '進入 3-6 魔法石聖殿', shortLabel: '前往聖殿', roomId: room.id };
        world.interactables.push(portal);
        room.interactables.push(portal);
        VFX.addShockwave(room.cx, room.cy, 96, '#fde047');
        VFX.spawnParticles(room.cx, room.cy, '#38bdf8', 28, 160);
        showToast('最終領主擊破！傳送門已開啟，按 F 進入 3-6 魔法石聖殿！', 3.6);
      } else {
        const portal = { id: 'bp_' + Date.now(), type: 'portal', x: room.cx, y: room.cy, radius: 38, label: '傳送門 (前往下一關)', shortLabel: '進入下一關', roomId: room.id };
        world.interactables.push(portal);
        room.interactables.push(portal);
        VFX.addShockwave(room.cx, room.cy, 88, '#38bdf8');
        VFX.spawnParticles(room.cx, room.cy, '#38bdf8', 24, 150);
        showToast('領主擊破！傳送門已在中央開啟，按 F 進入下一關！', 3.2);
      }
    }
    updateHUD();
  }

  function fireWeapon(w, isDualCopy = false) {
    if (!w) return;
    if (!isDualCopy) {
      if (player.energy < w.energy) {
        VFX.addFloatText(player.x, player.y - 22, '能量不足!', '#60a5fa', false);
        player.fireTimer = 0.22;
        return;
      }
      player.energy -= w.energy;
    }

    const angle = player.aimAngle;
    const isDualActive = player.heroId === 'knight' && player.skillActive > 0;
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const barrelLat = isDualActive ? (isDualCopy ? -9 : 9) : 0;
    const mx = player.x + Math.cos(angle) * 18 + perpX * barrelLat;
    const my = player.y + Math.sin(angle) * 18 + perpY * barrelLat;
    player.recoil = 6;
    AUDIO.play(w.sfx === 'pistol' ? 'shoot' : (w.sfx || 'shoot'));

    const critChance = (player.crit + (w.crit || 0) + (player.rogueCritBuff > 0 ? 45 : 0) + (hasBuff('crit_pierce') ? 8 : 0)) / 100;
    const berserk = player.berserkBuff > 0;
    const dmgBonus = berserk ? 2 : 0;

    if (w.type === 'melee') {
      player.swingSign = (player.swingSign || 1) * -1;
      player.swingTimer = 0.16;
      const range = (w.range || 58) * (berserk ? 1.15 : 1);
      const arc = w.arc || 2.1;
      VFX.addSlash(player.x, player.y, angle, range, arc, w.color);
      for (const e of enemies.slice()) {
        const d = dist(player.x, player.y, e.x, e.y);
        if (d <= range + e.r) {
          const ea = Math.atan2(e.y - player.y, e.x - player.x);
          if (d <= player.r + e.r + 6 || Math.abs(angleDiff(angle, ea)) <= arc / 2 + 0.28) {
            const isCrit = Math.random() < critChance;
            damageEnemy(e, (w.dmg + dmgBonus) * (isCrit ? 2 : 1), isCrit, w, ea, isCrit ? 220 : 145);
          }
        }
      }
      // Break destructible crates & barrels with melee swings (generous AABB + point-blank fallback)
      if (world && Array.isArray(world.obstacles)) {
        for (const o of world.obstacles) {
          if (!o || o.destroyed || !o.destructible) continue;
          const ox = o.x - o.w / 2;
          const oy = o.y - o.h / 2;
          const cx = clamp(player.x, ox, ox + o.w);
          const cy = clamp(player.y, oy, oy + o.h);
          const d = dist(player.x, player.y, cx, cy);
          const oa = Math.atan2(cy - player.y, cx - player.x);
          if (d <= range + 10 && (d <= player.r + 18 || Math.abs(angleDiff(angle, oa)) <= arc / 2 + 0.35)) {
            damageObstacle(o, w.dmg + dmgBonus, cx, cy);
          }
        }
      }
      // Destroy or reflect enemy bullets (authentic Soul Knight melee bullet-clearing)
      let clearedBullets = 0;
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (!b || b.fromPlayer) continue;
        const d = dist(player.x, player.y, b.x, b.y);
        if (d <= range + (b.r || 4) + 12) {
          const ba = Math.atan2(b.y - player.y, b.x - player.x);
          if (d <= 28 || Math.abs(angleDiff(angle, ba)) <= (w.arc || 1.35)) {
            if (hasBuff('melee_reflect')) {
              b.fromPlayer = true; b.vx = -b.vx * 1.45; b.vy = -b.vy * 1.45; b.color = '#38bdf8'; b.dmg = Math.max(5, (b.dmg || 3) * 2);
              VFX.spawnParticles(b.x, b.y, '#38bdf8', 5, 110);
            } else {
              VFX.spawnParticles(b.x, b.y, '#e0f2fe', 5, 110);
              VFX.spawnParticles(b.x, b.y, '#67e8f9', 4, 95);
              bullets.splice(i, 1);
            }
            clearedBullets++;
          }
        }
      }
      if (clearedBullets > 0) {
        AUDIO.play('shield_block');
      }
      if (w.iceSpikes) {
        for (let k = -1; k <= 1; k++) {
          const a = angle + k * 0.22;
          bullets.push({ fromPlayer: true, x: mx, y: my, vx: Math.cos(a) * 390, vy: Math.sin(a) * 390, r: 6, dmg: 6, crit: Math.random() < critChance, color: '#67e8f9', life: 0.55, freeze: true, bounces: 0, hitIds: new Set() });
        }
      }
      if (w.shockwave) {
        VFX.addShockwave(mx, my, 85, w.color);
        addShake(7, 0.16);
      }
      if (w.explosive) {
        triggerExplosion(mx, my, 76, w.dmg + dmgBonus, true);
      }
      if (w.scorch && typeof VFX.addDecal === 'function') {
        VFX.addDecal(mx, my, 'scorch', 18);
      }
    } else if (w.type === 'laser') {
      const maxRange = w.range || 480;
      const beams = Math.max(1, Math.min(3, w.multiLaser || 1));
      const beamSpread = beams > 1 ? (w.spread || 0.22) : 0;
      const mfLaser = isDualCopy ? muzzleFlashDual : muzzleFlash;
      mfLaser.timer = 0.055; mfLaser.x = mx; mfLaser.y = my; mfLaser.angle = angle; mfLaser.color = w.color || '#7dd3fc';
      for (let bi = 0; bi < beams; bi++) {
        const bAngle = beams > 1 ? (angle - beamSpread / 2 + (beamSpread / (beams - 1)) * bi) : angle;
        const hitObsSet = new Set();
        let ex = mx, ey = my;
        for (let d = 0; d < maxRange; d += 8) {
          const tx = mx + Math.cos(bAngle) * d;
          const ty = my + Math.sin(bAngle) * d;
          if (!world.isWalkable(tx, ty, 2, false)) break;
          let blocked = false;
          if (world && Array.isArray(world.obstacles)) {
            for (const o of world.obstacles) {
              if (!o || o.destroyed) continue;
              const ox = o.x - o.w / 2;
              const oy = o.y - o.h / 2;
              if (tx >= ox && tx <= ox + o.w && ty >= oy && ty <= oy + o.h) {
                if (!o.destructible && o.solid) {
                  ex = tx; ey = ty;
                  blocked = true;
                  break;
                }
                if (o.destructible && !hitObsSet.has(o)) {
                  hitObsSet.add(o);
                  damageObstacle(o, w.dmg + dmgBonus, tx, ty);
                }
              }
            }
          }
          if (blocked) break;
          ex = tx; ey = ty;
        }
        VFX.addLaser(mx, my, ex, ey, w.color, (w.width || 8) * (berserk ? 1.3 : 1));
        if (w.scorch && typeof VFX.addDecal === 'function') {
          VFX.addDecal(ex, ey, 'scorch', 14);
        }
        for (const e of enemies.slice()) {
          if (pointToSegmentDist(e.x, e.y, mx, my, ex, ey) <= e.r + (w.width || 8) * 0.55) {
            const isCrit = Math.random() < critChance;
            damageEnemy(e, (w.dmg + dmgBonus) * (isCrit ? 2 : 1), isCrit, w, bAngle, 55);
          }
        }
      }
    } else {
      const mfGun = isDualCopy ? muzzleFlashDual : muzzleFlash;
      mfGun.timer = 0.055; mfGun.x = mx; mfGun.y = my; mfGun.angle = angle; mfGun.color = w.color || '#fff3a1';
      if (w.type === 'gun' || w.type === 'shotgun') VFX.spawnShell(player.x + perpX * barrelLat * 0.5, player.y + perpY * barrelLat * 0.5, angle);
      let count = w.count || 1;
      if ((w.type === 'shotgun' || w.type === 'magic') && hasBuff('extra_shot')) count += 2;
      const inferredShape = w.bulletShape || (
        w.type === 'bow' ? 'arrow' :
        w.explosive ? 'missile' :
        w.freeze ? 'ice' :
        w.burn ? 'flame' :
        w.chainLightning ? 'bolt' :
        w.type === 'magic' ? 'orb' : null
      );
      for (let i = 0; i < count; i++) {
        let a = angle;
        if (w.radial) {
          a = angle + (i / count) * Math.PI * 2;
        } else if (count > 1) {
          const sp = w.spread || 0.25;
          a = angle - sp / 2 + (sp / (count - 1)) * i + (Math.random() - 0.5) * 0.04;
        } else {
          a = angle + (Math.random() - 0.5) * (w.spread || 0.04);
        }
        const isCrit = Math.random() < critChance;
        const spd = w.speed || 540;
        bullets.push({
          fromPlayer: true, x: mx, y: my,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: (w.size || 4) * (berserk ? 1.35 : 1),
          dmg: (w.dmg + dmgBonus) * (isCrit ? 2 : 1),
          crit: isCrit, color: w.color || '#fde047',
          life: w.boomerang ? 2.4 : 1.7,
          pierce: Boolean(w.pierce || w.boomerang || (isCrit && hasBuff('crit_pierce'))),
          homing: Boolean(w.homing), explosive: Boolean(w.explosive),
          burn: Boolean(w.burn), freeze: Boolean(w.freeze), poison: Boolean(w.poison),
          chainLightning: w.chainLightning || 0,
          splitOnHit: w.splitOnHit || 0,
          boomerang: Boolean(w.boomerang),
          waveMotion: Boolean(w.waveMotion),
          lifesteal: Boolean(w.lifesteal),
          scorch: Boolean(w.scorch),
          shockwave: Boolean(w.shockwave),
          shape: inferredShape,
          baseAngle: a,
          baseSpeed: spd,
          age: 0,
          returning: false,
          bounces: hasBuff('bounce') ? 1 : 0, hitIds: new Set()
        });
      }
    }
  }

  function triggerSkill() {
    if (!player || player.skillCd > 0 || player.freeze > 0) return;
    const cdMult = hasBuff('cd_reduce') ? 0.75 : 1;
    player.skillCd = player.skillMaxCd * cdMult;
    player.skillActive = player.def.skillDur;
    AUDIO.play('skill');
    VFX.spawnParticles(player.x, player.y, player.def.color, 16, 130);

    // Statue blessings trigger!
    if (player.statueBuff === 'berserker') {
      player.berserkBuff = 5.0;
      VFX.addFloatText(player.x, player.y - 34, '狂戰士之怒!', '#f97316', true);
    } else if (player.statueBuff === 'elf') {
      VFX.addShockwave(player.x, player.y, 150, '#38bdf8');
      for (let i = bullets.length - 1; i >= 0; i--) {
        if (!bullets[i].fromPlayer && dist(player.x, player.y, bullets[i].x, bullets[i].y) < 155) {
          VFX.spawnParticles(bullets[i].x, bullets[i].y, '#38bdf8', 3, 60);
          bullets.splice(i, 1);
        }
      }
    } else if (player.statueBuff === 'priest') {
      player.energy = Math.min(player.maxEnergy, player.energy + 35);
      VFX.addFloatText(player.x, player.y - 34, '+35 能量', '#60a5fa', false);
    } else if (player.statueBuff === 'knight') {
      if (allies.length < 3) {
        allies.push({ x: player.x + 20, y: player.y, r: 10, hp: 35, maxHp: 35, facing: 1, walkPhase: 0, atkCd: 0, isSummon: true, life: 14 });
      }
    }

    const id = player.heroId;
    if (id === 'knight') {
      VFX.addFloatText(player.x, player.y - 24, '雙持火力全開!', '#facc15', true);
    } else if (id === 'rogue') {
      const mv = getMoveInput();
      const ang = (mv.x !== 0 || mv.y !== 0) ? Math.atan2(mv.y, mv.x) : player.aimAngle;
      player.skillRollDir = { x: Math.cos(ang), y: Math.sin(ang) };
      player.invuln = 0.44;
      player.rogueCritBuff = 1.5;
    } else if (id === 'wizard') {
      const targets = enemies.slice().sort((a, b) => dist(player.x, player.y, a.x, a.y) - dist(player.x, player.y, b.x, b.y)).slice(0, 5);
      let px = player.x, py = player.y;
      for (const t of targets) {
        if (dist(px, py, t.x, t.y) < 340) {
          VFX.addLaser(px, py, t.x, t.y, '#7dd3fc', 8);
          damageEnemy(t, 16 + stage.biome * 4, true, null);
          t.stun = Math.max(t.stun, 1.4);
          px = t.x; py = t.y;
        }
      }
      addShake(6, 0.14);
    } else if (id === 'assassin') {
      player.invuln = 1.3;
      if (player.dashHitObs) player.dashHitObs.clear();
      else player.dashHitObs = new Set();
      VFX.addFloatText(player.x, player.y - 24, '暗影之刃!', '#f43f5e', true);
    } else if (id === 'paladin') {
      VFX.addFloatText(player.x, player.y - 24, '能量護盾展開!', '#fde047', true);
    } else if (id === 'alchemist') {
      for (let k = -1; k <= 1; k++) {
        const a = player.aimAngle + k * 0.32;
        const tx = player.x + Math.cos(a) * 115;
        const ty = player.y + Math.sin(a) * 115;
        hazardPools.push({ x: tx, y: ty, r: 48, kind: 'poison', fromPlayer: true, life: 4.5, tick: 0 });
        VFX.spawnParticles(tx, ty, '#4ade80', 10, 90);
      }
    }
  }

  function damageEnemy(e, amount, isCrit, src, kbAngle, kbForce) {
    if (!e || e.hp <= 0) return;
    if (e.burrowed > 0) return;
    if (e.crystalShield > 0) {
      const heal = Math.min(10, e.maxHp - e.hp);
      if (heal > 0) e.hp += heal;
      AUDIO.play('boss_shield');
      VFX.spawnParticles(e.x, e.y, '#67e8f9', 8, 120);
      VFX.addFloatText(e.x, e.y - e.r - 10, heal > 0 ? `+${heal}` : '吸收!', '#67e8f9', false);
      if (e.isBoss && dom.bossFill) dom.bossFill.style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
      return;
    }
    const blocked = e.shieldActive > 0;
    const dmg = Math.max(1, Math.round(blocked ? amount * 0.4 : amount));
    e.hp -= dmg;
    e.flash = isCrit ? 0.16 : 0.12;
    AUDIO.play(blocked ? 'shield_block' : (isCrit ? 'crit' : 'hit'));
    VFX.spawnParticles(e.x, e.y, blocked ? '#93c5fd' : (isCrit ? '#fde047' : '#fff7ed'), isCrit ? 9 : 5, isCrit ? 155 : 95);
    addShake(isCrit ? 5.5 : 2.2, isCrit ? 0.11 : 0.06);
    if (isCrit && critHitstopCd <= 0 && hitstop < 0.024) { hitstop = 0.024; critHitstopCd = 0.24; }
    VFX.addFloatText(e.x + (Math.random() - 0.5) * 14, e.y - e.r - 6, blocked ? `${dmg} 格擋` : (isCrit ? `${dmg}!` : `${dmg}`), blocked ? '#93c5fd' : (isCrit ? '#fde047' : '#ffffff'), isCrit && !blocked);
    if (src) {
      if (src.freeze && Math.random() < (isCrit ? 0.65 : 0.28)) {
        e.freeze = Math.max(e.freeze, 1.8);
        AUDIO.play('freeze');
        if (typeof VFX.addDecal === 'function') VFX.addDecal(e.x, e.y, 'ice', 18);
      }
      if (src.burn && Math.random() < 0.5) {
        e.burn = Math.max(e.burn, 3.0);
        if (typeof VFX.addDecal === 'function') VFX.addDecal(e.x, e.y, 'scorch', 15);
      }
      if (src.poison) {
        e.poison = Math.max(e.poison, 3.5);
        if (typeof VFX.addDecal === 'function') VFX.addDecal(e.x, e.y, 'poison', 17);
      }
      if (src.lifesteal && player && player.hp < player.maxHp) {
        const nowLs = globalTime;
        const lsCd = (player._lastLifesteal || -99);
        if (nowLs - lsCd >= 1.5 && ((e.hp <= 0 && Math.random() < 0.18) || (isCrit && Math.random() < 0.10))) {
          player._lastLifesteal = nowLs;
          player.hp = Math.min(player.maxHp, player.hp + 1);
          VFX.addFloatText(player.x, player.y - 24, '+1 HP', '#4ade80', false);
          VFX.spawnParticles(player.x, player.y, '#f43f5e', 8, 80);
          updateHUD();
        }
      }
      if (src.chainLightning > 0 && !src._isChain) {
        let hops = Math.min(4, src.chainLightning);
        let cur = e;
        const visited = new Set([e]);
        const chainDmg = Math.max(1, Math.round(dmg * 0.6));
        if (typeof AUDIO.play === 'function') AUDIO.play('lightning');
        while (hops > 0 && cur) {
          let nextE = null;
          let bestD = 190;
          for (const cand of enemies) {
            if (!cand || cand.hp <= 0 || visited.has(cand)) continue;
            const d = dist(cur.x, cur.y, cand.x, cand.y);
            if (d < bestD) { bestD = d; nextE = cand; }
          }
          if (!nextE) break;
          visited.add(nextE);
          if (typeof VFX.addLightning === 'function') {
            VFX.addLightning(cur.x, cur.y, nextE.x, nextE.y, src.color || '#67e8f9', 3.4);
          }
          damageEnemy(nextE, chainDmg, false, { _isChain: true, color: src.color }, undefined, 45);
          cur = nextE;
          hops--;
        }
      }
    }
    if (e.hp > 0) {
      let ang = kbAngle;
      if (ang === undefined && player) {
        const ox = src && typeof src.x === 'number' ? src.x : player.x;
        const oy = src && typeof src.y === 'number' ? src.y : player.y;
        ang = Math.atan2(e.y - oy, e.x - ox);
      }
      if (ang !== undefined) {
        const baseForce = kbForce !== undefined ? kbForce : (isCrit ? 175 : 98);
        const mult = e.isBoss ? 0.2 : 1.0;
        e.kbx = (e.kbx || 0) + Math.cos(ang) * baseForce * mult;
        e.kby = (e.kby || 0) + Math.sin(ang) * baseForce * mult;
        const kbSpd = Math.hypot(e.kbx, e.kby);
        if (kbSpd > 320) { e.kbx = (e.kbx / kbSpd) * 320; e.kby = (e.kby / kbSpd) * 320; }
      }
    }
    if (e.isBoss) {
      dom.bossFill.style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
    }
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    if (e.ai === 'bomber' && !e._bombed) {
      e._bombed = true;
      triggerExplosion(e.x, e.y, 64, 4, 'player');
    }
    VFX.spawnParticles(e.x, e.y, e.color || '#ef4444', e.isBoss ? 42 : 15, e.isBoss ? 230 : 125);
    addShake(e.isBoss ? 14 : 3.5, e.isBoss ? 0.4 : 0.08);
    hitstop = e.isBoss ? 0.09 : 0.016;
    runStats.kills++;

    if (player.heroId === 'assassin' && player.skillActive > 0) {
      player.skillCd = 0;
      VFX.addFloatText(player.x, player.y - 28, '冷卻重置!', '#f43f5e', true);
    }
    if (hasBuff('kill_energy')) {
      player.energy = Math.min(player.maxEnergy, player.energy + 6);
    }

    const coinCount = e.isBoss ? 15 : (e.isElite ? 4 : (1 + (Math.random() < 0.55 ? 1 : 0)));
    for (let i = 0; i < coinCount; i++) {
      pickups.push(initPickupBounce({ kind: 'coin', x: e.x, y: e.y, val: e.isBoss ? 3 : 2 }));
    }
    const enCount = e.isBoss ? 10 : (1 + (Math.random() < 0.65 ? 1 : 0));
    for (let i = 0; i < enCount; i++) {
      pickups.push(initPickupBounce({ kind: 'energy', x: e.x, y: e.y, val: 8 }));
    }

    const idx = enemies.indexOf(e);
    if (idx >= 0) enemies.splice(idx, 1);

    if (world && !world.isLobby) {
      const room = world.rooms.find(r => r.id === e.roomId);
      checkRoomCleared(room);
    }
  }

  function resolveHazardTarget(target, fromPlayer = true) {
    if (target === 'enemies' || target === 'player' || target === 'both') return target;
    if (typeof target === 'boolean') return target ? 'enemies' : 'player';
    return fromPlayer ? 'enemies' : 'player';
  }

  function initPickupBounce(p) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 48 + Math.random() * 52;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.z = 2;
    p.vz = 115 + Math.random() * 45;
    p.bounced = false;
    p.magnetDelay = 0.28;
    return p;
  }

  function applyPlayerFreeze(duration) {
    if (!player || !Number.isFinite(duration) || duration <= 0) return false;
    if (player.invuln > 0) return false;
    if (player.heroId === 'paladin' && player.skillActive > 0) return false;
    player.freeze = Math.max(player.freeze || 0, duration);
    AUDIO.play('freeze');
    VFX.spawnParticles(player.x, player.y, '#7dd3fc', 14, 110);
    VFX.addFloatText(player.x, player.y - 24, '冰凍!', '#38bdf8', true);
    return true;
  }

  function damageObstacle(o, dmg, hitX, hitY) {
    if (!o || o.destroyed || !o.destructible) return false;
    if (!Number.isFinite(dmg) || dmg <= 0) return false;
    const sx = Number.isFinite(hitX) ? hitX : o.x;
    const sy = Number.isFinite(hitY) ? hitY : o.y;
    o.hp -= dmg;
    VFX.spawnParticles(sx, sy, o.type === 'crate' ? '#a16207' : '#fde68a', 6, 90);
    if (o.hp <= 0) {
      // Mark destroyed & non-solid BEFORE any AoE to prevent chain-explosion recursion
      o.hp = 0;
      o.destroyed = true;
      o.solid = false;
      if (o.type === 'barrel_red') {
        triggerExplosion(o.x, o.y, 94, 26, 'both');
      } else if (o.type === 'barrel_ice') {
        AUDIO.play('freeze');
        VFX.addShockwave(o.x, o.y, 96, '#38bdf8');
        VFX.spawnParticles(o.x, o.y, '#7dd3fc', 20, 145);
        for (const e of enemies.slice()) {
          if (!e || e.hp <= 0) continue;
          if (dist(o.x, o.y, e.x, e.y) <= 96 + e.r) {
            e.freeze = Math.max(e.freeze || 0, 2.5);
            damageEnemy(e, 4, false, { freeze: true });
          }
        }
        if (player && dist(o.x, o.y, player.x, player.y) <= 96 + player.r) {
          // Freeze BEFORE damagePlayer so newly granted i-frames don't block freeze
          applyPlayerFreeze(1.6);
          damagePlayer(1, 'ice');
        }
      } else if (o.type === 'barrel_poison') {
        AUDIO.play('explosion');
        VFX.addShockwave(o.x, o.y, 64, '#22c55e');
        VFX.spawnParticles(o.x, o.y, '#4ade80', 16, 115);
        hazardPools.push({ x: o.x, y: o.y, r: 60, kind: 'poison', target: 'both', fromPlayer: false, life: 5.5, tick: 0 });
      } else {
        AUDIO.play('hit');
        VFX.spawnParticles(o.x, o.y, '#b45309', 12, 115);
        const dropHp = player && player.hp < player.maxHp && Math.random() < 0.14;
        const kind = dropHp ? 'hp' : (Math.random() < 0.55 ? 'coin' : 'energy');
        pickups.push(initPickupBounce({ kind, x: o.x, y: o.y, val: kind === 'energy' ? 8 : (kind === 'hp' ? 1 : 4) }));
      }
    } else {
      AUDIO.play('hit');
    }
    return true;
  }

  function damagePlayer(rawAmount, damageType = 'normal') {
    if (!player || player.invuln > 0) return;
    if (damageType === 'fire' && hasBuff('fire_immune')) return;
    if (damageType === 'poison' && hasBuff('poison_immune')) return;
    if (damageType === 'trap' && hasBuff('trap_immune')) return;

    if (player.heroId === 'paladin' && player.skillActive > 0) {
      player.energy = Math.min(player.maxEnergy, player.energy + rawAmount * 5);
      VFX.addFloatText(player.x, player.y - 24, `+${rawAmount * 5} EN`, '#60a5fa', false);
      return;
    }

    const amount = Math.max(1, rawAmount - (player.dmgReduce || 0));
    player.invuln = 0.72;
    player.shieldRegenDelay = 3.6;

    // Subtle physical knockback away from nearest threat so player immediately feels the impact
    if (world && enemies.length > 0) {
      let nearest = null, bestD = 260;
      for (const e of enemies) {
        if (!e || e.hp <= 0) continue;
        const d = dist(player.x, player.y, e.x, e.y);
        if (d < bestD) { bestD = d; nearest = e; }
      }
      if (nearest && bestD > 1) {
        const ka = Math.atan2(player.y - nearest.y, player.x - nearest.x);
        const kx = player.x + Math.cos(ka) * 11;
        const ky = player.y + Math.sin(ka) * 11;
        if (world.isWalkable(kx, player.y, player.r)) player.x = kx;
        if (world.isWalkable(player.x, ky, player.r)) player.y = ky;
      }
    }

    if (player.shield > 0) {
      if (player.shield >= amount) {
        player.shield -= amount;
        shieldHitFlash = 0.36;
        addShake(7.5, 0.18);
        AUDIO.play('hurt');
        VFX.spawnParticles(player.x, player.y, '#38bdf8', 14, 150);
        VFX.addShockwave(player.x, player.y, 38, '#38bdf8');
        VFX.addFloatText(player.x, player.y - 26, `-${amount} 盾`, '#38bdf8', true);
      } else {
        const overflow = amount - player.shield;
        player.shield = 0;
        shieldBreakFlash = 0.58;
        addShake(12, 0.28);
        hitstop = Math.max(hitstop, 0.055);
        AUDIO.play('shield_break');
        VFX.spawnParticles(player.x, player.y, '#7dd3fc', 24, 195);
        VFX.addShockwave(player.x, player.y, 62, '#38bdf8');
        VFX.addFloatText(player.x, player.y - 38, '護盾破裂!', '#38bdf8', true);
        if (!hasBuff('blue_shield')) {
          player.hp -= overflow;
          dmgFlash = 0.55;
          VFX.spawnParticles(player.x, player.y, '#ef4444', 18, 175);
          VFX.addFloatText(player.x, player.y - 22, `-${overflow} HP`, '#ff3b3b', true);
        } else {
          VFX.addFloatText(player.x, player.y - 22, '藍盾免傷!', '#38bdf8', true);
        }
      }
    } else {
      player.hp -= amount;
      dmgFlash = 0.58;
      hitstop = Math.max(hitstop, 0.065);
      addShake(13.5, 0.30);
      AUDIO.play('hurt');
      VFX.spawnParticles(player.x, player.y, '#ef4444', 22, 185);
      VFX.addShockwave(player.x, player.y, 46, '#ef4444');
      VFX.addFloatText(player.x, player.y - 26, `-${amount} HP`, '#ff2e4c', true);
    }

    if (player.hp <= 0) {
      player.hp = 0;
      endRun(false);
    }
    updateHUD();
  }

  function triggerExplosion(x, y, radius, dmg, target = 'enemies') {
    const resolved = resolveHazardTarget(target, true);
    const rad = radius * (resolved === 'enemies' && hasBuff('fire_immune') ? 1.25 : 1);
    explosionCountThisFrame++;
    if (explosionCountThisFrame <= 2) {
      AUDIO.play('explosion');
      addShake(9, 0.22);
      VFX.spawnParticles(x, y, '#fb923c', explosionCountThisFrame === 1 ? 18 : 8, 195);
      VFX.addShockwave(x, y, rad, '#f97316');
      if (explosionCountThisFrame === 1) VFX.addShockwave(x, y, rad * 0.62, '#fde047');
      if (typeof VFX.addDecal === 'function') VFX.addDecal(x, y, 'scorch', rad * 0.72);
    } else if (explosionCountThisFrame <= 4) {
      VFX.spawnParticles(x, y, '#fb923c', 5, 160);
    }
    if (resolved === 'enemies' || resolved === 'both') {
      for (const e of enemies.slice()) {
        if (!e || e.hp <= 0) continue;
        if (dist(x, y, e.x, e.y) <= rad + e.r) {
          const kbA = Math.atan2(e.y - y, e.x - x);
          damageEnemy(e, dmg, false, { burn: true }, kbA, 190);
        }
      }
    }
    if ((resolved === 'player' || resolved === 'both') && player && dist(x, y, player.x, player.y) <= rad + player.r) {
      damagePlayer(4, 'fire');
    }
    if (world && Array.isArray(world.obstacles)) {
      for (const o of world.obstacles) {
        if (!o || o.destroyed || !o.destructible) continue;
        if (circleRectHit(x, y, rad, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h)) {
          damageObstacle(o, dmg, o.x, o.y);
        }
      }
    }
  }

  // ============================================================
  // INTERACTABLES (LOBBY & DUNGEON)
  // ============================================================
  function autoOpenWoodChest(it) {
    if (!it || it.opened) return;
    it.opened = true;
    AUDIO.play('chest');
    VFX.spawnParticles(it.x, it.y, '#facc15', 20, 130);
    const coins = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < coins; k++) {
      pickups.push({ kind: 'coin', x: it.x + (Math.random() - 0.5) * 34, y: it.y + (Math.random() - 0.5) * 34, val: 3 });
    }
    const ens = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < ens; k++) {
      pickups.push({ kind: 'energy', x: it.x + (Math.random() - 0.5) * 34, y: it.y + (Math.random() - 0.5) * 34, val: 10 });
    }
    if (Math.random() < 0.55) {
      pickups.push({ kind: 'hp', x: it.x + (Math.random() - 0.5) * 16, y: it.y + 14, val: 2 });
    }
  }

  function findNearestInteractable() {
    if (!player || !world) return null;

    // Ground weapon pickups first
    for (const p of pickups) {
      if (p.kind === 'weapon' && dist(player.x, player.y, p.x, p.y) < 42) {
        return {
          kind: 'pickup_weapon', pickup: p, x: p.x, y: p.y,
          shortLabel: `拾取 ${p.weapon.name}`,
          label: `[F] 拾取【${p.weapon.name}】`
        };
      }
    }

    // Lobby hero spots
    if (world.isLobby && world.heroSpots) {
      for (const s of world.heroSpots) {
        if (s.id === player.heroId) continue;
        if (dist(player.x, player.y, s.x, s.y) < 44) {
          const h = DATA.HEROES.find(x => x.id === s.id);
          if (h) {
            return {
              kind: 'lobby_hero', hero: h, x: s.x, y: s.y,
              shortLabel: `切換 ${h.name}`,
              label: `[F] 切換 / 升級【${h.name}】`
            };
          }
        }
      }
    }

    // World interactables
    let best = null, bestD = 9999;
    for (const it of world.interactables) {
      if (it.opened || it.purchased || it.used || it.hired) continue;
      // Combat wood chests auto-open when walking near them
      if (gameState === 'PLAYING' && it.type === 'chest_wood') continue;
      const d = dist(player.x, player.y, it.x, it.y);
      const rad = (it.radius || 34) + 14;
      if (d < rad && d < bestD) {
        bestD = d;
        best = it;
      }
    }
    if (best) {
      const baseName = best.type === 'shop_item'
        ? (best.itemKind === 'weapon' && DATA.WEAPONS[best.weaponId] ? DATA.WEAPONS[best.weaponId].name : best.name)
        : (best.label || best.name || '互動');
      const shortBase = baseName.length > 14 ? baseName.split(' ')[0] : baseName;
      const costStr = best.cost ? ` ${best.cost}G` : '';
      return {
        kind: 'world_int', item: best, x: best.x, y: best.y,
        shortLabel: `${shortBase}${costStr}`,
        label: `[F] ${baseName}${costStr}`
      };
    }
    return null;
  }

  function executeInteract() {
    if (!player) return;
    const target = findNearestInteractable();
    if (!target) return;

    if (target.kind === 'pickup_weapon') {
      const idx = pickups.indexOf(target.pickup);
      if (idx >= 0) pickups.splice(idx, 1);
      giveWeaponToPlayer(target.pickup.weapon, target.pickup.x, target.pickup.y);
      AUDIO.play('coin');
      return;
    }

    if (target.kind === 'lobby_hero') {
      openHeroCardPopup(target.hero.id);
      return;
    }

    const it = target.item;
    if (it.type === 'lobby_gate') {
      AUDIO.play('portal');
      enterDungeonFromLobby();
    } else if (it.type === 'tv') {
      it.used = true;
      player.coins += 20;
      AUDIO.play('coin');
      showToast('觀看電視廣告獎勵：獲得 20 枚初始金幣！');
      updateHUD();
    } else if (it.type === 'safe') {
      it.used = true;
      player.coins += 25;
      AUDIO.play('coin');
      showToast('從大廳保險箱取出 25 枚初始金幣！');
      updateHUD();
    } else if (it.type === 'trash_can') {
      if (player.weapons[1]) {
        const dropped = player.weapons[player.weaponIdx];
        player.weapons.splice(player.weaponIdx, 1);
        player.weapons.push(null);
        player.weaponIdx = 0;
        showToast(`已丟棄【${dropped.name}】`);
        updateHUD();
      } else {
        showToast('只剩一把武器，無法丟棄！');
      }
    } else if (it.type === 'gasha') {
      if (saveData.gems < 50) { showToast('藍幣不足！(需要 50 藍幣)'); return; }
      saveData.gems -= 50; persistSave();
      AUDIO.play('chest');
      const roll = Math.random();
      if (roll < 0.5) {
        const gBiome = Math.random() < 0.25 ? 2 : 1;
        const w = cloneWeapon(pickWeightedWeapon(DATA.LOOT_POOLS[gBiome - 1], gBiome));
        giveWeaponToPlayer(w);
        showToast(`扭蛋出金！獲得【${w.name}】（帶入地牢！）`, 2.6);
      } else if (roll < 0.82) {
        player.coins += 35;
        showToast('扭蛋獲得 35 枚初始金幣！');
      } else {
        saveData.gems += 120; persistSave();
        showToast('歐皇降臨！獲得 120 藍幣！');
      }
      updateHUD();
    } else if (it.type === 'vending') {
      openDrinkModal();
    } else if (it.type === 'forge') {
      openHeroModal();
    } else if (it.type === 'pet_bed') {
      AUDIO.play('coin');
      VFX.addFloatText(pet.x, pet.y - 16, '喵~', '#f472b6', false);
      showToast('撸了小貓，牠開心地準備陪你下地牢！');
    } else if (it.type === 'chest_gold' || it.type === 'chest_wood' || it.type === 'chest_boss') {
      it.opened = true;
      AUDIO.play('chest');
      VFX.spawnParticles(it.x, it.y, '#facc15', 18, 120);
      if (world.isLobby) {
        const w = cloneWeapon(pickWeightedWeapon(DATA.LOOT_POOLS[0], 1));
        giveWeaponToPlayer(w);
        showToast(`起手寶箱獲得【${w.name}】，進地牢會直接保留！`, 2.6);
      } else if (it.type === 'chest_wood' && Math.random() < 0.45) {
        for (let k = 0; k < 4; k++) pickups.push({ kind: 'coin', x: it.x + (Math.random() - 0.5) * 30, y: it.y + (Math.random() - 0.5) * 30, val: 3 });
        for (let k = 0; k < 3; k++) pickups.push({ kind: 'energy', x: it.x + (Math.random() - 0.5) * 30, y: it.y + (Math.random() - 0.5) * 30, val: 10 });
        if (Math.random() < 0.5) pickups.push({ kind: 'hp', x: it.x, y: it.y + 16, val: 2 });
      } else {
        const tierBiome = Math.min(3, stage.biome + (it.type === 'chest_boss' ? 1 : 0));
        const pool = DATA.LOOT_POOLS[tierBiome - 1];
        const wId = it.weaponId || pickWeightedWeapon(pool, tierBiome);
        const w = cloneWeapon(wId);
        pickups.push({ kind: 'weapon', x: it.x, y: it.y + 22, weapon: w });
        showToast(`寶箱掉落【${w.name}】！靠近按 F 裝備`);
      }
    } else if (it.type === 'shop_item') {
      const price = it.cost || 15;
      if (player.coins < price) { showToast('金幣不足！'); return; }
      player.coins -= price;
      it.purchased = true;
      AUDIO.play('buy');
      if (it.itemKind === 'hp_potion') {
        player.hp = Math.min(player.maxHp, player.hp + (it.heal || 3));
        showToast('喝下生命藥水，回復生命！');
      } else if (it.itemKind === 'energy_potion') {
        player.energy = Math.min(player.maxEnergy, player.energy + (it.energy || 70));
        showToast('喝下能量藥水，回復能量！');
      } else if (it.itemKind === 'weapon') {
        const w = cloneWeapon(it.weaponId);
        giveWeaponToPlayer(w, it.x, it.y + 24);
        showToast(`購買並裝備了【${w.name}】！`);
      }
      updateHUD();
    } else if (it.type === 'statue') {
      const price = it.cost || 25;
      if (player.coins < price) { showToast('金幣不足！'); return; }
      player.coins -= price;
      it.used = true;
      player.statueBuff = it.statueId || (it.statue && it.statue.id) || 'berserker';
      AUDIO.play('skill');
      showToast(`獲得【${it.label}】祝福！施放技能時觸發效果`, 2.6);
      updateHUD();
    } else if (it.type === 'mercenary') {
      const price = it.cost || 24;
      if (player.coins < price) { showToast('金幣不足！'); return; }
      player.coins -= price;
      it.hired = true;
      AUDIO.play('buy');
      allies.push({ x: it.x, y: it.y, r: 10, hp: 60, maxHp: 60, facing: 1, walkPhase: 0, atkCd: 0, isSummon: false, life: 9999 });
      showToast('成功招募僱傭兵！他將與你並肩作戰！', 2.4);
      updateHUD();
    } else if (it.type === 'reforge') {
      const price = it.cost || 15;
      if (player.coins < price) { showToast('金幣不足！'); return; }
      player.coins -= price;
      it.used = true;
      const tierBiome = Math.min(3, stage.biome);
      const pool = DATA.LOOT_POOLS[tierBiome - 1];
      const newW = cloneWeapon(pickWeightedWeapon(pool, tierBiome));
      player.weapons[player.weaponIdx] = newW;
      AUDIO.play('chest');
      showToast(`重鑄成功！獲得全新武器【${newW.name}】！`, 2.5);
      updateHUD();
    } else if (it.type === 'portal') {
      AUDIO.play('portal');
      advanceStage();
    } else if (it.type === 'magic_stone') {
      AUDIO.play('chest');
      endRun(true);
    }
  }

  function pickWeightedWeapon(pool, biomeIdx) {
    const weightsByBiome = [
      { common: 45, uncommon: 38, rare: 15, epic: 2, legendary: 0, mythic: 0 },
      { common: 10, uncommon: 28, rare: 36, epic: 20, legendary: 6, mythic: 0 },
      { common: 0,  uncommon: 8,  rare: 26, epic: 34, legendary: 22, mythic: 10 }
    ];
    const bIdx = Math.max(0, Math.min(2, (biomeIdx || 1) - 1));
    const weights = weightsByBiome[bIdx];
    const list = Array.isArray(pool) && pool.length > 0 ? pool : DATA.LOOT_POOLS[bIdx];
    let totalW = 0;
    const entries = [];
    for (let i = 0; i < list.length; i++) {
      const id = list[i];
      const def = DATA.WEAPONS[id];
      const w = def ? (weights[def.rarity] !== undefined ? weights[def.rarity] : 10) : 10;
      if (w > 0) {
        totalW += w;
        entries.push({ id, w });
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
    return list[Math.floor(Math.random() * list.length)];
  }

  function getSafeWeaponDropPos(dropX, dropY) {
    if (world && world.isLobby && player && dropX === player.x && dropY === player.y) {
      const offsets = [[0, 18], [18, 0], [-18, 0], [0, -18]];
      for (const [ox, oy] of offsets) {
        const cx = dropX + ox;
        const cy = dropY + oy;
        if (world.isWalkable(cx, cy, 8)) return { x: cx, y: cy };
      }
    }
    return { x: dropX, y: dropY };
  }

  function showOverheadWeaponName(weapon) {
    if (!player || !weapon) return;
    player.weaponNameBanner = {
      name: weapon.name,
      color: DATA.RARITY_COLOR[weapon.rarity] || '#ffffff',
      timer: 1.5,
      maxTimer: 1.5
    };
  }

  function giveWeaponToPlayer(newWeapon, dropX = player.x, dropY = player.y) {
    if (!player.weapons[1]) {
      player.weapons[1] = newWeapon;
      player.weaponIdx = 1;
    } else {
      const dropped = player.weapons[player.weaponIdx];
      player.weapons[player.weaponIdx] = newWeapon;
      if (dropped) {
        const pos = getSafeWeaponDropPos(dropX, dropY);
        pickups.push({ kind: 'weapon', x: pos.x, y: pos.y, weapon: dropped });
      }
    }
    showOverheadWeaponName(newWeapon);
    updateHUD();
  }

  function switchLobbyHero(heroId) {
    saveData.selectedHero = heroId;
    persistSave();
    if (gameState === 'LOBBY' && player) {
      const ox = player.x, oy = player.y, oldCoins = player.coins, oldDrinks = player.drinks;
      player = createPlayer(heroId);
      player.x = ox; player.y = oy; player.coins = oldCoins;
      // Re-apply lobby drinks
      for (const dr of oldDrinks) applyDrinkEffect(dr, false);
      updateHUD();
    }
  }

  function applyDrinkEffect(drink, toast = true) {
    player.drinks.push(drink);
    if (drink.effect.maxHp) { player.maxHp += drink.effect.maxHp; player.hp += drink.effect.maxHp; }
    if (drink.effect.dmgReduce) player.dmgReduce += drink.effect.dmgReduce;
    if (drink.effect.fireRate) player.fireRateBonus += drink.effect.fireRate;
    if (drink.effect.crit) player.crit += drink.effect.crit;
    if (toast) showToast(`喝下【${drink.name}】：${drink.desc}！`, 2.2);
    updateHUD();
  }

  function advanceStage() {
    if (stage.biome === 3 && stage.level === 5) {
      stage.biome = 3;
      stage.level = 6;
      loadStage(3, 6);
      return;
    }
    const showBuff = (
      (stage.biome === 1 && (stage.level === 1 || stage.level === 3 || stage.level === 5)) ||
      (stage.biome === 2 && (stage.level === 2 || stage.level === 5)) ||
      (stage.biome === 3 && stage.level === 2)
    );
    let nb = stage.biome, nl = stage.level + 1;
    if (nl > 5) { nb++; nl = 1; }
    if (nb > 3) { endRun(true); return; }
    const go = () => loadStage(nb, nl);
    if (showBuff) openBuffModal(go); else go();
  }

  function finalizeRunRewards(victory, gemsAmount) {
    if (runStats.gemsSettled) return;
    const rawAmt = (gemsAmount !== undefined) ? gemsAmount : runStats.pendingEndGems;
    const payout = Math.max(0, Math.round(rawAmt || 0));
    saveData.gems += payout;
    if (victory) saveData.clears = (saveData.clears || 0) + 1;
    const curRank = stage.biome * 10 + stage.level;
    const [bB, bL] = String(saveData.bestStage || '1-1').split('-').map(Number);
    if (curRank > ((bB || 1) * 10 + (bL || 1))) {
      saveData.bestStage = `${stage.biome}-${stage.level}`;
    }
    runStats.pendingEndGems = 0;
    runStats.gemsSettled = true;
    persistSave();
    updateHUD();
  }

  function endRun(victory) {
    gameState = victory ? 'VICTORY' : 'GAMEOVER';
    AUDIO.setTrack('none');
    for (const k in keys) keys[k] = false;
    mouse.down = false;
    touchFire = false;

    const sec = Math.max(1, Math.floor((performance.now() - runStats.startTime) / 1000));
    const m = Math.floor(sec / 60), s = sec % 60;
    const earnedGems = Math.round(
      runStats.kills * 2 +
      runStats.roomsCleared * 15 +
      runStats.bossesDefeated * 150 +
      (victory ? 350 : 0) +
      Math.floor((player ? player.coins : 0) * 0.5)
    );

    const canOfferRevive = !victory && !runStats.revived;
    if (canOfferRevive) {
      runStats.pendingEndGems = earnedGems;
      runStats.gemsSettled = false;
    } else {
      finalizeRunRewards(victory, earnedGems);
    }

    if (dom.endPanel) {
      dom.endPanel.classList.toggle('is-victory', victory);
      dom.endPanel.classList.toggle('is-defeat', !victory);
    }
    if (dom.endKicker) {
      dom.endKicker.textContent = victory ? 'VICTORY · 魔法石奪回' : 'DEFEAT · 冒險中止';
    }
    dom.endTitle.innerHTML = victory
      ? `${UI_ICONS.svg('trophy', 36)}<span>通關成功！</span>`
      : `${UI_ICONS.svg('skull', 36)}<span>冒險倒下</span>`;
    const stageName = (stage.biome === 3 && stage.level === 6)
      ? '3-6 魔法石聖殿'
      : `${stage.biome}-${stage.level} ${world && world.biome ? world.biome.name : ''}`;
    dom.endSub.textContent = victory
      ? `你以【${player.def.name}】征服了全部地牢！`
      : `止步於 ${stageName}`;

    const gemNote = canOfferRevive ? '返回客廳領取' : '已入帳';
    dom.endStats.innerHTML = `
      <div class="end-kpi">
        <span class="end-kpi-label">抵達關卡</span>
        <span class="end-kpi-val">${stage.biome}-${stage.level}</span>
        <span class="end-kpi-note">${world && world.biome ? world.biome.name : ''}</span>
      </div>
      <div class="end-kpi">
        <span class="end-kpi-label">擊敗敵人</span>
        <span class="end-kpi-val">${runStats.kills}</span>
        <span class="end-kpi-note">領主 ${runStats.bossesDefeated} 隻</span>
      </div>
      <div class="end-kpi">
        <span class="end-kpi-label">本局藍幣</span>
        <span class="end-kpi-val is-gems">+${earnedGems} ${UI_ICONS.svg('gem', 20)}</span>
        <span class="end-kpi-note">${gemNote}</span>
      </div>
    `;

    if (dom.endMeta) {
      dom.endMeta.innerHTML = `
        <span>英雄 <strong>${UI_ICONS.svg(player.def.icon, 16)} ${player.def.name}</strong></span>
        <span>耗時 <strong>${m}分 ${s}秒</strong></span>
      `;
    }

    if (victory) {
      if (dom.endWalletBar) dom.endWalletBar.style.display = 'none';
      if (dom.btnEndRevive) dom.btnEndRevive.style.display = 'none';
    } else {
      if (dom.endWalletBar) dom.endWalletBar.style.display = 'flex';
      if (dom.endWalletVal) dom.endWalletVal.innerHTML = `${saveData.gems} ${UI_ICONS.svg('gem', 16)}`;
      if (dom.btnEndRevive) {
        dom.btnEndRevive.style.display = 'inline-flex';
        const mainSpan = dom.btnEndRevive.querySelector('.btn-end-main');
        if (runStats.revived) {
          dom.btnEndRevive.disabled = true;
          if (mainSpan) mainSpan.innerHTML = `${UI_ICONS.svg('revive', 20)}本局已復活過`;
          if (dom.btnEndReviveSub) dom.btnEndReviveSub.textContent = '每局僅限復活 1 次';
        } else if (saveData.gems < REVIVE_COST) {
          dom.btnEndRevive.disabled = true;
          if (mainSpan) mainSpan.innerHTML = `${UI_ICONS.svg('revive', 20)}寶石復活`;
          if (dom.btnEndReviveSub) dom.btnEndReviveSub.innerHTML = `藍幣不足（差 ${REVIVE_COST - saveData.gems} ${UI_ICONS.svg('gem', 12)}）`;
        } else {
          dom.btnEndRevive.disabled = false;
          if (mainSpan) mainSpan.innerHTML = `${UI_ICONS.svg('revive', 20)}寶石復活`;
          if (dom.btnEndReviveSub) dom.btnEndReviveSub.innerHTML = `消耗 ${REVIVE_COST} ${UI_ICONS.svg('gem', 12)}（本局限 1 次）`;
        }
      }
    }

    dom.endModal.classList.add('open');
    syncCanvasCursor();
  }

  function revivePlayerWithGems() {
    if (gameState !== 'GAMEOVER' || !player) return;
    if (runStats.revived) { showToast('本局已使用過復活！'); return; }
    if (saveData.gems < REVIVE_COST) { showToast(`藍幣不足！（需要 ${REVIVE_COST} 藍幣）`); return; }

    saveData.gems -= REVIVE_COST;
    runStats.revived = true;
    runStats.pendingEndGems = 0;
    runStats.gemsSettled = false;
    persistSave();

    player.hp = player.maxHp;
    player.shield = player.maxShield;
    player.energy = Math.max(player.energy, Math.ceil(player.maxEnergy * 0.6));
    player.invuln = 2.5;
    player.shieldRegenDelay = 0;
    player.freeze = 0;
    player.poison = 0;
    dmgFlash = 0;
    shieldHitFlash = 0;
    shieldBreakFlash = 0;
    hitstop = 0;

    bullets = bullets.filter(b => b.fromPlayer);
    hazardPools = hazardPools.filter(h => h.fromPlayer);

    for (const e of enemies) {
      if (!e || e.hp <= 0) continue;
      const d = dist(player.x, player.y, e.x, e.y);
      if (d < 130 && d > 1) {
        const ang = Math.atan2(e.y - player.y, e.x - player.x);
        const nx = e.x + Math.cos(ang) * 44;
        const ny = e.y + Math.sin(ang) * 44;
        if (world && world.isWalkable(nx, e.y, e.r)) e.x = nx;
        if (world && world.isWalkable(e.x, ny, e.r)) e.y = ny;
      }
    }

    VFX.addShockwave(player.x, player.y, 175, '#fde047');
    VFX.addShockwave(player.x, player.y, 115, '#38bdf8');
    VFX.spawnParticles(player.x, player.y, '#fde047', 28, 220);
    VFX.addFloatText(player.x, player.y - 34, '寶石復活！', '#fde047', true);
    addShake(10, 0.25);
    AUDIO.play('chest');
    AUDIO.play('shield_regen');
    showToast(`消耗 ${REVIVE_COST} 藍幣復活！狀態全滿並獲得無敵護佑`, 2.6);

    dom.endModal.classList.remove('open');
    gameState = 'PLAYING';
    const hasAliveBoss = enemies.some(e => e && e.isBoss && e.hp > 0);
    AUDIO.setTrack(hasAliveBoss ? 'boss' : 'dungeon');
    updateHUD();
    syncCanvasCursor();
  }

  // ============================================================
  // MODALS: HERO, DRINKS, BUFFS
  // ============================================================
  function openHeroModal() {
    const isMidRun = (gameState === 'PLAYING' || (gameState === 'PAUSED' && pauseReturnState === 'PLAYING'));
    const titleEl = dom.heroModal ? dom.heroModal.querySelector('.modal-title') : null;
    const subEl = dom.heroModal ? dom.heroModal.querySelector('.modal-sub') : null;
    const btnEnter = document.getElementById('btn-hero-enter');
    const btnUpgrade = document.getElementById('btn-upgrade-hero');
    const btnClose = document.getElementById('btn-close-hero');
    if (isMidRun) {
      if (titleEl) titleEl.innerHTML = `${UI_ICONS.svg('hero', 24)}當前英雄與技能圖鑑`;
      if (subEl) subEl.textContent = '地牢戰鬥中僅供檢視角色與技能說明（返回客廳後可切換或強化）';
      if (btnEnter) btnEnter.style.display = 'none';
      if (btnUpgrade) btnUpgrade.style.display = 'none';
      if (btnClose) btnClose.textContent = '返回暫停選單';
    } else {
      if (titleEl) titleEl.innerHTML = `${UI_ICONS.svg('hero', 24)}英雄選擇與鍛造強化`;
      if (subEl) subEl.innerHTML = `點擊切換出戰英雄，消耗藍幣 ${UI_ICONS.svg('gem', 14)} 永久強化生命、護盾、能量與冷卻`;
      if (btnEnter) btnEnter.style.display = '';
      if (btnUpgrade) btnUpgrade.style.display = '';
      if (btnClose) btnClose.textContent = '返回客廳';
    }
    renderHeroGrid(isMidRun);
    dom.heroModal.classList.add('open');
    syncCanvasCursor();
  }

  function renderHeroGrid(readOnly = false) {
    dom.heroGrid.innerHTML = '';
    const activeId = (readOnly && player) ? player.heroId : saveData.selectedHero;
    for (const h of DATA.HEROES) {
      const upg = getHeroUpgrade(h.id);
      const maxHp = h.hp + Math.floor((upg + 1) / 2);
      const maxSh = h.shield + Math.floor(upg / 2);
      const card = document.createElement('div');
      card.className = 'hero-card' + (activeId === h.id ? ' selected' : '');
      if (readOnly) card.style.cursor = 'default';
      card.innerHTML = `
        <div class="h-head">
          <span class="h-name">${UI_ICONS.svg(h.icon, 20)}${h.name}${activeId === h.id && readOnly ? ' <span style="font-size:11px;color:#4ade80">(出戰中)</span>' : ''}</span>
          <span class="h-lv">Lv.${upg + 1}</span>
        </div>
        <div style="font-size:11px;color:#94a3b8;margin-bottom:6px">${DATA.WEAPONS[h.starterWeapon].name}</div>
        <div class="h-stats"><span class="h-stat-item">${UI_ICONS.svg('hp', 12)}${maxHp}</span><span class="h-stat-item">${UI_ICONS.svg('shield', 12)}${maxSh}</span><span class="h-stat-item">${UI_ICONS.svg('energy', 12)}${h.energy + upg * 20}</span><span class="h-stat-item">${UI_ICONS.svg('crit', 12)}${h.crit}%</span></div>
        <div class="h-skill"><b>${h.skillName}</b>：${h.skillDesc}</div>
      `;
      if (!readOnly) {
        card.addEventListener('click', () => {
          switchLobbyHero(h.id);
          renderHeroGrid(false);
        });
      }
      dom.heroGrid.appendChild(card);
    }
    const cur = getHeroUpgrade(saveData.selectedHero);
    const cost = 150 + cur * 100;
    const btnUpg = document.getElementById('btn-upgrade-hero');
    if (btnUpg) btnUpg.innerHTML = cur >= 5 ? `${UI_ICONS.svg('star', 16)}當前英雄已滿級` : `${UI_ICONS.svg('upgrade', 16)}升級當前英雄 (${UI_ICONS.svg('gem', 14)} ${cost})`;
  }

  function openDrinkModal() {
    dom.drinkGrid.innerHTML = '';
    for (const dr of DATA.DRINKS) {
      const owned = player.drinks.some(x => x.id === dr.id);
      const card = document.createElement('div');
      card.className = 'drink-card' + (owned ? ' owned' : '');
      card.innerHTML = `
        <div class="d-icon">${UI_ICONS.svg(dr.icon, 28)}</div>
        <div class="d-name">${dr.name}</div>
        <div class="d-desc">${dr.desc}</div>
        <div class="d-price" style="color:${owned ? '#4ade80' : '#fef08a'}">${owned ? '已飲用' : `${UI_ICONS.svg('coin', 14)}${dr.price} 金幣`}</div>
      `;
      card.addEventListener('click', () => {
        if (owned) return;
        if (player.coins < dr.price) { showToast('金幣不足！可先領電視或保險箱金幣'); return; }
        player.coins -= dr.price;
        AUDIO.play('buy');
        applyDrinkEffect(dr, true);
        openDrinkModal();
      });
      dom.drinkGrid.appendChild(card);
    }
    dom.drinkModal.classList.add('open');
  }

  let pendingBuffCb = null;
  function openBuffModal(cb) {
    gameState = 'BUFF_SELECT';
    pendingBuffCb = cb;
    const avail = DATA.BUFFS.filter(b => !player.buffs.includes(b.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    dom.buffGrid.innerHTML = '';
    for (const b of avail) {
      const card = document.createElement('div');
      card.className = 'buff-card';
      card.innerHTML = `<div class="buff-badge-ring"><span class="buff-icon">${UI_ICONS.svg(b.icon, 36)}</span></div><div class="buff-name">${b.name}</div><div class="buff-desc">${b.desc}</div><div class="buff-pick-tag">▸ 選擇此天賦</div>`;
      card.addEventListener('click', () => {
        player.buffs.push(b.id);
        if (b.id === 'max_hp') { player.maxHp += 4; player.hp += 4; }
        AUDIO.play('chest');
        dom.buffModal.classList.remove('open');
        updateHUD();
        const fn = pendingBuffCb; pendingBuffCb = null;
        if (fn) fn();
      });
      dom.buffGrid.appendChild(card);
    }
    dom.buffModal.classList.add('open');
  }

  // ============================================================
  // MAIN UPDATE LOOP
  // ============================================================
  function getMoveInput() {
    let dx = 0, dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (joy.active) { dx += joy.dx; dy += joy.dy; }
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    return { x: dx, y: dy };
  }

  function update(dt) {
    globalTime += dt;
    explosionCountThisFrame = 0;
    minimapTimer += dt;
    if (critHitstopCd > 0) critHitstopCd = Math.max(0, critHitstopCd - dt);
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) dom.toast.classList.remove('show'); }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (hitstop > 0) { hitstop -= dt; return; }
    if (gameState !== 'LOBBY' && gameState !== 'PLAYING') return;

    // Lobby unselected state: center camera on compact 20x13 Living Room & handle hero hover
    if (gameState === 'LOBBY' && !lobbySelected) {
      if (world) {
        cam.x = world.width / 2;
        cam.y = world.height / 2;
        mouse.worldX = cam.x + (mouse.x - canvas.width / 2) / cam.zoom;
        mouse.worldY = cam.y + (mouse.y - canvas.height / 2) / cam.zoom;
        hoveredHeroId = findHeroSpotAt(mouse.worldX, mouse.worldY);
        syncCanvasCursor();
      }
      if (pet) {
        pet.walkPhase += dt * 4;
      }
      VFX.update(dt);
      dom.interactBtn.style.display = 'none';
      return;
    }

    if (!player) return;

    if (gameState === 'LOBBY' && world) {
      mouse.worldX = cam.x + (mouse.x - canvas.width / 2) / cam.zoom;
      mouse.worldY = cam.y + (mouse.y - canvas.height / 2) / cam.zoom;
      hoveredHeroId = findHeroSpotAt(mouse.worldX, mouse.worldY);
    } else {
      hoveredHeroId = null;
    }
    syncCanvasCursor();

    if (player.invuln > 0) player.invuln -= dt;
    if (player.fireTimer > 0) player.fireTimer -= dt;
    if (player.skillCd > 0) player.skillCd = Math.max(0, player.skillCd - dt);
    if (player.skillActive > 0) player.skillActive = Math.max(0, player.skillActive - dt);
    if (player.rogueCritBuff > 0) player.rogueCritBuff -= dt;
    if (player.berserkBuff > 0) player.berserkBuff -= dt;
    if (player.freeze > 0) player.freeze = Math.max(0, player.freeze - dt);
    if (player.poison > 0) player.poison = Math.max(0, player.poison - dt);
    if (player.swingTimer > 0) player.swingTimer = Math.max(0, player.swingTimer - dt);
    if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 36);
    if (player.weaponNameBanner && player.weaponNameBanner.timer > 0) {
      player.weaponNameBanner.timer = Math.max(0, player.weaponNameBanner.timer - dt);
    }
    if (mouse.movedRecently > 0) mouse.movedRecently = Math.max(0, mouse.movedRecently - dt);
    if (muzzleFlash.timer > 0) muzzleFlash.timer = Math.max(0, muzzleFlash.timer - dt);
    if (muzzleFlashDual.timer > 0) muzzleFlashDual.timer = Math.max(0, muzzleFlashDual.timer - dt);
    if (dmgFlash > 0) dmgFlash = Math.max(0, dmgFlash - dt);
    if (shieldHitFlash > 0) shieldHitFlash = Math.max(0, shieldHitFlash - dt);
    if (shieldBreakFlash > 0) shieldBreakFlash = Math.max(0, shieldBreakFlash - dt);

    // Keep mouse world coords synced every frame so moving/zooming never drifts aim
    const zoomNow = cam.zoom || 1;
    mouse.worldX = cam.x + (mouse.x - canvas.width * 0.5) / zoomNow;
    mouse.worldY = cam.y + (mouse.y - canvas.height * 0.5) / zoomNow;

    // Shield regen
    if (player.shield < player.maxShield) {
      if (player.shieldRegenDelay > 0) player.shieldRegenDelay -= dt;
      else {
        player.shieldRegenTick += dt;
        if (player.shieldRegenTick >= 0.85) {
          player.shieldRegenTick = 0;
          player.shield = Math.min(player.maxShield, player.shield + 1);
          AUDIO.play('shield_regen');
          VFX.spawnParticles(player.x, player.y, '#94a3b8', 5, 70);
          updateHUD();
        }
      }
    }

    // Player movement with freeze lockout, poison slow & smooth tilemap collision
    const isFrozen = player.freeze > 0;
    let mv = isFrozen ? { x: 0, y: 0 } : getMoveInput();
    let spd = player.speed * (player.poison > 0 && !hasBuff('poison_immune') ? 0.65 : 1);
    if (!isFrozen && player.heroId === 'rogue' && player.skillActive > 0) {
      mv = player.skillRollDir; spd = 470;
      if (Math.random() < 0.5) VFX.addAfterimage(player.x, player.y, player.heroId, player.facing);
    } else if (!isFrozen && player.heroId === 'assassin' && player.skillActive > 0) {
      spd = 390;
      if (Math.random() < 0.45) VFX.addAfterimage(player.x, player.y, player.heroId, player.facing);
    }

    if (mv.x !== 0 || mv.y !== 0) {
      player.walkPhase += dt * 11;
      const stepX = mv.x * spd * dt;
      const stepY = mv.y * spd * dt;
      const nx = player.x + stepX;
      const ny = player.y + stepY;
      const nudgeProbe = 9;
      const nudgeSpeed = Math.min(spd * 0.72 * dt, 3.2);

      if (mv.x !== 0) {
        if (world.isWalkable(nx, player.y, player.r)) {
          player.x = nx;
        } else {
          // Smooth perpendicular corner-sliding around doorways & pillars
          const upClear = world.isWalkable(nx, player.y - nudgeProbe, player.r);
          const downClear = world.isWalkable(nx, player.y + nudgeProbe, player.r);
          if (upClear && !downClear && world.isWalkable(player.x, player.y - nudgeSpeed, player.r)) {
            player.y -= nudgeSpeed;
          } else if (downClear && !upClear && world.isWalkable(player.x, player.y + nudgeSpeed, player.r)) {
            player.y += nudgeSpeed;
          }
        }
      }

      if (mv.y !== 0) {
        if (world.isWalkable(player.x, ny, player.r)) {
          player.y = ny;
        } else {
          const leftClear = world.isWalkable(player.x - nudgeProbe, ny, player.r);
          const rightClear = world.isWalkable(player.x + nudgeProbe, ny, player.r);
          if (leftClear && !rightClear && world.isWalkable(player.x - nudgeSpeed, player.y, player.r)) {
            player.x -= nudgeSpeed;
          } else if (rightClear && !leftClear && world.isWalkable(player.x + nudgeSpeed, player.y, player.r)) {
            player.x += nudgeSpeed;
          }
        }
      }
    }

    // Aiming (Smart auto-aim with LOS + activeRoom preference, or crisp mouse aim)
    lockedEnemy = null;
    if (autoAim && enemies.length > 0 && (mouse.movedRecently <= 0 || keys['KeyJ'] || touchFire)) {
      let bestScore = Infinity;
      const maxDist = 400;
      for (const e of enemies) {
        if (!e || e.hp <= 0) continue;
        const d = dist(player.x, player.y, e.x, e.y);
        if (d > maxDist) continue;
        const inRoom = activeRoom && e.roomId === activeRoom.id;
        const los = hasLineOfSight(player.x, player.y, e.x, e.y);
        let score = d;
        if (!los) score += 260;
        if (activeRoom && !inRoom) score += 160;
        if (score < bestScore) { bestScore = score; lockedEnemy = e; }
      }
    }
    if (lockedEnemy) {
      player.aimAngle = Math.atan2(lockedEnemy.y - player.y, lockedEnemy.x - player.x);
    } else if (mouse.movedRecently > 0) {
      player.aimAngle = Math.atan2(mouse.worldY - player.y, mouse.worldX - player.x);
    } else if (mv.x !== 0 || mv.y !== 0) {
      player.aimAngle = Math.atan2(mv.y, mv.x);
    }
    player.facing = Math.cos(player.aimAngle) >= 0 ? 1 : -1;

    // Firing (locked while frozen)
    const wantFire = !isFrozen && (mouse.down || keys['KeyJ'] || touchFire);
    if (wantFire && player.fireTimer <= 0) {
      const w = player.weapons[player.weaponIdx];
      if (w) {
        fireWeapon(w, false);
        if (player.heroId === 'knight' && player.skillActive > 0) fireWeapon(w, true);
        const rateMult = 1 / (1 + (player.fireRateBonus || 0) + (hasBuff('fast_fire') ? 0.14 : 0));
        player.fireTimer = w.rate * rateMult;
        updateHUD();
      }
    }

    // Assassin dash slash (enemies + destructible obstacles)
    if (player.heroId === 'assassin' && player.skillActive > 0) {
      for (const e of enemies.slice()) {
        if (dist(player.x, player.y, e.x, e.y) < player.r + e.r + 24) {
          if (!e._dashHit || performance.now() - e._dashHit > 300) {
            e._dashHit = performance.now();
            VFX.addSlash(player.x, player.y, player.aimAngle, 62, 2.6, '#f43f5e');
            damageEnemy(e, 18 + stage.biome * 5, true, null, player.aimAngle, 200);
          }
        }
      }
      if (world && Array.isArray(world.obstacles)) {
        if (!player.dashHitObs) player.dashHitObs = new Set();
        for (const o of world.obstacles) {
          if (!o || o.destroyed || !o.destructible || player.dashHitObs.has(o)) continue;
          const ox = o.x - o.w / 2;
          const oy = o.y - o.h / 2;
          if (circleRectHit(player.x, player.y, player.r + 28, ox, oy, o.w, o.h)) {
            player.dashHitObs.add(o);
            damageObstacle(o, 18 + stage.biome * 5, o.x, o.y);
          }
        }
      }
    }

    // Lobby gate requires manual F / Space interact (handled via executeInteract)

    // Dungeon room detection, spikes, enemies
    if (gameState === 'PLAYING') {
      const r = world.getRoomAt(player.x, player.y);
      if (r) {
        activeRoom = r;
        r.visited = true;
        // Trigger encounter once player steps cleanly inside room bounds
        const inside = player.x > r.x + 28 && player.x < r.x + r.w - 28 && player.y > r.y + 28 && player.y < r.y + r.h - 28;
        if (inside && !r.cleared && !r.locked) {
          startRoomEncounter(r);
        }
      }
      // Auto-open combat reward wood chests when walking within 36px
      for (const it of world.interactables) {
        if (it.type === 'chest_wood' && !it.opened && dist(player.x, player.y, it.x, it.y) < 36) {
          autoOpenWoodChest(it);
        }
      }
      updateSpikes(dt);
      updateSpawnTelegraphs(dt);
      updateEnemies(dt);
      updateHazardPools(dt);
    }

    updatePetAndAllies(dt);
    updateBullets(dt);
    updatePickups(dt);
    VFX.update(dt);

    // Smooth camera follow (dead-zone edge pan in Lobby so center stays calm while top/side edges gain breathing room)
    const camFollow = 1 - Math.exp(-10 * dt);
    if (gameState === 'LOBBY' && world && world.isLobby) {
      const cx = world.width * 0.5;
      const cy = world.height * 0.5;
      const dx = player.x - cx;
      const dy = player.y - cy;
      const deadX = 115;
      const deadY = 64;
      const overX = Math.abs(dx) > deadX ? Math.sign(dx) * (Math.abs(dx) - deadX) : 0;
      const overY = Math.abs(dy) > deadY ? Math.sign(dy) * (Math.abs(dy) - deadY) : 0;
      const targetX = cx + clamp(overX * 0.85, -90, 90);
      const targetY = cy + clamp(overY * 0.95, -76, 56);
      const lobbyFollow = 1 - Math.exp(-7 * dt);
      cam.x += (targetX - cam.x) * lobbyFollow;
      cam.y += (targetY - cam.y) * lobbyFollow;
    } else {
      const lookDist = gameState === 'PLAYING' ? Math.min(22, dist(player.x, player.y, mouse.worldX, mouse.worldY) * 0.1) : 0;
      const targetCamX = player.x + Math.cos(player.aimAngle) * lookDist;
      const targetCamY = player.y + Math.sin(player.aimAngle) * lookDist;
      cam.x += (targetCamX - cam.x) * camFollow;
      cam.y += (targetCamY - cam.y) * camFollow;
    }
    if (shakeTime > 0 && shakeMag > 0.05) {
      shakeX = (Math.random() * 2 - 1) * shakeMag;
      shakeY = (Math.random() * 2 - 1) * shakeMag;
      shakeMag *= Math.exp(-10 * dt);
    } else {
      shakeX = 0; shakeY = 0; shakeMag = 0;
    }

    activeInteractable = findNearestInteractable();
    // Never show #interact-prompt on desktop; only show minimal touch fallback when touch UI active
    if (activeInteractable && dom.touchWrap && dom.touchWrap.classList.contains('active')) {
      dom.interactBtn.style.display = 'flex';
      dom.interactBtn.textContent = activeInteractable.label;
    } else {
      dom.interactBtn.style.display = 'none';
    }

    const cdRatio = player.skillCd / Math.max(0.1, player.skillMaxCd);
    dom.skillCdOv.style.height = `${Math.min(100, cdRatio * 100)}%`;
    dom.skillSub.textContent = player.skillCd > 0 ? `${player.skillCd.toFixed(1)}s` : (player.skillActive > 0 ? '發動中' : 'E / 右鍵');
  }

  function updateSpikes(dt) {
    if (!world.spikes) return;
    const up = Math.sin(globalTime * 2.2) > 0.25;
    for (const sp of world.spikes) {
      sp.up = up;
      if (up && dist(player.x, player.y, sp.x, sp.y) < 16) {
        damagePlayer(1, 'trap');
      }
    }
  }

  function updatePetAndAllies(dt) {
    if (pet) {
      if (pet.napping) {
        pet.napTimer -= dt;
        if (pet.napTimer <= 0) { pet.napping = false; pet.hp = pet.maxHp; }
      } else {
        pet.atkCd = Math.max(0, pet.atkCd - dt);
        let target = null, bestD = 200;
        for (const e of enemies) {
          const d = dist(pet.x, pet.y, e.x, e.y);
          if (d < bestD) { bestD = d; target = e; }
        }
        const gx = target ? target.x : player.x - player.facing * 26;
        const gy = target ? target.y : player.y + 12;
        const d = dist(pet.x, pet.y, gx, gy);
        if (d > 16) {
          const a = Math.atan2(gy - pet.y, gx - pet.x);
          pet.x += Math.cos(a) * 185 * dt;
          pet.y += Math.sin(a) * 185 * dt;
          pet.facing = Math.cos(a) >= 0 ? 1 : -1;
          pet.walkPhase += dt * 12;
        }
        if (target && d < target.r + 14 && pet.atkCd <= 0) {
          pet.atkCd = 0.9;
          damageEnemy(target, 4 + stage.biome, false, null);
        }
      }
    }
    for (let i = allies.length - 1; i >= 0; i--) {
      const al = allies[i];
      if (al.isSummon) { al.life -= dt; if (al.life <= 0) { allies.splice(i, 1); continue; } }
      al.atkCd = Math.max(0, al.atkCd - dt);
      let target = null, bestD = 260;
      for (const e of enemies) {
        const d = dist(al.x, al.y, e.x, e.y);
        if (d < bestD) { bestD = d; target = e; }
      }
      const gx = target && bestD > 110 ? target.x : player.x + 28;
      const gy = target && bestD > 110 ? target.y : player.y - 16;
      const d = dist(al.x, al.y, gx, gy);
      if (d > 24) {
        const a = Math.atan2(gy - al.y, gx - al.x);
        const nx = al.x + Math.cos(a) * 170 * dt;
        const ny = al.y + Math.sin(a) * 170 * dt;
        if (world.isWalkable(nx, al.y, 10)) al.x = nx;
        if (world.isWalkable(al.x, ny, 10)) al.y = ny;
        al.facing = Math.cos(a) >= 0 ? 1 : -1;
        al.walkPhase += dt * 10;
      }
      if (target && al.atkCd <= 0) {
        al.atkCd = 0.75;
        const a = Math.atan2(target.y - al.y, target.x - al.x);
        bullets.push({ fromPlayer: true, x: al.x, y: al.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, r: 4, dmg: 5 + stage.biome, crit: false, color: '#fde047', life: 1.2, bounces: 0, hitIds: new Set() });
      }
    }
  }

  function updateSpawnTelegraphs(dt) {
    for (let i = spawnTelegraphs.length - 1; i >= 0; i--) {
      const t = spawnTelegraphs[i];
      t.timer -= dt;
      if (t.timer <= 0) {
        const def = DATA.ENEMY_DEFS[t.eType] || DATA.ENEMY_DEFS.goblin_gun;
        const mult = (t.isElite ? 1.85 : 1) * (1 + (stage.level - 1) * 0.08);
        enemies.push({
          isBoss: false, isElite: t.isElite, enemyType: t.eType, name: def.name, ai: def.ai,
          x: t.x, y: t.y, r: def.r * (t.isElite ? 1.22 : 1),
          hp: Math.round(def.hp * mult), maxHp: Math.round(def.hp * mult),
          speed: def.speed, dmg: def.dmg + (t.isElite ? 1 : 0),
          color: def.color, fireCd: (def.fireCd || 1.8) * (0.85 + Math.random() * 0.35),
          bSpeed: def.bSpeed || 240, bColor: def.bColor || '#f97316',
          timer: 0.6 + Math.random() * 0.7, vx: 0, vy: 0, moveTimer: 0,
          facing: 1, animPhase: 0, flash: 0, freeze: 0, burn: 0, poison: 0, stun: 0,
          roomId: t.roomId
        });
        VFX.spawnParticles(t.x, t.y, '#ef4444', 8, 90);
        spawnTelegraphs.splice(i, 1);
      }
    }
  }

  function updateEnemies(dt) {
    for (const e of enemies.slice()) {
      e.animPhase += dt * 7;
      if (e.flash > 0) e.flash -= dt;
      if (e.freeze > 0) { e.freeze -= dt; continue; }
      if (e.stun > 0) { e.stun -= dt; continue; }
      if (e.burn > 0) { e.burn -= dt; if (Math.random() < dt * 2.5) damageEnemy(e, 2, false, null); }
      if (e.poison > 0) { e.poison -= dt; if (Math.random() < dt * 2.5) damageEnemy(e, hasBuff('poison_immune') ? 4 : 2, false, null); }
      if (e.hp <= 0) continue;

      // Smooth knockback decay
      if (e.kbx || e.kby) {
        const nx = e.x + e.kbx * dt;
        const ny = e.y + e.kby * dt;
        if (world.isWalkable(nx, e.y, e.r)) e.x = nx; else e.kbx = 0;
        if (world.isWalkable(e.x, ny, e.r)) e.y = ny; else e.kby = 0;
        const damp = Math.exp(-12 * dt);
        e.kbx *= damp; e.kby *= damp;
        if (Math.abs(e.kbx) < 1) e.kbx = 0;
        if (Math.abs(e.kby) < 1) e.kby = 0;
      }

      const toP = Math.atan2(player.y - e.y, player.x - e.x);
      const dToP = dist(e.x, e.y, player.x, player.y);
      e.facing = Math.cos(toP) >= 0 ? 1 : -1;

      if (e.isBoss) updateBossAI(e, dt, toP, dToP);
      else updateNormalEnemyAI(e, dt, toP, dToP);

      if (e.burrowed <= 0 && dToP < e.r + player.r - 2) {
        if (e.ai === 'bomber') {
          e._bombed = true;
          triggerExplosion(e.x, e.y, 76, 5, 'player');
          e.hp = 0; killEnemy(e);
        } else {
          damagePlayer(e.dmg);
        }
      }
    }
    separateEnemies(dt);
  }

  function separateEnemies(dt) {
    const len = enemies.length;
    for (let i = 0; i < len; i++) {
      const a = enemies[i];
      if (!a || a.hp <= 0 || a.isBoss) continue;
      for (let j = i + 1; j < len; j++) {
        const b = enemies[j];
        if (!b || b.hp <= 0 || b.isBoss) continue;
        const minDist = a.r + b.r + 3;
        let dx = b.x - a.x, dy = b.y - a.y;
        const dSq = dx * dx + dy * dy;
        if (dSq >= minDist * minDist) continue;
        let d = Math.sqrt(dSq);
        if (d < 0.001) { const ang = (i * 1.618 + j) * Math.PI; dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }
        const push = (minDist - d) * 4.5 * dt;
        const px = (dx / d) * push, py = (dy / d) * push;
        if (world.isWalkable(a.x - px, a.y, a.r)) a.x -= px;
        if (world.isWalkable(a.x, a.y - py, a.r)) a.y -= py;
        if (world.isWalkable(b.x + px, b.y, b.r)) b.x += px;
        if (world.isWalkable(b.x, b.y + py, b.r)) b.y += py;
      }
    }
  }

  function updateNormalEnemyAI(e, dt, toP, dToP) {
    const spd = e.speed * (e.poison > 0 ? 0.65 : 1);

    // Active dash / charge burst movement
    if (e.dashTimer > 0) {
      e.dashTimer -= dt;
      const dSpd = spd * 2.35;
      const mx = Math.cos(e.dashAng) * dSpd * dt, my = Math.sin(e.dashAng) * dSpd * dt;
      if (world.isWalkable(e.x + mx, e.y, e.r)) e.x += mx; else e.dashTimer = 0;
      if (world.isWalkable(e.x, e.y + my, e.r)) e.y += my; else e.dashTimer = 0;
      if (Math.random() < 0.45) VFX.spawnParticles(e.x, e.y, e.bColor || '#fbbf24', 1, 40);
      if (e.dashTimer <= 0 && e.enemyType === 'hell_imp') {
        spawnEnemyBullet(e.x, e.y, toP, e.bSpeed || 250, e.dmg, e.bColor || '#fbbf24', 5);
      }
      return;
    }

    // Shielder cycle: periodically raises front damage-reducing shield
    if (e.ai === 'shielder') {
      if (e.shieldActive > 0) {
        e.shieldActive -= dt;
        if (e.shieldActive <= 0) e.shieldCd = 2.6;
      } else {
        e.shieldCd = (e.shieldCd || 1.4) - dt;
        if (e.shieldCd <= 0) {
          e.shieldActive = 2.2;
          AUDIO.play('shield_block');
        }
      }
    }

    // Movement by archetype
    if (e.ai === 'melee' || e.ai === 'bomber' || e.ai === 'shielder') {
      const moveMult = e.shieldActive > 0 ? 0.72 : 1;
      const mx = Math.cos(toP) * spd * moveMult * dt, my = Math.sin(toP) * spd * moveMult * dt;
      if (world.isWalkable(e.x + mx, e.y, e.r)) e.x += mx;
      if (world.isWalkable(e.x, e.y + my, e.r)) e.y += my;
    } else if (e.ai === 'charger' || e.ai === 'dasher') {
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          e.windup = 0;
          e.dashAng = e.windupAim !== undefined ? e.windupAim : toP;
          e.dashTimer = e.ai === 'dasher' ? 0.30 : 0.42;
          e.timer = e.fireCd;
          AUDIO.play('dash');
        }
      } else {
        const mx = Math.cos(toP) * spd * 0.82 * dt, my = Math.sin(toP) * spd * 0.82 * dt;
        if (world.isWalkable(e.x + mx, e.y, e.r)) e.x += mx;
        if (world.isWalkable(e.x, e.y + my, e.r)) e.y += my;
        e.timer -= dt;
        if (e.timer <= 0 && dToP < 240) {
          e.windup = 0.32;
          e.windupAim = toP;
        }
      }
    } else if (e.ai !== 'turret') {
      e.moveTimer -= dt;
      if (e.moveTimer <= 0) {
        e.moveTimer = 0.75 + Math.random() * 0.85;
        const minDist = e.ai === 'sniper' || e.ai === 'summoner' ? 175 : 110;
        const maxDist = e.ai === 'sniper' || e.ai === 'summoner' ? 290 : 210;
        const desired = dToP > maxDist ? toP : (dToP < minDist ? toP + Math.PI : toP + (Math.random() < 0.5 ? 1.3 : -1.3));
        e.vx = Math.cos(desired) * spd; e.vy = Math.sin(desired) * spd;
      }
      if (e.ai !== 'sniper' || e.windup <= 0) {
        if (world.isWalkable(e.x + e.vx * dt, e.y, e.r)) e.x += e.vx * dt;
        if (world.isWalkable(e.x, e.y + e.vy * dt, e.r)) e.y += e.vy * dt;
      }
    }

    // Firing & special abilities (fixed: includes 'ranged', 'mage', 'sniper', 'shielder', 'summoner')
    const canFire = e.ai === 'ranged' || e.ai === 'shooter' || e.ai === 'mage' || e.ai === 'burst' || e.ai === 'spread' || e.ai === 'radial' || e.ai === 'turret' || e.ai === 'sniper' || e.ai === 'shielder' || e.ai === 'summoner';
    if (canFire) {
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.ai === 'sniper' && e.windup > 0.16) e.windupAim = toP;
        if (e.windup <= 0) {
          e.windup = 0;
          const aim = e.windupAim !== undefined ? e.windupAim : toP;
          if (e.ai === 'ranged' || e.ai === 'shooter' || e.ai === 'turret') {
            spawnEnemyBullet(e.x, e.y, aim, e.bSpeed, e.dmg, e.bColor, 5);
          } else if (e.ai === 'sniper') {
            spawnEnemyBullet(e.x, e.y, aim, e.bSpeed || 420, e.dmg, e.bColor || '#fef08a', 5.5);
            AUDIO.play('sniper');
            VFX.spawnParticles(e.x + Math.cos(aim) * 14, e.y + Math.sin(aim) * 14, e.bColor || '#fef08a', 6, 110);
          } else if (e.ai === 'mage' || e.ai === 'spread') {
            for (let k = -1; k <= 1; k++) spawnEnemyBullet(e.x, e.y, aim + k * 0.26, e.bSpeed, e.dmg, e.bColor, 5.5);
          } else if (e.ai === 'burst') {
            for (let k = -1; k <= 1; k++) spawnEnemyBullet(e.x, e.y, aim + k * 0.08, e.bSpeed * (1 + k * 0.08), e.dmg, e.bColor, 5);
          } else if (e.ai === 'radial') {
            e.radialOff = (e.radialOff || 0) + 0.35;
            for (let i = 0; i < 8; i++) spawnEnemyBullet(e.x, e.y, e.radialOff + (i / 8) * Math.PI * 2, e.bSpeed, e.dmg, e.bColor, 5);
          } else if (e.ai === 'shielder') {
            for (let i = 0; i < 6; i++) spawnEnemyBullet(e.x, e.y, aim + (i / 6) * Math.PI * 2, e.bSpeed || 195, e.dmg, e.bColor, 5);
            VFX.addShockwave(e.x, e.y, 48, e.bColor || '#f59e0b');
          } else if (e.ai === 'summoner') {
            for (let k = -1; k <= 1; k += 2) spawnEnemyBullet(e.x, e.y, aim + k * 0.18, e.bSpeed, e.dmg, e.bColor, 5.5);
            if (enemies.length + spawnTelegraphs.length < 12) {
              const minionType = e.enemyType === 'frost_wraith' ? 'bat' : 'hell_imp';
              const ang = Math.random() * Math.PI * 2;
              const sx = e.x + Math.cos(ang) * 44, sy = e.y + Math.sin(ang) * 44;
              if (world.isWalkable(sx, sy, 14)) {
                spawnTelegraphs.push({ x: sx, y: sy, timer: 0.65, eType: minionType, isElite: false, roomId: e.roomId });
                AUDIO.play('summon');
              }
            }
          }
          e.timer = e.fireCd;
        }
      } else {
        e.timer -= dt;
        if (e.timer <= 0) {
          e.windup = e.ai === 'sniper' ? 0.68 : 0.25;
          e.windupAim = toP;
          if (e.ai === 'sniper') AUDIO.play('sniper_charge');
        }
      }
    }
  }

  function updateBossAI(b, dt, toP, dToP) {
    const enraged = b.hp < b.maxHp * 0.5;
    const id = b.bossId || b.enemyType || 'goblin_priest';

    // Crystal Crab defense stance countdown
    if (b.crystalShield > 0) {
      b.crystalShield -= dt;
      return;
    }

    // Volcanic Sandworm underground burrow ambush
    if (b.burrowed > 0) {
      b.burrowed -= dt;
      const burrowSpd = enraged ? 210 : 165;
      const mx = Math.cos(toP) * burrowSpd * dt, my = Math.sin(toP) * burrowSpd * dt;
      if (world.isWalkable(b.x + mx, b.y, b.r)) b.x += mx;
      if (world.isWalkable(b.x, b.y + my, b.r)) b.y += my;
      if (Math.random() < 0.6) VFX.spawnParticles(b.x, b.y, '#f97316', 2, 70);
      if (b.burrowed <= 0) {
        const n = enraged ? 18 : 14;
        for (let i = 0; i < n; i++) spawnEnemyBullet(b.x, b.y, (i / n) * Math.PI * 2, enraged ? 245 : 205, 4, '#fb923c', 6.5);
        VFX.addShockwave(b.x, b.y, 92, '#f97316');
        VFX.spawnParticles(b.x, b.y, '#fde047', 22, 180);
        if (typeof VFX.addDecal === 'function') VFX.addDecal(b.x, b.y, 'scorch', 34);
        AUDIO.play('explosion');
        addShake(9, 0.24);
      }
      return;
    }

    // Active boss dash (Crystal Crab)
    if (b.dashTimer > 0) {
      b.dashTimer -= dt;
      const dSpd = enraged ? 310 : 250;
      const mx = Math.cos(b.dashAng) * dSpd * dt, my = Math.sin(b.dashAng) * dSpd * dt;
      if (world.isWalkable(b.x + mx, b.y, b.r)) b.x += mx; else b.dashTimer = 0;
      if (world.isWalkable(b.x, b.y + my, b.r)) b.y += my; else b.dashTimer = 0;
      b.dashTrailCd = (b.dashTrailCd || 0) - dt;
      if (b.dashTrailCd <= 0) {
        b.dashTrailCd = 0.09;
        spawnEnemyBullet(b.x, b.y, b.dashAng + Math.PI / 2, 145, 3, '#7dd3fc', 5.5);
        spawnEnemyBullet(b.x, b.y, b.dashAng - Math.PI / 2, 145, 3, '#7dd3fc', 5.5);
      }
      return;
    }

    if (dToP > 115) {
      const mx = Math.cos(toP) * b.speed * (enraged ? 0.92 : 0.65) * dt;
      const my = Math.sin(toP) * b.speed * (enraged ? 0.92 : 0.65) * dt;
      if (world.isWalkable(b.x + mx, b.y, b.r)) b.x += mx;
      if (world.isWalkable(b.x, b.y + my, b.r)) b.y += my;
    }

    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      b.patternIdx = (b.patternIdx + 1) % 4;
      b.stateTimer = enraged ? 1.15 : 1.55;

      if (id === 'crystal_crab') {
        if (b.patternIdx === 0) {
          // Signature: Crystal Defense Stance (heals if player shoots it)
          b.crystalShield = enraged ? 1.85 : 2.15;
          AUDIO.play('boss_shield');
          VFX.addShockwave(b.x, b.y, 68, '#38bdf8');
          showToast('水晶巨蟹舉起晶體護盾！停火避免替它回血', 1.7);
        } else if (b.patternIdx === 1) {
          // 360° Ice crystal burst
          const n = enraged ? 18 : 14;
          const off = Math.random() * 0.4;
          for (let i = 0; i < n; i++) spawnEnemyBullet(b.x, b.y, off + (i / n) * Math.PI * 2, enraged ? 235 : 195, 3, '#38bdf8', 6);
          AUDIO.play('ice_shatter');
          VFX.addShockwave(b.x, b.y, 64, '#7dd3fc');
        } else if (b.patternIdx === 2) {
          // Crystal dash leaving side ice shards
          b.dashAng = toP;
          b.dashTimer = 0.52;
          b.dashTrailCd = 0.04;
          AUDIO.play('dash');
        } else {
          // Aimed crystal fan
          const h = enraged ? 3 : 2;
          for (let k = -h; k <= h; k++) spawnEnemyBullet(b.x, b.y, toP + k * 0.16, 285, 3, '#bae6fd', 6);
          AUDIO.play('ice_shatter');
        }
      } else if (id === 'volcanic_sandworm') {
        if (b.patternIdx === 0) {
          // Signature: Underground burrow & volcanic eruption
          b.burrowed = enraged ? 1.35 : 1.60;
          AUDIO.play('boss_burrow');
          VFX.addShockwave(b.x, b.y, 62, '#ef4444');
          VFX.spawnParticles(b.x, b.y, '#78350f', 16, 130);
        } else if (b.patternIdx === 1) {
          // Twin sweeping lava spirals
          const n = enraged ? 16 : 12;
          b.spiralOff = (b.spiralOff || 0) + 0.5;
          for (let i = 0; i < n; i++) spawnEnemyBullet(b.x, b.y, b.spiralOff + (i / n) * Math.PI * 2, 175 + (i % 2) * 80, 4, '#fb923c', 6);
          AUDIO.play('rocket');
        } else if (b.patternIdx === 2) {
          // Multi-point magma pool eruptions
          const cnt = enraged ? 3 : 2;
          for (let m = 0; m < cnt; m++) {
            const tx = player.x + (Math.random() - 0.5) * 110;
            const ty = player.y + (Math.random() - 0.5) * 110;
            hazardPools.push({ x: tx, y: ty, r: 46, kind: 'fire', fromPlayer: false, life: 3.6, tick: 0 });
            VFX.addShockwave(tx, ty, 54, '#f97316');
          }
          AUDIO.play('meteor');
          addShake(6, 0.16);
        } else {
          // Molten spread volley
          const h = enraged ? 3 : 2;
          for (let k = -h; k <= h; k++) spawnEnemyBullet(b.x, b.y, toP + k * 0.15, 295, 4, '#fde047', 6.5);
        }
      } else {
        // Goblin Priest: Meteor/Poison totem strikes, spiral barrage & enraged summon
        if (b.patternIdx === 0) {
          const n = enraged ? 16 : 12;
          b.spiralOff = (b.spiralOff || 0) + 0.45;
          for (let i = 0; i < n; i++) spawnEnemyBullet(b.x, b.y, b.spiralOff + (i / n) * Math.PI * 2, enraged ? 230 : 190, 3, '#a3e635', 6);
        } else if (b.patternIdx === 1) {
          const cnt = enraged ? 3 : 2;
          for (let m = 0; m < cnt; m++) {
            const tx = player.x + (Math.random() - 0.5) * 100;
            const ty = player.y + (Math.random() - 0.5) * 100;
            hazardPools.push({ x: tx, y: ty, r: 46, kind: 'poison', fromPlayer: false, life: 3.5, tick: 0 });
            VFX.addShockwave(tx, ty, 52, '#facc15');
          }
          AUDIO.play('meteor');
          addShake(5, 0.14);
        } else if (b.patternIdx === 2) {
          const h = enraged ? 3 : 2;
          for (let k = -h; k <= h; k++) spawnEnemyBullet(b.x, b.y, toP + k * 0.16, 275, 3, '#f87171', 6);
        } else {
          if (enraged && enemies.length + spawnTelegraphs.length < 8) {
            for (let s = 0; s < 2; s++) {
              const ang = toP + (s === 0 ? 1.1 : -1.1);
              const sx = b.x + Math.cos(ang) * 58, sy = b.y + Math.sin(ang) * 58;
              if (world.isWalkable(sx, sy, 14)) {
                spawnTelegraphs.push({ x: sx, y: sy, timer: 0.7, eType: 'goblin_gun', isElite: false, roomId: b.roomId });
              }
            }
            AUDIO.play('summon');
          } else {
            const n = enraged ? 12 : 8;
            for (let i = 0; i < n; i++) spawnEnemyBullet(b.x, b.y, toP + (i / n) * Math.PI * 2, 165 + (i % 2) * 85, 3, '#fbbf24', 5);
          }
        }
      }
    }
  }

  function spawnEnemyBullet(x, y, ang, speed, dmg, color, r = 5) {
    if (bullets.length >= MAX_BULLETS) {
      const oldestIdx = bullets.findIndex(b => !b.fromPlayer);
      if (oldestIdx >= 0) bullets.splice(oldestIdx, 1);
      else return;
    }
    bullets.push({ fromPlayer: false, x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r, dmg, color, life: 3.6, bounces: 0 });
  }

  function updateBullets(dt) {
    if (bullets.length > MAX_BULLETS) {
      bullets.splice(0, bullets.length - MAX_BULLETS);
    }
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.life -= dt;
      if (b.life <= 0) { bullets.splice(i, 1); continue; }

      if (b.fromPlayer && b.homing && enemies.length > 0) {
        let nearest = null, bestD = 330;
        for (const e of enemies) {
          const d = dist(b.x, b.y, e.x, e.y);
          if (d < bestD) { bestD = d; nearest = e; }
        }
        if (nearest) {
          const spd = Math.hypot(b.vx, b.vy);
          const curA = Math.atan2(b.vy, b.vx);
          const tarA = Math.atan2(nearest.y - b.y, nearest.x - b.x);
          const nextA = curA + clamp(angleDiff(curA, tarA), -6.8 * dt, 6.8 * dt);
          b.vx = Math.cos(nextA) * spd; b.vy = Math.sin(nextA) * spd;
        }
      }

      b.age = (b.age || 0) + dt;

      if (b.fromPlayer && b.boomerang && player) {
        if (!b.returning && b.age >= 0.42) {
          b.returning = true;
          if (b.hitIds) b.hitIds.clear();
          if (typeof AUDIO.play === 'function') AUDIO.play('boomerang');
        }
        if (b.returning) {
          const toP = Math.atan2(player.y - b.y, player.x - b.x);
          const retSpd = Math.max(360, (b.baseSpeed || 460) * 1.15);
          b.vx = Math.cos(toP) * retSpd;
          b.vy = Math.sin(toP) * retSpd;
          if (dist(b.x, b.y, player.x, player.y) < player.r + 16) {
            bullets.splice(i, 1);
            continue;
          }
        } else {
          b.vx *= Math.max(0, 1 - 1.6 * dt);
          b.vy *= Math.max(0, 1 - 1.6 * dt);
        }
      }

      if (b.fromPlayer && b.waveMotion && !b.returning) {
        const waveSpd = b.baseSpeed || Math.hypot(b.vx, b.vy);
        const wAng = (b.baseAngle !== undefined ? b.baseAngle : Math.atan2(b.vy, b.vx)) + Math.sin(b.age * 16) * 0.48;
        b.vx = Math.cos(wAng) * waveSpd;
        b.vy = Math.sin(wAng) * waveSpd;
      }

      const nx = b.x + b.vx * dt;
      const ny = b.y + b.vy * dt;

      // Destructible obstacles (crates, red/ice/poison barrels)
      let hitObs = false;
      for (const o of world.obstacles) {
        if (o.destroyed || !o.solid) continue;
        if (circleRectHit(nx, ny, b.r, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h)) {
          hitObs = true;
          if (o.destructible) damageObstacle(o, b.dmg, nx, ny);
          break;
        }
      }

      if (hitObs || !world.isWalkable(nx, ny, b.r, true)) {
        if (b.explosive) { triggerExplosion(b.x, b.y, 70, b.dmg, b.fromPlayer); bullets.splice(i, 1); continue; }
        if (b.boomerang && !b.returning) {
          b.returning = true;
          if (b.hitIds) b.hitIds.clear();
          continue;
        }
        if (b.bounces > 0) {
          b.bounces--;
          if (!world.isWalkable(nx, b.y, b.r, false)) b.vx = -b.vx; else b.vy = -b.vy;
          continue;
        }
        VFX.spawnParticles(b.x, b.y, b.color, 4, 70);
        bullets.splice(i, 1);
        continue;
      }

      b.x = nx; b.y = ny;

      if (b.fromPlayer) {
        let remove = false;
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (!e || e.hp <= 0 || e.burrowed > 0) continue;
          if (b.hitIds && b.hitIds.has(e)) continue;
          if (dist(b.x, b.y, e.x, e.y) <= b.r + e.r) {
            if (b.explosive) { triggerExplosion(b.x, b.y, 72, b.dmg, true); remove = true; break; }
            if (b.shockwave) { VFX.addShockwave(b.x, b.y, 44, b.color); addShake(4, 0.09); }
            damageEnemy(e, b.dmg, b.crit, b);
            if (b.splitOnHit > 0 && bullets.length < MAX_BULLETS) {
              const sc = Math.min(5, Math.max(2, b.splitOnHit));
              const shardSpd = Math.max(320, (b.baseSpeed || 460) * 0.85);
              for (let si = 0; si < sc && bullets.length < MAX_BULLETS; si++) {
                const sa = Math.atan2(b.vy, b.vx) + (si / sc) * Math.PI * 2 + 0.35;
                const shHit = new Set([e]);
                bullets.push({
                  fromPlayer: true, x: b.x, y: b.y,
                  vx: Math.cos(sa) * shardSpd, vy: Math.sin(sa) * shardSpd,
                  r: Math.max(2.6, b.r * 0.72),
                  dmg: Math.max(1, Math.round(b.dmg * 0.45)),
                  crit: false, color: b.color, life: 0.45,
                  pierce: false, homing: false, explosive: false,
                  burn: b.burn, freeze: b.freeze, poison: b.poison,
                  splitOnHit: 0, chainLightning: 0,
                  shape: 'star', age: 0, bounces: 0, hitIds: shHit
                });
              }
              b.splitOnHit = 0;
            }
            if (b.pierce) { if (b.hitIds) b.hitIds.add(e); } else { remove = true; break; }
          }
        }
        if (remove) { bullets.splice(i, 1); continue; }
      } else {
        if (pet && !pet.napping && dist(b.x, b.y, pet.x, pet.y) <= b.r + pet.r) {
          pet.hp -= b.dmg;
          if (pet.hp <= 0) { pet.napping = true; pet.napTimer = 5.0; }
          VFX.spawnParticles(b.x, b.y, b.color, 4, 60);
          bullets.splice(i, 1); continue;
        }
        if (dist(b.x, b.y, player.x, player.y) <= b.r + player.r - 2) {
          damagePlayer(b.dmg);
          VFX.spawnParticles(b.x, b.y, b.color, 5, 70);
          bullets.splice(i, 1); continue;
        }
      }
    }
  }

  function updateHazardPools(dt) {
    if (hazardPools.length > MAX_HAZARD_POOLS) {
      hazardPools.splice(0, hazardPools.length - MAX_HAZARD_POOLS);
    }
    const stepDt = Math.min(Math.max(dt, 0), 0.1);
    for (let i = hazardPools.length - 1; i >= 0; i--) {
      const h = hazardPools[i];
      h.life -= stepDt;
      if (h.life <= 0) { hazardPools.splice(i, 1); continue; }
      const target = resolveHazardTarget(h.target, h.fromPlayer);
      const hitsEnemies = target === 'enemies' || target === 'both';
      const hitsPlayer = target === 'player' || target === 'both';

      // Continuous per-frame poison slow check for player
      if (h.kind === 'poison' && hitsPlayer && player && !hasBuff('poison_immune') && dist(h.x, h.y, player.x, player.y) <= h.r + player.r) {
        player.poison = Math.max(player.poison || 0, 0.85);
      }

      h.tick -= stepDt;
      if (h.tick <= 0) {
        h.tick = 0.45;
        if (hitsEnemies) {
          for (let ei = enemies.length - 1; ei >= 0; ei--) {
            const e = enemies[ei];
            if (e && e.hp > 0 && dist(h.x, h.y, e.x, e.y) <= h.r + e.r) {
              damageEnemy(e, hasBuff('poison_immune') ? 6 : 4, false, { poison: true });
            }
          }
        }
        if (hitsPlayer && player && dist(h.x, h.y, player.x, player.y) <= h.r + player.r) {
          damagePlayer(1, h.kind);
        }
      }
    }
  }

  function updatePickups(dt) {
    // Cap excessive coin/energy clutter without ever dropping weapons or HP potions
    if (pickups.length > MAX_PICKUPS) {
      let excess = pickups.length - MAX_PICKUPS;
      for (let i = 0; i < pickups.length && excess > 0; i++) {
        const pk = pickups[i];
        if (pk.kind === 'coin' || pk.kind === 'energy') {
          if (pk.kind === 'coin') { player.coins += pk.val; runStats.coinsEarned += pk.val; }
          else { player.energy = Math.min(player.maxEnergy, player.energy + pk.val); }
          pickups.splice(i, 1);
          i--;
          excess--;
        }
      }
    }
    const magR = hasBuff('magnet') ? 175 : 76;
    let pickedAny = false;
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      if (p.kind === 'weapon') continue;
      if (p.magnetDelay > 0) p.magnetDelay = Math.max(0, p.magnetDelay - dt);
      if ((p.z || 0) > 0 || p.vz || p.vx || p.vy) {
        p.vz = (p.vz || 0) - 540 * dt;
        p.z = (p.z || 0) + p.vz * dt;
        const nx = p.x + (p.vx || 0) * dt;
        const ny = p.y + (p.vy || 0) * dt;
        if (world.isWalkable(nx, p.y, 4)) p.x = nx; else p.vx = -(p.vx || 0) * 0.5;
        if (world.isWalkable(p.x, ny, 4)) p.y = ny; else p.vy = -(p.vy || 0) * 0.5;
        if (p.z <= 0) {
          p.z = 0;
          if (!p.bounced) {
            p.vz = Math.abs(p.vz) * 0.42;
            p.vx = (p.vx || 0) * 0.55;
            p.vy = (p.vy || 0) * 0.55;
            p.bounced = true;
          } else {
            p.vz = 0;
            p.vx = (p.vx || 0) * Math.exp(-10 * dt);
            p.vy = (p.vy || 0) * Math.exp(-10 * dt);
            if (Math.hypot(p.vx, p.vy) < 2) { p.vx = 0; p.vy = 0; }
          }
        }
      }
      const d = dist(player.x, player.y, p.x, p.y);
      const canMagnet = (p.magnetDelay || 0) <= 0;
      if (canMagnet && d < magR) {
        const a = Math.atan2(player.y - p.y, player.x - p.x);
        p.x += Math.cos(a) * 310 * dt; p.y += Math.sin(a) * 310 * dt;
      }
      if (d < player.r + 13) {
        if (p.kind === 'coin') { player.coins += p.val; runStats.coinsEarned += p.val; AUDIO.play('coin'); }
        else if (p.kind === 'energy') { player.energy = Math.min(player.maxEnergy, player.energy + p.val); AUDIO.play('energy'); }
        else if (p.kind === 'hp') { player.hp = Math.min(player.maxHp, player.hp + p.val); VFX.addFloatText(player.x, player.y - 20, `+${p.val} HP`, '#4ade80', false); }
        pickups.splice(i, 1);
        pickedAny = true;
      }
    }
    if (pickedAny) updateHUD();
  }

  // ============================================================
  // RENDERER (2.5D PIXEL-ART TILEMAP + SPRITES + MINIMAP)
  // ============================================================
  function render() {
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    if (!world || gameState === 'TITLE') {
      renderTitleBg(w, h);
      return;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.floor(w / 2 + shakeX), Math.floor(h / 2 + shakeY));
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(Math.floor(-cam.x), Math.floor(-cam.y));

    // Visible tile bounds (culling for silky 60fps!)
    const halfW = (w / 2) / cam.zoom + TILE * 2;
    const halfH = (h / 2) / cam.zoom + TILE * 2;
    const c0 = Math.max(0, Math.floor((cam.x - halfW) / TILE));
    const c1 = Math.min(world.cols - 1, Math.ceil((cam.x + halfW) / TILE));
    const r0 = Math.max(0, Math.floor((cam.y - halfH) / TILE));
    const r1 = Math.min(world.rows - 1, Math.ceil((cam.y + halfH) / TILE));
    const biomeKey = world.isLobby ? 'lobby' : (world.biomeIdx || (world.biome && world.biome.id) || stage.biome || 1);

    // Pass 1: Floor & Walls
    for (let row = r0; row <= r1; row++) {
      const gridRow = world.grid[row];
      for (let col = c0; col <= c1; col++) {
        const t = gridRow[col];
        if (t === WORLD.T_VOID) continue;
        const wx = col * TILE, wy = row * TILE;
        if (t === WORLD.T_WALL) {
          const below = row + 1 < world.rows ? world.grid[row + 1][col] : WORLD.T_VOID;
          const hasFloorBelow = WORLD.isTileWalkable(below);
          SPRITES.drawWallTile(ctx, biomeKey, wx, wy, hasFloorBelow);
        } else {
          SPRITES.drawFloorTile(ctx, biomeKey, col, row, wx, wy);
          if (t === WORLD.T_DOOR_OPEN || t === WORLD.T_DOOR_LOCKED) {
            SPRITES.drawDoorTile(ctx, biomeKey, wx, wy, t === WORLD.T_DOOR_LOCKED);
          }
        }
      }
    }

    // Lobby decor (rugs, carpet, torches)
    if (world.isLobby && world.decor) {
      for (const d of world.decor) {
        if (d.type === 'red_carpet') {
          ctx.fillStyle = '#7f1d1d'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.strokeRect(d.x + 5, d.y + 4, d.w - 10, d.h - 8);
        } else if (d.type === 'wing_rug') {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.42)'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(245, 197, 66, 0.32)'; ctx.lineWidth = 2; ctx.strokeRect(d.x + 4, d.y + 4, d.w - 8, d.h - 8);
        } else if (d.type === 'torch') {
          const flk = 0.8 + 0.2 * Math.sin(globalTime * 12 + d.x);
          ctx.fillStyle = `rgba(251, 146, 60, ${0.22 * flk})`;
          ctx.beginPath(); ctx.arc(d.x, d.y, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Spikes
    if (world.spikes) {
      for (const sp of world.spikes) {
        SPRITES.drawProp(ctx, 'spike', sp.x, sp.y, sp.up ? 'up' : 'down', globalTime);
      }
    }

    // Animated bubbling hazard pools (poison / fire)
    for (let hi = 0; hi < hazardPools.length; hi++) {
      const hz = hazardPools[hi];
      const isPoison = hz.kind !== 'fire';
      const fade = Math.min(1, hz.life / 0.6);
      const pulse = 1 + Math.sin(globalTime * 4.2 + hi * 1.7) * 0.04;
      const r = hz.r * pulse;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = isPoison ? 'rgba(34, 197, 94, 0.30)' : 'rgba(249, 115, 22, 0.32)';
      ctx.beginPath(); ctx.arc(hz.x, hz.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isPoison ? 'rgba(134, 239, 172, 0.28)' : 'rgba(253, 224, 71, 0.34)';
      ctx.beginPath(); ctx.arc(hz.x, hz.y, r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isPoison ? 'rgba(134, 239, 172, 0.75)' : 'rgba(253, 224, 71, 0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(hz.x, hz.y, r, 0, Math.PI * 2); ctx.stroke();
      for (let b = 0; b < 5; b++) {
        const seed = hi * 7.3 + b * 2.17;
        const t = (globalTime * (isPoison ? 0.9 : 1.35) + b / 5) % 1;
        const ang = seed * 2.4;
        const bd = (0.18 + ((seed * 13.7) % 1) * 0.62) * r;
        const bx = hz.x + Math.cos(ang) * bd;
        const by = hz.y + Math.sin(ang) * bd - t * (isPoison ? 4 : 7);
        ctx.strokeStyle = isPoison ? `rgba(187, 247, 208, ${((1 - t) * 0.85).toFixed(2)})` : `rgba(254, 240, 138, ${((1 - t) * 0.9).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(bx, by, 1.5 + t * (isPoison ? 4.2 : 3.2), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    // Obstacles
    for (const o of world.obstacles) {
      if (o.destroyed) continue;
      SPRITES.drawProp(ctx, o.type, o.x, o.y, null, globalTime);
    }

    // Interactables
    for (const it of world.interactables) {
      if (it.purchased || it.hired) continue;
      if (it.type === 'shop_item') {
        SPRITES.drawProp(ctx, 'shop_pedestal', it.x, it.y + 8, null, globalTime);
        let col = '#4ade80';
        let nm = it.name || '商品';
        if (it.itemKind === 'hp_potion') {
          SPRITES.drawProp(ctx, 'potion_hp', it.x, it.y - 3, null, globalTime);
          col = '#fca5a5';
        } else if (it.itemKind === 'energy_potion') {
          SPRITES.drawProp(ctx, 'potion_en', it.x, it.y - 3, null, globalTime);
          col = '#7dd3fc';
        } else if (it.itemKind === 'weapon' && DATA.WEAPONS[it.weaponId]) {
          const wDef = DATA.WEAPONS[it.weaponId];
          col = DATA.RARITY_COLOR[wDef.rarity] || '#ffffff';
          nm = wDef.name;
          ctx.save();
          const glowPulse = 0.20 + 0.10 * Math.sin(globalTime * 4.5);
          ctx.fillStyle = col;
          ctx.globalAlpha = glowPulse * 0.55;
          ctx.beginPath(); ctx.arc(it.x, it.y - 2, 16, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = glowPulse * 1.1;
          ctx.beginPath(); ctx.arc(it.x, it.y - 2, 10, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          SPRITES.drawWeapon(ctx, wDef, it.x - 10, it.y - 2, 0, 0);
          ctx.restore();
        }
        ctx.save();
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9,13,22,0.9)';
        ctx.strokeText(nm, it.x, it.y - 21);
        ctx.fillStyle = col;
        ctx.fillText(nm, it.x, it.y - 21);
        const priceTxt = `${it.cost}G`;
        ctx.strokeText(priceTxt, it.x, it.y + 27);
        ctx.fillStyle = '#facc15';
        ctx.fillText(priceTxt, it.x, it.y + 27);
        ctx.restore();
      } else if (it.type === 'trader' || it.type === 'mercenary') {
        SPRITES.drawMercenary(ctx, it.x, it.y, 1, globalTime * 3);
        ctx.fillStyle = '#fef08a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(it.type === 'trader' ? '地牢商人' : `僱傭兵 ${it.cost}G`, it.x, it.y - 20);
      } else {
        const st = it.opened || it.used ? 'open' : 'closed';
        const propKey = it.type === 'trash_can' ? 'trash' : (it.type === 'reforge' ? 'forge' : it.type);
        SPRITES.drawProp(ctx, propKey, it.x, it.y, st, globalTime);
        if (world.isLobby || it.type === 'statue' || it.type === 'magic_stone') {
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(it.label.split(' ')[0], it.x, it.y + 26);
        }
      }
    }

    // Lobby Heroes standing around (all 6 when unselected; others when selected)
    if (world.isLobby && world.heroSpots) {
      for (const s of world.heroSpots) {
        if (player && s.id === player.heroId) continue;
        const isHighlighted = (hoveredHeroId === s.id || inspectedHeroId === s.id);
        if (isHighlighted) {
          const ringPulse = 1 + 0.08 * Math.sin(globalTime * 7);
          ctx.save();
          ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 11, 18 * ringPulse, 9 * ringPulse, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y + 11, 18 * ringPulse, 9 * ringPulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }
        SPRITES.drawHero(ctx, s.id, s.x, s.y, s.facing || 1, globalTime * 2, false);
        ctx.save();
        ctx.font = isHighlighted ? 'bold 11px sans-serif' : 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9,13,22,0.88)';
        ctx.strokeText(s.label, s.x, s.y + 23);
        ctx.fillStyle = isHighlighted ? '#fde047' : '#e2e8f0';
        ctx.fillText(s.label, s.x, s.y + 23);
        ctx.restore();
      }
    }

    // Pickups
    for (const p of pickups) {
      const lift = p.z || 0;
      if (p.kind !== 'weapon' && lift > 0.5) {
        const sc = 1 / (1 + lift * 0.03);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 4.5 * sc, 2.2 * sc, 0, 0, Math.PI * 2); ctx.fill();
      }
      const py = p.y - lift;
      if (p.kind === 'coin') {
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(p.x, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.2; ctx.stroke();
      } else if (p.kind === 'energy') {
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(p.x, py, 4.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'hp') {
        ctx.fillStyle = '#ef4444'; ctx.fillRect(p.x - 5, py - 6, 10, 12);
        ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 1.5, py - 4, 3, 8); ctx.fillRect(p.x - 4, py - 1.5, 8, 3);
      } else if (p.kind === 'weapon') {
        const col = DATA.RARITY_COLOR[p.weapon.rarity] || '#fff';
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(p.x + 6, p.y, 13, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        SPRITES.drawWeapon(ctx, p.weapon, p.x, p.y, 0, 0);
        ctx.restore();
        ctx.fillStyle = col; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(p.weapon.name, p.x, p.y - 14);
      }
    }

    // High-contrast crimson magic circle enemy spawn telegraphs (zero shadowBlur / gradient alloc)
    for (const t of spawnTelegraphs) {
      const pulse = 0.55 + 0.45 * Math.sin(globalTime * 18);
      const outerR = 18 + 3 * Math.sin(globalTime * 14);
      const rot = globalTime * 4.2;
      ctx.save();
      ctx.fillStyle = `rgba(220, 38, 38, ${(0.18 + 0.10 * pulse).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, outerR + 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(239, 68, 68, ${(0.28 + 0.14 * pulse).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, outerR * 0.62, 0, Math.PI * 2); ctx.fill();

      // Pulsing outer crimson ring
      ctx.strokeStyle = `rgba(248, 113, 113, ${(0.75 + 0.25 * pulse).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(t.x, t.y, outerR, 0, Math.PI * 2); ctx.stroke();

      // Inner bright ring
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(t.x, t.y, 11, 0, Math.PI * 2); ctx.stroke();

      // Rotating arcane cross
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-outerR + 3, 0); ctx.lineTo(outerR - 3, 0);
      ctx.moveTo(0, -outerR + 3); ctx.lineTo(0, outerR - 3);
      ctx.stroke();
      ctx.restore();

      // Rising crimson sparks
      for (let sp = 0; sp < 4; sp++) {
        const phase = (globalTime * 2.6 + sp * 0.25) % 1;
        const ang = sp * (Math.PI / 2) + rot * 0.4;
        const spx = t.x + Math.cos(ang) * (10 + sp * 2);
        const spy = t.y + 6 - phase * 24;
        ctx.fillStyle = sp % 2 === 0 ? '#fca5a5' : '#fde047';
        ctx.globalAlpha = 1 - phase;
        ctx.fillRect(spx - 1.5, spy - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;

      // Bold white-outlined red '!'
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText('!', t.x, t.y + 1);
      ctx.fillStyle = '#ef4444';
      ctx.fillText('!', t.x, t.y + 1);
      ctx.restore();
    }

    // Pet & Allies
    if (pet) SPRITES.drawPet(ctx, pet.x, pet.y, pet.facing, pet.walkPhase, pet.napping);
    for (const al of allies) SPRITES.drawMercenary(ctx, al.x, al.y, al.facing, al.walkPhase);

    // Enemies
    for (const e of enemies) {
      if (e.burrowed > 0) {
        // Volcanic Sandworm underground rumble cracks
        const bp = 0.5 + 0.5 * Math.sin(globalTime * 18);
        ctx.save();
        ctx.fillStyle = 'rgba(28, 25, 23, 0.72)';
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, 24 + bp * 5, 11 + bp * 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(249, 115, 22, ${(0.6 + bp * 0.4).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, 26 + bp * 6, 12 + bp * 3, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        continue;
      }

      // Sniper laser sightline telegraph
      if (e.ai === 'sniper' && e.windup > 0 && e.windupAim !== undefined) {
        const lockProg = 1 - Math.min(1, e.windup / 0.68);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = e.enemyType === 'crystal_sniper' ? `rgba(56, 189, 248, ${(0.3 + lockProg * 0.65).toFixed(2)})` : `rgba(239, 68, 68, ${(0.3 + lockProg * 0.65).toFixed(2)})`;
        ctx.lineWidth = 1.2 + lockProg * 1.8;
        ctx.setLineDash(lockProg > 0.7 ? [] : [6, 5]);
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.windupAim) * 380, e.y + Math.sin(e.windupAim) * 380); ctx.stroke();
        ctx.restore();
      }

      SPRITES.drawEnemy(ctx, e.enemyType, e.x, e.y, e.facing, e.animPhase, e.isElite, e.isBoss, e.flash > 0, e.freeze > 0, e.bossId);

      // Shielder front energy/armor arc
      if (e.shieldActive > 0 && player) {
        const sAng = Math.atan2(player.y - e.y, player.x - e.x);
        ctx.save();
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, sAng - 0.85, sAng + 0.85); ctx.stroke();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6, sAng - 0.7, sAng + 0.7); ctx.stroke();
        ctx.restore();
      }

      // Crystal Crab reflective defense dome
      if (e.crystalShield > 0) {
        const cp = 0.5 + 0.5 * Math.sin(globalTime * 14);
        ctx.save();
        ctx.fillStyle = `rgba(56, 189, 248, ${(0.22 + cp * 0.14).toFixed(2)})`;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 12 + cp * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // Enemy burn/poison status glow cues
      if (e.burn > 0) {
        ctx.save(); ctx.fillStyle = 'rgba(249, 115, 22, 0.78)';
        ctx.beginPath(); ctx.arc(e.x - e.r * 0.5, e.y - e.r * 0.6, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      if (e.poison > 0) {
        ctx.save(); ctx.fillStyle = 'rgba(74, 222, 128, 0.82)';
        ctx.beginPath(); ctx.arc(e.x + e.r * 0.5, e.y - e.r * 0.6, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }

      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = Math.max(24, e.r * 2.2);
        ctx.fillStyle = 'rgba(9, 13, 22, 0.9)'; ctx.fillRect(e.x - bw / 2 - 1, e.y - e.r - 13, bw + 2, 6);
        ctx.fillStyle = e.isElite ? '#f59e0b' : '#ef4444'; ctx.fillRect(e.x - bw / 2, e.y - e.r - 12, bw * Math.max(0, e.hp / e.maxHp), 4);
      }
      if (e.windup > 0) {
        const maxW = e.ai === 'sniper' ? 0.68 : 0.25;
        const wp = 1 - Math.min(1, e.windup / maxW);
        const wr = 15 - wp * 10;
        ctx.save();
        ctx.translate(e.x, e.y - e.r - 6);
        ctx.strokeStyle = `rgba(255, 70, 50, ${(0.35 + wp * 0.65).toFixed(2)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, wr, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = wp > 0.6 ? '#ffffff' : '#ffcf40';
        ctx.beginPath(); ctx.arc(0, 0, 2 + wp * 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Player & Weapon (with status overlays & melee swing animation)
    if (player) {
      SPRITES.drawHero(ctx, player.heroId, player.x, player.y, player.facing, player.walkPhase, player.invuln > 0 && Math.floor(globalTime * 16) % 2 === 0);
      if (player.poison > 0) {
        const pPulse = 0.5 + 0.5 * Math.sin(globalTime * 9);
        ctx.save();
        ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 5 + pPulse * 3, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(74, 222, 128, ${(0.45 + pPulse * 0.4).toFixed(2)})`; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(34, 197, 94, ${(0.12 + pPulse * 0.1).toFixed(2)})`; ctx.fill();
        ctx.restore();
      }
      if (player.freeze > 0) {
        const flicker = player.freeze < 0.35 ? 0.55 + 0.45 * Math.sin(globalTime * 36) : 1;
        const hw = player.r + 5, hh = player.r + 7;
        ctx.save();
        ctx.translate(player.x, player.y); ctx.globalAlpha = flicker;
        ctx.beginPath();
        ctx.moveTo(-hw + 4, -hh); ctx.lineTo(hw - 4, -hh); ctx.lineTo(hw, -hh + 5);
        ctx.lineTo(hw, hh - 4); ctx.lineTo(hw - 5, hh); ctx.lineTo(-hw + 5, hh);
        ctx.lineTo(-hw, hh - 4); ctx.lineTo(-hw, -hh + 5); ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.38)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)'; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-hw + 5, -hh + 4); ctx.lineTo(0, -hh + 4); ctx.lineTo(-hw + 5, 0); ctx.closePath();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.48)'; ctx.fill();
        ctx.restore();
      }
      if (player.heroId === 'paladin' && player.skillActive > 0) {
        ctx.save(); ctx.strokeStyle = '#fde047'; ctx.fillStyle = 'rgba(250, 204, 21, 0.22)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(player.x, player.y, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      const activeW = player.weapons[player.weaponIdx];
      if (activeW) {
        let wAng = player.aimAngle;
        if (activeW.type === 'melee' && player.swingTimer > 0) {
          const sp = 1 - player.swingTimer / 0.16;
          const se = 1 - Math.pow(1 - sp, 3);
          wAng += (-1.15 + se * 2.3) * (player.swingSign || 1);
        }
        if (player.heroId === 'knight' && player.skillActive > 0) {
          const perpX = -Math.sin(wAng);
          const perpY = Math.cos(wAng);
          SPRITES.drawWeapon(ctx, activeW, player.x + perpX * 9, player.y + perpY * 9, wAng, player.recoil);
          SPRITES.drawWeapon(ctx, activeW, player.x - perpX * 9, player.y - perpY * 9, wAng, player.recoil);
        } else {
          SPRITES.drawWeapon(ctx, activeW, player.x, player.y + 2, wAng, player.recoil);
        }
      }
      for (const mf of [muzzleFlash, muzzleFlashDual]) {
        if (mf.timer > 0) {
          const ms = mf.timer / 0.055;
          ctx.save();
          ctx.translate(mf.x, mf.y); ctx.rotate(mf.angle);
          ctx.globalAlpha = Math.min(1, ms * 1.4);
          ctx.fillStyle = mf.color;
          ctx.beginPath(); ctx.ellipse(3 * ms, 0, 9 * ms, 4.5 * ms, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(2 * ms, 0, 4.5 * ms, 2.2 * ms, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      if (player.weaponNameBanner && player.weaponNameBanner.timer > 0) {
        const wb = player.weaponNameBanner;
        const elapsed = wb.maxTimer - wb.timer;
        const popT = Math.min(1, elapsed / 0.14);
        const fadeAlpha = wb.timer < 0.35 ? Math.max(0, wb.timer / 0.35) : 1;
        const lift = 4 * (1 - Math.pow(1 - popT, 3));
        ctx.save();
        ctx.globalAlpha = fadeAlpha;
        ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.strokeText(wb.name, player.x, player.y - 24 - lift);
        ctx.fillStyle = wb.color;
        ctx.fillText(wb.name, player.x, player.y - 24 - lift);
        ctx.restore();
      }
    }

    // Batched bullet motion trails (single state switch, zero per-bullet shadowBlur)
    if (bullets.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 20) {
          const len = Math.min(24, spd * 0.044);
          const nx = b.vx / spd, ny = b.vy / spd;
          const bw = Math.max(2, b.r * 1.35);
          ctx.strokeStyle = b.color;
          ctx.globalAlpha = 0.24; ctx.lineWidth = bw * 0.5;
          ctx.beginPath(); ctx.moveTo(b.x - nx * len, b.y - ny * len); ctx.lineTo(b.x - nx * len * 0.42, b.y - ny * len * 0.42); ctx.stroke();
          ctx.globalAlpha = 0.55; ctx.lineWidth = bw * 0.88;
          ctx.beginPath(); ctx.moveTo(b.x - nx * len * 0.42, b.y - ny * len * 0.42); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.restore();

      // Bullet bodies with cheap translucent halo instead of GPU shadowBlur
      for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        const sh = b.shape;
        if (!sh || sh === 'plasma' || sh === 'orb') {
          const pulse = (sh === 'plasma' || sh === 'orb') ? (1 + Math.sin(globalTime * 18) * 0.14) : 1;
          const rad = (sh === 'plasma' || sh === 'orb') ? b.r * 1.25 * pulse : b.r;
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = b.color;
          ctx.beginPath(); ctx.arc(b.x, b.y, rad * 1.55, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.arc(b.x, b.y, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(b.x, b.y, rad * ((sh === 'plasma' || sh === 'orb') ? 0.48 : 0.42), 0, Math.PI * 2); ctx.fill();
          continue;
        }
        const ang = (b.vx !== 0 || b.vy !== 0) ? Math.atan2(b.vy, b.vx) : 0;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = b.color;
        if (sh === 'arrow') {
          ctx.rotate(ang);
          ctx.fillRect(-b.r * 2.1, -1.2, b.r * 3.4, 2.4);
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.moveTo(b.r * 2.1, 0);
          ctx.lineTo(b.r * 0.6, -b.r * 0.9);
          ctx.lineTo(b.r * 0.6, b.r * 0.9);
          ctx.closePath();
          ctx.fill();
        } else if (sh === 'missile') {
          ctx.rotate(ang);
          ctx.fillRect(-b.r * 1.6, -b.r * 0.72, b.r * 3.2, b.r * 1.44);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(-b.r * 1.7, 0, b.r * 0.65, 0, Math.PI * 2); ctx.fill();
        } else if (sh === 'saw') {
          ctx.rotate(globalTime * 16 + (b.age || 0) * 14);
          const teeth = 6;
          ctx.beginPath();
          for (let k = 0; k < teeth * 2; k++) {
            const rad = k % 2 === 0 ? b.r * 1.45 : b.r * 0.8;
            const ka = (k / (teeth * 2)) * Math.PI * 2;
            if (k === 0) ctx.moveTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
            else ctx.lineTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(0, 0, b.r * 0.42, 0, Math.PI * 2); ctx.fill();
        } else if (sh === 'star') {
          ctx.rotate(globalTime * 8);
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? b.r * 1.45 : b.r * 0.55;
            const ka = (k / 8) * Math.PI * 2;
            if (k === 0) ctx.moveTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
            else ctx.lineTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(0, 0, b.r * 0.35, 0, Math.PI * 2); ctx.fill();
        } else if (sh === 'ice') {
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(b.r * 1.8, 0);
          ctx.lineTo(0, -b.r * 0.85);
          ctx.lineTo(-b.r * 1.4, 0);
          ctx.lineTo(0, b.r * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath(); ctx.arc(0, 0, b.r * 0.36, 0, Math.PI * 2); ctx.fill();
        } else if (sh === 'flame') {
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, 0, b.r * 1.45, b.r * 0.92, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(b.r * 0.25, 0, b.r * 0.48, 0, Math.PI * 2); ctx.fill();
        } else if (sh === 'bolt') {
          ctx.rotate(ang);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = Math.max(2, b.r * 0.9);
          ctx.beginPath();
          ctx.moveTo(-b.r * 1.6, -b.r * 0.3);
          ctx.lineTo(-b.r * 0.2, b.r * 0.5);
          ctx.lineTo(b.r * 0.4, -b.r * 0.5);
          ctx.lineTo(b.r * 1.7, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Subtle ambient biome floating motes (golden dust / glacier snow / volcano embers)
    if (gameState === 'PLAYING' && world && halfW > 0 && halfH > 0) {
      const moteColor = biomeKey === 'glacier' ? '#e0f2fe' : biomeKey === 'volcano' ? '#fb923c' : '#fde68a';
      const spanW = halfW * 2;
      const spanH = halfH * 2;
      const leftX = cam.x - halfW;
      const topY = cam.y - halfH;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = moteColor;
      for (let m = 0; m < 16; m++) {
        const mx = leftX + (((m * 173.3 + globalTime * (12 + (m % 5) * 4)) % spanW) + spanW) % spanW;
        const my = topY + (((m * 97.7 + Math.sin(globalTime * 0.9 + m) * 28 + (biomeKey === 'glacier' ? globalTime * 18 : -globalTime * 10)) % spanH) + spanH) % spanH;
        const ma = 0.18 + 0.14 * Math.sin(globalTime * 2.2 + m * 1.7);
        ctx.globalAlpha = ma;
        const ms = 1.6 + (m % 3) * 0.8;
        ctx.fillRect(mx, my, ms, ms);
      }
      ctx.restore();
    }

    // VFX (decals, shells, slashes, lasers, lightnings, shockwaves, particles, floatTexts)
    VFX.render(ctx);

    // Auto-aim rotating red/gold target reticle in world space (mouse crosshair is drawn 1:1 in screen space below)
    if (gameState === 'PLAYING' && player && lockedEnemy && lockedEnemy.hp > 0) {
      ctx.save();
      const rPulse = Math.sin(globalTime * 10) * 1.8;
      const rr = lockedEnemy.r + 7 + rPulse;
      ctx.translate(lockedEnemy.x, lockedEnemy.y);
      ctx.rotate(globalTime * 2.2);
      ctx.lineWidth = 2;
      for (let q = 0; q < 4; q++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.strokeStyle = '#ff2a44';
        ctx.beginPath(); ctx.moveTo(rr - 5, -rr); ctx.lineTo(rr, -rr); ctx.lineTo(rr, -rr + 5); ctx.stroke();
        ctx.fillStyle = '#ffd54f'; ctx.fillRect(rr - 2, -rr - 1, 3, 3);
      }
      ctx.restore();
    }

    // In-World Floating [F] Interaction Tooltip above activeInteractable
    if (activeInteractable && player && typeof activeInteractable.x === 'number') {
      drawWorldInteractTooltip(ctx, activeInteractable.x, activeInteractable.y - 30, activeInteractable.shortLabel || activeInteractable.label);
    }

    ctx.restore();

    // Screen-space atmospheric & high-impact combat damage vignettes (zero gradient alloc)
    if (player && gameState === 'PLAYING') {
      const drawVig = (rgb, alpha) => {
        if (alpha <= 0.005) return;
        const bw = Math.round(Math.min(w, h) * 0.07);
        const outerA = (alpha * 0.55).toFixed(3);
        const innerA = (alpha * 0.22).toFixed(3);
        ctx.fillStyle = `rgba(${rgb}, ${outerA})`;
        ctx.fillRect(0, 0, w, bw);
        ctx.fillRect(0, h - bw, w, bw);
        ctx.fillRect(0, bw, bw, h - bw * 2);
        ctx.fillRect(w - bw, bw, bw, h - bw * 2);
        ctx.fillStyle = `rgba(${rgb}, ${innerA})`;
        ctx.fillRect(bw, bw, w - bw * 2, bw);
        ctx.fillRect(bw, h - bw * 2, w - bw * 2, bw);
        ctx.fillRect(bw, bw * 2, bw, h - bw * 4);
        ctx.fillRect(w - bw * 2, bw * 2, bw, h - bw * 4);
      };
      if (player.hp > 0 && player.hp <= 2) drawVig('200, 10, 30', 0.28 + Math.sin(globalTime * 7) * 0.12);
      if (player.freeze > 0) drawVig('90, 205, 255', 0.34);
      if (player.poison > 0) drawVig('55, 215, 70', 0.25);
      if (shieldHitFlash > 0) {
        const st = shieldHitFlash / 0.36;
        drawVig('56, 189, 248', st * 0.42);
        ctx.save();
        ctx.strokeStyle = `rgba(125, 211, 252, ${(st * 0.65).toFixed(3)})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, w - 4, h - 4);
        ctx.restore();
      }
      if (dmgFlash > 0) {
        const dtRatio = dmgFlash / 0.58;
        drawVig('245, 20, 42', dtRatio * 0.68);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 55, 75, ${(dtRatio * 0.85).toFixed(3)})`;
        ctx.lineWidth = 6 + (1 - dtRatio) * 6;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.restore();
      }
      if (shieldBreakFlash > 0) {
        const st = shieldBreakFlash / 0.58;
        drawVig('0, 229, 255', st * 0.52);
        ctx.save();
        ctx.strokeStyle = `rgba(165, 243, 252, ${(st * 0.88).toFixed(3)})`;
        ctx.lineWidth = 6 + (1 - st) * 8;
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.restore();
      }

      // Single crisp 1:1 screen-space pixel crosshair (zero double-cursor lag)
      if (!isAnyModalOpen() && mouse.inCanvas) {
        const sx = Math.round(mouse.x);
        const sy = Math.round(mouse.y);
        ctx.save();
        if (lockedEnemy && lockedEnemy.hp > 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
          ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
          ctx.beginPath();
          ctx.moveTo(sx - 12, sy); ctx.lineTo(sx - 5, sy);
          ctx.moveTo(sx + 5, sy); ctx.lineTo(sx + 12, sy);
          ctx.moveTo(sx, sy - 12); ctx.lineTo(sx, sy - 5);
          ctx.moveTo(sx, sy + 5); ctx.lineTo(sx, sy + 12);
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#fff8dc';
          ctx.stroke();
          ctx.fillStyle = '#ff3b3b';
          ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
        }
        ctx.restore();
      }
    }

    if (gameState === 'PLAYING' && world && !world.isLobby && (minimapDirty || minimapTimer >= 0.1)) {
      minimapTimer = 0;
      minimapDirty = false;
      renderMinimap();
    }
  }

  function renderTitleBg(w, h) {
    ctx.fillStyle = '#0b101d'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) {
      const x = ((i * 137 + globalTime * 20) % (w + 40)) - 20;
      const y = ((i * 97 + Math.sin(globalTime + i) * 32) % h + h) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.26)' : 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(x, y, 4, 4);
    }
  }

  function drawWorldInteractTooltip(c, tx, ty, text) {
    const bob = Math.sin(globalTime * 4.5) * 1.5;
    const py = ty + bob;
    c.save();
    c.font = 'bold 11px sans-serif';
    const labelW = c.measureText(text).width;
    const badgeW = 16;
    const gap = 5;
    const totalW = badgeW + gap + labelW;
    const startX = Math.round(tx - totalW / 2);
    const centerY = Math.round(py - 9);

    // Crisp pixel-beveled [F] keycap + outlined text (zero blur, zero capsule)
    c.fillStyle = '#090d16';
    c.fillRect(startX - 1, centerY - 8, badgeW + 2, 17);
    c.fillStyle = '#b45309';
    c.fillRect(startX, centerY - 7, badgeW, 15);
    c.fillStyle = '#facc15';
    c.fillRect(startX, centerY - 7, badgeW, 13);
    c.fillStyle = '#fef08a';
    c.fillRect(startX + 1, centerY - 6, badgeW - 2, 2);

    c.fillStyle = '#0f172a';
    c.font = '900 10px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('F', startX + badgeW / 2, centerY);

    c.font = 'bold 11px sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.lineWidth = 3.2;
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(5, 8, 16, 0.94)';
    c.strokeText(text, startX + badgeW + gap, centerY + 0.5);
    c.fillStyle = '#fff8eb';
    c.fillText(text, startX + badgeW + gap, centerY + 0.5);
    c.restore();
  }

  function renderMinimap() {
    const W = miniCanvas.width, H = miniCanvas.height;
    miniCtx.clearRect(0, 0, W, H);
    if (!world || world.isLobby || !world.rooms || !world.rooms.length) return;

    let minGx = Infinity, maxGx = -Infinity, minGy = Infinity, maxGy = -Infinity;
    const roomById = new Map();
    for (const r of world.rooms) {
      roomById.set(r.id, r);
      if (r.gx < minGx) minGx = r.gx;
      if (r.gx > maxGx) maxGx = r.gx;
      if (r.gy < minGy) minGy = r.gy;
      if (r.gy > maxGy) maxGy = r.gy;
    }
    const cols = maxGx - minGx + 1;
    const rows = maxGy - minGy + 1;
    const pad = 16;
    const baseW = 38, baseH = 28, baseGap = 12;
    const rawW = cols * baseW + (cols - 1) * baseGap;
    const rawH = rows * baseH + (rows - 1) * baseGap;
    const scale = Math.min(1, (W - pad * 2) / Math.max(1, rawW), (H - pad * 2) / Math.max(1, rawH));

    const cw = Math.floor(baseW * scale);
    const ch = Math.floor(baseH * scale);
    const gap = Math.max(5, Math.floor(baseGap * scale));
    const totalW = cols * cw + (cols - 1) * gap;
    const totalH = rows * ch + (rows - 1) * gap;
    const ox = Math.floor((W - totalW) * 0.5);
    const oy = Math.floor((H - totalH) * 0.5);

    const roomPos = (r) => ({
      x: ox + (r.gx - minGx) * (cw + gap),
      y: oy + (r.gy - minGy) * (ch + gap)
    });

    // Crisp pixel corridor connectors
    miniCtx.save();
    miniCtx.strokeStyle = 'rgba(148, 184, 232, 0.72)';
    miniCtx.lineWidth = Math.max(3, Math.round(5 * scale));
    for (const c of world.corridors || []) {
      const rA = roomById.get(c.fromRoomId);
      const rB = roomById.get(c.toRoomId);
      if (rA && rB) {
        const pA = roomPos(rA);
        const pB = roomPos(rB);
        miniCtx.beginPath();
        miniCtx.moveTo(Math.round(pA.x + cw * 0.5), Math.round(pA.y + ch * 0.5));
        miniCtx.lineTo(Math.round(pB.x + cw * 0.5), Math.round(pB.y + ch * 0.5));
        miniCtx.stroke();
      }
    }
    miniCtx.restore();

    const ROOM_STYLE = {
      start:    { fill: '#1d4ed8', border: '#93c5fd', icon: 'S',  iconCol: '#eff6ff' },
      combat:   { fill: '#334155', border: '#94a3b8', icon: '',   iconCol: '#f8fafc' },
      cleared:  { fill: '#1e293b', border: '#64748b', icon: '✓',  iconCol: '#86efac' },
      treasure: { fill: '#b45309', border: '#fcd34d', icon: '★',  iconCol: '#fef3c7' },
      shop:     { fill: '#0f766e', border: '#5eead4', icon: '$',  iconCol: '#ccfbf1' },
      special:  { fill: '#6d28d9', border: '#c4b5fd', icon: '!',  iconCol: '#ede9fe' },
      boss:     { fill: '#991b1b', border: '#fca5a5', icon: 'B',  iconCol: '#fee2e2' },
      portal:   { fill: '#0891b2', border: '#67e8f9', icon: '◎',  iconCol: '#ecfeff' },
      sanctuary:{ fill: '#0284c7', border: '#fde047', icon: '◆',  iconCol: '#fef08a' }
    };

    const pulse = 0.5 + 0.5 * Math.sin(globalTime * 7.5);
    const iconSize = Math.max(11, Math.round(14 * scale));

    for (const r of world.rooms) {
      const { x, y } = roomPos(r);
      const isActive = Boolean(activeRoom && r.id === activeRoom.id);
      const styleKey = (r.type === 'combat' && r.cleared) ? 'cleared' : (ROOM_STYLE[r.type] ? r.type : 'combat');
      const st = ROOM_STYLE[styleKey];

      miniCtx.save();
      if (!r.visited && !isActive) miniCtx.globalAlpha = 0.55;
      miniCtx.fillStyle = isActive ? '#ca8a04' : st.fill;
      miniCtx.fillRect(x, y, cw, ch);
      miniCtx.fillStyle = 'rgba(255,255,255,0.14)';
      miniCtx.fillRect(x + 1, y + 1, cw - 2, 2);
      miniCtx.lineWidth = isActive ? 2.5 : 1.5;
      miniCtx.strokeStyle = isActive ? '#fef08a' : st.border;
      miniCtx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
      miniCtx.restore();

      if (isActive) {
        miniCtx.save();
        miniCtx.strokeStyle = `rgba(254, 240, 138, ${(0.35 + 0.55 * pulse).toFixed(2)})`;
        miniCtx.lineWidth = 2;
        const expand = Math.round(2 + pulse * 3);
        miniCtx.strokeRect(x - expand + 0.5, y - expand + 0.5, cw + expand * 2 - 1, ch + expand * 2 - 1);

        const pcx = Math.round(x + cw * 0.5);
        const pcy = Math.round(y + ch * 0.5);
        const pinR = Math.max(4, Math.round(5 * scale));
        miniCtx.fillStyle = '#ffffff';
        miniCtx.strokeStyle = '#0f172a';
        miniCtx.lineWidth = 1.6;
        miniCtx.beginPath();
        miniCtx.moveTo(pcx, pcy - pinR);
        miniCtx.lineTo(pcx + pinR, pcy);
        miniCtx.lineTo(pcx, pcy + pinR);
        miniCtx.lineTo(pcx - pinR, pcy);
        miniCtx.closePath();
        miniCtx.fill();
        miniCtx.stroke();
        miniCtx.restore();
      } else if (st.icon) {
        miniCtx.save();
        if (!r.visited) miniCtx.globalAlpha = 0.65;
        miniCtx.font = `800 ${iconSize}px "Segoe UI", sans-serif`;
        miniCtx.textAlign = 'center';
        miniCtx.textBaseline = 'middle';
        miniCtx.fillStyle = st.iconCol;
        miniCtx.fillText(st.icon, Math.round(x + cw * 0.5), Math.round(y + ch * 0.5) + 0.5);
        miniCtx.restore();
      }
    }
  }

  // ============================================================
  // HUD & INPUTS
  // ============================================================
  const hudCache = { hp: '', sh: '', en: '', coins: -1, gems: -1, wIdx: -1, w0Id: null, w1Id: null, skill: '', buffSig: '' };
  function updateHUD() {
    if (!player) return;
    const hpStr = `${Math.ceil(player.hp)}/${player.maxHp}`;
    if (hudCache.hp !== hpStr) {
      hudCache.hp = hpStr;
      dom.hpFill.style.width = `${(player.hp / player.maxHp) * 100}%`;
      dom.hpText.textContent = hpStr;
    }
    const shStr = `${Math.ceil(player.shield)}/${player.maxShield}`;
    if (hudCache.sh !== shStr) {
      hudCache.sh = shStr;
      dom.shFill.style.width = `${(player.shield / player.maxShield) * 100}%`;
      dom.shText.textContent = shStr;
    }
    const enStr = `${Math.floor(player.energy)}/${player.maxEnergy}`;
    if (hudCache.en !== enStr) {
      hudCache.en = enStr;
      dom.enFill.style.width = `${(player.energy / player.maxEnergy) * 100}%`;
      dom.enText.textContent = enStr;
    }
    if (hudCache.coins !== player.coins) {
      hudCache.coins = player.coins;
      dom.coinsVal.textContent = player.coins;
    }
    if (hudCache.gems !== saveData.gems) {
      hudCache.gems = saveData.gems;
      dom.gemsVal.textContent = saveData.gems;
    }

    const w0 = player.weapons[0], w1 = player.weapons[1];
    const w0Id = w0 ? `${w0.id}:${w0.dmg}:${w0.energy}` : '';
    const w1Id = w1 ? `${w1.id}:${w1.dmg}:${w1.energy}` : '';
    if (hudCache.wIdx !== player.weaponIdx) {
      hudCache.wIdx = player.weaponIdx;
      dom.wSlot0.classList.toggle('active', player.weaponIdx === 0);
      dom.wSlot1.classList.toggle('active', player.weaponIdx === 1);
    }
    if (hudCache.w0Id !== w0Id) {
      hudCache.w0Id = w0Id;
      if (dom.w0Icon) SPRITES.drawWeaponToCanvas(dom.w0Icon, w0 || null);
      if (w0) {
        dom.w0Name.textContent = w0.name; dom.w0Name.style.color = DATA.RARITY_COLOR[w0.rarity] || '#fff';
        dom.w0Dmg.textContent = `傷 ${w0.dmg}`; dom.w0En.innerHTML = `${UI_ICONS.svg('energy', 12)}${w0.energy}`;
      }
    }
    if (hudCache.w1Id !== w1Id) {
      hudCache.w1Id = w1Id;
      if (dom.w1Icon) SPRITES.drawWeaponToCanvas(dom.w1Icon, w1 || null);
      if (w1) {
        dom.w1Name.textContent = w1.name; dom.w1Name.style.color = DATA.RARITY_COLOR[w1.rarity] || '#fff';
        dom.w1Dmg.textContent = `傷 ${w1.dmg}`; dom.w1En.innerHTML = `${UI_ICONS.svg('energy', 12)}${w1.energy}`;
      } else {
        dom.w1Name.textContent = '空欄位'; dom.w1Name.style.color = '#64748b';
        dom.w1Dmg.textContent = '-'; dom.w1En.textContent = '-';
      }
    }
    if (hudCache.skill !== player.def.skillName) {
      hudCache.skill = player.def.skillName;
      dom.skillLabel.textContent = player.def.skillName;
    }
    const buffSig = `${player.buffs.join(',')}|${player.drinks.map(d => d.name).join(',')}|${player.statueBuff ? 1 : 0}`;
    if (hudCache.buffSig !== buffSig) {
      hudCache.buffSig = buffSig;
      const pills = [];
      for (const id of player.buffs) {
        const b = DATA.BUFFS.find(x => x.id === id);
        if (b) pills.push(`<span class="buff-pill" title="${b.name}">${UI_ICONS.svg(b.icon, 16)}</span>`);
      }
      for (const dr of player.drinks) pills.push(`<span class="buff-pill" title="${dr.name}">${UI_ICONS.svg(dr.icon, 16)}</span>`);
      if (player.statueBuff) pills.push(`<span class="buff-pill" title="雕像祝福">${UI_ICONS.svg('statue', 16)}</span>`);
      dom.buffsRow.innerHTML = pills.join('');
    }
  }

  function switchWeapon() {
    if (!player || !player.weapons[1]) return;
    player.weaponIdx = player.weaponIdx === 0 ? 1 : 0;
    AUDIO.play('coin');
    showOverheadWeaponName(player.weapons[player.weaponIdx]);
    updateHUD();
  }

  function addShake(mag, dur) { shakeMag = Math.max(shakeMag, mag); shakeTime = Math.max(shakeTime, dur); }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function angleDiff(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
  function circleRectHit(cx, cy, cr, rx, ry, rw, rh) { return dist(cx, cy, clamp(cx, rx, rx + rw), clamp(cy, ry, ry + rh)) < cr; }
  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    if (len2 === 0) return dist(px, py, x1, y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
    return dist(px, py, x1 + t * dx, y1 + t * dy);
  }
  function hasLineOfSight(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 16));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (!world.isWalkable(x0 + dx * t, y0 + dy * t, 2, false)) return false;
    }
    return true;
  }

  function clampLobbyCamera(targetX, targetY) {
    if (!world) return { x: targetX, y: targetY };
    const halfVisW = (canvas.width * 0.5) / cam.zoom;
    const halfVisH = (canvas.height * 0.5) / cam.zoom;
    return {
      x: halfVisW >= world.width * 0.5 ? world.width * 0.5 : clamp(targetX, halfVisW, world.width - halfVisW),
      y: halfVisH >= world.height * 0.5 ? world.height * 0.5 : clamp(targetY, halfVisH, world.height - halfVisH)
    };
  }

  function updateCameraZoom() {
    const cw = Math.max(320, canvas.width || window.innerWidth || 1280);
    const ch = Math.max(240, canvas.height || window.innerHeight || 720);
    if (gameState === 'LOBBY' && world && world.isLobby) {
      // Fit the entire 640x416 Living Room cleanly inside the screen with breathing room
      const z = Math.min(cw / (world.width + 32), ch / (world.height + 56));
      cam.zoom = Number.isFinite(z) && z > 0 ? Math.max(0.6, z) : 1.5;
      cam.x = world.width * 0.5;
      cam.y = world.height * 0.5;
    } else {
      const z = clamp(Math.min(cw / 660, ch / 480), 0.85, 1.65);
      cam.zoom = Number.isFinite(z) ? z : 1.1;
    }
  }

  function resizeCanvas() {
    const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : null;
    const rw = rect && rect.width >= 100 ? rect.width : (window.innerWidth || 1280);
    const rh = rect && rect.height >= 100 ? rect.height : (window.innerHeight || 720);
    canvas.width = Math.max(320, Math.floor(rw));
    canvas.height = Math.max(240, Math.floor(rh));
    updateCameraZoom();
  }
  window.addEventListener('resize', resizeCanvas);

  window.addEventListener('keydown', (e) => {
    AUDIO.init();
    keys[e.code] = true;
    if (e.code === 'KeyQ' || e.code === 'Tab') { e.preventDefault(); switchWeapon(); }
    if (e.code === 'Space' || e.code === 'KeyF') {
      if (gameState === 'LOBBY' || gameState === 'PLAYING') { e.preventDefault(); executeInteract(); }
    }
    if (e.code === 'KeyE') {
      if (gameState === 'LOBBY' || gameState === 'PLAYING') { e.preventDefault(); triggerSkill(); }
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (dom.heroCardPopup && dom.heroCardPopup.classList.contains('open')) {
        closeHeroCardPopup();
      } else if (dom.tutorialModal && dom.tutorialModal.classList.contains('open')) {
        dom.tutorialModal.classList.remove('open');
        if (gameState === 'PAUSED') dom.pauseModal.classList.add('open');
      } else if (dom.heroModal.classList.contains('open')) {
        dom.heroModal.classList.remove('open');
        if (gameState === 'PAUSED') dom.pauseModal.classList.add('open');
      } else if (dom.drinkModal.classList.contains('open')) {
        dom.drinkModal.classList.remove('open');
      } else if (gameState === 'PLAYING' || gameState === 'LOBBY') {
        openPauseMenu();
      } else if (gameState === 'PAUSED') {
        closePauseMenu();
      }
      syncCanvasCursor();
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  canvas.addEventListener('mouseenter', () => { mouse.inCanvas = true; syncCanvasCursor(); });
  canvas.addEventListener('mouseleave', () => { mouse.inCanvas = false; canvas.style.cursor = 'default'; });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.inCanvas = true;
    mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top;
    mouse.worldX = cam.x + (mouse.x - canvas.width / 2) / cam.zoom;
    mouse.worldY = cam.y + (mouse.y - canvas.height / 2) / cam.zoom;
    mouse.movedRecently = 1.2;
  });
  function findHeroSpotAt(wx, wy) {
    if (!world || !world.isLobby || !world.heroSpots) return null;
    let bestId = null, bestD = 30;
    for (const s of world.heroSpots) {
      if (player && s.id === player.heroId) continue;
      const d = dist(wx, wy, s.x, s.y);
      if (d < bestD) { bestD = d; bestId = s.id; }
    }
    return bestId;
  }

  canvas.addEventListener('mousedown', (e) => {
    AUDIO.init();
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.worldX = cam.x + (mouse.x - canvas.width / 2) / cam.zoom;
    mouse.worldY = cam.y + (mouse.y - canvas.height / 2) / cam.zoom;
    if (e.button === 0 && gameState === 'LOBBY' && world && world.isLobby) {
      const hitHero = findHeroSpotAt(mouse.worldX, mouse.worldY);
      if (hitHero) {
        openHeroCardPopup(hitHero);
        return;
      }
      if (!lobbySelected) return;
    }
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) triggerSkill();
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', () => switchWeapon(), { passive: true });

  // Buttons
  const btnStartLobby = document.getElementById('btn-start-lobby');
  if (btnStartLobby) btnStartLobby.addEventListener('click', () => { AUDIO.init(); enterLobby(); });
  const btnQuickStart = document.getElementById('btn-quick-start');
  if (btnQuickStart) btnQuickStart.addEventListener('click', () => { AUDIO.init(); startFreshQuickRun(); });
  document.getElementById('btn-close-hero').addEventListener('click', () => {
    dom.heroModal.classList.remove('open');
    if (gameState === 'PAUSED') {
      dom.pauseModal.classList.add('open');
    }
    syncCanvasCursor();
  });
  document.getElementById('btn-close-drink').addEventListener('click', () => { dom.drinkModal.classList.remove('open'); syncCanvasCursor(); });
  document.getElementById('btn-hero-enter').addEventListener('click', () => enterDungeonFromLobby());
  document.getElementById('btn-upgrade-hero').addEventListener('click', () => {
    const id = saveData.selectedHero;
    const cur = getHeroUpgrade(id);
    if (cur >= 5) { showToast('已達最高強化等級！'); return; }
    const cost = 150 + cur * 100;
    if (saveData.gems < cost) { showToast(`藍幣不足！(需要 ${cost} 藍幣)`); return; }
    saveData.gems -= cost;
    saveData.upgrades[id] = cur + 1;
    persistSave();
    AUDIO.play('chest');
    switchLobbyHero(id);
    renderHeroGrid(false);
    showToast('英雄強化成功！屬性永久提升！');
  });

  if (dom.heroCardPopup) {
    dom.heroCardPopup.addEventListener('click', (e) => {
      if (e.target === dom.heroCardPopup) closeHeroCardPopup();
    });
  }
  if (dom.btnHcClose) dom.btnHcClose.addEventListener('click', () => closeHeroCardPopup());
  if (dom.btnHcConfirm) dom.btnHcConfirm.addEventListener('click', () => confirmHeroCardSelection());
  if (dom.btnHcUpgrade) dom.btnHcUpgrade.addEventListener('click', () => {
    if (!inspectedHeroId) return;
    const id = inspectedHeroId;
    const cur = getHeroUpgrade(id);
    if (cur >= 5) { showToast('已達最高強化等級！'); return; }
    const cost = 150 + cur * 100;
    if (saveData.gems < cost) { showToast(`藍幣不足！(需要 ${cost} 藍幣)`); return; }
    saveData.gems -= cost;
    saveData.upgrades[id] = cur + 1;
    persistSave();
    AUDIO.play('chest');
    dom.gemsVal.textContent = saveData.gems;
    if (lobbySelected && player && player.heroId === id) switchLobbyHero(id);
    openHeroCardPopup(id);
    showToast('英雄強化成功！屬性永久提升！');
  });

  dom.wSlot0.addEventListener('click', () => { if (player && player.weaponIdx !== 0) { player.weaponIdx = 0; showOverheadWeaponName(player.weapons[0]); updateHUD(); } });
  dom.wSlot1.addEventListener('click', () => { if (player && player.weapons[1] && player.weaponIdx !== 1) { player.weaponIdx = 1; showOverheadWeaponName(player.weapons[1]); updateHUD(); } });
  dom.skillBtn.addEventListener('click', () => triggerSkill());
  dom.interactBtn.addEventListener('click', () => executeInteract());
  document.getElementById('btn-autoaim').addEventListener('click', (e) => { autoAim = !autoAim; const btn = e.currentTarget; btn.innerHTML = UI_ICONS.svg(autoAim ? 'autoaim' : 'aim_off', 18); btn.classList.toggle('off', !autoAim); });
  document.getElementById('btn-mute').addEventListener('click', (e) => { AUDIO.toggleMute(); const btn = e.currentTarget; btn.innerHTML = UI_ICONS.svg(AUDIO.muted ? 'sfx_off' : 'sfx_on', 18); btn.classList.toggle('off', AUDIO.muted); });
  document.getElementById('btn-bgm').addEventListener('click', (e) => { AUDIO.toggleBgm(); const btn = e.currentTarget; btn.innerHTML = UI_ICONS.svg(AUDIO.bgmMuted ? 'bgm_off' : 'bgm', 18); btn.classList.toggle('off', AUDIO.bgmMuted); });
  document.getElementById('btn-touch-toggle').addEventListener('click', () => dom.touchWrap.classList.toggle('active'));
  document.getElementById('btn-pause').addEventListener('click', () => {
    if (gameState === 'PLAYING' || gameState === 'LOBBY') {
      openPauseMenu();
    }
  });
  document.getElementById('btn-resume').addEventListener('click', () => closePauseMenu());
  const btnPauseTutorial = document.getElementById('btn-pause-tutorial');
  if (btnPauseTutorial) btnPauseTutorial.addEventListener('click', () => {
    dom.pauseModal.classList.remove('open');
    if (dom.tutorialModal) dom.tutorialModal.classList.add('open');
    syncCanvasCursor();
  });
  const btnCloseTutorial = document.getElementById('btn-close-tutorial');
  if (btnCloseTutorial) btnCloseTutorial.addEventListener('click', () => {
    if (dom.tutorialModal) dom.tutorialModal.classList.remove('open');
    if (gameState === 'PAUSED') dom.pauseModal.classList.add('open');
    syncCanvasCursor();
  });
  document.getElementById('btn-pause-hero').addEventListener('click', () => { dom.pauseModal.classList.remove('open'); openHeroModal(); });
  document.getElementById('btn-back-lobby').addEventListener('click', () => enterLobby());
  const btnBackTitle = document.getElementById('btn-back-title');
  if (btnBackTitle) btnBackTitle.addEventListener('click', () => returnToTitle());
  document.getElementById('btn-end-lobby').addEventListener('click', () => { finalizeRunRewards(gameState === 'VICTORY', runStats.pendingEndGems); enterLobby(); });
  if (dom.btnEndRevive) dom.btnEndRevive.addEventListener('click', () => revivePlayerWithGems());

  // Touch Controls
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) dom.touchWrap.classList.add('active');
  dom.joyZone.addEventListener('touchstart', (e) => { AUDIO.init(); const t = e.changedTouches[0]; joy.active = true; joy.id = t.identifier; updateJoy(t); }, { passive: false });
  dom.joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joy.id) updateJoy(t); }, { passive: false });
  const endJoy = (e) => { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.active = false; joy.dx = 0; joy.dy = 0; dom.joyKnob.style.transform = 'translate(-50%,-50%)'; } };
  dom.joyZone.addEventListener('touchend', endJoy); dom.joyZone.addEventListener('touchcancel', endJoy);
  function updateJoy(touch) {
    const r = dom.joyZone.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, maxR = r.width * 0.38;
    let dx = touch.clientX - cx, dy = touch.clientY - cy, d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joy.dx = dx / maxR; joy.dy = dy / maxR;
    dom.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }
  const tAtk = document.getElementById('t-attack');
  tAtk.addEventListener('touchstart', (e) => { e.preventDefault(); AUDIO.init(); touchFire = true; }, { passive: false });
  tAtk.addEventListener('touchend', () => { touchFire = false; }); tAtk.addEventListener('touchcancel', () => { touchFire = false; });
  document.getElementById('t-skill').addEventListener('touchstart', (e) => { e.preventDefault(); AUDIO.init(); triggerSkill(); }, { passive: false });
  document.getElementById('t-switch').addEventListener('touchstart', (e) => { e.preventDefault(); switchWeapon(); }, { passive: false });
  document.getElementById('t-interact').addEventListener('touchstart', (e) => { e.preventDefault(); executeInteract(); }, { passive: false });

  // Main Loop (resilient rAF scheduling so a transient error can never freeze the canvas black)
  let lastTs = 0, rafId = null;
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    try {
      update(dt);
      render();
    } catch (err) {
      console.error('[SK loop error]', err);
    }
  }

  SK.ENGINE = {
    enterLobby,
    enterDungeonFromLobby,
    loadStage,
    openBuffModal,
    openHeroCardPopup,
    openPauseMenu,
    closePauseMenu,
    endRun,
    revivePlayerWithGems,
    getState: () => ({ gameState, lobbySelected, stage, world, player, cam, runStats, saveData })
  };

  function bootGame() {
    UI_ICONS.mountAll(document);
    SPRITES.init();
    resizeCanvas();
    if (dom.gemsVal) dom.gemsVal.textContent = saveData.gems;
    if (rafId) cancelAnimationFrame(rafId);
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootGame);
  } else {
    bootGame();
  }
  window.addEventListener('load', resizeCanvas);
})();
