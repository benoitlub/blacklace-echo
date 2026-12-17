import {lstat, mkdir, readFile, readdir, writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve, join} from "node:path";
import {ROTAS_LIMIT, inspectRotasGlb, validateRotasReceipt} from "../src/metaverse/rotas-delivery.mjs";

const destination = resolve("public/metaverse/delivered");
const allowed = ["rotas.glb", "rotas.json"];
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
async function file(path, limit) {
  const meta = await lstat(path);
  if (!meta.isFile() || meta.size <= 0 || meta.size > limit) throw new Error("Invalid delivery file");
  return readFile(path);
}
async function check() {
  let files;
  try {
    if (!(await lstat(destination)).isDirectory()) throw new Error("Unexpected delivery directory");
    files = (await readdir(destination)).sort();
  } catch (e) { if (e.code === "ENOENT") return false; throw e; }
  if (files.join() !== allowed.join()) throw new Error("Unexpected delivery files: expected only rotas.glb and rotas.json");
  const receipt = validateRotasReceipt(JSON.parse(await file(join(destination, "rotas.json"), 1024)));
  const bytes = await file(join(destination, "rotas.glb"), ROTAS_LIMIT);
  if (receipt.size !== bytes.length || receipt.sha256 !== hash(bytes)) throw new Error("Rotas delivery digest or size mismatch");
  inspectRotasGlb(bytes);
  console.log("Verified allowlisted Rotas décor:", receipt.sha256, receipt.size);
  return true;
}

const [mode, input, sha, ...rest] = process.argv.slice(2);
if (mode === "--stage" && input && /^[a-f0-9]{64}$/.test(sha ?? "") && !rest.length) {
  // Trusted caller supplies the pinned producer artifact and its separately verified digest.
  // Never look up remote URLs, mission tickets, or arbitrary output filenames.
  const bytes = await file(resolve(input), ROTAS_LIMIT);
  if (hash(bytes) !== sha) throw new Error("Producer digest mismatch");
  inspectRotasGlb(bytes);
  const exists = await check();
  const same = exists && sha === JSON.parse(await readFile(join(destination, "rotas.json"),"utf8")).sha256;
  if (!same) {
    await mkdir(destination, {recursive:true});
    await writeFile(join(destination,"rotas.glb"),bytes);
    await writeFile(join(destination,"rotas.json"),JSON.stringify({version:1,scene:"rotas",asset:"rotas.glb",sha256:sha,size:bytes.length},null,2)+"\n");
    await check();
  }
} else if (mode === "--check" && !input) {
  if (!await check()) console.log("No public Rotas 3D delivery yet; legacy map unchanged.");
} else {
  throw new Error("Usage: node scripts/receive-rotas.mjs --check | --stage <local GLB> <known SHA-256>");
}
