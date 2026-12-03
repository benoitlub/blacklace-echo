// A label matte may contain dark contour strokes. Propagate neighboring labels
// into those strokes instead of misclassifying black pixels as open sky.
export function decodeDepthLabels(rgba:Uint8ClampedArray,width:number,height:number){
 const ids=new Uint8Array(width*height).fill(255),queue=new Int32Array(ids.length);let head=0,tail=0;
 for(let p=0;p<ids.length;p++){
  const r=rgba[p*4],g=rgba[p*4+1],b=rgba[p*4+2];let id=255;
  if(b>r+40&&b>g+40)id=0;
  else if(g>r+40&&g>b+40)id=1;
  else if(r>g+40&&r>b+40)id=2;
  else if(r>90&&g>90&&b<Math.min(r,g)-40)id=3;
  else if(r>90&&b>90&&g<Math.min(r,b)-40)id=4;
  if(id!==255){ids[p]=id;queue[tail++]=p}
 }
 while(head<tail){const p=queue[head++];for(const n of [p%width?p-1:-1,p%width<width-1?p+1:-1,p-width,p+width])if(n>=0&&n<ids.length&&ids[n]===255){ids[n]=ids[p];queue[tail++]=n}}
 if(!tail)ids.fill(2);
 return ids;
}

// Extend lower-plane colors underneath nearer silhouettes, within the movement
// margin only. Do not spread a facade into the sky or repeat a foreground object.
export function extendPlaneEdges(rgba:Uint8ClampedArray,labels:Uint8Array,width:number,height:number,plane:number,margin=14){
 const queue=new Int32Array(labels.length),distance=new Uint8Array(labels.length).fill(255);let head=0,tail=0;
 for(let p=0;p<labels.length;p++)if(labels[p]===plane){distance[p]=0;queue[tail++]=p}
 while(head<tail){const p=queue[head++];if(distance[p]>=margin)continue;
  for(const n of [p%width?p-1:-1,p%width<width-1?p+1:-1,p-width,p+width])if(n>=0&&n<labels.length&&labels[n]>plane&&distance[n]===255){
   distance[n]=distance[p]+1;for(let c=0;c<4;c++)rgba[n*4+c]=rgba[p*4+c];queue[tail++]=n;
  }
 }
}
