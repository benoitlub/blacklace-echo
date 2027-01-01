"""Native GLES3 validation of the real shader and mask on verified master images. Not a browser test."""
import ctypes as C, subprocess, json, os, hashlib
from pathlib import Path
from PIL import Image, ImageChops
os.environ.setdefault('EGL_PLATFORM','surfaceless')
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2');I=C.c_int;U=C.c_uint;P=C.c_void_p;F=C.c_float;S=C.c_char_p

def fn(lib,name,restype,*args):
 f=getattr(lib,name);f.restype=restype;f.argtypes=args;return f
getdisplay=fn(E,'eglGetDisplay',P,P);init=fn(E,'eglInitialize',U,P,C.POINTER(I),C.POINTER(I));choose=fn(E,'eglChooseConfig',U,P,C.POINTER(I),I,C.POINTER(I));
# eglChooseConfig returns via config pointer; declare accurate signature
choose=fn(E,'eglChooseConfig',U,P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I));bind=fn(E,'eglBindAPI',U,U);ctx=fn(E,'eglCreateContext',P,P,P,P,C.POINTER(I));surface=fn(E,'eglCreatePbufferSurface',P,P,P,C.POINTER(I));current=fn(E,'eglMakeCurrent',U,P,P,P,P)
display=getdisplay(None);a=I();b=I();assert init(display,C.byref(a),C.byref(b));assert bind(0x30A0);config=P();n=I();attrs=(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038);assert choose(display,attrs,C.byref(config),1,C.byref(n)) and n.value
context=ctx(display,config,None,(I*3)(0x3098,3,0x3038));s=surface(display,config,(I*5)(0x3057,1024,0x3056,1024,0x3038));assert context and s and current(display,s,s,context)
getstr=fn(G,'glGetString',S,U);print(getstr(0x1F01).decode(),getstr(0x1F02).decode())
make_shader=fn(G,'glCreateShader',U,U);source=fn(G,'glShaderSource',None,U,I,C.POINTER(S),C.POINTER(I));compile=fn(G,'glCompileShader',None,U);getshader=fn(G,'glGetShaderiv',None,U,U,C.POINTER(I));logshader=fn(G,'glGetShaderInfoLog',None,U,I,C.POINTER(I),P);make_program=fn(G,'glCreateProgram',U);attach=fn(G,'glAttachShader',None,U,U);link=fn(G,'glLinkProgram',None,U);getprogram=fn(G,'glGetProgramiv',None,U,U,C.POINTER(I));logprogram=fn(G,'glGetProgramInfoLog',None,U,I,C.POINTER(I),P)
root=Path(__file__).parent.parent
shaders=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {waterVertex,waterFragment} from './public/livingfx-water.mjs'; console.log(JSON.stringify({waterVertex,waterFragment}))"],cwd=root))
def shader(k,typ):
 h=make_shader(typ);data=S(shaders[k].encode());source(h,1,C.byref(data),None);compile(h);ok=I();getshader(h,0x8B81,C.byref(ok));msg=C.create_string_buffer(4096);logshader(h,4096,None,msg);assert ok.value,(k,msg.value.decode());return h
p=make_program();attach(p,shader('waterVertex',0x8B31));attach(p,shader('waterFragment',0x8B30));link(p);ok=I();getprogram(p,0x8B82,C.byref(ok));msg=C.create_string_buffer(4096);logprogram(p,4096,None,msg);assert ok.value,msg.value.decode()
use=fn(G,'glUseProgram',None,U);loc=fn(G,'glGetUniformLocation',I,U,S);f=fn(G,'glUniform1f',None,I,F);i=fn(G,'glUniform1i',None,I,I);v2=fn(G,'glUniform2f',None,I,F,F);draw=fn(G,'glDrawArrays',None,U,I,I);viewport=fn(G,'glViewport',None,I,I,I,I);read=fn(G,'glReadPixels',None,I,I,I,I,U,U,P);err=fn(G,'glGetError',U);gen=fn(G,'glGenTextures',None,I,C.POINTER(U));active=fn(G,'glActiveTexture',None,U);bindtex=fn(G,'glBindTexture',None,U,U);param=fn(G,'glTexParameteri',None,U,U,I);img2d=fn(G,'glTexImage2D',None,U,I,I,I,I,I,U,U,P)
use(p);i(loc(p,b'art'),0);i(loc(p,b'mask'),1)
def tex(unit,w,h,data):
 t=U();gen(1,C.byref(t));active(0x84C0+unit);bindtex(0x0DE1,t);param(0x0DE1,0x2801,0x2601);param(0x0DE1,0x2800,0x2601);param(0x0DE1,0x2802,0x812F);param(0x0DE1,0x2803,0x812F);buf=C.create_string_buffer(data);img2d(0x0DE1,0,0x1908,w,h,0,0x1908,0x1401,buf)
import base64
for name in ['coast','square']:
 image_path=root/'public'/f'{name}.webp'
 if not image_path.exists(): image_path=root/'public'/'assets'/'rotas'/f'{name}.webp'
 original=Image.open(image_path).convert('RGBA');ow,oh=original.size
 script=f"import {{buildWaterMask}} from './public/livingfx-water.mjs';import {{ROTAS_WATER}} from './public/rotas-water-profile.mjs';let m=buildWaterMask(ROTAS_WATER.{name});console.log(JSON.stringify([m.width,m.height,Buffer.from(m.data).toString('base64')]))"
 mw,mh,b64=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=root));tex(0,ow,oh,original.tobytes());tex(1,mw,mh,base64.b64decode(b64));v2(loc(p,b'sourcePx'),ow,oh);scale=768/max(ow,oh);w,h=round(ow*scale),round(oh*scale);viewport(0,0,w,h)
 def frame(t,sea,cover,night):
  for k,v in [(b't',t),(b'sea',sea),(b'wind',1),(b'cover',cover),(b'night',night)]:f(loc(p,k),v)
  draw(4,0,3);buf=(C.c_ubyte*(w*h*4))();read(0,0,w,h,0x1908,0x1401,buf);assert err()==0;return Image.frombytes('RGBA',(w,h),bytes(buf)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 a=frame(0,1,1,0);b=frame(2,1.42,.24,0);n=frame(2,1.42,1.5,1)
 alpha=a.getchannel('A');nz=sum(alpha.histogram()[1:]);assert 100<nz<w*h*.12,(name,nz);assert a.tobytes()!=b.tobytes() and b.tobytes()!=n.tobytes();assert alpha.tobytes()==b.getchannel('A').tobytes();
 protected={'coast':[(410,160),(620,485),(597,728),(613,842),(683,790),(550,1100)],'square':[(400,235),(775,700),(640,700),(930,224),(140,359)]}[name]
 for x,y in protected:assert alpha.getpixel((int(x*w/ow),int(y*h/oh)))==0,(name,x,y)
 base=original.resize((w,h),Image.Resampling.LANCZOS);merged=Image.alpha_composite(base,b);diff=ImageChops.difference(Image.alpha_composite(base,a).convert('RGB'),merged.convert('RGB'));assert diff.getbbox(),name
 print(f'{name}: {nz} affected pixels ({nz/(w*h):.2%}), protected points transparent, phase/sea/sky differences, actual shader, no GL errors, sha={hashlib.sha256(merged.tobytes()).hexdigest()[:16]}')
 if os.environ.get('WATER_CAPTURE_DIR'):
  out=Path(os.environ['WATER_CAPTURE_DIR']);out.mkdir(parents=True,exist_ok=True);merged.save(out/f'{name}-water.png');alpha.save(out/f'{name}-water-mask.png')
