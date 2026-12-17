import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {inspectRotasGlb, validateRotasReceipt, readRotasBytes} from "./rotas-delivery.mjs";
const geometry = {
 asset:{version:"2.0"},buffers:[{byteLength:4}],scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
 meshes:[{primitives:[{attributes:{POSITION:0}}]}]
};
function glb(doc=geometry) {
 const json=JSON.stringify(doc);
 const payload=Buffer.from(json.padEnd(Math.ceil(Buffer.byteLength(json)/4)*4," "));
 const bytes=Buffer.alloc(28+payload.length+4);
 bytes.write("glTF");bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);
 bytes.writeUInt32LE(payload.length,12);bytes.write("JSON",16);payload.copy(bytes,20);
 bytes.writeUInt32LE(4,20+payload.length);bytes.writeUInt32LE(0x004e4942,24+payload.length);
 return bytes;
}
function receipt(bytes){return {version:1,scene:"rotas",asset:"rotas.glb",size:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};}
test("only fixed scene, filename and public metadata are accepted",()=>{
 const value=receipt(glb());
 assert.equal(validateRotasReceipt(value),value);
 for(const x of [{asset:"../foo.glb"},{scene:"port"},{privateSource:"/incoming"},{sha256:"not-a-hash"}])
  assert.throws(()=>validateRotasReceipt({...value,...x}));
});
test("rejects foreign URI, missing geometry and mismatched GLB chunk boundaries",()=>{
 assert.equal(inspectRotasGlb(glb()).scene,0);
 assert.throws(()=>inspectRotasGlb(glb({...geometry,images:[{uri:"https://invalid.example/private"}]})),/external/);
 assert.throws(()=>inspectRotasGlb(glb({...geometry,meshes:[]})),/embedded scene/);
 const broken=glb();broken.writeUInt32LE(17,12);
 assert.throws(()=>inspectRotasGlb(broken),/chunks/);
});
test("browser fetch validates exact local URL, payload length and digest",async t=>{
 const bytes=glb(), value=receipt(bytes);
 const request=t.mock.method(globalThis,"fetch",async()=>new Response(bytes));
 assert.equal((await readRotasBytes("/blacklace-echo/",value)).byteLength,bytes.length);
 assert.equal(request.mock.calls[0].arguments[0],"/blacklace-echo/metaverse/delivered/rotas.glb?v="+value.sha256);
 assert.equal(request.mock.calls[0].arguments[1].redirect,"error");
 await assert.rejects(readRotasBytes("/blacklace-echo/",{...value,sha256:"0".repeat(64)}),/digest mismatch/);
 await assert.rejects(readRotasBytes("/blacklace-echo/",{...value,size:value.size-1}),/length mismatch/);
});
