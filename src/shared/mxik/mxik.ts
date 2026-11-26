import { useQuery } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";

export interface MxikPackage {
  code: string;
  name: string;
  unitName: string | null;
  isUnitPackage: boolean;
}

export interface MxikItem {
  code: string;
  name: string;
  description: string | null;
  requiresMarking: boolean;
  gtin: string | null;
  packages: MxikPackage[];
}

interface UnitOption {
  id: number;
  name: string;
  code?: string | null;
}

export const MXIK_LENGTH = 17;
export const isFullMxik = (value: string) => new RegExp(`^\\d{${MXIK_LENGTH}}$`).test(value);

export const searchMxik = (query: string) =>
  $axiosPrivate
    .post<MxikItem[]>("taxes/mxik/search", { providerCode: "MXIK", query })
    .then((res) => res.data);

/** Null when the classifier does not know the code. */
export const getMxik = (code: string) =>
  $axiosPrivate.get<MxikItem | "" | null>(`taxes/mxik/${code}`).then((res) => res.data || null);

export const useMxikUnits = () =>
  useQuery({
    queryKey: ["mxik-units"],
    queryFn: () => $axiosPrivate.get<UnitOption[]>("manuals/units").then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });

// the classifier's unit names, in the languages it answers in, against our unit codes
const UNIT_CODES: Record<string, string> = {
  dona: "dona",
  "шт": "dona",
  "штука": "dona",
  "дона": "dona",
  kilogramm: "kg",
  kilogram: "kg",
  kg: "kg",
  "кг": "kg",
  "килограмм": "kg",
  litr: "litr",
  l: "litr",
  "л": "litr",
  "литр": "litr",
  metr: "metr",
  m: "metr",
  "м": "metr",
  "метр": "metr",
  xizmat: "xizmat",
  "услуга": "xizmat",
  "хизмат": "xizmat",
  juft: "juft",
  "пара": "juft",
  soat: "soat",
  "час": "soat",
  qadoq: "qadoq",
  "упаковка": "qadoq",
  gramm: "g",
  g: "g",
  "г": "g",
  "грамм": "g",
  tonna: "t",
  t: "t",
  "т": "t",
  "тонна": "t",
  komplekt: "komplekt",
  "комплект": "komplekt",
  m2: "m2",
  "м2": "m2",
  m3: "m3",
  "м3": "m3",
};

/** «xizmat (so'm)» and «шт.» come to their plain word. */
const unitCodeOf = (unitName?: string | null) => {
  const word = (unitName ?? "").toLowerCase().split("(")[0].replace(/[.\s]/g, "");
  return UNIT_CODES[word] ?? null;
};

export const unitIdOfPackage = (pack: MxikPackage | null | undefined, units: UnitOption[]) => {
  const code = unitCodeOf(pack?.unitName);
  return code ? (units.find((unit) => unit.code === code)?.id ?? null) : null;
};

/** The single unit rather than a box; among several, the one in the unit already chosen. */
export const chooseMxikPackage = (packages: MxikPackage[], unitId: number | null | undefined, units: UnitOption[]) => {
  const singles = packages.filter((pack) => pack.isUnitPackage);
  const pool = singles.length ? singles : packages;
  return pool.find((pack) => unitId != null && unitIdOfPackage(pack, units) === unitId) ?? pool[0] ?? null;
};

interface ProductFields {
  name?: string | null;
  unitId?: number | null;
}

/**
 * What a chosen code fills in. What the user already wrote stays: the name and the unit are only
 * filled when empty, while the package belongs to the code and always follows it.
 */
export const mxikProductPatch = (item: MxikItem, current: ProductFields, units: UnitOption[]) => {
  const pack = chooseMxikPackage(item.packages, current.unitId, units);
  return {
    name: current.name?.trim() ? current.name : item.name,
    packageCode: pack?.code ?? "",
    packageName: pack?.name ?? "",
    unitId: current.unitId ?? unitIdOfPackage(pack, units),
  };
};
