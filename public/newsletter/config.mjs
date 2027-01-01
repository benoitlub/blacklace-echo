/** Public registration still requires the live Publisher status and matching consent version. No secrets here. */
export const gazetteConfig = Object.freeze({
  // Registration and existing subscriber actions are independently controlled.
  emailEnabled: true,
  tokenActionsEnabled: true,
  endpoint: "https://blacklace-publisher-worker.benoitlubert.workers.dev/api/blacklace-newsletter"
});
