(function () {
  'use strict';

  window.SK = window.SK || {};

  // =========================================================================
  // CORE PIXEL-MATRIX SPRITE BAKER
  // =========================================================================
  const OUTLINE = '#0f1420';
  let initialized = false;
  let detectedTileSize = 40;

  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return c;
  }

  /**
   * Renders a pixel-art ASCII grid onto an offscreen <canvas>.
   * Characters '.' and ' ' are transparent.
   */
  function bakeSprite(grid, palette, scale) {
    const s = Math.max(1, Math.floor(scale || 2));
    const h = grid.length;
    const w = grid[0].length;
    const canvas = createCanvas(w * s, h * s);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let r = 0; r < h; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(c * s, r * s, s, s);
      }
    }
    return canvas;
  }

  /**
   * Bakes a crisp solid-color silhouette of a sprite grid (for hit-flash / freeze).
   */
  function bakeMask(grid, color, scale) {
    const s = Math.max(1, Math.floor(scale || 2));
    const h = grid.length;
    const w = grid[0].length;
    const canvas = createCanvas(w * s, h * s);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = color;

    for (let r = 0; r < h; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        ctx.fillRect(c * s, r * s, s, s);
      }
    }
    return canvas;
  }

  /**
   * Bakes a 2-frame sprite entry along with pre-baked white flash & ice masks.
   */
  function bakeAnimPair(frames, palette, scale) {
    return {
      frames: frames.map(g => bakeSprite(g, palette, scale)),
      flash: frames.map(g => bakeMask(g, '#ffffff', scale)),
      ice: frames.map(g => bakeMask(g, 'rgba(130, 232, 255, 0.72)', scale)),
      w: frames[0][0].length * scale,
      h: frames[0].length * scale
    };
  }

  function getTileSize() {
    if (window.SK) {
      const t = window.SK.TILE || window.SK.TILE_SIZE ||
        (window.SK.CONFIG && window.SK.CONFIG.TILE) ||
        (window.SK.CFG && window.SK.CFG.TILE);
      if (typeof t === 'number' && t > 8) return t;
    }
    return detectedTileSize;
  }

  function hash2D(x, y, seed) {
    let n = (x * 374761393 + y * 668265263 + (seed || 0) * 1442695041) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0);
  }

  // =========================================================================
  // HERO PIXEL ART GRIDS (16x16, 2 frames each)
  // =========================================================================
  const HERO_DEFS = {
    knight: {
      palette: {
        o: OUTLINE,
        r: '#e63946', R: '#9e1c28', p: '#ff7582', // red plume & cape accent
        s: '#d8e2ec', S: '#9fb0c2', d: '#64748b', h: '#ffffff', // steel armor
        v: '#1b2234', // dark visor
        b: '#3b6ea5', B: '#254870', // tunic/cape
        g: '#f4c542' // gold belt buckle
      },
      frames: [
        [
          '......oo........',
          '.....orpo.......',
          '....oorrro......',
          '...oohsssoo.....',
          '..oohsssssso....',
          '..oosvvvvvso....',
          '..oosvsvsvso....',
          '..ooSsssssSo....',
          '..oRooooooSo....',
          '.oRboshsssoSo...',
          '.oRboshsssoSo...',
          '..oBoSgSSSoo....',
          '..ooobbbbbbo....',
          '....ooSSSoo.....',
          '....ood.doo.....',
          '....oo...oo.....'
        ],
        [
          '.......oo.......',
          '......orpo......',
          '.....oorrro.....',
          '...oohsssoo.....',
          '..oohsssssso....',
          '..oosvvvvvso....',
          '..oosvsvsvso....',
          '..ooSsssssSo....',
          '.oRoooooooSo....',
          '.oRboshsssoSo...',
          '..oBoshsssoSo...',
          '..oo.SgSSSoo....',
          '....oobbbbbo....',
          '....ooSSSoo.....',
          '...ood...doo....',
          '...oo.....oo....'
        ]
      ]
    },

    rogue: {
      palette: {
        o: OUTLINE,
        b: '#2b6cb0', B: '#1a4373', l: '#4ea0eb', // blue hood & cloak
        c: '#38bdf8', C: '#0284c7', // cyan scarf
        w: '#f1f5f9', W: '#cbd5e1', // white spiky hair
        k: '#ffdbb5', K: '#e0ad7e', // skin
        e: '#1e293b', // eyes
        t: '#475569', d: '#334155' // boots/leather
      },
      frames: [
        [
          '.....ooooo......',
          '....olbbbbo.....',
          '...olbbbbblo....',
          '..oobwwwwwbo....',
          '..obwWwwwWbo....',
          '..obwkekekbo....',
          '..obkKKKKkbo....',
          '..ooccccccco....',
          '.oCccbbbbcco....',
          '.oCo.obbbbo.....',
          '..oo.oBbbBo.....',
          '.....oBttBo.....',
          '.....oddddo.....',
          '.....oo..oo.....',
          '....oot..too....',
          '....oo....oo....'
        ],
        [
          '.....ooooo......',
          '....olbbbbo.....',
          '...olbbbbblo....',
          '..oobwwwwwbo....',
          '..obwWwwwWbo....',
          '..obwkekekbo....',
          '..obkKKKKkbo....',
          '.oooccccccco....',
          'oCcccbbbbcco....',
          '.ooo.obbbbo.....',
          '.....oBbbBo.....',
          '.....oBttBo.....',
          '.....oddddo.....',
          '....oot..too....',
          '....oo....oo....',
          '................'
        ]
      ]
    },

    wizard: {
      palette: {
        o: OUTLINE,
        p: '#7c3aed', P: '#4c1d95', l: '#a78bfa', // purple hat & robe
        g: '#fbbf24', G: '#d97706', // gold band & trim
        v: '#141126', // shadowed face
        e: '#fde047', // glowing yellow eyes
        c: '#38bdf8' // arcane gem
      },
      frames: [
        [
          '........ooo.....',
          '.......olpo.....',
          '......olppo.....',
          '.....olppppo....',
          '....olpppppo....',
          '...ooggggggoo...',
          '.oooppppppppooo.',
          '..ooovvvvvvooo..',
          '...oovevvevoo...',
          '...oovvvvvvoo...',
          '...oopgppgpoo...',
          '..ooPpplppPpoo..',
          '..oPpppcpppPpo..',
          '...oPppppppPo...',
          '....ooP..Poo....',
          '....oo....oo....'
        ],
        [
          '.........ooo....',
          '........olpo....',
          '......oolppo....',
          '.....olppppo....',
          '....olpppppo....',
          '...ooggggggoo...',
          '.oooppppppppooo.',
          '..ooovvvvvvooo..',
          '...oovevvevoo...',
          '...oovvvvvvoo...',
          '...oopgppgpoo...',
          '..ooPpplppPpoo..',
          '..oPpppcpppPpo..',
          '...oPppppppPo...',
          '...ooP....Poo...',
          '...oo......oo...'
        ]
      ]
    },

    assassin: {
      palette: {
        o: OUTLINE,
        d: '#272c3a', D: '#181c26', s: '#475569', // dark ninja hood & suit
        r: '#ef4444', R: '#991b1b', p: '#fca5a5', // crimson scarf
        k: '#f8d9c0', // narrow face slit
        e: '#ffffff', E: '#ef4444', // fierce eyes
        b: '#64748b' // steel wraps
      },
      frames: [
        [
          '....oooooo......',
          '...osdddddo.....',
          '..osdddddddo....',
          '..oddddddddo....',
          '..odkEkkEkdo....',
          '..oddkkkkddo....',
          '..oorrrrrrro....',
          '.oRrrddddrro....',
          'oRro.oddddo.....',
          '.oo..oDddDo.....',
          '....ooDbDboo....',
          '....oDddddDo....',
          '.....oDddDo.....',
          '.....oo..oo.....',
          '....ooD..Doo....',
          '....oo....oo....'
        ],
        [
          '....oooooo......',
          '...osdddddo.....',
          '..osdddddddo....',
          '..oddddddddo....',
          '..odkEkkEkdo....',
          '..oddkkkkddo....',
          '.ooorrrrrrro....',
          'oRrrrddddrro....',
          '.ooo.oddddo.....',
          '....ooDddDoo....',
          '....oDDbDbDo....',
          '.....oDddDo.....',
          '.....oo..oo.....',
          '....ooD..Doo....',
          '....oo....oo....',
          '................'
        ]
      ]
    },

    paladin: {
      palette: {
        o: OUTLINE,
        s: '#e2e8f0', S: '#94a3b8', h: '#ffffff', // silver helm
        g: '#facc15', G: '#ca8a04', // gold trim & cross
        v: '#1e293b', // visor slit
        b: '#2563eb', B: '#1d4ed8', // royal blue cape/tabard
        w: '#f8fafc' // white tabard
      },
      frames: [
        [
          '....oooooo......',
          '...oghhhhgo.....',
          '..oshsssssho....',
          '..osssggssso....',
          '..osvvggvvso....',
          '..osssggssso....',
          '..oSssggssSo....',
          '.oogooooooogo...',
          'ogGgowbbwogGgo..',
          'oGGgowbbwoGGgo..',
          '.oo.owggwo.oo...',
          '...oBwwwwBo.....',
          '...oBSSSSBo.....',
          '....ooSSoo......',
          '....ooS.Soo.....',
          '....oo...oo.....'
        ],
        [
          '....oooooo......',
          '...oghhhhgo.....',
          '..oshsssssho....',
          '..osssggssso....',
          '..osvvggvvso....',
          '..osssggssso....',
          '..oSssggssSo....',
          '.oogooooooogo...',
          'ogGgowbbwogGgo..',
          'oGGgowbbwoGGgo..',
          '.oo.owggwo.oo...',
          '...oBwwwwBo.....',
          '...oBSSSSBo.....',
          '...ooS...Soo....',
          '...oo.....oo....',
          '................'
        ]
      ]
    },

    alchemist: {
      palette: {
        o: OUTLINE,
        g: '#16a34a', G: '#14532d', l: '#4ade80', // green hood & cloak
        m: '#334155', M: '#1e293b', // gas mask
        e: '#bef264', E: '#84cc16', h: '#ffffff', // glowing lime goggles
        b: '#78350f', p: '#22c55e' // leather belt & potion vial
      },
      frames: [
        [
          '....oooooo......',
          '...olgggggo.....',
          '..olgggggggo....',
          '..ogmmmmmmgo....',
          '..ogmheehmgo....',
          '..ogmEEmmEgo....',
          '..ogmmMMmmgo....',
          '..ooGmmmmGoo....',
          '..oGggggggGo....',
          '.oGggbbbbggGo...',
          '.oGgbbppbbgGo...',
          '..oGggggggGo....',
          '...oGGGGGGoo....',
          '....ooMMoo......',
          '....ooM.Moo.....',
          '....oo...oo.....'
        ],
        [
          '....oooooo......',
          '...olgggggo.....',
          '..olgggggggo....',
          '..ogmmmmmmgo....',
          '..ogmheehmgo....',
          '..ogmEEmmEgo....',
          '..ogmmMMmmgo....',
          '..ooGmmmmGoo....',
          '..oGggggggGo....',
          '.oGggbbbbggGo...',
          '.oGgbbppbbgGo...',
          '..oGggggggGo....',
          '...oGGGGGGoo....',
          '...ooM...Moo....',
          '...oo.....oo....',
          '................'
        ]
      ]
    }
  };

  // =========================================================================
  // PET (CAT) & MERCENARY
  // =========================================================================
  const PET_DEF = {
    palette: {
      o: OUTLINE,
      a: '#f59e0b', A: '#d97706', s: '#92400e', // orange tabby & stripes
      c: '#fef3c7', // cream belly/muzzle
      p: '#fda4af', // pink nose/inner ear
      e: '#0f172a' // eyes
    },
    frames: [
      [
        '..............',
        '..oo......oo..',
        '.oapo....opao.',
        '.oaaooooooaao.',
        '.oaasaaasaao..',
        '.oaaaaaaaaao..',
        '.oaaeaacaeao..',
        '..oaaaccaao.oo',
        '..oaaaAAaaaoao',
        '..oaasAAasaaao',
        '..oaaacccaaao.',
        '...ooaAAaooo..',
        '...ooa..aoo...',
        '...oo....oo...'
      ],
      [
        '..............',
        '..oo......oo..',
        '.oapo....opao.',
        '.oaaooooooaao.',
        '.oaasaaasaao..',
        '.oaaaaaaaaao..',
        '.oaaeaacaeao..',
        '..oaaaccaao...',
        '..oaaaAAaaaoo.',
        '..oaasAAasaaao',
        '..oaaacccaaao.',
        '..ooaA..Aaooo.',
        '..oo......oo..',
        '..............'
      ]
    ],
    nap: [
      '..............',
      '..............',
      '..............',
      '..............',
      '....oooooo....',
      '..ooasaaasoo..',
      '.oaaapaaapaao.',
      'oaaaeaaaaeaao.',
      'oaasaaaccaasao',
      'oaaaaacccaaaao',
      '.oaaAAaaaAAao.',
      '..oooooooooo..',
      '..............',
      '..............'
    ]
  };

  const MERC_DEF = {
    palette: {
      o: OUTLINE,
      t: '#0d9488', T: '#115e59', l: '#2dd4bf', // teal ranger tunic
      f: '#f59e0b', // feather
      s: '#cbd5e1', S: '#64748b', // steel trim
      k: '#ffdbb5', e: '#1e293b', // face
      b: '#78350f' // leather
    },
    frames: [
      [
        '........oo......',
        '....oo.ofo......',
        '...oltoofo......',
        '..olttttto......',
        '..oobbbbbo......',
        '..obkekekbo.....',
        '..obkkkkkbo.....',
        '..ootttttoo.....',
        '.oSstttttoSo....',
        '.oSstbbbtoSo....',
        '..ootttttoo.....',
        '...oTtttTo......',
        '...oTbbbTo......',
        '....oo..oo......',
        '....oob.boo.....',
        '....oo...oo.....'
      ],
      [
        '.........oo.....',
        '....oo..ofo.....',
        '...oltoofo......',
        '..olttttto......',
        '..oobbbbbo......',
        '..obkekekbo.....',
        '..obkkkkkbo.....',
        '..ootttttoo.....',
        '.oSstttttoSo....',
        '.oSstbbbtoSo....',
        '..ootttttoo.....',
        '...oTtttTo......',
        '...oTbbbTo......',
        '...oob...boo....',
        '...oo.....oo....',
        '................'
      ]
    ]
  };

  // =========================================================================
  // ENEMY PIXEL ART GRIDS (16x16, 2 frames each)
  // =========================================================================
  const ENEMY_DEFS = {
    goblin: {
      palette: {
        o: OUTLINE,
        g: '#4d9a38', G: '#2f6b21', l: '#7bc950', // goblin green
        e: '#fde047', r: '#dc2626', // yellow/red eyes
        b: '#92400e', B: '#5c2808', // ragged tunic
        w: '#f1f5f9' // bone/fang
      },
      frames: [
        [
          '................',
          '.....ooooo......',
          '....olggglo.....',
          '.oooolggggloooo.',
          'olgggGggggGggglo',
          '.ooogggegeggooo.',
          '...oggerreggo...',
          '...oGggwggGgo...',
          '....oGGGGGoo....',
          '...oobbbbboo....',
          '..ogobBbbBogo...',
          '..oo.obbbbooo...',
          '.....oBbbBo.....',
          '.....oo..oo.....',
          '....ooG..Goo....',
          '....oo....oo....'
        ],
        [
          '................',
          '.....ooooo......',
          '....olggglo.....',
          '.oooolggggloooo.',
          'olgggGggggGggglo',
          '.ooogggegeggooo.',
          '...oggerreggo...',
          '...oGggwggGgo...',
          '....oGGGGGoo....',
          '...oobbbbboo....',
          '..ogobBbbBogo...',
          '..oo.obbbbooo...',
          '.....oBbbBo.....',
          '....ooG..Goo....',
          '....oo....oo....',
          '................'
        ]
      ]
    },

    boar: {
      palette: {
        o: OUTLINE,
        b: '#8b4a2b', B: '#5a2d18', l: '#b36a46', // brown fur
        d: '#3b1c0e', // dark mane/hooves
        w: '#f8fafc', // tusks
        p: '#d97762', // snout
        r: '#ef4444' // angry eye
      },
      frames: [
        [
          '................',
          '................',
          '.....oooooo.....',
          '...ooddddddoo...',
          '..oodlbbbbldoo..',
          '.oobllbbbbbbboo.',
          '.obbbbrbbbbrbbo.',
          'oBbbbbppppbbbBbo',
          'oBbbbwppppwbbBbo',
          '.oBbbwppppwbBbo.',
          '.oBBBBbbbbBBBbo.',
          '..ooBBBBBBBBoo..',
          '...oddo..oddo...',
          '...ooo....ooo...',
          '................',
          '................'
        ],
        [
          '................',
          '................',
          '.....oooooo.....',
          '...ooddddddoo...',
          '..oodlbbbbldoo..',
          '.oobllbbbbbbboo.',
          '.obbbbrbbbbrbbo.',
          'oBbbbbppppbbbBbo',
          'oBbbbwppppwbbBbo',
          '.oBbbwppppwbBbo.',
          '.oBBBBbbbbBBBbo.',
          '..ooBBBBBBBBoo..',
          '..oddo....oddo..',
          '..ooo......ooo..',
          '................',
          '................'
        ]
      ]
    },

    slime: {
      palette: {
        o: OUTLINE,
        g: '#4ade80', G: '#16a34a', d: '#15803d', // slime greens
        h: '#ecfdf5', l: '#86efac', // glossy shine
        e: '#0f172a' // eyes
      },
      frames: [
        [
          '................',
          '................',
          '................',
          '.....oooooo.....',
          '...oolggggloo...',
          '..olhhgggggglo..',
          '..olhggggggggo..',
          '.ooggggggggggoo.',
          '.oggggegggegggo.',
          '.oggggegggegggo.',
          '.oGggggggggggGo.',
          '.oGGggggggggGGo.',
          '..oGGGddddGGGo..',
          '...oooooooooo...',
          '................',
          '................'
        ],
        [
          '................',
          '................',
          '................',
          '................',
          '....oooooooo....',
          '..oolggggggloo..',
          '.olhhgggggggglo.',
          '.olhggggggggggo.',
          'ooggggegggegggoo',
          'ogggggegggeggggo',
          'oGGggggggggggGGo',
          '.oGGGddddddGGGo.',
          '..oooooooooooo..',
          '................',
          '................',
          '................'
        ]
      ]
    },

    skeleton: {
      palette: {
        o: OUTLINE,
        w: '#f8fafc', W: '#cbd5e1', s: '#94a3b8', // ivory bones
        d: '#1e293b', // sockets
        r: '#ef4444' // eye glint
      },
      frames: [
        [
          '....oooooo......',
          '...owwwwwwo.....',
          '..owwwwwwwwo....',
          '..owwddwwddo....',
          '..owwdrwwdro....',
          '..owwwwdwwwo....',
          '...oWwwwwWo.....',
          '....owowoo......',
          '...oowwwwoo.....',
          '..owoWdWdWowo...',
          '..oo.oWwWo.oo...',
          '.....oWdWo......',
          '.....oWsWo......',
          '.....oo.oo......',
          '....oWo.oWo.....',
          '....oo...oo.....'
        ],
        [
          '....oooooo......',
          '...owwwwwwo.....',
          '..owwwwwwwwo....',
          '..owwddwwddo....',
          '..owwdrwwdro....',
          '..owwwwdwwwo....',
          '...oWwwwwWo.....',
          '....owowoo......',
          '...oowwwwoo.....',
          '..owoWdWdWowo...',
          '..oo.oWwWo.oo...',
          '.....oWdWo......',
          '.....oWsWo......',
          '....oWo.oWo.....',
          '....oo...oo.....',
          '................'
        ]
      ]
    },

    ice_wizard: {
      palette: {
        o: OUTLINE,
        c: '#38bdf8', C: '#0284c7', h: '#e0f2fe', // ice blue hood/robe
        d: '#1e3a5f', // shadow face
        e: '#67e8f9', // glowing cyan eyes
        w: '#f0f9ff' // frost beard/trim
      },
      frames: [
        [
          '.......ooo......',
          '......ohco......',
          '.....ohccco.....',
          '....ohccccco....',
          '...ooccccccoo...',
          '..oohcccccccho..',
          '..ooooddddoooo..',
          '...oodeddedoo...',
          '...oowwwwwwoo...',
          '...oCwCccCwCo...',
          '..oCCcchhcCCco..',
          '..oCCccccccCCo..',
          '...oCCCCCCCCo...',
          '....ooC..Coo....',
          '....oo....oo....',
          '................'
        ],
        [
          '........ooo.....',
          '.......ohco.....',
          '.....oohcco.....',
          '....ohccccco....',
          '...ooccccccoo...',
          '..oohcccccccho..',
          '..ooooddddoooo..',
          '...oodeddedoo...',
          '...oowwwwwwoo...',
          '...oCwCccCwCo...',
          '..oCCcchhcCCco..',
          '..oCCccccccCCo..',
          '...oCCCCCCCCo...',
          '...ooC....Coo...',
          '...oo......oo...',
          '................'
        ]
      ]
    },

    frost_knight: {
      palette: {
        o: OUTLINE,
        i: '#7dd3fc', I: '#0284c7', h: '#e0f2fe', // frosted steel
        d: '#1e293b', // dark visor
        e: '#67e8f9', // cyan glow eyes
        b: '#1e3a8a', B: '#1e3a8a' // navy cape
      },
      frames: [
        [
          '..oo......oo....',
          '..oho....oho....',
          '..oioooooio.....',
          '..oihiiiiho.....',
          '..oiiddddiio....',
          '..oiideediio....',
          '..oIiiiiiiIo....',
          '.oBooiiiiioBo...',
          'oBoiIhiiIhioBo..',
          'oBoiIiiiiIioBo..',
          '.ooIiiIIiiIoo...',
          '...oBIIIIBo.....',
          '...oBiiiiBo.....',
          '....ooIIoo......',
          '....ooI.Ioo.....',
          '....oo...oo.....'
        ],
        [
          '..oo......oo....',
          '..oho....oho....',
          '..oioooooio.....',
          '..oihiiiiho.....',
          '..oiiddddiio....',
          '..oiideediio....',
          '..oIiiiiiiIo....',
          '.oBooiiiiioBo...',
          'oBoiIhiiIhioBo..',
          'oBoiIiiiiIioBo..',
          '.ooIiiIIiiIoo...',
          '...oBIIIIBo.....',
          '...oBiiiiBo.....',
          '...ooI...Ioo....',
          '...oo.....oo....',
          '................'
        ]
      ]
    },

    bat: {
      palette: {
        o: OUTLINE,
        p: '#4c1d95', P: '#2e1065', l: '#7c3aed', // dark purple bat
        r: '#ef4444', // red eyes
        w: '#ffffff' // fangs
      },
      frames: [
        [
          '................',
          '.oo..........oo.',
          'oPloo.oo.oo.oolo',
          'oPPlooppppoolPPo',
          'oPPPloppppolPPPo',
          '.oPPPoprproPPPo.',
          '..oPPoppppoPPo..',
          '...ooopwppooo...',
          '.....oppppo.....',
          '.....oPPPPo.....',
          '......oooo......',
          '................',
          '................',
          '................',
          '................',
          '................'
        ],
        [
          '................',
          '................',
          '......oo.oo.....',
          '.....oppppo.....',
          '....ooppppoo....',
          '...ooprprppoo...',
          '..ooPoppppoPoo..',
          '.oPPPopwppoPPPo.',
          'oPPlPoPPPPoPlPPo',
          'oPP.oooPPooo.PPo',
          '.oo....oo....oo.',
          '................',
          '................',
          '................',
          '................',
          '................'
        ]
      ]
    },

    bomber: {
      palette: {
        o: OUTLINE,
        k: '#1f2937', s: '#4b5563', h: '#9ca3af', // iron bomb
        y: '#fde047', f: '#f97316', // lit fuse spark
        g: '#65a30d', G: '#3f6212', // imp skin
        r: '#ef4444', b: '#78350f' // red eyes & shorts
      },
      frames: [
        [
          '........oy......',
          '.......ofy......',
          '.....ooofo......',
          '....oshkkko.....',
          '...oskkkkkko....',
          '...okkkkkkko....',
          '....okkkkko.....',
          '..ooogggggooo...',
          '.oggggrgrggggo..',
          '..ooogggggooo...',
          '....oobbbboo....',
          '....obbbbbbo....',
          '.....oo..oo.....',
          '....ooG..Goo....',
          '....oo....oo....',
          '................'
        ],
        [
          '.......oyf......',
          '........fy......',
          '.....ooofo......',
          '....oshkkko.....',
          '...oskkkkkko....',
          '...okkkkkkko....',
          '....okkkkko.....',
          '..ooogggggooo...',
          '.oggggrgrggggo..',
          '..ooogggggooo...',
          '....oobbbboo....',
          '....obbbbbbo....',
          '....ooG..Goo....',
          '....oo....oo....',
          '................',
          '................'
        ]
      ]
    },

    fire_knight: {
      palette: {
        o: OUTLINE,
        d: '#33292a', D: '#1c1617', s: '#574749', // obsidian/dark steel
        r: '#dc2626', R: '#991b1b', // crimson armor/cape
        f: '#fb923c', y: '#fde047' // molten glow
      },
      frames: [
        [
          '.oo........oo...',
          '.ofo......ofo...',
          '..orooooooro....',
          '..osddddddso....',
          '..odddffdddo....',
          '..oddfyyfddo....',
          '..oDddddddDo....',
          '.oRooodddooRo...',
          'oRordrffrdroRo..',
          'oRordrrrrdroRo..',
          '.ooDddffddDoo...',
          '...oRDDDDDo.....',
          '...oRrrrrRo.....',
          '....ooDDoo......',
          '....ooD.Doo.....',
          '....oo...oo.....'
        ],
        [
          '.oo........oo...',
          '.oyo......oyo...',
          '..orooooooro....',
          '..osddddddso....',
          '..odddffdddo....',
          '..oddfyyfddo....',
          '..oDddddddDo....',
          '.oRooodddooRo...',
          'oRordrffrdroRo..',
          'oRordrrrrdroRo..',
          '.ooDddffddDoo...',
          '...oRDDDDDo.....',
          '...oRrrrrRo.....',
          '...ooD...Doo....',
          '...oo.....oo....',
          '................'
        ]
      ]
    },

    lava_beetle: {
      palette: {
        o: OUTLINE,
        d: '#27272a', s: '#52525b', // obsidian shell
        f: '#f97316', y: '#fde047', r: '#dc2626' // magma cracks & eyes
      },
      frames: [
        [
          '................',
          '................',
          '....ooooooo.....',
          '..oosddddsso....',
          '.osddffddfddso..',
          '.oddfydddyfddo..',
          'oodddddrdddddoo.',
          'o.odffdddfddo.o.',
          'oo.odddddddo.oo.',
          '..o.ofrdrfo.o...',
          '..oo.oo.oo.oo...',
          '....o.....o.....',
          '................',
          '................',
          '................',
          '................'
        ],
        [
          '................',
          '................',
          '....ooooooo.....',
          '..oosddddsso....',
          '.osddffddfddso..',
          '.oddfydddyfddo..',
          'oodddddrdddddoo.',
          '.oodffdddfddoo..',
          '.o.odddddddo.o..',
          '.oo.ofrdrfo.oo..',
          '...o.oo.oo.o....',
          '....o.....o.....',
          '................',
          '................',
          '................',
          '................'
        ]
      ]
    },

    turret: {
      palette: {
        o: OUTLINE,
        s: '#94a3b8', S: '#64748b', d: '#334155', h: '#cbd5e1', // carved stone
        r: '#ef4444', y: '#fde047', p: '#a855f7' // glowing arcane core
      },
      frames: [
        [
          '................',
          '.....oooooo.....',
          '....ohssssho....',
          '...osSddddSso...',
          '...osdrryrdso...',
          '...osdryyrdso...',
          '...osdrryrdso...',
          '...oSSddddSSo...',
          '....ooSSSSoo....',
          '...oohsssshoo...',
          '..oosSssssSSoo..',
          '..oSSssssssSSo..',
          '..oSSddddddSSo..',
          '..oooooooooooo..',
          '................',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....ohssssho....',
          '...osSddddSso...',
          '...osdppprdso...',
          '...osdrryrdso...',
          '...osdppprdso...',
          '...oSSddddSSo...',
          '....ooSSSSoo....',
          '...oohsssshoo...',
          '..oosSssssSSoo..',
          '..oSSssssssSSo..',
          '..oSSddddddSSo..',
          '..oooooooooooo..',
          '................',
          '................'
        ]
      ]
    },

    // ── Dedicated Volcano Mage + 15 New Biome Enemies (16x16, 2 frames) ──
    volcano_mage: {
      palette: { o: OUTLINE, r: '#b91c1c', R: '#7f1d1d', f: '#f97316', y: '#fde047', s: '#451a03', h: '#fffbeb' },
      frames: [
        [
          '......oooo......',
          '.....orrrro.....',
          '....orRrrRro....',
          '...orrrrrrrro...',
          '...oRssssssRo...',
          '...osyyssyyso...',
          '...osssssssso...',
          '....ooRRRRoo.oy.',
          '...orrrffrrrofy.',
          '..orRrrffrrRofy.',
          '..orRrrrrrrRofo.',
          '..oRrrrrrrrrRso.',
          '..oRRrrrrrrRRso.',
          '...ooRooooRoo...',
          '...oRRo..oRRo...',
          '...ooo....ooo...'
        ],
        [
          '................',
          '......oooo......',
          '.....orrrro.....',
          '....orRrrRro....',
          '...orrrrrrrro...',
          '...oRssssssRo...',
          '...oshysshyso...',
          '...osssssssso.h.',
          '....ooRRRRoo.fy.',
          '...orrrffrrrofy.',
          '..orRrrffrrRofo.',
          '..orRrrrrrrRoso.',
          '..oRrrrrrrrrRso.',
          '...ooRooooRoo...',
          '..oRRo....oRRo..',
          '..ooo......ooo..'
        ]
      ]
    },

    goblin_shaman: {
      palette: { o: OUTLINE, g: '#22c55e', G: '#15803d', b: '#92400e', y: '#facc15', r: '#ef4444', l: '#a3e635', h: '#ffffff' },
      frames: [
        [
          '...oo......oo...',
          '..oyyo.oo.oyyo..',
          '...oyobbbboyo...',
          '...oobbbbbboo...',
          '..ogobryyrbogo..',
          '..oggobbbboGgo..',
          '...ooGGGGGGoo.o.',
          '...oGggyyggGolo.',
          '..oGgggyygggGlo.',
          '..oGggggggggGbo.',
          '...oGGggggGGobo.',
          '...oGGggggGGobo.',
          '....ooGooGoo.bo.',
          '....oGGo.oGGo...',
          '....ooo...ooo...',
          '................'
        ],
        [
          '....oo....oo....',
          '...oyyo..oyyo...',
          '...oyobbbboyo...',
          '...oobbbbbboo...',
          '..ogobryyrbogo..',
          '..oggobbbboGgo..',
          '...ooGGGGGGoo.h.',
          '...oGggyyggGolo.',
          '..oGgggyygggGlo.',
          '..oGggggggggGbo.',
          '...oGGggggGGobo.',
          '...oGGggggGGobo.',
          '....ooGooGoo.bo.',
          '...oGGo...oGGo..',
          '...ooo.....ooo..',
          '................'
        ]
      ]
    },

    goblin_giant: {
      palette: { o: OUTLINE, g: '#16a34a', G: '#14532d', l: '#4ade80', b: '#78350f', B: '#451a03', s: '#cbd5e1', y: '#fde047' },
      frames: [
        [
          '....oooooooo....',
          '...ogllllllgo...',
          '..oggggggggggo..',
          '..oggoyggoyggo..',
          '..oggggggggggo..',
          '..oGGgoooogGGo..',
          '.ooGGGGGGGGGGoo.',
          'obbbGGGGGGGGgggo',
          'obBbGGllllGGggGo',
          'obsbGGggggGGggGo',
          'obBbGGggggGGgGGo',
          'obbbGGGGGGGGGGGo',
          '.oooGGGooGGGooo.',
          '...oGGGo.oGGGo..',
          '...oBBBo.oBBBo..',
          '...oooo...oooo..'
        ],
        [
          '................',
          '....oooooooo....',
          '...ogllllllgo...',
          '..oggggggggggo..',
          '..oggoyggoyggo..',
          '..oggggggggggo..',
          '.ooGGgoooogGGoo.',
          'obbbGGGGGGGGgggo',
          'obBbGGllllGGggGo',
          'obsbGGggggGGggGo',
          'obBbGGggggGGgGGo',
          'obbbGGGGGGGGGGGo',
          '.oooGGGooGGGooo.',
          '..oGGGo...oGGGo.',
          '..oBBBo...oBBBo.',
          '..oooo.....oooo.'
        ]
      ]
    },

    forest_archer: {
      palette: { o: OUTLINE, g: '#4d7c0f', G: '#365314', l: '#a3e635', b: '#92400e', y: '#fde047', s: '#1e293b', h: '#ffffff' },
      frames: [
        [
          '.....oooooo.....',
          '....ogllllgo....',
          '...oggggggggo...',
          '...oGssssssGo.o.',
          '...osyssyssGo.bo',
          '...osssssssGobo.',
          '....ooGGGGoo.bo.',
          '...oggggggggobho',
          '..ogGggllggGobyo',
          '..oGGggggggGobo.',
          '...oGGggggGGo.bo',
          '....oGGggGGo..o.',
          '....ooGooGoo....',
          '....oGGo.oGGo...',
          '....ooo...ooo...',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....ogllllgo....',
          '...oggggggggo...',
          '...oGssssssGo.o.',
          '...osyssyssGo.bo',
          '...osssssssGobo.',
          '....ooGGGGoo.bo.',
          '...oggggggggobho',
          '..ogGggllggGobyo',
          '..oGGggggggGobo.',
          '...oGGggggGGo.bo',
          '....ooGooGoo..o.',
          '...oGGo...oGGo..',
          '...ooo.....ooo..',
          '................'
        ]
      ]
    },

    vine_crawler: {
      palette: { o: OUTLINE, g: '#65a30d', G: '#3f6212', l: '#bef264', r: '#ef4444', y: '#fde047', p: '#a855f7' },
      frames: [
        [
          '................',
          '................',
          '....ooo..ooo....',
          '...ogggoogggo...',
          '..ogllggggllgo..',
          '..ogryggggyggo..',
          '.ooggggggggggoo.',
          'ogGgggppppgggGgo',
          'oGGggggggggggGGo',
          '.ooGGggggggGGoo.',
          '..ogGGoGGGoGgo..',
          '.oGGo.oGGo.oGGo.',
          '.ooo...oo...ooo.',
          '................',
          '................',
          '................'
        ],
        [
          '................',
          '................',
          '.....oooooo.....',
          '...ooggggggoo...',
          '..ogllggggllgo..',
          '..ogryggggyggo..',
          '.ooggggggggggoo.',
          'ogGgggppppgggGgo',
          'oGGggggggggggGGo',
          '.ooGGggggggGGoo.',
          '.oGGo.oGGo.oGGo.',
          'oGGo...oo...oGGo',
          'ooo..........ooo',
          '................',
          '................',
          '................'
        ]
      ]
    },

    mushroom_sporer: {
      palette: { o: OUTLINE, p: '#9333ea', P: '#581c87', l: '#e9d5ff', c: '#fef3c7', C: '#d6d3d1', y: '#fde047' },
      frames: [
        [
          '....oooooooo....',
          '..oopplllpppoo..',
          '.opllppppppplpo.',
          '.opppppppplpppo.',
          'oppplppppppplppo',
          'oPPppppppppppPPo',
          '.ooPPPPPPPPPPoo.',
          '...ooccccccCoo..',
          '...ocoyccyocCo..',
          '...occcccccCCo..',
          '...oCccccccCCo..',
          '....oCCccCCCo...',
          '....ooCooCoo....',
          '....oCCo.oCCo...',
          '....ooo...ooo...',
          '................'
        ],
        [
          '................',
          '....oooooooo....',
          '..oopplllpppoo..',
          '.opllppppppplpo.',
          '.opppppppplpppo.',
          'oppplppppppplppo',
          'oPPppppppppppPPo',
          '.ooPPPPPPPPPPoo.',
          '...ooccccccCoo..',
          '...ocoyccyocCo..',
          '...occcccccCCo..',
          '...oCccccccCCo..',
          '....ooCooCoo....',
          '...oCCo...oCCo..',
          '...ooo.....ooo..',
          '................'
        ]
      ]
    },

    skeleton_shield: {
      palette: { o: OUTLINE, w: '#f1f5f9', W: '#94a3b8', d: '#334155', c: '#38bdf8', C: '#0284c7', h: '#ffffff' },
      frames: [
        [
          '.....oooooo.....',
          '....owwwwwwo....',
          '...owwwwwwwwo...',
          '...owdowwodwo...',
          '...owwwwwwwwo...',
          '....oowddwoo....',
          '.ooo..oWWo..oo..',
          'ochcoowWWwooWwo.',
          'ocCcoWwwwwWWwWo.',
          'ochcoWwwwwWWwWo.',
          'ocCcoWWwwWWWoo..',
          'ocCco.oWWo......',
          '.ooo..oWWo......',
          '.....oWWoWwo....',
          '.....ooo.ooo....',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....owwwwwwo....',
          '...owwwwwwwwo...',
          '...owdowwodwo...',
          '...owwwwwwwwo...',
          '.ooo.oowddwoo...',
          'ochcoowWWwooWwo.',
          'ocCcoWwwwwWWwWo.',
          'ochcoWwwwwWWwWo.',
          'ocCcoWWwwWWWoo..',
          'ocCco.oWWo......',
          '.ooo..oWWo......',
          '....oWWo..oWwo..',
          '....ooo....ooo..',
          '................'
        ]
      ]
    },

    ice_golem: {
      palette: { o: OUTLINE, c: '#38bdf8', C: '#0369a1', l: '#bae6fd', h: '#ffffff', d: '#0c4a6e' },
      frames: [
        [
          '...oooooooooo...',
          '..oclhhhhhhlco..',
          '.ocllccccccclco.',
          '.occdhccchdcco..',
          '.occcccccccccco.',
          'ooCCccccccccCCoo',
          'oCllCCchhcCCllCo',
          'oCccCCchhcCCccCo',
          'oCCCccccccccCCCo',
          'oCdCccccccccCdCo',
          '.ooCCCccccCCCoo.',
          '..oCCCccccCCCo..',
          '..oCCCo..oCCCo..',
          '..oCddo..oCddo..',
          '..oooo....oooo..',
          '................'
        ],
        [
          '................',
          '...oooooooooo...',
          '..oclhhhhhhlco..',
          '.ocllccccccclco.',
          '.occdhccchdcco..',
          '.occcccccccccco.',
          'ooCCccccccccCCoo',
          'oCllCCchhcCCllCo',
          'oCccCCchhcCCccCo',
          'oCCCccccccccCCCo',
          'oCdCccccccccCdCo',
          '.ooCCCccccCCCoo.',
          '.oCCCo....oCCCo.',
          '.oCddo....oCddo.',
          '.oooo......oooo.',
          '................'
        ]
      ]
    },

    snow_wolf: {
      palette: { o: OUTLINE, w: '#f8fafc', W: '#cbd5e1', c: '#38bdf8', d: '#475569', h: '#ffffff' },
      frames: [
        [
          '................',
          '................',
          '..oo......oo....',
          '.owwo....owwo...',
          '.owwwoooowwwo...',
          '..owwwwwwwwwo...',
          '..owcwwwwcwwo...',
          '.owwwwwdwwwwwo..',
          'owWWwwwwwwwwWwo.',
          'owWWwwwwwwwwWWwo',
          '.ooWWWWWWWWWWoo.',
          '..oWWo....oWWo..',
          '.oWWo......oWWo.',
          '.ooo........ooo.',
          '................',
          '................'
        ],
        [
          '................',
          '..oo......oo....',
          '.owwo....owwo...',
          '.owwwoooowwwo...',
          '..owwwwwwwwwo...',
          '..owcwwwwcwwo...',
          '.owwwwwdwwwwwo..',
          'owWWwwwwwwwwWwo.',
          'owWWwwwwwwwwWWwo',
          '.ooWWWWWWWWWWoo.',
          '...oWWo..oWWo...',
          '..oWWo....oWWo..',
          '..ooo......ooo..',
          '................',
          '................',
          '................'
        ]
      ]
    },

    crystal_sniper: {
      palette: { o: OUTLINE, c: '#06b6d4', C: '#155e75', l: '#a5f3fc', h: '#ffffff', d: '#0f172a' },
      frames: [
        [
          '.....oooooo.....',
          '....ocllllco....',
          '...occcccccco...',
          '...oCddddddCo...',
          '...odhddddhdo...',
          '...oddddddddo...',
          '....ooCCCCoo....',
          '...occccccccoooo',
          '..ocCccclccCchlo',
          '..oCCccccccCoooo',
          '...oCCccccCCo...',
          '....oCCccCCo....',
          '....ooCooCoo....',
          '....oCCo.oCCo...',
          '....ooo...ooo...',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....ocllllco....',
          '...occcccccco...',
          '...oCddddddCo...',
          '...odhddddhdo...',
          '...oddddddddo...',
          '....ooCCCCoo....',
          '...occccccccoooo',
          '..ocCccclccCchlo',
          '..oCCccccccCoooo',
          '...oCCccccCCo...',
          '....ooCooCoo....',
          '...oCCo...oCCo..',
          '...ooo.....ooo..',
          '................'
        ]
      ]
    },

    frost_wraith: {
      palette: { o: OUTLINE, p: '#818cf8', P: '#3730a3', l: '#e0e7ff', c: '#38bdf8', h: '#ffffff' },
      frames: [
        [
          '.....oooooo.....',
          '....opllllpo....',
          '...oppppppppo...',
          '..opPPppppPPpo..',
          '..opPhcppchPpo..',
          '..oppppppppppo..',
          '..oPPppccppPPo..',
          '.opPPppppppPPpo.',
          '.oPPppppppppPPo.',
          '..oPPppppppPPo..',
          '..oPppPppPppPo..',
          '...oPo.oo.oPo...',
          '....o......o....',
          '................',
          '................',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....opllllpo....',
          '...oppppppppo...',
          '..opPPppppPPpo..',
          '..opPhcppchPpo..',
          '..oppppppppppo..',
          '..oPPppccppPPo..',
          '.opPPppppppPPpo.',
          '.oPPppppppppPPo.',
          '..oPPppppppPPo..',
          '...oPppPppPPo...',
          '..oPo..oo..oPo..',
          '...o........o...',
          '................',
          '................'
        ]
      ]
    },

    magma_golem: {
      palette: { o: OUTLINE, d: '#292524', D: '#1c1917', r: '#dc2626', f: '#f97316', y: '#fde047' },
      frames: [
        [
          '...oooooooooo...',
          '..odddffdddddo..',
          '.odddfyffdddddo.',
          '.oddyyddddyydo..',
          '.oddddddddddddo.',
          'ooDDddfrrfddDDoo',
          'oDddDDfyyfDDddDo',
          'oDfrDDfyyfDDrfDo',
          'oDDDddfrrfddDDDo',
          'oDddddddddddddDo',
          '.ooDDDddddDDDoo.',
          '..oDDDddddDDDo..',
          '..oDDDo..oDDDo..',
          '..oDffo..oDffo..',
          '..oooo....oooo..',
          '................'
        ],
        [
          '................',
          '...oooooooooo...',
          '..odddffdddddo..',
          '.odddfyffdddddo.',
          '.oddyyddddyydo..',
          '.oddddddddddddo.',
          'ooDDddfrrfddDDoo',
          'oDddDDfyyfDDddDo',
          'oDfrDDfyyfDDrfDo',
          'oDDDddfrrfddDDDo',
          'oDddddddddddddDo',
          '.ooDDDddddDDDoo.',
          '.oDDDo....oDDDo.',
          '.oDffo....oDffo.',
          '.oooo......oooo.',
          '................'
        ]
      ]
    },

    hell_imp: {
      palette: { o: OUTLINE, r: '#ef4444', R: '#991b1b', f: '#f97316', y: '#fde047', d: '#1c1917' },
      frames: [
        [
          '...oo......oo...',
          '...odo....odo...',
          '....oorrrroo....',
          '....orrrrrro....',
          '.oo.oryrryro.oo.',
          'oRroorrrrrroorRo',
          'oRRroRrrrrRorRRo',
          '.oRroRfffrRorRo.',
          '..oooRrrrrRooo..',
          '....oRRrrRRo....',
          '....ooRooRoo....',
          '....oRRo.oRRo...',
          '....ooo...ooo...',
          '................',
          '................',
          '................'
        ],
        [
          '................',
          '...oo......oo...',
          '...odo....odo...',
          '....oorrrroo....',
          '....orrrrrro....',
          '....oryrryro....',
          '.oo.orrrrrro.oo.',
          'oRrooRrrrrRoorRo',
          'oRRroRfffrRorRRo',
          '.oRroRrrrrRorRo.',
          '..oooRRrrRRooo..',
          '....ooRooRoo....',
          '...oRRo...oRRo..',
          '...ooo.....ooo..',
          '................',
          '................'
        ]
      ]
    },

    ash_sniper: {
      palette: { o: OUTLINE, d: '#44403c', D: '#1c1917', r: '#ef4444', f: '#f97316', y: '#fde047' },
      frames: [
        [
          '.....oooooo.....',
          '....oddddddo....',
          '...oddddddddo...',
          '...oDDDDDDDDoo..',
          '...oDrDDDDDrDo..',
          '...oDDDDDDDDDo..',
          '....ooDDDDoo....',
          '...oddddddddoooo',
          '..odDddffddDdfyo',
          '..oDDddddddDoooo',
          '...oDDddddDDo...',
          '....oDDddDDo....',
          '....ooDooDoo....',
          '....oDDo.oDDo...',
          '....ooo...ooo...',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....oddddddo....',
          '...oddddddddo...',
          '...oDDDDDDDDoo..',
          '...oDrDDDDDrDo..',
          '...oDDDDDDDDDo..',
          '....ooDDDDoo....',
          '...oddddddddoooo',
          '..odDddffddDdfyo',
          '..oDDddddddDoooo',
          '...oDDddddDDo...',
          '....ooDooDoo....',
          '...oDDo...oDDo..',
          '...ooo.....ooo..',
          '................'
        ]
      ]
    },

    flame_summoner: {
      palette: { o: OUTLINE, r: '#b91c1c', R: '#450a0a', f: '#f97316', y: '#fde047', h: '#fffbeb' },
      frames: [
        [
          '..oo........oo..',
          '..oyo..oo..oyo..',
          '...ooorrrrooo...',
          '...orrrrrrrro...',
          '...oRrrrrrrRo...',
          '...oRryrryrRo...',
          '...oRrrrrrrRo.y.',
          '....ooRRRRoo.fy.',
          '..oorrrffrrrohy.',
          '..oRRrrffrrRofo.',
          '..oRRrrrrrrRo.o.',
          '...oRRrrrrRRo...',
          '...oRRrrrrRRo...',
          '....ooRooRoo....',
          '....oRRo.oRRo...',
          '....ooo...ooo...'
        ],
        [
          '................',
          '..oo........oo..',
          '..oyo..oo..oyo..',
          '...ooorrrrooo...',
          '...orrrrrrrro...',
          '...oRryrryrRo.h.',
          '...oRrrrrrrRofy.',
          '....ooRRRRoo.fy.',
          '..oorrrffrrrofo.',
          '..oRRrrffrrRo.o.',
          '..oRRrrrrrrRo...',
          '...oRRrrrrRRo...',
          '....ooRooRoo....',
          '...oRRo...oRRo..',
          '...ooo.....ooo..',
          '................'
        ]
      ]
    },

    obsidian_sentinel: {
      palette: { o: OUTLINE, d: '#292524', D: '#1c1917', s: '#57534e', r: '#ef4444', y: '#fde047', h: '#ffffff' },
      frames: [
        [
          '.....oooooo.....',
          '....osssssso....',
          '...osddddddso...',
          '..osddddddddso..',
          '..oDddrrrrddDo..',
          '..oDdrryyrrdDo..',
          '..oDdrryhrrdDo..',
          '..oDddrrrrddDo..',
          '..oDDddddddDDo..',
          '...oDDddddDDo...',
          '....oDDddDDo....',
          '.....ooDDoo.....',
          '......oroo......',
          '.......oo.......',
          '................',
          '................'
        ],
        [
          '................',
          '.....oooooo.....',
          '....osssssso....',
          '...osddddddso...',
          '..osddddddddso..',
          '..oDddrrrrddDo..',
          '..oDdrryhrrdDo..',
          '..oDdrryyrrdDo..',
          '..oDddrrrrddDo..',
          '..oDDddddddDDo..',
          '...oDDddddDDo...',
          '....oDDddDDo....',
          '.....ooDDoo.....',
          '......oyoo......',
          '.......oo.......',
          '................'
        ]
      ]
    }
  };

  // =========================================================================
  // 3 IMPOSING LARGE PIXEL-ART BOSSES (24x24, 2 frames each)
  // =========================================================================
  const BOSS_DEFS = {
    goblin_priest: {
      palette: {
        o: OUTLINE,
        w: '#f1f5f9', W: '#cbd5e1', // curving bone horns
        b: '#8b4513', B: '#5c2c0c', // carved shaman mask wood
        g: '#22c55e', G: '#15803d', // emerald paint & feathers
        r: '#ef4444', R: '#991b1b', // crimson tribal feathers
        y: '#facc15', // gold ornaments & eyes
        d: '#1f2937' // dark cloak interior
      },
      frames: [
        [
          '..ooo..............ooo..',
          '.owWwo............owWwo.',
          '.owWwoo..oooooo..oowWwo.',
          '..owWwoorrrrrrrroowWwo..',
          '...oooorgyyyyygrooooo...',
          '....oorgbbbbbbbgrro.....',
          '...oorgbbybbbybbgrro....',
          '...oRgbbygybygybbgRo....',
          '...oRgbbyybbbyybbgRo....',
          '....oRgbBbbbbbBbgRo.....',
          '....ooRbbwBbbwbbRoo.....',
          '...oGgoobbbbbbbbooGo....',
          '..oGgrgooyyyyyyoogrGo...',
          '.oGgrrgoGddddddGogrrGo..',
          '.oGgrrgoGdgydgdGogrrGo..',
          '..oGrgoGGdgggdGGogrGo...',
          '..oGggoGGddddddGGggGo...',
          '...oo.oGRGddddGRGo.oo...',
          '......oGRRddddRRGo......',
          '......oGGRddddRGGo......',
          '.......ooo....ooo.......',
          '......ooBB....BBoo......',
          '......ooo......ooo......',
          '........................'
        ],
        [
          '...ooo............ooo...',
          '..owWwo..........owWwo..',
          '.owWwoo..oooooo..oowWwo.',
          '..owWwoorrrrrrrroowWwo..',
          '...oooorgyyyyygrooooo...',
          '....oorgbbbbbbbgrro.....',
          '...oorgbbybbbybbgrro....',
          '...oRgbbygybygybbgRo....',
          '...oRgbbyybbbyybbgRo....',
          '....oRgbBbbbbbBbgRo.....',
          '....ooRbbwBbbwbbRoo.....',
          '..oGggoobbbbbbbboogGo...',
          '.oGgrrgooyyyyyyoogrrGo..',
          '.oGgrrgoGddddddGogrrGo..',
          '..oGrrgoGdgydgdGogrrGo..',
          '..oGrgoGGdgggdGGogrGo...',
          '...oGgoGGddddddGGgGo....',
          '....oo.oGRGddGRGo.oo....',
          '......oGRRddddRRGo......',
          '......oGGRddddRGGo......',
          '.....ooBB......BBoo.....',
          '.....ooo........ooo.....',
          '........................',
          '........................'
        ]
      ]
    },

    snowman_king: {
      palette: {
        o: OUTLINE,
        g: '#facc15', G: '#ca8a04', // golden crown
        b: '#2563eb', // sapphire gem
        w: '#f8fafc', W: '#e2e8f0', s: '#bae6fd', S: '#38bdf8', // snow & ice shadow
        c: '#0ea5e9', // deep ice blue
        e: '#0284c7', h: '#67e8f9', // glowing eyes
        n: '#f97316' // carrot nose
      },
      frames: [
        [
          '.......oo..oo..oo.......',
          '......oggooggoogg.......',
          '......oggbggggbgo.......',
          '......oGGGGGGGGGo.......',
          '.....oowwwwwwwwwoo......',
          '....oowwwwwwwwwwwwo.....',
          '...oowwWwwwwwwwwWwwo....',
          '...oowwwhewwwwhewwwo....',
          '...oowwwcewnnwcewwwo....',
          '...ooWwwwwnnnnwwwwWo....',
          '..oSooWWwwwwwwwwWWooSo..',
          '.oSssowwWssssssWwwossSo.',
          '.oSsowwwwwWWWWwwwwwoSSo.',
          'oSssowwwWwwwwwwWwwwossSo',
          'oSssowwWwwswwswwWwwossSo',
          'oSssowwwwwswwswwwwwossSo',
          '.oSsowwWwwwwwwwwWwwosSo.',
          '.oSSoWWwwwwwwwwwwWWoSSo.',
          '..oo.oSSwwwwwwwwSSo.oo..',
          '.....oSSSWWWWWWSSSo.....',
          '.....ooSSSo..oSSSoo.....',
          '.....oSSSo....oSSSo.....',
          '.....oooo......oooo.....',
          '........................'
        ],
        [
          '.......oo..oo..oo.......',
          '......oggooggoogg.......',
          '......oggbggggbgo.......',
          '......oGGGGGGGGGo.......',
          '.....oowwwwwwwwwoo......',
          '....oowwwwwwwwwwwwo.....',
          '...oowwWwwwwwwwwWwwo....',
          '...oowwwhewwwwhewwwo....',
          '...oowwwcewnnwcewwwo....',
          '...ooWwwwwnnnnwwwwWo....',
          '.oSsooWWwwwwwwwwWWoosSo.',
          'oSssowwwWssssssWwwwossSo',
          'oSssowwwwwWWWWwwwwwossSo',
          'oSssowwwWwwwwwwWwwwossSo',
          '.oSsowwWwwswwswwWwwosSo.',
          '.oSsowwwwwswwswwwwwosSo.',
          '..oSoWWwwwwwwwwwwWWoSo..',
          '...o.oSSwwwwwwwwSSo.o...',
          '.....oSSSWWWWWWSSSo.....',
          '....ooSSSo....oSSSoo....',
          '....oSSSo......oSSSo....',
          '....oooo........oooo....',
          '........................',
          '........................'
        ]
      ]
    },

    volcano_overlord: {
      palette: {
        o: OUTLINE,
        d: '#27232a', D: '#161318', s: '#4b4453', // obsidian body & horns
        r: '#dc2626', R: '#991b1b', // crimson wings & lava
        f: '#f97316', y: '#fde047' // blazing magma core & eyes
      },
      frames: [
        [
          '..oo................oo..',
          '.osdo..............odso.',
          '.osddo...oooooo...oddso.',
          '..osddoosddddddsooddso..',
          '...ooooddddddddddoooo...',
          'oo....odddfydfyddo....oo',
          'oRro..odddfyyfyddo..orRo',
          'oRRro.oddddddddddo.orRRo',
          'oRRfrodDddrrrrddDdorfRRo',
          'oRffroooDddddddDdooorfRo',
          'oRRrroDdddfyyfddddorRRRo',
          '.oRRroDddfyyyyfdddorRRo.',
          '..oRroDdddfyyfddddorRo..',
          '...oooDddddffdddddDooo..',
          '.....oDddrrddrrdddDo....',
          '.....oDDddddddddDDo.....',
          '......oDDddffddDDo......',
          '......oDDDddddDDDo......',
          '......ooDDo..oDDoo......',
          '......oDDo....oDDo......',
          '.....ofrDo....oDrfo.....',
          '.....oooo......oooo.....',
          '........................',
          '........................'
        ],
        [
          '..oo................oo..',
          '.osdo..............odso.',
          '.osddo...oooooo...oddso.',
          '..osddoosddddddsooddso..',
          '...ooooddddddddddoooo...',
          '......odddfydfyddo......',
          '......odddfyyfyddo......',
          'oo....oddddddddddo....oo',
          'oRroo.odDddrrddDdo.oorRo',
          'oRRfroooDddddddDooorfRRo',
          'oRffrroDddfyyfdddorrffRo',
          'oRRrroDddfyyyyfdddorRRRo',
          '.oRRroDdddfyyfddddorRRo.',
          '..oRroDddddffdddddorRo..',
          '...oooDddrrddrrdddDooo..',
          '.....oDDddddddddDDo.....',
          '......oDDddffddDDo......',
          '......oDDDddddDDDo......',
          '.....ooDDo....oDDoo.....',
          '.....oDDo......oDDo.....',
          '....ofrDo......oDrfo....',
          '....oooo........oooo....',
          '........................',
          '........................'
        ]
      ]
    },

    // ── Dedicated Biome 2 Boss: Crystal Crab (24x24, 2 frames) ──
    crystal_crab: {
      palette: { o: OUTLINE, c: '#38bdf8', C: '#0284c7', d: '#0c4a6e', l: '#bae6fd', h: '#ffffff', y: '#fde047', r: '#f43f5e' },
      frames: [
        [
          '........oo....oo........',
          '.......olco..oclo.......',
          '......oclco..oclco......',
          '..oo..occcoooooccco..oo.',
          '.oclcoocllcccccllcooclco',
          'ochlcoocllhccchllcooclho',
          'ocllcooccccccccccCcoCllo',
          'ocCccoocCCccccCCcCcoCCco',
          '.ocCCoocCdrCCrdCcCooCCo.',
          '..oCCoocCdyCCydCcCooCo..',
          '...ooocCCccccccCCcooo...',
          '....ooCCCccccccCCCoo....',
          '...oCCcCCCccccCCCcCCo...',
          '..oCCo.oCCCCCCCCo.oCCo..',
          '.oCCo...ooCCCCoo...oCCo.',
          '.oCdo..oCCo..oCCo..odCo.',
          '.ooo..oCCo....oCCo..ooo.',
          '.....oCdo......odCo.....',
          '.....ooo........ooo.....',
          '........................',
          '........................',
          '........................',
          '........................',
          '........................'
        ],
        [
          '........................',
          '........oo....oo........',
          '.......olco..oclo.......',
          '..oo..oclco..oclco..oo..',
          '.oclcoocccooooocccooclco',
          'ochlcoocllhccchllcooclho',
          'ocllcooccccccccccCcoCllo',
          'ocCccoocCCccccCCcCcoCCco',
          '.ocCCoocCdrCCrdCcCooCCo.',
          '..oCCoocCdyCCydCcCooCo..',
          '...ooocCCccccccCCcooo...',
          '....ooCCCccccccCCCoo....',
          '..oCCcoCCCccccCCCocCCo..',
          '.oCCo..oCCCCCCCCo..oCCo.',
          'oCCo....ooCCCCoo....oCCo',
          'oCdo...oCCo..oCCo...odCo',
          'ooo...oCdo....odCo...ooo',
          '......ooo......ooo......',
          '........................',
          '........................',
          '........................',
          '........................',
          '........................',
          '........................'
        ]
      ]
    },

    // ── Dedicated Biome 3 Boss: Volcanic Sandworm (24x24, 2 frames) ──
    volcanic_sandworm: {
      palette: { o: OUTLINE, d: '#44403c', D: '#1c1917', r: '#dc2626', R: '#7f1d1d', f: '#f97316', y: '#fde047', h: '#fffbeb' },
      frames: [
        [
          '.......oooooooooo.......',
          '.....oodddffffdddoo.....',
          '....odddffyyyyffdddo....',
          '...oddffyyhhhhhyyffdo...',
          '..oddfyyrDDDDDDryyfddo..',
          '..oddfyrDDhDDhDDrffddo..',
          '..oDDfyrDDDDDDDDryfDDo..',
          '..oDDfyyrrDDDDrrryfDDo..',
          '...oDDffyyyyyyyyffDDo...',
          '....ooDDffffffffDDoo....',
          '...ooDDDddddddddDDDoo...',
          '..oDDdddrrrrrrrrdddDDo..',
          '..oDDddffyyyyyyffddDDo..',
          '...oDDddddrrrrddddDDo...',
          '....ooDDDddddddDDDoo....',
          '...ooDDddrrffrrddDDoo...',
          '..oDDdddffyyyyffdddDDo..',
          '..oDDddddrrrrrrddddDDo..',
          '...ooDDDddddddddDDDoo...',
          '....oooDDdrrrrdDDooo....',
          '......ooDDffffDDoo......',
          '.......oooooooooo.......',
          '........................',
          '........................'
        ],
        [
          '........................',
          '.......oooooooooo.......',
          '.....oodddffffdddoo.....',
          '....odddffyyyyffdddo....',
          '...oddffyyhhhhhyyffdo...',
          '..oddfyyrDDDDDDryyfddo..',
          '..oddfyrDDyDDyDDrffddo..',
          '..oDDfyrDDDDDDDDryfDDo..',
          '..oDDfyyrrDDDDrrryfDDo..',
          '...oDDffyyyyyyyyffDDo...',
          '....ooDDffffffffDDoo....',
          '..ooDDDddddddddddDDDoo..',
          '.oDDdddrrrrrrrrrrdddDDo.',
          '.oDDddffyyyyyyyyffddDDo.',
          '..oDDddddrrrrrrddddDDo..',
          '...ooDDDddddddddDDDoo...',
          '..ooDDddrrffffrrddDDoo..',
          '.oDDdddffyyyyyyffdddDDo.',
          '..oDDddddrrrrrrddddDDo..',
          '...ooDDDddddddddDDDoo...',
          '.....ooDDdrrrrdDDoo.....',
          '.......oooooooooo.......',
          '........................',
          '........................'
        ]
      ]
    }
  };

  // =========================================================================
  // WEAPON SPRITE GRIDS (16x8 to 24x10 pixel art, pointing right)
  // =========================================================================
  const WEAPON_DEFS = {
    pistol: {
      scale: 2,
      pivotX: 3, pivotY: 5,
      palette: { o: OUTLINE, s: '#cbd5e1', S: '#64748b', d: '#334155', b: '#78350f', h: '#ffffff' },
      grid: [
        '................',
        '..ooooooooo.....',
        '.ohsssssssso....',
        '.oSSSSSSSSSo....',
        '..ooodddooo.....',
        '..obbdo.........',
        '..obbo..........',
        '..ooo...........'
      ]
    },
    launcher: {
      scale: 2,
      pivotX: 5, pivotY: 6,
      palette: { o: OUTLINE, s: '#65a30d', S: '#3f6212', d: '#1e293b', r: '#ef4444', h: '#bef264' },
      grid: [
        '....................',
        '.ooooooooooooooooo..',
        'ohsssssssssssssssro.',
        'oSSSSSSSSSSSSSSSSro.',
        'oddddddddddddddddro.',
        '.ooooooooooooooooo..',
        '.....oddo...oddo....',
        '.....ooo....ooo.....'
      ]
    },
    bazooka: {
      scale: 2,
      pivotX: 6, pivotY: 6,
      palette: { o: OUTLINE, g: '#4d7c0f', G: '#365314', s: '#94a3b8', d: '#1e293b', r: '#ef4444', h: '#fca5a5' },
      grid: [
        '......................',
        '.oo..ooooooooooooo....',
        'ossooggggggggggggoo...',
        'ossooggggggggggggrho..',
        'ossooGGGGGGGGGGGGrrro.',
        '.oo..oooooddoooooooo..',
        '.........oddo.........',
        '.........ooo..........'
      ]
    },
    fish: {
      scale: 2,
      pivotX: 4, pivotY: 5,
      palette: { o: OUTLINE, b: '#38bdf8', B: '#0284c7', h: '#e0f2fe', d: '#0f172a', f: '#7dd3fc' },
      grid: [
        '..................',
        '.....oooooooo.....',
        '.oo.ohhhbbbbbo....',
        'obboobbbbbbbdbo...',
        'obboobBBBBBBBbo...',
        '.oo.oBBBBBBBBoo...',
        '.....oooooooo.....',
        '..................'
      ]
    },
    hammer: {
      scale: 2,
      pivotX: 3, pivotY: 6,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#475569', d: '#1e293b', b: '#78350f', h: '#e2e8f0', g: '#f59e0b' },
      grid: [
        '............oooooo..',
        '...........ohssssso.',
        '...........osSSSSSo.',
        '.oooooooooooggggggo.',
        'obbbbbbbbbboggggggo.',
        '.ooooooooooosSSSSSo.',
        '...........oSSSSSdo.',
        '............oooooo..'
      ]
    },
    axe: {
      scale: 2,
      pivotX: 3, pivotY: 6,
      palette: { o: OUTLINE, s: '#cbd5e1', S: '#64748b', d: '#1e293b', b: '#78350f', h: '#ffffff' },
      grid: [
        '...........ooooo....',
        '..........ohsssso...',
        '.........ohssssSSo..',
        '.ooooooooosssSSSSo..',
        'obbbbbbbbbsSSSSddo..',
        '.ooooooooooSSSddo...',
        '...........oSSdo....',
        '............ooo.....'
      ]
    },
    spear: {
      scale: 2,
      pivotX: 4, pivotY: 4,
      palette: { o: OUTLINE, s: '#e2e8f0', S: '#94a3b8', d: '#334155', b: '#78350f', h: '#ffffff', g: '#facc15' },
      grid: [
        '.......................o.',
        '....................oohso',
        '.oooooooooooooooooogohsso',
        'obbbbbbbbbbbbbbbbbgossSSo',
        '.ooooooooooooooooo.oSSdo.',
        '....................ooo..',
        '.........................'
      ]
    },
    dagger: {
      scale: 2,
      pivotX: 3, pivotY: 4,
      palette: { o: OUTLINE, s: '#e2e8f0', S: '#94a3b8', d: '#1e293b', b: '#78350f', h: '#ffffff', g: '#facc15' },
      grid: [
        '..............',
        '......o.......',
        '.ooooogoooooo.',
        'obbhhogsssssso',
        '.ooooogSSSddo.',
        '......o.oooo..',
        '..............'
      ]
    },
    orb: {
      scale: 2,
      pivotX: 5, pivotY: 6,
      palette: { o: OUTLINE, c: '#38bdf8', C: '#0284c7', h: '#e0f2fe', g: '#facc15', w: '#ffffff' },
      grid: [
        '............',
        '...oooooo...',
        '..ohhwccoo..',
        '.ohwcccCCCo.',
        '.occcCCCCCo.',
        '..oCCCCCCo..',
        '..oggggggo..',
        '...oooooo...'
      ]
    },
    dual_pistol: {
      scale: 2,
      pivotX: 3, pivotY: 5,
      palette: { o: OUTLINE, s: '#e2e8f0', S: '#64748b', d: '#334155', g: '#facc15', h: '#ffffff' },
      grid: [
        '................',
        '..ooooooooooo...',
        '.ohssssssssgso..',
        '.oSSSSSSSSSddo..',
        '..ooodddooo.o...',
        '..oggdo.........',
        '..oggo..........',
        '..ooo...........'
      ]
    },
    railgun: {
      scale: 2,
      pivotX: 5, pivotY: 5,
      palette: { o: OUTLINE, s: '#38bdf8', S: '#0284c7', d: '#0f172a', m: '#475569', h: '#e0f2fe' },
      grid: [
        '........................',
        '.oooooooooooooooooooooo.',
        'ommhsssssssssssssssssso.',
        'omdddddddddddddddddddo..',
        'ommhSSSSSSSSSSSSSSSSSSo.',
        '.ooooodddoooooooooooooo.',
        '......oddo..............',
        '......ooo...............'
      ]
    },
    greatsword: {
      scale: 2,
      pivotX: 4, pivotY: 5,
      palette: { o: OUTLINE, s: '#e2e8f0', S: '#64748b', d: '#1e293b', b: '#78350f', g: '#f59e0b', h: '#ffffff' },
      grid: [
        '........................',
        '......oo................',
        '.....oggoooooo..........',
        '.ooooggohssssssssssso...',
        'obbggohSSSSSSSSSSSSSSo..',
        '.ooooggoSSSSSSSSSSSdo...',
        '.....oggoooooo..........',
        '......oo................'
      ]
    },
    scythe: {
      scale: 2,
      pivotX: 4, pivotY: 6,
      palette: { o: OUTLINE, s: '#c084fc', S: '#7e22ce', d: '#1e293b', b: '#334155', h: '#f3e8ff' },
      grid: [
        '..............ooooooo...',
        '.............ohsssssso..',
        '............ohssSSSSSo..',
        '.oooooooooooossSSddo....',
        'obbbbbbbbbbbosSSdo......',
        '.ooooooooooo.oSdo.......',
        '..............oo........',
        '........................'
      ]
    },
    wand: {
      scale: 2,
      pivotX: 3, pivotY: 5,
      palette: { o: OUTLINE, b: '#78350f', B: '#451a03', g: '#facc15', c: '#38bdf8', h: '#e0f2fe' },
      grid: [
        '..................',
        '..............ooo.',
        '.............ohcco',
        '.ooooooooooogohcco',
        'obbbbbbbbbbbgocco.',
        '.ooooooooooo..ooo.',
        '..................'
      ]
    },
    rifle: {
      scale: 2,
      pivotX: 5, pivotY: 5,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#475569', d: '#1e293b', b: '#78350f', h: '#e2e8f0' },
      grid: [
        '....................',
        '.......oo......o....',
        '.ooooooooooooooosoo.',
        'obbhsssssssssssssso.',
        'obbSSSSSSSSSSSSooo..',
        '.oo..oodddoo........',
        '......oddo..........',
        '......ooo...........'
      ]
    },
    smg: {
      scale: 2,
      pivotX: 4, pivotY: 5,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#475569', d: '#1e293b', h: '#e2e8f0', a: '#f59e0b' },
      grid: [
        '................',
        '...oooooooooo...',
        '..ohssssssssso..',
        '.oSSSSSSSSSSSoo.',
        '..oooddooddo....',
        '...oddo..odo....',
        '...ooo...odo....',
        '.........ooo....'
      ]
    },
    shotgun: {
      scale: 2,
      pivotX: 5, pivotY: 5,
      palette: { o: OUTLINE, s: '#cbd5e1', S: '#64748b', b: '#a16207', B: '#713f12', h: '#ffffff' },
      grid: [
        '....................',
        '....ooooooooooooooo.',
        '..oohssssssssssssso.',
        'oobbSSSSSSSSSSSSSSo.',
        'oBBBooooobbbboooooo.',
        '.ooo.....oooo.......',
        '....................',
        '....................'
      ]
    },
    gatling: {
      scale: 2,
      pivotX: 6, pivotY: 6,
      palette: { o: OUTLINE, s: '#cbd5e1', S: '#64748b', d: '#334155', y: '#f59e0b', h: '#ffffff' },
      grid: [
        '......................',
        '.....oooo.............',
        '..ooossssoooooooooooo.',
        '.ohssssssssshssshssso.',
        '.oSSddddSSooSSooSSooo.',
        '.oSSyyyySSsshssshssso.',
        '.oSSddddSSooSSooSSooo.',
        '..ooodddooshssshssso..',
        '....odddo.oooooooooo..',
        '....ooooo.............'
      ]
    },
    sword: {
      scale: 2,
      pivotX: 4, pivotY: 4,
      palette: { o: OUTLINE, b: '#78350f', g: '#facc15', G: '#ca8a04', s: '#e2e8f0', S: '#94a3b8', h: '#ffffff' },
      grid: [
        '......................',
        '.....oo...............',
        '....oggoooooooooooo...',
        '.ooogGghhhhhhhhhhhho..',
        'obbbgGgssssssssssssho.',
        '.ooogGgSSSSSSSSSSSoo..',
        '....oggooooooooooo....',
        '.....oo...............'
      ]
    },
    lightsaber: {
      scale: 2,
      pivotX: 4, pivotY: 4,
      palette: { o: OUTLINE, s: '#cbd5e1', S: '#475569', d: '#1e293b', e: '#38bdf8', h: '#ffffff' },
      grid: [
        '........................',
        '........................',
        '......eeeeeeeeeeeeeeee..',
        '.oooosheeeeeeeeeeeeeeeh.',
        'oSdSSShhhhhhhhhhhhhhhhh.',
        '.oooosheeeeeeeeeeeeeeeh.',
        '......eeeeeeeeeeeeeeee..',
        '........................'
      ]
    },
    katana: {
      scale: 2,
      pivotX: 5, pivotY: 5,
      palette: { o: OUTLINE, d: '#1e293b', r: '#ef4444', g: '#facc15', G: '#ca8a04', s: '#e2e8f0', h: '#ffffff' },
      grid: [
        '........................',
        '...............oooooooo.',
        '......oo..ooooohhhhhhhho',
        '.ooooogooohhhhhssssssso.',
        'odrdrdgGghsssssooooooo..',
        '.ooooogooooooo..........',
        '......oo................',
        '........................'
      ]
    },
    flail: {
      scale: 2,
      pivotX: 3, pivotY: 5,
      palette: { o: OUTLINE, b: '#78350f', s: '#cbd5e1', S: '#64748b', d: '#334155', h: '#ffffff' },
      grid: [
        '..................oo..',
        '................oohso.',
        '..............ooosSSoo',
        '.ooooo........ohsSSSSo',
        'obbbbboosooSoosSSSSSSo',
        '.ooooo........oSSdddSo',
        '..............oooSSSoo',
        '................oSSoo.',
        '..................oo..'
      ]
    },
    laser: {
      scale: 2,
      pivotX: 5, pivotY: 5,
      palette: { o: OUTLINE, w: '#e2e8f0', s: '#64748b', S: '#475569', d: '#1e293b', c: '#38bdf8', h: '#ffffff' },
      grid: [
        '....................',
        '...ooooooooooooo....',
        '..owwwcccwwwssssooo.',
        '.owwwchhcwwwsssccoo.',
        '.oSSSsccssssSSSoooo.',
        '..ooodddooo.........',
        '....oddo............',
        '....ooo.............'
      ]
    },
    staff: {
      scale: 2,
      pivotX: 5, pivotY: 5,
      palette: { o: OUTLINE, b: '#92400e', B: '#5c2808', g: '#facc15', c: '#a855f7', l: '#e9d5ff', h: '#ffffff' },
      grid: [
        '......................',
        '...............oooo...',
        '..............oclhco..',
        '.oooooooooooogcchhco..',
        'oBbbbbbbbbbbbgccccco..',
        '.oooooooooooogclccco..',
        '..............oocco...',
        '...............oooo...'
      ]
    },
    sniper: {
      scale: 2,
      pivotX: 6, pivotY: 5,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#475569', d: '#1e293b', g: '#16a34a', h: '#e2e8f0' },
      grid: [
        '........................',
        '......ooooooo...........',
        '.....odsssssdo..........',
        '.oooooooooooooooooooooo.',
        'oggghssssssssssssssssso.',
        'ogggSSSSSSSSSSoooooooo..',
        '.ooo..oodddoo...........',
        '.......oddo.............'
      ]
    },
    rocket: {
      scale: 2,
      pivotX: 7, pivotY: 5,
      palette: { o: OUTLINE, g: '#4d7c0f', G: '#365314', s: '#94a3b8', d: '#334155', r: '#ef4444', h: '#fca5a5' },
      grid: [
        '......................',
        '.oo..ooooooooooooo....',
        'ossooggggggggggggoo...',
        'ossooggggggggggggrho..',
        'ossooGGGGGGGGGGGGrrro.',
        '.oo..oooooddoooooooo..',
        '.........oddo.........',
        '.........ooo..........'
      ]
    },
    bow: {
      scale: 2,
      pivotX: 4, pivotY: 7,
      palette: { o: OUTLINE, b: '#a16207', B: '#713f12', w: '#e2e8f0', s: '#cbd5e1', r: '#ef4444' },
      grid: [
        '....ooo.......',
        '...obBbo......',
        '..obw.oboo....',
        '..ow...obbo...',
        '.ow.....obo...',
        'oow.....oboo..',
        'orrsssssssso..',
        'oow.....oboo..',
        '.ow.....obo...',
        '..ow...obbo...',
        '..obw.oboo....',
        '...obBbo......',
        '....ooo.......'
      ]
    },
    fist: {
      scale: 2,
      pivotX: 3, pivotY: 5,
      palette: { o: OUTLINE, g: '#f59e0b', G: '#b45309', s: '#cbd5e1', c: '#38bdf8', h: '#fef08a' },
      grid: [
        '............',
        '...oooooo...',
        '..oghhhhgo..',
        '.osggccgggo.',
        '.osGGGGGGgo.',
        '.osGGGGGGgo.',
        '..ogGGGGgo..',
        '...oooooo...'
      ]
    }
  };

  // =========================================================================
  // PROP PIXEL ART GRIDS
  // =========================================================================
  const PROP_DEFS = {
    chest_wood_closed: {
      scale: 2,
      palette: { o: OUTLINE, b: '#b45309', B: '#78350f', l: '#d97706', s: '#94a3b8', g: '#facc15' },
      grid: [
        '................',
        '..oooooooooooo..',
        '.osllllllllllso.',
        '.osbbbbbbbbbbso.',
        '.osssssssssssso.',
        '.osbbboggobbbso.',
        '.osbbboggobbbso.',
        '.osBBBBooBBBBso.',
        '.osBBBBBBBBBBso.',
        '..oooooooooooo..',
        '................'
      ]
    },
    chest_wood_open: {
      scale: 2,
      palette: { o: OUTLINE, b: '#b45309', B: '#78350f', l: '#d97706', s: '#94a3b8', d: '#1e1b24' },
      grid: [
        '..oooooooooooo..',
        '.osllllllllllso.',
        '.osBBBBBBBBBBso.',
        '.osddddddddddso.',
        '.osddddddddddso.',
        '.osssssssssssso.',
        '.osbbbbbbbbbbso.',
        '.osBBBBBBBBBBso.',
        '.osBBBBBBBBBBso.',
        '..oooooooooooo..',
        '................'
      ]
    },
    chest_gold_closed: {
      scale: 2,
      palette: { o: OUTLINE, g: '#facc15', G: '#ca8a04', h: '#fef08a', r: '#ef4444', d: '#92400e' },
      grid: [
        '................',
        '..oooooooooooo..',
        '.oghhhhhhhhhhgo.',
        '.oggggggggggggo.',
        '.ogddddddddddgo.',
        '.oggggorroggggo.',
        '.oggggorroggggo.',
        '.ogGGGgooGGGGgo.',
        '.ogGGGGGGGGGGgo.',
        '..oooooooooooo..',
        '................'
      ]
    },
    chest_gold_open: {
      scale: 2,
      palette: { o: OUTLINE, g: '#facc15', G: '#ca8a04', h: '#fef08a', d: '#1e1b24' },
      grid: [
        '..oooooooooooo..',
        '.oghhhhhhhhhhgo.',
        '.ogGGGGGGGGGGgo.',
        '.ogddddddddddgo.',
        '.ogddddddddddgo.',
        '.oggggggggggggo.',
        '.ogGGGGGGGGGGgo.',
        '.ogGGGGGGGGGGgo.',
        '.ogGGGGGGGGGGgo.',
        '..oooooooooooo..',
        '................'
      ]
    },
    chest_boss_closed: {
      scale: 2,
      palette: { o: OUTLINE, p: '#9333ea', P: '#581c87', g: '#facc15', h: '#fef08a', c: '#38bdf8' },
      grid: [
        '.oo..........oo.',
        '.ogoooooooooogo.',
        '.ogppppppppppgo.',
        '.ogPppppppppPgo.',
        '.oghhhhhhhhhhgo.',
        '.ogpppoccopppgo.',
        '.ogpppoccopppgo.',
        '.ogPPPgooPPPPgo.',
        '.ogPPPPPPPPPPgo.',
        '..oooooooooooo..',
        '................'
      ]
    },
    chest_boss_open: {
      scale: 2,
      palette: { o: OUTLINE, p: '#9333ea', P: '#581c87', g: '#facc15', h: '#fef08a', d: '#140f1f' },
      grid: [
        '.ogoooooooooogo.',
        '.ogppppppppppgo.',
        '.ogddddddddddgo.',
        '.ogddddddddddgo.',
        '.oghhhhhhhhhhgo.',
        '.ogppppppppppgo.',
        '.ogPPPPPPPPPPgo.',
        '.ogPPPPPPPPPPgo.',
        '.ogPPPPPPPPPPgo.',
        '..oooooooooooo..',
        '................'
      ]
    },
    crate: {
      scale: 2,
      palette: { o: OUTLINE, b: '#b45309', B: '#78350f', l: '#d97706', n: '#475569' },
      grid: [
        '.oooooooooooooo.',
        'ollllllllllllllo',
        'olnbbbbbbbbbbnlo',
        'olbbBbbbbbbBbbbo',
        'olbbbBbbbbBbbbbo',
        'olbbbbBbbBbbbbbo',
        'olbbbbbBBbbbbbbo',
        'olbbbbBbbBbbbbbo',
        'olbbbBbbbbBbbbbo',
        'olbbBbbbbbbBbbbo',
        'olnBBBBBBBBBBnlo',
        'oBBBBBBBBBBBBBBo',
        '.oooooooooooooo.'
      ]
    },
    barrel_red: {
      scale: 2,
      palette: { o: OUTLINE, r: '#dc2626', R: '#991b1b', h: '#f87171', s: '#94a3b8', y: '#fde047' },
      grid: [
        '...oooooooooo...',
        '..ohrrrrrrrrho..',
        '.osssssssssssso.',
        '.orhrryyyrrrrRo.',
        '.orhrryyrrrrrRo.',
        '.orhrrryyrrrrRo.',
        '.orhrryyyrrrrRo.',
        '.osssssssssssso.',
        '.orrrrrrrrrrrRo.',
        '..oRRRRRRRRRRo..',
        '...oooooooooo...'
      ]
    },
    barrel_ice: {
      scale: 2,
      palette: { o: OUTLINE, c: '#0284c7', C: '#0369a1', h: '#7dd3fc', s: '#cbd5e1', w: '#f0f9ff' },
      grid: [
        '...oooooooooo...',
        '..ohccccccccho..',
        '.osssssssssssso.',
        '.ochccwccwcccCo.',
        '.ochcccwwccccCo.',
        '.ochccwwwwcccCo.',
        '.ochccwccwcccCo.',
        '.osssssssssssso.',
        '.occcccccccccCo.',
        '..oCCCCCCCCCCo..',
        '...oooooooooo...'
      ]
    },
    barrel_poison: {
      scale: 2,
      palette: { o: OUTLINE, g: '#16a34a', G: '#14532d', h: '#4ade80', s: '#64748b', y: '#bef264' },
      grid: [
        '...oooooooooo...',
        '..ohggggggggho..',
        '.osssssssssssso.',
        '.oghggyyyygggGo.',
        '.oghgygyygyggGo.',
        '.oghggyyyygggGo.',
        '.oghgggGGggggGo.',
        '.osssssssssssso.',
        '.ogggggggggggGo.',
        '..oGGGGGGGGGGo..',
        '...oooooooooo...'
      ]
    },
    pillar: {
      scale: 2,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#64748b', d: '#334155', h: '#cbd5e1' },
      grid: [
        '.oooooooooooooo.',
        'ohhhhhhhhhhhhhho',
        'osssssssssssssso',
        '.ooSSSSSSSSSSoo.',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '..oshsSssSssSo..',
        '.oossssssssssoo.',
        'oSSSSSSSSSSSSSSo',
        'oddddddddddddddo',
        '.oooooooooooooo.'
      ]
    },
    statue: {
      scale: 2,
      palette: { o: OUTLINE, s: '#cbd5e1', S: '#94a3b8', d: '#475569', h: '#f1f5f9', g: '#facc15' },
      grid: [
        '.....oooooo.....',
        '....ohssssho....',
        '....osssssso....',
        '....oSssssSo....',
        '...oohsssshoo...',
        '..oshsggssshso..',
        '..osssggssssso..',
        '...osssssssso...',
        '...oSssssssSo...',
        '...oSssssssSo...',
        '..ooSSSSSSSSoo..',
        '.ohssssssssssho.',
        '.oSSSSSSSSSSSSo.',
        'oSddddddddddddSo',
        'oooooooooooooooo'
      ]
    },
    gasha: {
      scale: 2,
      palette: { o: OUTLINE, r: '#ef4444', R: '#b91c1c', w: '#e0f2fe', h: '#ffffff', y: '#facc15', b: '#3b82f6', g: '#22c55e', s: '#cbd5e1', S: '#64748b' },
      grid: [
        '....oooooooo....',
        '...orrrrrrrro...',
        '..oowwwwwwwwoo..',
        '.owhwwrryywwwwo.',
        '.owhwrrybbgwwwo.',
        '.owwwybbggrwwwo.',
        '.owwwggrrybwwwo.',
        '..oorrrrrrrroo..',
        '..orrrrssrrrro..',
        '..orrrsSSsrrro..',
        '..orrrroorrrro..',
        '..oRRRroorRRRo..',
        '..oRRRRRRRRRRo..',
        '..oooooooooooo..'
      ]
    },
    vending: {
      scale: 2,
      palette: { o: OUTLINE, c: '#0ea5e9', C: '#0369a1', h: '#bae6fd', d: '#1e293b', r: '#ef4444', y: '#facc15', g: '#22c55e', s: '#cbd5e1' },
      grid: [
        '..oooooooooooo..',
        '.ohccccccccccco.',
        '.ocddddddddccco.',
        '.ocdrryyggdccco.',
        '.ocddddddddccco.',
        '.ocdggrryydccco.',
        '.ocddddddddccco.',
        '.occcccccccssco.',
        '.occcccccccssco.',
        '.ocddddddddccco.',
        '.ocddddddddccco.',
        '.oCCCCCCCCCCCCo.',
        '..ooCCooooCCoo..',
        '..oooo....oooo..'
      ]
    },
    sofa: {
      scale: 2,
      palette: { o: OUTLINE, r: '#dc2626', R: '#991b1b', h: '#f87171', b: '#78350f' },
      grid: [
        '..oooooooooooooooooo..',
        '.ohrrrrrrrrrrrrrrrrho.',
        '.orrrrrRrrrrrrRrrrrro.',
        'oorrrrrrrrrrrrrrrrrroo',
        'ohrroRrrrrrrrrrrRorrho',
        'orrrroooooooooooorrrro',
        'orrrrhrrrrrrrrrrhorrro',
        'oRRRrrrrrrrrrrrrrrRRRo',
        'oRRRRRRRRRRRRRRRRRRRRo',
        '.oobboooooooooooobboo.',
        '..ooo............ooo..'
      ]
    },
    tv: {
      scale: 2,
      palette: { o: OUTLINE, s: '#64748b', d: '#334155', c: '#38bdf8', h: '#e0f2fe', b: '#78350f', r: '#ef4444' },
      grid: [
        '...o........o...',
        '....o......o....',
        '.....oo..oo.....',
        '..oooooooooooo..',
        '.osssssssssssso.',
        '.osdddddddddsso.',
        '.osdhhccccccdro.',
        '.osdhcccccccdso.',
        '.osdccccccccdso.',
        '.osdddddddddsso.',
        '.oddddddddddddo.',
        '..oobboooobboo..',
        '..oooo....oooo..'
      ]
    },
    trash: {
      scale: 2,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#64748b', d: '#334155', h: '#e2e8f0' },
      grid: [
        '..oooooooooo..',
        '.ohhhhhhhhhho.',
        '.oSSSSSSSSSSo.',
        '..osSssSssSo..',
        '..osSssSssSo..',
        '..osSssSssSo..',
        '..osSssSssSo..',
        '..osSssSssSo..',
        '..osSssSssSo..',
        '..oSdddddddSo.',
        '...oooooooo...'
      ]
    },
    forge: {
      scale: 2,
      palette: { o: OUTLINE, s: '#94a3b8', S: '#475569', d: '#1e293b', h: '#e2e8f0', b: '#92400e', B: '#5c2808', f: '#f97316', y: '#fde047' },
      grid: [
        '.....oo.........',
        '....ofyo........',
        '.oooooooooooo...',
        'ohhhhhhhhhhhhoo.',
        'oSSSSSSSSSSSSSSo',
        '..ooSSSSSSSSooo.',
        '....oSddddSo....',
        '...oSSddddSSo...',
        '..oobbbbbbbboo..',
        '..obbbBbbBbbbo..',
        '..oBBBbbbbBBBo..',
        '..oooooooooooo..'
      ]
    },
    safe: {
      scale: 2,
      palette: { o: OUTLINE, s: '#64748b', S: '#475569', d: '#1e293b', h: '#94a3b8', g: '#facc15', G: '#ca8a04' },
      grid: [
        '.oooooooooooooo.',
        'ohhhhhhhhhhhhhho',
        'ohsddddddddddsho',
        'osdSSSSSSSSSSdso',
        'osdSSooggSSggdso',
        'osdSSogGgoSGGdso',
        'osdSSooggSSggdso',
        'osdSSSSSSSSSSdso',
        'osddddddddddddso',
        'oSSSSSSSSSSSSSSo',
        '.ooddoooooooddo.',
        '..ooo......ooo..'
      ]
    },
    potion_hp: {
      scale: 2,
      palette: {
        o: OUTLINE,
        c: '#d97706', C: '#92400e', // cork stopper
        g: '#e2e8f0', G: '#94a3b8', // glass rim & neck
        r: '#ef4444', R: '#b91c1c', d: '#7f1d1d', // crimson liquid
        p: '#fca5a5', h: '#ffffff'  // shine & glass highlight
      },
      grid: [
        '.....oooo.....',
        '....ocCCco....',
        '....ocCCco....',
        '...oggggggo...',
        '....oGggGo....',
        '....oGggGo....',
        '...ogrrrrgo...',
        '..ogprrrrrgo..',
        '.oghprrrrrRgo.',
        '.oghrrrrrrRgo.',
        '.ogprrrrrrRgo.',
        '.ogrrrrrrrRgo.',
        '..oRrrrrRRRo..',
        '...oRddddRo...',
        '....oooooo....'
      ]
    },
    potion_en: {
      scale: 2,
      palette: {
        o: OUTLINE,
        c: '#d97706', C: '#92400e', // cork stopper
        g: '#e0f2fe', G: '#7dd3fc', // glass rim & neck
        b: '#0ea5e9', B: '#0369a1', d: '#1e3a8a', // vivid cyan-blue liquid
        l: '#67e8f9', h: '#ffffff'  // bright cyan glow & glass shine
      },
      grid: [
        '.....oooo.....',
        '....ocCCco....',
        '....ocCCco....',
        '...oggggggo...',
        '....oGggGo....',
        '....oGggGo....',
        '...ogbbbbgo...',
        '..oglbbbbbgo..',
        '.oghlbbbbbBgo.',
        '.oghbbbbbbBgo.',
        '.oglbbbbbbBgo.',
        '.ogbbbbbbbBgo.',
        '..oBbbbbBBBo..',
        '...oBddddBo...',
        '....oooooo....'
      ]
    },
    shop_pedestal: {
      scale: 2,
      palette: {
        o: OUTLINE,
        w: '#a16207', W: '#713f12', l: '#ca8a04', // warm oak wood rim
        s: '#64748b', S: '#475569', d: '#1e293b', // carved stone base
        m: '#312e81', M: '#1e1b4b',               // deep royal merchant mat
        g: '#facc15', h: '#fef08a'                // gold corner studs
      },
      grid: [
        '..oooooooooooooooo..',
        '.olwwwwwwwwwwwwwwlo.',
        'olwgmmmmmmmmmmmmgwlo',
        'owmmMMMMMMMMMMMMmmwo',
        'owmmMMMMMMMMMMMMmmwo',
        'owmmMMMMMMMMMMMMmmwo',
        'owwgmmmmmmmmmmmmgwwo',
        'oWWWWWWWWWWWWWWWWWWo',
        'osssssssssssssssssso',
        '.oSddddddddddddddSo.',
        '..oooooooooooooooo..'
      ]
    }
  };

  // =========================================================================
  // TILE BAKING (16x16 crisp pixel tiles -> scaled cleanly to any T)
  // =========================================================================
  const TILES = {
    floors: {},
    wallsTop: {},
    wallsFront: {}
  };

  function normalizeBiome(biome) {
    if (biome && typeof biome === 'object') biome = biome.id || biome.biomeIdx || biome;
    if (biome === 'lobby' || biome === 0 || biome === '0') return 'lobby';
    if (biome === 2 || biome === '2' || biome === 'glacier' || biome === 'ice' || biome === 'snow') return '2';
    if (biome === 3 || biome === '3' || biome === 'volcano' || biome === 'lava' || biome === 'hell') return '3';
    return '1';
  }

  function bakeFloorVariants() {
    const biomes = {
      '1': { base: '#5a6270', alt: '#525a68', light: '#6c7585', mortar: '#3a404c', accent: '#3d8c40', accent2: '#5cb85c' },
      '2': { base: '#8bb8d9', alt: '#7ea9cc', light: '#c2e3f7', mortar: '#4a6d8c', accent: '#38bdf8', accent2: '#f0f9ff' },
      '3': { base: '#3d3336', alt: '#342b2e', light: '#4f4246', mortar: '#211a1c', accent: '#ea580c', accent2: '#facc15' },
      'lobby': { base: '#7c5233', alt: '#70482b', light: '#936440', mortar: '#4a2e1a', accent: '#5c3920', accent2: '#a8764d' }
    };

    Object.keys(biomes).forEach(bk => {
      const p = biomes[bk];
      TILES.floors[bk] = [];
      for (let v = 0; v < 8; v++) {
        const c = createCanvas(16, 16);
        const g = c.getContext('2d');

        if (bk === 'lobby') {
          // Warm wooden tavern planks
          g.fillStyle = p.base;
          g.fillRect(0, 0, 16, 16);
          // 4 horizontal planks
          for (let py = 0; py < 16; py += 4) {
            g.fillStyle = ((py / 4 + v) % 2 === 0) ? p.base : p.alt;
            g.fillRect(0, py, 16, 3);
            g.fillStyle = p.light;
            g.fillRect(0, py, 16, 1);
            g.fillStyle = p.mortar;
            g.fillRect(0, py + 3, 16, 1);
            // Vertical plank seam + nails
            const seam = ((v * 5 + py * 3) % 12) + 2;
            g.fillStyle = p.mortar;
            g.fillRect(seam, py, 1, 4);
            g.fillStyle = '#362112';
            g.fillRect((seam + 1) % 16, py + 1, 1, 1);
            g.fillRect((seam + 14) % 16, py + 2, 1, 1);
          }
          // Subtle wood grain
          g.fillStyle = p.accent;
          g.fillRect((v * 3) % 11, 2, 4, 1);
          g.fillRect((v * 7) % 10, 10, 5, 1);
        } else if (bk === '2') {
          // Glacier Castle / Ice Palace luminous frosted flagstones
          g.fillStyle = p.base;
          g.fillRect(0, 0, 16, 16);

          // Alternating sub-stone slabs for grand royal ice-palace tiling
          g.fillStyle = p.alt;
          if (v % 2 === 0) {
            g.fillRect(0, 0, 8, 8);
            g.fillRect(8, 8, 8, 8);
          } else {
            g.fillRect(8, 0, 8, 8);
            g.fillRect(0, 8, 8, 8);
          }

          // Subtle polished glacier sheen bands (mid-frost tone, keeps bullets readable)
          g.fillStyle = '#a4cde8';
          if (v === 0 || v === 3 || v === 6) {
            g.fillRect(2, 2, 4, 1);
            g.fillRect(3, 3, 3, 1);
            g.fillRect(10, 10, 4, 1);
            g.fillRect(11, 11, 3, 1);
          } else {
            g.fillRect(10, 2, 3, 1);
            g.fillRect(2, 10, 4, 1);
          }

          // Crisp mortar borders & varied royal palace slab seams
          g.fillStyle = p.mortar;
          g.fillRect(0, 15, 16, 1);
          g.fillRect(15, 0, 1, 16);
          if (v % 3 === 0) {
            g.fillRect(0, 7, 16, 1);
            g.fillRect(7, 0, 1, 16);
          } else if (v % 3 === 1) {
            g.fillRect(0, 8, 16, 1);
            g.fillRect(9, 0, 1, 8);
            g.fillRect(4, 8, 1, 8);
          } else {
            g.fillRect(0, 7, 16, 1);
            g.fillRect(11, 0, 1, 7);
            g.fillRect(5, 8, 1, 8);
          }

          // Crisp top-left bevel specular highlights on flagstones
          g.fillStyle = p.light;
          g.fillRect(0, 0, 6, 1);
          g.fillRect(0, 0, 1, 6);
          if (v % 3 === 0) {
            g.fillRect(8, 0, 6, 1);
            g.fillRect(8, 0, 1, 6);
            g.fillRect(0, 8, 6, 1);
            g.fillRect(0, 8, 1, 6);
            g.fillRect(8, 8, 6, 1);
            g.fillRect(8, 8, 1, 6);
          } else if (v % 3 === 1) {
            g.fillRect(10, 0, 4, 1);
            g.fillRect(10, 0, 1, 6);
            g.fillRect(5, 9, 8, 1);
            g.fillRect(5, 9, 1, 5);
          } else {
            g.fillRect(0, 8, 4, 1);
            g.fillRect(6, 8, 8, 1);
            g.fillRect(6, 8, 1, 5);
          }
          // Corner specular pinpoint
          g.fillStyle = p.accent2;
          g.fillRect(0, 0, 1, 1);
          g.fillRect(8, 8, 1, 1);

          // Delicate diagonal ice cracks / veins with pale refraction edge
          if (v === 1 || v === 5 || v === 6) {
            g.fillStyle = p.mortar;
            if (v === 1) {
              g.fillRect(2, 3, 2, 1);
              g.fillRect(4, 4, 2, 1);
              g.fillRect(5, 5, 2, 1);
              g.fillRect(6, 6, 1, 1);
              g.fillStyle = p.light;
              g.fillRect(3, 2, 2, 1);
              g.fillRect(5, 3, 1, 1);
            } else if (v === 5) {
              g.fillRect(10, 9, 2, 1);
              g.fillRect(8, 10, 2, 1);
              g.fillRect(7, 11, 2, 1);
              g.fillRect(6, 12, 1, 2);
              g.fillStyle = p.light;
              g.fillRect(10, 10, 2, 1);
              g.fillRect(8, 11, 1, 1);
            } else {
              g.fillRect(11, 2, 2, 1);
              g.fillRect(10, 3, 1, 2);
              g.fillRect(9, 5, 1, 1);
              g.fillStyle = p.accent;
              g.fillRect(10, 4, 1, 1);
            }
          }

          // Frosted snowdrifts tucked neatly in tile corners
          if (v === 2 || v === 4 || v === 7) {
            g.fillStyle = p.light;
            if (v === 2) {
              g.fillRect(1, 12, 4, 2);
              g.fillRect(1, 11, 2, 1);
              g.fillStyle = p.accent2;
              g.fillRect(1, 13, 3, 1);
              g.fillRect(1, 12, 1, 1);
            } else if (v === 4) {
              g.fillRect(11, 1, 3, 2);
              g.fillRect(12, 3, 2, 1);
              g.fillStyle = p.accent2;
              g.fillRect(12, 1, 2, 1);
            } else {
              g.fillRect(1, 1, 3, 2);
              g.fillRect(11, 12, 3, 2);
              g.fillStyle = p.accent2;
              g.fillRect(1, 1, 2, 1);
              g.fillRect(12, 13, 2, 1);
            }
          }

          // Sparkling diamond crystal glints
          if (v === 0 || v === 3 || v === 4 || v === 7) {
            const gx = (v === 0) ? 11 : (v === 3) ? 4 : (v === 4) ? 4 : 11;
            const gy = (v === 0) ? 4 : (v === 3) ? 11 : (v === 4) ? 11 : 4;
            g.fillStyle = p.accent;
            g.fillRect(gx - 1, gy, 3, 1);
            g.fillRect(gx, gy - 1, 1, 3);
            g.fillStyle = p.accent2;
            g.fillRect(gx, gy, 1, 1);
            if (v === 7) {
              g.fillStyle = p.accent;
              g.fillRect(3, 11, 3, 1);
              g.fillRect(4, 10, 1, 3);
              g.fillStyle = p.accent2;
              g.fillRect(4, 11, 1, 1);
            }
          }
        } else {
          // Dungeon flagstones
          g.fillStyle = p.base;
          g.fillRect(0, 0, 16, 16);
          // Subtle 2x2 sub-stone pattern
          g.fillStyle = p.alt;
          if (v % 2 === 0) {
            g.fillRect(0, 0, 8, 8);
            g.fillRect(8, 8, 8, 8);
          } else {
            g.fillRect(8, 0, 8, 8);
            g.fillRect(0, 8, 8, 8);
          }
          // Top-left bevel highlights
          g.fillStyle = p.light;
          g.fillRect(1, 1, 6, 1);
          g.fillRect(1, 1, 1, 5);
          g.fillRect(9, 9, 6, 1);
          // Mortar borders
          g.fillStyle = p.mortar;
          g.fillRect(0, 15, 16, 1);
          g.fillRect(15, 0, 16, 16);
          if (v % 3 === 0) {
            g.fillRect(0, 7, 16, 1);
            g.fillRect(7, 0, 1, 16);
          } else if (v % 3 === 1) {
            g.fillRect(0, 8, 16, 1);
            g.fillRect(9, 0, 1, 8);
            g.fillRect(4, 8, 1, 8);
          }
          // Variant details: cracks, pebbles, moss, frost, or lava veins
          if (v === 2 || v === 5) {
            // Subtle stone crack
            g.fillStyle = p.mortar;
            g.fillRect(4, 4, 2, 1);
            g.fillRect(6, 5, 2, 1);
            g.fillRect(7, 6, 1, 2);
          }
          if (v === 3 || v === 6) {
            // Pebbles
            g.fillStyle = p.light;
            g.fillRect(3, 11, 2, 1);
            g.fillRect(11, 4, 1, 1);
            g.fillStyle = p.mortar;
            g.fillRect(3, 12, 2, 1);
          }
          if (v === 4 || v === 7) {
            if (bk === '1') {
              // Moss patches
              g.fillStyle = p.accent;
              g.fillRect(1, 12, 3, 2);
              g.fillRect(2, 11, 2, 1);
              g.fillStyle = p.accent2;
              g.fillRect(2, 12, 1, 1);
              if (v === 7) {
                g.fillStyle = p.accent;
                g.fillRect(11, 2, 3, 2);
                g.fillStyle = p.accent2;
                g.fillRect(12, 2, 1, 1);
              }
            } else if (bk === '3') {
              // Glowing lava cracks
              g.fillStyle = p.accent;
              g.fillRect(3, 10, 3, 1);
              g.fillRect(5, 11, 3, 1);
              g.fillRect(7, 12, 2, 1);
              g.fillStyle = p.accent2;
              g.fillRect(5, 11, 2, 1);
            }
          }
        }
        TILES.floors[bk].push(c);
      }
    });

    // Ornate Lobby Tavern Carpet tiles (center & gold-trimmed edge)
    const carpet = createCanvas(16, 16);
    const cg = carpet.getContext('2d');
    cg.fillStyle = '#991b1b';
    cg.fillRect(0, 0, 16, 16);
    cg.fillStyle = '#b91c1c';
    cg.fillRect(1, 1, 14, 14);
    // Subtle diamond weave
    cg.fillStyle = '#7f1d1d';
    cg.fillRect(7, 2, 2, 2);
    cg.fillRect(2, 7, 2, 2);
    cg.fillRect(12, 7, 2, 2);
    cg.fillRect(7, 12, 2, 2);
    cg.fillStyle = '#d97706';
    cg.fillRect(7, 7, 2, 2);
    TILES.floors.carpet = carpet;
  }

  function bakeWallTiles() {
    const palettes = {
      '1': { top: '#434b5c', topHi: '#647087', topLo: '#2b313d', face: '#323846', faceHi: '#4a5266', faceLo: '#1e222b', accent: '#3d8c40' },
      '2': { top: '#25446b', topHi: '#60a5fa', topLo: '#162c4a', face: '#2b4f7d', faceHi: '#325c8c', faceLo: '#162c4a', accent: '#e0f2fe' },
      '3': { top: '#3a2a2e', topHi: '#594147', topLo: '#1f1518', face: '#2b1e22', faceHi: '#453036', faceLo: '#160e10', accent: '#ea580c' },
      'lobby': { top: '#593b28', topHi: '#785239', topLo: '#362216', face: '#472e1e', faceHi: '#63422c', faceLo: '#29190f', accent: '#f59e0b' }
    };

    Object.keys(palettes).forEach(bk => {
      const p = palettes[bk];

      if (bk === '2') {
        // Glacier Castle deep royal sapphire ice-brick top cap with frosted snow accents
        const topC = createCanvas(16, 16);
        const tg = topC.getContext('2d');
        tg.fillStyle = p.top;
        tg.fillRect(0, 0, 16, 16);
        // Alternating glacial brick highlights
        tg.fillStyle = p.faceHi;
        tg.fillRect(0, 1, 7, 6);
        tg.fillRect(8, 9, 7, 6);
        // Crisp icy azure top bevels
        tg.fillStyle = p.topHi;
        tg.fillRect(0, 0, 16, 1);
        tg.fillRect(0, 8, 16, 1);
        tg.fillRect(0, 1, 1, 6);
        tg.fillRect(8, 9, 1, 6);
        // Frosted snow-cap glints on upper edges
        tg.fillStyle = p.accent;
        tg.fillRect(1, 0, 5, 1);
        tg.fillRect(9, 8, 5, 1);
        tg.fillStyle = '#38bdf8';
        tg.fillRect(11, 3, 3, 1);
        tg.fillRect(12, 2, 1, 3);
        tg.fillStyle = p.accent;
        tg.fillRect(12, 3, 1, 1);
        // Deep sapphire mortar seams
        tg.fillStyle = p.topLo;
        tg.fillRect(0, 7, 16, 1);
        tg.fillRect(0, 15, 16, 1);
        tg.fillRect(7, 0, 1, 8);
        tg.fillRect(15, 8, 1, 8);
        TILES.wallsTop[bk] = topC;

        // 2.5D Glacier Castle Wall Front: royal sapphire masonry + frosted snow-cap + hanging icicles
        const frontC = createCanvas(16, 16);
        const fg = frontC.getContext('2d');
        // Top cap (0..8)
        fg.fillStyle = p.top;
        fg.fillRect(0, 0, 16, 9);
        fg.fillStyle = p.faceHi;
        fg.fillRect(1, 1, 6, 5);
        fg.fillRect(9, 1, 6, 5);
        // Icy azure upper bevel
        fg.fillStyle = p.topHi;
        fg.fillRect(0, 0, 16, 1);
        fg.fillRect(0, 6, 16, 1);
        // Bright frosted snow-cap trim along front ledge
        fg.fillStyle = '#bae6fd';
        fg.fillRect(0, 6, 16, 1);
        fg.fillStyle = p.accent;
        fg.fillRect(0, 7, 16, 1);
        fg.fillStyle = '#f0f9ff';
        fg.fillRect(1, 7, 5, 1);
        fg.fillRect(8, 7, 6, 1);
        // Top mortar & overhang shadow lip
        fg.fillStyle = p.topLo;
        fg.fillRect(7, 0, 1, 6);
        fg.fillRect(0, 8, 16, 1);

        // Shaded royal sapphire masonry front face (9..15)
        fg.fillStyle = p.face;
        fg.fillRect(0, 9, 16, 7);
        // Glacial ice-brick courses
        fg.fillStyle = p.faceHi;
        fg.fillRect(1, 9, 6, 3);
        fg.fillRect(9, 9, 6, 3);
        fg.fillRect(4, 13, 8, 2);
        // Crisp icy bevel highlights on bricks
        fg.fillStyle = p.topHi;
        fg.fillRect(1, 9, 6, 1);
        fg.fillRect(9, 9, 6, 1);
        fg.fillRect(4, 13, 8, 1);
        // Deep sapphire brick mortar & bottom edge
        fg.fillStyle = p.faceLo;
        fg.fillRect(0, 12, 16, 1);
        fg.fillRect(7, 9, 1, 3);
        fg.fillRect(3, 13, 1, 3);
        fg.fillRect(12, 13, 1, 3);
        fg.fillRect(0, 15, 16, 1);

        // Crystalline hanging icicles along the wall front overhang
        // Left prominent icicle (x=2..4, y=8..13)
        fg.fillStyle = '#38bdf8';
        fg.fillRect(2, 8, 3, 2);
        fg.fillRect(3, 10, 2, 2);
        fg.fillRect(3, 12, 1, 2);
        fg.fillStyle = p.accent;
        fg.fillRect(2, 8, 2, 1);
        fg.fillRect(3, 9, 1, 3);
        fg.fillStyle = '#f0f9ff';
        fg.fillRect(3, 8, 1, 2);

        // Center-right sharp icicle (x=9..10, y=8..12)
        fg.fillStyle = '#38bdf8';
        fg.fillRect(9, 8, 2, 2);
        fg.fillRect(9, 10, 1, 2);
        fg.fillStyle = p.accent;
        fg.fillRect(9, 8, 1, 3);

        // Far-right tall crystal icicle (x=13..14, y=8..14)
        fg.fillStyle = '#38bdf8';
        fg.fillRect(13, 8, 2, 2);
        fg.fillRect(13, 10, 2, 2);
        fg.fillRect(14, 12, 1, 2);
        fg.fillStyle = p.accent;
        fg.fillRect(13, 8, 1, 3);
        fg.fillRect(14, 11, 1, 2);
        fg.fillStyle = '#f0f9ff';
        fg.fillRect(13, 8, 1, 1);

        TILES.wallsFront[bk] = frontC;
        return;
      }

      // Solid top roof/wall cap (when no floor directly below)
      const topC = createCanvas(16, 16);
      const tg = topC.getContext('2d');
      tg.fillStyle = p.top;
      tg.fillRect(0, 0, 16, 16);
      tg.fillStyle = p.topHi;
      tg.fillRect(0, 0, 16, 1);
      tg.fillRect(0, 8, 16, 1);
      tg.fillStyle = p.topLo;
      tg.fillRect(0, 7, 16, 1);
      tg.fillRect(0, 15, 16, 1);
      tg.fillRect(7, 0, 1, 8);
      tg.fillRect(15, 8, 1, 8);
      TILES.wallsTop[bk] = topC;

      // 2.5D Wall with beveled stone top cap (9px) + shaded masonry front face (7px)
      const frontC = createCanvas(16, 16);
      const fg = frontC.getContext('2d');
      // Top cap (0..8)
      fg.fillStyle = p.top;
      fg.fillRect(0, 0, 16, 9);
      fg.fillStyle = p.topHi;
      fg.fillRect(0, 0, 16, 1);
      fg.fillRect(1, 7, 14, 1); // crisp front bevel rim!
      fg.fillStyle = p.topLo;
      fg.fillRect(7, 0, 1, 8);
      fg.fillRect(0, 8, 16, 1); // overhang lip
      // Shaded masonry front face (9..15)
      fg.fillStyle = p.face;
      fg.fillRect(0, 9, 16, 7);
      // Brick courses on front face
      fg.fillStyle = p.faceHi;
      fg.fillRect(1, 9, 6, 1);
      fg.fillRect(9, 9, 6, 1);
      fg.fillRect(5, 13, 6, 1);
      fg.fillStyle = p.faceLo;
      fg.fillRect(0, 12, 16, 1);
      fg.fillRect(7, 9, 1, 3);
      fg.fillRect(3, 13, 1, 3);
      fg.fillRect(12, 13, 1, 3);
      fg.fillRect(0, 15, 16, 1); // bottom dark edge
      // Biome flavor accent on masonry
      fg.fillStyle = p.accent;
      if (bk === '1') {
        fg.fillRect(2, 9, 2, 2);
        fg.fillRect(3, 11, 1, 1);
      } else if (bk === '3') {
        fg.fillRect(6, 12, 3, 1);
      }
      TILES.wallsFront[bk] = frontC;
    });
  }

  // =========================================================================
  // BAKED CACHE STORAGE
  // =========================================================================
  const BAKED = {
    heroes: {},
    pet: null,
    petNap: null,
    merc: null,
    enemies: {},
    bosses: {},
    weapons: {},
    props: {}
  };

  function init() {
    if (initialized) return;
    initialized = true;

    // Bake Heroes (16x16 @ scale 2 -> 32x32)
    Object.keys(HERO_DEFS).forEach(id => {
      BAKED.heroes[id] = bakeAnimPair(HERO_DEFS[id].frames, HERO_DEFS[id].palette, 2);
    });

    // Bake Pet & Mercenary
    BAKED.pet = bakeAnimPair(PET_DEF.frames, PET_DEF.palette, 2);
    BAKED.petNap = bakeSprite(PET_DEF.nap, PET_DEF.palette, 2);
    BAKED.merc = bakeAnimPair(MERC_DEF.frames, MERC_DEF.palette, 2);

    // Bake Normal Enemies (16x16 @ scale 2 -> 32x32)
    Object.keys(ENEMY_DEFS).forEach(id => {
      BAKED.enemies[id] = bakeAnimPair(ENEMY_DEFS[id].frames, ENEMY_DEFS[id].palette, 2);
    });

    // Bake Bosses (24x24 @ scale 3 -> 72x72)
    Object.keys(BOSS_DEFS).forEach(id => {
      BAKED.bosses[id] = bakeAnimPair(BOSS_DEFS[id].frames, BOSS_DEFS[id].palette, 3);
    });

    // Bake Weapons
    Object.keys(WEAPON_DEFS).forEach(id => {
      const def = WEAPON_DEFS[id];
      BAKED.weapons[id] = {
        img: bakeSprite(def.grid, def.palette, def.scale),
        pivotX: def.pivotX * def.scale,
        pivotY: def.pivotY * def.scale,
        w: def.grid[0].length * def.scale,
        h: def.grid.length * def.scale
      };
    });

    // Bake Props
    Object.keys(PROP_DEFS).forEach(id => {
      const def = PROP_DEFS[id];
      BAKED.props[id] = bakeSprite(def.grid, def.palette, def.scale);
    });

    // Bake Tiles
    bakeFloorVariants();
    bakeWallTiles();
  }

  function ensureInit() {
    if (!initialized) init();
  }

  // =========================================================================
  // ENTITY DRAWING HELPERS
  // =========================================================================
  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 24, ' + (alpha == null ? 0.36 : alpha) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFrozenCrystal(ctx, x, y, radius) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.15);
    ctx.lineTo(radius * 0.85, -radius * 0.4);
    ctx.lineTo(radius * 0.72, radius * 0.75);
    ctx.lineTo(0, radius * 0.95);
    ctx.lineTo(-radius * 0.72, radius * 0.75);
    ctx.lineTo(-radius * 0.85, -radius * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular ice facet
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.45, -radius * 0.5);
    ctx.lineTo(0, -radius * 0.95);
    ctx.lineTo(radius * 0.12, -radius * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function resolveEnemyKey(enemyType, isBoss, bossId) {
    if (isBoss || bossId) {
      const bk = String(bossId || enemyType || '').toLowerCase();
      if (BAKED.bosses[bk]) return { isBoss: true, key: bk };
      if (bk.indexOf('crab') >= 0 || bk.indexOf('crystal') >= 0) return { isBoss: true, key: 'crystal_crab' };
      if (bk.indexOf('worm') >= 0 || bk.indexOf('volcanic') >= 0) return { isBoss: true, key: 'volcanic_sandworm' };
      if (bk.indexOf('snow') >= 0 || bk.indexOf('yeti') >= 0 || bk.indexOf('ice') >= 0) return { isBoss: true, key: 'snowman_king' };
      if (bk.indexOf('volcano') >= 0 || bk.indexOf('overlord') >= 0 || bk.indexOf('demon') >= 0 || bk.indexOf('lava') >= 0) return { isBoss: true, key: 'volcano_overlord' };
      return { isBoss: true, key: 'goblin_priest' };
    }
    const k = String(enemyType || 'goblin').toLowerCase();
    if (BAKED.bosses[k]) return { isBoss: true, key: k };
    if (BAKED.enemies[k]) return { isBoss: false, key: k };
    if (k.indexOf('ice_mage') >= 0 || k.indexOf('ice_wiz') >= 0 || k.indexOf('frost_wiz') >= 0 || k.indexOf('wizard') >= 0) return { isBoss: false, key: 'ice_wizard' };
    if (k.indexOf('volcano_mage') >= 0) return { isBoss: false, key: 'volcano_mage' };
    if (k.indexOf('boar') >= 0) return { isBoss: false, key: 'boar' };
    if (k.indexOf('slime') >= 0) return { isBoss: false, key: 'slime' };
    if (k.indexOf('skel') >= 0) return { isBoss: false, key: 'skeleton' };
    if (k.indexOf('frost') >= 0 || k.indexOf('ice_knight') >= 0) return { isBoss: false, key: 'frost_knight' };
    if (k.indexOf('bat') >= 0) return { isBoss: false, key: 'bat' };
    if (k.indexOf('bomb') >= 0 || k.indexOf('miner') >= 0) return { isBoss: false, key: 'bomber' };
    if (k.indexOf('fire_knight') >= 0 || k.indexOf('flame') >= 0) return { isBoss: false, key: 'fire_knight' };
    if (k.indexOf('beetle') >= 0 || k.indexOf('lava') >= 0 || k.indexOf('bug') >= 0) return { isBoss: false, key: 'lava_beetle' };
    if (k.indexOf('turret') >= 0 || k.indexOf('cannon') >= 0) return { isBoss: false, key: 'turret' };
    return { isBoss: false, key: 'goblin' };
  }

  // =========================================================================
  // PUBLIC DRAW API
  // =========================================================================
  function drawHero(ctx, heroId, x, y, facing, walkPhase, invulnFlash) {
    ensureInit();
    const key = (heroId && BAKED.heroes[heroId]) ? heroId : 'knight';
    const sprite = BAKED.heroes[key];
    const moving = !!walkPhase && Math.abs(walkPhase) > 0.001;
    const frameIdx = moving ? (Math.floor(Math.abs(walkPhase) * 2.5) % 2) : 0;
    const bob = moving ? -Math.abs(Math.sin(walkPhase * 4)) * 2.5 : 0;

    drawShadow(ctx, x, y + 13, 11, 4.5, 0.38);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (facing < 0) ctx.scale(-1, 1);

    if (invulnFlash) {
      ctx.globalAlpha = 0.65;
    }
    ctx.drawImage(sprite.frames[frameIdx], -sprite.w / 2, -sprite.h / 2 - 2);
    if (invulnFlash) {
      ctx.globalAlpha = 0.55;
      ctx.drawImage(sprite.flash[frameIdx], -sprite.w / 2, -sprite.h / 2 - 2);
    }
    ctx.restore();
  }

  function drawPet(ctx, x, y, facing, walkPhase, napping) {
    ensureInit();
    drawShadow(ctx, x, y + 10, 9, 3.8, 0.32);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (napping) {
      ctx.translate(Math.round(x), Math.round(y + 2));
      if (facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(BAKED.petNap, -BAKED.petNap.width / 2, -BAKED.petNap.height / 2);
      ctx.restore();

      // Cute floating Zzz
      const t = (performance.now ? performance.now() : Date.now()) * 0.003;
      ctx.save();
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const p = (t + i * 0.9) % 2.7;
        const alpha = Math.max(0, 1 - p / 2.7);
        ctx.fillStyle = 'rgba(224, 242, 254, ' + alpha.toFixed(2) + ')';
        ctx.fillText(i === 0 ? 'Z' : 'z', x + 8 + p * 4, y - 6 - p * 7);
      }
      ctx.restore();
      return;
    }

    const moving = !!walkPhase && Math.abs(walkPhase) > 0.001;
    const frameIdx = moving ? (Math.floor(Math.abs(walkPhase) * 3) % 2) : 0;
    const bob = moving ? -Math.abs(Math.sin(walkPhase * 5)) * 2 : 0;
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(BAKED.pet.frames[frameIdx], -BAKED.pet.w / 2, -BAKED.pet.h / 2);
    ctx.restore();
  }

  function drawMercenary(ctx, x, y, facing, walkPhase) {
    ensureInit();
    const moving = !!walkPhase && Math.abs(walkPhase) > 0.001;
    const frameIdx = moving ? (Math.floor(Math.abs(walkPhase) * 2.5) % 2) : 0;
    const bob = moving ? -Math.abs(Math.sin(walkPhase * 4)) * 2 : 0;

    drawShadow(ctx, x, y + 13, 10, 4.2, 0.35);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(BAKED.merc.frames[frameIdx], -BAKED.merc.w / 2, -BAKED.merc.h / 2 - 2);
    ctx.restore();
  }

  function drawEnemy(ctx, enemyType, x, y, facing, animPhase, isElite, isBoss, flash, freeze, bossId) {
    ensureInit();
    const resolved = resolveEnemyKey(enemyType, isBoss, bossId);
    const sprite = resolved.isBoss ? BAKED.bosses[resolved.key] : BAKED.enemies[resolved.key];
    const phase = animPhase || 0;
    const frameIdx = Math.floor(Math.abs(phase) * 2.4) % 2;
    const scaleMult = resolved.isBoss ? 1.0 : (isElite ? 1.22 : 1.0);
    const isFlying = resolved.key === 'bat' || resolved.key === 'frost_wraith' || resolved.key === 'hell_imp' || resolved.key === 'obsidian_sentinel';
    const bob = freeze ? 0 : (isFlying ? Math.sin(phase * 4) * 3.8 : -Math.abs(Math.sin(phase * 3.6)) * (resolved.isBoss ? 2.5 : 1.8));

    // Ground shadow
    const shadowY = y + (resolved.isBoss ? 28 : 13 * scaleMult);
    drawShadow(ctx, x, shadowY, resolved.isBoss ? 27 : 11 * scaleMult, resolved.isBoss ? 9.5 : 4.5 * scaleMult, 0.42);

    // Elite or Boss ground aura ring
    const pulse = 0.5 + 0.5 * Math.sin(phase * 1.4);
    if (isElite && !resolved.isBoss) {
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${(0.45 + pulse * 0.35).toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(x, shadowY, 15 + pulse * 2, 6 + pulse * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, shadowY, 12.5, 4.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (resolved.isBoss) {
      ctx.save();
      const isIceBoss = resolved.key === 'snowman_king' || resolved.key === 'crystal_crab';
      const isFireBoss = resolved.key === 'volcano_overlord' || resolved.key === 'volcanic_sandworm';
      const auraCol = isIceBoss
        ? `rgba(56, 189, 248, ${(0.45 + pulse * 0.32).toFixed(2)})`
        : (isFireBoss ? `rgba(249, 115, 22, ${(0.48 + pulse * 0.32).toFixed(2)})` : `rgba(34, 197, 94, ${(0.45 + pulse * 0.32).toFixed(2)})`);
      ctx.strokeStyle = auraCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(x, shadowY, 32 + pulse * 3, 11.5 + pulse * 1.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(x, shadowY, 25, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (facing < 0) ctx.scale(-1, 1);
    if (scaleMult !== 1.0) ctx.scale(scaleMult, scaleMult);

    const dx = -sprite.w / 2;
    const dy = -sprite.h / 2 - (resolved.isBoss ? 4 : 2);
    ctx.drawImage(sprite.frames[frameIdx], dx, dy);

    if (freeze) {
      ctx.drawImage(sprite.ice[frameIdx], dx, dy);
    }
    if (flash) {
      ctx.globalAlpha = 0.85;
      ctx.drawImage(sprite.flash[frameIdx], dx, dy);
    }
    ctx.restore();

    if (freeze) {
      drawFrozenCrystal(ctx, x, y, resolved.isBoss ? 30 : 15 * scaleMult);
    }
  }

  function drawWeapon(ctx, weapon, x, y, angle, recoil) {
    ensureInit();
    const kind = (weapon && weapon.spriteKind && BAKED.weapons[weapon.spriteKind])
      ? weapon.spriteKind
      : 'pistol';
    const wDef = BAKED.weapons[kind];
    const ang = angle || 0;
    const rec = recoil || 0;
    const flipY = Math.cos(ang) < 0;
    const now = (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) * 0.004;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x - Math.cos(ang) * rec, y - Math.sin(ang) * rec);
    ctx.rotate(ang);
    if (flipY) ctx.scale(1, -1);

    // Pulsing rarity aura for epic / legendary / mythic weapons
    const rarity = weapon && weapon.rarity;
    if (rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic') {
      const auraColor = rarity === 'mythic' ? '#f43f5e' : rarity === 'legendary' ? '#f59e0b' : '#a855f7';
      const pulse = 0.5 + 0.5 * Math.sin(now * (rarity === 'mythic' ? 2.4 : 1.6));
      const cx = (wDef.w - wDef.pivotX) * 0.45;
      const ar = (rarity === 'mythic' ? 18 : rarity === 'legendary' ? 15 : 13) + pulse * 3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (rarity === 'mythic' ? 0.34 : rarity === 'legendary' ? 0.25 : 0.19) + pulse * 0.12;
      const auraGrad = ctx.createRadialGradient(cx, 0, 1, cx, 0, ar);
      auraGrad.addColorStop(0, auraColor);
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, 0, ar, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Glowing energy accents for special weapon classes
    if (kind === 'lightsaber' || kind === 'katana' || kind === 'greatsword' || kind === 'scythe') {
      const glowColor = (weapon && weapon.color) || (kind === 'lightsaber' ? '#38bdf8' : kind === 'scythe' ? '#c084fc' : '#e0f2fe');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = glowColor;
      ctx.globalAlpha = kind === 'lightsaber' ? 0.58 : kind === 'scythe' ? 0.38 : 0.26;
      ctx.lineWidth = kind === 'lightsaber' ? 8 : kind === 'greatsword' ? 6 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(wDef.w - wDef.pivotX - 1, kind === 'katana' ? -2 : kind === 'scythe' ? -3 : 0);
      ctx.stroke();
      ctx.restore();
    }

    ctx.drawImage(wDef.img, -wDef.pivotX, -wDef.pivotY);

    // Dynamic tinted crystal/muzzle glow on staves, wands, orbs, railguns
    if (kind === 'staff' || kind === 'wand' || kind === 'orb' || kind === 'railgun') {
      const orbColor = (weapon && weapon.color) || (kind === 'railgun' ? '#38bdf8' : '#a855f7');
      const tipX = kind === 'orb' ? 2 : kind === 'railgun' ? wDef.w - wDef.pivotX - 5 : wDef.w - wDef.pivotX - 6;
      const tipY = kind === 'orb' ? -2 : -1;
      const rad = kind === 'orb' ? 11 : kind === 'railgun' ? 8 : 9;
      const pulse = 0.85 + 0.15 * Math.sin(now * 2.8);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, rad * pulse);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, orbColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tipX, tipY, rad * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawFloorTile(ctx, biome, tx, ty, wx, wy) {
    ensureInit();
    if (tx > 0 && wx > 0 && Math.abs(wx / tx - Math.round(wx / tx)) < 0.01) {
      detectedTileSize = Math.round(wx / tx);
    }
    const T = getTileSize();
    const bk = normalizeBiome(biome);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Lobby ornate red tavern carpet in the central lounge area
    if (bk === 'lobby' && tx >= 5 && tx <= 14 && ty >= 5 && ty <= 10) {
      ctx.drawImage(TILES.floors.carpet, wx, wy, T, T);
      // Gold carpet border trim along outer edges
      ctx.fillStyle = '#f59e0b';
      const b = Math.max(2, Math.round(T / 14));
      if (ty === 5) ctx.fillRect(wx, wy, T, b);
      if (ty === 10) ctx.fillRect(wx, wy + T - b, T, b);
      if (tx === 5) ctx.fillRect(wx, wy, b, T);
      if (tx === 14) ctx.fillRect(wx + T - b, wy, b, T);
      ctx.restore();
      return;
    }

    const variants = TILES.floors[bk] || TILES.floors['1'];
    const idx = hash2D(tx || 0, ty || 0, 17) % variants.length;
    ctx.drawImage(variants[idx], wx, wy, T, T);
    ctx.restore();
  }

  function drawWallTile(ctx, biome, wx, wy, hasFloorBelow) {
    ensureInit();
    const T = getTileSize();
    const bk = normalizeBiome(biome);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (hasFloorBelow) {
      ctx.drawImage(TILES.wallsFront[bk] || TILES.wallsFront['1'], wx, wy, T, T);
      // Subtle 2.5D drop shadow onto the floor tile immediately below
      const shH = Math.max(4, Math.round(T * 0.22));
      const grad = ctx.createLinearGradient(wx, wy + T, wx, wy + T + shH);
      grad.addColorStop(0, 'rgba(8, 12, 22, 0.42)');
      grad.addColorStop(1, 'rgba(8, 12, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy + T, T, shH);
    } else {
      ctx.drawImage(TILES.wallsTop[bk] || TILES.wallsTop['1'], wx, wy, T, T);
    }
    ctx.restore();
  }

  function drawDoorTile(ctx, biome, wx, wy, locked) {
    ensureInit();
    const T = getTileSize();
    const tx = Math.round(wx / T);
    const ty = Math.round(wy / T);

    // Base floor + subtle stone threshold
    drawFloorTile(ctx, biome, tx, ty, wx, wy);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Carved stone threshold plate
    ctx.fillStyle = 'rgba(30, 36, 48, 0.45)';
    ctx.fillRect(wx + 2, wy + 2, T - 4, T - 4);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(wx + 2.5, wy + 2.5, T - 5, T - 5);

    if (!locked) {
      // Recessed iron bar sockets in the floor
      ctx.fillStyle = '#141824';
      const count = 4;
      for (let i = 0; i < count; i++) {
        const bx = wx + Math.round(((i + 0.5) / count) * T) - 2;
        ctx.fillRect(bx, wy + Math.round(T * 0.46), 4, 4);
      }
      ctx.restore();
      return;
    }

    // Locked: red warning glow + heavy rising iron dungeon bars
    const pulse = 0.24 + 0.14 * Math.sin((performance.now ? performance.now() : Date.now()) * 0.007);
    ctx.fillStyle = 'rgba(239, 68, 68, ' + pulse.toFixed(3) + ')';
    ctx.fillRect(wx, wy, T, T);

    // Horizontal iron cross-beams
    ctx.fillStyle = '#0f1420';
    ctx.fillRect(wx, wy + Math.round(T * 0.28), T, 6);
    ctx.fillRect(wx, wy + Math.round(T * 0.66), T, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(wx, wy + Math.round(T * 0.28) + 1, T, 3);
    ctx.fillRect(wx, wy + Math.round(T * 0.66) + 1, T, 3);

    // Vertical iron bars with specular edge
    const bars = 4;
    for (let i = 0; i < bars; i++) {
      const bx = wx + Math.round(((i + 0.5) / bars) * T) - 3;
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(bx, wy, 6, T);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(bx + 1, wy + 1, 2, T - 2);
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + 3, wy + 1, 2, T - 2);
      // Red warning rune dot on bar tip
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx + 2, wy + 3, 2, 2);
    }
    ctx.restore();
  }

  function drawProp(ctx, kind, x, y, state, time) {
    ensureInit();
    const t = typeof time === 'number' ? time : (performance.now ? performance.now() : Date.now()) * 0.001;

    // 1. Dynamic / Animated Special Props
    if (kind === 'spike') {
      const isUp = state === 'up' || state === true || state === 1;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Stone trap plate
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 14, y - 14, 28, 28);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 14, y - 14, 28, 28);
      const pts = [[-7, -7], [7, -7], [-7, 7], [7, 7]];
      pts.forEach(pt => {
        const sx = x + pt[0];
        const sy = y + pt[1];
        ctx.fillStyle = '#0f1420';
        ctx.fillRect(sx - 3, sy - 2, 6, 4);
        if (isUp) {
          // Gleaming pixel metal spike
          ctx.fillStyle = OUTLINE;
          ctx.beginPath();
          ctx.moveTo(sx - 4, sy + 2);
          ctx.lineTo(sx, sy - 9);
          ctx.lineTo(sx + 4, sy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(sx - 2, sy + 1);
          ctx.lineTo(sx, sy - 7);
          ctx.lineTo(sx + 2, sy + 1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 1, sy - 5, 1, 4);
        }
      });
      ctx.restore();
      return;
    }

    if (kind === 'portal') {
      ctx.save();
      // Outer mystic glow
      const r = 24 + Math.sin(t * 4) * 2;
      const grad = ctx.createRadialGradient(x, y, 3, x, y, r + 8);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, '#38bdf8');
      grad.addColorStop(0.65, 'rgba(37, 99, 235, 0.72)');
      grad.addColorStop(1, 'rgba(30, 58, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r + 8, 0, Math.PI * 2);
      ctx.fill();

      // Swirling spiral vortex arms
      ctx.translate(x, y);
      ctx.rotate(t * 2.4);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.strokeStyle = i % 2 === 0 ? '#bae6fd' : '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(6, 0, 12, 0, Math.PI * 0.85);
        ctx.stroke();
      }
      // Orbiting pixel sparkles
      for (let i = 0; i < 4; i++) {
        const a = t * 3 + i * (Math.PI / 2);
        const px = Math.round(Math.cos(a) * 18);
        const py = Math.round(Math.sin(a) * 18);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(px - 1, py - 1, 3, 3);
      }
      ctx.restore();
      return;
    }

    if (kind === 'magic_stone') {
      const bob = Math.sin(t * 3) * 4;
      drawShadow(ctx, x, y + 16, 16, 6, 0.4);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Stone altar pedestal
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 16, y + 4, 32, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x - 14, y + 6, 28, 10);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 14, y + 6, 28, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x - 6, y + 10, 12, 3);

      // Pulsing crystal halo
      const glow = ctx.createRadialGradient(x, y - 10 + bob, 2, x, y - 10 + bob, 26);
      glow.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
      glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 10 + bob, 26, 0, Math.PI * 2);
      ctx.fill();

      // Multifaceted floating crystal
      const cy = y - 10 + bob;
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.moveTo(x, cy - 16);
      ctx.lineTo(x + 11, cy - 2);
      ctx.lineTo(x, cy + 14);
      ctx.lineTo(x - 11, cy - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(x, cy - 13);
      ctx.lineTo(x + 8, cy - 2);
      ctx.lineTo(x, cy + 11);
      ctx.lineTo(x - 8, cy - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(x, cy - 13);
      ctx.lineTo(x, cy + 11);
      ctx.lineTo(x - 8, cy - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 3, cy - 7, 3, 5);
      ctx.restore();
      return;
    }

    if (kind === 'lobby_gate') {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Grand arched stone dungeon entrance
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 42, y - 34, 84, 54);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 40, y - 32, 80, 50);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x - 40, y - 32, 80, 6);
      // Stone brick seams
      ctx.fillStyle = '#334155';
      for (let by = -22; by <= 10; by += 10) {
        ctx.fillRect(x - 40, y + by, 80, 2);
      }
      // Dark arched doorway interior
      ctx.fillStyle = '#0a0d16';
      ctx.beginPath();
      ctx.arc(x, y - 4, 22, Math.PI, 0);
      ctx.lineTo(x + 22, y + 18);
      ctx.lineTo(x - 22, y + 18);
      ctx.closePath();
      ctx.fill();
      // Subtle mysterious dungeon glow inside archway
      const g = ctx.createRadialGradient(x, y + 4, 2, x, y + 4, 22);
      g.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
      g.addColorStop(1, 'rgba(10, 13, 22, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 22, y - 24, 44, 42);
      // Keystone at top of arch
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 5, y - 30, 10, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x - 2, y - 28, 4, 4);

      // Left & right flickering burning torches
      [-31, 31].forEach((ox, idx) => {
        const tx = x + ox;
        const ty = y - 6;
        const flick = Math.sin(t * 12 + idx * 2.1) * 2;
        // Torch bracket
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(tx - 2, ty + 2, 4, 10);
        // Warm fire halo
        const fg = ctx.createRadialGradient(tx, ty - 2, 1, tx, ty - 2, 16 + flick);
        fg.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
        fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.32)');
        fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(tx, ty - 2, 16 + flick, 0, Math.PI * 2);
        ctx.fill();
        // Pixel flame
        ctx.fillStyle = '#f97316';
        ctx.fillRect(tx - 3, ty - 5 - Math.round(flick * 0.4), 6, 7);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(tx - 2, ty - 3, 4, 4);
      });
      ctx.restore();
      return;
    }

    if (kind === 'shop_pedestal') {
      const img = BAKED.props.shop_pedestal;
      drawShadow(ctx, x, y + img.height * 0.44, img.width * 0.48, 5, 0.36);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
      ctx.restore();
      return;
    }

    if (kind === 'potion_hp' || kind === 'potion_en') {
      const isHp = kind === 'potion_hp';
      const img = BAKED.props[kind];
      const bob = Math.sin(t * 3.4) * 1.8;
      const py = y + bob;

      drawShadow(ctx, x, y + 13, 10, 4, 0.34);

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Soft pulsing liquid aura behind bottle
      const pulse = 0.85 + 0.15 * Math.sin(t * 4.5);
      const glowR = 17 * pulse;
      const grad = ctx.createRadialGradient(x, py + 2, 2, x, py + 2, glowR);
      if (isHp) {
        grad.addColorStop(0, 'rgba(252, 165, 165, 0.55)');
        grad.addColorStop(0.55, 'rgba(239, 68, 68, 0.28)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      } else {
        grad.addColorStop(0, 'rgba(103, 232, 249, 0.62)');
        grad.addColorStop(0.55, 'rgba(14, 165, 233, 0.32)');
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, py + 2, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Crisp pixel-art bottle sprite
      ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(py - img.height / 2));

      // Subtle animated sparkle (extra vivid on energy potion, gentle glint on HP potion)
      const sparkPhase = Math.sin(t * (isHp ? 4.2 : 6.0) + (isHp ? 0.5 : 1.7));
      if (sparkPhase > (isHp ? 0.45 : 0.15)) {
        const sx = Math.round(x + (isHp ? -5 : 6));
        const sy = Math.round(py - (isHp ? 3 : 6));
        ctx.fillStyle = isHp ? '#ffffff' : '#e0f2fe';
        ctx.fillRect(sx - 2, sy, 5, 1);
        ctx.fillRect(sx, sy - 2, 1, 5);
        if (!isHp) {
          ctx.fillStyle = '#67e8f9';
          ctx.fillRect(Math.round(x - 7), Math.round(py + 3), 2, 2);
        }
      }
      ctx.restore();
      return;
    }

    if (kind === 'pet_bed') {
      drawShadow(ctx, x, y + 10, 18, 6, 0.36);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Outer dark pixel rim of cozy cat basket
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 18, y - 8, 36, 20);
      ctx.fillRect(x - 16, y - 10, 32, 24);
      // Warm woven rim
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x - 16, y - 7, 32, 18);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x - 14, y - 8, 28, 4);
      // Soft crimson cushion interior
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x - 12, y - 4, 24, 12);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(x - 10, y - 3, 20, 5);
      // Little fish/paw emblem on front
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x - 3, y + 7, 6, 2);
      ctx.fillRect(x - 1, y + 5, 2, 2);
      ctx.restore();
      return;
    }

    // 2. Chests (closed / open states)
    let spriteKey = kind;
    if (kind === 'chest_wood' || kind === 'chest_gold' || kind === 'chest_boss') {
      const isOpen = state === 'open' || state === true || state === 1;
      spriteKey = kind + (isOpen ? '_open' : '_closed');
    }

    const img = BAKED.props[spriteKey] || BAKED.props.crate;
    drawShadow(ctx, x, y + img.height * 0.42, img.width * 0.46, 5, 0.34);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));

    // Subtle sparkle on closed gold/boss chests
    if ((spriteKey === 'chest_gold_closed' || spriteKey === 'chest_boss_closed') && Math.sin(t * 5) > 0.4) {
      ctx.fillStyle = '#ffffff';
      const sx = Math.round(x + Math.cos(t * 2) * 8);
      const sy = Math.round(y - 6);
      ctx.fillRect(sx - 2, sy, 5, 1);
      ctx.fillRect(sx, sy - 2, 1, 5);
    }

    // Flickering hot ember on forge
    if (kind === 'forge') {
      const glow = 0.4 + 0.35 * Math.sin(t * 8);
      ctx.fillStyle = 'rgba(251, 146, 60, ' + glow.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x - 4, y - 9, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // HUD & LOBBY CANVAS ICON RENDERERS
  // =========================================================================
  function drawWeaponToCanvas(targetCanvas, weapon) {
    if (!targetCanvas || !targetCanvas.getContext) return;
    ensureInit();
    const ctx = targetCanvas.getContext('2d');
    const cw = targetCanvas.width || 64;
    const ch = targetCanvas.height || 40;
    ctx.clearRect(0, 0, cw, ch);
    if (!weapon) return;

    const rawKind = (typeof weapon === 'string') ? weapon : weapon.spriteKind;
    const kind = (rawKind && BAKED.weapons[rawKind]) ? rawKind : 'pistol';
    const wDef = BAKED.weapons[kind];

    const pad = Math.max(2, Math.floor(Math.min(cw, ch) * 0.1));
    const maxW = Math.max(8, cw - pad * 2);
    const maxH = Math.max(8, ch - pad * 2);
    const rawScale = Math.min(maxW / wDef.w, maxH / wDef.h);
    // BAKED.weapons images are baked at 2x, so 0.5 steps preserve exact integer source pixels
    const scale = rawScale >= 0.5 ? Math.floor(rawScale * 2) / 2 : rawScale;
    const drawW = Math.round(wDef.w * scale);
    const drawH = Math.round(wDef.h * scale);
    const dx = Math.round((cw - drawW) / 2);
    const dy = Math.round((ch - drawH) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Subtle energy accent for lightsaber / katana
    if (kind === 'lightsaber' || kind === 'katana') {
      const glowColor = (weapon && weapon.color) || (kind === 'lightsaber' ? '#38bdf8' : '#e0f2fe');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = glowColor;
      ctx.globalAlpha = kind === 'lightsaber' ? 0.5 : 0.22;
      ctx.lineWidth = Math.max(2, Math.round((kind === 'lightsaber' ? 6 : 3.5) * scale));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dx + Math.round(drawW * 0.25), dy + Math.round(drawH * 0.5));
      ctx.lineTo(dx + drawW - Math.round(2 * scale), dy + Math.round(drawH * (kind === 'katana' ? 0.42 : 0.5)));
      ctx.stroke();
      ctx.restore();
    }

    ctx.drawImage(wDef.img, dx, dy, drawW, drawH);

    // Subtle orb glow on staves
    if (kind === 'staff') {
      const orbColor = (weapon && weapon.color) || '#a855f7';
      const tipX = dx + drawW - Math.round(9 * scale);
      const tipY = dy + Math.round(drawH * 0.46);
      const orbR = Math.max(4, Math.round(8 * scale));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, orbR);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, orbColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tipX, tipY, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawHeroToCanvas(targetCanvas, heroId) {
    if (!targetCanvas || !targetCanvas.getContext) return;
    ensureInit();
    const ctx = targetCanvas.getContext('2d');
    const cw = targetCanvas.width || 64;
    const ch = targetCanvas.height || 64;
    ctx.clearRect(0, 0, cw, ch);

    const key = (heroId && HERO_DEFS[heroId]) ? heroId : 'knight';
    const def = HERO_DEFS[key];
    const grid = def.frames[0];
    const palette = def.palette;
    const rows = grid.length;
    const cols = grid[0].length;

    // Crisp integer pixel scale filling the portrait showcase cleanly
    const maxScale = Math.min((cw - 16) / cols, (ch - 16) / rows);
    const scale = maxScale >= 1 ? Math.floor(maxScale) : maxScale;
    const drawW = Math.round(cols * scale);
    const drawH = Math.round(rows * scale);
    const ox = Math.round((cw - drawW) / 2);
    const oy = Math.round((ch - drawH) / 2) - 1;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Subtle grounded shadow under the chibi hero's feet
    drawShadow(ctx, cw / 2, oy + drawH - Math.max(1, Math.round(scale * 0.4)), drawW * 0.34, Math.max(3, Math.round(scale * 1.4)), 0.36);

    for (let r = 0; r < rows; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const chPx = row[c];
        if (chPx === '.' || chPx === ' ') continue;
        const col = palette[chPx];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(ox + c * scale), Math.round(oy + r * scale), Math.ceil(scale), Math.ceil(scale));
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // EXPORT TO window.SK.SPRITES
  // =========================================================================
  window.SK.SPRITES = {
    bakeSprite: bakeSprite,
    init: init,
    drawHero: drawHero,
    drawPet: drawPet,
    drawMercenary: drawMercenary,
    drawEnemy: drawEnemy,
    drawWeapon: drawWeapon,
    drawWeaponToCanvas: drawWeaponToCanvas,
    drawHeroToCanvas: drawHeroToCanvas,
    drawFloorTile: drawFloorTile,
    drawWallTile: drawWallTile,
    drawDoorTile: drawDoorTile,
    drawProp: drawProp
  };
})();
