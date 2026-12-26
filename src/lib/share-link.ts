/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { copyText } from "@/lib/copy-text";

/**
 * Share a page: the phone's share sheet when there is one that works, else
 * the clipboard. "none" when the reader closed the sheet or the browser
 * allows neither; the address bar still has the link.
 */
export async function shareLink(page: { title: string; text?: string; url: string }): Promise<"shared" | "copied" | "none"> {
  try {
    if (navigator.share) {
      await navigator.share(page);
      return "shared";
    }
  } catch (err) {
    if ((err as Error | undefined)?.name === "AbortError") return "none";
  }
  return (await copyText(page.url)) ? "copied" : "none";
}
