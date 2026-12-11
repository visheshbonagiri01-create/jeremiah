self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){d={title:'Jeremiah',body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'Jeremiah',{body:d.body||'',tag:d.tag,icon:'icon-180.png',badge:'icon-180.png'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>cs.length?cs[0].focus():self.clients.openWindow('./')))});
