/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The emoji of a topic on a tile in its own colour, before a row that is
// about that topic. Data without a page of its own gets a plain icon.
import { Database, type LucideIcon } from "lucide-react";
import { IconChip } from "@/components/district/ui";
import { getModuleMeta } from "@/lib/design/hues";

export default function TopicChip({ slug, icon, size = 36 }: { slug?: string | null; icon?: LucideIcon; size?: number }) {
  const emoji = !icon && slug ? getModuleMeta(slug)?.emoji : undefined;
  return <IconChip emoji={emoji} icon={emoji ? undefined : (icon ?? Database)} hue={slug ?? undefined} size={size} />;
}
