// Display short, sentence-first beats. The dialogue and its punctuation remain intact.
export function dialogueBeats(text,limit=115){
 const parts=[]
 for(const paragraph of text.trim().split(/\n+/u)){
  const sentences=paragraph.match(/[^.!?…]+(?:[.!?…]+[»”"]?|$)/gu)??[paragraph]
  let beat=''
  const first=parts.length
  const keep=value=>{
   const last=parts.at(-1)
   if(parts.length>first&&(last.length<25||value.length<23)&&last.length+1+value.length<=limit)parts[parts.length-1]=last+' '+value
   else parts.push(value)
  }
  for(const sentence of sentences){
   for(const word of sentence.trim().split(/\s+/u)){
    if(beat&&beat.length+1+word.length>limit){keep(beat);beat=''}
    beat+=(beat?' ':'')+word
   }
   if(beat){keep(beat);beat=''}
  }
 }
 return parts.length?parts:['']
}
