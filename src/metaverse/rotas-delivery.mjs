export const ROTAS_LIMIT = 12 * 1024 * 1024;
export const ROTAS_VISIT = "metaverse/rotas/";
export const ROTAS_DELIVERY = "metaverse/delivered/";

export function validateRotasReceipt(receipt) {
  const keys = ["asset", "scene", "sha256", "size", "version"];
  if (!receipt || typeof receipt !== "object" || Object.keys(receipt).sort().join() !== keys.join() ||
      receipt.version !== 1 || receipt.scene !== "rotas" || receipt.asset !== "rotas.glb" ||
      !/^[a-f0-9]{64}$/.test(receipt.sha256) || typeof receipt.sha256 !== "string" ||
      !Number.isSafeInteger(receipt.size) || receipt.size < 32 || receipt.size > ROTAS_LIMIT) {
    throw new Error("Invalid Rotas delivery receipt");
  }
  return receipt;
}

export function inspectRotasGlb(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 32 || bytes.byteLength > ROTAS_LIMIT) throw new Error("Invalid GLB size");
  const stream = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const a = i => stream.getUint32(i, true);
  if (a(0) !== 0x46546c67 || a(4) !== 2 || a(8) !== bytes.byteLength || a(16) !== 0x4e4f534a) throw new Error("Invalid GLB header");
  const jsonEnd = 20 + a(12);
  if (jsonEnd % 4 !== 0 || jsonEnd + 8 >= bytes.byteLength || a(jsonEnd + 4) !== 0x004e4942 ||
      a(jsonEnd) + jsonEnd + 8 !== bytes.byteLength || a(jsonEnd) % 4 !== 0) throw new Error("Invalid GLB chunks");
  const doc = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes.subarray(20, jsonEnd)));
  if (doc?.asset?.version !== "2.0" || doc.buffers?.length !== 1 || !Number.isSafeInteger(doc.buffers[0].byteLength) ||
      doc.buffers[0].byteLength < 1 || doc.buffers[0].byteLength > a(jsonEnd) || !Array.isArray(doc.meshes) ||
      !doc.meshes.some(mesh => mesh.primitives?.some(p => Number.isSafeInteger(p.attributes?.POSITION))) ||
      !Number.isInteger(doc.scene ?? 0) || !doc.scenes?.[doc.scene ?? 0]?.nodes?.length) throw new Error("No usable embedded scene");
  const walk = [doc];
  for (let i=0; i<walk.length; i++) {
    for (const [k,v] of Object.entries(walk[i])) {
      if (k === "uri") throw new Error("GLB must not request external resources");
      if (v !== null && typeof v === "object") walk.push(v);
    }
  }
  return doc;
}

export async function readRotasReceipt(base, signal) {
  const response = await fetch(base + ROTAS_DELIVERY + "rotas.json", { signal, redirect: "error", cache: "no-cache" });
  if (!response.ok) throw new Error("Rotas delivery unavailable");
  const metadata = await response.text();
  if (metadata.length > 1024) throw new Error("Invalid Rotas receipt length");
  return validateRotasReceipt(JSON.parse(metadata));
}

export async function readRotasBytes(base, receipt, signal) {
  validateRotasReceipt(receipt);
  const response = await fetch(base + ROTAS_DELIVERY + "rotas.glb?v=" + receipt.sha256, { signal, redirect: "error" });
  if (!response.ok || !response.body) throw new Error("Rotas asset unavailable");
  const reader = response.body.getReader();
  const result = new Uint8Array(receipt.size);
  let offset = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (offset + value.length > result.length) throw new Error("Rotas asset length mismatch");
      result.set(value, offset);
      offset += value.length;
    }
  } finally { await reader.cancel().catch(() => {}); }
  if (offset !== result.length) throw new Error("Rotas asset length mismatch");
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", result))]
    .map(x => x.toString(16).padStart(2, "0")).join("");
  if (hash !== receipt.sha256) throw new Error("Rotas asset digest mismatch");
  inspectRotasGlb(result);
  return result.buffer;
}
