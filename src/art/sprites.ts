/**
 * ピクセルアート定義。左半分だけを書き、描画時に左右反転して合わせる（full: true なら全体を書く）。
 * 輪郭線・上端のハイライト・下端の影は描画側（render.ts）で自動的に付ける。
 */
export interface Sprite { pal: Record<string, string>; rows: string[]; full?: boolean }
const S = (pal: Record<string, string>, rows: string, full = false): Sprite => ({ pal, rows: rows.trim().split(/\s+/), full });
const skin = '#f2c9a1', w = '#f4f8ff', r = '#ff5d6c', y = '#ffd45e', k = '#16203f';

const HERO = '....hhhh ..hhhhhh .hhhhhhh .hhhhsss .hhsssss .hssksss .hssksss ..ssssss ...sssss ..cccccc .ccccccc cccbcccc ccc.cccc ss..cccc ....dddd ....ddd. ....ddd. ...kkkks';
const HERO2 = '...hhhhh ..hhhhhh .hhhhhhh hhhhhsss hhhsssss hhssksss hhssksss hhssssss hh.sssss hhcccccc .ccccccc cccbcccc ccc.cccc ss..cccc ...ddddd ....ddd. ....ddd. ...kkkks';
const HERO3 = '.h..hhhh .hhhhhhh hhhhhhhh .hhhhhhs ..hsssss ..ssksss ..ssksss ..ssssss ...sssss ..cccccc .ccccccc cccbcccc ccc.cccc ss..cccc ....dddd ....ddd. ....ddd. ...kkkks';
const hp = (h: string, c: string, b: string, sk = skin) => ({ h, s: sk, k, c, b, d: '#33406f' });
export const AVATARS = ['hero0', 'hero1', 'hero2', 'hero3', 'hero4', 'hero5'];

