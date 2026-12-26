/** A small paper prop measured in the 1672×941 master, not a HUD or new image.
 * Exact same object-fit/position as the decor and poses. */
export function drawLoftLetters(canvas,recipients){
  const c=canvas.getContext('2d');if(!c){canvas.hidden=true;return;}
  c.clearRect(0,0,canvas.width,canvas.height);
  const known=['natasha','marty'].filter(id=>recipients.includes(id));
  // Clear strip of polished wood beneath the cup and headphones.
  const positions={natasha:[611,587],marty:[653,594]};
  for(const id of known){
    const [x,y]=positions[id];
    c.save();c.transform(1,-.07,.42,.46,x,y);
    c.shadowColor='#362316b0';c.shadowBlur=3;c.shadowOffsetX=1;c.shadowOffsetY=3;
    c.fillStyle='#c6aa76';c.strokeStyle='#694b32';c.lineWidth=1.2;
    c.beginPath();c.rect(0,0,61,40);c.fill();c.stroke();
    c.shadowColor='transparent';
    c.strokeStyle='#99835c';c.beginPath();c.moveTo(0,0);c.lineTo(30,24);c.lineTo(61,0);c.moveTo(0,40);c.lineTo(20,18);c.moveTo(61,40);c.lineTo(41,18);c.stroke();
    c.fillStyle='#93423c';c.beginPath();c.arc(30,24,4.2,0,Math.PI*2);c.fill();
    c.fillStyle='#3d281b';c.font='bold 8px Georgia';c.fillText(id==='natasha'?'Natasha':'Marty',4,35);
    c.restore();
  }
  canvas.hidden=!known.length;
}
