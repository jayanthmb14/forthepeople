/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One line icon per kind of thing on the "Get help" pages, read from the
// words of the record, so a list can be scanned by its pictures: a hospital,
// a court and a bus stand never look alike. Matched on the English fields in
// every language; anything unknown gets the plain icon of its list.
import {
  Baby, BookOpen, Briefcase, Building, Building2, Bus, CarFront, Castle, Droplets, Factory, FilePenLine, FileText, Flame, Gavel,
  GraduationCap, HandHeart, HardHat, HeartHandshake, Hospital, House, IdCard, Landmark, LandPlot, Leaf, Mail, MapPinHouse,
  MonitorSmartphone, NotebookPen, Plane, RadioTower, ReceiptIndianRupee, ScrollText, ShieldCheck, Sprout, Stethoscope, Store, TrafficCone,
  TrainFront, TreePine, UsersRound, Waves, Wheat, Zap,
  type LucideIcon,
} from "lucide-react";

type Rules = Array<[RegExp, LucideIcon]>;

/** The first rule whose words are in the text. */
function pick(rules: Rules, fallback: LucideIcon, ...text: Array<string | null | undefined>): LucideIcon {
  const s = text.filter(Boolean).join(" ").toLowerCase();
  return rules.find(([re]) => re.test(s))?.[1] ?? fallback;
}

const OFFICE: Rules = [
  [/police/, ShieldCheck],
  [/\bfire\b/, Flame],
  [/hospital|health|medical/, Hospital],
  [/\bcourts?\b|legal|judici/, Gavel],
  [/passport/, IdCard],
  [/income tax|\bgst\b|customs|tax office|treasury/, ReceiptIndianRupee],
  [/\brto\b|regional transport|motor vehicle/, CarFront],
  [/railway|metro\b|\bdmrc\b/, TrainFront],
  [/airport|aviation/, Plane],
  [/post office|postal|\bgpo\b/, Mail],
  [/\bwater\b|\bjal\b|sewer/, Droplets],
  [/power|electric|\bcesc\b|\bbescom\b/, Zap],
  [/sub-registrar|registration|stamps/, FilePenLine],
  [/passenger|\bbus\b|transport/, Bus],
  [/telecom/, RadioTower],
  [/e-?sevai|seva sindhu|e-?governance|service centre/, MonitorSmartphone],
  [/educat|school|\bddpi\b/, GraduationCap],
  [/agricult|sericult|horticult|farm/, Sprout],
  [/forest/, TreePine],
  [/pollution|environment/, Leaf],
  [/employment|labour|provident|\besi\b/, HardHat],
  [/welfare|women|child|minorit/, HandHeart],
  [/housing/, House],
  [/palace|heritage|tourism/, Castle],
  [/compan|corporate affairs/, Briefcase],
  [/factory|manufactur|industr|silk/, Factory],
  [/panchayat|parishad|rural/, UsersRound],
  [/collector|deputy commissioner|dc office|district admin|magistrate|secretariat|mantralaya|assembly|legislat|revenue|government of/, Landmark],
  [/municipal|corporation|city authority|council|development/, Building2],
];

/** A Govt office, from its name, kind and department. */
export function officeIcon(o: { name: string; type?: string | null; department?: string | null }): LucideIcon {
  return pick(OFFICE, Building, o.name, o.type, o.department);
}

const SERVICE: Rules = [
  [/\bbirth/, Baby],
  [/marriage/, HeartHandshake],
  [/domicile|niwas|residence/, MapPinHouse],
  [/\bration\b|food/, Wheat],
  [/senior|pension/, HandHeart],
  [/driving|vehicle|\brto\b/, CarFront],
  [/trade licen[cs]e|shop/, Store],
  [/water|sewer/, Droplets],
  [/electric|power/, Zap],
  [/property tax/, ReceiptIndianRupee],
  [/building|construction/, Building2],
  [/mutation|patta|land record|\brtc\b|khata/, LandPlot],
  [/property|registration|registry/, House],
  [/aadhaar|passport|voter|identity/, IdCard],
  [/caste|community|income|certificate/, ScrollText],
];

/** A certificate or service, from its English name and kind. */
export function serviceIcon(name: string, category?: string | null): LucideIcon {
  return pick(SERVICE, FileText, name, category);
}

const LETTER: Rules = [
  [/farmer|sugar|crop|agricult/, Sprout],
  [/drain|flood|waterlog/, Waves],
  [/metro|rail/, TrainFront],
  [/\broads?\b|pothole/, TrafficCone],
  [/forest|tree/, TreePine],
  [/water|\bdam\b|\bjal\b/, Droplets],
  [/electric|power/, Zap],
  [/palace|heritage/, Castle],
  [/school|education/, GraduationCap],
  [/hospital|health/, Hospital],
  [/police|crime|safety/, ShieldCheck],
  [/\btax\b/, ReceiptIndianRupee],
  [/housing|\bflats?\b/, House],
  [/building|smart city/, Building2],
  [/land|record/, LandPlot],
];

/** A ready-made RTI letter, from its English topic. */
export function letterIcon(topic: string, department?: string | null): LucideIcon {
  return pick(LETTER, FileText, topic, department);
}

const EXAM: Rules = [
  [/\bibps\b|\bsbi\b|\brbi\b|\bbank/, Landmark],
  [/railway|\brrb\b/, TrainFront],
  [/police|constable|sub-inspector|defence|\bnda\b|naval|army|forces/, ShieldCheck],
  [/\bneet\b|medical|nurs|health|veterin/, Stethoscope],
  [/sslc|\bpuc\b|\bcbse\b|class 1[02]/, BookOpen],
  [/teacher|\b[tp]gt\b|\bprt\b|\btet\b|\bnet\b|entrance|\bcet\b|pgcet|jee\b|school service/, GraduationCap],
  [/engineer|technician|\bje\b/, HardHat],
  [/judicial|court/, Gavel],
  [/panchayat|talathi|village/, UsersRound],
  [/municipal|\bbmc\b|\bkmc\b/, Building2],
  [/accounts|audit|tax/, ReceiptIndianRupee],
  [/clerk|steno|public service|\b[a-z]{0,2}psc\b|staff selection|\bssc\b|civil service/, Briefcase],
];

/** An exam, from its title and who holds it. */
export function examIcon(title: string, body?: string | null): LucideIcon {
  return pick(EXAM, NotebookPen, title, body);
}
