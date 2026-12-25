const CACHE="anous-shell-v2";
const shell=["./","./index.html","./style.css?v=2","./app.js?v=2","./manifest.webmanifest","./icon.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("anous-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=="GET"||u.origin!==self.location.origin||!u.pathname.startsWith(new URL("./",self.location.href).pathname))return;
 if(event.request.mode==="navigate"){
  event.respondWith(fetch(event.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put("./",copy))}return r}).catch(()=>caches.match("./")));return;
 }
 if(shell.some(x=>new URL(x,self.location.href).href===u.href))event.respondWith(caches.match(event.request).then(c=>c||fetch(event.request)));
});
self.addEventListener("push",event=> {
 let data={};try{data=event.data?.json()||{}}catch{}
 const test=data.kind==="test",calendar=data.kind==="calendar",id=typeof data.id==="string"&&/^[0-9a-f-]{36}$/i.test(data.id)?data.id:"event";
 const body=test?"¡Tus avisos funcionan!":calendar?"Tenéis un evento próximo en vuestro calendario.":"Tu pareja ha completado el cuestionario de hoy.";
 event.waitUntil(self.registration.showNotification("À nous",{body,icon:"./icon.png",tag:test?"an-test":calendar?"an-calendar-"+id:"entredos-checkin",data:{tab:calendar?"calendar":"today"}}));
});
self.addEventListener("notificationclick",event=>{event.notification.close();const tab=event.notification.data?.tab==="calendar"?"calendar":"today";event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{const target=list.find(w=>w.url.startsWith(new URL("./",self.location.href).href));if(target){target.postMessage({tab});return target.focus()}return clients.openWindow("./#"+tab)}))});
