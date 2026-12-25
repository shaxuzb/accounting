export interface ProductGroups {
  id: number;
  parentId: number | null;
  isAssignable: boolean;
  sortOrder: number;
  code: string;
  name: string;
  stateId: number;
  stateName: string;
  createdDate: string;
}
