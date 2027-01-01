import type {
  CareBookDef,
  CheckinRewardDef,
  ExhibitionTheme,
  HelperDef,
  HelperKey,
  MaterialKey,
  MutationDef,
  MutationItemKey,
  MutationKey,
  PlantDef,
  ResourceKey,
  RestorationZoneDef,
  ShopItem,
  ThreatDef,
  ThreatKey,
  TierDef,
  TraitDef,
  WeatherKey,
  WeeklyQuestDef,
} from './types';

export const TIERS: TierDef[] = [
  {
    index: 0,
    name: 'Thường',
    color: '#6e7681',
    bgSoft: 'rgba(110, 118, 129, 0.14)',
    rate: 48,
    basePrice: 16,
    sellBonusDrop: 5,
    recycleEssence: 3,
  },
  {
    index: 1,
    name: 'Tốt',
    color: '#2e8b46',
    bgSoft: 'rgba(46, 139, 70, 0.14)',
    rate: 28,
    basePrice: 32,
    sellBonusDrop: 9,
    recycleEssence: 7,
  },
  {
    index: 2,
    name: 'Hiếm',
    color: '#2570c4',
    bgSoft: 'rgba(37, 112, 196, 0.14)',
    rate: 15.5,
    basePrice: 68,
    sellBonusDrop: 15,
    recycleEssence: 16,
  },
  {
    index: 3,
    name: 'Sử thi',
    color: '#7e42c9',
    bgSoft: 'rgba(126, 66, 201, 0.14)',
    rate: 5.8,
    basePrice: 160,
    sellBonusDrop: 26,
    recycleEssence: 36,
  },
  {
    index: 4,
    name: 'Huyền thoại',
    color: '#c98008',
    bgSoft: 'rgba(201, 128, 8, 0.16)',
    rate: 2.1,
    basePrice: 420,
    sellBonusDrop: 46,
    recycleEssence: 80,
  },
  {
    index: 5,
    name: 'Thần thoại',
    color: '#d42a4b',
    bgSoft: 'rgba(212, 42, 75, 0.16)',
    rate: 0.45,
    basePrice: 1200,
    sellBonusDrop: 78,
    recycleEssence: 180,
  },
  {
    index: 6,
    name: 'Vĩnh Hằng',
    color: '#0284c7',
    bgSoft: 'rgba(56, 189, 248, 0.16)',
    rate: 0.15,
    basePrice: 2800,
    sellBonusDrop: 100,
    recycleEssence: 380,
  },
];

// Tier-scaled base growth durations (higher tier = significantly longer growth!)
const TIER_DAY_BASE: Record<number, number> = {
  0: 6,
  1: 10,
  2: 16,
  3: 23,
  4: 32,
  5: 44,
  6: 58,
};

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
  moon_dust: 'Bụi Trăng',
  crystal_dew: 'Tinh Thể Sương',
  ancient_compost: 'Phân Cổ Đại',
  star_sap: 'Nhựa Sao',
  chrono_shard: 'Cổ Thạch',
  ether_dew: 'Sương Vĩnh Hằng',
  mineral_dust: 'Phụ gia Khoáng',
  skill_special_orb: 'Lõi Tuyệt Kỹ',
  skill_active_blade: 'Ấn Chủ Động',
  skill_passive_root: 'Mầm Bị Động',
  skill_support_dew: 'Sương Hỗ Trợ',
  skill_codex: 'Cổ Ngữ Kĩ Năng',
  chem_fast: 'Phân hoá học NPK+',
  bio_shield: 'Phân vi sinh',
  mineral_gold: 'Phân khoáng vi lượng',
  organic_prime: 'Phân hữu cơ tinh chọn',
};

// Expanded 8 genetic traits (4 Gen trội + 4 Gen lặn)
export const TRAITS: TraitDef[] = [
  {
    index: 0,
    name: 'Lớn nhanh',
    geneType: 'trội',
    code: 'G',
    effectPerLevel: 'tốc độ lớn +10%',
    summary: 'Thân vươn khỏe, rút ngắn rõ rệt thời gian sinh trưởng.',
    bonusPercent: 10,
  },
  {
    index: 1,
    name: 'Sai quả',
    geneType: 'trội',
    code: 'Y',
    effectPerLevel: 'giá bán +18% & +10% thêm quả',
    summary: 'Hoa nở đều, quả mọng nặng tay và bán giá cao hơn ở Chợ.',
    bonusPercent: 18,
  },
  {
    index: 2,
    name: 'Quang hợp mạnh',
    geneType: 'trội',
    code: 'P',
    effectPerLevel: 'hiệu quả phân +15% & +10% tốc độ khi nắng',
    summary: 'Hấp thụ ánh nắng và phân NPK tối đa, phát triển vọt dưới trời quang.',
    bonusPercent: 15,
  },
  {
    index: 3,
    name: 'Thu hoạch vàng',
    geneType: 'trội',
    code: 'V',
    effectPerLevel: '+10% cơ hội rớt thêm tinh chất & xu khi hái',
    summary: 'Cây tích lũy năng lượng quý, thu hoạch thêm xu và tinh chất.',
    bonusPercent: 10,
  },
  {
    index: 4,
    name: 'Chịu hạn',
    geneType: 'lặn',
    code: 'd',
    effectPerLevel: 'đất khô chậm hơn 10%',
    summary: 'Rễ giữ ẩm sâu, bền bỉ trong những ngày nắng gắt.',
    bonusPercent: 10,
  },
  {
    index: 5,
    name: 'Kháng bệnh',
    geneType: 'lặn',
    code: 'r',
    effectPerLevel: 'giảm mất sức khỏe 12% & +6% rớt vé',
    summary: 'Đề kháng dẻo dai, ít héo úa khi lỡ quên tưới nước.',
    bonusPercent: 12,
  },
  {
    index: 6,
    name: 'Ưa ẩm tự nhiên',
    geneType: 'lặn',
    code: 'm',
    effectPerLevel: 'hấp thụ nước +12% & giảm úng',
    summary: 'Tưới nước hoặc trời mưa đều hồi ẩm sâu và khó bị thối rễ.',
    bonusPercent: 12,
  },
  {
    index: 7,
    name: 'Bất tử di truyền',
    geneType: 'lặn',
    code: 'h',
    effectPerLevel: '+10% kế thừa gen & +5% đột biến bậc cao',
    summary: 'Khi đưa vào Phòng lai giống, đời con dễ thừa hưởng gen tốt hơn.',
    bonusPercent: 10,
  },
];

export const WEATHER_INFO: Record<
  WeatherKey,
  { name: string; dryMult: number; rainGain: number; desc: string }
> = {
  nang: { name: 'Nắng đẹp', dryMult: 1, rainGain: 0, desc: 'Thời tiết lý tưởng cho cây ưa sáng quang hợp.' },
  nang_nhe: { name: 'Nắng nhẹ', dryMult: 0.78, rainGain: 0, desc: 'Ánh nắng dịu ấm, phù hợp đa số rau màu và hoa.' },
  may: { name: 'Nhiều mây', dryMult: 0.65, rainGain: 0, desc: 'Đất bốc hơi chậm, đỡ tốn nước tưới.' },
  gio_mat: { name: 'Gió mát', dryMult: 0.85, rainGain: 0, desc: 'Thoáng khí giúp hạn chế nấm mốc và kích thích thụ phấn.' },
  suong_mu: { name: 'Sương mù', dryMult: 0.35, rainGain: 1.5, desc: 'Sương đọng nhẹ trên lá, rất hợp hoa quý và giống Vĩnh Hằng.' },
  mua_nhe: { name: 'Mưa nhẹ', dryMult: 0, rainGain: 2.4, desc: 'Mưa phùn tự bổ sung ẩm êm dịu, lý tưởng cho rau ăn lá.' },
  mua: { name: 'Trời mưa', dryMult: 0, rainGain: 4, desc: 'Nước mưa tự làm ẩm đất nhanh mỗi giờ, dễ kích hoạt Pha lê.' },
  gat: { name: 'Nắng gắt', dryMult: 1.65, rainGain: 0, desc: 'Đất khô nhanh, dễ kích thích đột biến Cổ đại hoặc hại cây ưa ẩm.' },
};

// Base 20 plants
const BASE_PLANTS: Record<
  string,
  { n: string; e: string; days: number; water: number; mix: Record<MaterialKey, number>; tip: string }
