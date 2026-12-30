// The owner's authorized original MP3 is stored in bounded static fragments.
// All bytes are reassembled exactly and verified before decoding. No external
// streaming, paid API, third-party tracking, or recording upload by visitors.
export const FESTIVAL_TRACK='feuch-frequency-ultramarine';
const SHA='ab890f2023265e46ccb19709b068e443f288862d2a3ce1960bb81516a1efc4d4';
const BYTES=11395340, CHUNK=524288, PARTS=Math.ceil(BYTES/CHUNK);
const base=new URL('./assets/audio/feuch-frequency/',import.meta.url);
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export async function fetchFestivalRecording({fetcher=fetch,digest=globalThis.crypto?.subtle}={}){
  if(!digest)throw Error('Vérification du morceau indisponible');
  const response=await fetcher(new URL('audio-manifest.json',base));
  if(!response.ok)throw Error('Programme musical indisponible');
  const m=await response.json();
  if(m?.version!==1||m.totalBytes!==BYTES||m.sha256!==SHA||!Array.isArray(m.parts)||m.parts.length!==PARTS)throw Error('Manifeste audio invalide');
  for(const [i,p] of m.parts.entries()){
    if(p.file!==('part-'+String(i).padStart(2,'0')+'.bin')||p.bytes!==Math.min(CHUNK,BYTES-i*CHUNK)||!(/^[a-f0-9]{64}$/.test(p.sha256)))throw Error('Fragment audio invalide');
  }
  const bytes=new Uint8Array(BYTES);
  for(let i=0;i<PARTS;i+=4){
    await Promise.all(m.parts.slice(i,i+4).map(async(p,j)=>{
      const r=await fetcher(new URL(p.file,base));if(!r.ok)throw Error('Morceau indisponible');
      const b=await r.arrayBuffer();if(b.byteLength!==p.bytes||hex(await digest.digest('SHA-256',b))!==p.sha256)throw Error('Fragment audio altéré');
      bytes.set(new Uint8Array(b),(i+j)*CHUNK);
    }));
  }
  if(hex(await digest.digest('SHA-256',bytes))!==SHA)throw Error('Morceau audio altéré');
  return bytes.buffer;
}
