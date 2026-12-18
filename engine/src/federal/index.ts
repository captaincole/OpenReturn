/*
 * Order is upstreams-first (8949 → Schedule D → 1040) only to keep the
 * fixpoint pass count low; any order converges. To add a form, follow
 * the checklist in engine/README.md.
 */

import { fixtureFileSchema } from "../catalog.js";
import type { FormSpec } from "../formSpec.js";

/* Rollup inlines the JSON at build time; the process does not read it from disk. */
import form1040CatalogJson from "./1040/catalog.json";
import form1116CatalogJson from "./1116/catalog.json";
import form172CatalogJson from "./172/catalog.json";
import form2106CatalogJson from "./2106/catalog.json";
import form2210FCatalogJson from "./2210-f/catalog.json";
import form2210CatalogJson from "./2210/catalog.json";
import form2441CatalogJson from "./2441/catalog.json";
import form2555CatalogJson from "./2555/catalog.json";
import form3468CatalogJson from "./3468/catalog.json";
import form3800CatalogJson from "./3800/catalog.json";
import form3903CatalogJson from "./3903/catalog.json";
import form4136CatalogJson from "./4136/catalog.json";
import form4137CatalogJson from "./4137/catalog.json";
import form4255CatalogJson from "./4255/catalog.json";
import form4562CatalogJson from "./4562/catalog.json";
import form4563CatalogJson from "./4563/catalog.json";
import form461CatalogJson from "./461/catalog.json";
import form4684CatalogJson from "./4684/catalog.json";
import form4797CatalogJson from "./4797/catalog.json";
import form4835CatalogJson from "./4835/catalog.json";
import form4952CatalogJson from "./4952/catalog.json";
import form4970CatalogJson from "./4970/catalog.json";
import form4972CatalogJson from "./4972/catalog.json";
import form5329CatalogJson from "./5329/catalog.json";
import form5471CatalogJson from "./5471/catalog.json";
import form5695CatalogJson from "./5695/catalog.json";
import form5884CatalogJson from "./5884/catalog.json";
import form6198CatalogJson from "./6198/catalog.json";
import form6251CatalogJson from "./6251/catalog.json";
import form6252CatalogJson from "./6252/catalog.json";
import form6478CatalogJson from "./6478/catalog.json";
import form6765CatalogJson from "./6765/catalog.json";
import form6781CatalogJson from "./6781/catalog.json";
import form7203CatalogJson from "./7203/catalog.json";
import form7206CatalogJson from "./7206/catalog.json";
import form7207CatalogJson from "./7207/catalog.json";
import form7210CatalogJson from "./7210/catalog.json";
import form7211CatalogJson from "./7211/catalog.json";
import form7213CatalogJson from "./7213/catalog.json";
import form7218CatalogJson from "./7218/catalog.json";
import form7220CatalogJson from "./7220/catalog.json";
import form8283CatalogJson from "./8283/catalog.json";
import form8332CatalogJson from "./8332/catalog.json";
import form8379CatalogJson from "./8379/catalog.json";
import form8396CatalogJson from "./8396/catalog.json";
import form8582CRCatalogJson from "./8582-cr/catalog.json";
import form8582CatalogJson from "./8582/catalog.json";
import form8586CatalogJson from "./8586/catalog.json";
import form8606CatalogJson from "./8606/catalog.json";
import form8609ACatalogJson from "./8609-a/catalog.json";
import form8611CatalogJson from "./8611/catalog.json";
import form8615CatalogJson from "./8615/catalog.json";
import form8621CatalogJson from "./8621/catalog.json";
import form8697CatalogJson from "./8697/catalog.json";
import form8801CatalogJson from "./8801/catalog.json";
import form8814CatalogJson from "./8814/catalog.json";
import form8815CatalogJson from "./8815/catalog.json";
import form8820CatalogJson from "./8820/catalog.json";
import form8824CatalogJson from "./8824/catalog.json";
import form8826CatalogJson from "./8826/catalog.json";
import form8828CatalogJson from "./8828/catalog.json";
import form8829CatalogJson from "./8829/catalog.json";
import form8833CatalogJson from "./8833/catalog.json";
import form8834CatalogJson from "./8834/catalog.json";
import form8835CatalogJson from "./8835/catalog.json";
import form8839CatalogJson from "./8839/catalog.json";
import form8844CatalogJson from "./8844/catalog.json";
import form8846CatalogJson from "./8846/catalog.json";
import form8853CatalogJson from "./8853/catalog.json";
import form8859CatalogJson from "./8859/catalog.json";
import form8862CatalogJson from "./8862/catalog.json";
import form8863CatalogJson from "./8863/catalog.json";
import form8864CatalogJson from "./8864/catalog.json";
import form8874CatalogJson from "./8874/catalog.json";
import form8880CatalogJson from "./8880/catalog.json";
import form8881CatalogJson from "./8881/catalog.json";
import form8882CatalogJson from "./8882/catalog.json";
import form8888CatalogJson from "./8888/catalog.json";
import form8889CatalogJson from "./8889/catalog.json";
import form8896CatalogJson from "./8896/catalog.json";
import form8900CatalogJson from "./8900/catalog.json";
import form8906CatalogJson from "./8906/catalog.json";
import form8908CatalogJson from "./8908/catalog.json";
import form8911ScheduleACatalogJson from "./8911-schedule-a/catalog.json";
import form8911CatalogJson from "./8911/catalog.json";
import form8912CatalogJson from "./8912/catalog.json";
import form8915FCatalogJson from "./8915-f/catalog.json";
import form8919CatalogJson from "./8919/catalog.json";
import form8932CatalogJson from "./8932/catalog.json";
import form8933ScheduleACatalogJson from "./8933-schedule-a/catalog.json";
import form8933ScheduleBCatalogJson from "./8933-schedule-b/catalog.json";
import form8933ScheduleCCatalogJson from "./8933-schedule-c/catalog.json";
import form8933ScheduleDCatalogJson from "./8933-schedule-d/catalog.json";
import form8933ScheduleECatalogJson from "./8933-schedule-e/catalog.json";
import form8933ScheduleFCatalogJson from "./8933-schedule-f/catalog.json";
import form8933CatalogJson from "./8933/catalog.json";
import form8936ScheduleACatalogJson from "./8936-schedule-a/catalog.json";
import form8936CatalogJson from "./8936/catalog.json";
import form8938CatalogJson from "./8938/catalog.json";
import form8941CatalogJson from "./8941/catalog.json";
import form8949CatalogJson from "./8949/catalog.json";
import form8958CatalogJson from "./8958/catalog.json";
import form8959CatalogJson from "./8959/catalog.json";
import form8960CatalogJson from "./8960/catalog.json";
import form8962CatalogJson from "./8962/catalog.json";
import form8978CatalogJson from "./8978/catalog.json";
import form8992CatalogJson from "./8992/catalog.json";
import form8994CatalogJson from "./8994/catalog.json";
import form8995AScheduleCCatalogJson from "./8995-a-schedule-c/catalog.json";
import form8995ACatalogJson from "./8995-a/catalog.json";
import form8995CatalogJson from "./8995/catalog.json";
import form965ACatalogJson from "./965-a/catalog.json";
import form982CatalogJson from "./982/catalog.json";
import schedule1ACatalogJson from "./schedule-1-a/catalog.json";
import schedule1CatalogJson from "./schedule-1/catalog.json";
import schedule2CatalogJson from "./schedule-2/catalog.json";
import schedule3CatalogJson from "./schedule-3/catalog.json";
import schedule8812CatalogJson from "./schedule-8812/catalog.json";
import scheduleACatalogJson from "./schedule-a/catalog.json";
import scheduleBCatalogJson from "./schedule-b/catalog.json";
import scheduleCCatalogJson from "./schedule-c/catalog.json";
import scheduleDCatalogJson from "./schedule-d/catalog.json";
import scheduleECatalogJson from "./schedule-e/catalog.json";
import scheduleEICCatalogJson from "./schedule-eic/catalog.json";
import scheduleFCatalogJson from "./schedule-f/catalog.json";
import scheduleHCatalogJson from "./schedule-h/catalog.json";
import scheduleJCatalogJson from "./schedule-j/catalog.json";
import scheduleRCatalogJson from "./schedule-r/catalog.json";
import scheduleSECatalogJson from "./schedule-se/catalog.json";

