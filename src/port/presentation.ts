/** Launch the same projected walking engine used by the coastal promenade.
 * The modal is voluntary; it does not enter the island or change the port route. */
export function mountPortPresentation(doc: Document, base: URL, reducedMotion: MediaQueryList) {
  type Controller = { begin(button: HTMLButtonElement): void };
  let controller: Controller | undefined, pending: Promise<Controller> | undefined;
  const dialog = doc.querySelector<HTMLDialogElement>('#port-presentation')!;
  const status = doc.querySelector<HTMLElement>('#port-presentation-status')!;
  const close = doc.querySelector<HTMLButtonElement>('#port-presentation-close')!;
  for (const button of doc.querySelectorAll<HTMLButtonElement>('[data-port-presentation-open]')) {
    button.addEventListener('click', async () => {
      if (dialog.open || button.disabled) return;
      button.disabled = true;
      try {
        pending ??= import(/* @vite-ignore */ new URL('port-tour.js?v=marche-guidee-1', base).href)
          .then(module => module.mountPortTour(doc, reducedMotion) as Controller);
        controller ??= await pending;
        controller.begin(button);
      } catch {
        pending = undefined;
        status.hidden = false;
        status.textContent = 'La marche guidée ne peut pas se charger. Tu peux revenir au port et réessayer.';
        dialog.showModal();
        close.focus();
        close.addEventListener('click', () => { if (!controller) { dialog.close(); button.focus(); } }, { once: true });
      } finally {
        button.disabled = false;
      }
    });
  }
}
