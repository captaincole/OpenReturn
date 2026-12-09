/*
 * Order is upstreams-first: Schedule CA feeds the 540. Cross-form reads of
 * federal results (540 line 13 ← 1040 AGI) resolve on a later fixpoint pass.
 */

import { fixtureFileSchema } from "../../catalog.js";
import type { FormSpec } from "../../formSpec.js";

import form3461CatalogJson from "./3461/catalog.json";
import { form3461Spec } from "./3461/spec.js";
import form3503CatalogJson from "./3503/catalog.json";
import { form3503Spec } from "./3503/spec.js";
import form3504CatalogJson from "./3504/catalog.json";
import { form3504Spec } from "./3504/spec.js";
import form3506CatalogJson from "./3506/catalog.json";
import { form3506Spec } from "./3506/spec.js";
import form3507CatalogJson from "./3507/catalog.json";
import { form3507Spec } from "./3507/spec.js";
import form3510CatalogJson from "./3510/catalog.json";
import { form3510Spec } from "./3510/spec.js";
import form3514CatalogJson from "./3514/catalog.json";
import { form3514Spec } from "./3514/spec.js";
import form3521CatalogJson from "./3521/catalog.json";
import { form3521Spec } from "./3521/spec.js";
import form3523CatalogJson from "./3523/catalog.json";
import { form3523Spec } from "./3523/spec.js";
import form3526CatalogJson from "./3526/catalog.json";
import { form3526Spec } from "./3526/spec.js";
import form3531CatalogJson from "./3531/catalog.json";
import { form3531Spec } from "./3531/spec.js";
import form3532CatalogJson from "./3532/catalog.json";
import { form3532Spec } from "./3532/spec.js";
import form3540CatalogJson from "./3540/catalog.json";
import { form3540Spec } from "./3540/spec.js";
import form3541CatalogJson from "./3541/catalog.json";
import { form3541Spec } from "./3541/spec.js";
import form3547CatalogJson from "./3547/catalog.json";
import { form3547Spec } from "./3547/spec.js";
import form3548CatalogJson from "./3548/catalog.json";
import { form3548Spec } from "./3548/spec.js";
import form3554CatalogJson from "./3554/catalog.json";
import { form3554Spec } from "./3554/spec.js";
import form3568CatalogJson from "./3568/catalog.json";
import { form3568Spec } from "./3568/spec.js";
import form3592CatalogJson from "./3592/catalog.json";
import { form3592Spec } from "./3592/spec.js";
import form3596CatalogJson from "./3596/catalog.json";
import { form3596Spec } from "./3596/spec.js";
import form3800CaCatalogJson from "./3800-ca/catalog.json";
import { form3800CaSpec } from "./3800-ca/spec.js";
import form3801CRCatalogJson from "./3801-cr/catalog.json";
import { form3801CRSpec } from "./3801-cr/spec.js";
import form3801CatalogJson from "./3801/catalog.json";
import { form3801Spec } from "./3801/spec.js";
import form3803CatalogJson from "./3803/catalog.json";
import { form3803Spec } from "./3803/spec.js";
import form3804CRCatalogJson from "./3804-cr/catalog.json";
import { form3804CRSpec } from "./3804-cr/spec.js";
import form3805ECatalogJson from "./3805e/catalog.json";
import { form3805ESpec } from "./3805e/spec.js";
import form3805pCatalogJson from "./3805p/catalog.json";
import { form3805pSpec } from "./3805p/spec.js";
import form3805VCatalogJson from "./3805v/catalog.json";
import { form3805VSpec } from "./3805v/spec.js";
import form3805ZCatalogJson from "./3805z/catalog.json";
import { form3805ZSpec } from "./3805z/spec.js";
import form3807CatalogJson from "./3807/catalog.json";
import { form3807Spec } from "./3807/spec.js";
import form3808CatalogJson from "./3808/catalog.json";
import { form3808Spec } from "./3808/spec.js";
import form3809CatalogJson from "./3809/catalog.json";
import { form3809Spec } from "./3809/spec.js";
import form3814CatalogJson from "./3814/catalog.json";
import { form3814Spec } from "./3814/spec.js";
import form3820CatalogJson from "./3820/catalog.json";
import { form3820Spec } from "./3820/spec.js";
import form3821CatalogJson from "./3821/catalog.json";
import { form3821Spec } from "./3821/spec.js";
import form3831CatalogJson from "./3831/catalog.json";
import { form3831Spec } from "./3831/spec.js";
import form3835CatalogJson from "./3835/catalog.json";
import { form3835Spec } from "./3835/spec.js";
import form3840CatalogJson from "./3840/catalog.json";
import { form3840Spec } from "./3840/spec.js";
import form3853CatalogJson from "./3853/catalog.json";
import { form3853Spec } from "./3853/spec.js";
import form3870CatalogJson from "./3870/catalog.json";
import { form3870Spec } from "./3870/spec.js";
import form3872CatalogJson from "./3872/catalog.json";
import { form3872Spec } from "./3872/spec.js";
import form3885aCatalogJson from "./3885a/catalog.json";
import { form3885ASpec } from "./3885a/spec.js";
import form3913CatalogJson from "./3913/catalog.json";
import { form3913Spec } from "./3913/spec.js";
import form4197CatalogJson from "./4197/catalog.json";
import { form4197Spec } from "./4197/spec.js";
import form540TwoEZCatalogJson from "./540-2ez/catalog.json";
import { form540TwoEZSpec } from "./540-2ez/spec.js";
import form540CatalogJson from "./540/catalog.json";
import { form540Spec } from "./540/spec.js";
import form540NRCatalogJson from "./540nr/catalog.json";
import { form540NRSpec } from "./540nr/spec.js";
import form5805CatalogJson from "./5805/catalog.json";
import { form5805Spec } from "./5805/spec.js";
import form5805FCatalogJson from "./5805f/catalog.json";
import { form5805FSpec } from "./5805f/spec.js";
import form5870ACatalogJson from "./5870a/catalog.json";
import { form5870ASpec } from "./5870a/spec.js";
import scheduleCa540NRCatalogJson from "./schedule-ca-540nr/catalog.json";
import { scheduleCa540NRSpec } from "./schedule-ca-540nr/spec.js";
import scheduleCaCatalogJson from "./schedule-ca/catalog.json";
import { scheduleCaSpec } from "./schedule-ca/spec.js";
import scheduleD1CatalogJson from "./schedule-d-1/catalog.json";
import { scheduleD1Spec } from "./schedule-d-1/spec.js";
import scheduleD540NRCatalogJson from "./schedule-d-540nr/catalog.json";
import { scheduleD540NRSpec } from "./schedule-d-540nr/spec.js";
import scheduleDCaCatalogJson from "./schedule-d-ca/catalog.json";
import { scheduleDCaSpec } from "./schedule-d-ca/spec.js";
import scheduleG1CatalogJson from "./schedule-g-1/catalog.json";
import { scheduleG1Spec } from "./schedule-g-1/spec.js";
import scheduleP540NRCatalogJson from "./schedule-p-540nr/catalog.json";
import { scheduleP540NRSpec } from "./schedule-p-540nr/spec.js";
import schedulePCatalogJson from "./schedule-p/catalog.json";
import { schedulePSpec } from "./schedule-p/spec.js";
import scheduleRCaCatalogJson from "./schedule-r-ca/catalog.json";
import { scheduleRCaSpec } from "./schedule-r-ca/spec.js";
import scheduleRdpCatalogJson from "./schedule-rdp/catalog.json";
import { scheduleRdpSpec } from "./schedule-rdp/spec.js";
import scheduleSCatalogJson from "./schedule-s/catalog.json";
import { scheduleSSpec } from "./schedule-s/spec.js";
import scheduleXCatalogJson from "./schedule-x/catalog.json";
import { scheduleXSpec } from "./schedule-x/spec.js";

