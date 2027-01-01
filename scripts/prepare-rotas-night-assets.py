from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import distance_transform_edt, binary_dilation,binary_erosion,gaussian_filter,binary_closing
import numpy as np
import hashlib,json
import argparse
parser=argparse.ArgumentParser(description='Prepare homologous night masters from three approved/reviewed input PNGs, preserving existing day files.')
parser.add_argument('--input-dir',type=Path,required=True,help='Directory with aller.png, retour.png, baie.png')
parser.add_argument('--public-dir',type=Path,default=Path('public/rotas-cote'))
parser.add_argument('--proof',type=Path,default=Path('artifacts/bay-night-neutral.png'))
args=parser.parse_args();src=args.input_dir;out=args.public_dir;out.joinpath('bay/night').mkdir(parents=True,exist_ok=True)
expected={'aller.png':'a52dadbdd15067e141e829fad7d4e8c5bedd1a72e02eaf1bc409c90f322c4728','retour.png':'73abe3bece84ef720d39cb07bbaf3edfb26d024420d7b62e7d8e622cd40cd03a','baie.png':'8ddf3f50565e425591f11497cd13522965a0facf66eed0ed3bf6cc7abb1f687f'}
for filename,sha in expected.items():
 if hashlib.sha256((src/filename).read_bytes()).hexdigest()!=sha: raise ValueError(f'Unexpected homologous input: {filename}')
# Existing walk coordinates remain exactly 1536x870. Lossless scene proportions; only .05% aspect difference.
for key,name in [('aller','rotas-maisons-night.webp'),('retour','rotas-retour-night.webp')]:
 im=Image.open(src/(key+'.png')).convert('RGB');im.resize((1536,870),Image.Resampling.LANCZOS).save(out/name,quality=88,method=6)
night=Image.open(src/'baie.png').convert('RGB');w,h=night.size;arr=np.array(night);rgb=arr.astype(float);r,g,b=np.moveaxis(rgb,-1,0);Y,X=np.mgrid[:h,:w];X=X/w;Y=Y/h
# Night artwork has small leaf/rock differences. Use the existing semantic alpha only as a boundary guide,
# then re-trace foreground wall and derive a new sky/sea boundary from the actual night pixels.
def poly(points):
 mask=Image.new('L',(w,h));ImageDraw.Draw(mask).polygon([(round(x*w),round(y*h)) for x,y in points],fill=255);return np.array(mask)>127
