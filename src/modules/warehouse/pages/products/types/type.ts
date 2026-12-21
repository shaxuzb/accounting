// API DTO's based on swagger:
// ProductInGroupBaseDto - create payload item
// ProductInGroupUpdateDto - update payload item (+ id, stateId)
// ProductGroupCreateDto / ProductGroupUpdateDto - top-level group

export interface ProductItem {
  id?: number | null;
  idIndex?: number;
  code?: string;
  sku?: string;
  article?: string;
  name: string;
  unitId: number | null;
  mxik: string;
  /** The MXIK package code and name (1C «Код упаковки»), for the ESF. */
  packageCode?: string | null;
  packageName?: string | null;
  description: string;
  isService: boolean;
  /** inv_product_kind: goods, material, finished product ...; empty on old products (goods or a service). */
  productKindId?: number | null;
  isPieceTracked?: boolean;
  isSold?: boolean;
  isPurchased?: boolean;
  productGroupId?: number | null;
  defaultVatRateId?: number | null;
  /** 1C «Льгота по НДС»: the soliq.uz classifier's VAT exemption of a «no VAT» product. */
  vatBenefitCodeId?: number | null;
  vatBenefitCodeName?: string | null;
  minStock?: number | null;
  // not in swagger group-item DTO, but kept for UI state
  stateId?: number | null;
  state?: string;
  new?: boolean;
  barcode?: string;
}

export interface ProductType {
  id: number;
  // Guruhning texnik maydonlari: UI'da ko'rsatilmaydi, lekin update payload'da
  // qaytarilishi shart — aks holda backend ularni tozalab yuboradi.
  code: string;
  parentId?: number | null;
  isAssignable?: boolean;
  sortOrder?: number;
  state: string;
  stateId: number;
  stateName: string;
  name: string;
  description?: string;
  isService?: boolean;
  products: ProductItem[];
  photoUrl?: string;
  createdDate: string
}

export interface ProductTypeForm {
  id?: number | null;
  stateId?: number | null;
  code?: string;
  parentId?: number | null;
  isAssignable?: boolean;
  sortOrder?: number;
  name: string;
  // ui-only — keeps the group locked to a single kind (true=services, false=products)
  isService: boolean;
  products: ProductItem[];
}

export interface ProductListResponse {
  items?: ProductType[];
  results?: ProductType[];
  total?: number;
  count?: number;
}

export interface ProductListParams {
  IsService?: boolean;
  Search?: string;
  Page?: number;
  PageSize?: number;
}
