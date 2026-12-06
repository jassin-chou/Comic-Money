// 分類圖示：使用 lucide 線條圖示，資料庫存的是圖示名稱（例如 "soup"）
import {
  Utensils, UtensilsCrossed, EggFried, Coffee, CupSoda, Beer, Wine, Martini, Pizza, Sandwich, Soup, IceCreamCone,
  CakeSlice, Croissant, Apple, Salad, Cookie, Beef, Fish, Candy, Milk, Popcorn,
  Bus, TrainFront, CarFront, CarTaxiFront, Fuel, Bike, Plane, SquareParking, Ship, Motorbike,
  ShoppingBag, ShoppingCart, ShoppingBasket, Shirt, Footprints, Gem, Gift, Sparkles, Scissors, Watch, Glasses, SprayCan,
  House, Lightbulb, Droplets, Flame, Smartphone, Laptop, Wifi, Sofa, Wrench, Plug, Bath, Zap, Building2, Phone,
  Gamepad2, Film, Mic, Music, BookOpen, Palette, Dumbbell, Ticket, TreePalm, Tent, Camera, Tv, Trophy,
  Pill, Stethoscope, HeartPulse, Hospital, Syringe, Baby, Dog, Cat, PawPrint, GraduationCap, Briefcase, PenLine, Users, Cigarette, Leaf,
  Wallet, Banknote, CreditCard, PiggyBank, TrendingUp, ChartCandlestick, Landmark, Coins, HandCoins, Receipt, Package, Heart, Star, Tag, Bookmark, Ellipsis,
} from 'lucide-react';

export const CATEGORY_ICONS = {
  utensils: Utensils, 'utensils-crossed': UtensilsCrossed, 'egg-fried': EggFried, coffee: Coffee, 'cup-soda': CupSoda,
  beer: Beer, wine: Wine, martini: Martini, pizza: Pizza, sandwich: Sandwich, soup: Soup, 'ice-cream': IceCreamCone,
  'cake-slice': CakeSlice, croissant: Croissant, apple: Apple, salad: Salad, cookie: Cookie, beef: Beef, fish: Fish,
  candy: Candy, milk: Milk, popcorn: Popcorn,
  bus: Bus, train: TrainFront, car: CarFront, taxi: CarTaxiFront, fuel: Fuel, bike: Bike, plane: Plane,
  parking: SquareParking, ship: Ship, motorbike: Motorbike,
  'shopping-bag': ShoppingBag, 'shopping-cart': ShoppingCart, basket: ShoppingBasket, shirt: Shirt, footprints: Footprints,
  gem: Gem, gift: Gift, sparkles: Sparkles, scissors: Scissors, watch: Watch, glasses: Glasses, 'spray-can': SprayCan,
  house: House, lightbulb: Lightbulb, droplets: Droplets, flame: Flame, smartphone: Smartphone, laptop: Laptop,
  wifi: Wifi, sofa: Sofa, wrench: Wrench, plug: Plug, bath: Bath, zap: Zap, building: Building2, phone: Phone,
  gamepad: Gamepad2, film: Film, mic: Mic, music: Music, book: BookOpen, palette: Palette, dumbbell: Dumbbell,
  ticket: Ticket, palm: TreePalm, tent: Tent, camera: Camera, tv: Tv, trophy: Trophy,
  pill: Pill, stethoscope: Stethoscope, 'heart-pulse': HeartPulse, hospital: Hospital, syringe: Syringe, baby: Baby,
  dog: Dog, cat: Cat, paw: PawPrint, graduation: GraduationCap, briefcase: Briefcase, pen: PenLine, users: Users,
  cigarette: Cigarette, leaf: Leaf,
  wallet: Wallet, banknote: Banknote, 'credit-card': CreditCard, 'piggy-bank': PiggyBank, 'trending-up': TrendingUp,
  candlestick: ChartCandlestick, landmark: Landmark, coins: Coins, 'hand-coins': HandCoins, receipt: Receipt,
  package: Package, heart: Heart, star: Star, tag: Tag, bookmark: Bookmark, more: Ellipsis,
};

