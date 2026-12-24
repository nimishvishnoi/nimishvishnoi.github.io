import { getApps, getApp, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getFirebaseConfig, isFirebaseConfigured } from './firebaseConfig';
import { getRecaptchaSiteKey } from './recaptcha';

let appCheckInitialized = false;

export function getFirebaseApp() {
  const firebaseConfig = getFirebaseConfig();
  if (!isFirebaseConfigured(firebaseConfig)) {
    throw new Error('Firebase is not configured.');
  }

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const recaptchaSiteKey = getRecaptchaSiteKey();

  if (recaptchaSiteKey && !appCheckInitialized) {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckInitialized = true;
  }

  return app;
}
