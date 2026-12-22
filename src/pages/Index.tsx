import { useEffect, useRef, useState, FormEvent } from "react";
import { Link } from "react-router-dom";
import { Anchor, Beer, Triangle, Hexagon, Eye, Radio } from "lucide-react";
import { BackgroundLayers, glitch } from "@/blacklace/Layers";
import { zones, scriptedLines, videoSources, ZoneKey, appLinks, feuchInstitutePath } from "@/blacklace/data";
import { characterInterventions } from "@/blacklace/character-interventions";
import { describeWorldEntry, parsePublicFeed } from "@/blacklace/sherlock-feed";

type ChatItem = { name: string; text: string; origin?: "archive" | "visitor" | "system" | "world" };
type Phase = "phase-signal" | "phase-feuch" | "phase-reboot";
type Phase2 = Phase | "phase-sator";

const AMBIENCE_ENDPOINT = "https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience";
const phaseButtons: { phase: Phase2; label: string }[] = [
  { phase: "phase-signal", label: "SIGNAL" },
  { phase: "phase-feuch", label: "FEUCH" },
  { phase: "phase-reboot", label: "REBOOT" },
  { phase: "phase-sator", label: "SATOR" },
];

const zoneCards: { key: ZoneKey; icon: JSX.Element; subtitle: string }[] = [
  { key: "port", icon: <Anchor size={18} />, subtitle: "Arriver par Porsa Rotas." },
  { key: "max", icon: <Beer size={18} />, subtitle: "Le bar garde les lumières." },
  { key: "sator", icon: <Triangle size={18} />, subtitle: "Marty parle aux pierres." },
  { key: "ludmila", icon: <Eye size={18} />, subtitle: "Perceptions altérées." },
  { key: "institute", icon: <Hexagon size={18} />, subtitle: "Prototypes et inventions." },
  { key: "network", icon: <Radio size={18} />, subtitle: "BNN24, Moscomiul Break." },
];

