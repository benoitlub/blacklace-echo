from pathlib import Path
from PIL import Image, ImageOps
import html, hashlib, json
from collections import deque
import sys
src=Path(sys.argv[1])
out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
images=out/'images'; images.mkdir(exist_ok=True)
# Every view is an existing public master; links correspond to existing routes.
S={}
def scene(id,title,source,links,alt=None):
    S[id]={'title':title,'source':source,'links':links,'alt':alt or title}
def coast(id,title,links):
    scene(id,title,'assets/coastal-walk/'+id+'/day/master.webp',links)
scene('index','Bienvenue à Blacklace Island','port/port-jour.webp',[('guerite','Accoster et rejoindre la guérite')],'Vue du port et du volcan de Blacklace')
scene('guerite','La guérite de Marie-Jeanne','assets/port/guerite-mj-exterieur-jour.png',[('quai','Longer le quai'),('index','Retour au port')])
scene('quai','Les maisons du quai','porsa-rotas/assets/quai-jour.webp',[('rond','Suivre le quai'),('guerite','Retour à la guérite')])
scene('rond','Rond-point de Porsa Rotas','porsa-rotas/assets/rond-point-jour.webp',[('lisiere','↖ Institut du Feuch'),('rotas','↑ Rotas'),('sortie-petit-port','↗ Petit port de Rotas'),('plage-porsa','↗ Plage de Max Liberty'),('quai','Retour au quai')])
scene('lisiere','Vers l’Institut du Feuch','route-institut/assets/lisiere-jour.webp',[('virage','Continuer vers le virage'),('rond','Retour au rond-point')])
scene('virage','Le virage du volcan','route-institut/assets/virage-jour.webp',[('parvis','Rejoindre le parvis'),('lisiere','Retour vers la lisière')])
scene('parvis','Parvis de l’Institut','route-institut/assets/parvis-jour.webp',[('institut','Entrer dans l’Institut'),('virage','Retour au virage')])
scene('institut','Institut du Feuch','feuch-institute/assets/hall-fond-jour.webp',[('parvis','Revenir au parvis')])
scene('rotas','Place de Rotas','assets/rotas/square.webp',[('maisons','Longer les dernières maisons'),('sortie-petit-port','Vers le petit port'),('rond','Retour au rond-point')])
scene('maisons','Les dernières maisons de Rotas','rotas-cote/rotas-maisons.webp',[('baie','Découvrir la baie'),('rotas','Retour à Rotas')])
scene('baie','Belvédère de Rotas','rotas-cote/bay/master.webp',[('maisons-retour','Revenir vers Rotas'),('coast','Vue du sentier côtier')])
scene('maisons-retour','Retour vers Rotas','rotas-cote/rotas-retour.webp',[('rotas','Rejoindre Rotas'),('baie','Revenir au belvédère')])
scene('sortie-petit-port','La sortie de Rotas','assets/petit-port-rotas/provisoire/sortie-jour.webp',[('petit-port','Descendre au quai'),('rotas','Remonter vers Rotas')])
scene('petit-port','Le petit quai de Rotas','assets/petit-port-rotas/provisoire/quai-jour.webp',[('arcades','Sous les arcades'),('sortie-petit-port','Remonter vers Rotas'),('lanternes-retour','Vers les lanternes')])
scene('arcades','La terrasse sous les arcades','assets/petit-port-rotas/provisoire/terrasse-jour.webp',[('petit-port','Revenir au quai'),('lanternes-retour','Continuer vers les lanternes')])
scene('plage-porsa','La plage de Porsa','porsa-rotas/assets/plage-max-jour.webp',[('max','Longer le sable vers Max Liberty'),('rond','Retour au rond-point')])
scene('max','Max Liberty','assets/rotas/max-liberty/bar-plage-owner-glow.webp',[('jonction-max','Sortir du Max Liberty'),('plage-porsa','Retour vers la plage de Porsa')])
scene('jonction-max','À la sortie de Max Liberty','assets/max-liberty-sortie/junction-day.webp',[('coast','Sentier côtier'),('plage-max','Plage'),('petit-port','Petit port de Rotas'),('max','Retour au Max')])
scene('plage-max','La plage de Max Liberty','assets/max-liberty-sortie/plage-day.webp',[('jonction-max','Retour à la bifurcation')])
coast('coast','Le sentier côtier',[('coast-forest','Entrée de la forêt'),('jonction-max','Retour vers Max')])
coast('coast-forest','Entrée dans la forêt',[('sator','Clairière SATOR'),('coast','Retour au sentier côtier')])
coast('sator','Clairière SATOR',[('forest','Forêt suspendue'),('coast-forest','Retour à l’entrée de la forêt')])
coast('forest','Forêt suspendue',[('refuge-seuil','Seuil du refuge'),('sator','Retour à SATOR')])
coast('refuge-seuil','Seuil du refuge',[('refuge','Entrer chez Slobodane'),('gateway-seuil','Vers le Gateway'),('forest','Retour en forêt')])
coast('refuge','Refuge de Slobodane',[('refuge-seuil','Sortir du refuge')])
coast('gateway-seuil','Passerelle du Gateway',[('gateway','Entrer dans le Gateway'),('waterfall','Vers la cascade'),('refuge-seuil','Retour vers le refuge')])
coast('gateway','Gateway Experience',[('gateway-seuil','Revenir à la passerelle')])
coast('waterfall','Cascade du Reboot',[('mangrove','Vue de la mangrove'),('gateway-seuil','Retour vers la passerelle')])
coast('mangrove','Contournement de la mangrove',[('volcanic-descent','Vue de la descente volcanique'),('waterfall','Retour à la cascade')])
coast('volcanic-descent','Descente volcanique',[('celestial-plateau','Vue du Plateau Céleste'),('mangrove','Retour à la mangrove')])
coast('celestial-plateau','Plateau Céleste',[('furnace','Vue de la Fournaise'),('volcanic-descent','Retour à la descente')])
coast('furnace','Fournaise du Feuch',[('mushroom-garden','Jardin des champignons'),('celestial-plateau','Retour au Plateau Céleste')])
coast('mushroom-garden','Jardin des champignons',[('lanternes-retour','Vers Rotas'),('furnace','Retour à la Fournaise')])
scene('lanternes-retour','Retour par le chemin des lanternes','assets/coastal-walk/lantern-return/day/master.webp',[('petit-port','Petit quai'),('lantern-path','Demi-tour vers les lanternes'),('mushroom-garden','Retour au jardin')])
coast('lantern-path','Chemin des lanternes',[('mushroom-garden','Vers le jardin des champignons'),('lanternes-retour','Demi-tour vers Rotas')])
css="""*{box-sizing:border-box}html,body{margin:0;padding:0;background:#071821;color:#fce7bc;font:17px Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%}header{padding:10px 12px;text-align:center;background:#102b32;border-bottom:1px solid #6c6950}header a{color:#fce7bc;text-decoration:none;font:700 19px Georgia,serif}header small{display:block;color:#dbcb9e;font:12px Arial,sans-serif;margin:3px 0 0}main{max-width:1280px;margin:0 auto;text-align:center;padding:8px 10px 20px}h1{font:700 25px Georgia,serif;margin:7px 0 11px}figure{margin:0;background:#06131b;line-height:0}figure img{display:block;width:auto;height:auto;max-width:100%;max-height:70vh;margin:auto}nav{margin:14px auto 0;max-width:850px}nav a{display:inline-block;vertical-align:top;min-height:48px;padding:13px 15px;margin:5px;text-decoration:none;color:#fce7bc;background:#183c42;border:1px solid #9c8b62;border-radius:12px;font-weight:bold;line-height:20px;max-width:100%}nav a:first-child{background:#79562d;border-color:#d6b77c}nav a:active{background:#2b6269}footer{margin:16px 0 2px;color:#c5b88e;font-size:13px}footer a{color:#fce7bc}p{margin:6px 0 7px;color:#d9caab;font-size:14px;line-height:1.4}@media(max-width:500px){nav a{display:block;margin:8px 0}h1{font-size:23px}}@media(max-height:520px){figure img{max-height:61vh}header small{display:none}h1{font-size:20px;margin:4px 0 6px}nav{margin-top:5px}}"""
(out/'tour.css').write_text(css,encoding='utf-8')
def esc(s): return html.escape(s,quote=True)
manifest=[]
for key,val in S.items():
    source=src/val['source']
    raw=source.read_bytes()
    im=ImageOps.exif_transpose(Image.open(source)).convert('RGB')
    im.thumbnail((960,960),Image.Resampling.LANCZOS)
    save=images/(key+'.jpg')
    im.save(save,format='JPEG',quality=65,optimize=True,progressive=False,subsampling=2)
    assert save.stat().st_size<250_000,(key,save.stat().st_size)
    links='\n'.join('<a href="%s.html">%s</a>'%(esc(target),esc(label)) for target,label in val['links'])
    subtitle='<p>Visite légère, vue après vue, sans animations ni compte. Appuie sur un chemin pour continuer.</p>' if key=='index' else ''
    page='''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title} · Blacklace Island</title><link rel="stylesheet" href="tour.css?v=1"></head><body><header><a href="index.html">Blacklace Island</a><small>Visite légère · anciens iPad</small></header><main><h1>{title}</h1>{subtitle}<figure><img src="images/{key}.jpg" alt="{alt}" width="{w}" height="{h}"></figure><nav aria-label="Choisir le chemin">{links}</nav><footer><a href="index.html">Revenir au port</a> · <a href="../island/">Version immersive</a></footer></main></body></html>'''.format(title=esc(val['title']),subtitle=subtitle,key=key,alt=esc(val['alt']),w=im.width,h=im.height,links=links)
    (out/(key+'.html')).write_text(page,encoding='utf-8')
    manifest.append(dict(id=key, source=val['source'],source_sha256=hashlib.sha256(raw).hexdigest(),jpeg_sha256=hashlib.sha256(save.read_bytes()).hexdigest(),width=im.width,height=im.height,bytes=save.stat().st_size,links=[target for target,_ in val['links']]))
seen=set(); todo=deque(['index'])
while todo:
    key=todo.popleft()
    if key in seen: continue
    seen.add(key); todo.extend(target for target,_ in S[key]['links'])
assert seen==set(S),(seen,set(S)-seen)
for key in S:
    for target,label in S[key]['links']: assert target in S
(out/'manifest.json').write_text(json.dumps({'mode':'static-daytime','note':'Derived JPEGs of already public master views. No new location or real direction-of-view claim; navigation is view-to-view with returns. No live NPC, audio, scripts, tracking or closed caves.','scenes':manifest},indent=2,ensure_ascii=False)+'\n')
print(f"{len(S)} vues; {sum(m['bytes'] for m in manifest)} octets JPEG")
