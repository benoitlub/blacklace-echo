import { afterEach, describe, expect, it } from 'vitest';
import { BAG_KEY, createCollectionSession, PEPIN_ROLL_KEY } from '../../public/collection-session.js';
import { mountRollOffer } from '../../public/feuch-rolls/roll-offer.js';

function setup() {
  document.body.innerHTML = '<button id="claim-roll">Prendre un Feuch Roll gratuit</button><p id="roll-status"></p><a id="roll-bag-link" hidden></a>';
  return { button: document.querySelector<HTMLButtonElement>('#claim-roll')!, status: document.querySelector('#roll-status')! };
}
afterEach(() => localStorage.clear());

describe('Pépin — offre du comptoir', () => {
  it('lets a visitor add a single optical item to the existing shared bag and recover it after reloading', () => {
    localStorage.setItem(BAG_KEY, JSON.stringify({ pierre: { name: 'Prisme', kind: 'crystal' } }));
    const first = setup();
    mountRollOffer(document);
    const bag = createCollectionSession({ storage: localStorage });
    expect(bag.bag()[PEPIN_ROLL_KEY]).toBeUndefined();
    first.button.click();
    expect(first.status.textContent).toContain('ajouté');
    expect(first.button.disabled).toBe(true);
    first.button.click();
    expect(Object.keys(bag.bag()).sort()).toEqual([PEPIN_ROLL_KEY, 'pierre']);
    const second = setup();
    mountRollOffer(document);
    expect(second.button.disabled).toBe(true);
    expect(bag.use(PEPIN_ROLL_KEY).profile).toBe('roll');
    expect(bag.snapshot().profiles).toEqual(['roll']);
    expect(bag.snapshot().remaining).toBeGreaterThan(259000);
  });

  it('does not confirm acquisition when storage is denied', () => {
    const { button, status } = setup();
    mountRollOffer(document, () => { throw Error('denied'); });
    button.click();
    expect(status.textContent).toContain('Aucun objet ajouté');
    expect(button.disabled).toBe(false);
  });
});
