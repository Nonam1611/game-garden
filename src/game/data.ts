import type {
  MaterialKey,
  PlantDef,
  ResourceKey,
  ShopItem,
  TierDef,
  TraitDef,
  WeatherKey,
} from './types';

export const TIERS: TierDef[] = [
  {
    index: 0,
    name: 'Thường',
    color: '#6e7681',
    bgSoft: 'rgba(110, 118, 129, 0.14)',
    rate: 45,
    basePrice: 14,
    sellBonusDrop: 4,
    recycleEssence: 3,
  },
  {
    index: 1,
    name: 'Tốt',
    color: '#2e8b46',
    bgSoft: 'rgba(46, 139, 70, 0.14)',
    rate: 28,
    basePrice: 26,
    sellBonusDrop: 8,
    recycleEssence: 6,
  },
  {
    index: 2,
    name: 'Hiếm',
    color: '#2570c4',
    bgSoft: 'rgba(37, 112, 196, 0.14)',
    rate: 17,
    basePrice: 52,
    sellBonusDrop: 14,
    recycleEssence: 14,
  },
  {
    index: 3,
    name: 'Sử thi',
    color: '#7e42c9',
    bgSoft: 'rgba(126, 66, 201, 0.14)',
    rate: 7,
    basePrice: 115,
    sellBonusDrop: 24,
    recycleEssence: 30,
  },
  {
    index: 4,
    name: 'Huyền thoại',
    color: '#c98008',
    bgSoft: 'rgba(201, 128, 8, 0.16)',
    rate: 2.5,
    basePrice: 280,
    sellBonusDrop: 45,
    recycleEssence: 65,
  },
  {
    index: 5,
    name: 'Thần thoại',
    color: '#d42a4b',
    bgSoft: 'rgba(212, 42, 75, 0.16)',
    rate: 0.5,
    basePrice: 780,
    sellBonusDrop: 85,
    recycleEssence: 150,
  },
];

export const MATERIALS: Record<MaterialKey, { name: string; nutrient: string; short: string; color: string }> = {
  co: { name: 'Cỏ vụn', nutrient: 'Đạm (N)', short: 'N', color: '#4d9a32' },
  xuong: { name: 'Bột xương', nutrient: 'Lân (P)', short: 'P', color: '#b5996e' },
  chuoi: { name: 'Vỏ chuối', nutrient: 'Kali (K)', short: 'K', color: '#d49d11' },
};

export const MATERIAL_KEYS: MaterialKey[] = ['co', 'xuong', 'chuoi'];

export const RESOURCE_NAMES: Record<ResourceKey, string> = {
  coin: 'xu',
  tk: 'vé quay',
  water: 'giọt nước',
  essence: 'tinh chất',
  universal: 'phân vạn năng',
  boost: 'thuốc tăng tốc',
  co: 'cỏ vụn',
  xuong: 'bột xương',
  chuoi: 'vỏ chuối',
};

export const TRAITS: TraitDef[] = [
  {
    index: 0,
    name: 'Lớn nhanh',
    geneType: 'trội',
    code: 'G',
    effectPerLevel: 'tốc độ lớn +10%',
    summary: 'Thân vươn khỏe, rút ngắn thời gian đến ngày thu hoạch.',
    bonusPercent: 10,
  },
  {
    index: 1,
    name: 'Chịu hạn',
    geneType: 'lặn',
    code: 'd',
    effectPerLevel: 'đất khô chậm hơn 10%',
    summary: 'Rễ giữ ẩm sâu, ít mất nước hơn khi trời nắng gắt.',
    bonusPercent: 10,
  },
  {
    index: 2,
    name: 'Sai quả',
    geneType: 'trội',
    code: 'Y',
    effectPerLevel: 'giá bán +18% & thêm sản lượng',
    summary: 'Quả mọng hoa nở đều, bán được giá cao hơn ở Chợ quê.',
    bonusPercent: 18,
  },
  {
    index: 3,
    name: 'Kháng bệnh',
    geneType: 'lặn',
    code: 'r',
    effectPerLevel: 'giảm mất sức khỏe 12%',
    summary: 'Sức đề kháng dẻo dai, tăng nhẹ cơ hội rớt vé khi thu hoạch.',
    bonusPercent: 12,
  },
];

