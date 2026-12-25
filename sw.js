self.addEventListener("push",event=> {
 const payload={title:"EntreDos",body:"Tu pareja ha completado el cuestionario de hoy."};
 event.waitUntil(self.registration.showNotification(payload.title,{body:payload.body,icon:"./icon.png",tag:"entredos-checkin"}));
});
self.addEventListener("notificationclick",event=> {
 event.notification.close();
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>list.length?list[0].focus():clients.openWindow("./")));
});