> = {
  cachua: { n: 'Cà chua', e: '🍅', days: 7, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Tưới vào gốc, tránh làm ướt lá. Cần nhiều kali để đậu quả ngọt.' },
  huongduong: { n: 'Hướng dương', e: '🌻', days: 11, water: 2, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Ưa nắng cả ngày. Cần thêm lân để bộ rễ khỏe và hoa to.' },
  raumuong: { n: 'Rau muống', e: '🥬', days: 5, water: 3, mix: { co: 3, xuong: 1, chuoi: 0 }, tip: 'Rất thích ẩm. Bón giàu đạm để thân lá xanh non.' },
  hoahong: { n: 'Hoa hồng', e: '🌹', days: 16, water: 1, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Đất thoát nước tốt, không để úng. Cần lân để ra nụ.' },
  ot: { n: 'Ớt', e: '🌶️', days: 7, water: 1, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Chịu hạn khá, sợ úng. Kali giúp quả chắc và cay.' },
  dualeo: { n: 'Dưa leo', e: '🥒', days: 10, water: 3, mix: { co: 2, xuong: 0, chuoi: 2 }, tip: 'Cần làm giàn cho dây leo và giữ đất luôn ẩm.' },
  dautay: { n: 'Dâu tây', e: '🍓', days: 15, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Thích mát. Đừng để quả chạm đất ẩm kẻo thối.' },
  carot: { n: 'Cà rốt', e: '🥕', days: 6, water: 1, mix: { co: 0, xuong: 2, chuoi: 2 }, tip: 'Cần đất tơi xốp. Thừa đạm thì tốt lá mà củ nhỏ.' },
  xalach: { n: 'Xà lách', e: '🥗', days: 5, water: 2, mix: { co: 3, xuong: 0, chuoi: 1 }, tip: 'Ưa mát, tránh nắng gắt. Ăn lá nên cần đạm.' },
  bap: { n: 'Bắp', e: '🌽', days: 11, water: 2, mix: { co: 2, xuong: 1, chuoi: 1 }, tip: 'Cây phàm ăn, cần nhiều đạm lúc vươn thân. Nên trồng theo cụm để dễ thụ phấn.' },
  bido: { n: 'Bí đỏ', e: '🎃', days: 17, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Dây bò lan, cần chỗ rộng và nhiều kali.' },
  duahau: { n: 'Dưa hấu', e: '🍉', days: 18, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Ưa nắng. Giảm nước khi quả gần chín để ngọt hơn.' },
  khoaitay: { n: 'Khoai tây', e: '🥔', days: 10, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Củ lớn dưới đất, cần vun gốc và tránh úng.' },
  cucai: { n: 'Củ cải đỏ', e: '🔴', days: 5, water: 2, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Lớn rất nhanh, giữ ẩm đều để củ không xốp.' },
  hanh: { n: 'Hành lá', e: '🧅', days: 5, water: 2, mix: { co: 3, xuong: 0, chuoi: 1 }, tip: 'Cắt lá ăn dần, thích đạm.' },
  bapcai: { n: 'Bắp cải', e: '🥬', days: 11, water: 2, mix: { co: 3, xuong: 0, chuoi: 1 }, tip: 'Ưa mát, cần đạm để cuộn bắp chắc.' },
  catim: { n: 'Cà tím', e: '🍆', days: 11, water: 2, mix: { co: 1, xuong: 1, chuoi: 2 }, tip: 'Ưa nóng, quả nặng nên cần chống đỡ.' },
  dauque: { n: 'Đậu que', e: '🫛', days: 6, water: 2, mix: { co: 0, xuong: 2, chuoi: 2 }, tip: 'Rễ tự cố định đạm, đừng bón thừa N.' },
  cuc: { n: 'Cúc họa mi', e: '🌼', days: 10, water: 1, mix: { co: 1, xuong: 2, chuoi: 1 }, tip: 'Chịu hạn tốt, cần nắng.' },
  tulip: { n: 'Tulip', e: '🌷', days: 16, water: 1, mix: { co: 0, xuong: 3, chuoi: 1 }, tip: 'Thích mát, đất thoát nước để củ không thối.' },
};

const BASE_TIERS: Record<string, number> = {};
['raumuong xalach hanh cucai carot cachua ot dauque', 'dualeo khoaitay bapcai bap catim huongduong cuc', 'hoahong dautay tulip bido duahau'].forEach(
  (list, tier) => list.split(' ').forEach((id) => { BASE_TIERS[id] = tier; })
);

const ARCHETYPE_INFO: Record<string, [number, string]> = {
  tree: [2, 'Cây thân gỗ, cần nắng và bón nhiều kali.'],
  spike: [1, 'Ưa nắng, đất khô thoáng.'],
  lotus: [3, 'Ưa đất bùn ẩm ướt, luôn giữ luống đất đẫm nước.'],
  dua: [1, 'Chịu hạn tốt, lâu ra quả.'],
  chuoi: [3, 'Lá rộng nên uống nhiều nước.'],
  long: [1, 'Họ xương rồng, cần trụ leo, sợ úng.'],
  lan: [1, 'Ưa ẩm nhẹ và bóng râm.'],
  bamboo: [1, 'Thân đốt thẳng, dẻo dai và chịu gió tốt.'],
  mushroom: [3, 'Ưa ẩm, bóng râm và đất giàu mùn hữu cơ.'],
  cactus: [1, 'Cực chịu hạn, ưa nắng gắt và đất cát thoát nước.'],
  palm: [2, 'Tán rộng nhiệt đới, thích nắng ấm và gió biển.'],
  bonsai: [2, 'Dáng thế cổ thụ nghệ thuật, cần chăm tỉa đều tay.'],
  berry: [2, 'Quả mọng thành chùm, ưa mát nhẹ và giàu kali.'],
  herb: [2, 'Thảo mộc thơm dễ trồng, ưa đất tơi xốp đủ ẩm.'],
  bell: [2, 'Hoa dáng chuông rủ duyên dáng, thích sương sớm và gió mát.'],
  crystal: [1, 'Giống tinh thạch quý hiếm, cộng hưởng mạnh với thời tiết đặc biệt.'],
};

// First 30 extra plants + 50 BRAND NEW plants = 80 extra rows -> 100 TOTAL PLANTS!
const EXTRA_ROWS = `tiato|Tía tô|🌿|0|xalach|#a6d46a>#a45a9c,#7fbd4c>#8a3f86,#68a83f>#6e2f6c
khoailang|Khoai lang|🍠|0|khoaitay|#d9ae6a>#a8455a
cucaitrang|Củ cải trắng|🥢|0|cucai|#d6294f>#f6f2e4,#b0476a>#6a9a4a
otvang|Ớt vàng|🫑|0|ot|#d62f22>#f5c016
caingot|Cải ngọt|🥬|0|bapcai|#a8d58a>#9be06e,#4f8f6a>#3f8d4e
caithia|Cải thìa|🥬|0|xalach|#a6d46a>#c7e89b,#68a83f>#4d9950
rauden|Rau dền đỏ|🌿|0|raumuong|#7cb35c>#a84a68,#8fd14f>#b8325a
mongtoi|Mồng tơi|🍃|0|raumuong|#8fd14f>#478a4e
raumui|Rau mùi|🌿|0|carot|#ee7b22>#b89b6e
hela|Hẹ lá|🧅|0|hanh|#eef3d8>#dcebc9
suploxanh|Súp lơ xanh|🥦|0|bapcai|#a8d58a>#2f6e3a,#6fa862>#1d4d25
cuden|Củ dền|🟣|0|cucai|#d6294f>#8e2048
daubap|Đậu bắp|🫛|0|dauque|#5fae33>#488a32,#9ccc6a>#7ab85a
suhao|Su hào|🟢|0|bapcai|#a8d58a>#b6d9a8,#6fa862>#8cb37a
cachuaden|Cà chua đen|🍅|1|cachua|#d9382b>#5a2438
khoqua|Khổ qua|🥒|1|dualeo|#2e6b2f>#86b83a,#9cc46a>#d8ee9a
catimtrang|Cà tím trắng|🍆|1|catim|#5b2a78>#efe9d6
baptim|Bắp tím|🌽|1|bap|#f2c230>#6d2f6e,#c99714>#d39ad0
oaihuong|Oải hương|💐|1|spike|#8d6bd1
cachuavang|Cà chua vàng|🍅|1|cachua|#d9382b>#f0b81e,#d98a2b>#e89c14
cachuabi|Cà chua bi|🍅|1|cachua|#d9382b>#f04e32
bixanh|Bí xanh|🥒|1|bido|#e87b1e>#6a9c5a,#a9550f>#426e37
muophuong|Mướp hương|🥒|1|dualeo|#2e6b2f>#5f9638
bausao|Bầu sao|🍈|1|dualeo|#2e6b2f>#a6c98a,#9cc46a>#f0f5d8
cusan|Củ sắn|🥔|1|khoaitay|#d9ae6a>#c7b299
hanhtim|Hành tím|🧅|1|hanh|#eef3d8>#a84f78
duabaotu|Dưa bao tử|🥒|1|dualeo|#2e6b2f>#3d7d3f
hd_do|Hướng dương đỏ|🌺|1|huongduong|#f7b500>#c9382e,#ffd02e>#eb6a5a
cucvantho|Cúc vạn thọ|🌼|1|cuc|#fff>#f7a21b,#f4c20d>#b85c00
chanh|Chanh|🍋|2|tree|#c9dc2a
cam|Cam|🍊|2|tree|#f58a12
dua|Dứa|🍍|2|dua|#eda51c
mai|Hoa mai|🏵️|2|tree|*#ffd21f
hoadao|Hoa đào|🌸|2|tree|*#ff8fb1
hongvang|Hồng vàng|🌼|2|hoahong|#c4163f>#f0ad00,#c81e4a>#f0ad00,#ff8aa5>#fff0a8
sen|Sen hồng|🪷|2|lotus|#f47ca6
dualuoi|Dưa lưới|🍈|2|duahau|#2f7d3a>#d9c98a,#174d24>#f6ecc4
mit|Mít tố nữ|🍈|2|tree|#c7a436
oihong|Ổi hồng|🍐|2|tree|#7ec45a
buoi|Bưởi da xanh|🍊|2|tree|#59a646
quytduong|Quýt đường|🍊|2|tree|#f07218
luudo|Lựu đỏ|🍎|2|tree|#bf2438
sungmy|Sung Mỹ|🟣|2|tree|#7b3a70
cuchong|Cúc họa mi hồng|🌸|2|cuc|#fff>#f7a4be,#f4c20d>#e8a000
tuliptrang|Tulip trắng|🌷|2|tulip|#e5484d>#f5f2ea,#f5b301>#ece8dc,#c453b8>#fff9f0
hongphan|Hồng phấn|🌹|2|hoahong|#c4163f>#f08ca8,#c81e4a>#f08ca8,#ff8aa5>#ffe0ea
sentrang|Sen trắng|🪷|2|lotus|#f2f4f8
tao|Táo|🍎|3|tree|#d72f2f
xoai|Xoài|🥭|3|tree|#f4b41a
thanhlong|Thanh long|🐉|3|long|#e0246f
chuoi|Chuối|🍌|3|chuoi|#f4cf2c
lanho|Lan hồ điệp|🌺|3|lan|#d65ac0
tulipden|Tulip đen|🌷|3|tulip|#e5484d>#3b1d3f,#f5b301>#522650,#c453b8>#2c1430
saurieng|Sầu riêng|🍈|3|tree|#9fa832
vaithieu|Vải thiều|🍒|3|tree|#d6324f
nhanlong|Nhãn lồng|🟤|3|tree|#c49354
chomchom|Chôm chôm|🔴|3|tree|#e03a3a
mangcut|Măng cụt|🟣|3|tree|#57214c
dautam|Dâu tằm|🫐|3|dautay|#d92d3a>#451c4f,#ffe48a>#9c68a8
thanhlongvang|Thanh long vàng|🐉|3|long|#f2b818
lanvunu|Lan vũ nữ|🌻|3|lan|#f5be1b
hongxanh|Hồng xanh|💠|4|hoahong|#c4163f>#2460d8,#c81e4a>#2460d8,#ff8aa5>#a8d4ff
senvang|Sen vàng|👑|4|lotus|#ffc51a
anhdao|Anh đào|💮|4|tree|*#ffd3e2
dautrang|Dâu bạch tuyết|❄️|4|dautay|#d92d3a>#fff0f2
hongden|Hồng đen|🖤|4|hoahong|#c4163f>#2a1d30,#c81e4a>#3c2845,#ff8aa5>#8d6a9c
senngoc|Sen ngọc bích|💚|4|lotus|#32c49e
anhdaovang|Anh đào vàng|✨|4|tree|*#ffe169
dautim|Dâu tím đêm|🔮|4|dautay|#d92d3a>#5c32a8,#ffe48a>#c9a8ff
daohongngoc|Đào hồng ngọc|💎|4|tree|#eb467e
tulipcauvong|Tulip cầu vồng|🌈|4|tulip|#e5484d>#ff5e78,#f5b301>#48c9b0,#c453b8>#9b59b6
hd_nhatthuc|Hướng dương nhật thực|🌑|4|huongduong|#f7b500>#e86f1e,#ffd02e>#ffd452,#5a3718>#1f1a2e
tiendao|Tiên đào|🍑|5|tree|#ff8f8f
lienhoa|Liên hoa lửa|🔥|5|lotus|#ff4a1f
phale|Hướng dương pha lê|💎|5|huongduong|#f7b500>#35d6e8,#ffd02e>#b8f6ff,#5a3718>#3a4fb0
lienhoabang|Liên hoa băng|❄️|5|lotus|#66d9ff
bachdaotien|Bạch đào tiên|☁️|5|tree|*#f4f7ff
phuonghoang|Phượng hoàng hoa|🔥|5|lan|#ff5e1a
thaiduong|Thái dương thần thảo|☀️|5|huongduong|#f7b500>#ff8800,#ffd02e>#fff08a,#5a3718>#b83010
nguyetque|Nguyệt quế thiên hà|🌌|5|tree|*#9b82ff
hungque|Húng quế|🌿|0|xalach|#a6d46a>#559944,#7fbd4c>#3d7d33
ngogai|Ngò gai|🌿|0|xalach|#a6d46a>#6db356,#68a83f>#3b7a2c
raungot|Rau ngót|🥬|0|raumuong|#8fd14f>#3e8a47,#7cb35c>#2f6e3a
rauram|Rau răm|🌿|0|raumuong|#7cb35c>#8a5248,#8fd14f>#5b9444
kinhgioi|Kinh giới|🌿|0|xalach|#a6d46a>#86a85c,#7fbd4c>#5d8a47
thila|Thì là|🌿|0|carot|#ee7b22>#7da84f
sacay|Sả cây|🌾|0|hanh|#eef3d8>#d4e39e
bacha|Bạc hà|🍃|0|xalach|#a6d46a>#6cd49c,#68a83f>#2f9c6e
giado|Giá đỗ|🌱|0|dauque|#5fae33>#dce8a6
caiboxoi|Cải bó xôi|🥬|0|bapcai|#a8d58a>#3f8249,#6fa862>#23542d
caicuc|Cải cúc|🥬|0|xalach|#a6d46a>#98cc5a
caibexanh|Cải bẹ xanh|🥬|0|bapcai|#a8d58a>#72b548,#4f8f6a>#327538
dauhalan|Đậu Hà Lan|🫛|1|dauque|#5fae33>#7ad152
daurong|Đậu rồng|🫛|1|dauque|#5fae33>#58b848
daudua|Đậu đũa|🫛|1|dauque|#5fae33>#479438
bingoi|Bí ngòi|🥒|1|dualeo|#2e6b2f>#468a44
susu|Su su|🍐|1|dualeo|#2e6b2f>#9ad17a,#9cc46a>#d6f0b4
muopdangrung|Mướp đắng rừng|🥒|1|dualeo|#2e6b2f>#5f8f2e
caphao|Cà pháo|⚪|1|catim|#5b2a78>#ebe6da
gungtuoi|Gừng tươi|🫚|1|khoaitay|#d9ae6a>#c99b52
nghevang|Nghệ vàng|🟠|1|khoaitay|#d9ae6a>#e09624
toicodon|Tỏi cô đơn|🧄|1|hanh|#eef3d8>#f5eedf
hanhtay|Hành tây|🧅|1|hanh|#eef3d8>#d99b5c
hoadongtien|Hoa đồng tiền|🌼|1|cuc|#fff>#f0684f,#f4c20d>#ffbe3b
cocbaotu|Cóc bao tử|🍏|2|tree|#7ec45a
khengot|Khế ngọt|⭐|2|tree|#e6c92e
taota|Táo ta|🍏|2|tree|#82bd3e
honggion|Hồng giòn|🍅|2|tree|#e86f1e
nadai|Na dai|🍈|2|tree|#6fa852
dudu|Đu đủ|🥭|2|tree|#f09624
mechua|Me chua|🤎|2|tree|#9e6838
bosap|Bơ sáp|🥑|2|tree|#4f7d32
chanhday|Chanh dây|🟣|2|tree|#7d3b68
sencan|Sen cạn|🌺|2|cuc|#fff>#ff6e2e,#f4c20d>#ffbe24
cucmaudon|Cúc mẫu đơn|🌸|2|hoahong|#c4163f>#f57fa4,#c81e4a>#e85c88
mangtay|Măng tây|🌿|3|hanh|#eef3d8>#6ca848
vietquat|Việt quất|🫐|3|dautay|#d92d3a>#3f52a8,#ffe48a>#8da2f0
mamxoi|Mâm xôi|🍓|3|dautay|#d92d3a>#b82868
phucbontu|Phúc bồn tử|🫐|3|dautay|#d92d3a>#c73e5a
kiwixanh|Kiwi xanh|🥝|3|tree|#7ba83a
cherrydo|Cherry đỏ|🍒|3|tree|#b81d38
phonglantim|Phong lan tím|🌺|3|lan|#a84fd6
honghoangkim|Hồng hoàng kim|👑|4|hoahong|#c4163f>#f5b818,#c81e4a>#e89c14,#ff8aa5>#ffe88a
lanngoctrai|Lan ngọc trai|🦪|4|lan|#e8eef5
bachlienhoa|Bạch liên hoa|🤍|4|lotus|#f5f8ff
kiwivang|Kiwi vàng|🥝|4|tree|#e3b82b
samngoclinh|Sâm ngọc linh|🌿|4|carot|#ee7b22>#b84f2b
cothuanhsang|Cổ thụ ánh sáng|✨|5|tree|*#ffd966
thanhoatinhtu|Thần hoa tinh tú|🌟|5|lan|#7fd8ff
longnhanphuong|Long nhãn phượng|🐉|5|long|#ff7b24
ngai_cuu|Ngải cứu|🌿|0|xalach|#a6d46a>#4b7a4a,#7fbd4c>#365e36
la_lot|Lá lốt|🍃|0|raumuong|#8fd14f>#2d6338,#7cb35c>#1f4c29
rau_ma|Rau má|🍀|0|xalach|#a6d46a>#69c255,#7fbd4c>#4c9c3d
cai_thao|Cải thảo|🥬|0|bapcai|#a8d58a>#e4f0c4,#4f8f6a>#6ea86a
bap_cai_tim|Bắp cải tím|🟣|0|bapcai|#a8d58a>#8f45a8,#6fa862>#63297a
dau_nanh|Đậu nành|🫛|0|dauque|#5fae33>#8db84a
dau_xanh|Đậu xanh|🫛|0|dauque|#5fae33>#58ad45
dau_den|Đậu đen|🫘|0|dauque|#5fae33>#3b3240
dau_do|Đậu đỏ|🫘|0|dauque|#5fae33>#b03a48
khoai_mon|Khoai môn|🥔|0|khoaitay|#d9ae6a>#9c8a9e
cu_mai|Củ mài|🥔|0|khoaitay|#d9ae6a>#e2cfb0
cu_dau|Củ đậu|⚪|0|cucai|#d6294f>#e8dfc8
ca_phung|Cà pháo tím|🍆|0|catim|#5b2a78>#8852a8
ot_hiem|Ớt hiểm|🌶️|0|ot|#d62f22>#b81d13
ot_chuong_do|Ớt chuông đỏ|🫑|0|ot|#d62f22>#e63946
ot_chuong_xanh|Ớt chuông xanh|🫑|0|ot|#d62f22>#4c9a3d
hanh_baro|Hành ba rô|🧅|0|hanh|#eef3d8>#c2d9a8
kieu_trang|Củ kiệu|🧄|0|hanh|#eef3d8>#f2ece1
ngo_ri|Ngò rí tây|🌿|0|carot|#ee7b22>#6ea848
hung_chanh|Húng chanh|🍃|1|xalach|#a6d46a>#72a868
la_dua|Lá dứa thơm|🌿|1|hanh|#eef3d8>#64b848
xa_den|Xạ đen|🌿|1|raumuong|#8fd14f>#476b4c
hoa_hiep|Hoa đồng tiền hồng|🌸|1|cuc|#fff>#f472b6,#f4c20d>#f59e0b
cuc_tim|Cúc tím|🌼|1|cuc|#fff>#a855f7,#f4c20d>#eab308
cuc_xanh|Cúc xanh ngọc|🌼|1|cuc|#fff>#38bdf8,#f4c20d>#0ea5e9
huongduong_lun|Hướng dương lùn|🌻|1|huongduong|#f7b500>#f59e0b,#ffd02e>#fde047
huongduong_kem|Hướng dương kem|🌼|1|huongduong|#f7b500>#f5e8c7,#ffd02e>#fff8e7
bi_do_ho_lo|Bí hồ lô|🎃|1|bido|#e87b1e>#d98a3b,#a9550f>#9c5a1f
bi_ngoi_vang|Bí ngòi vàng|🥒|1|dualeo|#2e6b2f>#e6b822
dua_chuot_nhat|Dưa chuột Nhật|🥒|1|dualeo|#2e6b2f>#356b38
bau_ho_lo|Bầu hồ lô|🍈|1|dualeo|#2e6b2f>#8fbf6a
muop_nhat|Mướp Nhật|🥒|1|dualeo|#2e6b2f>#6ca846
dau_bap_do|Đậu bắp đỏ|🫛|1|dauque|#5fae33>#a63446
ca_chua_soc|Cà chua sọc|🍅|1|cachua|#d9382b>#c85a32
ca_chua_tim|Cà chua tím|🍅|1|cachua|#d9382b>#6b3a78
ca_rot_tim|Cà rốt tím|🥕|1|carot|#ee7b22>#7d3a8a
ca_rot_vang|Cà rốt vàng|🥕|1|carot|#ee7b22>#e6b82e
tulip_cam|Tulip cam|🌷|1|tulip|#e5484d>#f97316,#f5b301>#fb923c
hoa_giay|Hoa giấy|🌺|1|hoahong|#c4163f>#ec4899,#ff8aa5>#fbcfe8
hoa_muoi_gio|Hoa mười giờ|🌸|1|cuc|#fff>#fb7185,#f4c20d>#facc15
cuc_la_nham|Cúc lá nhám|🌼|1|cuc|#fff>#fb923c,#f4c20d>#ea580c
atiso_xanh|Atiso xanh|🟢|2|bapcai|#a8d58a>#5b8a62,#6fa862>#3f6b47
dautay_hong|Dâu tây hồng|🍓|2|dautay|#d92d3a>#f472b6,#ffe48a>#fbcfe8
dau_tay_vang|Dâu tây vàng|🍓|2|dautay|#d92d3a>#eab308,#ffe48a>#fef08a
xoai_cat|Xoài cát|🥭|2|tree|#e8b824
xoai_tim|Xoài tím Úc|🥭|2|tree|#9e3a6e
man_hau|Mận hậu|🍎|2|tree|#9c2444
dao_sa_pa|Đào Sa Pa|🍑|2|tree|#f49c8f
le_trang|Lê đường|🍐|2|tree|#c4d97a
hong_xiem|Hồng xiêm|🟤|2|tree|#9c6e44
sau_do|Sầu đỏ|🍈|2|tree|#b84a32
chom_vang|Chôm vàng|🟡|2|tree|#e6b824
thanh_tra|Thanh trà|🍊|2|tree|#e8941e
hoa_sung_tim|Hoa súng tím|🪷|2|lotus|#8b5cf6
hoa_sung_xanh|Hoa súng xanh|🪷|2|lotus|#38bdf8
lan_kiem|Lan kiếm|🌿|2|lan|#65a30d
lan_denro|Lan Dendro|🌺|2|lan|#d946ef
hoa_tra_do|Hoa trà đỏ|🌹|2|hoahong|#c4163f>#dc2626,#ff8aa5>#fca5a5
hoa_tra_trang|Hoa trà trắng|🤍|2|hoahong|#c4163f>#f8fafc,#ff8aa5>#e2e8f0
mac_ca|Mắc ca|🌰|2|tree|#7d6b4a
chanh_vang|Chanh vàng Mỹ|🍋|2|tree|#facc15
chanh_xanh_ngoc|Chanh ngón tay|🍋|2|tree|#4ade80
dua_mat|Dứa mật|🍍|2|dua|#facc15
vai_khong_hat|Vải không hạt|🍒|3|tree|#e11d48
nhan_tim|Nhãn tím|🟣|3|tree|#6d28d9
mang_cut_hoang|Măng cụt hoàng gia|🟣|3|tree|#4c1d95
bo_hass|Bơ Hass|🥑|3|tree|#365314
luu_ruby|Lựu Ruby|🍎|3|tree|#9f1239
taodo_han|Táo đỏ Hàn Quốc|🍎|3|tree|#b91c1c
nho_xanh|Nho mẫu đơn|🍇|3|dautay|#d92d3a>#84cc16,#ffe48a>#ecfccb
nho_den|Nho đen móng tay|🍇|3|dautay|#d92d3a>#312e81,#ffe48a>#c7d2fe
lan_hoang_thao|Lan hoàng thảo|🌸|3|lan|#f472b6
lan_hai_kim|Lan hài kim|🌺|3|lan|#f59e0b
sen_hong_kep|Sen hồng kép|🪷|3|lotus|#f43f5e
hong_leo_co|Hồng leo cổ|🌹|3|hoahong|#c4163f>#be123c,#ff8aa5>#fda4af
hoa_mau_don_tim|Mẫu đơn tím|🌺|3|hoahong|#c4163f>#9333ea,#ff8aa5>#d8b4fe
hoa_thien_dieu|Thiên điểu|🦜|3|lan|#f97316
hoa_ly_vang|Hoa ly vàng|🌼|3|tulip|#e5484d>#eab308,#f5b301>#fef08a
trai_saurieng_musang|Sầu riêng Musang|🍈|4|tree|#b8a822
nho_ruby_roman|Nho Ruby Roman|🍇|4|dautay|#d92d3a>#be123c,#ffe48a>#fecdd3
lan_hac_vy|Lan hạc vỹ tuyết|🌸|4|lan|#e0f2fe
sen_tim_hoang|Sen tím hoàng cung|🪷|4|lotus|#7c3aed
anh_dao_dem|Anh đào đêm|🌌|4|tree|*#c084fc
hong_nhat_thuc|Hồng nhật thực|🌑|4|hoahong|#c4163f>#3b0764,#ff8aa5>#a855f7
dragon_xanh|Thanh long xanh|🐉|4|long|#0ea5e9
long_phuong_hoa|Long phượng hoa|🔥|5|lan|#f97316
thien_lien_vang|Thiên liên hoàng kim|👑|5|lotus|#fbbf24
anh_dao_bang|Anh đào băng tinh|❄️|5|tree|*#bae6fd
ngoc_thao_tien|Ngọc thảo tiên|💎|5|huongduong|#f7b500>#06b6d4,#ffd02e>#cffafe
bach_ho_lan|Bạch hổ lan|🤍|5|lan|#e2e8f0
vh_ngoc_luc_bao|Cây Thế Giới Ngọc|💎|6|tree|*#7dd3fc
vh_thien_ha_sen|Thiên Hà Liên Hoa|💠|6|lotus|#bae6fd
vh_bach_kim_hong|Bạch Kim Hồng Đế|👑|6|hoahong|#c4163f>#e0f2fe,#c81e4a>#bae6fd,#ff8aa5>#38bdf8
vh_cuc_quang_lan|Cực Quang Thiên Lan|🌌|6|lan|#7dd3fc
vh_thai_co_dao|Thái Cổ Băng Đào|❄️|6|tree|*#e0f2fe
vh_tinh_van_hd|Tinh Vân Hướng Dương|🌟|6|huongduong|#f7b500>#38bdf8,#ffd02e>#e0f2fe,#5a3718>#1e3a8a
vh_thuy_tinh_dau|Thủy Tinh Tiên Dâu|🫧|6|dautay|#d92d3a>#7dd3fc,#ffe48a>#e0f2fe
vh_tu_linh_tulip|Tứ Linh Pha Lê Tulip|✨|6|tulip|#e5484d>#bae6fd,#f5b301>#7dd3fc,#c453b8>#38bdf8
vh_vu_tru_long|Vũ Trụ Long Hoa|🐉|6|long|#38bdf8
vh_vinh_hang_thao|Vĩnh Hằng Thần Thảo|♾️|6|spike|#38bdf8
rau_dang|Rau đắng|🌿|0|herb|#4a9e5c
cai_xoong|Cải xoong|🥬|0|xalach|#a6d46a>#4fa362,#7fbd4c>#38844c,#68a83f>#2d6e3f
ngo_om|Ngò om|🌱|0|herb|#65b84b
dau_ha_lan_tim|Đậu Hà Lan tím|🫛|0|dauque|#5fae33>#7c3aed,#9ccc6a>#c4b5fd
cu_nen|Củ nén|🧅|0|hanh|#eef3d8>#e5cfa8
bap_non|Bắp non|🌽|0|bap|#f2c230>#f7df79,#c99714>#d6b647
tre_xanh|Tre xanh|🎋|1|bamboo|#4d9946
truc_nhat|Trúc Nhật|🎍|1|bamboo|#62b04f
nam_rom|Nấm rơm|🍄|1|mushroom|#c49a6c
nam_kim_cham|Nấm kim châm|🍄|1|mushroom|#f3ecd6
hoa_chuong_xanh|Hoa chuông xanh|🪻|1|bell|#5b8def
xuong_rong_tai_tho|Xương rồng tai thỏ|🌵|1|cactus|#5aa14b
co_bon_la|Cỏ bốn lá|🍀|1|herb|#2fb55c
qua_sung_rung|Sung rừng|🫐|1|berry|#7a3e65
nam_linh_chi|Nấm linh chi đỏ|🍄|2|mushroom|#b3392e
nam_bao_ngu|Nấm bào ngư tím|🍄|2|mushroom|#8e6bbf
tre_vang|Tre vàng ngà|🎋|2|bamboo|#d9b23b
xuong_rong_no_hoa|Xương rồng nở hoa|🌵|2|cactus|#f05a94
dua_xiem|Dừa xiêm xanh|🥥|2|palm|#4b9c46
co_duoi_cong|Cọ đuôi công|🌴|2|palm|#2d7d4d
dau_den_rung|Dâu đen rừng|🫐|2|berry|#2d1e4a
hoa_linh_lan|Hoa linh lan|🔔|2|bell|#f8fafc
hoa_loa_ken|Hoa loa kèn hồng|🌺|2|bell|#f472b6
bonsai_si|Bonsai cây si|🪴|2|bonsai|#3c8d49
bonsai_tung|Bonsai tùng la hán|🌲|3|bonsai|#2a6f47
bonsai_mai_chieu|Mai chiếu thủy|🌼|3|bonsai|#fef08a
nam_tuyet|Nấm tuyết trắng|🍄|3|mushroom|#e2e8f0
xuong_rong_saguaro|Xương rồng sa mạc|🌵|3|cactus|#3f874a
truc_dao_hong|Trúc đào hồng|🌸|3|bamboo|#f472b6
dua_sap|Dừa sáp Trà Vinh|🥥|3|palm|#c4a46b
hoa_bo_cong_anh|Bồ công anh vàng|🌼|3|herb|#facc15
hoa_tu_dang|Hoa tử đằng|🪻|3|bell|#a78bfa
bonsai_ngoc_bich|Bonsai ngọc bích|🪴|4|bonsai|#10b981
nam_hoang_kim|Nấm hoàng kim|🍄|4|mushroom|#f59e0b
xuong_rong_ruby|Xương rồng Ruby|🌵|4|cactus|#e11d48
co_hoang_gia|Cọ hoàng gia vàng|🌴|4|palm|#eab308
truc_thuy_ngoc|Trúc thủy ngọc|🎋|4|bamboo|#14b8a6
hoa_chuong_vang|Chuông vàng nắng mai|🔔|4|bell|#fbbf24
pha_le_tim|Thảo tinh thạch tím|💎|4|crystal|#9333ea
nam_thien_ha|Nấm thiên hà|🍄|5|mushroom|#6366f1
bonsai_phuong_do|Bonsai phượng đỏ|🔥|5|bonsai|#ef4444
truc_phuong_hoang|Trúc phượng hoàng|🎋|5|bamboo|#f97316
hoa_chuong_bang|Chuông băng vĩnh cửu|❄️|5|bell|#7dd3fc
pha_le_hong_ngoc|Hoa hồng ngọc tinh|💎|5|crystal|#f43f5e
dua_thien_dinh|Dừa thiên đỉnh|🌴|5|palm|#06b6d4
vh_bonsai_co_dai|Bonsai Cổ Thụ Thái Sơ|🌳|6|bonsai|#38bdf8
vh_nam_tinh_tu|Linh Chi Tinh Tú|🍄|6|mushroom|#60a5fa
vh_pha_le_thai_cuc|Liên Tinh Thái Cực|💠|6|crystal|#38bdf8
vh_truc_thien_menh|Trúc Thiên Mệnh|🎋|6|bamboo|#7dd3fc
vh_chuong_ngoc_vu_tru|Chuông Ngọc Vũ Trụ|🔔|6|bell|#a5f3fc`;

const ARCHETYPE_WEATHERS: Record<string, { pref: WeatherKey[]; harsh: WeatherKey[] }> = {
  raumuong: { pref: ['mua_nhe', 'mua', 'may'], harsh: ['gat'] },
  xalach: { pref: ['nang_nhe', 'may', 'mua_nhe'], harsh: ['gat'] },
  bapcai: { pref: ['may', 'gio_mat', 'mua_nhe'], harsh: ['gat'] },
  hanh: { pref: ['nang_nhe', 'gio_mat', 'may'], harsh: ['mua'] },
  dauque: { pref: ['nang_nhe', 'nang', 'gio_mat'], harsh: ['mua'] },
  carot: { pref: ['gio_mat', 'may', 'nang_nhe'], harsh: ['mua'] },
  khoaitay: { pref: ['may', 'gio_mat', 'nang_nhe'], harsh: ['mua'] },
  cucai: { pref: ['nang_nhe', 'gio_mat', 'mua_nhe'], harsh: ['gat'] },
  cachua: { pref: ['nang', 'nang_nhe'], harsh: ['mua'] },
  ot: { pref: ['nang', 'gat', 'nang_nhe'], harsh: ['mua', 'suong_mu'] },
  catim: { pref: ['nang', 'nang_nhe', 'gio_mat'], harsh: ['suong_mu'] },
  dualeo: { pref: ['nang_nhe', 'mua_nhe', 'may'], harsh: ['gat'] },
  bido: { pref: ['nang', 'nang_nhe', 'gio_mat'], harsh: ['mua'] },
  duahau: { pref: ['nang', 'gat'], harsh: ['mua', 'suong_mu'] },
  bap: { pref: ['nang', 'gio_mat', 'nang_nhe'], harsh: ['suong_mu'] },
  dautay: { pref: ['suong_mu', 'gio_mat', 'nang_nhe'], harsh: ['gat'] },
  huongduong: { pref: ['nang', 'nang_nhe'], harsh: ['mua', 'suong_mu'] },
  cuc: { pref: ['nang_nhe', 'gio_mat', 'nang'], harsh: ['mua'] },
  tulip: { pref: ['suong_mu', 'gio_mat', 'may'], harsh: ['gat'] },
  hoahong: { pref: ['nang_nhe', 'gio_mat', 'suong_mu'], harsh: ['gat', 'mua'] },
  tree: { pref: ['nang', 'nang_nhe', 'gio_mat'], harsh: ['mua'] },
  spike: { pref: ['nang', 'gat', 'gio_mat'], harsh: ['mua'] },
  lotus: { pref: ['mua', 'mua_nhe', 'suong_mu'], harsh: ['gat'] },
  dua: { pref: ['nang', 'gat', 'gio_mat'], harsh: ['suong_mu'] },
  chuoi: { pref: ['mua_nhe', 'nang_nhe', 'mua'], harsh: ['gat'] },
  long: { pref: ['nang', 'gat'], harsh: ['mua', 'suong_mu'] },
  lan: { pref: ['suong_mu', 'may', 'mua_nhe'], harsh: ['gat'] },
  bamboo: { pref: ['gio_mat', 'mua_nhe', 'nang_nhe'], harsh: ['gat'] },
  mushroom: { pref: ['mua', 'suong_mu', 'may'], harsh: ['gat', 'nang'] },
  cactus: { pref: ['gat', 'nang'], harsh: ['mua', 'mua_nhe'] },
  palm: { pref: ['nang', 'gio_mat', 'nang_nhe'], harsh: ['suong_mu'] },
  bonsai: { pref: ['nang_nhe', 'gio_mat', 'suong_mu'], harsh: ['gat'] },
  berry: { pref: ['suong_mu', 'may', 'gio_mat'], harsh: ['gat'] },
  herb: { pref: ['mua_nhe', 'nang_nhe', 'may'], harsh: ['gat'] },
  bell: { pref: ['suong_mu', 'gio_mat', 'mua_nhe'], harsh: ['gat'] },
  crystal: { pref: ['suong_mu', 'gio_mat', 'may'], harsh: ['gat'] },
};

const builtPlants: Record<string, PlantDef> = {};

Object.entries(BASE_PLANTS).forEach(([id, info]) => {
  const tier = BASE_TIERS[id] ?? 0;
  const wCfg = ARCHETYPE_WEATHERS[id] || { pref: ['nang_nhe', 'nang'], harsh: ['gat'] };
  builtPlants[id] = {
    id,
    ...info,
    tier,
    preferredWeathers: wCfg.pref,
    harshWeathers: wCfg.harsh,
  };
});

EXTRA_ROWS.split('\n').forEach((row, idx) => {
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

  // Clearly longer growth duration for higher tiers (plus mild species variance)
  const days = TIER_DAY_BASE[tier] + (idx % 4);
  const wCfg =
    tier === 6
      ? { pref: ['suong_mu', 'gio_mat', 'nang_nhe'] as WeatherKey[], harsh: ['gat'] as WeatherKey[] }
      : ARCHETYPE_WEATHERS[archetype] || { pref: ['nang_nhe', 'may'] as WeatherKey[], harsh: ['gat'] as WeatherKey[] };
  builtPlants[id] = {
    id,
    n,
    e,
    tier,
    days,
    water: base ? base.water : archInfo[0],
    mix: base ? { ...base.mix } : { co: 1, xuong: 1, chuoi: 2 },
    tip: tier === 6
      ? `Giống Vĩnh Hằng thượng phẩm, rất hợp sương mù và gió mát.`
      : base
        ? `Giống đặc biệt, chăm tương tự ${base.n.toLowerCase()}.`
        : archInfo[1],
    preferredWeathers: wCfg.pref,
    harshWeathers: wCfg.harsh,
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
  ['Đạm (N) giúp cây phát triển mạnh phần nào?', ['Lá và thân', 'Hạt sỏi', 'Luống đất'], 0],
  ['Nên tưới cây lúc nào là tốt nhất?', ['Giữa trưa nắng gắt', 'Sáng sớm hoặc chiều mát', 'Khi đất đang ngập úng'], 1],
  ['Bộ phận nào hút nước và khoáng chất cho cây?', ['Hoa', 'Rễ', 'Quả'], 1],
  ['Lân (P) có vai trò chính nào đối với cây?', ['Kích thích rễ khỏe và ra hoa', 'Làm lá vàng nhanh', 'Ngăn cây hút nước'], 0],
  ['Kali (K) giúp ích gì khi cây sắp thu hoạch?', ['Giúp quả chắc, ngọt và chống chịu tốt', 'Làm thân cây yếu đi', 'Giảm màu sắc của hoa'], 0],
  ['Vì sao không nên tưới quá nhiều nước khiến đất úng?', ['Rễ thiếu oxy dễ bị thối', 'Cây sẽ lớn gấp đôi', 'Đất sẽ tự biến thành đá'], 0],
  ['Trong di truyền học, gen trội được biểu hiện khi nào?', ['Chỉ cần có 1 bản sao gen trội', 'Phải có 3 bản sao giống nhau', 'Chỉ khi trời mưa'], 0],
  ['Cây rau ăn lá như xà lách, rau muống cần nhiều nguyên tố nào?', ['Đạm (N)', 'Muối ăn', 'Sỏi cát'], 0],
  ['Cây họ đậu (như đậu que) có khả năng đặc biệt gì?', ['Tự cố định đạm nhờ vi khuẩn ở rễ', 'Không cần ánh sáng để sống', 'Tự tạo ra nhựa'], 0],
  ['Khi trời nắng gắt, độ ẩm trên luống đất sẽ thế nào?', ['Bốc hơi nhanh hơn bình thường', 'Tăng lên liên tục', 'Không thay đổi'], 0],
  ['Vỏ chuối ủ phân cung cấp dồi dào nguyên tố nào?', ['Kali (K)', 'Đạm (N)', 'Canxi công nghiệp'], 0],
  ['Bột xương là nguồn phân hữu cơ giàu chất nào?', ['Lân (P)', 'Đường tinh luyện', 'Tinh bột'], 0],
  ['Tại sao nên trồng hoa hướng dương ở nơi thoáng nắng?', ['Hoa ưa sáng để thân cứng và bông to', 'Hướng dương sợ ánh nắng', 'Để hoa đổi thành màu đen'], 0],
  ['Khi quả dâu tây chín, cần lưu ý điều gì?', ['Tránh để quả chạm đất ẩm dễ bị thối', 'Ngâm cả cây vào nước sôi', 'Cắt hết lá xanh'], 0],
  ['Việc ủ phân hữu cơ trước khi bón có tác dụng gì?', ['Phân hoai mục, dễ hấp thụ và không nóng rễ', 'Làm đất chua và hôi hơn', 'Giết chết vi sinh vật có lợi'], 0],
];

// Care Guide Books sold in Chợ quê!
export const CARE_BOOKS: CareBookDef[] = [
  {
    id: 'water_weather',
    title: 'Cẩm nang Tưới nước & Thời tiết',
    subtitle: 'Tập 1 · Khoa học độ ẩm',
    price: 45,
    desc: 'Mở khóa bảng nhu cầu nước & khí hậu thích hợp của cả 300 loài cây cùng dự báo 8 trạng thái thời tiết.',
  },
  {
    id: 'npk_compost',
    title: 'Bí kíp Phối & Ủ phân NPK',
    subtitle: 'Tập 2 · Dinh dưỡng đa hệ',
    price: 65,
    desc: 'Mở khóa công thức NPK chuẩn cho toàn bộ 300 loài cây cùng mẹo phối phân hoá học, vi sinh và khoáng.',
  },
  {
    id: 'genetics_breed',
    title: 'Sổ tay Di truyền & Lai tạo',
    subtitle: 'Tập 3 · Học thuyết Mendel',
    price: 95,
    desc: 'Giải thích chuyên sâu 8 đặc tính gen trội/lặn, quy tắc Đột phá 3 lần → Tiến hoá 5 sao và 30 công thức lai.',
  },
];

// --- Soil Pests & Diseases (Mối đe dọa) ---
export const THREATS: Record<ThreatKey, ThreatDef> = {
  sau_la: {
    id: 'sau_la',
    name: 'Sâu ăn lá',
    kind: 'Sâu bệnh',
    color: '#b45309',
    healthDrainPerHour: 0.08,
    growthPenalty: 0.65,
    cureCostCoin: 12,
    counterHelpers: ['chim_se', 'ech_xanh'],
    desc: 'Gặm lá non làm cây mất sức quang hợp và chậm lớn.',
  },
  rep_sap: {
    id: 'rep_sap',
    name: 'Rệp sáp',
    kind: 'Sâu bệnh',
    color: '#9333ea',
    healthDrainPerHour: 0.07,
    growthPenalty: 0.7,
    cureCostCoin: 14,
    counterHelpers: ['bo_rua', 'ech_xanh'],
    desc: 'Bám trắng thân hút nhựa khiến cây còi cọc.',
  },
  bo_tri: {
    id: 'bo_tri',
    name: 'Bọ trĩ',
    kind: 'Sâu bệnh',
    color: '#ca8a04',
    healthDrainPerHour: 0.06,
    growthPenalty: 0.72,
    cureCostCoin: 10,
    counterHelpers: ['chim_se', 'bo_rua', 'ech_xanh'],
    desc: 'Làm xoăn đọt non, rụng hoa khi nắng nóng kéo dài.',
  },
  nam_moc: {
    id: 'nam_moc',
    name: 'Nấm mốc xám',
    kind: 'Dịch bệnh',
    color: '#475569',
    healthDrainPerHour: 0.1,
    growthPenalty: 0.55,
    cureCostCoin: 18,
    counterHelpers: ['giun_dat', 'cu_meo'],
    desc: 'Phát triển nhanh khi đất ẩm quá cao kéo dài, dễ lây lan.',
  },
  dao_on: {
    id: 'dao_on',
    name: 'Bệnh đạo ôn',
    kind: 'Dịch bệnh',
    color: '#be123c',
    healthDrainPerHour: 0.12,
    growthPenalty: 0.5,
    cureCostCoin: 22,
    counterHelpers: ['cu_meo', 'ong_mat'],
    desc: 'Đốm cháy lan nhanh trên lá, khiến cây suy yếu rõ rệt.',
  },
  thoi_re: {
    id: 'thoi_re',
    name: 'Thối rễ đất',
    kind: 'Dịch bệnh',
    color: '#7c2d12',
    healthDrainPerHour: 0.11,
    growthPenalty: 0.45,
    cureCostCoin: 20,
    counterHelpers: ['giun_dat', 'ech_xanh'],
    desc: 'Xảy ra khi luống đất úng nước >92% quá lâu.',
  },
};
export const THREAT_KEYS = Object.keys(THREATS) as ThreatKey[];

// --- Beneficial Companion Species (Loài hỗ trợ) ---
export const HELPERS: Record<HelperKey, HelperDef> = {
  giun_dat: {
    id: 'giun_dat',
    name: 'Giun đất',
    role: 'Cải tạo đất',
    costCoin: 35,
    maxCount: 5,
    growthBonusPct: 6,
    moistSavePct: 7,
    counters: ['thoi_re', 'nam_moc'],
    desc: 'Đào hang giúp đất tơi xốp, giữ ẩm tự nhiên và ngăn thối rễ.',
  },
  chim_se: {
    id: 'chim_se',
    name: 'Chim sẻ',
    role: 'Bắt sâu trên tán',
    costCoin: 50,
    maxCount: 4,
    growthBonusPct: 4,
    moistSavePct: 0,
    counters: ['sau_la', 'bo_tri'],
    desc: 'Tự động bắt sâu ăn lá và bọ trĩ quanh luống đất.',
  },
  bo_rua: {
    id: 'bo_rua',
    name: 'Bọ rùa',
    role: 'Diệt rệp sáp',
    costCoin: 45,
    maxCount: 4,
    growthBonusPct: 3,
    moistSavePct: 0,
    counters: ['rep_sap', 'bo_tri'],
    desc: 'Thiên địch tự nhiên chuyên săn rệp sáp và bọ trĩ.',
  },
  ong_mat: {
    id: 'ong_mat',
    name: 'Ong mật',
    role: 'Thụ phấn',
    costCoin: 65,
    maxCount: 4,
    growthBonusPct: 10,
    moistSavePct: 0,
    counters: ['dao_on'],
    desc: 'Thụ phấn giúp toàn bộ luống đất lớn nhanh và tăng tỷ lệ lai thành công.',
  },
  buom_phan: {
    id: 'buom_phan',
    name: 'Bướm phấn',
    role: 'Đột biến & Thụ phấn',
    costCoin: 75,
    maxCount: 4,
    growthBonusPct: 6,
    moistSavePct: 0,
    counters: ['bo_tri', 'sau_la'],
    desc: 'Chao lượn quanh hoa, tăng tỷ lệ thụ phấn và kích hoạt đột biến hiếm khi lai tạo.',
  },
  ech_xanh: {
    id: 'ech_xanh',
    name: 'Ếch xanh',
    role: 'Bảo vệ luống ẩm',
    costCoin: 55,
    maxCount: 3,
    growthBonusPct: 4,
    moistSavePct: 5,
    counters: ['sau_la', 'rep_sap', 'bo_tri', 'thoi_re'],
    desc: 'Canh gác luống ẩm, săn côn trùng hại và giữ cân bằng sinh thái.',
  },
  cu_meo: {
    id: 'cu_meo',
    name: 'Cú mèo',
    role: 'Canh vườn đêm',
    costCoin: 80,
    maxCount: 2,
    growthBonusPct: 5,
    moistSavePct: 3,
    counters: ['nam_moc', 'dao_on'],
    desc: 'Tuần tra ban đêm, phát hiện sớm và đẩy lùi dịch bệnh lây lan.',
  },
};
export const HELPER_KEYS = Object.keys(HELPERS) as HelperKey[];

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'tk1', category: 'tickets', name: '1 Vé quay thẻ', desc: 'Quay 1 lần trong Vòng quay thẻ cây.', cost: { coin: 50 }, gain: { tk: 1 } },
  { id: 'tk5', category: 'tickets', name: '5 Vé quay thẻ', desc: 'Gói tiết kiệm 15 xu cho người thích sưu tầm.', cost: { coin: 235 }, gain: { tk: 5 } },
  { id: 'tk10', category: 'tickets', name: '10 Vé quay thẻ', desc: 'Ưu đãi 50 xu — đủ quay 10 lần bảo hiểm Hiếm.', cost: { coin: 450 }, gain: { tk: 10 } },
  { id: 'water10', category: 'care', name: '10 Giọt nước mát', desc: 'Bổ sung nguồn nước tưới sạch cho khu vườn.', cost: { coin: 18 }, gain: { water: 10 } },
  { id: 'water25', category: 'care', name: '25 Giọt nước suối', desc: 'Đủ tưới cả vườn trong nhiều ngày nắng gắt.', cost: { coin: 40 }, gain: { water: 25 } },
  { id: 'universal', category: 'care', name: 'Phân vạn năng', desc: 'Hợp hoàn hảo với mọi loài cây, giúp lớn vọt +1.5 ngày.', cost: { coin: 38 }, gain: { universal: 1 } },
  { id: 'boost', category: 'care', name: 'Thuốc tăng tốc sinh trưởng', desc: 'Dùng trực tiếp cho 1 cây để tiến thêm +2 ngày ngay lập tức.', cost: { coin: 65 }, gain: { boost: 1 } },
  { id: 'boost3', category: 'care', name: 'Bộ 3 Thuốc tăng tốc', desc: 'Rất hữu ích cho cây Sử thi, Huyền thoại và Thần thoại.', cost: { coin: 180 }, gain: { boost: 3 } },
  { id: 'mat_pack', category: 'materials', name: 'Bộ nguyên liệu (mỗi loại 3)', desc: 'Gồm 3 cỏ vụn (N), 3 bột xương (P), 3 vỏ chuối (K).', cost: { coin: 22 }, gain: { co: 3, xuong: 3, chuoi: 3 } },
  { id: 'co5', category: 'materials', name: '5 Cỏ vụn (N)', desc: 'Giàu đạm, tốt cho rau ăn lá và cây thân vươn.', cost: { coin: 14 }, gain: { co: 5 } },
  { id: 'xuong5', category: 'materials', name: '5 Bột xương (P)', desc: 'Giàu lân, giúp rễ chắc khỏe và kích ra hoa.', cost: { coin: 14 }, gain: { xuong: 5 } },
  { id: 'chuoi5', category: 'materials', name: '5 Vỏ chuối (K)', desc: 'Giàu kali, giúp đậu quả to ngọt và màu đẹp.', cost: { coin: 14 }, gain: { chuoi: 5 } },
  { id: 'mat_to_tk', category: 'exchange', name: 'Đổi nguyên liệu lấy 1 Vé', desc: 'Tận dụng nguyên liệu ủ phân dư để quay thẻ mới.', cost: { co: 5, xuong: 5, chuoi: 5 }, gain: { tk: 1 } },
  { id: 'tk_to_coin', category: 'exchange', name: 'Đổi 1 Vé lấy 65 xu', desc: 'Cần xu gấp để mua sách chăm cây hoặc mở ô đất.', cost: { tk: 1 }, gain: { coin: 65 } },
  { id: 'ess_to_tk', category: 'exchange', name: 'Đổi 30 Tinh chất → 2 Vé', desc: 'Tinh chất thu được khi tách thẻ dư hoặc hoàn thành đơn chợ.', cost: { essence: 30 }, gain: { tk: 2 } },
  { id: 'box_good_rare', category: 'exchange', name: 'Hộp hạt giống Hiếm', desc: 'Mở ngay 1 thẻ cây từ cấp Tốt đến Sử thi (ưu tiên thẻ mới!).', cost: { essence: 50 }, gain: {}, mysteryBox: 'good_rare' },
  { id: 'box_epic_plus', category: 'exchange', name: 'Hộp hạt giống Huyền bí', desc: 'Chắc chắn nhận 1 thẻ từ Sử thi đến Vĩnh Hằng!', cost: { essence: 150 }, gain: {}, mysteryBox: 'epic_plus' },
  { id: 'mineral_dust_buy', category: 'materials', name: '2 Phụ gia Khoáng', desc: 'Nguyên liệu quan trọng để chế tạo phân hoá học, vi sinh và khoáng.', cost: { coin: 48 }, gain: { mineral_dust: 2 } },
  { id: 'skill_special_orb_buy', category: 'materials', name: '2 Lõi Tuyệt Kỹ', desc: 'Nâng cấp Kĩ năng Đặc biệt (Lv.1 → Lv.10) cho mọi loài cây.', cost: { coin: 65, essence: 10 }, gain: { skill_special_orb: 2 } },
  { id: 'skill_active_blade_buy', category: 'materials', name: '2 Ấn Chủ Động', desc: 'Nâng cấp Kĩ năng Chủ động (Lv.1 → Lv.10) cho mọi loài cây.', cost: { coin: 55, essence: 8 }, gain: { skill_active_blade: 2 } },
  { id: 'skill_passive_root_buy', category: 'materials', name: '2 Mầm Bị Động', desc: 'Nâng cấp Kĩ năng Bị động (Lv.1 → Lv.10) cho mọi loài cây.', cost: { coin: 55, essence: 8 }, gain: { skill_passive_root: 2 } },
  { id: 'skill_support_dew_buy', category: 'materials', name: '2 Sương Hỗ Trợ', desc: 'Nâng cấp Kĩ năng Phụ (Lv.1 → Lv.10) cho mọi loài cây.', cost: { coin: 55, essence: 8 }, gain: { skill_support_dew: 2 } },
  { id: 'skill_codex_buy', category: 'materials', name: '1 Cổ Ngữ Kĩ Năng', desc: 'Nguyên liệu quý hiếm dùng khi nâng cấp bất kỳ kĩ năng nào từ Lv.5 → Lv.10.', cost: { coin: 130, essence: 28 }, gain: { skill_codex: 1 } },
  { id: 'skill_bundle_buy', category: 'materials', name: 'Rương Nguyên Liệu Kĩ Năng', desc: 'Gồm 2 Lõi Tuyệt Kỹ, 2 Ấn Chủ Động, 2 Mầm Bị Động, 2 Sương Hỗ Trợ & 1 Cổ Ngữ.', cost: { coin: 280, essence: 50 }, gain: { skill_special_orb: 2, skill_active_blade: 2, skill_passive_root: 2, skill_support_dew: 2, skill_codex: 1 } },
  { id: 'star_sap_ex', category: 'exchange', name: 'Đổi 45 Tinh chất → Nhựa Sao', desc: 'Dùng cho Đột phá bậc 1–3 và Tiến hoá 1★–3★.', cost: { essence: 45 }, gain: { star_sap: 1 } },
  { id: 'chrono_shard_ex', category: 'exchange', name: 'Đổi 90 Tinh chất → Cổ Thạch', desc: 'Dùng cho Đột phá bậc 2–3 và Tiến hoá cấp cao.', cost: { essence: 90 }, gain: { chrono_shard: 1 } },
  { id: 'moon_dust_buy', category: 'mutation', name: 'Bụi Trăng (Đột biến Phát sáng)', desc: 'Kích hoạt biến thể Phát sáng rực rỡ khi thụ phấn trong Phòng di truyền.', cost: { coin: 120, essence: 15 }, gain: { moon_dust: 1 } },
  { id: 'crystal_dew_buy', category: 'mutation', name: 'Tinh Thể Sương (Đột biến Pha lê)', desc: 'Mô phỏng khí hậu mưa bão lạnh giá, tăng mạnh tỷ lệ biến thể Pha lê.', cost: { coin: 150, essence: 22 }, gain: { crystal_dew: 1 } },
  { id: 'ancient_compost_buy', category: 'mutation', name: 'Phân Cổ Đại (Đột biến Cổ đại)', desc: 'Đánh thức đoạn gen tiền sử, mở khóa biến thể Cổ đại quý hiếm.', cost: { coin: 190, essence: 30 }, gain: { ancient_compost: 1 } },
];

// 30 Expanded Crossbreeding Recipes!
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
  { id: 'r_rauden', parentA: 'raumuong', parentB: 'cuden', resultId: 'rauden', hint: 'Rau nước xanh + sắc đỏ tím củ dền' },
  { id: 'r_suploxanh', parentA: 'bapcai', parentB: 'caingot', resultId: 'suploxanh', hint: 'Bắp cải + cải ngọt xanh đậm' },
  { id: 'r_cachuaden', parentA: 'cachua', parentB: 'catim', resultId: 'cachuaden', hint: 'Cà chua + sắc tím cà tím' },
  { id: 'r_cachuavang', parentA: 'cachua', parentB: 'otvang', resultId: 'cachuavang', hint: 'Cà chua đỏ + gen vàng của ớt vàng' },
  { id: 'r_baptim', parentA: 'bap', parentB: 'catim', resultId: 'baptim', hint: 'Hạt bắp + gen sắc tố tím' },
  { id: 'r_bixanh', parentA: 'bido', parentB: 'dualeo', resultId: 'bixanh', hint: 'Bí đỏ + dây leo dưa leo' },
  { id: 'r_hanhtim', parentA: 'hanh', parentB: 'catim', resultId: 'hanhtim', hint: 'Hành lá + sắc tím cà tím' },
  { id: 'r_hd_do', parentA: 'huongduong', parentB: 'hoahong', resultId: 'hd_do', hint: 'Hướng dương + sắc đỏ hoa hồng' },
  { id: 'r_cucvantho', parentA: 'cuc', parentB: 'huongduong', resultId: 'cucvantho', hint: 'Cúc họa mi + vàng rực hướng dương' },
  { id: 'r_hongvang', parentA: 'hoahong', parentB: 'cucvantho', resultId: 'hongvang', hint: 'Hoa hồng + sắc vàng vạn thọ' },
  { id: 'r_hongphan', parentA: 'hoahong', parentB: 'dautay', resultId: 'hongphan', hint: 'Hoa hồng + sắc hồng dâu tây' },
  { id: 'r_dualuoi', parentA: 'duahau', parentB: 'bido', resultId: 'dualuoi', hint: 'Dưa hấu ngọt + vỏ vân bí đỏ' },
  { id: 'r_sentrang', parentA: 'sen', parentB: 'tuliptrang', resultId: 'sentrang', hint: 'Sen hồng + sắc trắng tulip' },
  { id: 'r_cuchong', parentA: 'cuc', parentB: 'hoadao', resultId: 'cuchong', hint: 'Cúc họa mi + cánh hồng hoa đào' },
  { id: 'r_oihong', parentA: 'tao', parentB: 'dautay', resultId: 'oihong', hint: 'Táo giòn + ruột hồng dâu tây' },
  { id: 'r_tulipden', parentA: 'tulip', parentB: 'catim', resultId: 'tulipden', hint: 'Tulip thanh tao + gen đậm màu' },
  { id: 'r_dautam', parentA: 'dautay', parentB: 'baptim', resultId: 'dautam', hint: 'Dâu tây + gen tím sẫm' },
  { id: 'r_thanhlongvang', parentA: 'thanhlong', parentB: 'xoai', resultId: 'thanhlongvang', hint: 'Thanh long + sắc vàng xoài' },
  { id: 'r_hongxanh', parentA: 'hoahong', parentB: 'oaihuong', resultId: 'hongxanh', hint: 'Hoa hồng + sắc tím oải hương lạnh' },
  { id: 'r_hongden', parentA: 'tulipden', parentB: 'hoahong', resultId: 'hongden', hint: 'Tulip đen + hoa hồng' },
  { id: 'r_senvang', parentA: 'sen', parentB: 'mai', resultId: 'senvang', hint: 'Sen hồng tinh khiết + vàng hoa mai' },
  { id: 'r_senngoc', parentA: 'sen', parentB: 'hongxanh', resultId: 'senngoc', hint: 'Sen + gen xanh ngọc lam' },
  { id: 'r_anhdaovang', parentA: 'anhdao', parentB: 'mai', resultId: 'anhdaovang', hint: 'Anh đào + hoa mai vàng' },
  { id: 'r_dautrang', parentA: 'dautay', parentB: 'cucaitrang', resultId: 'dautrang', hint: 'Dâu tây mọng + gen bạch tạng trắng' },
  { id: 'r_lienhoa', parentA: 'senvang', parentB: 'ot', resultId: 'lienhoa', hint: 'Sen vàng linh thiêng + ngọn lửa ớt' },
  { id: 'r_lienhoabang', parentA: 'senngoc', parentB: 'dautrang', resultId: 'lienhoabang', hint: 'Sen ngọc bích + băng tuyết dâu trắng' },
  { id: 'r_phale', parentA: 'huongduong', parentB: 'hongxanh', resultId: 'phale', hint: 'Hướng dương + gen xanh lam huyền thoại' },
  { id: 'r_nguyetque', parentA: 'anhdao', parentB: 'hongden', resultId: 'nguyetque', hint: 'Anh đào tiên + bóng đêm hoa hồng đen' },
];

export const WEEKLY_QUESTS: WeeklyQuestDef[] = [
  { id: 'harvest', title: 'Thu hoạch 12 cây chín', target: 12, reward: { tk: 2, coin: 85, star_sap: 1 } },
  { id: 'water', title: 'Tưới nước 24 lần', target: 24, reward: { water: 16, coin: 50, universal: 1 } },
  { id: 'roll', title: 'Quay 15 thẻ hạt giống', target: 15, reward: { tk: 3, essence: 40 } },
  { id: 'sell', title: 'Bán 12 nông sản ở Chợ', target: 12, reward: { coin: 130, boost: 1, mineral_dust: 2 } },
  { id: 'breed', title: 'Thực hiện 3 lần lai giống', target: 3, reward: { tk: 2, essence: 45, star_sap: 1 } },
  { id: 'mix', title: 'Ủ 4 mẻ phân đa hệ', target: 4, reward: { co: 5, xuong: 5, chuoi: 5, mineral_dust: 2 } },
  { id: 'upgrade', title: 'Nâng 4 cấp gen di truyền', target: 4, reward: { tk: 2, essence: 35, chrono_shard: 1 } },
  { id: 'orders', title: 'Giao 5 đơn hàng thương lái', target: 5, reward: { tk: 3, coin: 160, star_sap: 1 } },
  { id: 'shards', title: 'Ghép 2 thẻ từ mảnh quay', target: 2, reward: { tk: 3, essence: 50, chrono_shard: 1 } },
  { id: 'specialFert', title: 'Bón 3 lần phân chuyên dụng', target: 3, reward: { coin: 100, bio_shield: 1, mineral_gold: 1 } },
  { id: 'breakthrough', title: 'Thực hiện 1 Đột phá / Tiến hoá', target: 1, reward: { tk: 4, ether_dew: 1, essence: 80 } },
];

export const NPC_NAMES = [
  'Bà Tư Hàng Rau',
  'Chú Bảy Trái Cây',
  'Cô Út Tiệm Hoa',
  'Bác Hai Tạp Hóa',
  'Anh Minh Đầu Bếp',
  'Chị Lan Trà Thảo Mộc',
];

export const PLOT_UNLOCK_COSTS = [0, 0, 0, 30, 55, 85, 130, 190, 270, 380, 520, 700];
export const MAX_PLOTS = 12;
export const BREED_COST = { coin: 35, water: 2 };

export const SHARDS_PER_CARD = 4;
export const GACHA_SHARD_DROP_CHANCE = 25; // % per pull
export const MAX_GENE_TOTAL = 40;
export const MAX_BREAKTHROUGH = 3;
export const MAX_EVOLUTION = 5;

export const SPECIAL_MAT_KEYS: import('./types').SpecialMaterialKey[] = [
  'star_sap',
  'chrono_shard',
  'ether_dew',
  'mineral_dust',
];

export const SKILL_MAT_KEYS: import('./types').SkillMaterialKey[] = [
  'skill_special_orb',
  'skill_active_blade',
  'skill_passive_root',
  'skill_support_dew',
  'skill_codex',
];

export const SKILL_MATS: Record<
  import('./types').SkillMaterialKey,
  { name: string; color: string; desc: string; forKind?: 'special' | 'active' | 'passive' | 'support' }
> = {
  skill_special_orb: {
    name: 'Lõi Tuyệt Kỹ',
    color: '#d97706',
    forKind: 'special',
    desc: 'Ngọc năng lượng cô đặc, dùng nâng cấp Kĩ năng Đặc biệt của mọi loài cây.',
  },
  skill_active_blade: {
    name: 'Ấn Chủ Động',
    color: '#dc2626',
    forKind: 'active',
    desc: 'Ấn chiến đấu sắc bén, dùng nâng cấp Kĩ năng Chủ động của mọi loài cây.',
  },
  skill_passive_root: {
    name: 'Mầm Bị Động',
    color: '#15803d',
    forKind: 'passive',
    desc: 'Mầm sống bền bỉ, dùng nâng cấp Kĩ năng Bị động của mọi loài cây.',
  },
  skill_support_dew: {
    name: 'Sương Hỗ Trợ',
    color: '#0284c7',
    forKind: 'support',
    desc: 'Giọt sương thanh khiết, dùng nâng cấp Kĩ năng Phụ / Hỗ trợ của mọi loài cây.',
  },
  skill_codex: {
    name: 'Cổ Ngữ Kĩ Năng',
    color: '#7c3aed',
    desc: 'Trang sách cổ quý giá, bắt buộc khi nâng bất kỳ kĩ năng nào từ cấp 5 lên cấp 10.',
  },
};

export const SPECIAL_MATS: Record<
  import('./types').SpecialMaterialKey,
  { name: string; color: string; desc: string }
> = {
  star_sap: {
    name: 'Nhựa Sao',
    color: '#d97706',
    desc: 'Tinh nhựa lấp lánh rớt khi hái cây, làm nhiệm vụ hoặc giao đơn chợ. Dùng để Đột phá và Tiến hoá.',
  },
  chrono_shard: {
    name: 'Cổ Thạch',
    color: '#6366f1',
    desc: 'Mảnh khoáng cổ xưa thu từ cây Hiếm+, nhiệm vụ tuần và chợ quê. Cần cho Đột phá cao & Tiến hoá.',
  },
  ether_dew: {
    name: 'Sương Vĩnh Hằng',
    color: '#0284c7',
    desc: 'Giọt sương bạch kim quý giá dùng để Tiến hoá 3★–5★ và nâng tầm giống cây đỉnh cao.',
  },
  mineral_dust: {
    name: 'Phụ gia Khoáng',
    color: '#0d9488',
    desc: 'Bột vi lượng tự nhiên dùng trong Xưởng ủ để chế tạo phân hoá học, vi sinh và khoáng.',
  },
};

export const FERTILIZER_KEYS: import('./types').FertilizerKey[] = [
  'chem_fast',
  'bio_shield',
  'mineral_gold',
  'organic_prime',
];

export const FERTILIZERS: Record<
  import('./types').FertilizerKey,
  import('./types').FertilizerDef
> = {
  chem_fast: {
    id: 'chem_fast',
    name: 'Phân hoá học NPK+',
    category: 'Hoá học',
    color: '#0284c7',
    fermentHours: 4,
    growthDays: 2.6,
    healthGain: 0.2,
    moistBonus: -8,
    dropBonusPct: 8,
    cost: { co: 2, xuong: 1, mineral_dust: 1, coin: 16 },
    desc: 'Ủ siêu tốc (4h), thúc lớn vọt +2.6 ngày nhưng làm đất giảm nhẹ 8% ẩm.',
  },
  bio_shield: {
    id: 'bio_shield',
    name: 'Phân vi sinh',
    category: 'Sinh học',
    color: '#16a34a',
    fermentHours: 8,
    growthDays: 1.4,
    healthGain: 2,
    moistBonus: 18,
    cureThreat: true,
    dropBonusPct: 20,
    cost: { co: 2, chuoi: 2, mineral_dust: 1, coin: 14 },
    desc: 'Diệt sạch sâu bệnh, hồi +2 sức khoẻ, giữ ẩm +18% và tăng 20% rớt nguyên liệu Đột phá.',
  },
  mineral_gold: {
    id: 'mineral_gold',
    name: 'Phân khoáng vi lượng',
    category: 'Khoáng vi lượng',
    color: '#d97706',
    fermentHours: 10,
    growthDays: 1.8,
    healthGain: 1.1,
    moistBonus: 6,
    dropBonusPct: 35,
    cost: { xuong: 2, chuoi: 1, mineral_dust: 2, coin: 22 },
    desc: 'Bổ sung khoáng quý: tăng +1.8 ngày sinh trưởng và +35% cơ hội rớt Nhựa Sao / Cổ Thạch.',
  },
  organic_prime: {
    id: 'organic_prime',
    name: 'Phân hữu cơ tinh chọn',
    category: 'Hữu cơ đặc biệt',
    color: '#65a30d',
    fermentHours: 6,
    growthDays: 2.1,
    healthGain: 1.5,
    moistBonus: 15,
    cureThreat: true,
    dropBonusPct: 18,
    cost: { co: 2, xuong: 2, chuoi: 2, coin: 24 },
    desc: 'Cân bằng hoàn hảo cả N-P-K: +2.1 ngày lớn, hồi sức khoẻ, trị bệnh và giữ ẩm lâu.',
  },
};

export const SPECIAL_TRAITS: import('./types').SpecialTraitDef[] = [
  {
    id: 'solar_core',
    name: 'Quang Năng Vĩnh Cửu',
    short: 'Quang năng',
    color: '#d97706',
    desc: 'Tăng mạnh tốc độ quang hợp bất chấp nắng nhẹ hay nhiều mây.',
    growthPct: 18,
    sellPct: 8,
    moistSavePct: 6,
    dropPct: 6,
    healthResistPct: 8,
  },
  {
    id: 'dew_pulse',
    name: 'Sương Mai Hồi Phục',
    short: 'Hồi ẩm',
    color: '#0284c7',
    desc: 'Tự giữ ẩm rễ bền bỉ và làm chậm hao hụt sức khoẻ khi trời khắc nghiệt.',
    growthPct: 8,
    sellPct: 10,
    moistSavePct: 22,
    dropPct: 8,
    healthResistPct: 16,
  },
  {
    id: 'golden_vein',
    name: 'Lộc Vàng Nhân Đôi',
    short: 'Lộc vàng',
    color: '#ca8a04',
    desc: 'Kết tinh dưỡng chất quý, tăng giá bán nông sản và cơ hội rớt Nhựa Sao.',
    growthPct: 6,
    sellPct: 28,
    moistSavePct: 5,
    dropPct: 18,
    healthResistPct: 6,
  },
  {
    id: 'iron_root',
    name: 'Rễ Sắt Bất Hoại',
    short: 'Rễ sắt',
    color: '#059669',
    desc: 'Bộ rễ siêu khoẻ giúp chống sâu bệnh, úng nước và rút ngắn chu kỳ chín.',
    growthPct: 12,
    sellPct: 12,
    moistSavePct: 14,
    dropPct: 10,
    healthResistPct: 24,
  },
  {
    id: 'star_bloom',
    name: 'Hoa Tinh Tú',
    short: 'Tinh tú',
    color: '#7c3aed',
    desc: 'Tăng mạnh khả năng rớt Cổ Thạch, Sương Vĩnh Hằng và giá trị đấu giá.',
    growthPct: 10,
    sellPct: 20,
    moistSavePct: 8,
    dropPct: 24,
    healthResistPct: 10,
  },
  {
    id: 'chrono_sap',
    name: 'Dòng Nhựa Thời Gian',
    short: 'Tăng tốc',
    color: '#0d9488',
    desc: 'Đẩy nhanh tiến trình sinh trưởng mỗi giờ và tăng đều mọi chỉ số.',
    growthPct: 22,
    sellPct: 10,
    moistSavePct: 8,
    dropPct: 10,
    healthResistPct: 10,
  },
];

export const BREAKTHROUGH_COSTS: Array<Partial<Record<ResourceKey, number>>> = [
  { star_sap: 2, essence: 60, coin: 120 },
  { star_sap: 3, chrono_shard: 2, essence: 110, coin: 220 },
  { star_sap: 4, chrono_shard: 3, ether_dew: 1, essence: 180, coin: 360 },
];

export const EVOLUTION_COSTS: Array<Partial<Record<ResourceKey, number>>> = [
  { star_sap: 3, chrono_shard: 2, essence: 150, coin: 280 },
  { star_sap: 4, chrono_shard: 3, essence: 210, coin: 420 },
  { star_sap: 5, chrono_shard: 4, ether_dew: 1, essence: 290, coin: 600 },
  { star_sap: 6, chrono_shard: 5, ether_dew: 2, essence: 390, coin: 820 },
  { star_sap: 8, chrono_shard: 6, ether_dew: 3, essence: 520, coin: 1100 },
];

// --- Mutations & Environmental Genetics ---
export const MUTATION_KEYS: MutationKey[] = ['none', 'luminous', 'crystal', 'ancient'];
export const MUTATION_ITEM_KEYS: MutationItemKey[] = ['moon_dust', 'crystal_dew', 'ancient_compost'];

export const MUTATIONS: Record<MutationKey, MutationDef> = {
  none: {
    id: 'none',
    name: 'Nguyên bản',
    short: 'Gốc',
    envLabel: 'Thông thường',
    color: '#6b7280',
    priceMult: 1,
    exhibitionBonus: 0,
    desc: 'Giống thuần tự nhiên chưa có biến dị ngoại cảnh.',
  },
  luminous: {
    id: 'luminous',
    name: 'Phát sáng',
    short: 'Ánh trăng',
    triggerItem: 'moon_dust',
    envLabel: 'Đêm trăng tròn hoặc Bụi Trăng',
    color: '#0d9488',
    priceMult: 1.65,
    exhibitionBonus: 26,
    desc: 'Tán lá phát ánh huỳnh quang xanh ngọc dịu mắt vào ban đêm.',
  },
  crystal: {
    id: 'crystal',
    name: 'Pha lê',
    short: 'Tinh thể',
    triggerItem: 'crystal_dew',
    envLabel: 'Trời mưa bão hoặc Tinh Thể Sương',
    color: '#0284c7',
    priceMult: 2.1,
    exhibitionBonus: 36,
    desc: 'Gân lá trong suốt lấp lánh như băng sương pha lê.',
  },
  ancient: {
    id: 'ancient',
    name: 'Cổ đại',
    short: 'Cổ thụ',
    triggerItem: 'ancient_compost',
    envLabel: 'Nắng gắt / hiếm hoặc Phân Cổ Đại',
    color: '#b45309',
    priceMult: 2.6,
    exhibitionBonus: 48,
    desc: 'Sắc vàng rêu đồng cổ kính mang dấu ấn thực vật ngàn năm.',
  },
};

export const LEAF_TINT_PRESETS: Array<{ label: string; hue: number; swatch: string }> = [
  { label: 'Xanh gốc', hue: 0, swatch: '#4d9a32' },
  { label: 'Ngọc lam', hue: 55, swatch: '#0d9488' },
  { label: 'Xanh băng', hue: 95, swatch: '#0284c7' },
  { label: 'Tím oải hương', hue: 145, swatch: '#7c3aed' },
  { label: 'Hổ phách thu', hue: -55, swatch: '#d97706' },
  { label: 'Hồng phấn', hue: -110, swatch: '#db2777' },
];

export const COLLECTOR_NAMES = [
  'Tiến sĩ Minh Khuê',
  'Ông Ba Hoa Lan',
  'Nghệ nhân Hoàng Nam',
  'Cô Mai Sưu Tầm',
  'Lão nông Tư Râu',
  'Nhà thực vật Hải Đăng',
  'Bà Sáu Vườn Cổ',
  'Anh Khoa Đột Biến',
];

export const EXHIBITION_THEMES: ExhibitionTheme[] = [
  {
    id: 'brightest',
    title: 'Đột biến tỏa sáng đẹp nhất',
    desc: 'Ưu tiên giống cây mang biến thể Phát sáng, Pha lê hoặc Cổ đại có chỉ số đột biến cao.',
    focusLabel: 'Đột biến & Ngoại hình',
  },
  {
    id: 'rarest_color',
    title: 'Hoa & lá có màu sắc hiếm nhất',
    desc: 'Chấm điểm cao cho cây có sắc lá cấy ghép độc lạ và thuộc bậc hiếm Sử thi trở lên.',
    focusLabel: 'Sắc lá & Độ hiếm',
  },
  {
    id: 'pure_lineage',
    title: 'Phả hệ thuần chủng nhất',
    desc: 'Tôn vinh cá thể có thế hệ F2–Fn sâu và độ thuần chủng cao cùng hệ gen ổn định.',
    focusLabel: 'Thuần chủng & Thế hệ',
  },
  {
    id: 'odd_shape',
    title: 'Cây có hình dáng kỳ dị nhất',
    desc: 'Kết hợp điểm đột biến ngoại cảnh, tổng cấp gen và bậc giống độc đáo.',
    focusLabel: 'Cấp gen & Kỳ dị',
  },
];

export const RESTORATION_ZONES: RestorationZoneDef[] = [
  {
    id: 'desert_oasis',
    title: 'Ốc đảo Nắng Cháy',
    botanist: 'Tiến sĩ Minh Khuê',
    story: 'Vùng cát khô cằn mất dần thảm thực vật. Chúng tôi cần giống cây rễ sâu, chịu hạn bền bỉ để giữ nước.',
    requirementLabel: 'Chịu hạn (d) ≥ cấp 2',
    minTraitIdx: 4,
    minTraitLevel: 2,
    reward: { coin: 160, tk: 2, essence: 30, moon_dust: 1 },
    colorFrom: '#d99a52',
    colorTo: '#e8c48d',
    doneFrom: '#5fa34b',
    doneTo: '#a7d484',
  },
  {
    id: 'salt_marsh',
    title: 'Đầm Ngập Mặn Ven Biển',
    botanist: 'Nhà thực vật Hải Đăng',
    story: 'Nước mặn xâm thực khiến nhiều loài héo úa. Hãy lai tạo giống cây kháng bệnh dẻo dai hoặc ưa ẩm mạnh.',
    requirementLabel: 'Kháng bệnh (r) ≥ cấp 2',
    minTraitIdx: 5,
    minTraitLevel: 2,
    reward: { coin: 200, tk: 2, essence: 40, crystal_dew: 1 },
    colorFrom: '#6f8791',
    colorTo: '#b3c1c4',
    doneFrom: '#2d8a7e',
    doneTo: '#86cfc2',
  },
  {
    id: 'rocky_hill',
    title: 'Đồi Đá Khô Cằn',
    botanist: 'Lão nông Tư Râu',
    story: 'Đất nghèo dinh dưỡng trên sườn đồi cần một giống cây Phát sáng để thu hút côn trùng thụ phấn ban đêm.',
    requirementLabel: 'Cá thể đột biến Phát sáng',
    requiredMutation: 'luminous',
    reward: { coin: 240, tk: 3, essence: 50, crystal_dew: 1 },
    colorFrom: '#8b8378',
    colorTo: '#c2b9ac',
    doneFrom: '#3f7d2e',
    doneTo: '#8cc99f',
  },
  {
    id: 'mist_forest',
    title: 'Rừng Sương Mù',
    botanist: 'Cô Mai Sưu Tầm',
    story: 'Sương lạnh bao phủ quanh năm làm cây ngừng phát triển. Chỉ cá thể Pha lê mới tỏa tán sắc kích thích quang hợp.',
    requirementLabel: 'Cá thể đột biến Pha lê',
    requiredMutation: 'crystal',
    reward: { coin: 320, tk: 4, essence: 70, ancient_compost: 1 },
    colorFrom: '#586d80',
    colorTo: '#9db1c4',
    doneFrom: '#0369a1',
    doneTo: '#7dd3fc',
  },
  {
    id: 'volcanic_isle',
    title: 'Đảo Tro Núi Lửa',
    botanist: 'Nghệ nhân Hoàng Nam',
    story: 'Lớp đất bazan khắc nghiệt cần một giống cây Cổ đại thuần chủng để tái sinh toàn bộ hệ sinh thái hòn đảo.',
    requirementLabel: 'Cá thể đột biến Cổ đại',
    requiredMutation: 'ancient',
    reward: { coin: 500, tk: 6, essence: 120, ancient_compost: 1, moon_dust: 1 },
    colorFrom: '#5c463d',
    colorTo: '#9e7866',
    doneFrom: '#b45309',
    doneTo: '#fde68a',
  },
];

export const MAX_LEGACY_SLOTS = 6;

// --- Expanded 30-Day Check-In Reward Calendar ---
export const CHECKIN_REWARDS: CheckinRewardDef[] = [
  { day: 1, rewards: { tk: 1, coin: 30, water: 5 } },
  { day: 2, rewards: { coin: 40, co: 3, xuong: 3, chuoi: 3 } },
  { day: 3, rewards: { tk: 1, essence: 15, water: 6 } },
  { day: 4, rewards: { coin: 55, chem_fast: 1, water: 5 } },
  { day: 5, rewards: { tk: 2, essence: 20, coin: 45 } },
  { day: 6, rewards: { boost: 1, mineral_dust: 1, skill_active_blade: 2, coin: 50 } },
  { day: 7, label: 'Rương tuần 1', milestone: true, rewards: { tk: 4, coin: 120, essence: 40, universal: 1, skill_special_orb: 2, water: 10 } },
  { day: 8, rewards: { coin: 60, co: 4, xuong: 4, chuoi: 4, skill_passive_root: 1 } },
  { day: 9, rewards: { tk: 2, water: 8, star_sap: 1, skill_support_dew: 1 } },
  { day: 10, rewards: { essence: 30, bio_shield: 1, coin: 65 } },
  { day: 11, rewards: { tk: 2, ether_dew: 1, coin: 60, skill_active_blade: 2 } },
  { day: 12, rewards: { boost: 1, mineral_gold: 1, water: 8, skill_passive_root: 2 } },
  { day: 13, rewards: { tk: 2, essence: 35, chrono_shard: 1, skill_support_dew: 2 } },
  { day: 14, label: 'Rương tuần 2', milestone: true, rewards: { tk: 5, coin: 180, essence: 65, universal: 1, moon_dust: 1, skill_special_orb: 3, skill_codex: 1 } },
  { day: 15, rewards: { coin: 80, essence: 35, co: 5, xuong: 5, chuoi: 5 } },
  { day: 16, rewards: { tk: 2, organic_prime: 1, coin: 75, skill_active_blade: 2 } },
  { day: 17, rewards: { boost: 2, water: 10, mineral_dust: 2, skill_passive_root: 2 } },
  { day: 18, rewards: { tk: 2, essence: 45, star_sap: 1, skill_support_dew: 2 } },
  { day: 19, rewards: { coin: 95, chem_fast: 1, bio_shield: 1, skill_special_orb: 2 } },
  { day: 20, rewards: { tk: 3, essence: 50, ether_dew: 1, skill_codex: 1 } },
  { day: 21, label: 'Rương tuần 3', milestone: true, rewards: { tk: 6, coin: 240, essence: 90, universal: 2, crystal_dew: 1, skill_special_orb: 3, skill_codex: 1 } },
  { day: 22, rewards: { coin: 100, co: 6, xuong: 6, chuoi: 6, skill_active_blade: 3 } },
  { day: 23, rewards: { tk: 3, essence: 55, chrono_shard: 1, skill_passive_root: 3 } },
  { day: 24, rewards: { boost: 2, mineral_gold: 1, coin: 110, skill_support_dew: 3 } },
  { day: 25, rewards: { tk: 3, essence: 60, moon_dust: 1, skill_codex: 1 } },
  { day: 26, rewards: { organic_prime: 2, water: 12, coin: 120, skill_special_orb: 3 } },
  { day: 27, rewards: { tk: 4, essence: 75, star_sap: 2, skill_active_blade: 3, skill_passive_root: 3 } },
  { day: 28, label: 'Rương tuần 4', milestone: true, rewards: { tk: 8, coin: 320, essence: 130, universal: 2, crystal_dew: 1, skill_codex: 2, boost: 2 } },
  { day: 29, rewards: { tk: 4, coin: 180, essence: 95, chrono_shard: 2, skill_support_dew: 4 } },
  { day: 30, label: 'Đại lễ 30 ngày', milestone: true, mythic: true, rewards: { tk: 12, coin: 550, essence: 220, universal: 3, ancient_compost: 1, skill_codex: 3, skill_special_orb: 5, water: 25 } },
];


