/* js/ui_icons.js — Zero-dependency 16x16 pixel-art SVG icon system for Soul Knight Web */
(function (global) {
  'use strict';

  var SK = (global.SK = global.SK || {});

  // Shared 16-bit arcade pixel palette (dark obsidian 1px outline + rich shading)
  var PALETTE = {
    k: '#14101c', // 1px dark outline
    w: '#ffffff', // pure white specular
    W: '#e6eef8', // cool ivory / bone / bright metal
    g: '#9aa8c0', // mid steel / silver
    G: '#5a6782', // dark steel / slate shadow
    d: '#2c3245', // deep charcoal / interior shadow
    r: '#ff5274', // bright ruby highlight
    R: '#d91e41', // vivid crimson / ruby mid
    m: '#8c0f2b', // deep maroon shadow
    o: '#ff8c32', // bright flame orange
    O: '#c94d14', // burnt orange / rust
    y: '#fff282', // pale gold specular
    Y: '#ffbe2e', // rich arcade gold
    a: '#c47412', // warm bronze / gold shadow
    b: '#824b1f', // leather / wood mid
    B: '#4f2910', // dark wood / leather shadow
    c: '#99f8ff', // ice cyan specular
    C: '#24d2ff', // electric cyan
    u: '#2b7cff', // steel blue / sapphire
    U: '#1945a3', // deep sapphire shadow
    e: '#63f594', // bright emerald highlight
    E: '#22b55b', // emerald mid
    v: '#136e38', // deep emerald shadow
    s: '#dfd0b4', // warm parchment / light stone
    S: '#9e8c70', // shaded stone / parchment
    p: '#c978ff', // arcane violet highlight
    P: '#7931c4'  // deep arcane purple
  };

  // Hand-crafted 16x16 pixel-art grids ('.' = transparent)
  var GRIDS = {
    // --- Status & Currency ---
    hp: [
      '................',
      '..kkkk....kkkk..',
      '.krrrrk..kRRRRk.',
      'krwwrrRkkRRRRRRk',
      'krwrrrrRRRRRRmmk',
      'krRRRRRRRRRRRmmk',
      'kRRRRRRRRRRRRmmk',
      '.kRRRRRRRRRRmmk.',
      '..kRRRRRRRRmmk..',
      '...kRRRRRRmmk...',
      '....kRRRRmmk....',
      '.....kRRmmk.....',
      '......kmmk......',
      '.......kk.......',
      '................',
      '................'
    ],

    shield: [
      '................',
      '....kkkkkkkk....',
      '..kkWWWWggggkk..',
      '.kWWccuuuuuuGGk.',
      '.kWcccuuuuUUUGk.',
      '.kWccuuuuuUUUGk.',
      '.kWccuuuuuUUUGk.',
      '.kWccuuuuuUUUGk.',
      '.kWguuuuuuUUUGk.',
      '..kguuuuuUUUGk..',
      '..kguuuuuUUUGk..',
      '...kguuuUUUGk...',
      '....kguUUUGk....',
      '.....kGUGGk.....',
      '......kkkk......',
      '................'
    ],

    energy: [
      '................',
      '.......kkkkkk...',
      '......kccCCUk...',
      '.....kccCCUk....',
      '....kccwCUk.....',
      '...kccwwCk......',
      '..kccwwwCCkkkk..',
      '..kCCwwwwCCCuk..',
      '..kkkkkwwCCuk...',
      '......kwwCUk....',
      '.....kccCUk.....',
      '....kccCUk......',
      '...kccCUk.......',
      '...kCUUk........',
      '...kkk..........',
      '................'
    ],

    coin: [
      '................',
      '....kkkkkkkk....',
      '..kkYYyyyyYYkk..',
      '.kYyyYYYYYYaaYk.',
      '.kYyYaaYYaaYaYk.',
      '.kYyaYyyYYYaYaYk',
      '.kYyaYyYYaYaYaYk',
      '.kYyaYyYYaYaYaYk',
      '.kYyaYyYYaYaYaYk',
      '.kYyaYyyYaYaYaYk',
      '.kYyaYYaaaYaYaYk',
      '.kYaaYYYYYYaaYk.',
      '..kkYYaaaaYYkk..',
      '....kkkkkkkk....',
      '................',
      '................'
    ],

    gem: [
      '................',
      '....kkkkkkkk....',
      '...kccCCCCUUk...',
      '..kccwCCCCuUUk..',
      '.kccwwCCCCuuUUk.',
      '.kccCCCCuuuuUUk.',
      '.kCCCCCCCCuuUUk.',
      '.kCuuuuuuuuuUUk.',
      '..kCuuuuuuuUUk..',
      '...kCuuuuuUUk...',
      '....kCuuuUUk....',
      '.....kCuUUk.....',
      '......kUUk......',
      '.......kk.......',
      '................',
      '................'
    ],

    crit: [
      '.......kk.......',
      '......kyYk......',
      '......kyYk......',
      '....k.kyYk.k....',
      '...kykkYYkYak...',
      '....kkYwwYkk....',
      '.kkkkYwwwwYkkkk.',
      'kyYYYwrrrrwYYYak',
      'kYaaYwrrrrwYaaak',
      '.kkkkYwwwwYkkkk.',
      '....kkYwwYkk....',
      '...kYakYYkYak...',
      '....k.kYak.k....',
      '......kYak......',
      '......kYak......',
      '.......kk.......'
    ],

    // --- Top-right HUD Controls ---
    autoaim: [
      '.......kk.......',
      '......kWWk......',
      '....kkWggWkk....',
      '...kWWkggkGGk...',
      '..kWWk.kk.kGGk..',
      '..kWk......kGk..',
      '.kWWk..kk..kGGk.',
      'kWWgkkkrRkkgGGgk',
      'kGGgkkkrRkkgGGgk',
      '.kGGk..kk..kGGk.',
      '..kGk......kGk..',
      '..kGGk.kk.kGGk..',
      '...kGGkGGkGGk...',
      '....kkGGGGkk....',
      '......kGGk......',
      '.......kk.......'
    ],

    aim_off: [
      '.......kk.......',
      '......kggk......',
      '..kk.kGddGk.....',
      '.krRkGdk.kGk....',
      '..krRkk...kGk...',
      '...krRk....kGk..',
      '.kGdkrRk...kGk..',
      'kGGdkkrRk..kGGk.',
      'kGGd..krRk.kGGk.',
      '.kGd...krRkkGk..',
      '..kGk...krRkGk..',
      '...kGk...krRk...',
      '....kGkkkGkrRk..',
      '.....kGGGGkkrRk.',
      '......kGGk..kk..',
      '.......kk.......'
    ],

    bgm: [
      '................',
      '......kkkkkkkkk.',
      '.....kccCCCCCCUk',
      '.....kCCuuuuUUUk',
      '.....kCUkkkkkCUk',
      '.....kCUk...kCUk',
      '.....kCUk...kCUk',
      '.....kCUk...kCUk',
      '.....kCUk..kkCUk',
      '...kkCUUk.kccCUk',
      '..kccCCUk.kCCUUk',
      '..kCCUUUk.kCUUUk',
      '..kCUUUk...kkkk.',
      '...kkkk.........',
      '................',
      '................'
    ],

    bgm_off: [
      '................',
      '..kk..kkkkkkkkk.',
      '.krRkkggGGGGGGdk',
      '..krRkGGddddGGdk',
      '...krRkGkkkkkGdk',
      '....krRk....kGdk',
      '.....krRk...kGdk',
      '......krRk..kGdk',
      '.......krRkkGGdk',
      '...kkGGdkrRkGGdk',
      '..kggGGdk.krRGdk',
      '..kGGGGdk..krRdk',
      '..kGGGdk....krRk',
      '...kkkk......kk.',
      '................',
      '................'
    ],

    sfx_on: [
      '................',
      '.......kk.......',
      '......kWWk.kk...',
      '.....kWWgk..kCk.',
      '..kkkkWggk...kCk',
      '.kWWggWggk.kk.kC',
      '.kWgggWggk..kCkC',
      '.kWgggWGGk..kCkC',
      '.kWgggWGGk..kCkC',
      '.kGgggWGGk..kCkC',
      '.kGGGGWGGk.kk.kC',
      '..kkkkGGgk...kCk',
      '.....kGGGk..kCk.',
      '......kGGk.kk...',
      '.......kk.......',
      '................'
    ],

    sfx_off: [
      '................',
      '......kk........',
      '.....kggk.......',
      '....kggGk.......',
      '.kkkkggGk.kk..kk',
      'kggGGggGkkrRkkrR',
      'kgGGGggGk.krRrrk',
      'kgGGGGGGk..krRk.',
      'kgGGGGGGk..krRk.',
      'kGGGGGGGk.krRrrk',
      'kGdddGGGkkrRkkrR',
      '.kkkkGGGk.kk..kk',
      '....kGGdk.......',
      '.....kGdk.......',
      '......kk........',
      '................'
    ],

    touch: [
      '................',
      '................',
      '................',
      '...kkkkkkkkkk...',
      '..kWWggggggGGk..',
      '.kWWgdgggggrRGk.',
      '.kWgdddggggrRGk.',
      '.kWWgdgggggGGgk.',
      '.kGgggggggeEGGk.',
      '.kGGGGGGGGeEGGk.',
      '..kGGdkkkkdGGk..',
      '..kGGk....kGGk..',
      '...kk......kk...',
      '................',
      '................',
      '................'
    ],

    pause: [
      '................',
      '..kkkkk..kkkkk..',
      '.kWWWWgk.kWWWWgk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kWgggGk.kWgggGk',
      '.kGggggk.kGggggk',
      '.kGGGGgk.kGGGGgk',
      '..kkkkk..kkkkk..',
      '................'
    ],

    gear: [
      '......kkkk......',
      '.....kWWggk.....',
      '..kkk.kggk.kkk..',
      '.kWWgkkggkkggGk.',
      '.kWggggWWggggGk.',
      '..kggWkkkkWggk..',
      'kkkggkddddkggkkk',
      'kWWggkd..dkggGGk',
      'kGGggkd..dkggGGk',
      'kkkggkddddkggkkk',
      '..kggGkkkkGggk..',
      '.kGggggGGggggGk.',
      '.kGGgkkGGkkGGGk.',
      '..kkk.kGGk.kkk..',
      '.....kGGGGk.....',
      '......kkkk......'
    ],

    // --- Actions & Navigation ---
    sword: [
      '...........kkkk.',
      '..........kwwWgk',
      '.........kwwWgGk',
      '........kwwWgGk.',
      '.......kwwWgGk..',
      '......kwwWgGk...',
      '.....kwwWgGk....',
      '..kk.kwwWgGk....',
      '.kYYkkwWgGk.....',
      '..kYYkWgGk......',
      '...kYYYGk.......',
      '..kbbkYYk.......',
      '.kBbBk.kYk......',
      'kRrBk...kk......',
      'kRmk............',
      '.kk.............'
    ],

    swap: [
      '................',
      '........kk......',
      '.......kcck.....',
      '..kkkkkkccCk....',
      '.kccCCCCCCCUk...',
      '.kCCuuuuuuUUk...',
      '..kkkkkkCUUk....',
      '.......kCUk.....',
      '.....kk.kk......',
      '....kyYk........',
      '...kyyYYkkkkkk..',
      '..kYYYYYYYYaaYk.',
      '...kYaaaaaaaaYk.',
      '....kYaakkkkkk..',
      '.....kYk........',
      '......kk........'
    ],

    door: [
      '................',
      '...kkkkkkkkkk...',
      '..kssSSSSSSssk..',
      '.ksSSkkkkkkSSsk.',
      '.ksSkbbbbbbkSsk.',
      '.ksSkbBbbBbkSsk.',
      '.ksSkbBbbBbkSsk.',
      '.ksSkbBbbBbkSsk.',
      '.ksSkbBbbYYkSsk.',
      '.ksSkbBbbYakSsk.',
      '.ksSkbBbbBbkSsk.',
      '.ksSkbBBBBbkSsk.',
      '.ksSkBBBBBBkSsk.',
      'kSSSkBBBBBBkSSSk',
      'kkkkkkkkkkkkkkkk',
      '................'
    ],

    lobby: [
      '................',
      '.kkk..kkkk..kkk.',
      '.ksk..ksssk.ksk.',
      '.ksSkkssssSkksSk',
      '.kssssssssssssSk',
      '.kssSSSSSSSSssSk',
      '.kssSSkkkkSSssSk',
      '.kssSkbbbbkSssSk',
      '.kssSkbBbbkSssSk',
      '.kssSkbBBbkSssSk',
      '.kssSkbBBbkSssSk',
      '.kssSkbBBbkSssSk',
      '.kssSkbBBbkSssSk',
      'kSSSSkBBBBkSSSSk',
      'kkkkkkkkkkkkkkkk',
      '................'
    ],

    book: [
      '................',
      '................',
      '..kkkkk..kkkkk..',
      '.kWWssskksssWWk.',
      'kBWsssWkkWsssWBk',
      'kBWskskkkskskWBk',
      'kBWsssWkkWsssWBk',
      'kBWskskkkskskWBk',
      'kBWsssWkkWsssWBk',
      'kBWsssskkssssWBk',
      'kBssssskksssssBk',
      'kBBkkkkYYkkkkBBk',
      '.kkkkkkYYkkkkkk.',
      '......kYak......',
      '.......kk.......',
      '................'
    ],

    hero: [
      '.....kkkkkk.....',
      '....krRRRRmk....',
      '...krrRRRRmmk...',
      '....kkGGGGkk....',
      '...kWWggggGGk...',
      '..kWWggggggGGk..',
      '..kWggkkkkggGk..',
      '..kWgkddddkgGk..',
      '..kWgkkddkkgGk..',
      '..kWggkddkggGk..',
      '..kWggkddkggGk..',
      '..kGggkddkggGk..',
      '...kGGkddkGGk...',
      '....kkGddGkk....',
      '......kkkk......',
      '................'
    ],

    home: [
      '.......kk.......',
      '......kRRk......',
      '.....kRrRRk.....',
      '....kRrRRRRk....',
      '...kRrRRRRRmk...',
      '..kRrRRRRRRmmk..',
      '.kRrRRRRRRRRmmk.',
      'kmmmmmmmmmmmmmmk',
      '.kssssssssssssk.',
      '.kssSSkkkkSSssk.',
      '.kssSkYYYYkSssk.',
      '.kssSkYyyYkSssk.',
      '.kssSkYYaYkSssk.',
      '.kssSkYYaYkSssk.',
      '.kkkkkkkkkkkkkk.',
      '................'
    ],

    play: [
      '................',
      '...kkk..........',
      '...kWek.........',
      '...kWeeek.......',
      '...kWeeEEek.....',
      '...kWeeEEEEk....',
      '...kWeeEEEEEek..',
      '...kWeeEEEEEEek.',
      '...kWeeEEEEEEvk.',
      '...kWeeEEEEEvk..',
      '...kWEEEEEEvk...',
      '...kWEEEEvk.....',
      '...kWEEvk.......',
      '...kWvk.........',
      '...kkk..........',
      '................'
    ],

    upgrade: [
      '.......kk.......',
      '......kyYk......',
      '.....kyyYYk.....',
      '....kyyYYYYk....',
      '...kyyYYYYaak...',
      '..kyyYYYYYaaak..',
      '.kyyYYkkkkYaaak.',
      '.kYaaak..kYaaak.',
      '..kkkk.kk.kkkk..',
      '......kyYk......',
      '.....kyyYYk.....',
      '....kyyYYYYk....',
      '...kyyYYYYaak...',
      '..kyyYYYYYaaak..',
      '..kYaaaaaaaaYk..',
      '...kkkkkkkkkk...'
    ],

    revive: [
      '................',
      '......kkkk......',
      '.kkk.kcCCUk.kkk.',
      'kWWwkcCCuUUkwWWk',
      'kWwwkcCCuuUkwWGk',
      'kWWwkcCCuuUkwGGk',
      '.kWWgkCCuuUgGGk.',
      '..kWGgkCuUgGGk..',
      '...kkWgkUkGGk...',
      '.....kkCUkk.....',
      '......kCUk......',
      '.......kk.......',
      '.....k.yy.k.....',
      '......kyYk......',
      '.......kk.......',
      '................'
    ],

    close: [
      '................',
      '................',
      '..kkk......kkk..',
      '.krRRk....kRRrk.',
      '.krrRRk..kRRmmk.',
      '..krrRRkkRRmmk..',
      '...krrRRRRmmk...',
      '....krrRRmmk....',
      '....krrRRmmk....',
      '...krrRRRRmmk...',
      '..krrRRkkRRmmk..',
      '.krrRRk..kRRmmk.',
      '.kRmmk....kmmRk.',
      '..kkk......kkk..',
      '................',
      '................'
    ],

    skull: [
      '................',
      '....kkkkkkkk....',
      '...kWWwwwwWWk...',
      '..kWWwwwwwwWWk..',
      '..kWwwwwwwwwgk..',
      '..kWwwWWWWWWgk..',
      '..kWkkkWWkkkGk..',
      '..kWkkkWWkkkGk..',
      '..kWWkWWWWkWGk..',
      '...kWWgkkggGk...',
      '...kWggWWggGk...',
      '....kWkWkWkGk...',
      '....kWkWkWkGk...',
      '....kggggggGk...',
      '.....kkkkkkk....',
      '................'
    ],

    trophy: [
      '................',
      '...kkkkkkkkkk...',
      '..kYyyyyYYYYYk..',
      '.kYkYyyYYYYakYk.',
      '.kYkYyYRRYaakYk.',
      '.kYkYyYRRYaakYk.',
      '..kYkyYYYYaakYk.',
      '...kkYYYYaakk...',
      '.....kYYaak.....',
      '......kYak......',
      '......kYak......',
      '....kkYaaYkk....',
      '...kYYYYaaaaak..',
      '...kYaaaaaaaaYk.',
      '...kkkkkkkkkkkk.',
      '................'
    ],

    drink: [
      '................',
      '......kkkk......',
      '.....kbbbbk.....',
      '.....kBBBBk.....',
      '....kkWWggkk....',
      '.....kWggGk.....',
      '....kWWccGGk....',
      '...kWWrrrrGGk...',
      '..kWWwwrrrrGGk..',
      '..kWwwrrrrRGGk..',
      '..kWrrrrRRRGGk..',
      '..kWRRRRRmmGGk..',
      '..kWmmmmmmmGGk..',
      '...kGGGGGGGGk...',
      '....kkkkkkkk....',
      '................'
    ],

    buff_star: [
      '.......kk.......',
      '......kyYk......',
      '......kyYk......',
      '.....kywwYk.....',
      '.....kywwYk.....',
      '....kyywwYYk....',
      '..kkyywwwwYYkk..',
      'kyyywwwwwwwwYYak',
      'kYaawwwwwwwwaaak',
      '..kkYYwwwwaakk..',
      '....kYYwwaak....',
      '.....kYwwak.....',
      '.....kYwwak.....',
      '......kYak......',
      '......kYak......',
      '.......kk.......'
    ],

    weapon: [
      '................',
      '................',
      '................',
      '..kkkkkkkkkkkkk.',
      '.kWWwwwwggggCCGk',
      '.kWgggggggggGGUk',
      '.kGGGGGGYYGGGGk.',
      '..kkkkkkbbkkkk..',
      '.......kbbk.....',
      '......kbbBk.....',
      '.....kbbBk......',
      '.....kBBBk......',
      '......kkk.......',
      '................',
      '................',
      '................'
    ],

    skill: [
      '.......kk.......',
      '......kOok......',
      '.....kOooOk.....',
      '.....kOoooOk....',
      '....kOooooOk....',
      '...kOoooYYoOk...',
      '..kOoooYYYYoOk..',
      '..kOooYYyyYYoOk.',
      '..kOooYyyyyYoOk.',
      '..kOOoYyyyyYoOk.',
      '...kOOYyywwYoOk.',
      '...kOOYYwwwYoOk.',
      '....kOYYwwYOOk..',
      '.....kOYYYYOk...',
      '......kkkkkk....',
      '................'
    ],

    statue: [
      '................',
      '....kkkkkkkk....',
      '...kssSSSSSSk...',
      '..kssSSssSSSSk..',
      '..ksSskCCksSSk..',
      '..ksSSssssSSSk..',
      '..kssSSSSSSssk..',
      '...ksskkkkSSk...',
      '...ksSssssSSk...',
      '...kssSSSSSSk...',
      '..kssSSSSSSssk..',
      '..kssssssssssk..',
      '.kssSSSSSSSSSSk.',
      '.kSSSSSSSSSSSSk.',
      '.kkkkkkkkkkkkkk.',
      '................'
    ],

    clock: [
      '................',
      '..kkkkkkkkkkkk..',
      '.kYyyyyYYYYaaYk.',
      '..kbbbbbbbbbbk..',
      '...kWcyyyyGGk...',
      '...kWccyyYGGk...',
      '....kWcyYGGk....',
      '.....kWYGGk.....',
      '.....kWYGk......',
      '....kWcYGGk.....',
      '...kWccYYGGk....',
      '...kWcyyyYGGk...',
      '..kbbbbbbbbbbk..',
      '.kYaaaaYYYYaaYk.',
      '..kkkkkkkkkkkk..',
      '................'
    ],

    // --- Hero Class Emblems ---
    hero_wizard: [
      '.......kk.......',
      '......kpPk......',
      '.....kppPPk.....',
      '....kpppPPPk....',
      '...kppYYpPPPk...',
      '...kppYYPPPPk...',
      '..kpppPPPPPPPk..',
      '..kppPPPPPPPPk..',
      '.kppppPPPPPPPPk.',
      'kYYppppPPPPPPYYk',
      'kYaaYYYYYYYYaaYk',
      '.kkkkkppppkkkkk.',
      '.....kppPPk.....',
      '......kPPk......',
      '.......kk.......',
      '................'
    ],

    hero_assassin: [
      '................',
      '....kkkkkkkk....',
      '...kddddddddk...',
      '..kddGGGGGGddk..',
      '..kdGddddddGdk..',
      '..kddddddddddk..',
      '..kdkrrddrrkdk..',
      '..kdkRRddRRkdk..',
      '..kddddddddddk..',
      '...kddRRRRddk...',
      '...kddRmmRddk...',
      '....kddmmddk....',
      '.....kddddk.....',
      '......kkkk......',
      '................',
      '................'
    ],

    hero_alchemist: [
      '................',
      '.....kkkkkk.....',
      '....kbbbbbbk....',
      '.....kWggGk.....',
      '.....kWggGk.....',
      '....kWWggGGk....',
      '...kWWeeeeGGk...',
      '..kWWwweeeeGGk..',
      '..kWweeeeeEGGk..',
      '..kWeeeEeeEGGk..',
      '..kWEEEEEeeGGk..',
      '..kWEEvvEEEGGk..',
      '...kWvvvvvGGk...',
      '....kGGGGGGk....',
      '.....kkkkkk.....',
      '................'
    ],

    // --- Buffs & Drinks ---
    buff_poison: [
      '................',
      '....kkkkkkkk....',
      '...keeeeEEEEk...',
      '..keewwEEEEvvK..'.replace('K', 'k'),
      '..kewwEEEEEEvk..',
      '..keEkkEEkkEvk..',
      '..keEkkEEkkEvk..',
      '..keeEEkkEEevk..',
      '...keeEEEEevk...',
      '....keEkEkEk....',
      '....keEkEkEk....',
      '.....kEvvvvk....',
      '......kkkkk.....',
      '....k.keEk.k....',
      '......kEvk......',
      '.......kk.......'
    ],

    buff_bounce: [
      '................',
      '.........kkkk...',
      '........kccCCk..',
      '.......kccCCUk..',
      '......kccCCUk...',
      '.....kccCCUk....',
      '....kccCCUk.....',
      '...kccCCUk......',
      '..kccCCUk.......',
      '..kCCUUk........',
      '...kCUUk........',
      '....kccCCk......',
      '.....kccCCUk....',
      '......kccCCUk...',
      '.......kCCUUk...',
      '........kkkk....'
    ],

    buff_shotgun: [
      '................',
      '..........kkkk..',
      '.........kyyYYk.',
      '.........kYaaYk.',
      '..........kkkk..',
      '...kkkk...kkkk..',
      '..kYYooK.kyyYYk.'.replace('K', 'k'),
      '.kYyyooOk.kYaYk.',
      '.kYooOOOk..kkk..',
      '..kOOaak..kkkk..',
      '...kkkk..kyyYYk.',
      '.........kYaaYk.',
      '..........kkkk..',
      '................',
      '................',
      '................'
    ],

    buff_magnet: [
      '................',
      '..kkkk....kkkk..',
      '.kWWggk..kWWggk.',
      '.kWggGk..kWggGk.',
      '.krrRRk..kuuUUk.',
      '.krRRmk..kuUUUk.',
      '.krRRmk..kuUUUk.',
      '.krRRmk..kuUUUk.',
      '.krRRmk..kuUUUk.',
      '.krRRmkkkkUUUUm.'.replace('m.', 'k.'),
      '..krRRmmmmUUUk..',
      '..krrRRRRmUUUk..',
      '...krrrrRRUUk...',
      '....kkRRRRkk....',
      '......kkkk......',
      '................'
    ],

    buff_mana: [
      '................',
      '.......kk.......',
      '......kcck......',
      '.....kccCCk.....',
      '....kccwCCCk....',
      '...kccwwCCCUk...',
      '..kccwwCCCCUUk..',
      '..kccwCCCCuUUk..',
      '..kCCCCCCCCUUk..',
      '..kCCuuuuuuUUk..',
      '..kCuuuuuuuUUk..',
      '...kCuuuuuUUk...',
      '....kCuuuUUk....',
      '.....kkUUkk.....',
      '.......kk.......',
      '................'
    ],

    buff_vampire: [
      '................',
      '.......kk.......',
      '......krrk......',
      '.....krrRRk.....',
      '....krrwRRRk....',
      '...krrwwRRRmk...',
      '..krrwwRRRRmmk..',
      '..krrwRRRRRmmk..',
      '..kRRRRRRRRmmk..',
      '..kRRRRRRRRmmk..',
      '..kRRmmmmmmmmk..',
      '...kRmmmmmmmk...',
      '....kRmmmmmk....',
      '.....kkmmkk.....',
      '.......kk.......',
      '................'
    ],

    drink_coconut: [
      '................',
      '.........kk.....',
      '........kcck....',
      '.......kcck.....',
      '....kkkCCkkk....',
      '..kkbbbCCbbbkk..',
      '.kbbBWWWWWWBbbk.',
      '.kbBWWwwwwWWBbk.',
      '.kbBWWwwwwWWBbk.',
      '.kbBBWWWWWWBBbk.',
      '.kbbBBBBBBBBbbk.',
      '..kbbBBBBBBbbk..',
      '...kbbBBBBbbk...',
      '....kkkkkkkk....',
      '................',
      '................'
    ],

    drink_milk: [
      '................',
      '.....kkkkkk.....',
      '....kccCCCCk....',
      '....kWWwwwwk....',
      '...kWWwwwwWWk...',
      '...kWwwwwwwgk...',
      '...kWwwccwwgk...',
      '...kWwcCCcwGk...',
      '...kWwwccwwGk...',
      '...kWwwwwwwGk...',
      '...kWwwwwwwGk...',
      '...kGwwwwwwGk...',
      '...kGGGGGGGGk...',
      '....kkkkkkkk....',
      '................',
      '................'
    ],

    drink_coffee: [
      '................',
      '.....k...k......',
      '....kWk.kWk.....',
      '.....k...k......',
      '..kkkkkkkkkk....',
      '.kWWbbbbbbWWkkk.',
      '.kWbbBBBBbbWggGk',
      '.kWbbbbbbbbWk.kG',
      '.kWggggggggWk.kG',
      '.kWggggggggWkkGk',
      '.kWggggggggGkkk.',
      '..kGGGGGGGGk....',
      '.kkWWWWWWWWkk...',
      '.kGGGGGGGGGGk...',
      '..kkkkkkkkkk....',
      '................'
    ],

    drink_wine: [
      '................',
      '....kkkkkkkk....',
      '...kWWwwwwWWk...',
      '...kWrrrrrrGk...',
      '...kWrwwrrrGk...',
      '...kWrrrrRRGk...',
      '....kWRRRRmk....',
      '....kWmmmmGk....',
      '.....kWmmGk.....',
      '......kWGk......',
      '......kWGk......',
      '......kWGk......',
      '....kkWggGkk....',
      '...kGGGGGGGGk...',
      '....kkkkkkkk....',
      '................'
    ]
  };

  // Semantic aliases so callers can use concise keys cleanly
  var ALIASES = {
    aim: 'autoaim',
    sfx: 'sfx_on',
    gamepad: 'touch',
    castle: 'lobby',
    dagger: 'weapon',
    star: 'buff_star',
    map: 'lobby',
    keyboard: 'touch',
    hero_knight: 'sword',
    hero_rogue: 'weapon',
    hero_paladin: 'shield',
    buff_blue_shield: 'shield',
    buff_fire: 'skill',
    buff_trap: 'gear',
    buff_cd: 'clock'
  };

  function resolveKey(name) {
    if (!name) return '';
    if (GRIDS[name]) return name;
    if (ALIASES[name] && GRIDS[ALIASES[name]]) return ALIASES[name];
    return '';
  }

  var _bodyCache = Object.create(null);
  var _styleInjected = false;

  function ensureStyle() {
    if (_styleInjected || typeof document === 'undefined') return;
    if (document.getElementById('sk-ui-icons-style')) {
      _styleInjected = true;
      return;
    }
    var style = document.createElement('style');
    style.id = 'sk-ui-icons-style';
    style.textContent =
      '.px-ic{display:inline-flex;align-items:center;justify-content:center;' +
      'vertical-align:middle;line-height:0;flex-shrink:0;}' +
      '.px-ic-svg{display:block;image-rendering:pixelated;image-rendering:crisp-edges;}';
    (document.head || document.documentElement).appendChild(style);
    _styleInjected = true;
  }

  function compileBody(key) {
    if (_bodyCache[key]) return _bodyCache[key];
    var grid = GRIDS[key];
    if (!grid) return '';
    var rects = [];
    for (var y = 0; y < grid.length; y++) {
      var row = grid[y];
      var x = 0;
      var len = row.length;
      while (x < len) {
        var ch = row.charAt(x);
        if (ch === '.' || !PALETTE[ch]) {
          x++;
          continue;
        }
        var start = x;
        while (x < len && row.charAt(x) === ch) {
          x++;
        }
        rects.push(
          '<rect x="' + start + '" y="' + y + '" width="' + (x - start) + '" height="1" fill="' + PALETTE[ch] + '"/>'
        );
      }
    }
    var html = rects.join('');
    _bodyCache[key] = html;
    return html;
  }

  function svg(name, size, extraClass) {
    var key = resolveKey(name);
    if (!key) return '';
    var body = compileBody(key);
    if (!body) return '';
    var s = parseInt(size, 10);
    if (!s || s < 1) s = 16;
    var cls = extraClass ? 'px-ic-svg ' + extraClass : 'px-ic-svg';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" ' +
      'width="' + s + '" height="' + s + '" ' +
      'shape-rendering="crispEdges" class="' + cls + '" ' +
      'aria-hidden="true" focusable="false">' +
      body +
      '</svg>'
    );
  }

  function set(el, name, size) {
    if (!el) return;
    ensureStyle();
    var key = resolveKey(name);
    if (!key) return;
    var s = parseInt(size || el.getAttribute('data-size'), 10);
    if (!s || s < 1) s = 16;
    var sStr = String(s);
    if (el.getAttribute('data-mounted-icon') === key && el.getAttribute('data-mounted-size') === sStr) {
      return;
    }
    el.setAttribute('data-icon', name);
    el.setAttribute('data-size', sStr);
    el.setAttribute('data-mounted-icon', key);
    el.setAttribute('data-mounted-size', sStr);
    el.innerHTML = svg(key, s);
  }

  function mountAll(root) {
    if (typeof document === 'undefined') return 0;
    ensureStyle();
    var scope = root || document;
    var nodes = scope.querySelectorAll('.px-ic[data-icon]');
    var count = 0;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var name = el.getAttribute('data-icon');
      if (!resolveKey(name)) continue;
      set(el, name, el.getAttribute('data-size'));
      count++;
    }
    return count;
  }

  function has(name) {
    return Boolean(resolveKey(name));
  }

  function names() {
    return Object.keys(GRIDS).concat(Object.keys(ALIASES));
  }

  SK.UI_ICONS = {
    svg: svg,
    set: set,
    mountAll: mountAll,
    has: has,
    names: names,
    PALETTE: PALETTE
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        mountAll(document);
      });
    } else {
      mountAll(document);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
