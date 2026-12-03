/** Random, stable callsigns for anonymous public views. No personal data. */
const ADJECTIVES = [
  "Silver", "Emerald", "Electric", "Swift", "Quiet", "Bold", "Golden", "Midnight", "Crimson", "Arctic",
  "Velvet", "Turbo", "Lucky", "Steady", "Bright", "Copper", "Cobalt", "Solar", "Lunar", "Amber",
];
const NOUNS = [
  "Falcon", "Comet", "Fox", "Lynx", "Otter", "Hawk", "Badger", "Heron", "Wolf", "Kestrel",
  "Arrow", "Piston", "Spark", "Drift", "Apex", "Torque", "Chicane", "Slipstream", "Rally", "Meteor",
];

export function randomCallsign(rand: () => number = Math.random): string {
  const a = ADJECTIVES[Math.floor(rand() * ADJECTIVES.length)];
  const n = NOUNS[Math.floor(rand() * NOUNS.length)];
  const num = 10 + Math.floor(rand() * 90);
  return `${a} ${n} ${num}`;
}

/** Small deterministic PRNG for seeds and tests. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
