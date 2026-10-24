/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// One GET over node:https for a host whose server omits an intermediate
// certificate (src/scraper/lib/tls-intermediates.ts). Same contract as
// fetchSource(): never throws, one request, hard timeout, no redirects
// followed. Certificate verification stays on: the missing intermediate is
// added to the trusted set, nothing is switched off.
import { get } from "node:https";
import { rootCertificates } from "node:tls";

export interface HttpsResult {
  ok: boolean;
  status: number;
  text: string;
  error?: string;
}

export function getWithExtraCa(url: string, extraCa: string[], headers: Record<string, string>, timeoutMs: number): Promise<HttpsResult> {
  return new Promise((resolve) => {
    const done = (r: HttpsResult) => resolve(r);
    try {
      const req = get(url, { ca: [...rootCertificates, ...extraCa], headers, timeout: timeoutMs }, (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > 4 * 1024 * 1024) req.destroy(new Error("body larger than 4 MB"));
          else chunks.push(c);
        });
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          const text = Buffer.concat(chunks).toString("utf8");
          done(status >= 200 && status < 300 ? { ok: true, status, text } : { ok: false, status, text: "", error: `HTTP ${status}` });
        });
        res.on("error", (err) => done({ ok: false, status: 0, text: "", error: err.message }));
      });
      req.on("timeout", () => req.destroy(new Error(`timeout after ${timeoutMs} ms`)));
      req.on("error", (err) => done({ ok: false, status: 0, text: "", error: err.message }));
    } catch (err) {
      done({ ok: false, status: 0, text: "", error: err instanceof Error ? err.message : String(err) });
    }
  });
}
