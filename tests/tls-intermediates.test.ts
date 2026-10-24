/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The one intermediate certificate we hand to Node for kpsc.karnataka.gov.in
// (src/scraper/lib/tls-intermediates.ts) must be what it says it is, must not
// have expired, and must chain to a root Node already trusts.
import { X509Certificate, createHash } from "node:crypto";
import { rootCertificates } from "node:tls";
import { describe, expect, it } from "vitest";
import { EXTRA_INTERMEDIATES, GLOBALSIGN_GCC_R46_OV_TLS_CA_2025 } from "@/scraper/lib/tls-intermediates";

describe("extra intermediates", () => {
  const cert = new X509Certificate(GLOBALSIGN_GCC_R46_OV_TLS_CA_2025);

  it("is the GlobalSign intermediate that issued KPSC's certificate, with the fingerprint recorded in the file", () => {
    expect(cert.subject).toContain("GlobalSign GCC R46 OV TLS CA 2025");
    expect(cert.issuer).toContain("GlobalSign Root R46");
    const fp = createHash("sha256").update(cert.raw).digest("hex").toUpperCase().match(/../g)!.join(":");
    expect(fp).toBe("D1:60:E2:DE:4E:56:CB:10:B6:6C:1C:B0:AD:CB:79:CF:93:C7:8D:CD:9D:B3:0C:20:18:22:02:62:C0:40:63:F9");
  });

  it("is a CA certificate and has not expired (remove the entry when it does)", () => {
    expect(cert.ca).toBe(true);
    expect(new Date(cert.validTo).getTime()).toBeGreaterThan(Date.now());
  });

  it("chains to a root Node already trusts, so certificate checking stays on", () => {
    const roots = rootCertificates.map((r) => new X509Certificate(r));
    const root = roots.find((r) => r.subject === cert.issuer);
    expect(root).toBeTruthy();
    expect(cert.verify(root!.publicKey)).toBe(true);
  });

  it("is offered for the KPSC host only", () => {
    expect(Object.keys(EXTRA_INTERMEDIATES)).toEqual(["kpsc.karnataka.gov.in"]);
  });
});