/* parse() narrows the widened JSON types and fails at boot when a catalog drifts. */
import { form1040Spec } from "./1040/spec.js";
import form1065ScheduleDCatalogJson from "./1065-schedule-d/catalog.json";
import { form1065ScheduleDSpec } from "./1065-schedule-d/spec.js";
import form1116ScheduleBCatalogJson from "./1116-schedule-b/catalog.json";
import { form1116ScheduleBSpec } from "./1116-schedule-b/spec.js";
import form1116ScheduleCCatalogJson from "./1116-schedule-c/catalog.json";
import { form1116ScheduleCSpec } from "./1116-schedule-c/spec.js";
import { form1116Spec } from "./1116/spec.js";
import form1118ScheduleICatalogJson from "./1118-schedule-i/catalog.json";
import { form1118ScheduleISpec } from "./1118-schedule-i/spec.js";
import form1118ScheduleJCatalogJson from "./1118-schedule-j/catalog.json";
import { form1118ScheduleJSpec } from "./1118-schedule-j/spec.js";
import form1118ScheduleKCatalogJson from "./1118-schedule-k/catalog.json";
import { form1118ScheduleKSpec } from "./1118-schedule-k/spec.js";
import form1118ScheduleLCatalogJson from "./1118-schedule-l/catalog.json";
import { form1118ScheduleLSpec } from "./1118-schedule-l/spec.js";
import form1118CatalogJson from "./1118/catalog.json";
import { form1118Spec } from "./1118/spec.js";
import form1310CatalogJson from "./1310/catalog.json";
import { form1310Spec } from "./1310/spec.js";
import { form172Spec } from "./172/spec.js";
import { form2106Spec } from "./2106/spec.js";
import form2120CatalogJson from "./2120/catalog.json";
import { form2120Spec } from "./2120/spec.js";
import { form2210FSpec } from "./2210-f/spec.js";
import { form2210Spec } from "./2210/spec.js";
import { form2441Spec } from "./2441/spec.js";
import { form2555Spec } from "./2555/spec.js";
import form3115CatalogJson from "./3115/catalog.json";
import { form3115Spec } from "./3115/spec.js";
import { form3468Spec } from "./3468/spec.js";
import { form3800Spec } from "./3800/spec.js";
import { form3903Spec } from "./3903/spec.js";
import { form4136Spec } from "./4136/spec.js";
import { form4137Spec } from "./4137/spec.js";
import { form4255Spec } from "./4255/spec.js";
import form4547CatalogJson from "./4547/catalog.json";
import { form4547Spec } from "./4547/spec.js";
import { form4562Spec } from "./4562/spec.js";
import { form4563Spec } from "./4563/spec.js";
import { form461Spec } from "./461/spec.js";
import { form4684Spec } from "./4684/spec.js";
import { form4797Spec } from "./4797/spec.js";
import { form4835Spec } from "./4835/spec.js";
import { form4952Spec } from "./4952/spec.js";
import { form4970Spec } from "./4970/spec.js";
import { form4972Spec } from "./4972/spec.js";
import form5074CatalogJson from "./5074/catalog.json";
import { form5074Spec } from "./5074/spec.js";
import { form5329Spec } from "./5329/spec.js";
import form5471ScheduleECatalogJson from "./5471-schedule-e/catalog.json";
import { form5471ScheduleESpec } from "./5471-schedule-e/spec.js";
import form5471ScheduleG1CatalogJson from "./5471-schedule-g-1/catalog.json";
import { form5471ScheduleG1Spec } from "./5471-schedule-g-1/spec.js";
import form5471ScheduleHCatalogJson from "./5471-schedule-h/catalog.json";
import { form5471ScheduleHSpec } from "./5471-schedule-h/spec.js";
import form5471ScheduleI1CatalogJson from "./5471-schedule-i-1/catalog.json";
import { form5471ScheduleI1Spec } from "./5471-schedule-i-1/spec.js";
import form5471ScheduleJCatalogJson from "./5471-schedule-j/catalog.json";
import { form5471ScheduleJSpec } from "./5471-schedule-j/spec.js";
import form5471ScheduleMCatalogJson from "./5471-schedule-m/catalog.json";
import { form5471ScheduleMSpec } from "./5471-schedule-m/spec.js";
import form5471ScheduleOCatalogJson from "./5471-schedule-o/catalog.json";
import { form5471ScheduleOSpec } from "./5471-schedule-o/spec.js";
import form5471SchedulePCatalogJson from "./5471-schedule-p/catalog.json";
import { form5471SchedulePSpec } from "./5471-schedule-p/spec.js";
import form5471ScheduleQCatalogJson from "./5471-schedule-q/catalog.json";
import { form5471ScheduleQSpec } from "./5471-schedule-q/spec.js";
import form5471ScheduleRCatalogJson from "./5471-schedule-r/catalog.json";
import { form5471ScheduleRSpec } from "./5471-schedule-r/spec.js";
import { form5471Spec } from "./5471/spec.js";
import { form5695Spec } from "./5695/spec.js";
import form5713ScheduleACatalogJson from "./5713-schedule-a/catalog.json";
import { form5713ScheduleASpec } from "./5713-schedule-a/spec.js";
import form5713ScheduleBCatalogJson from "./5713-schedule-b/catalog.json";
import { form5713ScheduleBSpec } from "./5713-schedule-b/spec.js";
import form5713ScheduleCCatalogJson from "./5713-schedule-c/catalog.json";
import { form5713ScheduleCSpec } from "./5713-schedule-c/spec.js";
import form5713CatalogJson from "./5713/catalog.json";
import { form5713Spec } from "./5713/spec.js";
import { form5884Spec } from "./5884/spec.js";
import { form6198Spec } from "./6198/spec.js";
import { form6251Spec } from "./6251/spec.js";
import { form6252Spec } from "./6252/spec.js";
import { form6478Spec } from "./6478/spec.js";
import { form6765Spec } from "./6765/spec.js";
import { form6781Spec } from "./6781/spec.js";
import { form7203Spec } from "./7203/spec.js";
import form7204CatalogJson from "./7204/catalog.json";
import { form7204Spec } from "./7204/spec.js";
import form7205CatalogJson from "./7205/catalog.json";
import { form7205Spec } from "./7205/spec.js";
import { form7206Spec } from "./7206/spec.js";
import { form7207Spec } from "./7207/spec.js";
import { form7210Spec } from "./7210/spec.js";
import { form7211Spec } from "./7211/spec.js";
import { form7213Spec } from "./7213/spec.js";
import form7217CatalogJson from "./7217/catalog.json";
import { form7217Spec } from "./7217/spec.js";
import { form7218Spec } from "./7218/spec.js";
import { form7220Spec } from "./7220/spec.js";
import form8082CatalogJson from "./8082/catalog.json";
import { form8082Spec } from "./8082/spec.js";
import form8275RCatalogJson from "./8275-r/catalog.json";
import { form8275RSpec } from "./8275-r/spec.js";
import form8275CatalogJson from "./8275/catalog.json";
import { form8275Spec } from "./8275/spec.js";
import { form8283Spec } from "./8283/spec.js";
import { form8332Spec } from "./8332/spec.js";
import { form8379Spec } from "./8379/spec.js";
import { form8396Spec } from "./8396/spec.js";
import { form8582CRSpec } from "./8582-cr/spec.js";
import { form8582Spec } from "./8582/spec.js";
import { form8586Spec } from "./8586/spec.js";
import form8594CatalogJson from "./8594/catalog.json";
import { form8594Spec } from "./8594/spec.js";
import { form8606Spec } from "./8606/spec.js";
import { form8609ASpec } from "./8609-a/spec.js";
import { form8611Spec } from "./8611/spec.js";
import { form8615Spec } from "./8615/spec.js";
import { form8621Spec } from "./8621/spec.js";
import form8689CatalogJson from "./8689/catalog.json";
import { form8689Spec } from "./8689/spec.js";
import { form8697Spec } from "./8697/spec.js";
import { form8801Spec } from "./8801/spec.js";
import { form8814Spec } from "./8814/spec.js";
import { form8815Spec } from "./8815/spec.js";
import { form8820Spec } from "./8820/spec.js";
import { form8824Spec } from "./8824/spec.js";
import form8825CatalogJson from "./8825/catalog.json";
import { form8825Spec } from "./8825/spec.js";
import { form8826Spec } from "./8826/spec.js";
import { form8828Spec } from "./8828/spec.js";
import { form8829Spec } from "./8829/spec.js";
import { form8833Spec } from "./8833/spec.js";
import { form8834Spec } from "./8834/spec.js";
import { form8835Spec } from "./8835/spec.js";
import form8838PCatalogJson from "./8838-p/catalog.json";
import { form8838PSpec } from "./8838-p/spec.js";
import form8838CatalogJson from "./8838/catalog.json";
import { form8838Spec } from "./8838/spec.js";
import { form8839Spec } from "./8839/spec.js";
import form8840CatalogJson from "./8840/catalog.json";
import { form8840Spec } from "./8840/spec.js";
import form8843CatalogJson from "./8843/catalog.json";
import { form8843Spec } from "./8843/spec.js";
import { form8844Spec } from "./8844/spec.js";
import { form8846Spec } from "./8846/spec.js";
import { form8853Spec } from "./8853/spec.js";
import form8854CatalogJson from "./8854/catalog.json";
import { form8854Spec } from "./8854/spec.js";
import form8858ScheduleMCatalogJson from "./8858-schedule-m/catalog.json";
import { form8858ScheduleMSpec } from "./8858-schedule-m/spec.js";
import form8858CatalogJson from "./8858/catalog.json";
import { form8858Spec } from "./8858/spec.js";
import { form8859Spec } from "./8859/spec.js";
import { form8862Spec } from "./8862/spec.js";
import { form8863Spec } from "./8863/spec.js";
import { form8864Spec } from "./8864/spec.js";
import form8865ScheduleGCatalogJson from "./8865-schedule-g/catalog.json";
import { form8865ScheduleGSpec } from "./8865-schedule-g/spec.js";
import form8865ScheduleHCatalogJson from "./8865-schedule-h/catalog.json";
import { form8865ScheduleHSpec } from "./8865-schedule-h/spec.js";
import form8865ScheduleK1CatalogJson from "./8865-schedule-k-1/catalog.json";
import { form8865ScheduleK1Spec } from "./8865-schedule-k-1/spec.js";
import form8865ScheduleOCatalogJson from "./8865-schedule-o/catalog.json";
import { form8865ScheduleOSpec } from "./8865-schedule-o/spec.js";
import form8865SchedulePCatalogJson from "./8865-schedule-p/catalog.json";
import { form8865SchedulePSpec } from "./8865-schedule-p/spec.js";
import form8865CatalogJson from "./8865/catalog.json";
import { form8865Spec } from "./8865/spec.js";
import form8866CatalogJson from "./8866/catalog.json";
import { form8866Spec } from "./8866/spec.js";
import form8867CatalogJson from "./8867/catalog.json";
import { form8867Spec } from "./8867/spec.js";
import form8873CatalogJson from "./8873/catalog.json";
import { form8873Spec } from "./8873/spec.js";
import { form8874Spec } from "./8874/spec.js";
import { form8880Spec } from "./8880/spec.js";
import { form8881Spec } from "./8881/spec.js";
import { form8882Spec } from "./8882/spec.js";
import form8883CatalogJson from "./8883/catalog.json";
import { form8883Spec } from "./8883/spec.js";
import form8886CatalogJson from "./8886/catalog.json";
import { form8886Spec } from "./8886/spec.js";
import { form8888Spec } from "./8888/spec.js";
import { form8889Spec } from "./8889/spec.js";
import { form8896Spec } from "./8896/spec.js";
import { form8900Spec } from "./8900/spec.js";
import { form8906Spec } from "./8906/spec.js";
import { form8908Spec } from "./8908/spec.js";
import { form8911ScheduleASpec } from "./8911-schedule-a/spec.js";
import { form8911Spec } from "./8911/spec.js";
import { form8912Spec } from "./8912/spec.js";
import { form8915FSpec } from "./8915-f/spec.js";
import { form8919Spec } from "./8919/spec.js";
import form8925CatalogJson from "./8925/catalog.json";
import { form8925Spec } from "./8925/spec.js";
import { form8932Spec } from "./8932/spec.js";
import { form8933ScheduleASpec } from "./8933-schedule-a/spec.js";
import { form8933ScheduleBSpec } from "./8933-schedule-b/spec.js";
import { form8933ScheduleCSpec } from "./8933-schedule-c/spec.js";
import { form8933ScheduleDSpec } from "./8933-schedule-d/spec.js";
import { form8933ScheduleESpec } from "./8933-schedule-e/spec.js";
import { form8933ScheduleFSpec } from "./8933-schedule-f/spec.js";
import { form8933Spec } from "./8933/spec.js";
import { form8936ScheduleASpec } from "./8936-schedule-a/spec.js";
import { form8936Spec } from "./8936/spec.js";
import { form8938Spec } from "./8938/spec.js";
import { form8941Spec } from "./8941/spec.js";
import { form8949Spec } from "./8949/spec.js";
import { form8958Spec } from "./8958/spec.js";
import { form8959Spec } from "./8959/spec.js";
import { form8960Spec } from "./8960/spec.js";
import { form8962Spec } from "./8962/spec.js";
import form8978ScheduleACatalogJson from "./8978-schedule-a/catalog.json";
import { form8978ScheduleASpec } from "./8978-schedule-a/spec.js";
import { form8978Spec } from "./8978/spec.js";
import form8990CatalogJson from "./8990/catalog.json";
import { form8990Spec } from "./8990/spec.js";
import form8992ScheduleACatalogJson from "./8992-schedule-a/catalog.json";
import { form8992ScheduleASpec } from "./8992-schedule-a/spec.js";
import { form8992Spec } from "./8992/spec.js";
import form8993CatalogJson from "./8993/catalog.json";
import { form8993Spec } from "./8993/spec.js";
import { form8994Spec } from "./8994/spec.js";
import form8995AScheduleACatalogJson from "./8995-a-schedule-a/catalog.json";
import { form8995AScheduleASpec } from "./8995-a-schedule-a/spec.js";
import form8995AScheduleBCatalogJson from "./8995-a-schedule-b/catalog.json";
import { form8995AScheduleBSpec } from "./8995-a-schedule-b/spec.js";
import { form8995AScheduleCSpec } from "./8995-a-schedule-c/spec.js";
import form8995AScheduleDCatalogJson from "./8995-a-schedule-d/catalog.json";
import { form8995AScheduleDSpec } from "./8995-a-schedule-d/spec.js";
import { form8995ASpec } from "./8995-a/spec.js";
import { form8995Spec } from "./8995/spec.js";
import form8997CatalogJson from "./8997/catalog.json";
import { form8997Spec } from "./8997/spec.js";
import form9000CatalogJson from "./9000/catalog.json";
import { form9000Spec } from "./9000/spec.js";
import form926CatalogJson from "./926/catalog.json";
import { form926Spec } from "./926/spec.js";
import { form965ASpec } from "./965-a/spec.js";
import form970CatalogJson from "./970/catalog.json";
import { form970Spec } from "./970/spec.js";
import { form982Spec } from "./982/spec.js";
import { schedule1ASpec } from "./schedule-1-a/spec.js";
import { schedule1Spec } from "./schedule-1/spec.js";
import { schedule2Spec } from "./schedule-2/spec.js";
import { schedule3Spec } from "./schedule-3/spec.js";
import { schedule8812Spec } from "./schedule-8812/spec.js";
import { scheduleASpec } from "./schedule-a/spec.js";
import { scheduleBSpec } from "./schedule-b/spec.js";
import { scheduleCSpec } from "./schedule-c/spec.js";
import { scheduleDSpec } from "./schedule-d/spec.js";
import { scheduleESpec } from "./schedule-e/spec.js";
import { scheduleEICSpec } from "./schedule-eic/spec.js";
import { scheduleFSpec } from "./schedule-f/spec.js";
import { scheduleHSpec } from "./schedule-h/spec.js";
import { scheduleJSpec } from "./schedule-j/spec.js";
import scheduleLepCatalogJson from "./schedule-lep/catalog.json";
import { scheduleLepSpec } from "./schedule-lep/spec.js";
import { scheduleRSpec } from "./schedule-r/spec.js";
import { scheduleSESpec } from "./schedule-se/spec.js";
import formTTimberCatalogJson from "./t-timber/catalog.json";
import { formTTimberSpec } from "./t-timber/spec.js";
export const FEDERAL_CATALOGS = [
  fixtureFileSchema.parse(form8949CatalogJson),
  fixtureFileSchema.parse(scheduleDCatalogJson),
  fixtureFileSchema.parse(scheduleACatalogJson),
  fixtureFileSchema.parse(scheduleBCatalogJson),
  fixtureFileSchema.parse(scheduleCCatalogJson),
  fixtureFileSchema.parse(scheduleSECatalogJson),
  fixtureFileSchema.parse(form8582CatalogJson),
  fixtureFileSchema.parse(scheduleECatalogJson),
  fixtureFileSchema.parse(form8606CatalogJson),
  fixtureFileSchema.parse(form4562CatalogJson),
  fixtureFileSchema.parse(form8829CatalogJson),
  fixtureFileSchema.parse(form8889CatalogJson),
  fixtureFileSchema.parse(form8959CatalogJson),
  fixtureFileSchema.parse(form4952CatalogJson),
  fixtureFileSchema.parse(schedule8812CatalogJson),
  fixtureFileSchema.parse(form8960CatalogJson),
  fixtureFileSchema.parse(form8995ACatalogJson),
  fixtureFileSchema.parse(form8995CatalogJson),
  fixtureFileSchema.parse(form8995AScheduleCCatalogJson),
  fixtureFileSchema.parse(form8962CatalogJson),
  fixtureFileSchema.parse(schedule1CatalogJson),
  fixtureFileSchema.parse(schedule1ACatalogJson),
  fixtureFileSchema.parse(schedule2CatalogJson),
  fixtureFileSchema.parse(scheduleHCatalogJson),
  fixtureFileSchema.parse(form5695CatalogJson),
  fixtureFileSchema.parse(form6251CatalogJson),
  fixtureFileSchema.parse(form2441CatalogJson),
  fixtureFileSchema.parse(scheduleRCatalogJson),
  fixtureFileSchema.parse(schedule3CatalogJson),
  fixtureFileSchema.parse(form4684CatalogJson),
  fixtureFileSchema.parse(scheduleEICCatalogJson),
  fixtureFileSchema.parse(form1040CatalogJson),
  fixtureFileSchema.parse(form1116CatalogJson),
  fixtureFileSchema.parse(form2210CatalogJson),
  fixtureFileSchema.parse(form8283CatalogJson),
  fixtureFileSchema.parse(form8801CatalogJson),
  fixtureFileSchema.parse(form8814CatalogJson),
  fixtureFileSchema.parse(scheduleFCatalogJson),
  fixtureFileSchema.parse(form461CatalogJson),
  fixtureFileSchema.parse(form965ACatalogJson),
  fixtureFileSchema.parse(form2106CatalogJson),
  fixtureFileSchema.parse(form2555CatalogJson),
  fixtureFileSchema.parse(form3800CatalogJson),
  fixtureFileSchema.parse(form3903CatalogJson),
  fixtureFileSchema.parse(form4136CatalogJson),
  fixtureFileSchema.parse(form4137CatalogJson),
  fixtureFileSchema.parse(form4255CatalogJson),
  fixtureFileSchema.parse(form4563CatalogJson),
  fixtureFileSchema.parse(form4797CatalogJson),
  fixtureFileSchema.parse(form4835CatalogJson),
  fixtureFileSchema.parse(form4970CatalogJson),
  fixtureFileSchema.parse(form4972CatalogJson),
  fixtureFileSchema.parse(form5329CatalogJson),
  fixtureFileSchema.parse(form5471CatalogJson),
  fixtureFileSchema.parse(form6198CatalogJson),
  fixtureFileSchema.parse(form6252CatalogJson),
  fixtureFileSchema.parse(form8396CatalogJson),
  fixtureFileSchema.parse(form8611CatalogJson),
  fixtureFileSchema.parse(form8615CatalogJson),
  fixtureFileSchema.parse(form8621CatalogJson),
  fixtureFileSchema.parse(form8697CatalogJson),
  fixtureFileSchema.parse(form8815CatalogJson),
  fixtureFileSchema.parse(form8828CatalogJson),
  fixtureFileSchema.parse(form8834CatalogJson),
  fixtureFileSchema.parse(form8839CatalogJson),
  fixtureFileSchema.parse(form8853CatalogJson),
  fixtureFileSchema.parse(form8859CatalogJson),
  fixtureFileSchema.parse(form8863CatalogJson),
  fixtureFileSchema.parse(form8880CatalogJson),
  fixtureFileSchema.parse(form8888CatalogJson),
  fixtureFileSchema.parse(form8911CatalogJson),
  fixtureFileSchema.parse(form8912CatalogJson),
  fixtureFileSchema.parse(form8915FCatalogJson),
  fixtureFileSchema.parse(form8919CatalogJson),
  fixtureFileSchema.parse(form8933CatalogJson),
  fixtureFileSchema.parse(form8936CatalogJson),
  fixtureFileSchema.parse(form8938CatalogJson),
  fixtureFileSchema.parse(form8978CatalogJson),
  fixtureFileSchema.parse(form8992CatalogJson),
  fixtureFileSchema.parse(form6781CatalogJson),
  fixtureFileSchema.parse(form7203CatalogJson),
  fixtureFileSchema.parse(form8582CRCatalogJson),
  fixtureFileSchema.parse(form8824CatalogJson),
  fixtureFileSchema.parse(form982CatalogJson),
  fixtureFileSchema.parse(form8958CatalogJson),
  fixtureFileSchema.parse(form8379CatalogJson),
  fixtureFileSchema.parse(form172CatalogJson),
  fixtureFileSchema.parse(form7206CatalogJson),
  fixtureFileSchema.parse(scheduleJCatalogJson),
  fixtureFileSchema.parse(form2210FCatalogJson),
  fixtureFileSchema.parse(form8332CatalogJson),
  fixtureFileSchema.parse(form8833CatalogJson),
  fixtureFileSchema.parse(form8862CatalogJson),
  fixtureFileSchema.parse(form3468CatalogJson),
  fixtureFileSchema.parse(form5884CatalogJson),
  fixtureFileSchema.parse(form6765CatalogJson),
  fixtureFileSchema.parse(form8586CatalogJson),
  fixtureFileSchema.parse(form8609ACatalogJson),
  fixtureFileSchema.parse(form8826CatalogJson),
  fixtureFileSchema.parse(form8844CatalogJson),
  fixtureFileSchema.parse(form8846CatalogJson),
  fixtureFileSchema.parse(form8881CatalogJson),
  fixtureFileSchema.parse(form8882CatalogJson),
  fixtureFileSchema.parse(form6478CatalogJson),
  fixtureFileSchema.parse(form7207CatalogJson),
  fixtureFileSchema.parse(form7210CatalogJson),
  fixtureFileSchema.parse(form7211CatalogJson),
  fixtureFileSchema.parse(form7213CatalogJson),
  fixtureFileSchema.parse(form7218CatalogJson),
  fixtureFileSchema.parse(form7220CatalogJson),
  fixtureFileSchema.parse(form8820CatalogJson),
  fixtureFileSchema.parse(form8835CatalogJson),
  fixtureFileSchema.parse(form8864CatalogJson),
  fixtureFileSchema.parse(form8874CatalogJson),
  fixtureFileSchema.parse(form8896CatalogJson),
  fixtureFileSchema.parse(form8900CatalogJson),
  fixtureFileSchema.parse(form8906CatalogJson),
  fixtureFileSchema.parse(form8908CatalogJson),
  fixtureFileSchema.parse(form8932CatalogJson),
  fixtureFileSchema.parse(form8941CatalogJson),
  fixtureFileSchema.parse(form8994CatalogJson),
  fixtureFileSchema.parse(form8911ScheduleACatalogJson),
  fixtureFileSchema.parse(form8936ScheduleACatalogJson),
  fixtureFileSchema.parse(form8933ScheduleACatalogJson),
  fixtureFileSchema.parse(form8933ScheduleBCatalogJson),
  fixtureFileSchema.parse(form8933ScheduleCCatalogJson),
  fixtureFileSchema.parse(form8933ScheduleDCatalogJson),
  fixtureFileSchema.parse(form8933ScheduleECatalogJson),
  fixtureFileSchema.parse(form8933ScheduleFCatalogJson),
  fixtureFileSchema.parse(scheduleLepCatalogJson),
  fixtureFileSchema.parse(form1116ScheduleBCatalogJson),
  fixtureFileSchema.parse(form1116ScheduleCCatalogJson),
  fixtureFileSchema.parse(form1310CatalogJson),
  fixtureFileSchema.parse(form2120CatalogJson),
  fixtureFileSchema.parse(form4547CatalogJson),
  fixtureFileSchema.parse(form7205CatalogJson),
  fixtureFileSchema.parse(form7217CatalogJson),
  fixtureFileSchema.parse(form8082CatalogJson),
  fixtureFileSchema.parse(form8275CatalogJson),
  fixtureFileSchema.parse(form8275RCatalogJson),
  fixtureFileSchema.parse(form8594CatalogJson),
  fixtureFileSchema.parse(form8867CatalogJson),
  fixtureFileSchema.parse(form8886CatalogJson),
  fixtureFileSchema.parse(form8990CatalogJson),
  fixtureFileSchema.parse(form8995AScheduleACatalogJson),
  fixtureFileSchema.parse(form8995AScheduleBCatalogJson),
  fixtureFileSchema.parse(form8995AScheduleDCatalogJson),
  fixtureFileSchema.parse(form8997CatalogJson),
  fixtureFileSchema.parse(form9000CatalogJson),
  fixtureFileSchema.parse(form1065ScheduleDCatalogJson),
  fixtureFileSchema.parse(form3115CatalogJson),
  fixtureFileSchema.parse(form5074CatalogJson),
  fixtureFileSchema.parse(form7204CatalogJson),
  fixtureFileSchema.parse(form8689CatalogJson),
  fixtureFileSchema.parse(form8825CatalogJson),
  fixtureFileSchema.parse(form8838CatalogJson),
  fixtureFileSchema.parse(form8838PCatalogJson),
  fixtureFileSchema.parse(form8840CatalogJson),
  fixtureFileSchema.parse(form8843CatalogJson),
  fixtureFileSchema.parse(form8854CatalogJson),
  fixtureFileSchema.parse(form8866CatalogJson),
  fixtureFileSchema.parse(form8873CatalogJson),
  fixtureFileSchema.parse(form8883CatalogJson),
  fixtureFileSchema.parse(form8925CatalogJson),
  fixtureFileSchema.parse(form8978ScheduleACatalogJson),
  fixtureFileSchema.parse(form970CatalogJson),
  fixtureFileSchema.parse(formTTimberCatalogJson),
  fixtureFileSchema.parse(form5471ScheduleECatalogJson),
  fixtureFileSchema.parse(form5471ScheduleG1CatalogJson),
  fixtureFileSchema.parse(form5471ScheduleHCatalogJson),
  fixtureFileSchema.parse(form5471ScheduleI1CatalogJson),
  fixtureFileSchema.parse(form5471ScheduleJCatalogJson),
  fixtureFileSchema.parse(form5471ScheduleMCatalogJson),
  fixtureFileSchema.parse(form5471ScheduleOCatalogJson),
  fixtureFileSchema.parse(form5471SchedulePCatalogJson),
  fixtureFileSchema.parse(form5471ScheduleQCatalogJson),
  fixtureFileSchema.parse(form5471ScheduleRCatalogJson),
  fixtureFileSchema.parse(form8992ScheduleACatalogJson),
  fixtureFileSchema.parse(form8993CatalogJson),
  fixtureFileSchema.parse(form8858CatalogJson),
  fixtureFileSchema.parse(form8858ScheduleMCatalogJson),
  fixtureFileSchema.parse(form8865CatalogJson),
  fixtureFileSchema.parse(form8865ScheduleGCatalogJson),
  fixtureFileSchema.parse(form8865ScheduleHCatalogJson),
  fixtureFileSchema.parse(form8865ScheduleK1CatalogJson),
  fixtureFileSchema.parse(form8865ScheduleOCatalogJson),
  fixtureFileSchema.parse(form8865SchedulePCatalogJson),
  fixtureFileSchema.parse(form926CatalogJson),
  fixtureFileSchema.parse(form5713CatalogJson),
  fixtureFileSchema.parse(form5713ScheduleACatalogJson),
  fixtureFileSchema.parse(form5713ScheduleBCatalogJson),
  fixtureFileSchema.parse(form5713ScheduleCCatalogJson),
  fixtureFileSchema.parse(form1118CatalogJson),
  fixtureFileSchema.parse(form1118ScheduleICatalogJson),
  fixtureFileSchema.parse(form1118ScheduleJCatalogJson),
  fixtureFileSchema.parse(form1118ScheduleKCatalogJson),
  fixtureFileSchema.parse(form1118ScheduleLCatalogJson),
];

