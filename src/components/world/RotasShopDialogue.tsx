import { useState } from "react";

const lines = {
  welcome: {
    reply: "Bienvenue chez Pro.Hibited. Ici, on vend surtout de mauvaises idées avec un très bel emballage. Tu veux voir quoi ?",
    choices: [["Les curiosités", "curios"], ["Les jeux", "games"], ["L’écran de Natasha", "signal"]],
  },
  curios: {
    reply: "Sur l’étagère du haut, il y a une boussole qui pointe vers la dernière chose que tu as perdue. En ce moment, elle indique ma patience.",
    choices: [["Et la vitrine ?", "window"]],
  },
  games: {
    reply: "Le Feuch Dice se joue en trois lancers. Les dés, eux, n’ont jamais signé le règlement.",
    choices: [["C’est risqué ?", "dice"]],
  },
  signal: {
    reply: "La vidéo au mur, c’est Natasha. Elle est enregistrée, alors ne lui pose pas une question au milieu d’une phrase. À moi, tu peux.",
    choices: [["Et toi, tu es qui ?", "counter"]],
  },
  window: {
    reply: "La vitrine ? Elle s’allume quand quelqu’un hésite à entrer. Ça évite de payer un écriteau.",
    choices: [],
  },
  dice: {
    reply: "Seulement pour ton amour-propre. Et pour la table, si tu lances comme Marty.",
    choices: [],
  },
  counter: {
    reply: "La voix du comptoir. Natasha a le droit à un écran ; moi, j’ai le droit de râler.",
    choices: [],
  },
} as const;
type Line = keyof typeof lines;

export default function RotasShopDialogue() {
  const [line, setLine] = useState<Line>("welcome");
  const [open, setOpen] = useState(false);
  return (
    <section className="bl-inline-conversation rv-shop-conversation" aria-labelledby="rv-shop-dialogue-title">
      <div className="rv-shop-conversation-head">
        <h2 id="rv-shop-dialogue-title">Comptoir Pro.Hibited <small>Dialogue scénarisé</small></h2>
        <button type="button" aria-expanded={open} aria-controls="rv-shop-dialogue-body" onClick={() => setOpen(!open)}>
          {open ? "Replier" : "Parler au comptoir"}
        </button>
      </div>
      <div id="rv-shop-dialogue-body" className="rv-shop-conversation-body" hidden={!open}>
        <p aria-live="polite" aria-atomic="true">{lines[line].reply}</p>
        <div className="rv-shop-conversation-choices" aria-label="Sujets du comptoir">
          {lines[line].choices.map(([label, next]) => <button key={next} type="button" onClick={() => setLine(next)}>{label}</button>)}
          {line !== "welcome" && <button type="button" onClick={() => setLine("welcome")}>Autre sujet</button>}
        </div>
      </div>
    </section>
  );
}