const youtubeEmbed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&rel=0&controls=0&modestbranding=1`;

const statusClass = (status: string) => status.toLowerCase().replace(/\s+/g, "-");

const Index = () => {
  const [phase, setPhase] = useState<Phase2>("phase-signal");
  const [chat, setChat] = useState<ChatItem[]>([{ name: "SYSTEM", text: "Connexion au signal Blacklace..." }]);
  const [signalHealth, setSignalHealth] = useState(97);
  const [videoIdx, setVideoIdx] = useState(0);
  const [zoneOpen, setZoneOpen] = useState<ZoneKey | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [signalLost, setSignalLost] = useState(false);
  const [worldFeedStatus, setWorldFeedStatus] = useState<"off" | "connecting" | "connected" | "unavailable">("off");
  const seenWorldEvents = useRef(new Set<string>());

  const chatRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentSource = videoSources[videoIdx % videoSources.length];
  const isLocalSource = currentSource.type === "local";

  useEffect(() => {
    let active = true;
    const sync = async () => {
      try {
        const response = await fetch(AMBIENCE_ENDPOINT, { cache: "no-store" });
        if (!response.ok) return;
        const value = await response.json();
        if (active && phaseButtons.some(item => item.phase === value?.phase)) setPhase(value.scope==='local'?'phase-signal':value.phase);
      } catch { /* preserve last known phase while server is unreachable */ }
    };
    void sync();
    const interval = window.setInterval(() => void sync(), 10000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    document.body.classList.remove("phase-signal", "phase-feuch", "phase-reboot", "phase-sator");
    document.body.classList.add(phase);
  }, [phase]);

  useEffect(() => {
    const id = setInterval(() => {
      const [name, text] = scriptedLines[Math.floor(Math.random() * scriptedLines.length)];
      setChat((c) => [...c.slice(-40), { name, text, origin: "archive" }]);
    }, 7000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const endpoint = import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL;
    if (!endpoint) return;
    let active = true;
    const controller = new AbortController();
    setWorldFeedStatus("connecting");
    async function refresh() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, credentials: "omit", cache: "no-store" });
        if (!response.ok) throw new Error("Feed unavailable");
        const entries = parsePublicFeed(await response.json());
        if (!active) return;
        const unseen = entries.filter(entry => {
          const key = `${entry.cycle}:${entry.id}`;
          if (seenWorldEvents.current.has(key)) return false;
          seenWorldEvents.current.add(key);
          return true;
        });
        if (unseen.length) setChat(c => [...c, ...unseen.map(entry => ({ ...describeWorldEntry(entry), origin: "world" as const }))].slice(-60));
        setWorldFeedStatus("connected");
      } catch {
        if (active) setWorldFeedStatus("unavailable");
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => { active = false; controller.abort(); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [chat]);

  useEffect(() => {
    const id = setInterval(() => {
      setVideoIdx((i) => (i + 1) % videoSources.length);
      setChat((c) => [...c, { name: "SYSTEM", text: "Le signal vidéo vient de glisser." }]);
      glitch();
    }, 32000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setSignalLost(false);
    setSignalHealth(92 + Math.floor(Math.random() * 7));

    if (!isLocalSource) return;

    const v = videoRef.current;
    if (!v) return;

    v.load();
    v.play().catch(() => {
      // Autoplay can be blocked briefly; keep the cockpit alive instead of killing the signal.
    });
  }, [videoIdx, isLocalSource]);

  function skipBrokenSignal() {
    setSignalLost(true);
    setChat((c) => [...c, { name: "SYSTEM", text: "Signal instable : bascule vers la source suivante." }]);
    window.setTimeout(() => {
      setSignalLost(false);
      setVideoIdx((i) => (i + 1) % videoSources.length);
      glitch();
    }, 900);
  }

  function requestLockedPhase(label: string) {
    setChat((c) => [...c, { name: "ALOISIA", text: `${label} est une phase pilotée par Aloisia. Ouvre son interface pour la modifier.` }]);
    glitch();
  }

  function handleChange(p: Phase2) {
    setPhase(p);
    setChat((c) => [...c, { name: "ALOISIA", text: `Phase ${p.replace("phase-", "").toUpperCase()} activée depuis le noyau.` }]);
    glitch();
  }

  function openZone(k: ZoneKey) {
    setZoneOpen(k);
    setChat((c) => [...c.slice(-40), { name: "SYSTEM", text: "Accès demandé : " + zones[k].title + ".", origin: "system" }, ...characterInterventions[k].map(line => ({ ...line, origin: "archive" as const }))]);
    glitch();
  }

  function submitChat(e: FormEvent) {
    e.preventDefault();
    const v = chatInput.trim();
    if (!v) return;
    setChat((c) => [...c.slice(-40), { name: "VISITEUR", text: v, origin: "visitor" }]);
    setChatInput("");
    setChat((c) => [...c.slice(-40), { name: "SYSTEM", text: "Message affiché localement. Les réponses interactives des personnages ne sont pas encore connectées.", origin: "system" }]);
    glitch();
  }

  const zone = zoneOpen ? zones[zoneOpen] : null;

  return (
    <>
      <BackgroundLayers />
      <main className="bl-home">
        <header className="bl-topbar">
          <a className="bl-brand" href="#top">
            <span className="bl-brand-eye">◉</span>
            <span>BLACKLACE</span>
          </a>
          <nav className="bl-nav">
            {phaseButtons.map((b) => (
              <button
                key={b.phase}
                className={"bl-pill bl-phase-locked" + (phase === b.phase ? " bl-pill-active" : "")}
                onClick={() => requestLockedPhase(b.label)}
                type="button"
                title="Phase pilotée depuis Aloisia"
              >
                {b.label}
              </button>
            ))}
            <Link className="bl-pill" to="/map">HOLO MAP</Link>
            <Link className="bl-pill" to="/aloisia">ALOISIA</Link>
            <span className="bl-pill bl-status">LIVE</span>
          </nav>
        </header>

        <div className="bl-stage-row">
          <div className="bl-card bl-floating-video">
            <div className="bl-card-head">
              <span>NATASHA // ROTAS SIGNAL</span>
              <span>SIGNAL {signalHealth}%</span>
            </div>
            <div className="bl-video-frame" id="liveScreen">
              <video
                ref={videoRef}
                key={isLocalSource ? currentSource.src : "local-standby"}
                className="bl-media"
                autoPlay
                muted
                playsInline
                loop
                onError={skipBrokenSignal}
                style={{ display: isLocalSource ? "block" : "none" }}
              >
                {isLocalSource && <source src={currentSource.src} />}
              </video>

              <iframe
                key={!isLocalSource ? currentSource.id : "youtube-standby"}
                className="bl-media"
                src={!isLocalSource ? youtubeEmbed(currentSource.id) : ""}
                title="Blacklace Signal"
                allow="autoplay; fullscreen"
                allowFullScreen
                style={{ display: !isLocalSource ? "block" : "none" }}
              />

              <div className="live-screen-glow" />
              <div className="live-screen-grid" />

              {signalLost && (
                <div className="bl-waiting">
                  <Radio size={28} />
                  <span>SIGNAL LOST</span>
                  <small style={{ opacity: 0.6, letterSpacing: ".1em" }}>
                    bascule vers la source suivante
                  </small>
                </div>
              )}

              <div className="bl-video-label">
                <span>{currentSource.label}</span>
                <span>SYNC {signalHealth}%</span>
              </div>
            </div>
          </div>

          <aside className="bl-card bl-signal-console">
            <div className="bl-card-head">
              <span>ISLAND CHAT</span>
              <span>{worldFeedStatus === "connected" ? "SHERLOCK · ÉVÉNEMENTS CONNECTÉS" : worldFeedStatus === "connecting" ? "SHERLOCK · CONNEXION…" : worldFeedStatus === "unavailable" ? "SHERLOCK · INDISPONIBLE" : "ARCHIVES // INTERACTIONS EN PRÉPARATION"}</span>
            </div>
            <div className="bl-log-list" ref={chatRef}>
              {chat.map((l, i) => (
                <div className="bl-log" key={i}>
                  <strong>{l.name}{l.origin === "archive" ? " · ARCHIVE" : l.origin === "visitor" ? " · LOCAL" : l.origin === "world" ? " · ÉVÉNEMENT SHERLOCK" : ""}</strong>
                  <span>{l.text}</span>
                </div>
              ))}
            </div>
            <form className="bl-mini-form" onSubmit={submitChat}>
              <textarea
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Écris au signal (affichage local)..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submitChat(e as unknown as FormEvent);
                  }
                }}
              />
              <button type="submit" aria-label="Envoyer">↵</button>
            </form>
          </aside>
        </div>

        <section className="bl-hero">
          <div className="bl-hero-copy">
            <p className="bl-kicker">UNE ÎLE OUBLIÉE QUELQUE PART SUR LE WEB</p>
            <h1>
              Natasha est en direct.
              <br />
              La brume répond.
            </h1>
            <p className="bl-lead">
              Blacklace Island n'explique pas tout. Elle ouvre des chemins, laisse passer des voix,
              puis change légèrement quand personne ne regarde.
            </p>
            <div className="bl-cta-row">
              <a className="bl-cta" href={`${import.meta.env.BASE_URL}port/`}>
                Traverser la brume
              </a>
              <a className="bl-cta ghost" href={`${import.meta.env.BASE_URL}rotas/`}>Place de Rotas</a>
              <a className="bl-cta ghost" href={feuchInstitutePath}>Feuch Institute</a>
            </div>
          </div>
        </section>

        <div className="bl-side-status">
          <span>● {phase.replace("phase-", "").toUpperCase()} ACTIVE</span>
          <span>◉ Aloisia en veille</span>
          <span>◯ Pro.Hibited Network</span>
        </div>

        <section className="bl-access">
          <p className="bl-section-title">ACCÈS AUX ZONES</p>
          <div className="bl-card-grid">
            {zoneCards.map(({ key, icon, subtitle }) => {
              const z = zones[key];
              return (
                <button className="bl-node" key={key} onClick={() => openZone(key)}>
                  <span className="bl-icon">{icon}</span>
                  <strong>{z.title}</strong>
                  <small>{subtitle}</small>
                  <span className={`bl-zone-status bl-zone-status--${statusClass(z.status)}`}>{z.status}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="bl-access">
          <p className="bl-section-title">MODULES CONNECTÉS</p>
          <div className="bl-card-grid">
            <a className="bl-node" href={appLinks.blacklaceDice} target="_blank" rel="noreferrer">
              <span className="bl-icon">🎲</span>
              <strong>Blacklace Dice</strong>
              <small>Missions anti-procrastination.</small>
            </a>
            <a className="bl-node" href={appLinks.feebeletteReboot} target="_blank" rel="noreferrer">
              <span className="bl-icon">🧚</span>
              <strong>Fée Belette Reboot</strong>
              <small>Micro-séances de son et de lumière douce.</small>
            </a>
            <a className="bl-node" href={appLinks.creatureSync} target="_blank" rel="noreferrer">
              <span className="bl-icon">🐾</span>
              <strong>Creature-Sync</strong>
              <small>Traducteur animalier instable.</small>
            </a>
            <a className="bl-node" href={appLinks.spectrl} target="_blank" rel="noreferrer">
              <span className="bl-icon">👻</span>
              <strong>SpecTRL</strong>
              <small>Signaux fantômes & SLS.</small>
            </a>
          </div>
        </section>

        <div className="bl-map-access">
          <a className="bl-map-button" href={`${import.meta.env.BASE_URL}port/`}>ENTRER SUR BLACKLACE ISLAND →</a>
        </div>
      </main>

      {zone && (
        <div className="bl-modal" role="dialog" aria-modal="true">
          <div className="bl-modal-backdrop" onClick={() => setZoneOpen(null)} />
          <div className="bl-modal-panel">
            <button className="bl-modal-close" onClick={() => setZoneOpen(null)} aria-label="Fermer">×</button>
            <p className="bl-modal-kicker">{zone.kicker}</p>
            <h2>{zone.title}</h2>
            <span className={`bl-zone-status bl-modal-status bl-zone-status--${statusClass(zone.status)}`}>{zone.status}</span>
            <p className="bl-modal-text">{zone.text}</p>
            <div className="bl-modal-fragment">{zone.fragment}</div>
            <div className={"bl-modal-actions" + (zone.mood ? " bl-modal-actions--" + zone.mood : "")}>
              {zoneOpen === "institute" && (
                <a className="bl-modal-action is-primary" href={feuchInstitutePath}>
                  Entrer dans le hall
                  <em className="bl-modal-action-hint">Visite immersive du Feuch Institute</em>
                </a>
              )}
              {(zone.actions ?? []).map((a, i) => {
                const cls = "bl-modal-action " + (a.intent === "ghost" ? "is-ghost" : a.intent === "warn" ? "is-warn" : "is-primary");
                const onClick = () => {
                  if (a.phase) handleChange(a.phase);
                  if (a.signal) setChat((c) => [...c, { name: "SYSTEM", text: a.signal! }]);
                  glitch();
                };
                if (a.href) {
                  return (
                    <a key={i} className={cls} href={a.href} target="_blank" rel="noreferrer" onClick={onClick} title={a.hint}>
                      {a.label}
                      {a.hint && <em className="bl-modal-action-hint">{a.hint}</em>}
                    </a>
                  );
                }
                return (
                  <button key={i} className={cls} type="button" onClick={onClick} title={a.hint}>
                    {a.label}
                    {a.hint && <em className="bl-modal-action-hint">{a.hint}</em>}
                  </button>
                );
              })}
              <button className="bl-modal-action is-ghost" type="button" onClick={() => { glitch(); setChat((c) => [...c, { name: "SYSTEM", text: "Signal marqué : " + zone.title }]); }}>
                Marquer le signal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Index;
