// ローカル・CI の Supabase に、本番と同じ「JWT 署名キー（ES256）」を使わせるための鍵を作る。
// 既にあれば何もしない。鍵はこの端末だけのもの（.gitignore 済み。コミットしない）。
// 署名キーだと、サーバーはトークンを手元で検証でき、ページごとに認証サーバーへ問い合わせない（Phase 8-A）。
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

const path = new URL("../supabase/signing_keys.json", import.meta.url);
if (existsSync(path)) {
  console.log("supabase/signing_keys.json はすでにあります");
} else {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = privateKey.export({ format: "jwk" });
  const key = { ...jwk, kid: randomUUID(), use: "sig", key_ops: ["sign", "verify"], alg: "ES256", ext: true };
  writeFileSync(path, JSON.stringify([key], null, 2) + "\n", { mode: 0o600 });
  console.log("supabase/signing_keys.json を作りました（ES256）");
}