export const WEATHER_INFO: Record<
  WeatherKey,
  { name: string; dryMult: number; desc: string }
> = {
  nang: { name: 'Nắng đẹp', dryMult: 1, desc: 'Thời tiết lý tưởng cho cây quang hợp.' },
  may: { name: 'Nhiều mây', dryMult: 0.7, desc: 'Đất bốc hơi chậm, đỡ tốn nước tưới.' },
  mua: { name: 'Trời mưa', dryMult: 0, desc: 'Nước mưa tự làm ẩm đất mỗi giờ.' },
  gat: { name: 'Nắng gắt', dryMult: 1.7, desc: 'Đất khô nhanh, hãy kiểm tra tưới nước.' },
};

// Base 20 plants from the original prototype
const BASE_PLANTS: Record<
  string,
  { n: string; e: string; days: number; water: number; mix: Record<MaterialKey, number>; tip: string }
> = {
  cachua: { n: 'Cà chua', e: '🍅', days: 12, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Tưới vào gốc, tránh làm ướt lá. Cần nhiều kali để đậu quả ngọt.' },
  huongduong: { n: 'Hướng dương', e: '🌻', days: 10, water: 2, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Ưa nắng cả ngày. Cần thêm lân để bộ rễ khỏe và hoa to.' },
  raumuong: { n: 'Rau muống', e: '🥬', days: 6, water: 3, mix: { co: 3, xuong: 1, chuoi: 0 }, tip: 'Rất thích ẩm. Bón giàu đạm để thân lá xanh non.' },
  hoahong: { n: 'Hoa hồng', e: '🌹', days: 14, water: 1, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Đất thoát nước tốt, không để úng. Cần lân để ra nụ.' },
  ot: { n: 'Ớt', e: '🌶️', days: 12, water: 1, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Chịu hạn khá, sợ úng. Kali giúp quả chắc và cay.' },
  dualeo: { n: 'Dưa leo', e: '🥒', days: 9, water: 3, mix: { co: 2, xuong: 0, chuoi: 2 }, tip: 'Cần làm giàn cho dây leo và giữ đất luôn ẩm.' },
  dautay: { n: 'Dâu tây', e: '🍓', days: 13, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Thích mát. Đừng để quả chạm đất ẩm kẻo thối.' },
  carot: { n: 'Cà rốt', e: '🥕', days: 11, water: 1, mix: { co: 0, xuong: 2, chuoi: 2 }, tip: 'Cần đất tơi xốp. Thừa đạm thì tốt lá mà củ nhỏ.' },
  xalach: { n: 'Xà lách', e: '🥗', days: 7, water: 2, mix: { co: 3, xuong: 0, chuoi: 1 }, tip: 'Ưa mát, tránh nắng gắt. Ăn lá nên cần đạm.' },
  bap: { n: 'Bắp', e: '🌽', days: 14, water: 2, mix: { co: 2, xuong: 1, chuoi: 1 }, tip: 'Cây phàm ăn, cần nhiều đạm lúc vươn thân. Nên trồng theo cụm để dễ thụ phấn.' },
  bido: { n: 'Bí đỏ', e: '🎃', days: 15, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Dây bò lan, cần chỗ rộng và nhiều kali.' },
  duahau: { n: 'Dưa hấu', e: '🍉', days: 15, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Ưa nắng. Giảm nước khi quả gần chín để ngọt hơn.' },
  khoaitay: { n: 'Khoai tây', e: '🥔', days: 13, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Củ lớn dưới đất, cần vun gốc và tránh úng.' },
  cucai: { n: 'Củ cải đỏ', e: '🔴', days: 5, water: 2, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Lớn rất nhanh, giữ ẩm đều để củ không xốp.' },
  hanh: { n: 'Hành lá', e: '🧅', days: 6, water: 2, mix: { co: 3, xuong: 0, chuoi: 1 }, tip: 'Cắt lá ăn dần, thích đạm.' },
  bapcai: { n: 'Bắp cải', e: '🥬', days: 13, water: 2, mix: { co: 3, xuong: 0, chuoi: 1 }, tip: 'Ưa mát, cần đạm để cuộn bắp chắc.' },
  catim: { n: 'Cà tím', e: '🍆', days: 13, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Ưa nóng, quả nặng nên cần chống đỡ.' },
  dauque: { n: 'Đậu que', e: '🫛', days: 9, water: 2, mix: { co: 0, xuong: 2, chuoi: 2 }, tip: 'Rễ tự cố định đạm, đừng bón thừa N.' },
  cuc: { n: 'Cúc họa mi', e: '🌼', days: 9, water: 1, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Chịu hạn tốt, cần nắng.' },
  tulip: { n: 'Tulip', e: '🌷', days: 12, water: 1, mix: { co: 0, xuong: 3, chuoi: 1 }, tip: 'Thích mát, đất thoát nước để củ không thối.' },
};

const BASE_TIERS: Record<string, number> = {};
['raumuong xalach hanh cucai carot cachua ot dauque', 'dualeo khoaitay bapcai bap catim huongduong cuc', 'hoahong dautay tulip bido duahau'].forEach(
  (list, tier) => list.split(' ').forEach((id) => { BASE_TIERS[id] = tier; })
);

const ARCHETYPE_INFO: Record<string, [number, string]> = {
  tree: [2, 'Cây thân gỗ, cần nắng và bón nhiều kali.'],
  spike: [1, 'Ưa nắng, đất khô thoáng.'],
  lotus: [3, 'Sống trong nước, luôn giữ chậu đầy.'],
  dua: [1, 'Chịu hạn tốt, lâu ra quả.'],
  chuoi: [3, 'Lá rộng nên uống nhiều nước.'],
  long: [1, 'Họ xương rồng, cần trụ leo, sợ úng.'],
  lan: [1, 'Ưa ẩm nhẹ và bóng râm.'],
};

// 30 additional plants across all 6 tiers (total 50 plants!)
const EXTRA_ROWS = `tiato|Tía tô|🌿|0|xalach|#a6d46a>#a45a9c,#7fbd4c>#8a3f86,#68a83f>#6e2f6c
khoailang|Khoai lang|🍠|0|khoaitay|#d9ae6a>#a8455a
cucaitrang|Củ cải trắng|🥢|0|cucai|#d6294f>#f6f2e4,#b0476a>#6a9a4a
otvang|Ớt vàng|🫑|0|ot|#d62f22>#f5c016
cachuaden|Cà chua đen|🍅|1|cachua|#d9382b>#5a2438
khoqua|Khổ qua|🥒|1|dualeo|#2e6b2f>#86b83a,#9cc46a>#d8ee9a
catimtrang|Cà tím trắng|🍆|1|catim|#5b2a78>#efe9d6
baptim|Bắp tím|🌽|1|bap|#f2c230>#6d2f6e,#c99714>#d39ad0
oaihuong|Oải hương|💐|1|spike|#8d6bd1
chanh|Chanh|🍋|2|tree|#c9dc2a
cam|Cam|🍊|2|tree|#f58a12
dua|Dứa|🍍|2|dua|#eda51c
mai|Hoa mai|🏵️|2|tree|*#ffd21f
hoadao|Hoa đào|🌸|2|tree|*#ff8fb1
hongvang|Hồng vàng|🌼|2|hoahong|#c4163f>#f0ad00,#c81e4a>#f0ad00,#ff8aa5>#fff0a8
sen|Sen hồng|🪷|2|lotus|#f47ca6
dualuoi|Dưa lưới|🍈|2|duahau|#2f7d3a>#d9c98a,#174d24>#f6ecc4
tao|Táo|🍎|3|tree|#d72f2f
xoai|Xoài|🥭|3|tree|#f4b41a
thanhlong|Thanh long|🐉|3|long|#e0246f
chuoi|Chuối|🍌|3|chuoi|#f4cf2c
lanho|Lan hồ điệp|🌺|3|lan|#d65ac0
tulipden|Tulip đen|🌷|3|tulip|#e5484d>#3b1d3f,#f5b301>#522650,#c453b8>#2c1430
hongxanh|Hồng xanh|💠|4|hoahong|#c4163f>#2460d8,#c81e4a>#2460d8,#ff8aa5>#a8d4ff
senvang|Sen vàng|👑|4|lotus|#ffc51a
anhdao|Anh đào|💮|4|tree|*#ffd3e2
dautrang|Dâu bạch tuyết|❄️|4|dautay|#d92d3a>#fff0f2
tiendao|Tiên đào|🍑|5|tree|#ff8f8f
lienhoa|Liên hoa lửa|🔥|5|lotus|#ff4a1f
phale|Hướng dương pha lê|💎|5|huongduong|#f7b500>#35d6e8,#ffd02e>#b8f6ff,#5a3718>#3a4fb0`;

const builtPlants: Record<string, PlantDef> = {};

Object.entries(BASE_PLANTS).forEach(([id, info]) => {
  builtPlants[id] = {
    id,
    ...info,
    tier: BASE_TIERS[id] ?? 0,
  };
});

EXTRA_ROWS.split('\n').forEach((row) => {
  const [id, n, e, tStr, archetype, colorSpec] = row.split('|');
  const tier = Number(tStr);
  const base = BASE_PLANTS[archetype];
  const archInfo = ARCHETYPE_INFO[archetype];
  const swaps = base
    ? colorSpec
        .split(',')
        .map((pair) => pair.split('>') as [string, string])
        .filter((pair) => pair.length === 2 && Boolean(pair[1]))
    : [];

  builtPlants[id] = {
    id,
    n,
    e,
    tier,
    days: [7, 9, 12, 14, 16, 18][tier],
    water: base ? base.water : archInfo[0],
    mix: base ? { ...base.mix } : { co: 1, xuong: 1, chuoi: 2 },
    tip: base ? `Giống đặc biệt, chăm như ${base.n.toLowerCase()}.` : archInfo[1],
    variantOf: archetype,
    variantColor: colorSpec,
    variantSwaps: swaps,
  };
});

export const PLANTS: Record<string, PlantDef> = builtPlants;
export const PLANT_IDS = Object.keys(PLANTS);
export const STARTER_PLANTS = ['raumuong', 'xalach', 'cachua', 'ot'];

export const QUIZ_QUESTIONS: Array<[string, string[], number]> = [
  ['Cây quang hợp nhờ gì?', ['Ánh sáng', 'Tiếng ồn', 'Bóng tối'], 0],
  ['Đạm (N) giúp cây phát triển mạnh phần nào?', ['Lá và thân', 'Hạt sỏi', 'Chậu đất'], 0],
  ['Nên tưới cây lúc nào là tốt nhất?', ['Giữa trưa nắng gắt', 'Sáng sớm hoặc chiều mát', 'Khi đất đang ngập úng'], 1],
  ['Bộ phận nào hút nước và khoáng chất cho cây?', ['Hoa', 'Rễ', 'Quả'], 1],
  ['Lân (P) có vai trò chính nào đối với cây?', ['Kích thích rễ khỏe và ra hoa', 'Làm lá vàng nhanh', 'Ngăn cây hút nước'], 0],
  ['Kali (K) giúp ích gì khi cây sắp thu hoạch?', ['Giúp quả chắc, ngọt và chống chịu tốt', 'Làm thân cây yếu đi', 'Giảm màu sắc của hoa'], 0],
  ['Vì sao không nên tưới quá nhiều nước khiến đất úng?', ['Rễ thiếu oxy dễ bị thối', 'Cây sẽ lớn gấp đôi', 'Đất sẽ tự biến thành đá'], 0],
  ['Trong di truyền học, gen trội được biểu hiện khi nào?', ['Chỉ cần có 1 bản sao gen trội', 'Phải có 3 bản sao giống nhau', 'Chỉ khi trời mưa'], 0],
  ['Cây rau ăn lá như xà lách, rau muống cần nhiều nguyên tố nào?', ['Đạm (N)', 'Muối ăn', 'Sỏi cát'], 0],
  ['Cây họ đậu (như đậu que) có khả năng đặc biệt gì?', ['Tự cố định đạm nhờ vi khuẩn ở rễ', 'Không cần ánh sáng để sống', 'Tự tạo ra nhựa'], 0],
  ['Khi trời nắng gắt, độ ẩm đất trong chậu sẽ thế nào?', ['Bốc hơi nhanh hơn bình thường', 'Tăng lên liên tục', 'Không thay đổi'], 0],
  ['Vỏ chuối ủ phân cung cấp dồi dào nguyên tố nào?', ['Kali (K)', 'Đạm (N)', 'Canxi công nghiệp'], 0],
  ['Bột xương là nguồn phân hữu cơ giàu chất nào?', ['Lân (P)', 'Đường tinh luyện', 'Tinh bột'], 0],
  ['Tại sao nên trồng hoa hướng dương ở nơi thoáng nắng?', ['Hoa ưa sáng để thân cứng và bông to', 'Hướng dương sợ ánh nắng', 'Để hoa đổi thành màu đen'], 0],
  ['Khi quả dâu tây chín, cần lưu ý điều gì?', ['Tránh để quả chạm đất ẩm dễ bị thối', 'Ngâm cả cây vào nước sôi', 'Cắt hết lá xanh'], 0],
  ['Việc ủ phân hữu cơ trước khi bón có tác dụng gì?', ['Phân hoai mục, dễ hấp thụ và không nóng rễ', 'Làm đất chua và hôi hơn', 'Giết chết vi sinh vật có lợi'], 0],
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'tk1',
    category: 'tickets',
    name: '1 Vé quay thẻ',
    desc: 'Quay 1 lần trong Vòng quay thẻ cây.',
    cost: { coin: 50 },
    gain: { tk: 1 },
  },
  {
    id: 'tk5',
    category: 'tickets',
    name: '5 Vé quay thẻ',
    desc: 'Gói tiết kiệm 15 xu cho người thích sưu tầm.',
    cost: { coin: 235 },
    gain: { tk: 5 },
  },
  {
    id: 'tk10',
    category: 'tickets',
    name: '10 Vé quay thẻ',
    desc: 'Ưu đãi 50 xu — đủ quay 10 lần bảo hiểm Hiếm.',
    cost: { coin: 450 },
    gain: { tk: 10 },
  },
  {
    id: 'water10',
    category: 'care',
    name: '10 Giọt nước mát',
    desc: 'Bổ sung nguồn nước tưới sạch cho khu vườn.',
    cost: { coin: 18 },
    gain: { water: 10 },
  },
  {
    id: 'water25',
    category: 'care',
    name: '25 Giọt nước suối',
    desc: 'Đủ tưới cả vườn trong nhiều ngày nắng gắt.',
    cost: { coin: 40 },
    gain: { water: 25 },
  },
  {
    id: 'universal',
    category: 'care',
    name: 'Phân vạn năng',
    desc: 'Hợp hoàn hảo với mọi loài cây, giúp lớn vọt +1.5 ngày ngay!',
    cost: { coin: 38 },
    gain: { universal: 1 },
  },
  {
    id: 'boost',
    category: 'care',
    name: 'Thuốc tăng tốc sinh trưởng',
    desc: 'Dùng trực tiếp cho 1 cây để tiến thêm +2 ngày ngay lập tức.',
    cost: { coin: 65 },
    gain: { boost: 1 },
  },
  {
    id: 'mat_pack',
    category: 'materials',
    name: 'Bộ nguyên liệu (mỗi loại 3)',
    desc: 'Gồm 3 cỏ vụn (N), 3 bột xương (P), 3 vỏ chuối (K).',
    cost: { coin: 22 },
    gain: { co: 3, xuong: 3, chuoi: 3 },
  },
  {
    id: 'co5',
    category: 'materials',
    name: '5 Cỏ vụn (N)',
    desc: 'Giàu đạm, tốt cho rau ăn lá và cây thân vươn.',
    cost: { coin: 14 },
    gain: { co: 5 },
  },
  {
    id: 'xuong5',
    category: 'materials',
    name: '5 Bột xương (P)',
    desc: 'Giàu lân, giúp rễ chắc khỏe và kích ra hoa.',
    cost: { coin: 14 },
    gain: { xuong: 5 },
  },
  {
    id: 'chuoi5',
    category: 'materials',
    name: '5 Vỏ chuối (K)',
    desc: 'Giàu kali, giúp đậu quả to ngọt và màu đẹp.',
    cost: { coin: 14 },
    gain: { chuoi: 5 },
  },
  {
    id: 'mat_to_tk',
    category: 'exchange',
    name: 'Đổi nguyên liệu lấy 1 Vé',
    desc: 'Tận dụng nguyên liệu ủ phân dư để quay thẻ mới.',
    cost: { co: 5, xuong: 5, chuoi: 5 },
    gain: { tk: 1 },
  },
  {
    id: 'tk_to_coin',
    category: 'exchange',
    name: 'Đổi 1 Vé lấy 65 xu',
    desc: 'Cần xu gấp để mở ô đất hoặc mua nước? Đổi tại đây.',
    cost: { tk: 1 },
    gain: { coin: 65 },
  },
  {
    id: 'ess_to_tk',
    category: 'exchange',
    name: 'Đổi 30 Tinh chất → 2 Vé',
    desc: 'Tinh chất thu được khi tách thẻ dư hoặc hoàn thành đơn chợ.',
    cost: { essence: 30 },
    gain: { tk: 2 },
  },
  {
    id: 'box_good_rare',
    category: 'exchange',
    name: 'Hộp hạt giống Hiếm',
    desc: 'Mở ngay 1 thẻ cây từ cấp Tốt đến Sử thi (ưu tiên thẻ mới!).',
    cost: { essence: 50 },
    gain: {},
    mysteryBox: 'good_rare',
  },
  {
    id: 'box_epic_plus',
    category: 'exchange',
    name: 'Hộp hạt giống Huyền bí',
    desc: 'Chắc chắn nhận 1 thẻ từ Sử thi đến Thần thoại!',
    cost: { essence: 140 },
    gain: {},
    mysteryBox: 'epic_plus',
  },
];

// Special crossbreeding recipes in the Genetics Lab!
export interface BreedRecipe {
  id: string;
  parentA: string;
  parentB: string;
  resultId: string;
  hint: string;
}

export const BREED_RECIPES: BreedRecipe[] = [
  { id: 'r_tiato', parentA: 'xalach', parentB: 'cachua', resultId: 'tiato', hint: 'Rau lá xanh + sắc đỏ cà chua' },
  { id: 'r_otvang', parentA: 'ot', parentB: 'huongduong', resultId: 'otvang', hint: 'Vị cay ớt + sắc vàng nắng' },
  { id: 'r_cachuaden', parentA: 'cachua', parentB: 'catim', resultId: 'cachuaden', hint: 'Cà chua + sắc tím cà tím' },
  { id: 'r_baptim', parentA: 'bap', parentB: 'catim', resultId: 'baptim', hint: 'Hạt bắp + gen sắc tố tím' },
  { id: 'r_hongvang', parentA: 'hoahong', parentB: 'huongduong', resultId: 'hongvang', hint: 'Hoa hồng + ánh vàng hướng dương' },
  { id: 'r_dualuoi', parentA: 'duahau', parentB: 'bido', resultId: 'dualuoi', hint: 'Dưa hấu ngọt + vỏ vân bí đỏ' },
  { id: 'r_tulipden', parentA: 'tulip', parentB: 'catim', resultId: 'tulipden', hint: 'Tulip thanh tao + gen đậm màu' },
  { id: 'r_hongxanh', parentA: 'hoahong', parentB: 'oaihuong', resultId: 'hongxanh', hint: 'Hoa hồng + sắc tím oải hương lạnh' },
  { id: 'r_senvang', parentA: 'sen', parentB: 'mai', resultId: 'senvang', hint: 'Sen hồng tinh khiết + vàng hoa mai' },
  { id: 'r_dautrang', parentA: 'dautay', parentB: 'cucaitrang', resultId: 'dautrang', hint: 'Dâu tây mọng + gen bạch tạng trắng' },
  { id: 'r_lienhoa', parentA: 'senvang', parentB: 'ot', resultId: 'lienhoa', hint: 'Sen vàng linh thiêng + ngọn lửa ớt' },
  { id: 'r_phale', parentA: 'huongduong', parentB: 'hongxanh', resultId: 'phale', hint: 'Hướng dương + gen xanh lam huyền thoại' },
  { id: 'r_tiendao', parentA: 'hoadao', parentB: 'anhdao', resultId: 'tiendao', hint: 'Hoa đào + anh đào nở rộ' },
];

export const NPC_NAMES = [
  'Bà Tư Hàng Rau',
  'Chú Bảy Trái Cây',
  'Cô Út Tiệm Hoa',
  'Bác Hai Tạp Hóa',
  'Anh Minh Đầu Bếp',
  'Chị Lan Trà Thảo Mộc',
];

export const PLOT_UNLOCK_COSTS = [0, 0, 0, 30, 55, 85, 130, 190, 270];
export const MAX_PLOTS = 9;
export const BREED_COST = { coin: 35, water: 2 };