export const CA_CATALOGS = [
  fixtureFileSchema.parse(scheduleDCaCatalogJson),
  fixtureFileSchema.parse(scheduleCaCatalogJson),
  fixtureFileSchema.parse(form540CatalogJson),
  fixtureFileSchema.parse(form5805CatalogJson),
  fixtureFileSchema.parse(form3526CatalogJson),
  fixtureFileSchema.parse(form3805pCatalogJson),
  fixtureFileSchema.parse(schedulePCatalogJson),
  fixtureFileSchema.parse(form3885aCatalogJson),
  fixtureFileSchema.parse(form3532CatalogJson),
  fixtureFileSchema.parse(form3514CatalogJson),
  fixtureFileSchema.parse(form540NRCatalogJson),
  fixtureFileSchema.parse(scheduleCa540NRCatalogJson),
  fixtureFileSchema.parse(scheduleSCatalogJson),
  fixtureFileSchema.parse(form3801CatalogJson),
  fixtureFileSchema.parse(form3510CatalogJson),
  fixtureFileSchema.parse(form3803CatalogJson),
  fixtureFileSchema.parse(scheduleG1CatalogJson),
  fixtureFileSchema.parse(scheduleXCatalogJson),
  fixtureFileSchema.parse(form3461CatalogJson),
  fixtureFileSchema.parse(form3506CatalogJson),
  fixtureFileSchema.parse(form3507CatalogJson),
  fixtureFileSchema.parse(form3541CatalogJson),
  fixtureFileSchema.parse(form3800CaCatalogJson),
  fixtureFileSchema.parse(form3804CRCatalogJson),
  fixtureFileSchema.parse(form3805VCatalogJson),
  fixtureFileSchema.parse(form3805ZCatalogJson),
  fixtureFileSchema.parse(form3807CatalogJson),
  fixtureFileSchema.parse(form3809CatalogJson),
  fixtureFileSchema.parse(form3853CatalogJson),
  fixtureFileSchema.parse(form3913CatalogJson),
  fixtureFileSchema.parse(form5805FCatalogJson),
  fixtureFileSchema.parse(form5870ACatalogJson),
  fixtureFileSchema.parse(form3801CRCatalogJson),
  fixtureFileSchema.parse(form3805ECatalogJson),
  fixtureFileSchema.parse(form3840CatalogJson),
  fixtureFileSchema.parse(scheduleD1CatalogJson),
  fixtureFileSchema.parse(scheduleD540NRCatalogJson),
  fixtureFileSchema.parse(scheduleP540NRCatalogJson),
  fixtureFileSchema.parse(form3503CatalogJson),
  fixtureFileSchema.parse(form3504CatalogJson),
  fixtureFileSchema.parse(form3521CatalogJson),
  fixtureFileSchema.parse(form3523CatalogJson),
  fixtureFileSchema.parse(form3531CatalogJson),
  fixtureFileSchema.parse(form3540CatalogJson),
  fixtureFileSchema.parse(form3547CatalogJson),
  fixtureFileSchema.parse(form3548CatalogJson),
  fixtureFileSchema.parse(form3554CatalogJson),
  fixtureFileSchema.parse(form3568CatalogJson),
  fixtureFileSchema.parse(form3592CatalogJson),
  fixtureFileSchema.parse(form3596CatalogJson),
  fixtureFileSchema.parse(form3808CatalogJson),
  fixtureFileSchema.parse(form3814CatalogJson),
  fixtureFileSchema.parse(form3820CatalogJson),
  fixtureFileSchema.parse(form3821CatalogJson),
  fixtureFileSchema.parse(form3831CatalogJson),
  fixtureFileSchema.parse(form3835CatalogJson),
  fixtureFileSchema.parse(form3870CatalogJson),
  fixtureFileSchema.parse(form3872CatalogJson),
  fixtureFileSchema.parse(form4197CatalogJson),
  fixtureFileSchema.parse(form540TwoEZCatalogJson),
  fixtureFileSchema.parse(scheduleRCaCatalogJson),
  fixtureFileSchema.parse(scheduleRdpCatalogJson),
];

