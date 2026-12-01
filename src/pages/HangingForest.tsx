import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "@/styles/hanging-forest.css";

const passages = [
  {
    title: "Sous les racines",
    line: "Assieds-toi sur la passerelle. Écoute ce qui remonte du ravin. Quand tu voudras, je te raconterai pourquoi je parle d’une trinité.",
    action: "Commencer la transe",
  },
  {
    title: "Le Feuch",
    line: "Le Feuch, je le connais. À la Fournaise, c’est à lui que je pense quand la roche vibre. C’est le premier nom que je peux te donner.",
    action: "Écouter la suite",
  },
  {
    title: "La Fée Belette",
    line: "La Fée Belette aussi, je la connais. Quand je pense à elle, je pense à la cascade. Le Feuch et elle, voilà les deux seuls dont je puisse te parler avec certitude.",
    action: "Et le troisième ?",
  },
  {
    title: "La place vide",
    line: "Je soupçonne une présence plus vaste. Les deux autres en feraient peut-être partie, ou peut-être que je fais des liens là où il n’y en a pas. Je n’ai jamais rencontré cette présence. Toi, comment tu entends mon histoire ?",
    action: "",
  },
] as const;

const replies = {
  skeptical: "Tu as peut-être raison. Si je veux que tu me croies, il me faut quelque chose que tu puisses voir aussi.",
  curious: "Alors garde la question en tête. Si un jour on trouve un indice qui ne dépend ni de moi ni de cette transe, on en reparlera.",
};

export default function HangingForest() {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<keyof typeof replies>();
  const fromLoft = useLocation().state?.from === "loft";
  const passage = passages[step];
  const inTrance = step > 0 && !answer;

  function reset() {
    setStep(0);
    setAnswer(undefined);
  }

  return (
    <main className="hanging-forest" data-trance={inTrance} data-step={step}>
      <div className="hanging-forest-backdrop" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}assets/blacklace/foret-suspendue.webp`} alt="" />
        <div className="hanging-forest-vision" />
      </div>
      <header className="hanging-forest-header">
        <Link to={fromLoft ? "/natasha-loft" : "/atlas"}>← {fromLoft ? "Loft de Natasha" : "Atlas"}</Link>
        <h1>Forêt suspendue</h1>
      </header>
      <section className="hanging-forest-dialogue" aria-label="Rencontre avec Slobodane">
        <div aria-live="polite">
          <p className="hanging-forest-speaker">Slobodane</p>
          <h2>{answer ? "Après la transe" : passage.title}</h2>
          <p>{answer ? replies[answer] : passage.line}</p>
        </div>
        <div className="hanging-forest-actions">
          {answer ? <button type="button" onClick={reset}>Recommencer</button> : passage.action ? (
            <button type="button" onClick={() => setStep(step + 1)}>{passage.action}</button>
          ) : <>
            <button type="button" onClick={() => setAnswer("skeptical")}>Complotiste ?</button>
            <button type="button" onClick={() => setAnswer("curious")}>Avant-gardiste ?</button>
          </>}
          {inTrance && <button type="button" className="hanging-forest-secondary" onClick={reset}>Sortir de la transe</button>}
        </div>
      </section>
    </main>
  );
}
