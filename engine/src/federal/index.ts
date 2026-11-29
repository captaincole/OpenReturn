/*
 * Order is upstreams-first (8949 → Schedule D → 1040) only to keep the
 * fixpoint pass count low; any order converges. To add a form, follow
 * the checklist in engine/README.md.
 */

import { fixtureFileSchema } from "../catalog.js";
import { makeFormSpec, type FormSpec } from "../formSpec.js";
import { register as registerForm1040 } from "./1040/bindings.js";
import { register as registerForm1116 } from "./1116/bindings.js";
import { register as registerForm172 } from "./172/bindings.js";
import { register as registerForm2106 } from "./2106/bindings.js";
import { register as registerForm2210F } from "./2210-f/bindings.js";
import { register as registerForm2210 } from "./2210/bindings.js";
import { register as registerForm2441 } from "./2441/bindings.js";
import { register as registerForm2555 } from "./2555/bindings.js";
import { register as registerForm3468 } from "./3468/bindings.js";
import { register as registerForm3800 } from "./3800/bindings.js";
import { form3800CopyCount, form3800SourceRows } from "./3800/breakdown.js";
import { register as registerForm3903 } from "./3903/bindings.js";
import { register as registerForm4136 } from "./4136/bindings.js";
import { register as registerForm4137 } from "./4137/bindings.js";
import { register as registerForm4255 } from "./4255/bindings.js";
import { form4255CopyCount } from "./4255/copies.js";
import { register as registerForm4562 } from "./4562/bindings.js";
import { register as registerForm4563 } from "./4563/bindings.js";
import { register as registerForm461 } from "./461/bindings.js";
import { register as registerForm4684 } from "./4684/bindings.js";
import { register as registerForm4797 } from "./4797/bindings.js";
import { form4797CopyCount } from "./4797/copies.js";
import { register as registerForm4835 } from "./4835/bindings.js";
import { register as registerForm4952 } from "./4952/bindings.js";
import { register as registerForm4970 } from "./4970/bindings.js";
import { register as registerForm4972 } from "./4972/bindings.js";
import { register as registerForm5329 } from "./5329/bindings.js";
import { register as registerForm5471 } from "./5471/bindings.js";
import { register as registerForm5695 } from "./5695/bindings.js";
import { register as registerForm5884 } from "./5884/bindings.js";
import { register as registerForm6198 } from "./6198/bindings.js";
import { register as registerForm6251 } from "./6251/bindings.js";
import { register as registerForm6252 } from "./6252/bindings.js";
import { register as registerForm6478 } from "./6478/bindings.js";
import { register as registerForm6765 } from "./6765/bindings.js";
import { register as registerForm6781 } from "./6781/bindings.js";
import { register as registerForm7203 } from "./7203/bindings.js";
import { register as registerForm7206 } from "./7206/bindings.js";
import { register as registerForm7207 } from "./7207/bindings.js";
import { register as registerForm7210 } from "./7210/bindings.js";
import { register as registerForm7211 } from "./7211/bindings.js";
import { register as registerForm7213 } from "./7213/bindings.js";
import { register as registerForm7218 } from "./7218/bindings.js";
import { register as registerForm8283 } from "./8283/bindings.js";
import { register as registerForm8332 } from "./8332/bindings.js";
import { register as registerForm8379 } from "./8379/bindings.js";
import { register as registerForm8396 } from "./8396/bindings.js";
import { register as registerForm8582CR } from "./8582-cr/bindings.js";
import { register as registerForm8582 } from "./8582/bindings.js";
import { register as registerForm8586 } from "./8586/bindings.js";
import { register as registerForm8606 } from "./8606/bindings.js";
import { register as registerForm8609A } from "./8609-a/bindings.js";
import { register as registerForm8611 } from "./8611/bindings.js";
import { register as registerForm8615 } from "./8615/bindings.js";
import { register as registerForm8621 } from "./8621/bindings.js";
import { register as registerForm8697 } from "./8697/bindings.js";
import { register as registerForm8801 } from "./8801/bindings.js";
import { register as registerForm8814 } from "./8814/bindings.js";
import { register as registerForm8815 } from "./8815/bindings.js";
import { register as registerForm8820 } from "./8820/bindings.js";
import { form8820CopyCount } from "./8820/copies.js";
import { register as registerForm8824 } from "./8824/bindings.js";
import { form8824CopyCount } from "./8824/printed.js";
import { register as registerForm8826 } from "./8826/bindings.js";
import { register as registerForm8828 } from "./8828/bindings.js";
import { register as registerForm8829 } from "./8829/bindings.js";
import { register as registerForm8833 } from "./8833/bindings.js";
import { register as registerForm8834 } from "./8834/bindings.js";
import { register as registerForm8835 } from "./8835/bindings.js";
import { register as registerForm8839 } from "./8839/bindings.js";
import { register as registerForm8844 } from "./8844/bindings.js";
import { register as registerForm8846 } from "./8846/bindings.js";
import { register as registerForm8853 } from "./8853/bindings.js";
import { register as registerForm8859 } from "./8859/bindings.js";
import { register as registerForm8862 } from "./8862/bindings.js";
import { register as registerForm8863 } from "./8863/bindings.js";
import { register as registerForm8864 } from "./8864/bindings.js";
import { register as registerForm8874 } from "./8874/bindings.js";
import { register as registerForm8880 } from "./8880/bindings.js";
import { register as registerForm8881 } from "./8881/bindings.js";
import { register as registerForm8882 } from "./8882/bindings.js";
import { register as registerForm8888 } from "./8888/bindings.js";
import { register as registerForm8889 } from "./8889/bindings.js";
import { register as registerForm8896 } from "./8896/bindings.js";
import { register as registerForm8900 } from "./8900/bindings.js";
import { register as registerForm8906 } from "./8906/bindings.js";
import { register as registerForm8908 } from "./8908/bindings.js";
import { register as registerForm8911ScheduleA } from "./8911-schedule-a/bindings.js";
import { register as registerForm8911 } from "./8911/bindings.js";
import { register as registerForm8912 } from "./8912/bindings.js";
import { form8912CopyCount } from "./8912/copies.js";
import { register as registerForm8915F } from "./8915-f/bindings.js";
import { register as registerForm8919 } from "./8919/bindings.js";
import { register as registerForm8932 } from "./8932/bindings.js";
import { register as registerForm8933ScheduleA } from "./8933-schedule-a/bindings.js";
import { register as registerForm8933ScheduleB } from "./8933-schedule-b/bindings.js";
import { register as registerForm8933ScheduleC } from "./8933-schedule-c/bindings.js";
import { register as registerForm8933ScheduleD } from "./8933-schedule-d/bindings.js";
import { register as registerForm8933ScheduleE } from "./8933-schedule-e/bindings.js";
import { register as registerForm8933ScheduleF } from "./8933-schedule-f/bindings.js";
import { register as registerForm8933 } from "./8933/bindings.js";
import { register as registerForm8936ScheduleA } from "./8936-schedule-a/bindings.js";
import { register as registerForm8936 } from "./8936/bindings.js";
import { register as registerForm8938 } from "./8938/bindings.js";
import { register as registerForm8941 } from "./8941/bindings.js";
import { register as registerForm8949 } from "./8949/bindings.js";
import { register as registerForm8958 } from "./8958/bindings.js";
import { register as registerForm8959 } from "./8959/bindings.js";
import { register as registerForm8960 } from "./8960/bindings.js";
import { register as registerForm8962 } from "./8962/bindings.js";
import { register as registerForm8978 } from "./8978/bindings.js";
import { register as registerForm8992 } from "./8992/bindings.js";
import { register as registerForm8994 } from "./8994/bindings.js";
import { register as registerForm8995AScheduleC } from "./8995-a-schedule-c/bindings.js";
import { register as registerForm8995A } from "./8995-a/bindings.js";
import { register as registerForm8995 } from "./8995/bindings.js";
import { register as registerForm965A } from "./965-a/bindings.js";
import { register as registerForm982 } from "./982/bindings.js";
import { register as registerSchedule1A } from "./schedule-1-a/bindings.js";
import { register as registerSchedule1 } from "./schedule-1/bindings.js";
import { register as registerSchedule2 } from "./schedule-2/bindings.js";
import { register as registerSchedule3 } from "./schedule-3/bindings.js";
import { register as registerSchedule8812 } from "./schedule-8812/bindings.js";
import { register as registerScheduleA } from "./schedule-a/bindings.js";
import { register as registerScheduleB } from "./schedule-b/bindings.js";
import { register as registerScheduleC } from "./schedule-c/bindings.js";
import { register as registerScheduleD } from "./schedule-d/bindings.js";
import { register as registerScheduleE } from "./schedule-e/bindings.js";
import { register as registerScheduleEIC } from "./schedule-eic/bindings.js";
import { register as registerScheduleF } from "./schedule-f/bindings.js";
import { register as registerScheduleH } from "./schedule-h/bindings.js";
import { register as registerScheduleJ } from "./schedule-j/bindings.js";
import { register as registerScheduleR } from "./schedule-r/bindings.js";
import { register as registerScheduleSE } from "./schedule-se/bindings.js";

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
import { register as registerForm1065ScheduleD } from "./1065-schedule-d/bindings.js";
import form1065ScheduleDCatalogJson from "./1065-schedule-d/catalog.json";
import { register as registerForm1116ScheduleB } from "./1116-schedule-b/bindings.js";
import form1116ScheduleBCatalogJson from "./1116-schedule-b/catalog.json";
import { register as registerForm1116ScheduleC } from "./1116-schedule-c/bindings.js";
import form1116ScheduleCCatalogJson from "./1116-schedule-c/catalog.json";
import { register as registerForm1310 } from "./1310/bindings.js";
import form1310CatalogJson from "./1310/catalog.json";
import { register as registerForm2120 } from "./2120/bindings.js";
import form2120CatalogJson from "./2120/catalog.json";
import { register as registerForm3115 } from "./3115/bindings.js";
import form3115CatalogJson from "./3115/catalog.json";
import { register as registerForm4547 } from "./4547/bindings.js";
import form4547CatalogJson from "./4547/catalog.json";
import { register as registerForm5074 } from "./5074/bindings.js";
import form5074CatalogJson from "./5074/catalog.json";
import { register as registerForm7204 } from "./7204/bindings.js";
import form7204CatalogJson from "./7204/catalog.json";
import { register as registerForm7205 } from "./7205/bindings.js";
import form7205CatalogJson from "./7205/catalog.json";
import { register as registerForm7217 } from "./7217/bindings.js";
import form7217CatalogJson from "./7217/catalog.json";
import { register as registerForm8082 } from "./8082/bindings.js";
import form8082CatalogJson from "./8082/catalog.json";
import { register as registerForm8275R } from "./8275-r/bindings.js";
import form8275RCatalogJson from "./8275-r/catalog.json";
import { register as registerForm8275 } from "./8275/bindings.js";
import form8275CatalogJson from "./8275/catalog.json";
import { register as registerForm8594 } from "./8594/bindings.js";
import form8594CatalogJson from "./8594/catalog.json";
import { register as registerForm8689 } from "./8689/bindings.js";
import form8689CatalogJson from "./8689/catalog.json";
import { register as registerForm8825 } from "./8825/bindings.js";
import form8825CatalogJson from "./8825/catalog.json";
import { register as registerForm8838P } from "./8838-p/bindings.js";
import form8838PCatalogJson from "./8838-p/catalog.json";
import { register as registerForm8838 } from "./8838/bindings.js";
import form8838CatalogJson from "./8838/catalog.json";
import { register as registerForm8840 } from "./8840/bindings.js";
import form8840CatalogJson from "./8840/catalog.json";
import { register as registerForm8843 } from "./8843/bindings.js";
import form8843CatalogJson from "./8843/catalog.json";
import { register as registerForm8854 } from "./8854/bindings.js";
import form8854CatalogJson from "./8854/catalog.json";
import { register as registerForm8866 } from "./8866/bindings.js";
import form8866CatalogJson from "./8866/catalog.json";
import { register as registerForm8867 } from "./8867/bindings.js";
import form8867CatalogJson from "./8867/catalog.json";
import { register as registerForm8873 } from "./8873/bindings.js";
import form8873CatalogJson from "./8873/catalog.json";
import { register as registerForm8883 } from "./8883/bindings.js";
import form8883CatalogJson from "./8883/catalog.json";
import { register as registerForm8886 } from "./8886/bindings.js";
import form8886CatalogJson from "./8886/catalog.json";
import { register as registerForm8925 } from "./8925/bindings.js";
import form8925CatalogJson from "./8925/catalog.json";
import { register as registerForm8978ScheduleA } from "./8978-schedule-a/bindings.js";
import form8978ScheduleACatalogJson from "./8978-schedule-a/catalog.json";
import { register as registerForm8990 } from "./8990/bindings.js";
import form8990CatalogJson from "./8990/catalog.json";
import { register as registerForm8995AScheduleA } from "./8995-a-schedule-a/bindings.js";
import form8995AScheduleACatalogJson from "./8995-a-schedule-a/catalog.json";
import { register as registerForm8995AScheduleB } from "./8995-a-schedule-b/bindings.js";
import form8995AScheduleBCatalogJson from "./8995-a-schedule-b/catalog.json";
import { register as registerForm8995AScheduleD } from "./8995-a-schedule-d/bindings.js";
import form8995AScheduleDCatalogJson from "./8995-a-schedule-d/catalog.json";
import { register as registerForm8997 } from "./8997/bindings.js";
import form8997CatalogJson from "./8997/catalog.json";
import { register as registerForm9000 } from "./9000/bindings.js";
import form9000CatalogJson from "./9000/catalog.json";
import { register as registerForm970 } from "./970/bindings.js";
import form970CatalogJson from "./970/catalog.json";
import { register as registerScheduleLep } from "./schedule-lep/bindings.js";
import scheduleLepCatalogJson from "./schedule-lep/catalog.json";
import { register as registerFormTTimber } from "./t-timber/bindings.js";
import formTTimberCatalogJson from "./t-timber/catalog.json";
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
];

