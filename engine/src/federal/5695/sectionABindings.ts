/* Form 5695 Part II, Section A (page 2): lines 17a through 20d. */

import type { EnergyHomeAddress } from "../../facts/index.js";
import { noBox, nth, shadedQmidBoxes, yesBox, type Bindings, type Info } from "./formRows.js";
import { isSpouseHomeCopy, spouseMainHomeAddress } from "./mainHomes.js";
import { costOf, credit, hasSectionA, sectionAApplies } from "./partII.js";
import {
  doors,
  insulation,
  line18b,
  line19c,
  line19f,
  line19h,
  line20c,
  line20d,
  windows,
} from "./partIICredits.js";

/* Line 17d: the main home on the return, or on the spouse's copy the spouse's main home. */
const line17d =
  (part: keyof EnergyHomeAddress, own: (info: Info) => string | undefined) =>
  (_: unknown, info: Info) => {
    if (!sectionAApplies(info)) return undefined;
    return isSpouseHomeCopy(info) ? spouseMainHomeAddress(info)?.[part] : own(info);
  };

export const sectionABindings: Bindings = {
  "1.line.17a_yes": (_, i) => yesBox(hasSectionA, (info) => info.homeEnergyMainHomeInUs)(i),
  "1.line.17a_no": (_, i) => noBox(hasSectionA, (info) => info.homeEnergyMainHomeInUs)(i),
  "1.line.17b_yes": (_, i) => yesBox(hasSectionA, (info) => info.homeEnergyOriginalUser)(i),
  "1.line.17b_no": (_, i) => noBox(hasSectionA, (info) => info.homeEnergyOriginalUser)(i),
  "1.line.17c_yes": (_, i) => yesBox(hasSectionA, (info) => info.homeEnergyLastsFiveYears)(i),
  "1.line.17c_no": (_, i) => noBox(hasSectionA, (info) => info.homeEnergyLastsFiveYears)(i),
  // Line 17d uses the home address on the return.
  "1.line.17d_street": line17d("street", (i) => i.homeAddressLine1),
  "1.line.17d_unit": line17d("apt", (i) => i.homeAddressApt),
  "1.line.17d_city": line17d("city", (i) => i.homeAddressCity),
  "1.line.17d_state": line17d("state", (i) => i.homeAddressState),
  "1.line.17d_zip": line17d("zip", (i) => i.homeAddressZip),
  "1.line.17e_yes": (_, i) => yesBox(sectionAApplies, (info) => info.homeEnergyNewConstruction)(i),
  "1.line.17e_no": (_, i) => noBox(sectionAApplies, (info) => info.homeEnergyNewConstruction)(i),

  "1.line.18a": (_, i) => costOf(insulation(i)),
  "1.line.18b": (_, i) => line18b(i),

  "1.line.19a": (_, i) => costOf(doors(i).slice(0, 1)),
  "1.line.19b_mfr_id": (_, i) => doors(i)[0]?.qmid,
  "1.line.19b_mfr_id_ext": shadedQmidBoxes,
  "1.line.19c": (_, i) => line19c(i),
  "1.line.19d_i_mfr_id": nth(doors, 1).qmid,
  "1.line.19d_i_mfr_id_ext": shadedQmidBoxes,
  "1.line.19d_i_cost": nth(doors, 1).cost,
  "1.line.19d_ii_mfr_id": nth(doors, 2).qmid,
  "1.line.19d_ii_mfr_id_ext": shadedQmidBoxes,
  "1.line.19d_ii_cost": nth(doors, 2).cost,
  "1.line.19d": (_, i) => costOf(doors(i).slice(1, 3)),
  "1.line.19e": (_, i) => costOf(doors(i).slice(3)),
  "1.line.19f": (_, i) => line19f(i),
  "1.line.19g": (_, i) => credit(line19f(i), Infinity),
  "1.line.19h": (_, i) => line19h(i),

  "1.line.20a_i_mfr_id": nth(windows, 0).qmid,
  "1.line.20a_i_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_i_cost": nth(windows, 0).cost,
  "1.line.20a_ii_mfr_id": nth(windows, 1).qmid,
  "1.line.20a_ii_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_ii_cost": nth(windows, 1).cost,
  "1.line.20a_iii_mfr_id": nth(windows, 2).qmid,
  "1.line.20a_iii_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_iii_cost": nth(windows, 2).cost,
  "1.line.20a_iv_mfr_id": nth(windows, 3).qmid,
  "1.line.20a_iv_mfr_id_ext": shadedQmidBoxes,
  "1.line.20a_iv_cost": nth(windows, 3).cost,
  "1.line.20a": (_, i) => costOf(windows(i).slice(0, 4)),
  "1.line.20b": (_, i) => costOf(windows(i).slice(4)),
  "1.line.20c": (_, i) => line20c(i),
  "1.line.20d": (_, i) => line20d(i),
};
