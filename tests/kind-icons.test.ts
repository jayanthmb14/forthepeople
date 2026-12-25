/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * The line icon per kind of office, certificate, RTI letter and exam
 * (src/components/services-2/kind-icons.ts), on names as they are stored.
 */

import { describe, expect, it } from "vitest";
import {
  Baby, Briefcase, Building2, CarFront, Castle, Droplets, FileText, Gavel, GraduationCap, HardHat, Hospital, House, IdCard, Landmark, NotebookPen,
  ReceiptIndianRupee, ScrollText, ShieldCheck, Sprout, TrafficCone, TrainFront, UsersRound, Waves, Wheat,
} from "lucide-react";
import { examIcon, letterIcon, officeIcon, serviceIcon } from "@/components/services-2/kind-icons";

describe("kind icons", () => {
  it.each([
    ["District Hospital Mandya", "Health & Family Welfare", Hospital],
    ["Mumbai Suburban Collector Office", "Revenue Department", Landmark],
    ["Office of the Deputy Commissioner, Bengaluru Urban", "District Administration", Landmark],
    ["GST Commissionerate Mumbai", "CBIC / GST", ReceiptIndianRupee],
    ["Pune City Police Commissionerate", "Maharashtra Police", ShieldCheck],
    ["Patiala House Courts (District Court)", "Judiciary", Gavel],
    ["Regional Transport Office (RTO) Mandya", "Transport Department", CarFront],
    ["DMRC Corporate Office (Metro Bhawan)", "DMRC", TrainFront],
    ["Passport Seva Kendra (BKC)", "Ministry of External Affairs", IdCard],
    ["Pune Zilla Parishad Office", "Rural Local Government, Maharashtra ZP", UsersRound],
    ["BMC Head Office", "Brihanmumbai Municipal Corporation", Building2],
    ["Mysuru Palace Board", "Heritage", Castle],
  ])("office: %s", (name, department, icon) => expect(officeIcon({ name, department })).toBe(icon));

  it.each([
    ["Property Registration", "Land", House], // "registration" is not a ration card
    ["Ration Card Application (Mumbai)", "FOOD", Wheat],
    ["Birth/Death Certificate (BMC)", "CIVIL", Baby],
    ["Caste Certificate", "Certificates", ScrollText],
    ["Driving License", "Transport", CarFront],
    ["Water Connection (BMC)", "UTILITIES", Droplets],
    ["Something new", "Other", FileText],
  ])("service: %s", (name, category, icon) => expect(serviceIcon(name, category)).toBe(icon));

  it.each([
    ["Sugar Mill Farmer Arrears", Sprout],
    ["BBMP Road Tender & Contractor Details", TrafficCone],
    ["Metro Rail Project Status & Land Acquisition", TrainFront],
    ["Drainage & Waterlogging Status", Waves],
    ["Property Tax Assessment Details", ReceiptIndianRupee],
  ])("letter: %s", (topic, icon) => expect(letterIcon(topic)).toBe(icon));

  it.each([
    ["IBPS RRB (Regional Rural Banks) Officer & Office Assistant 2026", "Institute of Banking Personnel Selection (IBPS)", Landmark],
    ["RRB Group D (Level 1) Recruitment 2026", "Railway Recruitment Boards (RRB)", TrainFront],
    ["Maharashtra Police Constable Recruitment 2026", "Maharashtra Police", ShieldCheck],
    ["MPSC Engineering Services 2026", "Maharashtra Public Service Commission (MPSC)", HardHat],
    ["KPSC Group-A & B 319 posts Gazetted Probationers", "KPSC", Briefcase],
    ["DSSSB TGT / PGT / PRT Recruitment 2026", "Delhi Subordinate Services Selection Board (DSSSB)", GraduationCap],
    ["DSSSB Junior Clerk / LDC / Steno / Patwari 2026", "Delhi Subordinate Services Selection Board (DSSSB)", Briefcase],
    ["Delhi Jal Board JE / AE Recruitment 2026", "Delhi Jal Board (DJB)", HardHat],
    ["A test nobody knows", null, NotebookPen],
  ])("exam: %s", (title, body, icon) => expect(examIcon(title, body)).toBe(icon));
});
