// Read-only visitor inspection of the existing physical props. The visitor never
// opens, receives or answers a letter on behalf of an autonomous resident.
const positions={natasha:[611,587],marty:[653,594]};
export function letterBounds(recipients){
 const known=['natasha','marty'].filter(id=>recipients.includes(id));
 if(!known.length)return null;
 const points=known.map(id=>positions[id]);
 return {left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0]+78)),
  top:Math.min(...points.map(p=>p[1]-5)),bottom:Math.max(...points.map(p=>p[1]+19))};
}
export function mountLoftLetterInspector(canvas){
 const doc=canvas.ownerDocument;
 let recipients=[];
 const button=doc.createElement('button');button.className='loft-letter-hit';button.type='button';
 button.setAttribute('aria-label','Examiner le courrier Frunch Drinks');button.hidden=true;
 const dialog=doc.createElement('dialog');dialog.className='loft-letter-dialog';dialog.setAttribute('aria-label','Courrier Frunch Drinks');
 const title=doc.createElement('h2');title.textContent='Courrier · Frunch Drinks';
 const note=doc.createElement('div'),close=doc.createElement('button');close.type='button';close.className='control';close.textContent='Reposer les enveloppes';
 dialog.append(title,note,close);doc.body.append(button,dialog);
 const closeNote=()=>{if(dialog.open)dialog.close();};
 close.addEventListener('click',closeNote);
 function project(){
  const bounds=letterBounds(recipients);
  if(!bounds||canvas.hidden||doc.body.dataset.loftStage!=='interieur'||doc.body.dataset.loftWalking==='true'){
   button.hidden=true;closeNote();return;
  }
  const r=canvas.getBoundingClientRect(),scale=Math.max(r.width/canvas.width,r.height/canvas.height);
  const alignment=getComputedStyle(canvas).objectPosition.split(/\s+/).map(v=>parseFloat(v)/100);
  const ax=Number.isFinite(alignment[0])?alignment[0]:.45,ay=Number.isFinite(alignment[1])?alignment[1]:.50;
  const ox=r.left+(r.width-canvas.width*scale)*ax,oy=r.top+(r.height-canvas.height*scale)*ay;
  const x=ox+(bounds.left+bounds.right)*scale/2,y=oy+(bounds.top+bounds.bottom)*scale/2;
  const w=Math.max(44,(bounds.right-bounds.left)*scale+12),h=Math.max(44,(bounds.bottom-bounds.top)*scale+12);
  button.style.left=x+'px';button.style.top=y+'px';button.style.width=w+'px';button.style.height=h+'px';
  button.hidden=x+w/2<0||x-w/2>innerWidth||y+h/2<0||y-h/2>innerHeight;
  if(button.hidden)closeNote();
 }
 function paragraph(text){const p=doc.createElement('p');p.textContent=text;note.append(p)}
 function update(next){
  const valid=['natasha','marty'].filter(id=>next.includes(id));
  if(valid.join()!==recipients.join()){
   recipients=valid;closeNote();note.replaceChildren();
   if(recipients.includes('natasha'))paragraph('À Natasha : proposition de collaboration créative de Frunch Drinks. Rémunération généreuse dans la fiction, sans obligation de résultat. Natasha peut accepter, différer ou refuser.');
   if(recipients.includes('marty'))paragraph('À Marty : enveloppe scellée, à lui remettre en main propre par Natasha. C’est à lui de prendre connaissance de son offre et de décider.');
   if(recipients.length)paragraph('Tu consultes une note de visite : aucune lettre n’est ouverte à leur place, et aucune décision n’est prise.');
  }
  project();
 }
 button.addEventListener('click',e=>{e.stopPropagation();if(recipients.length&&!button.hidden&&!dialog.open)dialog.showModal()});
 dialog.addEventListener('close',()=>{if(!button.hidden)button.focus()});
 const resize=new ResizeObserver(project);resize.observe(canvas);
 return {update,project,destroy(){resize.disconnect();dialog.remove();button.remove()}};
}
