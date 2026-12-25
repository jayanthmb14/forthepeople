/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// One picture per field of a famous person (the keys of personField).
import { Atom, BookOpen, Briefcase, Clapperboard, Flower2, GraduationCap, Landmark, Megaphone, Music, Palette, ScrollText, Shield, Trophy, type LucideIcon } from "lucide-react";

export const FIELD_ICON: Record<string, LucideIcon> = {
  Politician: Landmark,
  Scientist: Atom,
  Artist: Palette,
  Writer: BookOpen,
  Athlete: Trophy,
  Activist: Megaphone,
  Business: Briefcase,
  Military: Shield,
  Spiritual: Flower2,
  Educator: GraduationCap,
  Film: Clapperboard,
  Music,
  Historical: ScrollText,
};
