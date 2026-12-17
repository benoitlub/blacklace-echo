import { chromium, devices } from "@playwright/test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";

const base=process.env.ISLAND_URL || "http://127.0.0.1:8080/blacklace-echo/";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
function syntheticGlb() {
 const doc={asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
 meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],
 bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:"VEC3",min:[-1,-1,0],max:[1,1,0]}]};
 const json=JSON.stringify(doc), body=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4," "));
 const bin=Buffer.alloc(36);
 [-1,-1,0,1,-1,0,0,1,0].forEach((value,i)=>bin.writeFloatLE(value,i*4));
 const glb=Buffer.alloc(28+body.length+bin.length);glb.write("glTF");glb.writeUInt32LE(2,4);glb.writeUInt32LE(glb.length,8);
 glb.writeUInt32LE(body.length,12);glb.write("JSON",16);body.copy(glb,20);
 glb.writeUInt32LE(bin.length,20+body.length);glb.writeUInt32LE(0x004e4942,24+body.length);bin.copy(glb,28+body.length);
 return glb;
}
try{
 const bytes=syntheticGlb();
 const sha256=createHash("sha256").update(bytes).digest("hex");
 for(const viewport of [{width:393,height:851},{width:851,height:393}]){
   const context=await browser.newContext({...devices["Pixel 7"],viewport,serviceWorkers:"block"});
   await context.route("**/metaverse/delivered/rotas.json",route=>route.fulfill({json:{version:1,scene:"rotas",asset:"rotas.glb",size:bytes.length,sha256}}));
   await context.route("**/metaverse/delivered/rotas.glb?*",route=>route.fulfill({body:bytes,contentType:"model/gltf-binary"}));
   const page=await context.newPage();
   await page.goto(base+"map/?place=rotas");
   await page.locator(".rotas-visit[data-scene=square]").waitFor();
   await page.getByText("⌁ Chemins",{exact:true}).tap();
   await page.getByRole("link",{name:/Rotas en 3D/}).tap();
   await page.locator("#stage[data-scene-ready=true] canvas").waitFor();
   assert.equal(await page.locator("#stage").getAttribute("data-receipt-sha"),sha256);
   assert.ok(await page.getByRole("button",{name:"Tourner à gauche"}).isEnabled());
   await page.getByRole("button",{name:"Tourner à gauche"}).tap();
   await page.getByRole("link",{name:/Retour à la place/}).tap();
   await page.locator(".rotas-visit[data-scene=square]").waitFor();
   await context.close();
 }
}finally{ await browser.close(); }
console.log("Rotas 3D works from the existing square in portrait and landscape with a synthetic GLB.");
