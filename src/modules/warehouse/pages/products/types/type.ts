/** A product group as the list shows it. */
export interface ProductType {
  id: number;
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
  photoUrl?: string;
  createdDate: string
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

/** GET/PUT api/products/{id}: one product of a group, edited on its own. */
export interface ProductRecord {
  id: number;
  productGroupId?: number | null;
  productGroupName?: string | null;
  unitId: number | null;
  unitName?: string;
  code?: string | null;
  sku?: string | null;
  article?: string | null;
  barcode?: string | null;
  name: string;
  description?: string | null;
  isPieceTracked: boolean;
  isService: boolean;
  productKindId?: number | null;
  isSold: boolean;
  isPurchased: boolean;
  mxik?: string | null;
  packageCode?: string | null;
  packageName?: string | null;
  defaultVatRateId?: number | null;
  vatBenefitCodeId?: number | null;
  minStock?: number | null;
  stateId: number;
}
