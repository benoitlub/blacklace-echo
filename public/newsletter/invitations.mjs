/** Explicit, non-intrusive newsletter links for approved placement. No visitor tracking, no auto pop-up or fictional PNJ presence. */
export const newsletterInvitations=Object.freeze({
 bnn24:"La Gazette de Blacklace · meilleurs moments et programme des festivités",
 mj:"Vous souhaitez garder un peu de l’île avec vous ? La Gazette vous attend.",
 quai:"Découvrez la Gazette de Blacklace, à lire ou à suivre sur votre lecteur RSS.",
 rotas:"Votre rendez-vous avec l’âme de Blacklace : la Gazette.",
 plateau:"Retrouvez le programme de Feuch Frequency dans la Gazette.",
 loft:"Les découvertes de Blacklace et les rendez-vous de BNN24, à emporter avec vous.",
 boutiques:"Une promenade, un souvenir, les prochains rendez-vous : retrouvez-les dans la Gazette.",
 "salon-the":"À feuilleter entre deux tasses : les découvertes de l’île et ses rendez-vous.",
 birdy:"Les haltes, les paysages et les curiosités de l’île à retrouver dans la Gazette.",
 pepin:"Les curiosités de Rotas et les prochains rendez-vous à retrouver dans la Gazette."
});
export function createNewsletterInvitation(source,base=new URL("./",import.meta.url),doc=document){
 if(!Object.prototype.hasOwnProperty.call(newsletterInvitations,source))throw Error("unknown-newsletter-source");
 const a=doc.createElement("a");const url=new URL("./",base);url.searchParams.set("from",source);
 a.href=url.href;a.textContent=newsletterInvitations[source];a.className="blacklace-newsletter-invite";return a;
}