origNear=np.asarray(Image.open(out/'bay/near.webp').convert('RGBA').getchannel('A').resize((w,h),Image.Resampling.LANCZOS))>127
origMid=np.asarray(Image.open(out/'bay/middle.webp').convert('RGBA').getchannel('A').resize((w,h),Image.Resampling.LANCZOS))>127
wall=poly([(0,0.65),(.102,.654),(.160,.661),(.206,.678),(.267,.694),(.332,.718),(.400,.741),(.480,.765),(.560,.784),(.640,.806),(.710,.826),(.775,.842),(.832,.849),(1,.87),(1,1),(0,1)])
cottage=poly([(0,0),(.09,0),(.142,.153),(.127,.173),(.103,.202),(.101,.28),(.103,.40),(.101,.50),(.102,.59),(.102,.67),(0,.70)])
# Actual night sky is navy; constrain foliage selection to the localized canopy guide so mountain cannot leak in.
blue=(b>r*1.14+3)&(b>g*.96+3)
land=(r>b*.96)|(g>b*1.02)
canopyGuide=binary_dilation(origNear,iterations=20)&(Y<.39)&(X<.48)&~cottage
canopyCore=binary_erosion(origNear,iterations=12)&(Y<.39)&(X<.48)
canopy=canopyGuide&((~blue)&land|canopyCore)
# Right bougainvillea: use the actual magenta and green colors within its calibrated new outline.
flowerGuide=poly([(.79,.83),(.81,.80),(.84,.80),(.86,.76),(.878,.73),(.91,.70),(.93,.68),(.953,.64),(.964,.58),(1,.55),(1,1),(.78,1)])
flowerCore=binary_erosion(origNear,iterations=8)&(X>.77)&(Y>.50)
flowers=flowerGuide&((~blue)&land|flowerCore)
# Left foreground bougainvillea and pot: derive from original mask expanded only within the flower zone,
# and actual warm/pink/green pixels (the dark blue coastal void remains behind).
leftGuide=binary_dilation(origNear,iterations=18)&(X<.16)&(Y>.48)
left=leftGuide&((~blue)&land|(binary_erosion(origNear,iterations=8)))
near=wall|cottage|canopy|flowers|left
near=binary_closing(near,iterations=1)|wall|cottage
# The actual rocky coast stays behind the foreground wall/cottage. Use the semantic alpha as an anchor,
# refine just its boundary against the newly rendered blue sea. Keep the land core intact.
midCore=binary_erosion(origMid,iterations=15);midGuide=binary_dilation(origMid,iterations=15)
mid=(midCore|(midGuide&land&~blue))&~near
mid=binary_closing(mid,iterations=1)&~near
# Feather only the newly traced contour. Fill hidden pixels from the adjacent background; this
# reconstruction is used only for the few-pixel disocclusion from the existing 26px parallax.
# Retain a zero-pose photograph with no compositing drift by replacing opaque cores, not soft edges.
ma=(gaussian_filter(mid.astype(float),.8)*255).astype('uint8');na=(gaussian_filter(near.astype(float),.8)*255).astype('uint8')
covered=(ma>245)|(na>245)
sampleExclusion=binary_dilation(covered,iterations=11)
indices=distance_transform_edt(sampleExclusion,return_distances=False,return_indices=True)
filled=arr[indices[0],indices[1]];blur=np.array(Image.fromarray(filled).filter(ImageFilter.GaussianBlur(radius=2)))
back=arr.copy();back[covered]=blur[covered]
# For the long muret, sample a real band above the edge (water/rock), never plaster or pavement.
# Mirror its texture only in the concealed region to avoid the long foreground streaks visible on look-around.
for x in range(int(.11*w),int(.88*w)):
 ys=np.flatnonzero(wall[:,x]);
 if not len(ys): continue
 top=int(ys[0]); cap=max(0,top-18)
 for y in range(top,h):
  if not covered[y,x]: continue
  sampleY=max(0,cap-abs((y-top)%120-60))
  if not sampleExclusion[sampleY,x]: back[y,x]=arr[sampleY,x]
# A conservative hand-traced water region, slightly inland margin removed. The existing weather engine
# erodes this again before motion, so no shoreline, wall, flowers, moon or mountain pixels are displaced.
water=poly([(.285,.392),(.34,.375),(.45,.372),(.60,.368),(.72,.368),(.81,.368),(.88,.371),(.98,.371),(.99,.52),(.93,.58),(.90,.65),(.86,.72),(.80,.80),(.70,.784),(.60,.768),(.50,.744),(.42,.704),(.38,.655),(.35,.601),(.33,.56),(.31,.52),(.28,.47)])
water=water & ~binary_dilation(near|mid,iterations=10)
# Keep only sea colors in the near/mid mask fringes, not bright city or foreground light.
water=water&~(r>g*1.16+12)
water=(gaussian_filter(binary_erosion(water,iterations=2).astype(float),1.2)*255).astype('uint8')
base=out/'bay/night';night.save(base/'master.webp',quality=90,method=6);Image.fromarray(back).save(base/'back.webp',quality=88,method=6)
for name,alpha in [('middle',ma),('near',na)]:
 rgba=np.dstack([arr,alpha]);Image.fromarray(rgba).save(base/(name+'.webp'),quality=92,method=6,alpha_quality=100)
Image.fromarray(water).convert('RGB').save(base/'water-mask.webp',lossless=True,method=6)
# Verify decoded layers including exact dimensions and alpha; composite neutral pose to inspect.
master=Image.open(base/'master.webp').convert('RGB');com=Image.open(base/'back.webp').convert('RGBA')
for n in ['middle','near']:com.alpha_composite(Image.open(base/(n+'.webp')).convert('RGBA'))
mae=float(np.mean(np.abs(np.asarray(master).astype(float)-np.asarray(com.convert('RGB')).astype(float))))
print('registered neutral recomposition MAE',mae,'near alpha',int((na>0).sum()),'mid alpha',int((ma>0).sum()),'water alpha',int((water>0).sum()))
args.proof.parent.mkdir(parents=True,exist_ok=True);com.save(args.proof)
for p in [out/'rotas-maisons-night.webp',out/'rotas-retour-night.webp',*sorted(base.glob('*.webp'))]:
 im=Image.open(p);im.load();print(p.relative_to(out),im.size,im.mode,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
