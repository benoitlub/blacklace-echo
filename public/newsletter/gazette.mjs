import {gazetteConfig} from "./config.mjs";
import {newsletterInvitations} from "./invitations.mjs";
const $=id=>document.getElementById(id);
const emailStatus=$("email-status"), form=$("signup"), tokenPanel=$("token-panel");
const SOURCES=new Set([...Object.keys(newsletterInvitations),"direct"]);
const rawSource=new URLSearchParams(location.search).get("from");
const source=SOURCES.has(rawSource)?rawSource:"direct";
$("source-choice").hidden=source==="direct";
const consentVersion="blacklace-gazette-consent-v1";
const status=(text)=>{emailStatus.textContent=text;};
const endpoint=gazetteConfig.endpoint;
const tokenActionsEnabled=gazetteConfig.tokenActionsEnabled===true;
const signupEnabled=gazetteConfig.emailEnabled===true&&tokenActionsEnabled;
let accepting=false;
async function api(path,method="GET",body){
 const res=await fetch(endpoint+path,{method,headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined,credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(10000)});
 const value=await res.json().catch(()=>({}));
 return {ok:res.ok,status:res.status,value};
}
const tokenParams=new URLSearchParams(location.hash.slice(1));
const hasConfirm=tokenParams.has("confirm"),hasUnsubscribe=tokenParams.has("unsubscribe");
const hasAction=hasConfirm||hasUnsubscribe;
const action=hasConfirm!==hasUnsubscribe?(hasConfirm?"confirm":"unsubscribe"):null;
const token=action&&tokenParams.getAll(action).length===1?tokenParams.get(action):null;
// Never leave a token fragment visible, including malformed or ambiguous URLs.
if(hasAction)history.replaceState(null,"",location.pathname+location.search);
if(hasAction&&(!action||!token||!(/^[a-f0-9]{64}$/).test(token))){
 status("Ce lien ne peut pas être vérifié. Aucune demande n’a été transmise.");
}else if(hasAction&&!tokenActionsEnabled){
 status("La gestion par courriel n’est pas encore ouverte. Aucune demande n’a été transmise.");
}else if(action&&token){
 // A mail scanner visiting the URL cannot confirm or unsubscribe; only an explicit POST on click.
 // Token operations stay independent of whether new subscriptions are accepted.
 tokenPanel.hidden=false;
 $("token-title").textContent=action==="confirm"?"Confirmer mon abonnement":"Me désinscrire";
 $("token-explanation").textContent=action==="confirm"?"Votre abonnement ne devient actif qu’après ce clic.":"Votre adresse et les traces de livraison de la Gazette seront supprimées.";
 $("token-action").textContent=action==="confirm"?"Je confirme mon abonnement":"Je me désinscris";
 $("token-action").addEventListener("click",async()=>{
  if(!tokenActionsEnabled)return;
  $("token-action").disabled=true;
  try{
   const r=await api("/"+action,"POST",{token});
   if(!r.ok||r.value.status!==(action==="confirm"?"confirmed":"unsubscribed"))throw Error("unverified");
   status(action==="confirm"?"Votre abonnement à la Gazette est confirmé.":"Votre désinscription est prise en compte.");
   tokenPanel.hidden=true;
  }catch{status("Impossible de vérifier cette demande. Réessayez plus tard, sans envoyer une nouvelle inscription.");$("token-action").disabled=false;}
 });
}else if(signupEnabled){
 try{
  const r=await api("/status");
  if(r.ok&&r.value.status==="accepting"&&r.value.consentVersion===consentVersion){accepting=true;form.hidden=false;status("Inscription ouverte : vous devrez ensuite confirmer votre adresse.");}
  else status("Inscription par courriel momentanément indisponible. Aucune adresse n’a été recueillie.");
 }catch{status("Inscription par courriel momentanément indisponible. Aucune adresse n’a été recueillie.");}
}else{status("L’inscription par courriel n’est pas encore ouverte. Aucun e-mail n’est recueilli ni envoyé.");}
form.addEventListener("submit",async e=>{
 e.preventDefault();
 if(form.hidden||!signupEnabled||!accepting)return;
 if(!form.reportValidity()||!form.elements.consent.checked)return;
 const submit=form.querySelector('button[type="submit"]');submit.disabled=true;
 try{
  const r=await api("/request","POST",{email:form.elements.email.value,consent:true,consentVersion,...(source!=="direct"&&form.elements.sourcePermission.checked?{source}:{})});
  if(!r.ok||r.value.status!=="request-accepted")throw Error("unverified");
  form.reset();form.hidden=true;accepting=false;status("Votre demande a été prise en compte. Si l’adresse est nouvelle, vous recevrez un lien de confirmation au prochain passage naturel du service (environ 3 h, ou davantage en cas d’indisponibilité ou de quota). Le lien sera valable 48 h. Vous n’êtes pas encore abonné.");
 }catch{status("Nous n’avons pas pu vérifier la prise en compte. Ne présumez pas que vous êtes abonné.");}
 finally{submit.disabled=false;}
});
$("copy-rss").addEventListener("click",async()=>{
 const url=new URL("./feed.xml",location.href).href;
 try{await navigator.clipboard.writeText(url);$("rss-fallback").hidden=true;$("copy-rss").textContent="Adresse copiée ✓";}catch{const field=$("rss-fallback");field.value=url;field.hidden=false;field.focus();field.select();$("copy-rss").textContent="Adresse RSS sélectionnée";}
});