export const SPRITES: Record<string, Sprite> = {
  hero0: S(hp('#5b3a2e', '#2f9fb8', y), HERO), hero1: S(hp('#2e3566', '#3aa876', y), HERO2), hero2: S(hp('#d8a13f', '#c65a5a', w), HERO3),
  hero3: S(hp('#7d4fa8', '#3c6fc4', '#7ff0ff', '#d9a47c'), HERO2), hero4: S(hp('#c9d3ea', '#7a58b8', y), HERO3), hero5: S(hp('#23262f', '#d07f34', w, '#b98057'), HERO),

  // --- エリアの住人 ---
  npc_bito: S({ h: '#e9c46a', s: skin, k, c: '#3aa876', b: y, l: y }, '..cccccc .ccccccc cccccccc .hhhhhhh .hhsssss .hssksss ..ssksss ..ssssss ...sssss ..cccccc .ccccccc cc.ccccc ss.bbbbb ...ccccc ....ddd. ....kkks'.replaceAll('d', 'k')),
  npc_noa: S({ h: '#b9a6ef', s: '#e6b894', k, c: '#5a4796', b: '#7ff0ff' }, '...hhhhh ..hhhhhh .hhhhhhh .hhhhsss hhhsssss hhssksss hhssksss hhssssss hh.sssss hccccccc cccccbbc cccccbbc .ccccccc ..cccccc .ccccccc cccccccc cccccccc'),
  npc_garon: S({ h: '#7b4a32', s: '#d99b6c', k, c: '#a3542f', b: '#c7ccd8' }, '...bbbbb ..bbbbbb .bbbbbbb .bssssss .sskksss .sssssss hhhhssss hhhhhhhh .hhhhhhh cccchhhh cccccccc sscccbbb sscccccc ..cccccc ..kkkk.. ..kkkk.. .kkkkk..'),
  npc_rika: S({ h: '#43d3c0', s: skin, k, c: '#e9eef9', b: '#1f6f74' }, '...hhhhh ..hhhhhh hhhhhhhh hhhhsssh h.hsssss hhssksss .hssksss hhssssss h..sssss ..cccccc .ccccccc cc.cbbcc ss.ccccc ...bbbbb ...bbbbb ....s... ...kk...'),
  npc_minato: S({ h: '#d06a3c', s: '#e6b17f', k, c: '#2c5f9e', b: '#f2d9a4', g: '#7ff0ff' }, '..bbbbbb .bbbbbbb bgggbggg bgggbggg .hhsssss .hssksss ..ssssss ...sssss .bbbbbbb cccccccc cccccbcc cc.ccccc ss.ccccc ...kkkkk ....ccc. ....kkks'),
  npc_shiori: S({ h: '#4a3140', s: '#f4d3b5', k, c: '#7d3f4c', b: '#e0b872', g: w }, '....hhhh ..hhhhhh .hhhhhhh .hhhsssh .hhsssss .hggggss .hgkgkss .hssssss .h.sssss .ccccccc cccccccc cc.bbbbb ss.bbbbb ...ccccc ..cccccc ..cccccc .ccccccc'),
  npc_aoi: S({ h: '#27426e', s: skin, k, c: '#8893ab', b: '#f0647a' }, '...cccbb ..cccccb .ccccccc .chhhhhh .chsssss ..ssksss ..ssksss ..ssssss .bbbbbbb cccccccc cccccbcc cccccbcc cc.ccccc ss.kkkkk ...ccccc ...ccc.. ...ccc..'),
  npc_takumi: S({ h: '#c8ccd6', s: '#dca678', k, c: '#5c6b2f', b: '#c99a55' }, '..bbbbbb .bbbbbbb ..hhssss ..hsssss ..skkkss ..ssssss ..hhhhhh ...hhhhh .ccccccc cccbbbbb cccbbbbb cc.bbbbb ss.bbbbb ...bbbbb ...kkkks ...kkkks'),
  npc_rei: S({ h: '#e6a14a', s: '#f6d5b9', k, c: '#c9525a', b: y }, '...b..bb ...bbbbb ..hhhhhh .hhhhhhh .hhhssss hhhsssss hhssksss hhssssss hh.sssss hhcccccc hccbbbbc .ccccccc ..cccccc .ccccccc cccccccc cccccccc bbbbbbbb'),
  npc_sora: S({ h: '#2f7f9e', s: skin, k, c: '#e8eefc', b: '#6fc7e8' }, '...kkkkk ..khhhhh .khhhhhh .khhhsss kkhsssss kkssksss kkssksss .kssssss .kksssss ..cccccc .cccbbbb cc.cbbbb ss.ccccc ...kkkkk ...kkkks ...kkkks'),
  npc_madoka: S({ h: '#8c2f5a', s: '#e9bb93', k, c: '#f29bc1', b: y }, '....hhhh ...hhhhh ..hhhhhh .hhhhhss .hhsssss .hssksss .hssksss bhssssss .h.sssss ..cccccc .cccbbcc cccccccc cc.ccccc ss.ccccc ...kkkkk ....ss.. ...kkk..'),
  npc_root: S({ h: '#dfe8ff', s: '#d5c1b4', k, c: '#1f2a5c', b: '#8fb4ff' }, '...hhhhh ..hhhhhh .hhhhhhh .hhsssss hhssksss hhssssss hhhsssss hhhhhhhh .hhhhhhh cccchhhh ccccchhh cccbchhh cccbcccc cccbcccc .ccbcccc .ccccccc ccbbbbbb cccccccc'),

  // --- サポートロボット ---
  bot_pico: S({ a: '#5bd6e8', b: '#d9f7ff', k, y }, '......yy .......a ..aaaaaa .aaaaaaa .akkkkkk .akkbbkk .akkbbkk .akkkkkk .aaaaaaa aa.aaaaa a..abbbb ...aaaaa ...aa... ..aaa...'),
  bot_lumen: S({ a: '#f7c95a', b: '#fff3c4', k, c: '#58d68d' }, '.......c ......cc ....aaaa ..aabbbb .aabbbbb .abbkbbb .abbkbbb .abbbbbb .aabbbbb ..aaaaaa ...cccc. ....ccc. ......c.'),
  bot_volt: S({ a: '#e0803f', b: '#ffe08a', k, c: '#8f97ac' }, '..c....c ..cc.ccc .aaaaaaa aaaaaaaa abbbaaaa abkbaaaa abbbaaaa aaaaaaaa aakkkkkk .aaaaaaa c.cccccc cc.ccccc ...cc... ..ccc...'),
  bot_gull: S({ a: '#f0f5ff', b: '#4aa8f0', k, y: '#f5a742' }, '........ .....aaa ....aaaa ...aakaa b..aaaaa bb.aaayy bbbaaaay .bbbaaaa ..bbaaaa ...aaaaa ....aaaa ......y. .....yy.'),
  bot_aegis: S({ a: '#7d8bb0', b: '#f0647a', k, c: '#c8d2ea' }, '...aaaaa ..aaaaaa ..akkkkk ..akbkkk ..aaaaaa cccccccc cccccccc cccccbbb ccccbbbb cccccbbb .ccccccc .ccccccc ..cccccc ...aa... ..aaa...'),
  bot_cat: S({ a: '#3d4a7d', b: '#7ff0ff', k, y }, '.aa..... .aaa.... .aaaaaaa .aaaaaaa .abbaaaa .abkaaaa .aaaaaay .aaaaaaa ..aaaaaa ..aaaaaa .aaabbbb .aaabbbb .aaaaaaa .aa.aa..'),

  // --- 障害（ザコ） ---
  bitbug: S({ a: '#58d68d', b: '#2c7a56', w, r }, '..b..... ...b.... ....aaaa ..aaaaaa .aarraaa .aarraaa baaaaaaa .aaabbbb baabwwww .aabwbbw baaabbbb ..aaaaaa .b..b...'),
  flipper: S({ a: '#e8eefc', b: '#58d68d', k, r }, '.aaaaaaa aabbbbbb aabrrbbb aabrrbbb aabbbbbb aabkkkkk aabbbbbb .aaaaaaa ....a... ...aaa.. ..aa.aa.'),
  nandy: S({ a: '#9c93b8', b: '#6a6190', c: '#b48cf2', k }, '..aaaaaa .aaaaaaa aabbbbbb aabccbbb aabccbbb aabbbbbb aaaaaaaa .aakkkkk ..aaaaaa bbbbbbbb babbbbbb aa.bbbbb aa.bb.bb ...bb...'),
  xorgeist: S({ a: '#cdb8ff', b: '#8f6fe0', k, w }, '....aaaa ..aaaaaa .aaaaaaa .aakkaaa .aakwaaa aaakkaaa aaaaaaaa aaaaakkk aaaaaakk .aaaaaaa .aaabaaa ..aabaab ..a..aa. ......a.'),
  heatimp: S({ a: '#f0924f', b: '#ffd45e', c: '#b83e2f', k }, '.c...... .cc...bb .ccc.bbb ..aaaaaa .aaaaaaa .aakkaaa .aakbaaa .aaaaaaa c.abkbkb cc.aaaaa .caacccc ...aaaaa ...aa... ..cc....'),
  cachemoth: S({ a: '#c9a27a', b: '#8a5a3c', c: '#ffd45e', k, r }, 'b....... bb...a.. aab...aa aaab.aaa acaabrra accabrra acaaaaaa aaabaaaa .aab.bbb .aab.aaa aab..bbb ab...aaa b.....b.'),
  loopworm: S({ a: '#43d3c0', b: '#1f8f88', k, w, r }, '..aaaaaaaaaa.... .aabbbbbbbbaa... aab........baa.. ab...aaaaa..ba.. ab..aabbbaa.ba.. ab..ab..kwa.ba.. ab..ab..aaa.ba.. ab..aab.rr.aba.. aab..aaaaaaaa... .aab..bbbbbb.... ..aabbbbbbbbbaa. ...aaaaaaaaaaaaa', true),
  stackslime: S({ a: '#5ee0c2', b: '#2fa394', c: '#c8fff0', k }, '....cccc ...aaaaa ...abbbb ..cccccc ..aaaaaa ..abbbbb .ccccccc .aakkaaa .aakcaaa aaaaaaaa aaaakkkk abbbbbbb'),
  droppkt: S({ a: '#d9b98c', b: '#a8845a', c: '#4aa8f0', k, r }, '.aaaaaaa .abaaaaa .aabaaaa .aaabaaa .akkabaa .akraabb .aaaaaaa .aakkkkk .aaaaaaa cc.ccccc .ccc.ccc c..ccc..'),
  latencyjelly: S({ a: '#8fd0ff', b: '#4a7fd0', c: '#e4f5ff', k }, '....aaaa ..aaaaaa .aaccaaa .acaaaaa aaakkaaa aaakkaaa aaaaaaaa abababab .b.b.b.b .b.a.b.a ..b.a..b ..b...a. .b......'),
  nullghost: S({ a: '#dfe6f7', b: '#9aa6c9', k }, '....aaaa ..aaaaaa .aaaaaaa .aakkkaa .ak...ka .ak...ka .aakkkaa .aaaaaaa .aaabbbb .aaaaaaa .aaabaaa .a.aa.aa ....a..a'.replaceAll('ak...ka', 'akbbbka')),
  dupmimic: S({ a: '#a8683c', b: '#e0b872', k, r, w }, '..aaaaaa .aabaaaa .aabaaaa bbbbbbbb kwkwkwkw krrkkkkk krrkkkkk wkwkwkwk bbbbbbbb aabaaabb aabaaabb aabaaaaa bbbbbbbb'),
  dupmimic_box: S({ a: '#a8683c', b: '#e0b872', k, y }, '..aaaaaa .aabaaaa aaabaaaa aaabaaaa bbbbbbbb aaabaayy aaabaaky aaabaaaa aaabaaaa aaabaaaa bbbbbbbb'),
  phisher: S({ a: '#f0647a', b: '#ffb3bf', c: '#c8d2ea', k, w }, '.......c .......c ....aaaa ..aaaaaa .aawwaaa aaawkaaa aaawwaaa baaaaaaa bbaakkkk .baaaaaa ..aabbbb ...aaaaa b.aaaa.. bbaa....'),
  wormling: S({ a: '#c94f78', b: '#7c2b52', k, y }, '..aaaaaa .aaaaaaa .ayyaaaa .aykaaaa .aaaaaaa .aakykyk ..bbbbbb .aaaaaaa .bbbbbbb ..aaaaaa ..bbbbbb ...aaaaa ....bbbb'),
  regressor: S({ a: '#9fd356', b: '#5c8a2b', k, r, w }, 'a....... aa...aaa .aa.aaaa ..aaaaaa ..arraaa ..arkaaa ..aaaaaa a..awkwk aaaaaaaa .abbbbbb .aaaaaaa ..aa.aaa ..aa.... .bbb....'),
  spaghetti: S({ a: '#f2d27a', b: '#c98f3a', k, r }, '.a.aa.aa a.aabbaa aaabaaab .abaabba aabrraab abarraba .aabbaab aababbaa abaabaab .aabaabb a.abaab. .a.aab.a a..a..a.'),
  delaycrab: S({ a: '#f2d15c', b: '#b88a2c', k, w }, 'aa...... a.a..k.. aaa..a.. .aa..aaa ..aaaaaa .aaaaaaa aaaaakkk aaaaaaaa .bbbbbbb b.bbbbbb b.b.b... ..b..b..'),
  scopecreep: S({ a: '#7f6a3a', b: '#f2d15c', c: '#5a4a28', k }, '...aaaaa .aaaaaaa aabbaaaa aabkaaaa aaaaaabb caaaaabk aaaaaaaa aaabbaaa caabkaaa .aaaaaaa a.aacaaa aa.aa.aa .a..a..a'),
  alertfly: S({ a: '#6fc7e8', b: r, c: '#d8f3ff', k }, '......bb .....bbb cc..bbbb cccc.aaa ccccaaaa ccakkaaa .cakkaaa ..aaaaaa ...aakkk ....aaaa ....kaka .....aaa ......k.'),
  ticketpile: S({ a: '#eef3ff', b: '#b7c4e0', c: '#6fc7e8', k, r }, '...aaaa. ..abbbba .aaaaaaa ..bbbbba aaaaaaaa akkaaaaa akraaaab aaaaaaaa .bbbbbbb aaaaakkk aaaaaaaa bbbbbbbb aaaaaaaa'),
  redink: S({ a: '#e2394f', b: '#8f1f38', c: '#ffc0c8', k, w }, '.......a ......aa .....aaa ....aaaa ...aaaaa ..aacaaa ..awwaaa .aawkaaa .aaaaaaa .aaabkkk ..aaaaaa a..aaaaa aa.a..a.'),
  patentroll: S({ a: '#8f9f5a', b: '#f29bc1', c: '#e8dcb0', k, w }, '..aaaaaa .aaaaaaa aaaaaaaa akkaaaaa awkaaaaa aaaaaaab .aaawkkk ..aaaaaa cccaaaaa ckcbbbbb cccbbbbb cckbbbbb cc.aa.aa ...aa...'),
  rootshade: S({ a: '#26357a', b: '#8fb4ff', k, w }, '...aaaaa ..aaaaaa .aaaaaaa .aabbaaa .aabwaaa aaaaaaaa aaaaaaaa aabbbbbb aaaaaaaa .aaabaaa aaaabaaa a.aa.aa. ...a..a.'),

  // --- 中ボス ---
  overflow: S({ a: '#58d68d', b: '#2f9a68', c: '#c9ffdf', k, w, r }, '......aa ...aaaaa ..aaacca .aaaacaa .aawwaaa aaawraaa aaawwaaa aaaaaaaa aaakkkkk aakwkwkw aakkkkkk aaaaaaaa aabaaabb baabaaab .bbbbbbb b..bb..b'),
  shortcircuit: S({ a: '#8f7ad0', b: y, k, w, r }, '...b.... ..bb..b. .bb..bb. ...aaaaa .aaaaaaa .aarraaa aaarraaa aaaaaaaa b.aakbkb bbaaaaaa .bbaaaaa .b.aabbb ...aaabb ..aaa.bb ..aa..b. .bb.....'),
  thrasher: S({ a: '#a4552f', b: '#f0924f', c: '#c7ccd8', k, w, r }, 'cc...... c.c.aaaa ccc.aaaa .c.aaaaa .cbaarra .cbaarra ..baaaaa ..bakwkw cc.aaaaa c.cbbbbb cccbbbbb .caaaaaa .caaaaaa ...aa.aa ..ccc... ..ccc...'),
  infinite: S({ a: '#2fb8ab', b: '#0f4c57', c: '#d6fff8', k, r }, '..aaaa.. .aaccaa. aac..caa ac....ca ac.rr.ca ac.rr..a aac...ca .aaccaaa ..aaaaca ...aa.ca ..aa...a ..a....a .aa..aaa ..aaaa..'.replaceAll('c..c', 'cbbc').replaceAll('c....c', 'cbbbbc')),
  broadcast: S({ a: '#9fd4ff', b: '#4a7fd0', c: '#eef6ff', k, r }, 'aaaaaaaa .aabbbbb aaaaaaaa ..aarraa .aaarraa ..bbbbbb ..aaaakk ...aaaaa ..bbbbbb ...aaaaa ....bbbb ....aaaa .....bbb .....aaa ......aa .......a'),
  deadlock: S({ a: '#c9a24e', b: '#8a6a2c', c: '#c7ccd8', k, r }, '...cccc. ..cc..cc ..c....c ..c....c .aaaaaaa aaaaaaaa aarraaaa aarraaaa aaaaaaak aaaaaakk aaaaaaak aabaaaak .bbbbbbb c.c.c.c. .c.c.c.c'),
  ransom: S({ a: '#6b3b78', b: '#f0647a', c: '#8fe3ff', k, w, y }, '....cccc ..ccaaaa .ccaaaaa .caaaaaa ccaybaaa caayyaaa caaaaaaa .aabkbkb .aaaaaaa bbbbbbbb baaaaayy bbaaaayk .baaaaak c.aaaaaa cc.aa.aa .c.bb...'),
  specchange: S({ a: '#dfe8c4', b: '#9fb06a', k, r, w }, '..aaaaaa .aaaaaaa .abbbbba .aaaaaaa .akkaaaa .akraabb .aaaaaaa .aabkkkk .abaaaaa aaaaaaaa abbbabbb aaaaaaaa .aaabbba ..aaaaaa a..aaa.a ....a...'),
  deathmarch: S({ a: '#6c7285', b: '#c8a43e', c: '#e8e0cc', k, r }, '..b..... .bbb.ccc ..b.cccc ..bccccc ..bckkcc ..bckrcc ..bccccc ..b.ckck .aaaaaaa aabaaaaa aabaabbb a.b.aaaa c.b.aaaa ..b.aa.. ..b.aa.. ..bkkk..'),
  blackout: S({ a: '#1a2440', b: '#3a5a86', c: '#ffe27a', k: '#05070f', w }, '....aaaa ..aaaaaa .aaabaaa aaaaaaaa aaccaaaa aaacaaaa aaaaaaaa baaakkkk aaaaaaaa abaabaaa aaaaaaaa .aabaaba aa.aaaaa a..aa.aa ....a..a'),
  pricewar: S({ a: '#d9608f', b: '#8c2f5a', c: y, k, w }, 'b....... bbb..... aaaa.... akwaa... aaaaaa.. cc.aaaa. ...aaaaa ....aaaa ..aaaaaa .aaaaaaa aaabbccb aaabcbbb aaaabccb .aabbbbc .aa.aabb .bb..bb.'),
  daemon: S({ a: '#3b4f9e', b: '#8fb4ff', c: '#e8eefc', k, r }, 'b...aaaa bb.aaaaa .baaaaaa .aarraaa .aarcaaa .aaaaaaa ..aakckc bbbbbbbb baaaaaaa baaabbbb ba.aabcc b..aabcc ...aabbb ...aaaaa ...aa... ..bbb...'),

  // --- エリアボス（24ドット） ---
  boss_binary: S({ a: '#3fb87a', b: '#1f6b4c', c: '#eaffd8', k, y, r }, '..y......... ..yy........ ...yy..aaaaa ....yaaaaaaa ....aaaaaaaa ...aarraaaaa ...aaryaaaaa ...aaaaaaaaa ..aaaaaaaaaa ..aacckcckcc .baaaaaaaaaa bb.aaakkkkkk bbb..aaaaaaa bbbb.aaacccc bbbbbaaaccyy bb.bbaacccyy b...aaaacccc ....aaaaaccc ...aaaaaaaaa ...aab.aaaaa ..aaab..aaaa ..ccc...ccc.'),
  boss_logic: S({ a: '#a99fc9', b: '#6a5a9c', c: '#d8b8ff', k, w, y }, '....bbbbbbbb ...baaaaaaaa ..bbaaaaaaaa ..baaaaaaaaa ..baakkkaaaa ..baakckaaaa ..baakkkaaaa ..baaaaaaabb ..baaaaaaabb ..baaaaaaaaa ..bbaakkkkkk ...baaaaaaaa ....bbbbbbbb ..aaaabbbbbb .aaaaabaaaaa aaabaabacccc aab.aabaccyy aa..aabacccc aa..bbbaaaaa ....bbbbbbbb ...bbbbbbbbb ...aaaa.aaaa'),
  boss_cpu: S({ a: '#8c3a2a', b: '#ff9a3d', c: '#ffe08a', k, d: '#59627d' }, '..dd........ ..dd..dd.... .ddd..dd.... ..dddddddddd .ddaaaaaaaaa ddaaaaaaaaaa daaabbbaaaaa daabccbaaaaa daabbbbaaaaa daaaaaaaaaaa daaaabbbbbbb ddaabcbcbcbc ddaabbbbbbbb .daaaaaaaaaa dddaaaaaaaaa dd.dddcccccc dd.ddccccccc d..ddcbbbbbb ...dddcccccc ...ddddddddd ...ddd.ddddd ..dddd..dddd'),
  boss_algo: S({ a: '#2aa79b', b: '#125a63', c: '#e9fffb', k, y, s: '#f3dccb', r }, '...y....y..y ...yy..yy.yy ...yyyyyyyyy ....cccccccc ...ccccccccc ...cccssssss ..cccsssssss ..ccsskkssss ..ccsskrssss ..cccsssssss ..ccc.ssssss ..cc.ssskkkk .ccc..ssssss .cc.aaaaaaaa .c.aaaabbbbb ..aaaabyyyyb ..aa.abyccyb ..ss.abyyyyb ....aabbbbbb ...aaaaaaaaa ..aaaabaaaaa .aaaaabaaaaa'),
  boss_network: S({ a: '#3c7fd6', b: '#1d3f86', c: '#bfe4ff', k, y, r }, '......aaaaaa ....aaaaaaaa ...aaaaaaaaa ..aaaacaaaaa ..aaacaaaaaa ..aaaaaaaaaa ..aayyyaaaaa ..aaykyaaaaa ..aayyyaaaaa ..aaaaaaaaaa ..aaaaakkkkk ...aaaakcckc a..aaaaakkkk aa.baaaaaaaa ca.baaabaaab .aabaaabaaab .caabaabaaab ...aabcaabaa .aa.aacaa.ba aac..aa.a.aa ca..aac..a.c aa.aa...aa..'),
  boss_database: S({ a: '#7d3f2c', b: '#e0b872', c: '#f8ecd0', k, r, p: '#b05ad0' }, '.aaaaaaaaaaa aabbaaaaaabb aabaaaaaaabb aaaaaaaaaaaa aaccccccccca aacckkkcccca aaccckrkccca aacckkkcccca aaccccccccca aackkkkkkkka aackcckcckca aacckkkkkkka aaccccccccca aacbbcbbbcca aaccccccccca aacbbbcbbcca aaccccccccca aaaaaaaaaaaa .bbbbbbbbbbb p..p..p..p.. .pp..pp..pp. ..p...p...p.'),
  boss_security: S({ a: '#5a2140', b: '#f7f1e6', c: '#f0647a', k, y }, '....aaaaaaaa ..aaaaaaaaaa .aaabbbbbbbb .aabbbbbbbbb aaabbbbbbbbb aabbkkkkbbbb aabbbkkbbbbb aabbbbbbbbbb aabbcbbbbbbb aabbcbbbbbbb aabbbkbbbbbb .aabbbkkkkkk .aaabbbbbbbb ..aaaabbbbbb .aaaaaaaaaaa aaaaaacccccc aaa.aaaacccc bb..aaaaaccc .b..aaaaaacc ....aaaaaaac ...aaaaaaaaa ...aaaaaaaaa'),
  boss_dev: S({ a: '#8a7a56', b: '#5c6b2f', c: '#c7b98c', k, y, r, d: '#59627d' }, '....aaaaaaaa ...aacaaaaaa ...aaaaaadaa ...aayyyaaaa ...aaykyaadd ...aayyyaaaa ...abbbbbbbb ...aakkakkak ..aaaaaaaaaa aaaabbcaaaaa aacaabaaddda acaaabaaddda aaa.aaaaadaa aaa.bbbaaaaa aac.aabbbbbb caa.aaaacaaa aaa.daaacaaa .a..ddaaaaaa ....aaabaaaa ...aaaab.aaa ...aacaa.aaa ..aaaaaa.aac'),
  boss_project: S({ a: '#6c7285', b: y, c: '#c6cbd8', k, r, s: '#e8c98f' }, '...b..b..b.b ...bbbbbbbbb ...bbbbbbbbb ....cccccccc ...ccccccccc ...ckkkkkkkk ...ckrrkkkkk ...ckrrkkkkk ...ccccccccc ....cccccccc .aaaaaaaaaaa aaaaaaaaaaaa aacaaabbbbbb aacaaaabsssb aaa.aaaabssb .aa.aaaaabsb .cc.aaaabbsb .c..aaabbbbb .c..aaaaaaaa ....aaaa.aaa ....aaaa.aaa ...cccc..ccc'),
  boss_service: S({ a: '#dfe8f5', b: '#6fc7e8', c: '#8494b8', k, r, s: '#c9b8b0' }, '.....kkkkkkk ....kkkkkkkk ...kkkkkkkkk ....ssssssss ...sssssssss ...sbbbbbsss ...sbkkkbbbb ...sbkrkbsss ...sbbbbbsss ....ssssssss ....sskkkkkk ..aaaaaaaaaa .aaaaaaaccca aaacaaaaccca aaacaaaakkka aac.aaaakkka ss..aaaaakka s...aaaaakka ....aaaaaaaa ....cccc.ccc ....cccc.ccc ...kkkk..kkk'),
  boss_strategy: S({ a: '#2c2a44', b: '#f29bc1', c: '#f0d9b8', k, y, r, w }, '.....aaaaaaa ....aaaaaaaa ....aaaaaaaa ....bbbbbbbb ..aaaaaaaaaa ....cccccccc ...ccccccccc ...cckkccccc ...cckyccccc ...ccccccccc ...ckkkkkkkc ....ccwwwwww ..aaaacccccc .aaaaaawwwbb aaaaaaawwwbb aayaaaaawwbb aaa.aaaawwwb yy..aaaawwyy yyy.aaaaaayy ....aaaa.aaa ....aaaa.aaa ...kkkk..kkk'),
  boss_final: S({ a: '#1c2660', b: '#4f7dff', c: '#dfe9ff', k: '#060a1c', r }, '.........bbb .......bbbbb .....bbb.bcc ...bbb...bcc ..bb..aaabcc .bb.aaaaabcc .b.aaaaaabcc bb.aarraabbb b.aaarraaaaa b.aaaaaaaaaa b.aaaaaaaaaa b.aaakkkkkkk bbaaakcckcck .baaaakkkkkk .bbaaaaaaaaa ..bbaaaaaaaa b..bbaaaaaaa bb..bbbaaaaa .bbb..bbbbbb ...bbb.....b .....bbbbbbb ........bbbb'),
};
export const spriteFor = (id: string) => SPRITES[id] ?? SPRITES.nullghost;
