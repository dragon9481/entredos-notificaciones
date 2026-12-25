const CACHE="anous-shell-v3";
const shell=["./","./index.html","./style.css?v=3","./app.js?v=3","./manifest.webmanifest","./icon.png"];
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
function calendarInfo(data){
 const start=new Date(data.starts_at),end=new Date(data.ends_at),offset=Number(data.offset_minutes);
 const label=({0:"Ahora",5:"En 5 minutos",15:"En 15 minutos",30:"En 30 minutos",60:"En 1 hora",120:"En 2 horas",1440:"1 día antes",10080:"1 semana antes"})[offset]||"Recordatorio";
 const dateFmt=new Intl.DateTimeFormat("es-ES",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const timeFmt=new Intl.DateTimeFormat("es-ES",{hour:"2-digit",minute:"2-digit"});
 const allDayDate=/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(data.day||"")?new Date(data.day+"T12:00:00"):start;
 let when="";
 if(data.all_day&&Number.isFinite(+allDayDate))when=dateFmt.format(allDayDate)+" · Todo el día";
 else if(Number.isFinite(+start)){when=dateFmt.format(start)+" · "+timeFmt.format(start);if(Number.isFinite(+end))when+="–"+(start.toDateString()===end.toDateString()?"":dateFmt.format(end)+" ")+timeFmt.format(end)}
 return {title:typeof data.title==="string"&&data.title.trim()?data.title.slice(0,120):"Evento de À nous",body:when?label+" · "+when:"Tenéis un evento próximo en vuestro calendario.",offset};
}
self.addEventListener("push",event=> {
 let data={};try{data=event.data?.json()||{}}catch{}
 const test=data.kind==="test",calendar=data.kind==="calendar",id=typeof data.id==="string"&&/^[0-9a-f-]{36}$/i.test(data.id)?data.id:"event";
 const info=calendar?calendarInfo(data):null;
 const body=test?"¡Tus avisos funcionan!":calendar?info.body:"Tu pareja ha completado el cuestionario de hoy.";
 event.waitUntil(self.registration.showNotification(calendar?info.title:"À nous",{body,icon:"./icon.png",tag:test?"an-test":calendar?"an-calendar-"+id+"-"+info.offset:"entredos-checkin",data:{tab:calendar?"calendar":"today"}}));
});
self.addEventListener("notificationclick",event=>{event.notification.close();const tab=event.notification.data?.tab==="calendar"?"calendar":"today";event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{const target=list.find(w=>w.url.startsWith(new URL("./",self.location.href).href));if(target){target.postMessage({tab});return target.focus()}return clients.openWindow("./#"+tab)}))});
