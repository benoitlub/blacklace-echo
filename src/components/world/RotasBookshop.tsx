import { useEffect, useRef, type CSSProperties } from "react";

const books = [
  { title:"Chroniques du Feuch", subtitle:"Une fable sur la démesure", label:"SOL-1 · Amazon.fr", id:"B0HVQ38HNN", ink:"#78215c", mark:"◉" },
  { title:"La Grammaire du réel", subtitle:"Dix-huit chapitres, deux sens de lecture", label:"SOL-2 · Amazon.fr", id:"B0HVQ7Z5BB", ink:"#07566b", mark:"△" },
  { title:"Flûte et Re-Flûte !", subtitle:"L’art de provoquer l’imprévu", label:"SOL-3 · Amazon.fr", id:"B0HRVW1KS1", ink:"#9b350e", mark:"✦" },
  { title:"TERRA", subtitle:"Une fable cosmique", label:"Broché · Amazon.fr", id:"B0H4CN5MSH", ink:"#365c48", mark:"◎" },
] as const;

export default function RotasBookshop({onExit}: {onExit:()=>void}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(()=>{ title.current?.focus({preventScroll:true}); },[]);
  return <section className="rv-bookshop" aria-labelledby="rotas-bookshop-title">
    <div className="rv-bookshop-heading">
      <div><p>ROTAS · LES LIVRES DE BENOÎT LUBERT</p><h2 id="rotas-bookshop-title" ref={title} tabIndex={-1}>La librairie</h2></div>
      <button type="button" onClick={onExit}>← La place</button>
    </div>
    <ul className="rv-book-shelf">
      {books.map(book=><li key={book.id}><a href={`https://www.amazon.fr/dp/${book.id}`} target="_blank" rel="noopener noreferrer"
        title={book.subtitle} aria-label={`${book.title} sur Amazon.fr (nouvel onglet)`} style={{"--book-ink":book.ink} as CSSProperties}>
        <span className="rv-book-spine" aria-hidden="true">{book.mark}</span>
        <span><strong>{book.title}</strong><small>{book.label} ↗</small></span>
      </a></li>)}
    </ul>
  </section>;
}
