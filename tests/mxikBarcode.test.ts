import assert from "node:assert/strict";
import test from "node:test";
import { isGtin, barcodeOf } from "../src/shared/mxik/barcode.ts";

const pepsi = { code: "02202002001039059", gtin: "4780022622379" };

test("a barcode is told by its check digit", () => {
  assert.equal(isGtin("4780022622379"), true);
  assert.equal(isGtin("4780022622378"), false);
  assert.equal(isGtin("PEPSI"), false);
});

test("the barcode a product was found by is kept", () => {
  assert.equal(barcodeOf(" 4780022622379 ", pepsi), "4780022622379");
  assert.equal(barcodeOf("04780022622379", pepsi), "04780022622379");
  assert.equal(barcodeOf("4780022622379", { ...pepsi, gtin: null }), "4780022622379");
});

test("found by its name or its own digits, it takes the classifier's barcode", () => {
  assert.equal(barcodeOf("PEPSI", pepsi), "4780022622379");
  assert.equal(barcodeOf("02202002", pepsi), "4780022622379");
  assert.equal(barcodeOf("", { ...pepsi, gtin: null }), null);
  assert.equal(barcodeOf("02202002", { ...pepsi, gtin: null }), null);
  assert.equal(barcodeOf("", { ...pepsi, gtin: "123" }), null);
});
