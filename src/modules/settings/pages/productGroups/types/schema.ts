import * as Yup from "yup";
import {
  editStateSchema,
  optionalNumber,
  requiredString,
} from "../../../shared/validation";

export const productGroupsSchema = (isEdit = false) =>
  Yup.object({
    parentId: optionalNumber(),
    code: isEdit ? requiredString("settings.fields.code") : Yup.string().trim(),
    name: requiredString("settings.fields.name"),
    stateId: editStateSchema(isEdit),
  });
