import type {
  CareBookDef,
  HelperDef,
  HelperKey,
  MaterialKey,
  PlantDef,
  ResourceKey,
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
    rate: 45,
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
    rate: 17,
    basePrice: 68,
    sellBonusDrop: 16,
    recycleEssence: 16,
  },
  {
    index: 3,
    name: 'Sử thi',
    color: '#7e42c9',
    bgSoft: 'rgba(126, 66, 201, 0.14)',
    rate: 7,
    basePrice: 160,
    sellBonusDrop: 28,
    recycleEssence: 36,
  },
  {
    index: 4,
    name: 'Huyền thoại',
    color: '#c98008',
    bgSoft: 'rgba(201, 128, 8, 0.16)',
    rate: 2.5,
    basePrice: 420,
    sellBonusDrop: 50,
    recycleEssence: 80,
  },
  {
    index: 5,
    name: 'Thần thoại',
    color: '#d42a4b',
    bgSoft: 'rgba(212, 42, 75, 0.16)',
    rate: 0.5,
    basePrice: 1200,
    sellBonusDrop: 90,
    recycleEssence: 180,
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
  { name: string; dryMult: number; desc: string }
> = {
  nang: { name: 'Nắng đẹp', dryMult: 1, desc: 'Thời tiết lý tưởng cho cây quang hợp.' },
  may: { name: 'Nhiều mây', dryMult: 0.7, desc: 'Đất bốc hơi chậm, đỡ tốn nước tưới.' },
  mua: { name: 'Trời mưa', dryMult: 0, desc: 'Nước mưa tự làm ẩm đất mỗi giờ.' },
  gat: { name: 'Nắng gắt', dryMult: 1.7, desc: 'Đất khô nhanh, hãy kiểm tra tưới nước.' },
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
longnhanphuong|Long nhãn phượng|🐉|5|long|#ff7b24`;

const builtPlants: Record<string, PlantDef> = {};

Object.entries(BASE_PLANTS).forEach(([id, info]) => {
  const tier = BASE_TIERS[id] ?? 0;
  builtPlants[id] = {
    id,
    ...info,
    tier,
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
  builtPlants[id] = {
    id,
    n,
    e,
    tier,
    days,
    water: base ? base.water : archInfo[0],
    mix: base ? { ...base.mix } : { co: 1, xuong: 1, chuoi: 2 },
    tip: base ? `Giống đặc biệt, chăm tương tự ${base.n.toLowerCase()}.` : archInfo[1],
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
    desc: 'Mở khóa bảng nhu cầu nước của cả 150 loài cây và dự báo thời tiết 24 giờ tới ngay trong sách.',
  },
  {
    id: 'npk_compost',
    title: 'Bí kíp Phối & Ủ phân NPK',
    subtitle: 'Tập 2 · Dinh dưỡng hữu cơ',
    price: 65,
    desc: 'Mở khóa tra cứu công thức NPK chuẩn cho toàn bộ 150 loài cây và mẹo ủ phân nhanh đạt hiệu quả cao.',
  },
  {
    id: 'genetics_breed',
    title: 'Sổ tay Di truyền & Lai tạo',
    subtitle: 'Tập 3 · Học thuyết Mendel',
    price: 95,
    desc: 'Giải thích chuyên sâu 8 đặc tính gen trội/gen lặn và hé lộ gợi ý chi tiết của toàn bộ 30 công thức lai giống.',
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
    desc: 'Thụ phấn giúp toàn bộ luống đất lớn nhanh hơn rõ rệt.',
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
  { id: 'box_epic_plus', category: 'exchange', name: 'Hộp hạt giống Huyền bí', desc: 'Chắc chắn nhận 1 thẻ từ Sử thi đến Thần thoại!', cost: { essence: 140 }, gain: {}, mysteryBox: 'epic_plus' },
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
  { id: 'harvest', title: 'Thu hoạch 10 cây chín', target: 10, reward: { tk: 2, coin: 80, essence: 25 } },
  { id: 'water', title: 'Tưới nước 20 lần', target: 20, reward: { water: 15, coin: 45, universal: 1 } },
  { id: 'roll', title: 'Quay 15 thẻ hạt giống', target: 15, reward: { tk: 3, essence: 35 } },
  { id: 'sell', title: 'Bán 12 nông sản ở Chợ', target: 12, reward: { coin: 120, boost: 1 } },
  { id: 'breed', title: 'Thực hiện 3 lần lai giống', target: 3, reward: { tk: 2, essence: 40, universal: 1 } },
  { id: 'mix', title: 'Ủ 4 mẻ phân NPK', target: 4, reward: { co: 5, xuong: 5, chuoi: 5, boost: 1 } },
  { id: 'upgrade', title: 'Nâng 3 cấp gen di truyền', target: 3, reward: { tk: 2, essence: 30 } },
  { id: 'orders', title: 'Giao 5 đơn hàng thương lái', target: 5, reward: { tk: 3, coin: 150, water: 10 } },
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
