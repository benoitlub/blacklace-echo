const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const walk = document.querySelector('#walk');
const params = new URLSearchParams(location.search);
const reverse = params.get('from') === 'basse-cloche';
const hour = new Date().getHours();
const night = (params.get('phase') || (hour < 7 || hour >= 19 ? 'night' : 'day')) === 'night';
const palette = (day, dark) => night ? dark : day;

// Deterministic silhouettes keep each crown anchored as the camera moves.
function noise(i) {
  const value = Math.sin(i * 78.233 + 4.7) * 43758.5453;
  return value - Math.floor(value);
}
function shape(color, path) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}
function oval(x, y, rx, ry, color, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
function boot(x, y, scale) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  shape(palette('#d39e67','#786b65'),'M-57 0 L40 -4 L40 24 L-57 28Z');
  shape(palette('#976948','#484957'),'M40 -4 L59 -16 L59 11 L40 24Z');
  shape(palette('#7d4a39','#483e50'),'M-70 2 Q-35 -7 -19 -33 Q3 -13 52 -7 L40 -2Z');
  shape(palette('#ac6951','#615062'),'M-19 -33 L3 -41 Q25 -24 68 -17 L52 -7 Q7 -11 -19 -33Z');
  for (let i=0;i<5;i++) ctx.fillRect(-53+i*19,24,3,9);
  for (let i=0;i<4;i++) {
    ctx.fillStyle=palette('#526760','#f3c881');
    ctx.fillRect(-46+i*20,5,9,13);
  }
  ctx.restore();
}
function tree(x, width, height, seed) {
  ctx.save();
  ctx.translate(x,0);
  ctx.scale(width,height);
  shape(palette('#26392e','#122024'),'M-.34 1 L-.23 .58 Q-.28 .34 -.47 .14 L-.77 -.1 L-.55 -.1 L-.13 .17 L-.09 -.1 L.21 -.1 L.13 .32 Q.12 .48 .29 .64 L.58 1Z');
  shape(palette('#516346','#29383a'),'M-.21 .54 Q-.29 .31 -.42 .16 L-.23 .3 Q-.03 .47 .02 .65 L.13 .96Z');
  for(let i=0;i<28;i++){
    const u=noise(seed+i);
    oval((u-.5)*3.3,noise(seed+100+i)*.26-.08,.15+u*.36,.04+u*.03,palette(i%3?'#344d39':'#647650',i%3?'#182c32':'#324348'));
  }
  ctx.restore();
}
const perch = document.querySelector('#perch');
const bird = document.querySelector('#bird');
perch.toggleAttribute('data-night', night);
bird.addEventListener('click', () => perch.classList.add('flying'));
bird.addEventListener('animationend', event => {
  if (event.target === bird) perch.classList.remove('flying');
});

