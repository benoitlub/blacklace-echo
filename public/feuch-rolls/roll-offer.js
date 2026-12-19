import { claimPepinRoll, PEPIN_ROLL_KEY, readBag } from '../collection-session.js?v=pepin-roll-2';

export function mountRollOffer(document, getStorage = () => document.defaultView.localStorage) {
  const button = document.getElementById('claim-roll');
  const status = document.getElementById('roll-status');
  const link = document.getElementById('roll-bag-link');
  if (!button || !status || !link) return;
  const receipt = added => {
    button.textContent = 'Déjà dans le sac';
    button.disabled = true;
    status.textContent = added ? 'Feuch Roll de Pépin ajouté à ton sac. Active-le pour animer le décor.' :
      'Le Feuch Roll de Pépin est déjà dans ton sac.';
    link.hidden = document.defaultView.parent !== document.defaultView;
  };
  try { if (readBag(getStorage())[PEPIN_ROLL_KEY]?.kind === 'feuch-roll') receipt(false); } catch {}
  button.addEventListener('click', () => {
    let result;
    try { result = claimPepinRoll(getStorage()); } catch {}
    if (result?.ok) receipt(result.added);
    else status.textContent = 'Ton navigateur ne peut pas enregistrer le sac. Aucun objet ajouté.';
  });
}
