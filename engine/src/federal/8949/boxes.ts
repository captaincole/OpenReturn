import type { Form8949Box } from "../../facts/index.js";

/* Boxes G to L: the digital asset boxes (irs-8949-inst-2025::sec::digital-assets::b02). */
const DIGITAL_ASSET_BOXES: ReadonlySet<Form8949Box> = new Set<Form8949Box>([
  "partI.boxG",
  "partI.boxH",
  "partI.boxI",
  "partII.boxJ",
  "partII.boxK",
  "partII.boxL",
]);

export function isDigitalAssetBox(box: Form8949Box): boolean {
  return DIGITAL_ASSET_BOXES.has(box);
}
