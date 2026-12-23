// Suggests the visitor's language and, only with their consent, loads Google Analytics.
(() => {
  const MEASUREMENT_ID = 'G-WL1T4DKEBZ';
  const page = document.documentElement.dataset.code;
  const consent = document.getElementById('consent');
  const settings = document.getElementById('consent-settings');
  const assets = new URL('.', document.currentScript.src);

  // Private windows can refuse storage. The site still works, it only forgets the choice.
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* forgotten on the next visit */ } };

  const codes = [...document.querySelectorAll('.language-list a')].map((link) => link.dataset.code);
  const RENAMED = { iw: 'he', in: 'id', nb: 'no', nn: 'no', tl: 'fil' };
  function codeFor(tag) {
    const [language, ...rest] = tag.toLowerCase().split('-');
    const base = RENAMED[language] ?? language;
    if (base === 'zh') return !rest.includes('hans') && rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part)) ? 'zh_TW' : 'zh_CN';
    if (base === 'en') return codes.find((code) => code === `en_${rest.at(-1)?.toUpperCase()}`) ?? 'en';
    if (base === 'pt') return rest.length && !rest.includes('br') ? 'pt_PT' : 'pt_BR';
    if (base === 'es') return rest.length && !rest.includes('es') ? 'es_419' : 'es';
    return codes.includes(base) ? base : null;
  }
  const family = (code) => code.startsWith('en') ? 'en' : code;

  /** The code of the page to suggest, or null when this one already suits the visitor. */
  function suggestion() {
    if (location.hash === '#privacidade' || read('bp-language-notice') === 'closed') return null;
    const chosen = read('bp-language');
    const wanted = chosen ? [chosen] : navigator.languages.map(codeFor).filter(Boolean);
    return wanted.length && family(wanted[0]) !== family(page) ? wanted[0] : null;
  }

  async function showLanguageNotice(code) {
    const response = await fetch(new URL('languages.json', assets));
    if (!response.ok) throw new Error(`languages.json: ${response.status}`);
    const { lang, dir, view, close } = (await response.json())[code];
    const notice = document.createElement('div');
    notice.className = 'notice';
    notice.id = 'language-notice';
    Object.assign(notice, { lang, dir });
    notice.setAttribute('role', 'region');
    notice.setAttribute('aria-label', view);
    notice.setAttribute('aria-live', 'polite');
    document.body.append(notice);
    const link = document.createElement('a');
    link.className = 'button';
    link.href = document.querySelector(`.language-list a[data-code="${code}"]`).href;
    link.textContent = view;
    link.addEventListener('click', () => write('bp-language', code));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'link';
    button.textContent = close;
    button.addEventListener('click', () => { write('bp-language-notice', 'closed'); notice.remove(); askConsent(); });
    notice.append(link, button);
  }

  const refusesTracking = Boolean(navigator.globalPrivacyControl);
  let isLoaded = false;
  function gtag() { window.dataLayer.push(arguments); }
  function startAnalytics() {
    if (refusesTracking) return;
    window[`ga-disable-${MEASUREMENT_ID}`] = false;
    if (isLoaded) return;
    isLoaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    gtag('config', MEASUREMENT_ID, { allow_google_signals: false, allow_ad_personalization_signals: false, page_language: page });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.append(script);
  }
  function stopAnalytics() {
    window[`ga-disable-${MEASUREMENT_ID}`] = true;
    for (const [name] of document.cookie.split('; ').map((cookie) => cookie.split('='))) {
      // Google Analytics sets its cookies for the whole host, at the root.
      if (name.startsWith('_ga')) for (const domain of ['', `;domain=${location.hostname}`]) document.cookie = `${name}=;path=/;max-age=0${domain}`;
    }
  }

  function askConsent() {
    if (read('bp-analytics') || refusesTracking) return;
    consent.hidden = false;
  }
  function applyChoice(choice) {
    consent.hidden = true;
    if (choice === 'granted') startAnalytics(); else stopAnalytics();
  }
  let isReopened = false;
  consent.addEventListener('click', ({ target }) => {
    const choice = target.closest('[data-consent]')?.dataset.consent;
    if (!choice) return;
    write('bp-analytics', choice);
    applyChoice(choice);
    if (isReopened) settings.focus();
    isReopened = false;
  });
  // The other open tabs follow the choice made in this one.
  addEventListener('storage', ({ key, newValue }) => { if (key === 'bp-analytics' && newValue) applyChoice(newValue); });
  settings.hidden = refusesTracking;
  settings.addEventListener('click', () => {
    document.getElementById('language-notice')?.remove();
    consent.hidden = false;
    isReopened = true;
    consent.querySelector('button').focus();
  });
  for (const link of document.querySelectorAll('.language-list a')) link.addEventListener('click', () => write('bp-language', link.dataset.code));
  for (const link of document.querySelectorAll('[data-install]')) {
    link.addEventListener('click', () => { if (isLoaded) gtag('event', 'install_click', { page_language: page, placement: link.dataset.install }); });
  }

  if (read('bp-analytics') === 'granted' && !refusesTracking) startAnalytics(); else stopAnalytics();
  const code = suggestion();
  if (code) showLanguageNotice(code).catch((error) => { console.warn('Language notice unavailable.', error); askConsent(); });
  else askConsent();
})();