// Opt-in timing samples successive animation frames on the visitor's device.
if (params.has('mesure')) {
  const output = document.querySelector('#timing');
  let sample = 0;
  function measure(label) {
    const current = ++sample;
    const intervals = [];
    let first, previous;
    output.hidden = false;
    output.textContent = label + ' · mesure en cours…';
    function frame(now) {
      if (current !== sample || document.hidden) return;
      if (previous !== undefined) intervals.push(now - previous);
      first ??= now;
      previous = now;
      if (now - first < 1000) return requestAnimationFrame(frame);
      const fps = Math.round(intervals.length * 1000 / (now - first));
      output.textContent = label + ' · ' + fps + ' i/s · intervalle max. ' +
        Math.round(Math.max(...intervals)) + ' ms';
    }
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', () => measure('Marche'));
  walk.addEventListener('pointerdown', () => measure('Marche'));
  measure('Au repos');
  bird.addEventListener('click', () => measure('Envol'));
}

// These shape parameters depend only on the seed, never on the camera.
const foliage = Array.from({ length: 240 }, (_, i) => {
  const v = noise(i + 300);
  return {
    x: noise(i) * 1.6 - .25, y: .57 + v * .27,
    speed: .04 + v * .055, rx: .016 + v * .024, ry: .007 + v * .012,
    channel: .68 + .19 * Math.sin(v * 6), channelRadius: .035 + v * .035,
    color: palette(i % 3 ? '#526f54' : '#779269', i % 3 ? '#314746' : '#435854')
  };
});

function drawMangrove(w, h, travel, ratio) {
  const margin = 2 / ratio;
  const batch = [];
  let color;
  for (const leaf of foliage) {
    const center = leaf.x - travel * leaf.speed;
    const x = center * w, y = leaf.y * h;
    const rx = leaf.rx * w, ry = leaf.ry * h;
    const left = x - rx, right = x + rx, top = y - ry, bottom = y + ry;
    if (right < -margin || left > w + margin) continue;
    // The highest y of the foreground skyline is below .80h everywhere.
    // Leave an antialiasing margin around the opaque region and canvas edges.
    if (top > .80 * h + margin && left > margin && right < w - margin) continue;
    if (Math.abs(center - (leaf.channel - travel * .044)) < leaf.channelRadius) continue;

    // Batch consecutive disjoint ellipses only. Overlapping edges need their
    // original compositing order, even when both leaves have the same tint.
    if (color !== leaf.color || batch.some(box =>
      left <= box.right + margin && right >= box.left - margin &&
      top <= box.bottom + margin && bottom >= box.top - margin)) {
      if (batch.length) ctx.fill();
      batch.length = 0;
    }
    if (!batch.length) {
      ctx.beginPath();
      ctx.fillStyle = color = leaf.color;
    }
    ctx.moveTo(x + rx, y);
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    batch.push({ left, right, top, bottom });
  }
  if (batch.length) ctx.fill();
}

function render() {
  const w=canvas.clientWidth, h=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio || 1,2);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const t=(reverse?100-Number(walk.value):Number(walk.value))/100;
  const sky=ctx.createLinearGradient(0,0,0,h*.66);
  sky.addColorStop(0,palette('#81adbb','#19273e'));sky.addColorStop(1,palette('#f4d6a5','#706b77'));
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  oval(w*.77-t*w*.014,h*.24,h*.037,h*.037,palette('#ffebbf','#dcdcd3'));
  for(let band=0;band<3;band++){
    ctx.beginPath();ctx.moveTo(0,h);
    for(let x=-3;x<=w+3;x+=3){
      const u=x/w+t*(band+1)*.025;
      ctx.lineTo(x,h*(.41+band*.07+.055*Math.sin(u*7.4+band)+.023*Math.cos(u*14.7)));
    }
    ctx.lineTo(w,h);ctx.fillStyle=[palette('#90a798','#52616a'),palette('#769584','#435961'),palette('#5e806a','#354d51')][band];ctx.fill();
  }
  ctx.fillStyle=palette('#90b7aa','#506977');ctx.fillRect(0,h*.58,w,h*.28);
  drawMangrove(w, h, t, ratio);
  boot(w*(.53-t*.07),h*.595,Math.min(w/560,h/530));
  ctx.save();ctx.scale(w,h);
  shape(palette('#455842','#273835'),'M0 .74 Q.23 .65 .5 .74 T1 .76 V1 H0Z');
  shape(palette('#b29778','#626166'), 'M0 .86 Q.27 .71 .58 .77 Q.83 .82 1 .75 L1 .79 Q.83 .87 .55 .81 Q.3 .76 .12 1 H0Z');
  ctx.restore();
  tree(w*(.33-t*.91),w*.23,h,11);
  tree(w*(1.17-t*.24),w*.14,h*.9,72);
  // At the bend the bird covers the ridge of the roof. The nearer branch
  // travels farther than the house as the visitor continues along the road.
  const houseScale = Math.min(w/560,h/530);
  perch.style.left = (w*(.53-t*.07 + (.5-t)*.12)) + 'px';
  perch.style.top = (h*.595 - 9*houseScale) + 'px';
}
walk.addEventListener('input',render);
let drag;
canvas.addEventListener('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:Number(walk.value)};
});
canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=drag.x-e.clientX, dy=drag.y-e.clientY;
  walk.value=drag.start+100*(Math.abs(dx)>Math.abs(dy)?dx/canvas.clientWidth:dy/canvas.clientHeight);
  render();
});
canvas.addEventListener('lostpointercapture',()=>{drag=undefined});
new ResizeObserver(render).observe(canvas);
render();