/* A tuple, so that each spec keeps its own type: filingInfo.ts reads FilingInfo from it. */
export const FEDERAL_SPECS = [
  form8949Spec,
  scheduleDSpec,
  form1040Spec,
  scheduleASpec,
  scheduleBSpec,
  form4562Spec,
  form8829Spec,
  scheduleCSpec,
  scheduleSESpec,
  form8582Spec,
  scheduleESpec,
  schedule1Spec,
  schedule1ASpec,
  schedule2Spec,
  schedule3Spec,
  form2441Spec,
  scheduleRSpec,
  scheduleHSpec,
  form5695Spec,
  form8606Spec,
  form8889Spec,
  form4952Spec,
  schedule8812Spec,
  form8959Spec,
  form8960Spec,
  form8995ASpec,
  form8995Spec,
  form6251Spec,
  form8995AScheduleCSpec,
  form8962Spec,
  form4684Spec,
  scheduleEICSpec,
  form8283Spec,
  form1116Spec,
  form2210Spec,
  form8801Spec,
  form8814Spec,
  scheduleFSpec,
  form461Spec,
  form965ASpec,
  form2106Spec,
  form2555Spec,
  form3800Spec,
  form3903Spec,
  form4136Spec,
  form4137Spec,
  form4255Spec,
  form4563Spec,
  form4797Spec,
  form4835Spec,
  form4970Spec,
  form4972Spec,
  form5329Spec,
  form5471Spec,
  form6198Spec,
  form6252Spec,
  form8396Spec,
  form8611Spec,
  form8615Spec,
  form8621Spec,
  form8697Spec,
  form8815Spec,
  form8828Spec,
  form8834Spec,
  form8839Spec,
  form8853Spec,
  form8859Spec,
  form8863Spec,
  form8880Spec,
  form8888Spec,
  form8911Spec,
  form8912Spec,
  form8915FSpec,
  form8919Spec,
  form8933Spec,
  form8936Spec,
  form8938Spec,
  form8978Spec,
  form8992Spec,
  form6781Spec,
  form7203Spec,
  form8582CRSpec,
  form8824Spec,
  form982Spec,
  form8958Spec,
  form8379Spec,
  form172Spec,
  form7206Spec,
  scheduleJSpec,
  form2210FSpec,
  form8332Spec,
  form8833Spec,
  form8862Spec,
  form3468Spec,
  form5884Spec,
  form6765Spec,
  form8586Spec,
  form8609ASpec,
  form8826Spec,
  form8844Spec,
  form8846Spec,
  form8881Spec,
  form8882Spec,
  form6478Spec,
  form7207Spec,
  form7210Spec,
  form7211Spec,
  form7213Spec,
  form7218Spec,
  form7220Spec,
  form8820Spec,
  form8835Spec,
  form8864Spec,
  form8874Spec,
  form8896Spec,
  form8900Spec,
  form8906Spec,
  form8908Spec,
  form8932Spec,
  form8941Spec,
  form8994Spec,
  form8911ScheduleASpec,
  form8936ScheduleASpec,
  form8933ScheduleASpec,
  form8933ScheduleBSpec,
  form8933ScheduleCSpec,
  form8933ScheduleDSpec,
  form8933ScheduleESpec,
  form8933ScheduleFSpec,
  scheduleLepSpec,
  form1116ScheduleBSpec,
  form1116ScheduleCSpec,
  form1310Spec,
  form2120Spec,
  form4547Spec,
  form7205Spec,
  form7217Spec,
  form8082Spec,
  form8275Spec,
  form8275RSpec,
  form8594Spec,
  form8867Spec,
  form8886Spec,
  form8990Spec,
  form8995AScheduleASpec,
  form8995AScheduleBSpec,
  form8995AScheduleDSpec,
  form8997Spec,
  form9000Spec,
  form1065ScheduleDSpec,
  form3115Spec,
  form5074Spec,
  form7204Spec,
  form8689Spec,
  form8825Spec,
  form8838Spec,
  form8838PSpec,
  form8840Spec,
  form8843Spec,
  form8854Spec,
  form8866Spec,
  form8873Spec,
  form8883Spec,
  form8925Spec,
  form8978ScheduleASpec,
  form970Spec,
  formTTimberSpec,
  form5471ScheduleESpec,
  form5471ScheduleG1Spec,
  form5471ScheduleHSpec,
  form5471ScheduleI1Spec,
  form5471ScheduleJSpec,
  form5471ScheduleMSpec,
  form5471ScheduleOSpec,
  form5471SchedulePSpec,
  form5471ScheduleQSpec,
  form5471ScheduleRSpec,
  form8992ScheduleASpec,
  form8993Spec,
  form8858Spec,
  form8858ScheduleMSpec,
  form8865Spec,
  form8865ScheduleGSpec,
  form8865ScheduleHSpec,
  form8865ScheduleK1Spec,
  form8865ScheduleOSpec,
  form8865SchedulePSpec,
  form926Spec,
  form5713Spec,
  form5713ScheduleASpec,
  form5713ScheduleBSpec,
  form5713ScheduleCSpec,
  form1118Spec,
  form1118ScheduleISpec,
  form1118ScheduleJSpec,
  form1118ScheduleKSpec,
  form1118ScheduleLSpec,
] as const;

export const FEDERAL_FORMS: FormSpec[] = [...FEDERAL_SPECS];
