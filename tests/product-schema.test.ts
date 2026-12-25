import assert from "node:assert/strict";
import test from "node:test";
import { productItemSchema } from "../src/modules/warehouse/pages/products/types/schema.ts";

const item = (overrides = {}) => ({
  id: 55,
  idIndex: 1,
  name: "Kondensator",
  unitId: 1,
  mxik: "07321001010001058",
  description: "",
  isService: false,
  isPieceTracked: true,
  isSold: true,
  isPurchased: true,
  stateId: 1,
  ...overrides,
});

test("sotilmaydigan va xarid qilinmaydigan mahsulot rad etiladi", () => {
  assert.throws(
    () =>
      productItemSchema().validateSync(
        item({ isSold: false, isPurchased: false }),
      ),
    /soldOrPurchased/,
  );

  assert.doesNotThrow(() =>
    productItemSchema().validateSync(item({ isSold: false, isPurchased: true })),
  );
});

test("MXIK bo'sh yoki aynan 17 belgi bo'lishi kerak", () => {
  assert.doesNotThrow(() => productItemSchema().validateSync(item({ mxik: "" })));
  assert.doesNotThrow(() =>
    productItemSchema().validateSync(item({ mxik: "07321001010001058" })),
  );
  assert.throws(
    () => productItemSchema().validateSync(item({ mxik: "0732100" })),
    /mxikLength/,
  );
});

test("MXIK null bo'lgan mahsulot validatsiyadan o'tadi", () => {
  // Bazada mxik nullable: to'ldirilmagan mahsulot GET'da null bo'lib qaytadi.
  assert.doesNotThrow(() =>
    productItemSchema().validateSync(item({ mxik: null })),
  );
  assert.doesNotThrow(() =>
    productItemSchema().validateSync(item({ mxik: undefined })),
  );
});
