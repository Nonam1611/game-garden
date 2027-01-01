import { PLANTS } from './data';

const SVG_CACHE_MAX = 320;
const svgTemplateCache = new Map<string, string>();

/** Deterministic FNV-1a 32-bit hash so every plant ID gets unique botanical geometry. */
function hashPlantId(rawId: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < rawId.length; i++) {
    h ^= rawId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Simple seeded PRNG (Mulberry32) for consistent per-plant silhouettes. */
function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Intelligently map plants whose names suggest a distinct morphology to the new
 * botanical archetypes so previously duplicated palettes look genuinely different.
 */
function resolveVisualArchetype(rawId: string, baseArchetype: string, name: string): string {
  const knownNew = new Set(['bamboo', 'mushroom', 'cactus', 'palm', 'bonsai', 'berry', 'herb', 'bell', 'crystal']);
  if (knownNew.has(baseArchetype)) return baseArchetype;

  const n = name.toLowerCase();
  if (/(nấm|linh chi)/.test(n)) return 'mushroom';
  if (/(tre |trúc |măng|sả)/.test(n)) return 'bamboo';
  if (/(xương rồng)/.test(n)) return 'cactus';
  if (/(bonsai|cổ thụ|tùng)/.test(n)) return 'bonsai';
  if (/(dừa |cọ )/.test(n)) return 'palm';
  if (/(chuông|linh lan|loa kèn|tử đằng)/.test(n)) return 'bell';
  if (/(pha lê|tinh thạch|tinh tú|hồng ngọc tinh)/.test(n)) return 'crystal';
  if (/(việt quất|mâm xôi|phúc bồn tử|nho |dâu đen|dâu tằm|cherry|sung )/.test(n) && baseArchetype !== 'dautay') {
    return 'berry';
  }
  if (/(húng|ngò |ngải|lá lốt|kinh giới|bạc hà|thì là|rau răm|rau má|rau đắng|cỏ bốn lá|xạ đen|bồ công anh)/.test(n)) {
    return 'herb';
  }
  // Keep iconic base plants faithful while letting some tree/flower variants diverge nicely
  return baseArchetype;
}

/** Pick the primary accent color from variantColor / variantSwaps for new archetypes. */
function extractAccentColor(def: (typeof PLANTS)[string], fallback: string): string {
  if (def.variantColor) {
    const clean = def.variantColor.replace(/\*/g, '').trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(clean)) return clean;
    const swapTarget = def.variantSwaps?.[0]?.[1];
    if (swapTarget && /^#[0-9a-fA-F]{3,8}$/.test(swapTarget)) return swapTarget;
  }
  return fallback;
}

/** Shift a hex color lightness subtly for organic botanical depth. */
function shiftHex(hex: string, delta: number): string {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return hex;
  const r = Math.max(0, Math.min(255, parseInt(full.slice(0, 2), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(full.slice(2, 4), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(full.slice(4, 6), 16) + delta));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Generates crisp procedural botanical SVG markup for all 300 plants.
 * Each plant ID drives deterministic silhouette variation (height, lean, leaf count,
 * petal geometry, fruit cluster, and tier aura) so plants never look copy-pasted.
 */
export function buildPlantSvgMarkup(params: {
  id: string;
  growth: number;
  health: number;
  watered: boolean;
  uid?: string;
}): string {
  const { id: rawId, growth, health, watered, uid = 'p' } = params;
  const def = PLANTS[rawId];
  if (!def) return '';

  const gRaw = Math.min(1, Math.max(0, growth / def.days));
  // Quantize to 20 discrete visual steps so minor AFK ticks reuse cached markup
  const g = gRaw >= 1 ? 1 : Math.round(gRaw * 20) / 20;
  const sick = health < 2;
  const cacheKey = `${rawId}|${g}|${sick ? 1 : 0}|${watered ? 1 : 0}`;
  const cached = svgTemplateCache.get(cacheKey);
  if (cached !== undefined) {
    svgTemplateCache.delete(cacheKey);
    svgTemplateCache.set(cacheKey, cached);
    return cached.replaceAll('__UID__', uid);
  }

  const template = buildPlantSvgTemplate(rawId, def, g, sick, watered);
  if (svgTemplateCache.size >= SVG_CACHE_MAX) {
    const oldest = svgTemplateCache.keys().next().value;
    if (oldest !== undefined) svgTemplateCache.delete(oldest);
  }
  svgTemplateCache.set(cacheKey, template);
  return template.replaceAll('__UID__', uid);
}

function buildPlantSvgTemplate(
  rawId: string,
  def: (typeof PLANTS)[string],
  g: number,
  sick: boolean,
  watered: boolean
): string {
  const baseArch = def.variantOf || rawId;
  const isBasePlant = !def.variantOf;
  const id = resolveVisualArchetype(rawId, baseArch, def.n);
  const hash = hashPlantId(rawId);
  const rnd = seededRand(hash);

  // Per-plant deterministic morphological variations (subtle for base plants, richer for variants)
  const varScale = isBasePlant ? 0 : 1;
  const heightMult = 1 + (rnd() - 0.5) * 0.24 * varScale;
  const swayOffset = (rnd() - 0.5) * 26 * varScale;
  const widthMult = 1 + (rnd() - 0.5) * 0.28 * varScale;
  const mirrorFlip = !isBasePlant && (hash & 1) === 1;
  const petalBonus = isBasePlant ? 0 : Math.floor(rnd() * 5) - 2;
  const leafStyle = hash % 3; // 0: rounded, 1: sleek, 2: broad
  const leafAspect = leafStyle === 0 ? 1 : leafStyle === 1 ? 0.72 : 1.24;

  // Hue variation for foliage so greens aren't identical across variants
  const greenShift = isBasePlant ? 0 : ((hash >>> 3) % 30) - 15;
  const c = sick ? '#a8923c' : shiftHex('#3b8f4a', greenShift);
  const c2 = sick ? '#bda650' : shiftHex('#57a95a', greenShift);
  const ripe = g >= 1;

  // Placeholder IDs swapped cheaply per instance so gradients never collide in DOM
  const l1 = 'l1-__UID__';
  const l2 = 'l2-__UID__';
  const sh = 'sh-__UID__';
  const aura = 'au-__UID__';

  const auraColor =
    def.tier >= 6
      ? '#38bdf8'
      : def.tier === 5
        ? '#f43f5e'
        : def.tier === 4
          ? '#f59e0b'
          : '#a7f3d0';

  const defs = `<defs>
    <linearGradient id="${l1}" x2="0" y2="1"><stop stop-color="${sick ? '#d4c16a' : shiftHex('#8fd14f', greenShift)}"/><stop offset="1" stop-color="${sick ? '#8a762c' : shiftHex('#256b2c', greenShift)}"/></linearGradient>
    <linearGradient id="${l2}" x2="0" y2="1"><stop stop-color="${sick ? '#e2d281' : shiftHex('#b9e36a', greenShift)}"/><stop offset="1" stop-color="${sick ? '#9f8938' : shiftHex('#41913a', greenShift)}"/></linearGradient>
    <radialGradient id="${sh}" cx=".35" cy=".3" r=".75"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".35"/></radialGradient>
    ${def.tier >= 4 && g >= 0.55 ? `<radialGradient id="${aura}" cx=".5" cy=".5" r=".5"><stop stop-color="${auraColor}" stop-opacity="${def.tier === 6 ? '.34' : '.22'}"/><stop offset="1" stop-color="${auraColor}" stop-opacity="0"/></radialGradient>` : ''}
  </defs>`;

  const L = (x: number, y: number, l: number, a: number, f = c, w = 0.36) => {
    const ww = w * (f === c || f === c2 ? leafAspect : 1);
    return `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0Q${l * 0.4} ${-l * ww} ${l} 0Q${l * 0.4} ${l * ww} 0 0" fill="${sick ? f : f === c ? `url(#${l1})` : f === c2 ? `url(#${l2})` : f}" stroke="#0003" stroke-width=".7"/><path d="M${l * 0.3} 0l${l * 0.18} ${-l * ww * 0.32}M${l * 0.3} 0l${l * 0.18} ${l * ww * 0.32}M${l * 0.55} 0l${l * 0.14} ${-l * ww * 0.22}M${l * 0.55} 0l${l * 0.14} ${l * ww * 0.22}" stroke="#fff" stroke-opacity=".22" fill="none"/><path d="M0 0H${l * 0.8}" stroke="#fff" stroke-opacity=".3" fill="none"/></g>`;
  };

  const T = (d: string, w: number, f = c) =>
    `<path d="${d}" stroke="${f}" stroke-width="${w}" fill="none" stroke-linecap="round"/>` +
    (w >= 3 && w < 20
      ? `<path d="${d}" stroke="#fff" stroke-opacity=".22" stroke-width="${w * 0.3}" fill="none" stroke-linecap="round"/>`
      : '');

  const O = (x: number, y: number, r: number, f: string) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${sh})"/>`;

  const F = (x: number, y: number, r: number, f: string, m: string, n = 5) => {
    const count = Math.max(4, n);
    let o = '';
    for (let i = 0; i < count; i++) o += L(x, y, r, (i * 360) / count + (isBasePlant ? 0 : (hash % 30)), f, 0.5);
    return o + `<circle cx="${x}" cy="${y}" r="${r * 0.3}" fill="${m}"/>`;
  };

  const V2 = (x: number, y: number, r: number, f: string) =>
    `<path d="M${x} ${y + r * 0.5}C${x - r * 1.5} ${y + r * 0.9} ${x - r * 1.3} ${y - r * 0.5} ${x - r * 0.55} ${y - r * 0.45}Q${x} ${y - r * 1.4} ${x + r * 0.55} ${y - r * 0.45}C${x + r * 1.3} ${y - r * 0.5} ${x + r * 1.5} ${y + r * 0.9} ${x} ${y + r * 0.5}" fill="${sick ? f : f === c ? `url(#${l1})` : `url(#${l2})`}" stroke="#1f5a2a66"/><path d="M${x} ${y + r * 0.5}V${y - r * 0.7}M${x} ${y + r * 0.4}L${x - r * 0.8} ${y}M${x} ${y + r * 0.4}L${x + r * 0.8} ${y}" stroke="#e4f5c455" fill="none"/>`;

  const heights: Record<string, number> = {
    huongduong: 170, bap: 190, cachua: 165, dualeo: 175, hoahong: 140,
    ot: 115, catim: 125, dauque: 175, tree: 175, spike: 115, lotus: 105,
    dua: 95, chuoi: 185, long: 135, lan: 140,
    bamboo: 192, mushroom: 112, cactus: 145, palm: 178, bonsai: 148,
    berry: 128, herb: 106, bell: 158, crystal: 155,
  };
  const H = 20 + g * (heights[id] || 90) * heightMult;
  const y = (t: number) => 230 - H * t;
  const z = (0.35 + g * 0.65) * widthMult;
  const vColor = def.variantColor || '#ff8fb1';
  const accent = extractAccentColor(def, '#f472b6');

  let b = '';
  let front = '';

  // Subtle glow aura behind high-tier plants when growing/ripe
  if (def.tier >= 4 && g >= 0.55) {
    b += `<ellipse cx="150" cy="${230 - H * 0.55}" rx="${52 + def.tier * 8}" ry="${58 + def.tier * 7}" fill="url(#${aura})"/>`;
  }

  if (g * def.days < 0.8 && g < 0.08) {
    b += `<ellipse cx="150" cy="227" rx="8" ry="5" fill="#d9b27c" stroke="#8a5a2b" stroke-width="1"/>`;
  } else if (g < 0.22) {
    b += T(`M150 230Q${147 + swayOffset * 0.15} 218 150 205`, 3) + L(150, 207, 18, -155, c2) + L(150, 207, 18, -25, c2);
  } else if (id === 'bamboo') {
    const stalks = 3 + (hash % 3); // 3..5 stalks
    for (let i = 0; i < stalks; i++) {
      const baseX = 118 + (i / Math.max(1, stalks - 1)) * 64 + (rnd() - 0.5) * 6;
      const topX = baseX + (i - (stalks - 1) / 2) * 14 * g + swayOffset * 0.4;
      const shH = H * (0.72 + ((i * 7 + hash) % 5) * 0.08);
      const segments = 4 + (i % 3);
      const stalkCol = def.tier >= 2 && i % 2 === 0 ? accent : shiftHex('#4b9444', (i % 2) * 18);
      const stalkDark = shiftHex(stalkCol, -28);
      b += T(`M${baseX} 230Q${(baseX + topX) * 0.5} ${230 - shH * 0.5} ${topX} ${230 - shH}`, 6 + g * 4, stalkCol);
      for (let s = 1; s < segments; s++) {
        const t = s / segments;
        const sx = baseX + (topX - baseX) * t;
        const sy = 230 - shH * t;
        b += T(`M${sx - 6} ${sy}h12`, 2.2, stalkDark);
        if (s >= 2) {
          const dir = (s + i) % 2 ? 1 : -1;
          b += L(sx + dir * 3, sy, 26 * z, dir > 0 ? -25 : -155, i % 2 ? c2 : c, 0.16);
          b += L(sx + dir * 3, sy - 2, 19 * z, dir > 0 ? -50 : -130, c2, 0.14);
        }
      }
      b += L(topX, 230 - shH, 24 * z, -90 + (i - 1) * 12, c2, 0.16);
    }
  } else if (id === 'mushroom') {
    const count = 2 + (hash % 3); // 2..4 mushrooms in cluster
    const capColor = accent;
    const capLight = shiftHex(capColor, 42);
    const capDark = shiftHex(capColor, -34);
    for (let i = 0; i < count; i++) {
      const isMain = i === count - 1;
      const mx = isMain ? 150 + swayOffset * 0.25 : 112 + (i * 42) + (rnd() - 0.5) * 10;
      const mh = isMain ? H * 0.96 : H * (0.45 + rnd() * 0.3);
      const cw = (isMain ? 48 : 26 + rnd() * 10) * z;
      const ch = cw * (0.58 + (hash % 3) * 0.1);
      const my = 230 - mh;
      const stalkW = cw * 0.32;
      // Cream stalk
      b += `<path d="M${mx - stalkW * 0.65} 230Q${mx - stalkW * 0.4} ${230 - mh * 0.55} ${mx - stalkW * 0.42} ${my + 4}H${mx + stalkW * 0.42}Q${mx + stalkW * 0.4} ${230 - mh * 0.55} ${mx + stalkW * 0.65} 230Z" fill="#efe6d2" stroke="#8a795d" stroke-width="1"/>`;
      if (isMain && g >= 0.55) {
        // Gill collar ring
        b += `<ellipse cx="${mx}" cy="${my + 16}" rx="${stalkW * 0.72}" ry="4" fill="#dfd2b8"/>`;
      }
      // Cap underside
      b += `<ellipse cx="${mx}" cy="${my + 2}" rx="${cw * 0.96}" ry="${ch * 0.26}" fill="${capDark}"/>`;
      // Cap dome
      b += `<path d="M${mx - cw} ${my + 2}Q${mx - cw * 0.85} ${my - ch * 1.15} ${mx} ${my - ch * 1.1}Q${mx + cw * 0.85} ${my - ch * 1.15} ${mx + cw} ${my + 2}Q${mx} ${my + ch * 0.22} ${mx - cw} ${my + 2}Z" fill="${ripe ? capColor : shiftHex(capColor, 20)}" stroke="${capDark}" stroke-width="1"/>`;
      // Cap spots or ridges
      if (hash % 2 === 0) {
        b += `<circle cx="${mx - cw * 0.35}" cy="${my - ch * 0.35}" r="${cw * 0.13}" fill="${capLight}" opacity=".85"/>`;
        b += `<circle cx="${mx + cw * 0.28}" cy="${my - ch * 0.5}" r="${cw * 0.11}" fill="${capLight}" opacity=".85"/>`;
        b += `<circle cx="${mx - cw * 0.04}" cy="${my - ch * 0.72}" r="${cw * 0.09}" fill="#fff" opacity=".75"/>`;
      } else {
        b += T(`M${mx - cw * 0.55} ${my - ch * 0.1}Q${mx - cw * 0.35} ${my - ch * 0.7} ${mx} ${my - ch * 0.95}M${mx + cw * 0.55} ${my - ch * 0.1}Q${mx + cw * 0.35} ${my - ch * 0.7} ${mx} ${my - ch * 0.95}`, 1.6, capLight);
      }
    }
    // Small moss leaves at base
    b += L(122, 229, 20 * z, -145, c, 0.48) + L(178, 229, 20 * z, -35, c2, 0.48);
  } else if (id === 'cactus') {
    const bodyCol = sick ? '#a89a56' : shiftHex('#3d8e4e', greenShift);
    const bodyDark = shiftHex(bodyCol, -28);
    const w = (16 + g * 14) * widthMult;
    const style = hash % 3; // 0: saguaro arms, 1: bunny pads, 2: ribbed barrel
    if (style === 1) {
      b += `<ellipse cx="150" cy="${228 - H * 0.36}" rx="${w * 1.1}" ry="${H * 0.36}" fill="${bodyCol}" stroke="${bodyDark}" stroke-width="1.2"/>`;
      b += `<ellipse cx="${150 - w * 0.85}" cy="${228 - H * 0.78}" rx="${w * 0.62}" ry="${H * 0.24}" transform="rotate(-20 ${150 - w * 0.85} ${228 - H * 0.78})" fill="${shiftHex(bodyCol, 12)}" stroke="${bodyDark}" stroke-width="1.2"/>`;
      b += `<ellipse cx="${150 + w * 0.85}" cy="${228 - H * 0.82}" rx="${w * 0.6}" ry="${H * 0.23}" transform="rotate(20 ${150 + w * 0.85} ${228 - H * 0.82})" fill="${shiftHex(bodyCol, 12)}" stroke="${bodyDark}" stroke-width="1.2"/>`;
    } else if (style === 2) {
      const rx = w * 1.65;
      const ry = H * 0.44;
      b += `<ellipse cx="150" cy="${230 - ry * 0.9}" rx="${rx}" ry="${ry}" fill="${bodyCol}" stroke="${bodyDark}" stroke-width="1.4"/>`;
      for (const f of [-0.55, -0.22, 0.22, 0.55]) {
        b += T(`M${150 + rx * f} ${230 - ry * 1.7}Q${150 + rx * f * 1.25} ${230 - ry * 0.9} ${150 + rx * f * 0.9} ${230 - 6}`, 1.8, bodyDark);
      }
    } else {
      b += `<rect x="${150 - w * 0.7}" y="${y(0.95)}" width="${w * 1.4}" height="${H * 0.96}" rx="${w * 0.7}" fill="${bodyCol}" stroke="${bodyDark}" stroke-width="1.2"/>`;
      b += T(`M${150 - w * 0.6} ${y(0.58)}Q${150 - w * 2.1} ${y(0.58)} ${150 - w * 2.1} ${y(0.8)}`, w * 0.85, bodyCol);
      b += T(`M${150 + w * 0.6} ${y(0.45)}Q${150 + w * 2.0} ${y(0.45)} ${150 + w * 2.0} ${y(0.68)}`, w * 0.82, bodyCol);
      b += T(`M150 ${y(0.9)}V228`, 1.8, bodyDark);
    }
    // Delicate spines
    for (let i = 0; i < 6; i++) {
      const sy = y(0.28 + i * 0.11);
      b += T(`M${150 - w * 0.5} ${sy}l-6 -3M${150 + w * 0.5} ${sy}l6 -3`, 1.1, '#fef3c7');
    }
    if (g >= 0.68) {
      b += F(150, style === 2 ? 230 - H * 0.88 : y(0.96), 13 + g * 5, accent, '#fde047', 7 + (hash % 3));
      if (style === 1 && g >= 0.85) {
        b += F(150 + w * 0.9, 228 - H * 1.0, 9, accent, '#fde047', 6);
      }
    }
  } else if (id === 'palm') {
    const lean = (hash % 2 === 0 ? 1 : -1) * (14 + (hash % 18));
    const topX = 150 + lean * g;
    const topY = y(0.86);
    b += T(`M150 230Q${150 + lean * 0.35} ${y(0.45)} ${topX} ${topY}`, 8 + g * 7, '#936a42');
    for (let s = 1; s < 6; s++) {
      const t = s / 6;
      const sx = 150 + lean * t * t * g;
      const sy = 230 - H * 0.86 * t;
      b += T(`M${sx - 6} ${sy}h12`, 1.6, '#6e4c2e');
    }
    const fronds = 6 + (hash % 3);
    for (let i = 0; i < fronds; i++) {
      const ang = -172 + (i / (fronds - 1)) * 164;
      const len = (62 + (i % 2) * 16) * z;
      b += L(topX, topY, len, ang, i % 2 ? c2 : c, 0.2);
    }
    if (g >= 0.72) {
      const fCol = ripe ? accent : '#8fbf4a';
      b += O(topX - 9, topY + 10, 8, fCol) + O(topX + 9, topY + 11, 8, fCol) + O(topX, topY + 18, 7.5, shiftHex(fCol, -18));
    }
  } else if (id === 'bonsai') {
    const trunkCol = def.tier >= 5 ? '#5b4c63' : '#6c4730';
    const lean = (hash % 2 === 0 ? 1 : -1) * 18;
    b += `<ellipse cx="150" cy="230" rx="52" ry="7" fill="#4f3322" opacity=".35"/>`;
    b += T(`M150 230C${150 - lean} ${y(0.28)} ${150 + lean * 1.4} ${y(0.48)} ${150 - lean * 0.4} ${y(0.74)}`, 9 + g * 8, trunkCol);
    b += T(`M${150 + lean * 0.5} ${y(0.44)}Q${150 + lean * 2.2} ${y(0.42)} ${150 + 48 * z * (lean > 0 ? 1 : -1)} ${y(0.56)}`, 4 + g * 4, trunkCol);
    b += T(`M${150 - lean * 0.2} ${y(0.56)}Q${150 - lean * 2.1} ${y(0.62)} ${150 - 52 * z * (lean > 0 ? 1 : -1)} ${y(0.72)}`, 3.5 + g * 3, trunkCol);
    const padColor = def.tier >= 3 ? accent : c;
    const padAlt = def.tier >= 3 ? shiftHex(accent, 26) : c2;
    const pads = [
      [150 + 52 * z * (lean > 0 ? 1 : -1), y(0.58), 32 * z, padColor],
      [150 - 54 * z * (lean > 0 ? 1 : -1), y(0.73), 34 * z, padAlt],
      [150 - lean * 0.4, y(0.86), 40 * z, padColor],
      [150 + lean * 0.7, y(0.95), 26 * z, padAlt],
    ] as const;
    for (const [px, py, pr, pf] of pads) {
      b += `<ellipse cx="${px}" cy="${py}" rx="${pr}" ry="${pr * 0.42}" fill="${pf}" stroke="#0002" stroke-width="1"/>`;
      b += `<ellipse cx="${px}" cy="${py - pr * 0.14}" rx="${pr * 0.72}" ry="${pr * 0.24}" fill="${shiftHex(pf, 22)}" opacity=".6"/>`;
    }
    if (g >= 0.7 && def.tier >= 2) {
      for (let i = 0; i < 6; i++) {
        const px = 112 + (i * 15) + (rnd() - 0.5) * 6;
        const py = y(0.68 + (i % 3) * 0.12);
        b += O(px, py, 4.5, shiftHex(accent, 45));
      }
    }
  } else if (id === 'berry') {
    // Low arched leafy shrub with hanging berry clusters
    const branches = 5 + (hash % 3);
    for (let i = 0; i < branches; i++) {
      const spread = (i - (branches - 1) / 2) * 26 * z;
      const topY = y(0.62 + ((i * 3) % 4) * 0.1);
      b += T(`M150 230Q${150 + spread * 0.55} ${y(0.45)} ${150 + spread} ${topY}`, 3, '#6b5234');
      b += V2(150 + spread * 0.75, topY + 12, 16 * z, i % 2 ? c : c2);
      b += V2(150 + spread, topY, 18 * z, i % 2 ? c2 : c);
      if (g >= 0.65) {
        const bCol = ripe ? accent : '#a3cf62';
        for (let k = 0; k < 3; k++) {
          b += O(150 + spread + (k - 1) * 7, topY + 18 + (k % 2) * 8, 5.5 + g * 2.5, bCol);
        }
      }
    }
  } else if (id === 'herb') {
    const sprigs = 7 + (hash % 4);
    for (let i = 0; i < sprigs; i++) {
      const dx = (i - (sprigs - 1) / 2) * 14 * z;
      const h = H * (0.62 + ((i * 5 + hash) % 5) * 0.1);
      const col = def.tier >= 2 && i % 3 === 0 ? accent : i % 2 ? c : c2;
      b += T(`M${150 + dx * 0.25} 230Q${150 + dx * 0.7} ${230 - h * 0.55} ${150 + dx * 1.15} ${230 - h}`, 2.4, c);
      for (const t of [0.38, 0.62, 0.85]) {
        const px = 150 + dx * (0.25 + 0.9 * t);
        const py = 230 - h * t;
        b += L(px, py, 16 * z, -145, col, 0.52) + L(px, py, 16 * z, -35, col, 0.52);
      }
      if (g >= 0.75 && i % 2 === 1) {
        b += F(150 + dx * 1.15, 230 - h, 8, def.tier >= 1 ? accent : '#fef08a', '#f59e0b', 5);
      }
    }
  } else if (id === 'bell') {
    const bells = 3 + (hash % 2);
    for (let i = 0; i < bells; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      const archX = 150 + dir * (22 + i * 16) * z;
      const topY = y(0.92 - i * 0.08);
      b += T(`M150 230Q${150 + dir * 10} ${y(0.5)} ${archX} ${topY}`, 3, '#528240');
      b += L(150 + dir * 8, y(0.35 + i * 0.05), 32 * z, dir > 0 ? -38 : -142, i % 2 ? c2 : c, 0.36);
      if (g >= 0.55) {
        const bCol = ripe ? accent : shiftHex(accent, 40);
        const bRim = shiftHex(bCol, -34);
        const bx = archX + dir * 14;
        const by = topY + 14;
        b += T(`M${archX} ${topY}Q${bx} ${topY - 2} ${bx} ${by}`, 1.8, '#5a8a44');
        b += `<path d="M${bx - 12} ${by + 20}Q${bx - 11} ${by} ${bx} ${by}Q${bx + 11} ${by} ${bx + 12} ${by + 20}Q${bx + 6} ${by + 16} ${bx} ${by + 23}Q${bx - 6} ${by + 16} ${bx - 12} ${by + 20}Z" fill="${bCol}" stroke="${bRim}" stroke-width="1"/>`;
        b += `<circle cx="${bx}" cy="${by + 22}" r="3" fill="#fde047"/>`;
      }
    }
  } else if (id === 'crystal') {
    const colMain = accent;
    const colLight = shiftHex(colMain, 68);
    const colDark = shiftHex(colMain, -40);
    const shards = 5 + (hash % 3);
    for (let i = 0; i < shards; i++) {
      const spread = (i - (shards - 1) / 2) * 18 * z;
      const shH = H * (i === Math.floor(shards / 2) ? 0.98 : 0.52 + (i % 2) * 0.25);
      const halfW = (i === Math.floor(shards / 2) ? 15 : 10) * z;
      const bx = 150 + spread * 0.55;
      const tx = 150 + spread * 1.15;
      const ty = 230 - shH;
      b += `<polygon points="${bx - halfW},230 ${tx - halfW * 0.55},${ty + shH * 0.25} ${tx},${ty} ${tx + halfW * 0.55},${ty + shH * 0.25} ${bx + halfW},230" fill="${i % 2 ? colMain : colLight}" fill-opacity=".86" stroke="${colDark}" stroke-width="1"/>`;
      b += `<polygon points="${tx},${ty} ${tx + halfW * 0.55},${ty + shH * 0.25} ${bx},230" fill="${colLight}" fill-opacity=".35"/>`;
    }
    if (g >= 0.7) {
      b += `<path d="M150 ${y(1.06)}l4 9l9 4l-9 4l-4 9l-4 -9l-9 -4l9 -4Z" fill="#fff" opacity=".88"/>`;
    }
  } else if (id === 'cachua') {
    b += T(`M163 230V${y(1.03)}`, 4, '#a87b45') + T(`M150 230Q${140 + swayOffset * 0.3} ${y(0.5)} 154 ${y(0.95)}`, 2 + g * 4);
    [0.22, 0.38, 0.54, 0.7, 0.84, 0.96].forEach((t, i) => {
      const d = i % 2 ? 1 : -1;
      const x = 149 + d * 48 * z;
      const Y = y(t) - 14 * z;
      b += T(`M149 ${y(t)}Q${149 + d * 24 * z} ${Y - 8} ${x} ${Y}`, 2);
      for (const [k, a] of [[0.45, -60], [0.45, 60], [0.75, -50], [0.75, 50], [1, 0]]) {
        b += L(149 + (x - 149) * k, y(t) + (Y - y(t)) * k - 3, 19 * z, (d > 0 ? 0 : 180) + a, k > 0.6 ? c2 : c, 0.4);
      }
      if (g >= 0.55 && i > 0 && i < 5) {
        const X = 149 + d * 22 * z;
        const q = y(t) + 2;
        if (g < 0.72) b += F(X, q + 6, 6, '#f4d03f', '#d4a017');
        else {
          b +=
            T(`M${X - d * 8} ${q - 8}Q${X} ${q - 6} ${X} ${q + 12}`, 1.5) +
            [[-7, 11], [7, 13], [0, 23]]
              .map(([u, v]) => O(X + u, q + v, 4 + g * 5, ripe ? '#d9382b' : v > 20 ? '#d98a2b' : '#8fbf4a') + F(X + u, q + v - 4 - g * 4, 4, c, c, 4))
              .join('');
        }
      }
    });
  } else if (id === 'huongduong') {
    b += T(`M150 230Q${143 + swayOffset * 0.4} ${y(0.5)} ${151 + swayOffset * 0.3} ${y(0.96)}`, 3 + g * 6, '#5c8c3a');
    [0.2, 0.34, 0.48, 0.62, 0.76].forEach((t, i) => {
      b += L(148 + swayOffset * t * 0.25, y(t), 52 * z, i % 2 ? -15 : 195, i % 2 ? c2 : c, 0.55);
    });
    if (g >= 0.75) {
      const Y = y(1);
      const hx = 151 + swayOffset * 0.3;
      b += F(hx, Y, 24 + g * 16, '#f7b500', '#5a3718', Math.max(12, 18 + petalBonus)) + F(hx, Y, 20 + g * 10, '#ffd02e', '#5a3718', 14) + O(hx, Y, 9 + g * 8, '#5a3718');
    } else if (g >= 0.5) {
      b += F(151 + swayOffset * 0.3, y(0.98), 18, c2, c, 9);
    }
  } else if (id === 'raumuong') {
    const cnt = isBasePlant ? 9 : 7 + (hash % 4);
    for (let i = 0; i < cnt; i++) {
      const x = 110 + (i / (cnt - 1)) * 80;
      const X = x + (i - (cnt - 1) / 2) * 9 * g;
      const h = H * (0.7 + ((i * 5 + hash) % 7) / 14);
      b += T(`M${x} 230Q${x} ${230 - h * 0.6} ${X} ${230 - h}`, 2.5, '#7cb35c');
      for (const t of [0.45, 0.7, 1]) {
        b += L(x + (X - x) * t * t, 230 - h * t, 30 * z, t === 1 ? -90 + (i - 4) * 8 : ((i + t * 10) | 0) % 2 ? -35 : -145, t > 0.6 ? c2 : c, 0.22);
      }
    }
  } else if (id === 'hoahong') {
    b += T(`M150 230Q${146 + swayOffset * 0.2} ${y(0.5)} 150 ${y(0.9)}`, 3 + g * 3, '#6b6a35');
    [[-52, 0.72], [46, 0.84], [-24, 1], [14, 0.52]].forEach(([u, t], i) => {
      const x = 150 + u * z;
      const Y = y(t);
      const B = y(t * 0.45);
      b += T(`M149 ${B}Q${x} ${B - 10} ${x} ${Y}`, 2.5, '#55753a') + `<path d="M149 ${B}l-7 -2 6 -5" fill="#8a5a3a"/>`;
      for (const [k, a] of [[0.35, 200], [0.4, -20], [0.7, 165], [0.75, 15]]) {
        b += L(150 + (x - 150) * k, B + (Y - B) * k, 20 * z, a, k > 0.5 ? c2 : c, 0.45);
      }
      if (g >= 0.8 && i < 3) {
        b += O(x, Y, 13 + (isBasePlant ? 0 : (hash % 3)), '#c4163f') + T(`M${x - 11} ${Y - 2}q3 12 13 10q10 -2 9 -12M${x - 7} ${Y - 5}q1 10 9 8q7 -2 5 -8M${x - 2} ${Y - 5}q-2 6 4 5q4 -3 0 -6`, 1.8, '#ff8aa5');
      } else if (g >= 0.55) {
        b += L(x, Y + 2, 13, -90, '#c81e4a', 0.6);
      }
    });
  } else if (id === 'ot') {
    b += T(`M150 230V${y(0.5)}`, 3 + g * 3, '#5d7d3a');
    [-55, -30, 0, 32, 56].forEach((u) => {
      const x = 150 + u * z;
      const Y = y(0.9 - Math.abs(u) / 250);
      b += T(`M150 ${y(0.4)}Q${150 + u * 0.4} ${y(0.65)} ${x} ${Y}`, 2);
      for (const a of [-160, -100, -40, 25, 155]) b += L(x, Y, 22 * z, a, a > -90 ? c2 : c);
      if (g >= 0.72) {
        const q = Y + 8;
        b += T(`M${x} ${Y}v9`, 2) + `<path d="M${x - 5} ${q}q11 -4 10 5q0 19 -10 27q4 -17 0 -32" fill="${ripe ? '#d62f22' : '#6fae3b'}"/>`;
      } else if (g >= 0.55) {
        b += F(x, Y + 9, 6, '#fff', '#d9d36a');
      }
    });
  } else if (id === 'dualeo') {
    b += T('M105 230V35M195 230V35M105 60H195M105 110H195M105 160H195', 3, '#a87b45');
    const pts = [...Array(7)].map((_, i) => [150 + (i % 2 ? 30 : -30), y((i + 1) / 7)]);
    b += T('M150 230' + pts.map(([x, Y]) => `S${x} ${Y + H / 10} ${x} ${Y}`).join(''), 3);
    pts.forEach(([x, Y], i) => {
      b += V2(x + (i % 2 ? 9 : -9), Y, 14 * z, i % 2 ? c2 : c);
      if (i > 0 && i < 5) {
        const X = x + (i % 2 ? -20 : 20);
        if (g >= 0.72) {
          b += T(`M${x} ${Y}L${X} ${Y + 6}`, 2) + T(`M${X} ${Y + 12}q6 14 0 ${12 + g * 14}`, 11, '#2e6b2f') + T(`M${X} ${Y + 14}q4 12 0 ${10 + g * 12}`, 2, '#9cc46a');
        } else if (g >= 0.5) {
          b += F(X, Y + 5, 8, '#f4d03f', '#d4a017');
        }
      }
    });
  } else if (id === 'dautay') {
    for (let i = 0; i < 9; i++) {
      const x = 150 + (i - 4) * 15 * z;
      const Y = 228 - (38 + (i % 3) * 16) * z;
      b += T(`M150 230Q${x} ${Y} ${x} ${Y}`, 2, c2);
      for (const a of [-170, -90, -10]) b += L(x, Y, 21 * z, a, i % 2 ? c : c2, 0.55);
    }
    if (g >= 0.6) {
      [-68, -36, 40, 70].forEach((u, i) => {
        const x = 150 + u;
        const Y = 238 + (i % 2) * 13;
        front +=
          T(`M${150 + u * 0.2} 226Q${x} 195 ${x} ${Y}`, 1.5, c2) +
          (g < 0.75
            ? F(x, Y, 8, '#fff', '#f4d03f')
            : `<path d="M${x - 9} ${Y}q9 -7 18 0q0 12 -9 20q-9 -8 -9 -20" fill="${ripe ? '#d92d3a' : '#b9cf6a'}"/><path d="M${x - 4} ${Y + 5}h1M${x + 4} ${Y + 6}h1M${x} ${Y + 11}h1" stroke="#ffe48a" stroke-width="2" stroke-linecap="round"/>` + F(x, Y - 2, 8, c, c));
      });
    }
  } else if (id === 'carot') {
    [-48, -30, -12, 8, 28, 46].forEach((u, i) => {
      const x = 150 + u * z;
      const Y = y(1 - (i % 3) * 0.12);
      b += T(`M150 230Q${150 + u * 0.2} ${y(0.6)} ${x} ${Y}`, 2, c2);
      for (const t of [0.45, 0.65, 0.85, 1]) {
        const X = 150 + (x - 150) * t;
        const q = 230 + (Y - 230) * t;
        b += L(X, q, 16 * z, -150, c, 0.18) + L(X, q, 16 * z, -30, c2, 0.18) + L(X, q, 14 * z, -90, c, 0.18);
      }
    });
    if (g >= 0.5) {
      const w = 7 + g * 12;
      front = `<rect x="112" y="238" width="76" height="56" rx="10" fill="#6e4a33"/><path d="M${150 - w} 232q${w} -9 ${2 * w} 0Q${150 + w * 0.6} ${240 + g * 30} 150 ${245 + g * 45}Q${150 - w * 0.6} ${240 + g * 30} ${150 - w} 232" fill="#ee7b22"/>` + T(`M${150 - w * 0.6} 246h${w * 0.6}M${150 + w * 0.1} 260h${w * 0.4}`, 1.5, '#b85a12');
    }
  } else if (id === 'xalach') {
    [[-80, 62], [80, 62], [-55, 72], [55, 72], [-30, 80], [30, 80], [-10, 66], [12, 60], [0, 44]].forEach(([a, l], i) => {
      const n = l * z * 1.15;
      const w = n * 0.34;
      b += `<g transform="translate(150 231) rotate(${a})"><path d="M0 0C${-w} ${-n * 0.3} ${-w * 1.5} ${-n * 0.7} ${-w} ${-n * 0.85}q${w * 0.2} ${-n * 0.2} ${w * 0.6} ${-n * 0.08}q${w * 0.4} ${-n * 0.2} ${w * 0.8} 0q${w * 0.5} ${-n * 0.1} ${w * 0.6} ${n * 0.1}C${w * 1.5} ${-n * 0.6} ${w} ${-n * 0.3} 0 0" fill="${i > 5 ? '#a6d46a' : i % 2 ? '#7fbd4c' : '#68a83f'}"/>${T(`M0 0V${-n * 0.8}`, 1.5, '#d8efb4')}</g>`;
    });
  } else if (id === 'bido' || id === 'duahau') {
    const W = id === 'duahau';
    b += T(`M150 228Q120 ${228 - 50 * z} 90 222Q62 232 ${70 - 20 * g} 272M150 228Q190 ${228 - 60 * z} 214 222Q240 232 ${230 + 20 * g} 268`, 3);
    [[108, 204], [150, 196], [190, 202], [80, 222], [222, 222], [62, 255], [240, 250]].forEach(([x, Y], i) => {
      if (i < 2 + g * 5) b += T(`M${x} ${Y + 18}V${Y}`, 2) + V2(x, Y, 17 * z, i % 2 ? c2 : c);
    });
    if (g >= 0.75) {
      const r = 14 + g * 18;
      front = W
        ? `<ellipse cx="225" cy="${296 - r}" rx="${r * 1.25}" ry="${r}" fill="${ripe ? '#2f7d3a' : '#86b85a'}"/>` + T(`M225 ${297 - 2 * r}q-16 ${r} 0 ${2 * r - 2}M${225 - r * 0.7} ${299 - 2 * r}q-14 ${r} 0 ${2 * r - 8}M${225 + r * 0.7} ${299 - 2 * r}q14 ${r} 0 ${2 * r - 8}`, 3, '#174d24')
        : [-0.6, 0.6, 0].map((u) => `<ellipse cx="${225 + u * r}" cy="${296 - r}" rx="${r * 0.7}" ry="${r}" fill="${ripe ? '#e87b1e' : '#8fae45'}" stroke="#a9550f"/>`).join('') + T(`M225 ${296 - 2 * r}q0 -9 8 -11`, 5, '#5d7d3a');
    } else if (g >= 0.55) {
      b += F(208, 212, 13, '#f7c928', '#e08a00');
    }
  } else if (id === 'khoaitay' || id === 'cucai') {
    const K = id === 'khoaitay';
    for (let i = 0; i < 7; i++) {
      const x = 150 + (i - 3) * 17 * z;
      const Y = y(0.6 + (i % 3) * 0.2);
      b += T(`M150 230Q${x} ${y(0.4)} ${x} ${Y}`, 2, K ? c : '#b0476a');
      for (const a of K ? [-170, -90, -10] : [-90]) b += L(x, Y + (K ? 0 : 8), (K ? 20 : 38) * z, a, i % 2 ? c : c2, K ? 0.5 : 0.42);
    }
    if (K && g >= 0.6 && g < 0.85) b += F(150, y(1), 10, '#eee6ff', '#f4c430');
    if (g >= 0.5) {
      front =
        '<rect x="105" y="240" width="90" height="52" rx="10" fill="#6e4a33"/>' +
        (K
          ? [[128, 260, 13], [158, 273, 15], [172, 254, 10]].map(([x, Y, r]) => `<ellipse cx="${x}" cy="${Y}" rx="${r * (0.4 + g * 0.7)}" ry="${r * g * 0.8}" fill="#d9ae6a"/>`).join('')
          : O(150, 258, 6 + g * 13, '#d6294f') + T(`M150 ${264 + g * 13}q3 9 -3 15`, 2, '#f3d5dc'));
    }
  } else if (id === 'hanh') {
    for (let i = 0; i < 11; i++) {
      const x = 115 + i * 7;
      const h = H * (1 + ((i * 3) % 5) / 6) * 1.3;
      b += T(`M${x} 228Q${x} ${228 - h * 0.6} ${x + (i - 5) * 5 * g} ${228 - h}`, 4, i % 2 ? c : c2) + T(`M${x} 228v${-6 - g * 12}`, 5, '#eef3d8');
    }
  } else if (id === 'bapcai') {
    for (const [a, l] of [[-165, 85], [-15, 85], [-130, 80], [-50, 80], [-105, 60], [-75, 60]]) {
      b += L(150, 229, l * z, a, a < -90 ? '#4f8f6a' : '#67a67c', 0.6);
    }
    if (g >= 0.55) {
      const r = 12 + g * 28;
      b += O(150, 228 - r * 0.8, r, '#a8d58a') + T(`M${150 - r * 0.9} ${228 - r}q${r * 0.6} ${r * 0.9} ${r} ${r * 0.5}M${150 + r * 0.9} ${230 - r}q${-r * 0.4} ${r * 0.7} ${-r * 1.2} ${r * 0.5}`, 2, '#6fa862');
    }
    b += L(150, 230, 58 * z, -160, '#5c9c70', 0.6) + L(150, 230, 58 * z, -20, '#5c9c70', 0.6);
  } else if (id === 'catim') {
    b += T(`M150 230V${y(0.8)}`, 3 + g * 3, '#5d5a4a');
    [-48, -24, 6, 30, 52].forEach((u, i) => {
      const x = 150 + u * z;
      const Y = y(0.95 - (i % 2) * 0.25);
      b += T(`M150 ${y(0.35)}Q${150 + u * 0.3} ${Y} ${x} ${Y}`, 2);
      for (const a of [-150, -75, 0]) b += L(x, Y, 29 * z, a, i % 2 ? c2 : c, 0.5);
      if (g >= 0.72 && i !== 2) {
        b += `<path d="M${x - 4} ${Y + 8}q9 -3 9 5q12 30 -3 32q-15 1 -6 -37" fill="${ripe ? '#5b2a78' : '#9b79ad'}"/>` + F(x, Y + 10, 8, '#4f7a3a', '#4f7a3a');
      } else if (g >= 0.55 && i !== 2) {
        b += F(x, Y + 9, 8, '#b98ad6', '#f4d03f');
      }
    });
  } else if (id === 'dauque') {
    b += T('M110 230L150 30L190 230M150 230V30', 3, '#a87b45');
    for (let i = 0; i < 8; i++) {
      const Y = y((i + 1) / 8);
      const x = 150 + (i % 2 ? 22 : -22) * (1 - i / 14);
      b += T(`M150 ${Y + 20}Q${x + (x - 150)} ${Y + 12} 150 ${Y}`, 2);
      for (const a of [-150, -30, 90]) b += L(x, Y + 8, 14 * z, a, i % 2 ? c2 : c, 0.55);
      if (i > 0 && i < 6) {
        if (g >= 0.72) b += T(`M${x} ${Y + 10}q7 14 2 ${18 + g * 14}M${x + 5} ${Y + 10}q9 12 7 ${14 + g * 12}`, 4, ripe ? '#5fae33' : '#9ccc6a');
        else if (g >= 0.55) b += F(x, Y + 14, 6, '#fff', '#e8d44d');
      }
    }
  } else if (id === 'cuc' || id === 'tulip') {
    const U = id === 'tulip';
    const stems = U ? [-40, 0, 40] : isBasePlant ? [-55, -34, -12, 12, 34, 55] : [-52, -26, 0, 26, 52].slice(0, 3 + (hash % 3));
    stems.forEach((u, i) => {
      const x = 150 + u * z;
      const Y = y((U ? 1.3 : 1.2) - (i % 3) * 0.15);
      b += T(`M${150 + u * 0.4} 230Q${150 + u * 0.4} ${y(0.5)} ${x} ${Y}`, U ? 4 : 2, c2);
      if (U) b += L(150 + u * 0.4, 229, 65 * z, i % 2 ? -68 : -112, c, 0.24);
      else b += L(150 + u * 0.4, 226, 30 * z, i % 2 ? -40 : -140, c, 0.2);
      if (g >= 0.75) {
        const col = ['#e5484d', '#f5b301', '#c453b8'][i % 3];
        b += U
          ? `<path d="M${x - 14} ${Y - 24}l8 9l6 -13l6 13l8 -9q6 30 -14 30q-20 0 -14 -30" fill="${ripe ? col : '#a8c66c'}"/>`
          : F(x, Y, ripe ? 17 : 11, '#fff', '#f4c20d', Math.max(8, 13 + petalBonus));
      } else if (g >= 0.5) {
        b += O(x, Y, 5, c);
      }
    });
  } else if (id === 'tree') {
    const C = vColor.replace('*', '');
    const bl = vColor[0] === '*';
    const canopyStyle = isBasePlant ? 0 : hash % 3;
    b += T(`M150 230Q${145 + swayOffset * 0.4} ${y(0.3)} 150 ${y(0.6)}`, 5 + g * 10, '#7a4a28') + T(`M149 ${y(0.4)}L${150 - 40 * z} ${y(0.7)}M150 ${y(0.48)}L${150 + 42 * z} ${y(0.72)}`, 2 + g * 4, '#7a4a28');
    if (canopyStyle === 1) {
      // Tiered pine/pagoda canopy
      for (const [ty, rw] of [[0.66, 62], [0.82, 48], [0.98, 32]]) {
        b += `<polygon points="${150 - rw * z},${y(ty - 0.08)} 150,${y(ty + 0.14)} ${150 + rw * z},${y(ty - 0.08)}" fill="${ty === 0.82 ? c2 : c}" stroke="#1f5a2a55"/>`;
      }
    } else if (canopyStyle === 2) {
      // Sweeping dome canopy
      b += `<ellipse cx="150" cy="${y(0.8)}" rx="${64 * z}" ry="${40 * z}" fill="${c}" stroke="#1f5a2a55"/>`;
      b += `<ellipse cx="144" cy="${y(0.88)}" rx="${44 * z}" ry="${26 * z}" fill="${c2}" opacity=".85"/>`;
    } else {
      [[-46, 0.64], [46, 0.66], [-24, 0.84], [26, 0.86], [0, 0.72], [0, 0.98], [-52, 0.8], [52, 0.82]].forEach(([u, t], i) => {
        b += V2(150 + u * z, y(t), 21 * z, i % 2 ? c2 : c);
      });
    }
    if (g >= 0.6) {
      [[-48, 0.66], [38, 0.62], [-18, 0.82], [28, 0.9], [4, 0.68], [-4, 0.98], [-40, 0.9], [54, 0.8]].forEach(([u, t]) => {
        const x = 150 + u * z;
        const Y = y(t) + 5;
        b += bl
          ? F(x, Y, 10, C, '#b5523b', Math.max(5, 5 + (hash % 2))) + F(x + 13, Y - 11, 7, C, '#b5523b', 5)
          : g < 0.75
            ? F(x, Y, 6, '#fff', '#f4c430')
            : T(`M${x} ${Y - 9}v5`, 1.5, '#5a7a30') + O(x, Y, 8, ripe ? C : '#8fbf4a');
      });
    }
  } else if (id === 'spike') {
    const stalks = isBasePlant ? 9 : 6 + (hash % 5);
    for (let i = 0; i < stalks; i++) {
      const x = 150 + (i - (stalks - 1) / 2) * 14 * z;
      const Y = y(0.8 + ((i * 3) % 4) * 0.09);
      b += T(`M150 230Q${150 + (i - 4) * 4} ${y(0.5)} ${x} ${Y}`, 2, '#7a9a6a') + L(150 + (i - 4) * 5, 228, 26 * z, -90 + (i - 4) * 16, '#8fae84', 0.15);
      if (g >= 0.6) {
        for (let k = 0; k < 6; k++) b += O(x + (k % 2 ? 3 : -3), Y + k * 6, 4.5 - k * 0.2, vColor);
      }
    }
  } else if (id === 'lotus') {
    front = '<ellipse cx="150" cy="226" rx="64" ry="7" fill="#4aa6cf"/>';
    for (const [x, h, r] of [[112, 0.35, 24], [190, 0.5, 26], [135, 0.7, 22], [168, 0.15, 18]]) {
      front += T(`M${x} 227V${y(h)}`, 2.5, '#4f8a4a') + `<ellipse cx="${x}" cy="${y(h)}" rx="${r * z}" ry="${r * z * 0.4}" fill="url(#${l1})"/>`;
    }
    if (g >= 0.55) {
      const Y = y(1.05);
      front += T(`M152 226V${Y}`, 3, '#4f8a4a');
      if (g >= 0.75) {
        const layers = hash % 2 === 0 ? [-170, -10, -145, -35, -118, -62, -90] : [-175, -5, -152, -28, -128, -52, -106, -74, -90];
        for (const a of layers) front += L(152, Y + 8, 34, a, vColor, 0.45);
      }
      front += g >= 0.75 ? O(152, Y + 4, 6, '#f7d548') : L(152, Y + 4, 22, -90, vColor, 0.6);
    }
  } else if (id === 'dua') {
    for (const a of [-175, -5, -155, -25, -132, -48, -112, -68]) {
      b += L(150, 229, (a < -150 || a > -30 ? 95 : 78) * z, a, a % 2 ? c : c2, 0.13);
    }
    if (g >= 0.65) {
      const Y = y(0.72);
      const r = 12 + g * 10;
      b +=
        T(`M150 228V${Y}`, 7, '#6e9c3c') +
        `<ellipse cx="150" cy="${Y - r}" rx="${r}" ry="${r * 1.4}" fill="${ripe ? vColor : '#9ab548'}"/>` +
        T(`M${150 - r} ${Y - r}l${r * 1.6} ${-r}M${150 - r * 0.9} ${Y - r * 0.3}l${r * 1.8} ${-r * 1.1}M${150 + r} ${Y - r}l${-r * 1.6} ${-r}M${150 + r * 0.9} ${Y - r * 0.3}l${-r * 1.8} ${-r * 1.1}`, 1, '#8a5a10');
      for (const a of [-130, -110, -90, -70, -50]) b += L(150, Y - r * 2.3, 26, a, c, 0.18);
    }
  } else if (id === 'chuoi') {
    b += T(`M150 230V${y(0.65)}`, 8 + g * 10, '#8aa84a');
    [[-160, 0], [-20, 0], [-128, 0.1], [-52, 0.1], [-90, 0.15]].forEach(([a, d], i) => {
      b += L(150, y(0.62 + d), 88 * z, a, i % 2 ? c2 : c, 0.3);
    });
    if (g >= 0.75) {
      b += T(`M150 ${y(0.6)}q34 -6 34 34`, 4, '#6e8a3a');
      for (let i = 0; i < 9; i++) {
        const x = 175 + (i % 3) * 9;
        const Y = y(0.6) + 14 + ((i / 3) | 0) * 13;
        b += T(`M${x} ${Y}q10 5 5 17`, 6, ripe ? vColor : '#9ab548');
      }
    }
  } else if (id === 'long') {
    b += T(`M150 230V${y(0.85)}`, 9, '#8a6a4a');
    [[-62, 0.45], [58, 0.55], [-40, 0.2], [45, 0.2]].forEach(([u, t], i) => {
      const x = 150 + u * z;
      const Y = y(t);
      b += T(`M150 ${y(0.85)}Q${150 + u * 0.9 * z} ${y(1.15)} ${x} ${Y}`, 4 + g * 6, i % 2 ? '#4f9a45' : '#3d8a3a');
      if (g >= 0.75) {
        b += O(x, Y + 9, 12, ripe ? vColor : '#9ab548') + L(x, Y + 9, 19, -45, '#7cbf4a', 0.25) + L(x, Y + 9, 19, -135, '#7cbf4a', 0.25) + L(x, Y + 12, 17, 90, '#7cbf4a', 0.25);
      }
    });
  } else if (id === 'lan') {
    for (const [a, l] of [[-170, 70], [-10, 70], [-140, 55], [-40, 55]]) {
      b += L(150, 228, l * z, a, '#3f8a46', 0.5);
    }
    b += T(`M150 228Q140 ${y(1.25)} ${150 + 70 * z} ${y(0.85)}`, 2.5, '#6a7a3a');
    if (g >= 0.6) {
      [[142, 1], [165, 1.08], [188, 1.05], [207, 0.94], [218, 0.78]].forEach(([x, t], i) => {
        if (g >= 0.75 || i < 2) b += F(x, y(t) + 6, 15, vColor, '#ffd23f', Math.max(5, 5 + (hash % 2)));
      });
    }
  } else {
    // Corn (bap)
    b += T(`M150 230V${y(0.92)}`, 4 + g * 5, '#6e9c3c');
    [0.12, 0.27, 0.42, 0.57, 0.72, 0.86].forEach((t, i) => {
      const d = i % 2 ? 1 : -1;
      const Y = y(t);
      b += `<path d="M150 ${Y}q${d * 38 * z} ${-48 * z} ${d * 78 * z} ${8 * z}q${-d * 36 * z} ${-34 * z} ${-d * 78 * z} ${6 * z}" fill="${i % 2 ? c2 : c}"/>`;
    });
    if (g >= 0.65) {
      for (const [t, d] of [[0.45, 1], [0.6, -1]]) {
        const x = 150 + d * 8;
        const Y = y(t);
        b += `<g transform="rotate(${d * 22} ${x} ${Y})"><ellipse cx="${x + d * 4}" cy="${Y - 20}" rx="${5 + g * 6}" ry="${14 + g * 14}" fill="${ripe ? '#f2c230' : '#b9d36a'}"/>${T(`M${x + d * 4} ${Y - 44}v40M${x + d * 4 - 5} ${Y - 40}v36M${x + d * 4 + 5} ${Y - 40}v36`, 1, '#c99714')}${L(x, Y + 6, 46, -90 - d * 12, '#8db54a', 0.24)}${T(`M${x + d * 4} ${Y - 47}q${d * 6} -10 ${d * 12} -6`, 2, '#a8603a')}</g>`;
      }
    }
    if (g >= 0.75) {
      for (const a of [-40, -18, 0, 18, 40]) {
        b += T(`M150 ${y(0.92)}q${a * 0.3} -14 ${a * 0.7} ${-24 + Math.abs(a) * 0.2}`, 2.5, '#d8b45a');
      }
    }
  }

  // Tier 5-6 decorative sparkles hovering around the mature crown
  if (def.tier >= 5 && g >= 0.72) {
    const spCol = def.tier === 6 ? '#bae6fd' : '#fde68a';
    b += `<circle cx="96" cy="${y(0.86)}" r="3.2" fill="${spCol}" opacity=".9"/>`;
    b += `<circle cx="206" cy="${y(0.78)}" r="2.6" fill="${spCol}" opacity=".8"/>`;
    b += `<circle cx="150" cy="${Math.max(18, y(1.12))}" r="3.6" fill="#fff" opacity=".85"/>`;
  }

  const plantGroup = mirrorFlip ? `<g transform="translate(300 0) scale(-1 1)">${b}</g>` : b;
  const frontGroup = mirrorFlip && front ? `<g transform="translate(300 0) scale(-1 1)">${front}</g>` : front;

  const soilDark = watered ? '#3d2518' : '#7b5336';
  const soilMid = watered ? '#533322' : '#966847';
  const soilLight = watered ? '#69412b' : '#b2825d';
  const grass = sick ? '#9b8d47' : '#5e9e42';
  const soilBed = `<ellipse cx="150" cy="285" rx="116" ry="15" fill="#2b1b11" opacity=".28"/>
    <path d="M30 264Q34 240 82 232Q150 220 218 232Q266 240 270 264L260 284Q248 294 218 294H82Q52 294 40 284Z" fill="${soilMid}"/>
    <path d="M40 258Q82 238 150 232Q218 238 260 258Q240 246 150 244Q60 246 40 258Z" fill="${soilLight}" opacity=".55"/>
    <path d="M42 269Q95 280 150 278Q205 280 258 269L254 282Q205 292 150 291Q95 292 46 282Z" fill="${soilDark}"/>
    <ellipse cx="150" cy="233" rx="68" ry="8" fill="${soilDark}"/>
    <ellipse cx="150" cy="231" rx="46" ry="4.5" fill="${watered ? '#29170f' : '#a47551'}" opacity=".75"/>
    <circle cx="88" cy="259" r="3" fill="${soilDark}" opacity=".65"/>
    <circle cx="118" cy="268" r="2.2" fill="${soilLight}" opacity=".6"/>
    <circle cx="192" cy="264" r="3.4" fill="${soilDark}" opacity=".6"/>
    <circle cx="222" cy="254" r="2" fill="#d9c6a8" opacity=".65"/>
    <circle cx="72" cy="249" r="2.5" fill="#c9b495" opacity=".6"/>
    <path d="M48 258q-6 -12 -14 -16M51 256q-1 -14 -4 -21M54 257q5 -11 10 -15M244 257q-5 -11 -10 -15M247 256q1 -14 4 -21M250 258q6 -12 14 -16" stroke="${grass}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;

  let body = `${defs}${plantGroup}${soilBed}${frontGroup}`;

  if (def.variantSwaps) {
    for (const [fromColor, toColor] of def.variantSwaps) {
      if (toColor) body = body.split(fromColor).join(toColor);
    }
  }

  return body;
}
