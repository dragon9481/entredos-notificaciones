self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("push",event=> {
 let data={};
 try { data=event.data?.json()||{}; } catch {}
 const calendar=data.kind==="calendar";
 const id=typeof data.id==="string"&&/^[0-9a-f-]{36}$/i.test(data.id)?data.id:"event";
 const body=calendar?"Tenéis un evento próximo en vuestro calendario.":"Tu pareja ha completado el cuestionario de hoy.";
 event.waitUntil(self.registration.showNotification("À nous",{body,icon:"./icon.png",tag:calendar?"an-calendar-"+id:"entredos-checkin"}));
});
self.addEventListener("notificationclick",event=> {
 event.notification.close();
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>list.length?list[0].focus():clients.openWindow("./")));
});
