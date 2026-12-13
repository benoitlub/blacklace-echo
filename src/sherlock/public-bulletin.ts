type Entry={id:string;cycle:number;kind:string;actor?:string;actors?:string[];place?:string;from?:string;to?:string};
const names:Record<string,string>={natasha:"Natasha",marty:"Marty",nikolas:"Nikolas",slobodane:"Slobodane","marie-jeanne":"Marie Jeanne",max:"Max",lolo:"Lolo",ludmila:"Ludmila"};
const places:Record<string,string>={port:"le port",rotas:"Rotas",max:"Max Liberty",institute:"l’Institut",sator:"la clairière SATOR",reboot:"la cascade du Reboot",fournaise:"la Fournaise",observatoire:"l’observatoire",ludmila:"le yacht de Ludmila"};
export function publicBulletin(entries:Entry[]){
 const stories=entries.flatMap(e=>{
 let text:string|undefined;
 if(e.kind==="moved"&&e.actor&&names[e.actor]&&e.to&&places[e.to])text=names[e.actor]+" a rejoint "+places[e.to]+".";
 if(e.kind==="met"&&e.actors?.length&&e.actors.every(a=>names[a])&&e.place&&places[e.place])text=e.actors.map(a=>names[a]).join(" et ")+" se sont rencontrés à "+places[e.place]+".";
 return text?[{id:e.id,cycle:e.cycle,text}]:[];
 });
 return {channel:"BNN24",format:"text",stories:stories.slice(-8).reverse()};
}
