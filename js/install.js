// Safari on the iPad and iPhone has no install button a page can trigger: the
// person has to use Share → Add to Home Screen. This decides when to show how.

// iPads ask for the desktop site, so they say "Macintosh"; the touch screen gives them away.
const isAppleTouchDevice = ({ userAgent, maxTouchPoints }) =>
  /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

export function shouldOfferInstall(env) {
  return !env.standalone && isAppleTouchDevice(env);
}

export function currentEnvironment() {
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
  };
}
