// What the packet can do, and how one act is picked. Edit the lines freely.
// goggles: the pairs an act may wear, one is picked each time. They are made in goggles.js.
// Roast rule: tease habits like a friend would. Never looks, body, clothes, gender, religion, caste, money or relationships.
const wave = (t, speed, size) => Math.sin(t * speed) * size;

export const ENCOUNTERS = [
  {
    id: 'roast', name: 'Dosti Wala Roast', tier: 'common', weight: 20, on: true, voice: 1, goggles: ['nacho', 'chip', 'boss'],
    opening: [
      'Bro, scan toh kar liya. Ab chips bhi khareed le!',
      'Oye! Itni der se kya dekh raha hai? Chips kharidne aaya hai ya rishta lekar?',
      'Camera aise pakda hai jaise wildlife documentary ban rahi hai.',
      'Aa gaye? Main toh kab se ready hoon.',
    ],
    middle: [
      'Sirf dekhne ke paise nahi lagte. Isiliye itna dekh rahe ho na?',
      '"Bas ek chip lunga" bolne wale dost ko yahan mat lana.',
      'Diet kal se? Perfect. Aaj toh free ho phir.',
      'Menu aise padh rahe ho jaise kal exam hai.',
    ],
    punch: [
      'Chalo, dosti pakki. Ab ek packet toh banta hai.',
      'Mazaak tha yaar. Chips serious hain.',
      'Video share kar dena. Mummy ko bolna main famous ho gaya.',
    ],
    taps: ['Arre! Gudgudi hoti hai!', 'Touch mat kar, kharid le.', 'Haan haan, sun raha hoon.'],
    pose(t, beat) {
      if (beat === 'punch') return { mood: 'grin', armL: [2.5, 0.3], armR: [2.5, 0.3], rz: wave(t, 7, 0.08) };
      if (beat === 'middle') return { mood: 'smirk', armL: [0.7, 1.9], armR: [1.9, 0.75 + wave(t, 9, 0.3)], point: true, rx: 0.08, rz: 0.1, ry: wave(t, 2, 0.15), skew: 0.1, slip: 0.06 };
      return { mood: 'smirk', armL: [0.7, 1.9], armR: [0.7, 1.9], legR: Math.max(0, wave(t, 11, 0.35)), rz: wave(t, 3, 0.06) };
    },
  },
  {
    id: 'rona', name: 'Rona-Dhona', tier: 'common', weight: 20, on: true, voice: 1.25, goggles: ['jalapeno', 'onion'],
    opening: ['Sab photo lete hain... kharidta koi nahi!', 'Phir se scan? Phir se sirf scan?', 'Kisi ne aaj tak mujhe pehle nahi chuna!'],
    middle: ['Mere saath wale sab bik gaye. Main yahin khada hoon.', 'Andar se main bilkul crispy hoon. Bahar se bas toot gaya.', 'Ketchup ne bhi seen karke chhod diya.'],
    punch: ['Bas... ek baar... "ek packet dena" bol do!', 'Mujhe ghar le chalo. Main zyada jagah nahi leta!'],
    taps: ['Aansu mat pochho, order do!', 'Tumne chhua! Koi toh hai mera!', 'Sniff... masala aankh mein chala gaya.'],
    pose(t, beat) {
      if (beat === 'punch') return { mood: 'wail', armL: [2.6 + wave(t, 8, 0.15), 0.2], armR: [2.6 - wave(t, 8, 0.15), 0.2], rx: -1.35, lift: 0.45, skew: wave(t, 9, 0.08), tears: true, legL: wave(t, 9, 0.5), legR: -wave(t, 9, 0.5) };
      if (beat === 'middle') return { mood: 'sad', armL: [1.9, 2.2], armR: [0.3, 0.2], rx: 0.12, rz: wave(t, 2, 0.12), skew: -0.14, slip: 0.07, tears: true };
      return { mood: 'wail', armL: [1.9, 2.2], armR: [1.9, 2.2], sy: 1 + wave(t, 12, 0.03), rx: wave(t, 3, 0.1), skew: wave(t, 12, 0.05), tears: true };
    },
  },
  {
    id: 'aalsi', name: 'Aalsi Packet', tier: 'common', weight: 20, on: true, voice: 0.75, goggles: ['mask'],
    opening: ['Uff. Abhi lunch break hai.', 'Paanch minute aur. Phir pakka uthunga.', 'Kisne jagaya? Bahut galat baat hai.'],
    middle: ['Entertainment chahiye? TV dekh lo na.', 'Main kaam karta hoon. Bas dikhta nahi.', 'Mujhse umeed mat rakho. Chips se rakho.'],
    punch: ['Chalo, counter pe jao. Mera naam le lena. Zzz...', 'Kal aana. Ya parso. Waise chips aaj hi le lo.'],
    taps: ['Hmm? Kya? Nahi.', 'Snooze.', 'Dheere. Sapne mein sauce aa rahi thi.'],
    pose(t, beat) {
      const nap = { rz: 1.42, lift: 1.0, dx: 1.5, armL: [0.2, 0.3], armR: [2.6, 1.6], sy: 1 + wave(t, 2, 0.025), mood: 'flat', skew: 0.16, slip: 0.1 };
      if (beat === 'middle') return { ...nap, armL: [1.2 + wave(t, 4, 0.2), 0.4], ry: 0.2 };
      if (beat === 'punch') return { ...nap, mood: 'o' };
      return nap;
    },
  },
  {
    id: 'dance', name: 'Besharam Dance', tier: 'common', weight: 20, on: true, voice: 1.1, goggles: ['shutter'], song: 'dance-track.mp3',
    opening: ['Camera band mat karna, main viral ho raha hoon!', 'Side ho jao. Dance floor chahiye.', 'Yeh step abhi patent nahi hua hai.'],
    middle: ['Aloo mera naam, masala mera kaam!', 'Kholo kholo packet, nacho subah shaam!', 'Sauce daalo, haath uthao, sab bolo crunch!'],
    punch: ['Bas... saans phool gayi. Hawa zyada thi andar.', 'Aah! Kamar! Packet hoon, kamar kahan se aayi?'],
    taps: ['Taali bajao, sharmao mat!', 'Once more? Pehle chips.', 'Autograph line udhar hai.'],
    pose(t, beat) {                              // t is song time: a beat is half a second, a move lasts four beats
      if (beat === 'punch') return { mood: 'o', armL: [0.5, 1.6], armR: [0.5, 1.6], rx: 0.35, sy: 1 + wave(t, 9, 0.05) };
      const b = Math.max(0, t) * Math.PI * 2, s = Math.sin(b), bounce = Math.abs(s), k = (Math.max(0, t) % 2) / 2, side = Math.floor(t * 2) % 2 ? 1 : -1;
      return [
        { mood: 'grin', armL: [2.6 + s * 0.25, 0.25], armR: [2.6 - s * 0.25, 0.25], hop: bounce * 0.3, rz: s * 0.14, legL: Math.max(0, s) * 0.9, legR: Math.max(0, -s) * 0.9 },   // bhangra
        { mood: 'grin', armL: [1.5, 0.15], armR: [1.5, 0.15], ry: Math.min(1, k * 2) ** 2 * (3 - 2 * Math.min(1, k * 2)) * Math.PI * 2, hop: bounce * 0.15, sy: 1.05 },                    // full spin
        { mood: 'smirk', armL: side < 0 ? [2.3, 0] : [0.5, 1.9], armR: side < 0 ? [0.5, 1.9] : [2.3, 0], point: side > 0, rz: side * -0.2, dx: side * 0.18, skew: side * 0.1 },       // disco point
        { mood: 'grin', armL: [1.2 + s * 0.45, 1.5], armR: [1.2 - s * 0.45, 1.5], ry: s * 0.75, dx: s * 0.22, sy: 0.93 + bounce * 0.12, legL: Math.max(0, s) * 0.5, legR: Math.max(0, -s) * 0.5 }, // thumka
      ][Math.floor(Math.max(0, t) / 2) % 4];
    },
  },
  {
    id: 'raja', name: 'Maharaja', tier: 'rare', weight: 15, on: true, voice: 0.85, goggles: ['aviator'], wear: { crown: true, cape: true }, entry: 'fanfare',
    opening: ['Jhuko! Maharaja Masala padhare hain!', 'Shaant! Raja sahab ka photo time hai.', 'Red carpet kahan hai? Chalo, tissue bhi chalega.'],
    middle: ['Mera mahal? Yeh counter. Mera khazana? Yeh chips.', 'Praja khush hai? Praja ne order kiya?', 'Itihaas gawah hai, ek chip pe koi nahi ruka.'],
    punch: ['Hukum hai: ek packet dilwa do. Abhi!', 'Jao, maze karo. Aur sauce le aana.'],
    taps: ['Raja ko gudgudi? Himmat hai!', 'Mukut mat chhuo. Abhi polish kiya hai.', 'Darbar kal lagega. Chips aaj milenge.'],
    pose(t, beat) {
      if (beat === 'punch') return { mood: 'grin', armL: [0.7, 1.9], armR: [2.7, 0.15 + wave(t, 6, 0.12)], point: true, rx: -0.12 };
      if (beat === 'middle') return { mood: 'smirk', armL: [1.1 + wave(t, 2.5, 0.25), 0.7], armR: [1.1 - wave(t, 2.5, 0.25), 0.7], ry: wave(t, 1.6, 0.4) };
      return { mood: 'smirk', armL: [0.7, 1.9], armR: [0.7, 1.9], rx: -0.14, sy: 1.05, slip: -0.04, ry: wave(t, 1.5, 0.25) };
    },
  },
  {
    id: 'gold', name: 'Golden Packet', tier: 'legendary', weight: 5, on: true, voice: 1.35, goggles: ['cheese'], wear: { gold: true }, entry: 'shine', sparkle: true,
    opening: ['Ruko... main sone ka ho gaya?!', 'Screenshot le lo. Dost maanenge nahi.'],
    middle: ['Chamak aisi ki tubelight sharma jaye.', '24 carat crisp. Masala alag se.', 'Sabko nahi dikhta. Tumhe dikh gaya!'],
    punch: ['Rare ho tum. Main toh hoon hi.', 'Dosto ko dikhao, warna yakeen nahi karenge!'],
    taps: ['Haath dho ke aaye ho na?', 'Fingerprint mat chhodo, polish hai!', 'Museum mein "do not touch" likha hota hai.'],
    pose(t, beat) {
      if (beat === 'punch') return { mood: 'grin', armL: [2.7, 0.2], armR: [2.7, 0.2], hop: Math.abs(wave(t, 5, 0.22)), rz: wave(t, 5, 0.1) };
      if (beat === 'middle') return { mood: 'grin', armL: [2.3, 1.5], armR: [0.7, 1.9], ry: wave(t, 1.8, 0.8), rz: 0.08 };
      return { mood: 'o', armL: [1.2 + wave(t, 5, 0.15), 1.5], armR: [1.2 - wave(t, 5, 0.15), 1.5], ry: wave(t, 2.2, 0.3) };
    },
  },
];

