/**
 * Stands in for "next/server" in the Worker. The form and donation routes use
 * only a request with a parsed address and JSON answers; Next's own file
 * expects a Node folder layout that Cloudflare does not have.
 */
export class NextRequest extends Request {
  get nextUrl(): URL {
    return new URL(this.url);
  }
}

export class NextResponse extends Response {
  static json(body: unknown, init?: ResponseInit): Response {
    return Response.json(body, init);
  }
}
