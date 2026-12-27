/** Authored social context, not an event, investigation result, or opinion of any particular resident. */
export const ROTAS_HOUSING_TOPIC = {
  id: "civic.rotas.short-term-rentals",
  status: "ongoing-topic" as const,
  source: "https://github.com/benoitlub/blacklace-echo/issues/217#issuecomment-8074602046",
  fact: "À Rotas, les locations touristiques de courte durée (type Airbnb) font débat. Selon le canon de Benoît, le maire Révennes gère ces hébergements, avec sa fille Marie-Jeanne comme relais d'accueil.",
  perspectives: [
    "Des habitants souhaitent préserver l'accès au logement et les anciennes maisons ternaires.",
    "D'autres habitants apprécient les revenus des locations et de l'accueil de voyageurs.",
    "Il existe des positions intermédiaires : accueil des visiteurs, logement à l'année, équilibre du village.",
  ],
  openQuestions: ["Comment concilier les besoins des habitants et l'accueil des voyageurs ?", "Quelles mesures le maire Révennes pourrait-il envisager ?"],
  limits: "Aucun vote, événement, décision municipale, prix, nombre de locations, avis d'un personnage, nouvelle réservation ou disponibilité n'est attesté. Ne rien présenter comme déjà arrivé.",
} as const;

const civicPlaces = new Set(["rotas", "port", "max", "feuch-rolls", "tea-interior", "eye-interior"]);
export function civicTopicsForPlace(place: string | null | undefined) {
  return place && civicPlaces.has(place) ? [ROTAS_HOUSING_TOPIC] : [];
}
const visitorLabels: Readonly<Record<string, string>> = {
  "Rotas": "rotas",
  "Port de Porsa Rotas": "port",
  "Max Liberty": "max",
  "Feuch Rolls, rue des boutiques à Rotas": "feuch-rolls",
  "Salon de thé de Rotas": "tea-interior",
  "Maison de l’Œil": "eye-interior",
};
export function civicTopicsForVisitorLocation(label: string | null) {
  const place = label && Object.prototype.hasOwnProperty.call(visitorLabels, label) ? visitorLabels[label] : null;
  return civicTopicsForPlace(place);
}
export const CIVIC_DIALOGUE_GUIDANCE = "Le contexte social décrit un sujet ouvert, pas un souvenir ni une actualité vérifiée. S'il est pertinent pour la rencontre ou la question, laisse chacun parler dans sa propre voix, exprimer un intérêt, un doute, une nuance ou ne pas en parler. Évite la météo de remplissage lorsqu'un thème concret s'y prête. Ne force pas le sujet dans chaque échange. N'attribue aucune opinion établie, aucun fait chiffré, ni décision municipale non attestée.";
