import {existsSync,readdirSync,writeFileSync} from 'node:fs';
const phases=['day','night'];const planes=['sky','background','middle','near','foreground'];
const scenes=['volcanic-descent','celestial-plateau','observatory','mushroom-garden','lantern-path','brumeux-library','underwater-cave','sator-hidden'];
const rows=scenes.map(scene=>({scene,variants:phases.map(phase=>{const dir=`public/assets/coastal-walk/${scene}/${phase}`;const files=existsSync(dir)?readdirSync(dir):[];return {phase,files,master:files.includes('master.webp'),fivePlaneFiles:planes.map((name,i)=>({name,present:files.some(f=>f.startsWith(`0${i+1}-${name}.`))}))}})}));
const audit={date:'2026-12-03',scope:'committed coastal-walk asset directories',renderer:'legacy three layers: far, middle, near',scenes:rows};
if(process.argv.includes('--write'))writeFileSync('docs/far-side-assets-audit.json',JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify(audit,null,2));
