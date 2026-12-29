import {mountIslandReading} from '../island-reading.js';
import {chroniclesBook} from '../island-reading-book.mjs';
export function mountTerraceReading(){
 const bay=document.getElementById('baie'),world=document.getElementById('world');
 const found=document.getElementById('birdy-found-book'),shortcut=document.getElementById('birdy-reading-shortcut');
 return mountIslandReading({host:bay,scene:bay,controls:[found,shortcut],book:chroniclesBook,prefix:'birdy',label:'Lire sur la terrasse',available:()=>!bay.hidden,
 onOpen(){world.dataset.reading='true';found.hidden=true;},onClose(){delete world.dataset.reading;found.hidden=false;}});
}
