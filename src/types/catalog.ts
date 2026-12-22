export type ItemKind = 'product' | 'service'

export type ItemCategory =
  | 'supermarket_pantry'
  | 'supermarket_dairy'
  | 'supermarket_protein'
  | 'supermarket_beverages'
  | 'supermarket_hygiene'
  | 'home_appliances'
  | 'cafe_restaurant'
  | 'bbq_fire'
  | 'pool_spa'
  | 'hospitality'
  | 'garden_care'
  | 'housekeeping'
  | 'maintenance_leisure'

export type DepartmentId =
  | 'supermarket'
  | 'home-appliances'
  | 'cafe-restaurant'
  | 'services'

export interface DepartmentDef {
  id: DepartmentId
  path: string
  label: string
  shortLabel: string
  kicker: string
  description: string
  categories: ItemCategory[]
  kind?: ItemKind
}

export interface CatalogItem {
  id: string
  slug: string
  sku: string
  kind: ItemKind
  category: ItemCategory
  title: string
  subtitle: string
  unitLabel: string
  priceToman: number
  deliveryEstimate: string
  featured: boolean
  inStock: boolean
  isDemo?: boolean
  images: string[]
  description: string
  includes: string[]
  zoneNote: string
  createdAt: string
  updatedAt: string
}

export type CatalogItemInput = Omit<CatalogItem, 'id' | 'createdAt' | 'updatedAt'>

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  supermarket_pantry: 'خواربار و کالای اساسی',
  supermarket_dairy: 'لبنیات و صبحانه',
  supermarket_protein: 'پروتئین و گوشت تازه',
  supermarket_beverages: 'نوشیدنی و تنقلات',
  supermarket_hygiene: 'شوینده و بهداشتی',
  home_appliances: 'لوازم خانگی و فرنیش',
  cafe_restaurant: 'کافه، رستوران و غذای آماده',
  bbq_fire: 'باربیکیو، ذغال و هیزم',
  pool_spa: 'استخر و اسپا',
  hospitality: 'پذیرایی و صبحانه ویلا',
  garden_care: 'باغبانی و محوطه‌سازی',
  housekeeping: 'نظافت و آماده‌سازی ویلا',
  maintenance_leisure: 'تاسیسات و سرگرمی ویلا',
}

export const SUPERMARKET_CATEGORIES: ItemCategory[] = [
  'supermarket_pantry',
  'supermarket_dairy',
  'supermarket_protein',
  'supermarket_beverages',
  'supermarket_hygiene',
]

export const DEPARTMENTS: DepartmentDef[] = [
  {
    id: 'supermarket',
    path: '/supermarket',
    label: 'سوپرمارکت',
    shortLabel: 'سوپرمارکت',
    kicker: 'تامین روزانه و فوری کالاهای اساسی',
    description:
      'تمامی اقلام سوپرمارکتی شامل برنج ایرانی، روغن، لبنیات، پروتئین تازه، نوشیدنی، تنقلات و شوینده با ارسال مستقیم در شهرک زعفرانیه و محدوده فعالیت ما.',
    categories: SUPERMARKET_CATEGORIES,
    kind: 'product',
  },
  {
    id: 'home-appliances',
    path: '/home-appliances',
    label: 'لوازم خانگی و فرنیش',
    shortLabel: 'لوازم خانگی و فرنیش',
    kicker: 'تجهیزات برقی، آشپزخانه، مبلمان و فرنیش ویلا',
    description:
      'انتخابی کاربردی از لوازم خانگی، تجهیزات برقی و ملزومات فرنیش باغ‌ویلا شامل چای‌ساز، اسپرسوساز، گریل رومیزی، سیستم سرمایش و دکوراسیون با ضمانت اصالت.',
    categories: ['home_appliances'],
    kind: 'product',
  },
  {
    id: 'cafe-restaurant',
    path: '/cafe-restaurant',
    label: 'کافه و رستوران',
    shortLabel: 'کافه و رستوران',
    kicker: 'نوشیدنی تخصصی، فینگرفود و غذای آماده دورهمی',
    description:
      'اقلام کافه و رستوران ویژه اقامت و مهمانی‌های ویلایی: دانه قهوه، دمنوش تراس، سینی مزه و فینگرفود، کباب مرینیت‌شده و سبد پذیرایی صبحانه.',
    categories: ['cafe_restaurant', 'hospitality'],
  },
  {
    id: 'services',
    path: '/services',
    label: 'خدمات باغ‌ویلا',
    shortLabel: 'خدمات باغ‌ویلا',
    kicker: 'باربیکیو، هیزم، استخر، باغبانی، نظافت و تاسیسات',
    description:
      'تمام اقلام و خدمات مورد نیاز باغ‌ویلا در یک بخش: هیزم خشک و ذغال، آتش‌دان و شب‌نشینی تراس، سرویس استخر، نظافت تخصصی، باغبانی، تاسیسات و اعزام آشپز.',
    categories: ['bbq_fire', 'pool_spa', 'garden_care', 'housekeeping', 'maintenance_leisure', 'hospitality'],
  },
]

export const KIND_LABELS: Record<ItemKind, string> = {
  product: 'کالای سوپرمارکتی و ویلا',
  service: 'خدمات در محل ویلا',
}
