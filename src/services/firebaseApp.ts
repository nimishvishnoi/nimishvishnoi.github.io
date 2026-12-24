import { getApps, getApp, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getFirebaseConfig, isFirebaseConfigured } from './firebaseConfig';
import { getOptionalEnvValue } from '@/utils/env';

let appCheckInitialized = false;

export function getFirebaseApp() {
  const firebaseConfig = getFirebaseConfig();
  if (!isFirebaseConfigured(firebaseConfig)) {
    throw new Error('Firebase is not configured.');
  }

  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  const recaptchaEnterpriseSiteKey = getOptionalEnvValue(
    import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY
  );

  if (recaptchaEnterpriseSiteKey && !appCheckInitialized) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaEnterpriseSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckInitialized = true;
  }

  return app;
}