// The last act is never repeated; the two before it are half as likely. history: newest first.
export function odds(history = [], list = ENCOUNTERS) {
  let open = list.filter((e) => e.on && e.weight > 0);
  if (open.length > 1) open = open.filter((e) => e.id !== history[0]);
  const w = open.map((e) => e.weight * (history.slice(1, 3).includes(e.id) ? 0.5 : 1)), sum = w.reduce((a, b) => a + b, 0);
  return open.map((e, i) => ({ encounter: e, chance: w[i] / sum }));
}
export function choose(history, rand = Math.random, list = ENCOUNTERS) {
  const o = odds(history, list); let r = rand();
  for (const { encounter, chance } of o) if ((r -= chance) < 0) return encounter;
  return o[o.length - 1].encounter;
}

const KEY = 'boc-seen';
export function seen() { try { const h = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(h) ? h : []; } catch { return []; } }
export function remember(id) { try { localStorage.setItem(KEY, JSON.stringify([id, ...seen()].slice(0, 3))); } catch { /* private mode: repeats are possible */ } }

// One act: four lines, each held long enough to read and to say. seconds: length of each recording.
export const LAND = 0.55;                          // the fall takes this long
export function script(e, rand = Math.random, seconds = {}) {
  const pick = (a) => a[Math.floor(rand() * a.length)], first = pick(e.middle), rest = e.middle.filter((m) => m !== first);
  let t = 1.3;                                   // after landing
  const lines = [['opening', pick(e.opening)], ['middle', first], ['middle', pick(rest)], ['punch', pick(e.punch)]].map(([beat, text]) => {
    const dur = seconds[text] ? Math.max(1.9, seconds[text] + 0.2) : Math.min(3.7, Math.max(2.3, 1 + text.length * 0.041));
    if (e.song) t = LAND + Math.ceil((t - LAND) * 2 - 0.01) / 2;   // start on a beat
    const line = { beat, text, at: t, dur }; t += dur + 0.15; return line;
  });
  return { lines, end: t + 0.5 };
}
