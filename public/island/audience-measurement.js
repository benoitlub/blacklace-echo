import { MEASUREMENT_ID, SITE, ISLAND_PATH, COOKIE_PREFIX, DISABLE, permitted, choice } from '../island-audience-policy.js?v=consent-1';
// No history changes, scene URLs, dialogue fields, account or game identifiers in
// this dedicated document. Direct navigation to this document never loads Google.
let authorized=false;
try {
  authorized=window.parent !== window && permitted(window.parent) &&
    window.parent.document.documentElement.hasAttribute('data-visitor-entered') &&
    choice(window.parent) === 'yes';
} catch {}
if(authorized){
  window[DISABLE]=false;
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments)}
  const denied={analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  gtag('consent','default',denied);
  gtag('consent','update',{...denied,analytics_storage:'granted'});
  gtag('js',new Date());
  gtag('config',MEASUREMENT_ID,{
    send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
    cookie_prefix:COOKIE_PREFIX,cookie_domain:'none',cookie_path:ISLAND_PATH,cookie_expires:15552000,cookie_update:false,
    page_location:SITE+ISLAND_PATH,page_title:'Blacklace Island',page_referrer:'',ignore_referrer:true
  });
  gtag('event','page_view',{send_to:MEASUREMENT_ID,page_location:SITE+ISLAND_PATH,page_title:'Blacklace Island',page_referrer:''});
  const script=document.createElement('script');
  script.async=true;script.referrerPolicy='no-referrer';
  script.src='https://www.googletagmanager.com/gtag/js?id='+MEASUREMENT_ID;
  document.head.append(script);
}