export const FEDERAL_FORMS: FormSpec[] = [
  makeFormSpec({
    formId: "form-8949",
    shortId: "8949",
    displayName: "Form 8949",
    relativeDir: "federal/8949",
    register: registerForm8949,
    copies: {
      count: (info) => info?.form8949Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form8949CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-d",
    shortId: "schedule-d",
    displayName: "Schedule D",
    relativeDir: "federal/schedule-d",
    register: registerScheduleD,
  }),
  makeFormSpec({
    formId: "form-1040",
    shortId: "1040",
    displayName: "Form 1040",
    relativeDir: "federal/1040",
    register: registerForm1040,
  }),
  makeFormSpec({
    formId: "schedule-a",
    shortId: "schedule-a",
    displayName: "Schedule A",
    relativeDir: "federal/schedule-a",
    register: registerScheduleA,
  }),
  makeFormSpec({
    formId: "schedule-b",
    shortId: "schedule-b",
    displayName: "Schedule B",
    relativeDir: "federal/schedule-b",
    register: registerScheduleB,
  }),
  /* Form 4562 (one per activity) and Form 8829 (one per home office) feed Schedules C and E. */
  makeFormSpec({
    formId: "form-4562",
    shortId: "4562",
    displayName: "Form 4562",
    relativeDir: "federal/4562",
    register: registerForm4562,
    copies: {
      count: (info) => info?.form4562Activities?.length ?? 1,
      select: (info, index) => info && { ...info, form4562CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8829",
    shortId: "8829",
    displayName: "Form 8829",
    relativeDir: "federal/8829",
    register: registerForm8829,
    copies: {
      count: (info) => info?.form8829Businesses?.length ?? 1,
      select: (info, index) => info && { ...info, form8829CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-c",
    shortId: "schedule-c",
    displayName: "Schedule C",
    relativeDir: "federal/schedule-c",
    register: registerScheduleC,
    copies: {
      count: (info) => info?.businesses?.length ?? 1,
      select: (info, index) => info && { ...info, scheduleCCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-se",
    shortId: "schedule-se",
    displayName: "Schedule SE",
    relativeDir: "federal/schedule-se",
    register: registerScheduleSE,
  }),
  makeFormSpec({
    formId: "form-8582",
    shortId: "8582",
    displayName: "Form 8582",
    relativeDir: "federal/8582",
    register: registerForm8582,
  }),
  makeFormSpec({
    formId: "schedule-e",
    shortId: "schedule-e",
    displayName: "Schedule E",
    relativeDir: "federal/schedule-e",
    register: registerScheduleE,
  }),
  makeFormSpec({
    formId: "schedule-1",
    shortId: "schedule-1",
    displayName: "Schedule 1",
    relativeDir: "federal/schedule-1",
    register: registerSchedule1,
  }),
  makeFormSpec({
    formId: "schedule-1-a",
    shortId: "schedule-1-a",
    displayName: "Schedule 1-A",
    relativeDir: "federal/schedule-1-a",
    register: registerSchedule1A,
  }),
  // Schedules 1–3 have no instructions sidecar: the IRS prints them in the 1040 booklet.
  makeFormSpec({
    formId: "schedule-2",
    shortId: "schedule-2",
    displayName: "Schedule 2",
    relativeDir: "federal/schedule-2",
    register: registerSchedule2,
  }),
  makeFormSpec({
    formId: "schedule-3",
    shortId: "schedule-3",
    displayName: "Schedule 3",
    relativeDir: "federal/schedule-3",
    register: registerSchedule3,
  }),
  makeFormSpec({
    formId: "form-2441",
    shortId: "2441",
    displayName: "Form 2441",
    relativeDir: "federal/2441",
    register: registerForm2441,
  }),
  makeFormSpec({
    formId: "schedule-r",
    shortId: "schedule-r",
    displayName: "Schedule R",
    relativeDir: "federal/schedule-r",
    register: registerScheduleR,
  }),
  makeFormSpec({
    formId: "schedule-h",
    shortId: "schedule-h",
    displayName: "Schedule H",
    relativeDir: "federal/schedule-h",
    register: registerScheduleH,
  }),
  makeFormSpec({
    formId: "form-5695",
    shortId: "5695",
    displayName: "Form 5695",
    relativeDir: "federal/5695",
    register: registerForm5695,
  }),
  makeFormSpec({
    formId: "form-8606",
    shortId: "8606",
    displayName: "Form 8606",
    relativeDir: "federal/8606",
    register: registerForm8606,
    copies: {
      count: (info) => info?.form8606Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form8606CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8889",
    shortId: "8889",
    displayName: "Form 8889",
    relativeDir: "federal/8889",
    register: registerForm8889,
  }),
  makeFormSpec({
    formId: "form-4952",
    shortId: "4952",
    displayName: "Form 4952",
    relativeDir: "federal/4952",
    register: registerForm4952,
  }),
  makeFormSpec({
    formId: "schedule-8812",
    shortId: "schedule-8812",
    displayName: "Schedule 8812",
    relativeDir: "federal/schedule-8812",
    register: registerSchedule8812,
  }),
  makeFormSpec({
    formId: "form-8959",
    shortId: "8959",
    displayName: "Form 8959",
    relativeDir: "federal/8959",
    register: registerForm8959,
  }),
  makeFormSpec({
    formId: "form-8960",
    shortId: "8960",
    displayName: "Form 8960",
    relativeDir: "federal/8960",
    register: registerForm8960,
  }),
  makeFormSpec({
    formId: "form-8995-a",
    shortId: "8995-a",
    displayName: "Form 8995-A",
    relativeDir: "federal/8995-a",
    register: registerForm8995A,
  }),
  makeFormSpec({
    formId: "form-8995",
    shortId: "8995",
    displayName: "Form 8995",
    relativeDir: "federal/8995",
    register: registerForm8995,
  }),
  makeFormSpec({
    formId: "form-6251",
    shortId: "6251",
    displayName: "Form 6251",
    relativeDir: "federal/6251",
    register: registerForm6251,
  }),
  makeFormSpec({
    formId: "form-8995-a-schedule-c",
    shortId: "8995-a-schedule-c",
    displayName: "Schedule C (Form 8995-A)",
    relativeDir: "federal/8995-a-schedule-c",
    register: registerForm8995AScheduleC,
  }),
  makeFormSpec({
    formId: "form-8962",
    shortId: "8962",
    displayName: "Form 8962",
    relativeDir: "federal/8962",
    register: registerForm8962,
  }),
  makeFormSpec({
    formId: "form-4684",
    shortId: "4684",
    displayName: "Form 4684",
    relativeDir: "federal/4684",
    register: registerForm4684,
    copies: {
      count: (info) => info?.casualtyEvents?.length ?? 1,
      select: (info, index) => info && { ...info, form4684CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-eic",
    shortId: "schedule-eic",
    displayName: "Schedule EIC",
    relativeDir: "federal/schedule-eic",
    register: registerScheduleEIC,
  }),
  makeFormSpec({
    formId: "form-8283",
    shortId: "8283",
    displayName: "Form 8283",
    relativeDir: "federal/8283",
    register: registerForm8283,
    /* Four Section A rows to a form (federal/8283/lines.ts form8283Plan). */
    copies: {
      count: (info) => info?.form8283Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form8283CopyIndex: index },
    },
  }),
  /* One Form 1116 for each category, the summary copy (Part IV) first (federal/1116/copies.ts). */
  makeFormSpec({
    formId: "form-1116",
    shortId: "1116",
    displayName: "Form 1116",
    relativeDir: "federal/1116",
    register: registerForm1116,
    copies: {
      count: (info) => Math.max(1, info?.foreignTax?.categories.length ?? 1),
      select: (info, index) => info && { ...info, form1116CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-2210",
    shortId: "2210",
    displayName: "Form 2210",
    relativeDir: "federal/2210",
    register: registerForm2210,
  }),
  makeFormSpec({
    formId: "form-8801",
    shortId: "8801",
    displayName: "Form 8801",
    relativeDir: "federal/8801",
    register: registerForm8801,
  }),
  makeFormSpec({
    formId: "form-8814",
    shortId: "8814",
    displayName: "Form 8814",
    relativeDir: "federal/8814",
    register: registerForm8814,
    copies: {
      count: (info) => info?.form8814Children?.length ?? 1,
      select: (info, index) => info && { ...info, form8814CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-f",
    shortId: "schedule-f",
    displayName: "Schedule F",
    relativeDir: "federal/schedule-f",
    register: registerScheduleF,
    copies: {
      count: (info) => info?.farms?.length ?? 1,
      select: (info, index) => info && { ...info, scheduleFCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-461",
    shortId: "461",
    displayName: "Form 461",
    relativeDir: "federal/461",
    register: registerForm461,
  }),
  makeFormSpec({
    formId: "form-965-a",
    shortId: "965-a",
    displayName: "Form 965-A",
    relativeDir: "federal/965-a",
    register: registerForm965A,
  }),
  makeFormSpec({
    formId: "form-2106",
    shortId: "2106",
    displayName: "Form 2106",
    relativeDir: "federal/2106",
    register: registerForm2106,
  }),
  makeFormSpec({
    formId: "form-2555",
    shortId: "2555",
    displayName: "Form 2555",
    relativeDir: "federal/2555",
    register: registerForm2555,
    // One Form 2555 for each person who claims an exclusion (federal/2555/filingInfo.ts).
    copies: {
      count: (info) => info?.form2555Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form2555CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-3800",
    shortId: "3800",
    displayName: "Form 3800",
    relativeDir: "federal/3800",
    register: registerForm3800,
    // More than 15 Part V or 35 Part VI rows: more copies of pages 8 and 9 (3800/breakdown.ts).
    copies: {
      count: (info) => form3800CopyCount(form3800SourceRows(info?.form3800Sources)),
      select: (info, index) => info && { ...info, form3800CopyIndex: index },
      laterCopyPages: [7, 8],
    },
  }),
  makeFormSpec({
    formId: "form-3903",
    shortId: "3903",
    displayName: "Form 3903",
    relativeDir: "federal/3903",
    register: registerForm3903,
  }),
  makeFormSpec({
    formId: "form-4136",
    shortId: "4136",
    displayName: "Form 4136",
    relativeDir: "federal/4136",
    register: registerForm4136,
  }),
  makeFormSpec({
    formId: "form-4137",
    shortId: "4137",
    displayName: "Form 4137",
    relativeDir: "federal/4137",
    register: registerForm4137,
    copies: {
      count: (info) => info?.form4137Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form4137CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-4255",
    shortId: "4255",
    displayName: "Form 4255",
    relativeDir: "federal/4255",
    register: registerForm4255,
    // More than four Part II properties: "attach additional Forms 4255" (4255/copies.ts).
    copies: {
      count: (info) => form4255CopyCount(info?.form4255),
      select: (info, index) => info && { ...info, form4255CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-4563",
    shortId: "4563",
    displayName: "Form 4563",
    relativeDir: "federal/4563",
    register: registerForm4563,
    // One Form 4563 for each person who excludes income (federal/4563/filingInfo.ts).
    copies: {
      count: (info) => info?.form4563Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form4563CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-4797",
    shortId: "4797",
    displayName: "Form 4797",
    relativeDir: "federal/4797",
    register: registerForm4797,
    // More than four properties in a part: "use additional forms" (4797/copies.ts).
    copies: {
      count: (info) => form4797CopyCount(info?.form4797),
      select: (info, index) => info && { ...info, form4797CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-4835",
    shortId: "4835",
    displayName: "Form 4835",
    relativeDir: "federal/4835",
    register: registerForm4835,
    /* One Form 4835 for each farm rental (federal/4835/farmTotals.ts); pages 2 and 3 are the instructions. */
    copies: {
      count: (info) => info?.form4835Copies?.length ?? 1,
      select: (info, index) => info && { ...info, ...info.form4835Copies?.[index] },
      laterCopyPages: [0],
    },
  }),
  makeFormSpec({
    formId: "form-4970",
    shortId: "4970",
    displayName: "Form 4970",
    relativeDir: "federal/4970",
    register: registerForm4970,
  }),
  makeFormSpec({
    formId: "form-4972",
    shortId: "4972",
    displayName: "Form 4972",
    relativeDir: "federal/4972",
    register: registerForm4972,
  }),
  makeFormSpec({
    formId: "form-5329",
    shortId: "5329",
    displayName: "Form 5329",
    relativeDir: "federal/5329",
    register: registerForm5329,
    copies: {
      count: (info) => info?.form5329Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form5329CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-5471",
    shortId: "5471",
    displayName: "Form 5471",
    relativeDir: "federal/5471",
    register: registerForm5471,
  }),
  makeFormSpec({
    formId: "form-6198",
    shortId: "6198",
    displayName: "Form 6198",
    relativeDir: "federal/6198",
    register: registerForm6198,
    /* One copy for each activity that files it (irs-6198-inst-2025::sec::aggregation-or-separation::b01). */
    copies: {
      count: (info) => info?.form6198Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form6198CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-6252",
    shortId: "6252",
    displayName: "Form 6252",
    relativeDir: "federal/6252",
    register: registerForm6252,
    // One Form 6252 for each installment sale (federal/6252/totals.ts).
    copies: {
      count: (info) => info?.form6252Totals?.forms.length ?? 1,
      select: (info, index) => info && { ...info, form6252CopyIndex: index },
      // Pages 2–4 are the instructions: a later copy appends the form's page only.
      laterCopyPages: [0],
    },
  }),
  makeFormSpec({
    formId: "form-8396",
    shortId: "8396",
    displayName: "Form 8396",
    relativeDir: "federal/8396",
    register: registerForm8396,
  }),
  makeFormSpec({
    formId: "form-8611",
    shortId: "8611",
    displayName: "Form 8611",
    relativeDir: "federal/8611",
    register: registerForm8611,
    // One Form 8611 for each building (federal/8611/resolveInfo.ts); page 3 is instructions.
    copies: {
      count: (info) => Math.max(1, info?.form8611Copies?.length ?? 1),
      select: (info, index) => info && { ...info, form8611CopyIndex: index },
      laterCopyPages: [0, 1],
    },
  }),
  makeFormSpec({
    formId: "form-8615",
    shortId: "8615",
    displayName: "Form 8615",
    relativeDir: "federal/8615",
    register: registerForm8615,
  }),
  makeFormSpec({
    formId: "form-8621",
    shortId: "8621",
    displayName: "Form 8621",
    relativeDir: "federal/8621",
    register: registerForm8621,
    // One Form 8621 for each fund that files (federal/8621/totals.ts).
    copies: {
      count: (info) => info?.form8621Totals?.filed.length ?? 1,
      select: (info, index) => info && { ...info, form8621CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8697",
    shortId: "8697",
    displayName: "Form 8697",
    relativeDir: "federal/8697",
    register: registerForm8697,
    // More than 2 (Part I) or 3 (Part II) prior years: "attach additional Forms 8697" (8697/plan.ts).
    copies: {
      count: (info) => info?.form8697?.copyCount ?? 1,
      select: (info, index) => info && { ...info, form8697CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8815",
    shortId: "8815",
    displayName: "Form 8815",
    relativeDir: "federal/8815",
    register: registerForm8815,
  }),
  makeFormSpec({
    formId: "form-8828",
    shortId: "8828",
    displayName: "Form 8828",
    relativeDir: "federal/8828",
    register: registerForm8828,
    // One Form 8828 for each sold home that files (federal/8828/resolveInfo.ts).
    copies: {
      count: (info) => info?.form8828Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form8828CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8834",
    shortId: "8834",
    displayName: "Form 8834",
    relativeDir: "federal/8834",
    register: registerForm8834,
  }),
  makeFormSpec({
    formId: "form-8839",
    shortId: "8839",
    displayName: "Form 8839",
    relativeDir: "federal/8839",
    register: registerForm8839,
  }),
  makeFormSpec({
    formId: "form-8853",
    shortId: "8853",
    displayName: "Form 8853",
    relativeDir: "federal/8853",
    register: registerForm8853,
  }),
  makeFormSpec({
    formId: "form-8859",
    shortId: "8859",
    displayName: "Form 8859",
    relativeDir: "federal/8859",
    register: registerForm8859,
  }),
  makeFormSpec({
    formId: "form-8863",
    shortId: "8863",
    displayName: "Form 8863",
    relativeDir: "federal/8863",
    register: registerForm8863,
    /* One page 2 per student, and one more per pair of further institutions; page 1 prints once. */
    copies: {
      count: (info) => info?.form8863?.pages.length ?? 1,
      select: (info, index) => info && { ...info, form8863CopyIndex: index },
      laterCopyPages: [1],
    },
  }),
  makeFormSpec({
    formId: "form-8880",
    shortId: "8880",
    displayName: "Form 8880",
    relativeDir: "federal/8880",
    register: registerForm8880,
  }),
  makeFormSpec({
    formId: "form-8888",
    shortId: "8888",
    displayName: "Form 8888",
    relativeDir: "federal/8888",
    register: registerForm8888,
  }),
  makeFormSpec({
    formId: "form-8911",
    shortId: "8911",
    displayName: "Form 8911",
    relativeDir: "federal/8911",
    register: registerForm8911,
  }),
  makeFormSpec({
    formId: "form-8912",
    shortId: "8912",
    displayName: "Form 8912",
    relativeDir: "federal/8912",
    register: registerForm8912,
    // "Complete and attach as many copies of Part III ... Part IV" (federal/8912/copies.ts).
    copies: {
      count: (info) => form8912CopyCount(info?.form8912),
      select: (info, index) => info && { ...info, form8912CopyIndex: index },
      laterCopyPages: [1, 2],
    },
  }),
  makeFormSpec({
    formId: "form-8915-f",
    shortId: "8915-f",
    displayName: "Form 8915-F",
    relativeDir: "federal/8915-f",
    register: registerForm8915F,
    // One Form 8915-F for each person and item B year (8915-f/resolveInfo.ts).
    copies: {
      count: (info) => info?.form8915FCopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8915FCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8919",
    shortId: "8919",
    displayName: "Form 8919",
    relativeDir: "federal/8919",
    register: registerForm8919,
    copies: {
      count: (info) => info?.form8919Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form8919CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933",
    shortId: "8933",
    displayName: "Form 8933",
    relativeDir: "federal/8933",
    register: registerForm8933,
    // One Form 8933 for each facility, one for the elected credits and one for the K-1 credits (8933/copies.ts).
    copies: {
      count: (info) => info?.form8933Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8936",
    shortId: "8936",
    displayName: "Form 8936",
    relativeDir: "federal/8936",
    register: registerForm8936,
  }),
  makeFormSpec({
    formId: "form-8938",
    shortId: "8938",
    displayName: "Form 8938",
    relativeDir: "federal/8938",
    register: registerForm8938,
    /* One page 2 per foreign account, asset or issuer; page 1 prints once (resolveInfo.ts). */
    copies: {
      count: (info) => info?.form8938?.copies ?? 1,
      select: (info, index) => info && { ...info, form8938CopyIndex: index },
      laterCopyPages: [1],
    },
  }),
  makeFormSpec({
    formId: "form-8978",
    shortId: "8978",
    displayName: "Form 8978",
    relativeDir: "federal/8978",
    register: registerForm8978,
    /* One form for each source, the AAR form first, four years to a form (federal/8978/plan.ts). */
    copies: {
      count: (info) => Math.max(1, info?.form8978?.copies.length ?? 1),
      select: (info, index) => info && { ...info, form8978CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8992",
    shortId: "8992",
    displayName: "Form 8992",
    relativeDir: "federal/8992",
    register: registerForm8992,
  }),
  makeFormSpec({
    formId: "form-6781",
    shortId: "6781",
    displayName: "Form 6781",
    relativeDir: "federal/6781",
    register: registerForm6781,
  }),
  makeFormSpec({
    formId: "form-7203",
    shortId: "7203",
    displayName: "Form 7203",
    relativeDir: "federal/7203",
    register: registerForm7203,
    /* One copy for each S corporation K-1 that files it (irs-7203-inst-2025::sec::who-must-file::b01). */
    copies: {
      count: (info) => info?.form7203Entities?.length ?? 1,
      select: (info, index) => info && { ...info, form7203CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8582-cr",
    shortId: "8582-cr",
    displayName: "Form 8582-CR",
    relativeDir: "federal/8582-cr",
    register: registerForm8582CR,
  }),
  makeFormSpec({
    formId: "form-8824",
    shortId: "8824",
    displayName: "Form 8824",
    relativeDir: "federal/8824",
    register: registerForm8824,
    // One Form 8824 for each exchange, and for each Part IV sale beyond them (federal/8824/printed.ts).
    copies: {
      count: (info) => form8824CopyCount(info?.form8824Totals),
      select: (info, index) => info && { ...info, form8824CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-982",
    shortId: "982",
    displayName: "Form 982",
    relativeDir: "federal/982",
    register: registerForm982,
  }),
  makeFormSpec({
    formId: "form-8958",
    shortId: "8958",
    displayName: "Form 8958",
    relativeDir: "federal/8958",
    register: registerForm8958,
  }),
  makeFormSpec({
    formId: "form-8379",
    shortId: "8379",
    displayName: "Form 8379",
    relativeDir: "federal/8379",
    register: registerForm8379,
  }),
  makeFormSpec({
    formId: "form-172",
    shortId: "172",
    displayName: "Form 172",
    relativeDir: "federal/172",
    register: registerForm172,
  }),
  makeFormSpec({
    formId: "form-7206",
    shortId: "7206",
    displayName: "Form 7206",
    relativeDir: "federal/7206",
    register: registerForm7206,
    // One Form 7206 for each plan (the form's note).
    copies: {
      count: (info) => info?.form7206Plans?.length ?? 1,
      select: (info, index) => info && { ...info, form7206CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-j",
    shortId: "schedule-j",
    displayName: "Schedule J",
    relativeDir: "federal/schedule-j",
    register: registerScheduleJ,
  }),
  makeFormSpec({
    formId: "form-2210-f",
    shortId: "2210-f",
    displayName: "Form 2210-F",
    relativeDir: "federal/2210-f",
    register: registerForm2210F,
  }),
  makeFormSpec({
    formId: "form-8332",
    shortId: "8332",
    displayName: "Form 8332",
    relativeDir: "federal/8332",
    register: registerForm8332,
    // One Form 8332 for each child (irs-8332-form-2025::sec::form-8332-rev-december-2025::b01).
    copies: {
      count: (info) => Math.max(1, info?.form8332Copies?.length ?? 0),
      select: (info, index) => info && { ...info, form8332CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8833",
    shortId: "8833",
    displayName: "Form 8833",
    relativeDir: "federal/8833",
    register: registerForm8833,
    // One Form 8833 for each treaty-based return position (federal/8833/filingInfo.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8833Positions?.length ?? 1),
      select: (info, index) => info && { ...info, form8833CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8862",
    shortId: "8862",
    displayName: "Form 8862",
    relativeDir: "federal/8862",
    register: registerForm8862,
  }),
  makeFormSpec({
    formId: "form-3468",
    shortId: "3468",
    displayName: "Form 3468",
    relativeDir: "federal/3468",
    register: registerForm3468,
    // One Form 3468 for each property, and one for the cooperatives (3468/copies.ts).
    copies: {
      count: (info) => info?.form3468Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form3468CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-5884",
    shortId: "5884",
    displayName: "Form 5884",
    relativeDir: "federal/5884",
    register: registerForm5884,
  }),
  makeFormSpec({
    formId: "form-6765",
    shortId: "6765",
    displayName: "Form 6765",
    relativeDir: "federal/6765",
    register: registerForm6765,
  }),
  makeFormSpec({
    formId: "form-8586",
    shortId: "8586",
    displayName: "Form 8586",
    relativeDir: "federal/8586",
    register: registerForm8586,
  }),
  makeFormSpec({
    formId: "form-8609-a",
    shortId: "8609-a",
    displayName: "Form 8609-A",
    relativeDir: "federal/8609-a",
    register: registerForm8609A,
    // One Form 8609-A for each building (federal/8609-a/resolveInfo.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8609ACopies?.length ?? 1),
      select: (info, index) => info && { ...info, form8609ACopyIndex: index },
      laterCopyPages: [0],
    },
  }),
  makeFormSpec({
    formId: "form-8826",
    shortId: "8826",
    displayName: "Form 8826",
    relativeDir: "federal/8826",
    register: registerForm8826,
  }),
  makeFormSpec({
    formId: "form-8844",
    shortId: "8844",
    displayName: "Form 8844",
    relativeDir: "federal/8844",
    register: registerForm8844,
  }),
  makeFormSpec({
    formId: "form-8846",
    shortId: "8846",
    displayName: "Form 8846",
    relativeDir: "federal/8846",
    register: registerForm8846,
  }),
  makeFormSpec({
    formId: "form-8881",
    shortId: "8881",
    displayName: "Form 8881",
    relativeDir: "federal/8881",
    register: registerForm8881,
  }),
  makeFormSpec({
    formId: "form-8882",
    shortId: "8882",
    displayName: "Form 8882",
    relativeDir: "federal/8882",
    register: registerForm8882,
  }),
  makeFormSpec({
    formId: "form-6478",
    shortId: "6478",
    displayName: "Form 6478",
    relativeDir: "federal/6478",
    register: registerForm6478,
  }),
  makeFormSpec({
    formId: "form-7207",
    shortId: "7207",
    displayName: "Form 7207",
    relativeDir: "federal/7207",
    register: registerForm7207,
    // One Form 7207 for each facility, and one for the pass-through credits (7207/copies.ts).
    copies: {
      count: (info) => info?.form7207Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form7207CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-7210",
    shortId: "7210",
    displayName: "Form 7210",
    relativeDir: "federal/7210",
    register: registerForm7210,
    // One Form 7210 for each clean hydrogen facility (7210/resolveInfo.ts).
    copies: {
      count: (info) => info?.form7210Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form7210CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-7211",
    shortId: "7211",
    displayName: "Form 7211",
    relativeDir: "federal/7211",
    register: registerForm7211,
    // One form for each facility, and one for the pass-through credits (7211/copies.ts).
    copies: {
      count: (info) => info?.form7211Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form7211CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-7213",
    shortId: "7213",
    displayName: "Form 7213",
    relativeDir: "federal/7213",
    register: registerForm7213,
    // One Form 7213 for each facility, and one for the K-1 credits (7213/copies.ts).
    copies: {
      count: (info) => info?.form7213Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form7213CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-7218",
    shortId: "7218",
    displayName: "Form 7218",
    relativeDir: "federal/7218",
    register: registerForm7218,
    // One Form 7218 for each facility, and one for the pass-through credits (7218/copies.ts).
    copies: {
      count: (info) => info?.form7218Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form7218CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8820",
    shortId: "8820",
    displayName: "Form 8820",
    relativeDir: "federal/8820",
    register: registerForm8820,
    /* "Attach as many Part II pages as needed": one page 2 per 26 drugs; page 1 prints once (8820/copies.ts). */
    copies: {
      count: (info) => form8820CopyCount(info),
      select: (info, index) => info && { ...info, form8820CopyIndex: index },
      laterCopyPages: [1],
    },
  }),
  makeFormSpec({
    formId: "form-8835",
    shortId: "8835",
    displayName: "Form 8835",
    relativeDir: "federal/8835",
    register: registerForm8835,
    // One Form 8835 for each facility, and one for the pass-through credits (8835/copies.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8835Copies?.length ?? 1),
      select: (info, index) => info && { ...info, form8835CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8864",
    shortId: "8864",
    displayName: "Form 8864",
    relativeDir: "federal/8864",
    register: registerForm8864,
  }),
  makeFormSpec({
    formId: "form-8874",
    shortId: "8874",
    displayName: "Form 8874",
    relativeDir: "federal/8874",
    register: registerForm8874,
  }),
  makeFormSpec({
    formId: "form-8896",
    shortId: "8896",
    displayName: "Form 8896",
    relativeDir: "federal/8896",
    register: registerForm8896,
  }),
  makeFormSpec({
    formId: "form-8900",
    shortId: "8900",
    displayName: "Form 8900",
    relativeDir: "federal/8900",
    register: registerForm8900,
  }),
  makeFormSpec({
    formId: "form-8906",
    shortId: "8906",
    displayName: "Form 8906",
    relativeDir: "federal/8906",
    register: registerForm8906,
  }),
  makeFormSpec({
    formId: "form-8908",
    shortId: "8908",
    displayName: "Form 8908",
    relativeDir: "federal/8908",
    register: registerForm8908,
  }),
  makeFormSpec({
    formId: "form-8932",
    shortId: "8932",
    displayName: "Form 8932",
    relativeDir: "federal/8932",
    register: registerForm8932,
  }),
  makeFormSpec({
    formId: "form-8941",
    shortId: "8941",
    displayName: "Form 8941",
    relativeDir: "federal/8941",
    register: registerForm8941,
  }),
  makeFormSpec({
    formId: "form-8994",
    shortId: "8994",
    displayName: "Form 8994",
    relativeDir: "federal/8994",
    register: registerForm8994,
  }),
  makeFormSpec({
    formId: "form-8911-schedule-a",
    shortId: "8911-schedule-a",
    displayName: "Schedule A (Form 8911)",
    relativeDir: "federal/8911-schedule-a",
    register: registerForm8911ScheduleA,
    // One Schedule A for each item of refueling property (8911-schedule-a/properties.ts).
    copies: {
      count: (info) => info?.refuelingSchedulesA?.length ?? 1,
      select: (info, index) => info && { ...info, form8911ScheduleACopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8936-schedule-a",
    shortId: "8936-schedule-a",
    displayName: "Schedule A (Form 8936)",
    relativeDir: "federal/8936-schedule-a",
    register: registerForm8936ScheduleA,
    /* "Complete a separate Schedule A (Form 8936) for each clean vehicle placed in service" (8936-schedule-a/resolveInfo.ts). */
    copies: {
      count: (info) => Math.max(1, info?.cleanVehicles?.length ?? 1),
      select: (info, index) => info && { ...info, form8936ScheduleACopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933-schedule-a",
    shortId: "8933-schedule-a",
    displayName: "Schedule A (Form 8933)",
    relativeDir: "federal/8933-schedule-a",
    register: registerForm8933ScheduleA,
    // One for each supplier (8933-schedule-a/copies.ts).
    copies: {
      count: (info) => info?.form8933ScheduleACopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933ScheduleACopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933-schedule-b",
    shortId: "8933-schedule-b",
    displayName: "Schedule B (Form 8933)",
    relativeDir: "federal/8933-schedule-b",
    register: registerForm8933ScheduleB,
    // One for each disposal site the taxpayer operates (8933-schedule-b/copies.ts).
    copies: {
      count: (info) => info?.form8933ScheduleBCopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933ScheduleBCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933-schedule-c",
    shortId: "8933-schedule-c",
    displayName: "Schedule C (Form 8933)",
    relativeDir: "federal/8933-schedule-c",
    register: registerForm8933ScheduleC,
    // One for each EOR project the taxpayer operates (8933-schedule-c/copies.ts).
    copies: {
      count: (info) => info?.form8933ScheduleCCopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933ScheduleCCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933-schedule-d",
    shortId: "8933-schedule-d",
    displayName: "Schedule D (Form 8933)",
    relativeDir: "federal/8933-schedule-d",
    register: registerForm8933ScheduleD,
    // One for each supplier of each recapture event (8933-schedule-d/copies.ts).
    copies: {
      count: (info) => info?.form8933ScheduleDCopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933ScheduleDCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933-schedule-e",
    shortId: "8933-schedule-e",
    displayName: "Schedule E (Form 8933)",
    relativeDir: "federal/8933-schedule-e",
    register: registerForm8933ScheduleE,
    // One for each election made or received (8933-schedule-e/copies.ts).
    copies: {
      count: (info) => info?.form8933ScheduleECopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933ScheduleECopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8933-schedule-f",
    shortId: "8933-schedule-f",
    displayName: "Schedule F (Form 8933)",
    relativeDir: "federal/8933-schedule-f",
    register: registerForm8933ScheduleF,
    // One for each supplier of each utilization facility (8933-schedule-f/copies.ts).
    copies: {
      count: (info) => info?.form8933ScheduleFCopies?.length ?? 1,
      select: (info, index) => info && { ...info, form8933ScheduleFCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "schedule-lep",
    shortId: "schedule-lep",
    displayName: "Schedule LEP (Form 1040)",
    relativeDir: "federal/schedule-lep",
    register: registerScheduleLep,
    // One Schedule LEP for each person who asks (federal/schedule-lep/filingInfo.ts).
    copies: {
      count: (info) => info?.scheduleLepRequests?.length ?? 1,
      select: (info, index) => info && { ...info, scheduleLepCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-1116-schedule-b",
    shortId: "1116-schedule-b",
    displayName: "Schedule B (Form 1116)",
    relativeDir: "federal/1116-schedule-b",
    register: registerForm1116ScheduleB,
  }),
  makeFormSpec({
    formId: "form-1116-schedule-c",
    shortId: "1116-schedule-c",
    displayName: "Schedule C (Form 1116)",
    relativeDir: "federal/1116-schedule-c",
    register: registerForm1116ScheduleC,
  }),
  makeFormSpec({
    formId: "form-1310",
    shortId: "1310",
    displayName: "Form 1310",
    relativeDir: "federal/1310",
    register: registerForm1310,
    // One Form 1310 for each decedent whose refund is claimed (federal/1310/resolveInfo.ts).
    copies: {
      count: (info) => info?.form1310Copies?.length ?? 1,
      select: (info, index) => info && { ...info, form1310CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-2120",
    shortId: "2120",
    displayName: "Form 2120",
    relativeDir: "federal/2120",
    register: registerForm2120,
    // One Form 2120 per relative claimed under a multiple support agreement; more than four persons take a second.
    copies: {
      count: (info) => Math.max(1, info?.form2120Copies?.length ?? 0),
      select: (info, index) => info && { ...info, form2120CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-4547",
    shortId: "4547",
    displayName: "Form 4547",
    relativeDir: "federal/4547",
    register: registerForm4547,
  }),
  makeFormSpec({
    formId: "form-7205",
    shortId: "7205",
    displayName: "Form 7205",
    relativeDir: "federal/7205",
    register: registerForm7205,
  }),
  makeFormSpec({
    formId: "form-7217",
    shortId: "7217",
    displayName: "Form 7217",
    relativeDir: "federal/7217",
    register: registerForm7217,
  }),
  makeFormSpec({
    formId: "form-8082",
    shortId: "8082",
    displayName: "Form 8082",
    relativeDir: "federal/8082",
    register: registerForm8082,
    // One Form 8082 for each entity, and one more for each four more items (federal/8082/filingInfo.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8082Copies?.length ?? 1),
      select: (info, index) => info && { ...info, form8082CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8275",
    shortId: "8275",
    displayName: "Form 8275",
    relativeDir: "federal/8275",
    register: registerForm8275,
    // One Form 8275 for each disclosure statement (federal/8275/filingInfo.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8275Statements?.length ?? 1),
      select: (info, index) => info && { ...info, form8275CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8275-r",
    shortId: "8275-r",
    displayName: "Form 8275-R",
    relativeDir: "federal/8275-r",
    register: registerForm8275R,
    // One Form 8275-R for each regulation disclosure (federal/8275-r/filingInfo.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8275RDisclosures?.length ?? 1),
      select: (info, index) => info && { ...info, form8275RCopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8594",
    shortId: "8594",
    displayName: "Form 8594",
    relativeDir: "federal/8594",
    register: registerForm8594,
  }),
  makeFormSpec({
    formId: "form-8867",
    shortId: "8867",
    displayName: "Form 8867",
    relativeDir: "federal/8867",
    register: registerForm8867,
  }),
  makeFormSpec({
    formId: "form-8886",
    shortId: "8886",
    displayName: "Form 8886",
    relativeDir: "federal/8886",
    register: registerForm8886,
    // One Form 8886 for each reportable transaction (federal/8886/filingInfo.ts).
    copies: {
      count: (info) => Math.max(1, info?.form8886Transactions?.length ?? 1),
      select: (info, index) => info && { ...info, form8886CopyIndex: index },
    },
  }),
  makeFormSpec({
    formId: "form-8990",
    shortId: "8990",
    displayName: "Form 8990",
    relativeDir: "federal/8990",
    register: registerForm8990,
  }),
  makeFormSpec({
    formId: "form-8995-a-schedule-a",
    shortId: "8995-a-schedule-a",
    displayName: "Schedule A (Form 8995-A)",
    relativeDir: "federal/8995-a-schedule-a",
    register: registerForm8995AScheduleA,
  }),
  makeFormSpec({
    formId: "form-8995-a-schedule-b",
    shortId: "8995-a-schedule-b",
    displayName: "Schedule B (Form 8995-A)",
    relativeDir: "federal/8995-a-schedule-b",
    register: registerForm8995AScheduleB,
  }),
  makeFormSpec({
    formId: "form-8995-a-schedule-d",
    shortId: "8995-a-schedule-d",
    displayName: "Schedule D (Form 8995-A)",
    relativeDir: "federal/8995-a-schedule-d",
    register: registerForm8995AScheduleD,
  }),
  makeFormSpec({
    formId: "form-8997",
    shortId: "8997",
    displayName: "Form 8997",
    relativeDir: "federal/8997",
    register: registerForm8997,
  }),
  makeFormSpec({
    formId: "form-9000",
    shortId: "9000",
    displayName: "Form 9000",
    relativeDir: "federal/9000",
    register: registerForm9000,
    /* One form for each spouse who elects (irs-9000-form-2025::sec::department-of-the-treasury::b01). */
    copies: {
      count: (info) => info?.form9000Filers?.length ?? 1,
      select: (info, index) => info && { ...info, form9000CopyIndex: index },
      // Page 1 is the form; pages 2 to 4 are a blank page and the instructions.
      laterCopyPages: [0],
    },
  }),
  makeFormSpec({
    formId: "form-1065-schedule-d",
    shortId: "1065-schedule-d",
    displayName: "Schedule D (Form 1065)",
    relativeDir: "federal/1065-schedule-d",
    register: registerForm1065ScheduleD,
  }),
  makeFormSpec({
    formId: "form-3115",
    shortId: "3115",
    displayName: "Form 3115",
    relativeDir: "federal/3115",
    register: registerForm3115,
  }),
  makeFormSpec({
    formId: "form-5074",
    shortId: "5074",
    displayName: "Form 5074",
    relativeDir: "federal/5074",
    register: registerForm5074,
  }),
  makeFormSpec({
    formId: "form-7204",
    shortId: "7204",
    displayName: "Form 7204",
    relativeDir: "federal/7204",
    register: registerForm7204,
  }),
  makeFormSpec({
    formId: "form-8689",
    shortId: "8689",
    displayName: "Form 8689",
    relativeDir: "federal/8689",
    register: registerForm8689,
  }),
  makeFormSpec({
    formId: "form-8825",
    shortId: "8825",
    displayName: "Form 8825",
    relativeDir: "federal/8825",
    register: registerForm8825,
  }),
  makeFormSpec({
    formId: "form-8838",
    shortId: "8838",
    displayName: "Form 8838",
    relativeDir: "federal/8838",
    register: registerForm8838,
  }),
  makeFormSpec({
    formId: "form-8838-p",
    shortId: "8838-p",
    displayName: "Form 8838-P",
    relativeDir: "federal/8838-p",
    register: registerForm8838P,
  }),
  makeFormSpec({
    formId: "form-8840",
    shortId: "8840",
    displayName: "Form 8840",
    relativeDir: "federal/8840",
    register: registerForm8840,
  }),
  makeFormSpec({
    formId: "form-8843",
    shortId: "8843",
    displayName: "Form 8843",
    relativeDir: "federal/8843",
    register: registerForm8843,
  }),
  makeFormSpec({
    formId: "form-8854",
    shortId: "8854",
    displayName: "Form 8854",
    relativeDir: "federal/8854",
    register: registerForm8854,
  }),
  makeFormSpec({
    formId: "form-8866",
    shortId: "8866",
    displayName: "Form 8866",
    relativeDir: "federal/8866",
    register: registerForm8866,
  }),
  makeFormSpec({
    formId: "form-8873",
    shortId: "8873",
    displayName: "Form 8873",
    relativeDir: "federal/8873",
    register: registerForm8873,
  }),
  makeFormSpec({
    formId: "form-8883",
    shortId: "8883",
    displayName: "Form 8883",
    relativeDir: "federal/8883",
    register: registerForm8883,
  }),
  makeFormSpec({
    formId: "form-8925",
    shortId: "8925",
    displayName: "Form 8925",
    relativeDir: "federal/8925",
    register: registerForm8925,
  }),
  makeFormSpec({
    formId: "form-8978-schedule-a",
    shortId: "8978-schedule-a",
    displayName: "Schedule A (Form 8978)",
    relativeDir: "federal/8978-schedule-a",
    register: registerForm8978ScheduleA,
  }),
  makeFormSpec({
    formId: "form-970",
    shortId: "970",
    displayName: "Form 970",
    relativeDir: "federal/970",
    register: registerForm970,
  }),
  makeFormSpec({
    formId: "form-t-timber",
    shortId: "t-timber",
    displayName: "Form T (Timber)",
    relativeDir: "federal/t-timber",
    register: registerFormTTimber,
  }),
];
