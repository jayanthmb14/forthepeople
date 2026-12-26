/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

export interface SocialDetectResult {
  cleanUrl: string;
  platform: string;
  icon: string;
  username: string;
}

/** The site a link really opens: "netflix.com" is not x.com, and "evil.in/x.com/me" is evil.in. */
function siteOf(url: string): URL | null {
  try {
    const site = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    // A name before an @ hides the real site.
    return site.username || site.password ? null : site;
  } catch {
    return null;
  }
}
const isAt = (site: URL, domain: string) => site.hostname === domain || site.hostname.endsWith(`.${domain}`);

export function detectSocialPlatform(url: string): { platform: string; icon: string } | null {
  if (!url) return null;
  const site = siteOf(url.trim());
  if (site) {
    if (isAt(site, "instagram.com")) return { platform: "instagram", icon: "instagram" };
    if (isAt(site, "linkedin.com")) return { platform: "linkedin", icon: "linkedin" };
    if (isAt(site, "github.com")) return { platform: "github", icon: "github" };
    if (isAt(site, "twitter.com") || isAt(site, "x.com")) return { platform: "twitter", icon: "twitter" };
  }
  return { platform: "website", icon: "external-link" };
}

export function detectAndCleanSocialLink(rawInput: string): SocialDetectResult | null {
  if (!rawInput || rawInput.trim().length < 3) return null;

  let url = rawInput.trim();

  // Handle bare handles: @jayanth_m_b → instagram.com/jayanth_m_b
  if (!/^https?:\/\//i.test(url)) {
    if (url.startsWith("@")) {
      url = `https://instagram.com/${url.slice(1)}`;
    } else if (!url.includes(".")) {
      // Just a username — assume Instagram
      url = `https://instagram.com/${url}`;
    } else {
      url = `https://${url}`;
    }
  }

  const site = siteOf(url);
  if (!site) return null;
  const [first = "", second = ""] = site.pathname.split("/").filter(Boolean);

  // INSTAGRAM: a post, reel or Instagram's own page names no profile
  if (isAt(site, "instagram.com")) {
    const username = first === "stories" ? second : first;
    if (!/^[a-zA-Z0-9._]+$/.test(username) || ["p", "reel", "reels", "tv", "explore", "direct", "accounts"].includes(username)) return null;
    return { cleanUrl: `https://instagram.com/${username}`, platform: "instagram", icon: "instagram", username };
  }

  // LINKEDIN
  if (isAt(site, "linkedin.com")) {
    if (!["in", "company"].includes(first) || !/^[\w%-]+$/.test(second)) return null;
    return { cleanUrl: `https://linkedin.com/${first}/${second}`, platform: "linkedin", icon: "linkedin", username: second };
  }

  // GITHUB
  if (isAt(site, "github.com")) {
    if (!/^[a-zA-Z0-9-]+$/.test(first) || ["settings", "notifications", "marketplace"].includes(first)) return null;
    return { cleanUrl: `https://github.com/${first}`, platform: "github", icon: "github", username: first };
  }

  // TWITTER / X
  if (isAt(site, "twitter.com") || isAt(site, "x.com")) {
    const username = first.replace(/^@/, "");
    if (!/^\w+$/.test(username) || ["home", "explore", "search", "settings", "i"].includes(username)) return null;
    return { cleanUrl: `https://x.com/${username}`, platform: "twitter", icon: "twitter", username };
  }

  // GENERIC WEBSITE, shown on the supporter wall as a plain https link
  if (!site.hostname.includes(".")) return null;
  return { cleanUrl: url.replace(/^http:/i, "https:"), platform: "website", icon: "external-link", username: site.hostname.replace("www.", "") };
}

export interface SocialValidation {
  valid: boolean;
  platform: string | null;
  cleanUrl: string | null;
  warning?: string;
}

/**
 * Validate that a social link is well-formed.
 * - Empty input → valid (the field is optional).
 * - Detected → valid + platform + cleaned URL.
 * - URL-ish but undetected → valid + warning.
 * - Looks like an Instagram-style handle → valid + warning.
 * - Otherwise → invalid.
 */
export function validateSocialLink(input: string): SocialValidation {
  if (!input || !input.trim()) {
    return { valid: true, platform: null, cleanUrl: null };
  }
  const trimmed = input.trim();
  const detected = detectAndCleanSocialLink(trimmed);
  if (detected) {
    return { valid: true, platform: detected.platform, cleanUrl: detected.cleanUrl };
  }
  if (trimmed.startsWith("@")) {
    return {
      valid: true,
      platform: "instagram",
      cleanUrl: `https://instagram.com/${trimmed.slice(1)}`,
      warning: "Assumed Instagram handle — correct?",
    };
  }
  if (trimmed.includes(".") || trimmed.startsWith("http")) {
    return {
      valid: true,
      platform: "website",
      cleanUrl: trimmed.startsWith("http") ? trimmed : `https://${trimmed}`,
      warning: "Could not verify — please double-check the link",
    };
  }
  return { valid: false, platform: null, cleanUrl: null, warning: "Invalid link format" };
}
