import {createCloudFront} from './island-ambience.js';
import {paintClouds} from './island-clouds.js';

// These two original illustrations already depict sunset. Use the direction
// of their painted sun, independently of the visitor's time zone.
const views={
  birdy:{
    width:960,height:640,side:1,layout:[.23,.74,.087,.265],
    // Leave the palm, bougainvillea, ridge and parasol in front.
    windows:[
      [[296,106],[318,79],[346,41],[389,45],[449,26],[455,-20],[960,-20],
       [960,27],[838,98],[875,147],[960,151],[960,174],[880,194],[760,193],
       [646,158],[529,144],[455,126],[340,116]]
    ]
  },
  max:{
    width:836,height:470.5,side:-1,layout:[.04,.82,.294,.252],
    windows:[
      [[46,142],[68,83],[84,99],[111,107],[133,121],[159,144],
       [176,79],[202,98],[218,72],[251,57],[244,106],[291,132],
       [300,98],[322,106],[347,139],[338,154],[49,154]],
      [[409,111],[429,83],[458,99],[491,93],[540,103],[551,131],
       [506,130],[460,143],[412,153]]
    ]
  }
};

// Both layers use their host's clock and the existing public weather response.
// Construct the matte only when the visitor first looks towards the sunset.
export function createSunset(place){
  const view=views[place],front=createCloudFront();
  const canvas=document.createElement('canvas');
  canvas.dataset.sunset=place;
  canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{gridArea:'1 / 1',width:'100%',height:'100%',
    objectFit:'cover',pointerEvents:'none',maxWidth:'none'});
  let ctx,mask,last=-Infinity,rate=1;
  function prepare(){
    canvas.width=view.width;canvas.height=Math.round(view.height);
    ctx=canvas.getContext('2d');
    mask=document.createElement('canvas');
    mask.width=canvas.width;mask.height=canvas.height;
    const m=mask.getContext('2d');
    if(place==='max')m.scale(canvas.width/660,canvas.height/371);
    m.filter='blur(4px)';
    for(const points of view.windows){
      m.beginPath();
      for(const [x,y] of points)m.lineTo(x,y);
      m.closePath();m.fill();
    }
  }
  function select(motion){front.select(motion?.sky);rate=motion?.cloud??1;}
  function draw(seconds){
    if(!ctx)prepare();
    const delta=seconds-last;
    if(delta>=0&&delta<1/24)return canvas;
    last=seconds;
    const state=front.advance(delta>0&&delta<.5?delta:0,rate);
    canvas.dataset.sky=state.sky;
    canvas.dataset.cloudTravel=state.travel.toFixed(3);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    paintClouds(ctx,state.travel,view.layout,false,state,view.side);
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(mask,0,0);
    ctx.globalCompositeOperation='source-over';
    return canvas;
  }
  return {canvas,select,draw};
}
