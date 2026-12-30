import {mountFrequencyFlyer,mountFieldFlyer} from './feuch-frequency-flyers.mjs';
import {FEUCH_FREQUENCY} from './feuch-frequency-calendar.mjs';
// The paper directions are derived from RotasPlaza's existing tea-flyer and
// confirmed real branch at Porsa; no added address, destination, or shuttle.
export const PEPIN_DESK_CARD=Object.freeze({title:'Chez Pépin',posterPath:'assets/events/pepin-desk-flyer.svg',time:'Rotas · après Pro.Hibited',venue:'Feuch Rolls · Rue vers la mer',directions:'Depuis la guérite, suis le quai jusqu’au rond-point. Prends Rotas en face, puis la rue vers la mer : la boutique de Pépin est juste après Pro.Hibited.',href:'porsa-rotas/#quai',label:'Rejoindre le vrai chemin du rond-point'});
export const FREQUENCY_DESK_CARD=Object.freeze({time:`Tous les jours · ${FEUCH_FREQUENCY.timeLabel} (heure de Paris)`,venue:FEUCH_FREQUENCY.venue,directions:'Pour écouter une session de trance psychédélique au Plateau Céleste : suis le quai jusqu’au rond-point, puis la plage de Porsa et Max Liberty. À sa sortie, prends le sentier côtier vers Birdy et la forêt. Passe la cascade du Reboot, la mangrove et la descente volcanique jusqu’au Plateau Céleste.',label:'Rejoindre le vrai chemin du rond-point',credit:'Programme musical actuel : Overdream — Ultramarine · Soundprints (Sun Station Records, 2011) · CC BY 3.0.'});
if(typeof document!=='undefined'){
 const root=document.querySelector('#mj-desk-papers');
 if(root){const cleanups=[mountFieldFlyer(root.querySelector('[data-mj-desk=pepin]'),PEPIN_DESK_CARD),mountFrequencyFlyer(root.querySelector('[data-mj-desk=frequency]'),'port',FREQUENCY_DESK_CARD)];window.addEventListener('pagehide',e=>{if(!e.persisted)cleanups.forEach(fn=>fn())})}
}