export const ICON_GROUPS = [
  ['飲食', ['utensils', 'utensils-crossed', 'egg-fried', 'soup', 'pizza', 'sandwich', 'salad', 'beef', 'fish', 'croissant', 'cake-slice', 'cookie', 'ice-cream', 'candy', 'popcorn', 'apple', 'coffee', 'cup-soda', 'milk', 'beer', 'wine', 'martini']],
  ['交通', ['bus', 'train', 'car', 'taxi', 'motorbike', 'bike', 'fuel', 'parking', 'plane', 'ship']],
  ['購物', ['shopping-bag', 'shopping-cart', 'basket', 'shirt', 'footprints', 'gem', 'watch', 'glasses', 'scissors', 'spray-can', 'gift', 'sparkles']],
  ['居家', ['house', 'building', 'lightbulb', 'droplets', 'flame', 'zap', 'plug', 'wifi', 'phone', 'smartphone', 'laptop', 'sofa', 'bath', 'wrench']],
  ['娛樂', ['gamepad', 'film', 'tv', 'music', 'mic', 'book', 'palette', 'camera', 'ticket', 'dumbbell', 'trophy', 'palm', 'tent']],
  ['生活', ['pill', 'stethoscope', 'heart-pulse', 'hospital', 'syringe', 'baby', 'dog', 'cat', 'paw', 'graduation', 'briefcase', 'pen', 'users', 'cigarette', 'leaf']],
  ['金錢', ['wallet', 'banknote', 'credit-card', 'piggy-bank', 'coins', 'hand-coins', 'trending-up', 'candlestick', 'landmark', 'receipt', 'package', 'heart', 'star', 'tag', 'bookmark', 'more']],
];

// 舊資料（emoji）→ 新圖示名稱
const EMOJI_MAP = {
  '🍳': 'egg-fried', '🍱': 'utensils-crossed', '🍜': 'soup', '🍔': 'sandwich', '🍕': 'pizza', '🍣': 'fish', '🥗': 'salad',
  '🍙': 'utensils', '🥪': 'sandwich', '🍞': 'croissant', '🍰': 'cake-slice', '🍩': 'cookie', '🍦': 'ice-cream',
  '🧋': 'cup-soda', '☕': 'coffee', '🍺': 'beer', '🍷': 'wine', '🥤': 'cup-soda', '🍎': 'apple', '🛒': 'shopping-cart',
  '🚌': 'bus', '🚇': 'train', '🚕': 'taxi', '🚗': 'car', '⛽': 'fuel', '🛵': 'motorbike', '🚲': 'bike', '✈️': 'plane',
  '🚄': 'train', '🅿️': 'parking', '🛍️': 'shopping-bag', '👕': 'shirt', '👟': 'footprints', '👜': 'shopping-bag',
  '💄': 'sparkles', '💍': 'gem', '🎁': 'gift', '🧴': 'spray-can', '🧻': 'basket', '🧹': 'spray-can', '🏠': 'house',
  '💡': 'lightbulb', '💧': 'droplets', '🔥': 'flame', '📱': 'smartphone', '💻': 'laptop', '📶': 'wifi', '🛋️': 'sofa',
  '🔧': 'wrench', '🪴': 'leaf', '🎮': 'gamepad', '🎬': 'film', '🎤': 'mic', '🎵': 'music', '📚': 'book', '🎨': 'palette',
  '⚽': 'trophy', '🏋️': 'dumbbell', '🏖️': 'palm', '🎟️': 'ticket', '💊': 'pill', '🏥': 'hospital', '🦷': 'stethoscope',
  '👓': 'glasses', '🐶': 'dog', '🐱': 'cat', '👶': 'baby', '🎓': 'graduation', '📝': 'pen', '💼': 'briefcase',
  '💰': 'banknote', '💵': 'banknote', '💳': 'credit-card', '🐷': 'piggy-bank', '📈': 'trending-up', '💹': 'candlestick',
  '🏦': 'landmark', '🪙': 'coins', '✨': 'sparkles', '🧧': 'gift', '📦': 'package', '❤️': 'heart', '⭐': 'star', '🔖': 'tag',
};

export const resolveIcon = (icon) => (CATEGORY_ICONS[icon] ? icon : EMOJI_MAP[icon] || 'tag');
export const isLegacyIcon = (icon) => Boolean(icon) && !CATEGORY_ICONS[icon];

export function CatGlyph({ icon, size = '1em', strokeWidth = 2.2 }) {
  const C = CATEGORY_ICONS[resolveIcon(icon)];
  return <C size={size} strokeWidth={strokeWidth} absoluteStrokeWidth={false} />;
}
