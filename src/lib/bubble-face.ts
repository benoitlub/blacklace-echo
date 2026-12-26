// A face control is a relative view offset, never an absolute heading.
export function faceViewOffset(x: number, y: number, roll: number, mirror = true) {
  const clamp = (n: number) => Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0;
  const sign = mirror ? 1 : -1;
  return { yaw: sign * clamp(x) * 65, pitch: clamp(y) * 35, roll: -sign * clamp(roll) * 8 };
}
export function mountFaceView(viewer: { setHeadOffset: (yaw: number, pitch: number, roll: number) => void }) {
  let mirror = true, input = { x: 0, y: 0, roll: 0 };
  let target = { yaw: 0, pitch: 0, roll: 0 }, current = { ...target };
  let frame = 0, dead = false;
  const render = () => {
    frame = 0;
    for (const axis of ['yaw','pitch','roll'] as const) {
      current[axis] += (target[axis]-current[axis])*.22;
      if(Math.abs(target[axis]-current[axis])<.08)current[axis]=target[axis];
    }
    viewer.setHeadOffset(current.yaw,current.pitch,current.roll);
    if(!dead && (current.yaw!==target.yaw||current.pitch!==target.pitch||current.roll!==target.roll))frame=requestAnimationFrame(render);
  };
  const update = () => {
    target = faceViewOffset(input.x,input.y,input.roll,mirror);
    if(!dead&&!frame)frame=requestAnimationFrame(render);
  };
  const clear = () => {
    cancelAnimationFrame(frame);frame=0;input={x:0,y:0,roll:0};
    target={yaw:0,pitch:0,roll:0};current={...target};
    viewer.setHeadOffset(0,0,0);
  };
  return {
    move(x: number, y: number, roll=0) {if(dead)return;input={x,y,roll};update();},
    setMirror(value: boolean) {mirror=value;update();},
    clear,
    dispose(){if(dead)return;dead=true;clear();}
  };
}
