// Only known public routes and fixed event names are sent. Never read form data.
const root = '/oss-tools/';
const routes = ['','csv/','ime/', ...['csv-encoding','ime-enter','emoji-backspace',
  'streaming-markdown','sse-chunks','korean-search'].map(x => 'guides/' + x + '/')];
const route = location.pathname.replace(/index\.html$/, '').slice(root.length);
const id = 'G-Z29YP6NYQF';
const key = 'dev-input-lab.analytics.v1';
const canMeasure = location.hostname === 'idiotlabs.github.io' &&
  location.pathname.startsWith(root) && routes.includes(route) &&
  !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
let enabled = false;
function tag() { window.dataLayer.push(arguments); }
function event(name) {
  if (enabled) tag('event', name, {send_to: id});
}
function start() {
  if (!canMeasure || enabled) return;
  enabled = true;
  window['ga-disable-' + id] = false;
  window.dataLayer = window.dataLayer || [];
  tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',
    ad_user_data:'denied',ad_personalization:'denied'});
  tag('js',new Date());
  let ref = '';
  try {
    const u = new URL(document.referrer);
    if (u.protocol === 'https:' || u.protocol === 'http:') ref = u.origin + '/';
  } catch { /* direct */ }
  tag('config', id, {page_location: location.origin + root + route,
    page_referrer:ref, page_title:document.title, allow_google_signals:false,
    allow_ad_personalization_signals:false, cookie_domain:'none',cookie_path:root,
    cookie_prefix:'dil',cookie_expires:60*60*24*90,send_page_view:false});
  event('page_view');
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);
}
const panel = document.createElement('aside');
panel.className = 'privacy-choice';
panel.setAttribute('aria-label','Analytics preference');
panel.innerHTML = '<p>Allow Google Analytics cookies to measure visits, downloads and package links? We exclude typed text, recordings and file contents. <a href="https://policies.google.com/privacy">Google privacy</a></p><button type="button">Allow</button><button type="button">Decline</button>';
const settings = document.createElement('button');
settings.type = 'button';
settings.className = 'privacy-link';
settings.textContent = 'Analytics settings';
document.querySelector('.foot').append(settings);
document.body.append(panel);
let choice;
try { choice = localStorage.getItem(key); } catch { /* storage denied */ }
panel.hidden = !canMeasure || ['yes','no'].includes(choice);
if (choice === 'yes') start();
settings.onclick = () => {
  if (!canMeasure) {
    panel.textContent = 'Analytics is off for this browser or site.';
    panel.hidden = !panel.hidden;
    return;
  }
  panel.hidden = !panel.hidden;
};
function choose(value) {
  try { localStorage.setItem(key,value); } catch { /* page only */ }
  panel.hidden = true;
  if (value === 'yes') return start();
  window['ga-disable-' + id] = true;
  enabled = false;
  for (const pair of document.cookie.split(';')) {
    const name = pair.trim().split('=')[0];
    if (/^dil_ga(?:_|$)/.test(name)) document.cookie = name+'=;Path='+root+';Max-Age=0;Secure';
  }
}
const [yes,no] = panel.querySelectorAll('button');
yes.onclick = () => choose('yes');
no.onclick = () => choose('no');
window.addEventListener('storage', e => {
  if ((e.key === key || e.key === null) && e.newValue !== 'yes') {
    window['ga-disable-' + id] = true;
    enabled = false;
  }
});
document.addEventListener('install-copied', () => event('install_copy'));
document.addEventListener('click', e => {
  if (!enabled) return;
  if (e.target.closest('#download:enabled')) return event('ime_export');
  const a = e.target.closest('a[href]');
  if (!a) return;
  if (a.hostname === 'github.com') event('github_click');
  else if (['www.npmjs.com','pypi.org','pub.dev'].includes(a.hostname)) event('registry_click');
  else if (a.hasAttribute('download') && a.origin === location.origin) {
    if (a.pathname.endsWith('.csv')) event('csv_download');
    else if (a.pathname.endsWith('.json')) event('expected_download');
    else event('guide_download');
  }
});
