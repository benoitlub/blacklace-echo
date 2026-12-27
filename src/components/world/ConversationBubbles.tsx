import { useEffect, useRef, useState } from "react";


export type BubbleTurn = { id: string; place: string; speaker: string; text: string };
export type BubbleInvitation = { id: string; choices?: string[]; freeText?: boolean };
type Reply = { invitationId: string; place: string; text: string };
type Controller = {
  update(turns: BubbleTurn[]): void;
  invite(invitation: BubbleInvitation): void;
  destroy(): void;
};
type BubbleModule = {
  mountConversationBubbles(root: HTMLElement, options: {
    place: string; onReply: (reply: Reply) => void; duration?: number;
  }): Controller;
};

export default function ConversationBubbles({ place, turns, invitation, onReply, passive = false }: {
  place: string; turns: BubbleTurn[]; invitation?: BubbleInvitation;
  onReply?: (reply: Reply) => void; passive?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const control = useRef<Controller | null>(null);
  const callback = useRef(onReply);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  callback.current = onReply;
  useEffect(() => {
    let alive = true;
    setReady(false);
    setFailed(false);
    const url = new URL(import.meta.env.BASE_URL + "conversation-bubbles.mjs?v=overlay-3", location.origin).href;
    void import(/* @vite-ignore */ url).then((module: BubbleModule) => {
      if (!alive || !host.current) return;
      control.current = module.mountConversationBubbles(host.current, {
        place, onReply: reply => callback.current?.(reply), duration: 8000
      });
      setReady(true);
    }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; control.current?.destroy(); control.current = null; };
  }, [place]);
  useEffect(() => { if (ready) control.current?.update(turns); }, [ready, turns]);
  useEffect(() => { if (ready && invitation) control.current?.invite(invitation); }, [ready, invitation]);
  return <><link rel="stylesheet" href={import.meta.env.BASE_URL + "conversation-bubbles.css?v=overlay-3"} /><div className={passive ? "bl-caption-bubbles" : "bl-scene-bubbles"} ref={host}>
    {failed && <p role="status">Les bulles sont momentanément indisponibles.</p>}
  </div></>;
}
