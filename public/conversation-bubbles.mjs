/** Reusable, text-only conversation overlay. Host owns transport and authorization. */
export function validTurns(turns, place) {
  if (!Array.isArray(turns)) return [];
  const seen = new Set();
  return turns.filter(t => {
    if (!t || typeof t.id !== 'string' || !t.id || seen.has(t.id) ||
        typeof t.place !== 'string' || t.place !== place ||
        typeof t.speaker !== 'string' || !t.speaker.trim() ||
        typeof t.text !== 'string' || !t.text.trim() || t.text.length > 2000) return false;
    seen.add(t.id);
    return true;
  });
}

export function mountConversationBubbles(root, {place, onReply = () => {}, duration = 8000} = {}) {
  if (!root || typeof place !== 'string') throw new TypeError('root and place required');
  const doc = root.ownerDocument;
  const make = (tag, cls, text) => {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const host = make('section', 'bl-bubbles');
  host.setAttribute('aria-label', 'Conversation du lieu');
  const bubble = make('div', 'bl-bubble');
  bubble.setAttribute('role', 'status');
  const speaker = make('strong', 'bl-speaker');
  const line = make('p', 'bl-line bl-inline-line');
  bubble.append(speaker, line);
  bubble.hidden = true;
  const historyButton = make('button', 'bl-history-toggle', 'Échanges');
  historyButton.type = 'button';
  historyButton.hidden = true;
  historyButton.setAttribute('aria-expanded', 'false');
  const history = make('div', 'bl-history');
  history.hidden = true;
  const controls = make('div', 'bl-replies');
  host.append(bubble, historyButton, history, controls);
  root.append(host);
  const seen = new Set(), queue = [], log = [];
  let timer, destroyed = false, busy = false, currentPlace = place;
  function showNext() {
    if (destroyed || busy || !queue.length) return;
    const t = queue.shift();
    busy = true;
    speaker.textContent = t.speaker;
    line.textContent = t.text;
    bubble.hidden = false;
    timer = setTimeout(() => { bubble.hidden = true; busy = false; showNext(); }, Math.max(1000, duration));
  }
  function update(turns) {
    if (destroyed) return;
    for (const t of validTurns(turns, currentPlace)) {
      if (seen.has(t.id)) continue;
      seen.add(t.id); queue.push(t); log.push(t);
      historyButton.hidden = false;
      if (!history.hidden) history.append(make('p', 'bl-history-line', t.speaker + ' · ' + t.text));
    }
    showNext();
  }
  historyButton.addEventListener('click', () => {
    history.hidden = !history.hidden;
    history.replaceChildren();
    if (!history.hidden) for (const t of log) history.append(make('p', 'bl-history-line', t.speaker + ' · ' + t.text));
    historyButton.setAttribute('aria-expanded', String(!history.hidden));
  });
  function invite({id, choices = [], freeText = false} = {}) {
    if (destroyed || typeof id !== 'string' || !id) return;
    controls.replaceChildren();
    controls.classList.toggle('bl-two-options', choices.length === 2 && !freeText);
    const submit = value => {
      clearTimeout(timer); busy = false; bubble.hidden = true; queue.length = 0;
      controls.replaceChildren();
      onReply({ invitationId: id, place: currentPlace, text: value });
    };
    for (const choice of choices.filter(c => typeof c === 'string' && c.trim()).slice(0, 6)) {
      const button = make('button', 'bl-choice', choice);
      button.type = 'button';
      button.addEventListener('click', () => submit(choice), {once:true});
      controls.append(button);
    }
    if (freeText) {
      const form = make('form', 'bl-form');
      const input = make('input', 'bl-input');
      input.placeholder = 'Votre réponse…'; input.maxLength = 1000;
      input.setAttribute('aria-label', 'Votre réponse');
      const send = make('button', 'bl-send', 'Envoyer'); send.type = 'submit';
      form.append(input, send);
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (input.value.trim()) submit(input.value.trim());
      });
      controls.append(form);
    }
  }
  function clearScene() {
    clearTimeout(timer); busy = false; queue.length = 0; log.length = 0; seen.clear();
    bubble.hidden = true; history.hidden = true; historyButton.hidden = true; history.replaceChildren();
    historyButton.setAttribute('aria-expanded', 'false'); controls.replaceChildren();
  }
  return {
    update, invite,
    setPlace(next) { if (typeof next !== 'string' || destroyed) return; clearScene(); currentPlace = next; },
    destroy() { destroyed = true; clearScene(); host.remove(); }
  };
}
