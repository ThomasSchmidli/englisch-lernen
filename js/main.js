/* Start der App: wird als letzte Datei geladen, wenn alle Fächer angemeldet sind. */
go('home');

/* Um dauerhaften Speicher bitten, damit der Browser den Spielstand nicht aufräumt (Firefox würde nachfragen) */
if(navigator.storage&&navigator.storage.persist&&!/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(()=>{});

/* Offline-Betrieb und Installation (nur über https oder localhost) */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
