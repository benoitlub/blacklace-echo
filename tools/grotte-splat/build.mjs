import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../../public/grotte-splat/',import.meta.url);
await build({
  entryPoints:[new URL('./viewer.mjs',import.meta.url).pathname],
  outfile:new URL('viewer.bundle.mjs',root).pathname,
  bundle:true, format:'esm', minify:true, legalComments:'external',target:'es2022'
});
const notices=await Promise.all(['three','@sparkjsdev/spark'].map(name=>readFile(new URL('node_modules/'+name+'/LICENSE',import.meta.url),'utf8')));
await writeFile(new URL('licences.txt',root),notices.join('\n\n'));