/* A tuple, so that each spec keeps its own type: filingInfo.ts reads FilingInfo from it. */
export const CA_SPECS = [
  scheduleDCaSpec,
  form3885ASpec,
  scheduleCaSpec,
  form3526Spec,
  form3805pSpec,
  form3514Spec,
  form540Spec,
  schedulePSpec,
  form5805Spec,
  form3532Spec,
  form540NRSpec,
  scheduleRCaSpec,
  scheduleCa540NRSpec,
  scheduleSSpec,
  form3801Spec,
  form3510Spec,
  form3803Spec,
  scheduleG1Spec,
  scheduleXSpec,
  form3461Spec,
  form3506Spec,
  form3507Spec,
  form3541Spec,
  form3800CaSpec,
  form3804CRSpec,
  form3805VSpec,
  form3805ZSpec,
  form3807Spec,
  form3809Spec,
  form3853Spec,
  form3913Spec,
  form5805FSpec,
  form5870ASpec,
  form3801CRSpec,
  form3805ESpec,
  form3840Spec,
  scheduleD1Spec,
  scheduleD540NRSpec,
  scheduleP540NRSpec,
  form3503Spec,
  form3504Spec,
  form3521Spec,
  form3523Spec,
  form3531Spec,
  form3540Spec,
  form3547Spec,
  form3548Spec,
  form3554Spec,
  form3568Spec,
  form3592Spec,
  form3596Spec,
  form3808Spec,
  form3814Spec,
  form3820Spec,
  form3821Spec,
  form3831Spec,
  form3835Spec,
  form3870Spec,
  form3872Spec,
  form4197Spec,
  form540TwoEZSpec,
  scheduleRdpSpec,
] as const;

export const CA_FORMS: FormSpec[] = [...CA_SPECS];
