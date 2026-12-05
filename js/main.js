/* Start der App: wird als letzte Datei geladen, wenn alle Fächer angemeldet sind. */
go('home');

/* Offline-Betrieb und Installation (nur über https oder localhost) */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
