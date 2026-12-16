import { appCheckSiteKey, firebaseConfig } from './firebase-config.js';

export async function createFirebaseRecruitSender() {
  const { apiKey, projectId, appId } = firebaseConfig;
  if (!apiKey || !projectId || !appId || !appCheckSiteKey) return null;

  const [{ initializeApp }, { initializeAppCheck, ReCaptchaEnterpriseProvider }, firestore] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
  const { addDoc, collection, getFirestore, serverTimestamp } = firestore;
  const applications = collection(getFirestore(app), 'applications');

  return async ({ name, email, role, availability, intro, consent }) => {
    const receipt = await addDoc(applications, {
      name: name.trim(),
      email: email.trim(),
      role,
      availability: availability.trim(),
      intro: intro.trim(),
      consent: consent === 'yes',
      receivedAt: serverTimestamp(),
    });
    return { id: receipt.id };
  };
}
