export interface ProductGroupsForm {
  parentId: number | null;
  isAssignable: boolean;
  sortOrder: number;
  code: string;
  name: string;
  stateId?: number | null;
}
