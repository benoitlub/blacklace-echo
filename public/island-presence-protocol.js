export const ROOMS = Object.freeze(['sortie','descente','approche','quai','abords','terrasse','retour']);
export const SCENES = Object.freeze(['rotas/cote', ...ROOMS.map(room => 'petit-port/'+room)]);
export const MAX_PEOPLE=8, MAX_FRAME=16000, MAX_PHOTO=12000;
export const validInvite=value=>typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
export const validScene=value=>value===null||SCENES.includes(value);
export function normalizeName(value){
  if(typeof value!=='string') return null;
  const name=value.normalize('NFC').trim();
  return name.length>0&&name.length<=32&&!/[\p{C}]/u.test(name)?name:null;
}
export function validPhoto(value){
  if(value===null)return true;
  if(typeof value!=='string'||value.length>MAX_PHOTO||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return false;
  try {
    const bytes=atob(value.slice(23)), b=i=>bytes.charCodeAt(i);
    if(bytes.length<10||b(0)!==255||b(1)!==216||b(bytes.length-2)!==255||b(bytes.length-1)!==217)return false;
    // JPEG Start Of Frame: reject decompression bombs and non-96px portraits.
    for(let i=2;i+8<bytes.length;){
      if(b(i)!==255)return false;const marker=b(i+1);i+=2;
      if(marker===0xff){i--;continue;}
      if(marker===0xda||marker===0xd9)return false;
      const len=b(i)*256+b(i+1);if(len<2||i+len>bytes.length)return false;
      if([0xc0,0xc1,0xc2].includes(marker))return len>=8&&b(i+3)*256+b(i+4)===96&&b(i+5)*256+b(i+6)===96;
      i+=len;
    }
    return false;
  }catch{return false;}
}
export function sceneFor(url,base){
  const u=new URL(url,base); if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return null;
  const p=u.pathname.slice(base.pathname.length).replace(/(?:\/index\.html|\/)$/,'');
  if(p==='petit-port-rotas'){const room=u.searchParams.get('scene')||'sortie';return ROOMS.includes(room)?'petit-port/'+room:null;}
  if(p==='map'&&u.searchParams.get('place')==='rotas'&&u.searchParams.get('room')==='cote')return 'rotas/cote';
  return null;
}
