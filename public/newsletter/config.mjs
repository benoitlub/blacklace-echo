/** Keep disabled until the dedicated Blacklace mailing channel, consent store and sender have passed live readiness. No secrets here. */
export const gazetteConfig = Object.freeze({
  // Registration and existing subscriber actions are independently controlled.
  emailEnabled: false,
  tokenActionsEnabled: false,
  endpoint: "https://blacklace-publisher-worker.benoitlubert.workers.dev/api/blacklace-newsletter"
});
