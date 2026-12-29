const CACHE="anous-shell-v16";
const shell=["./","./index.html","./style.css?v=16","./app.js?v=16","./manifest.webmanifest","./icon.png","./memory-machine.wav?v=16"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("anous-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const u=new URL(event.request.url);
 if(event.request.method!=="GET"||u.origin!==self.location.origin||!u.pathname.startsWith(new URL("./",self.location.href).pathname))return;
 if(event.request.mode==="navigate"){
  event.respondWith(fetch(event.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put("./",copy))}return r}).catch(()=>caches.match("./")));return;
 }
 // Safari requests byte ranges for local audio playback, even when it is cached.
 if(u.href===new URL("./memory-machine.wav?v=16",self.location.href).href){
  event.respondWith((async()=>{
   const saved=await caches.match(new URL("./memory-machine.wav?v=16",self.location.href).href);
   if(!saved)return fetch(event.request);
   const range=event.request.headers.get("Range");if(!range)return saved;
   const bytes=await saved.arrayBuffer(),size=bytes.byteLength,m=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
   const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
   const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
   if(start>=size||start>end)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+size}});
   return new Response(bytes.slice(start,end+1),{status:206,headers:{"Content-Type":"audio/wav","Accept-Ranges":"bytes","Content-Range":`bytes ${start}-${end}/${size}`,"Content-Length":String(end-start+1)}});
  })());return;
 }
 if(shell.some(x=>new URL(x,self.location.href).href===u.href))event.respondWith(caches.match(event.request).then(c=>c||fetch(event.request)));
});
function calendarInfo(data){
 const start=new Date(data.starts_at),end=new Date(data.ends_at),offset=Number(data.offset_minutes);
 const label=({0:"Ahora",5:"En 5 minutos",15:"En 15 minutos",30:"En 30 minutos",60:"En 1 hora",120:"En 2 horas",1440:"1 día antes",10080:"1 semana antes"})[offset]||(offset<0?"Alerta personalizada":"Recordatorio");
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
 const kind=data.kind,id=typeof data.id==="string"&&/^[0-9a-f-]{36}$/i.test(data.id)?data.id:"event";
 let title,body,tab="today",tag;
 if(kind==="calendar"||kind==="new_event"){
  const info=calendarInfo(data);
  title=kind==="new_event"?"Nuevo evento en el calendario":info.title;body=kind==="new_event"?info.title+" · "+info.body.replace(/^Recordatorio · /,""):info.body;
  tab="calendar";tag="an-"+kind+"-"+id+(kind==="calendar"?"-"+info.offset:"");
 }else if(kind==="memory"){
  title="Un nuevo recuerdo";body="Tu pareja ha añadido una cápsula a vuestra máquina.";tab="memories";tag="an-memory-"+id;
 }else if(kind==="daily"){
  title="Tu momento de hoy";body="Aún no has hecho tu cuestionario de hoy. ¿Cómo te has sentido?";tag="an-daily-"+(data.day||id);
 }else if(kind==="wheel"){
  title="¡Ya está disponible la ruleta del mes!";body="Tienes un giro hoy para descubrir tu reto del mes.";tag="an-wheel-"+(data.day||id);
 }else if(kind==="test"){
  title="Aviso de prueba";body="¡Tus avisos funcionan!";tag="an-test";
 }else{
  title="Cuestionario completado";body="Tu pareja ha completado el cuestionario de hoy.";tag="entredos-checkin";
 }
 event.waitUntil(self.registration.showNotification(title,{body,icon:"./icon.png",tag,data:{tab}}));
});
self.addEventListener("notificationclick",event=>{event.notification.close();const requested=event.notification.data?.tab,tab=["calendar","memories"].includes(requested)?requested:"today";event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{const target=list.find(w=>w.url.startsWith(new URL("./",self.location.href).href));if(target){target.postMessage({tab});return target.focus()}return clients.openWindow("./#"+tab)}))});
