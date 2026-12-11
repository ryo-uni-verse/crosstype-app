import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders } from "@/lib/security/headers";

describe("security headers", () => {
  it("restricts connections to self and the Supabase origin", () => {
    const csp = buildCsp({ supabaseUrl: "https://abc.supabase.co/" });
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("uses ws for a local http Supabase and allows eval only in development", () => {
    const csp = buildCsp({ supabaseUrl: "http://127.0.0.1:54321", isDev: true });
    expect(csp).toContain("http://127.0.0.1:54321 ws://127.0.0.1:54321");
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });

  it("ignores a malformed Supabase URL", () => {
    expect(buildCsp({ supabaseUrl: "not a url" })).toContain("connect-src 'self';");
  });

  it("adds HSTS and anti-framing headers in production", () => {
    const keys = securityHeaders({}).map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Strict-Transport-Security",
      ]),
    );
    expect(securityHeaders({ isDev: true }).map((h) => h.key)).not.toContain("Strict-Transport-Security");
  });
});
