import {gazetteConfig} from "./config.mjs";
const $=id=>document.getElementById(id);
const emailStatus=$("email-status"), form=$("signup"), tokenPanel=$("token-panel");
const SOURCES=new Set(["bnn24","mj","quai","rotas","plateau","direct"]);
const rawSource=new URLSearchParams(location.search).get("from");
const source=SOURCES.has(rawSource)?rawSource:"direct";
const consentVersion="blacklace-gazette-consent-v1";
const status=(text)=>{emailStatus.textContent=text;};
const endpoint=gazetteConfig.endpoint;
async function api(path,method="GET",body){
 const res=await fetch(endpoint+path,{method,headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000)});
 const value=await res.json().catch(()=>({}));
 return {ok:res.ok,status:res.status,value};
}
const tokenParams=new URLSearchParams(location.hash.slice(1));
const action=tokenParams.has("confirm")?"confirm":tokenParams.has("unsubscribe")?"unsubscribe":null;
const token=action?tokenParams.get(action):null;
if(action&&token&&/^[a-f0-9]{64}$/.test(token)){
 // A mail scanner visiting the URL cannot confirm or unsubscribe; only an explicit POST on click.
 history.replaceState(null,"",location.pathname+location.search);
 tokenPanel.hidden=false;
 $("token-title").textContent=action==="confirm"?"Confirmer mon abonnement":"Me désinscrire";
 $("token-explanation").textContent=action==="confirm"?"Votre abonnement ne devient actif qu’après ce clic.":"Votre adresse et les traces de livraison de la Gazette seront supprimées.";
 $("token-action").textContent=action==="confirm"?"Je confirme mon abonnement":"Je me désinscris";
 $("token-action").addEventListener("click",async()=>{
  $("token-action").disabled=true;
  try{
   const r=await api("/"+action,"POST",{token});
   if(!r.ok||r.value.status!==(action==="confirm"?"confirmed":"unsubscribed"))throw Error("unverified");
   status(action==="confirm"?"Votre abonnement à la Gazette est confirmé.":"Votre désinscription est prise en compte.");
   tokenPanel.hidden=true;
  }catch{status("Impossible de vérifier cette demande. Réessayez plus tard, sans envoyer une nouvelle inscription.");$("token-action").disabled=false;}
 });
}else if(gazetteConfig.emailEnabled){
 try{
  const r=await api("/status");
  if(r.ok&&r.value.status==="accepting"&&r.value.consentVersion===consentVersion){form.hidden=false;status("Inscription ouverte : vous devrez ensuite confirmer votre adresse.");}
  else status("Inscription par courriel momentanément indisponible. Aucune adresse n’a été recueillie.");
 }catch{status("Inscription par courriel momentanément indisponible. Aucune adresse n’a été recueillie.");}
}
form.addEventListener("submit",async e=>{
 e.preventDefault();
 if(form.hidden||!gazetteConfig.emailEnabled)return;
 if(!form.reportValidity()||!form.elements.consent.checked)return;
 const submit=form.querySelector('button[type="submit"]');submit.disabled=true;
 try{
  const r=await api("/request","POST",{email:form.elements.email.value,consent:true,consentVersion,source});
  if(!r.ok||r.value.status!=="request-accepted")throw Error("unverified");
  form.reset();form.hidden=true;status("Votre demande a été prise en compte. Si l’adresse est nouvelle, vous recevrez un lien de confirmation dès traitement. Vous n’êtes pas encore abonné.");
 }catch{status("Nous n’avons pas pu vérifier la prise en compte. Ne présumez pas que vous êtes abonné.");}
 finally{submit.disabled=false;}
});
$("copy-rss").addEventListener("click",async()=>{
 const url=new URL("./feed.xml",location.href).href;
 try{await navigator.clipboard.writeText(url);$("copy-rss").textContent="Adresse copiée ✓";}catch{$("copy-rss").textContent=url;}
});
if(Date.now()>=Date.parse("2027-01-01T00:01:00+01:00"))$("edition-time").textContent="Édition archivée · programme annoncé pour le 31/12/2026, pas un rendez-vous à venir.";
