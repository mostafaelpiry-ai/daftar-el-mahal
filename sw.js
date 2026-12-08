var CACHE='daftar-v2';
var CORE=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(CORE.map(function(u){
      return fetch(u,{cache:'reload'}).then(function(r){
        if(!r.ok) throw new Error(u);
        return c.put(u,r);
      });
    }));
  }).then(function(){return self.skipWaiting();}));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});

self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET') return;
  var url=new URL(e.request.url);
  if(url.origin!==location.origin) return;

  /* pages: network first so updates land, cache when offline */
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(function(resp){
      var copy=resp.clone();
      caches.open(CACHE).then(function(c){c.put('index.html',copy);});
      return resp;
    }).catch(function(){
      return caches.match('index.html').then(function(r){
        return r || caches.match('./');
      });
    }));
    return;
  }

  /* assets: cache first, fill cache on miss */
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(r){
    if(r) return r;
    return fetch(e.request).then(function(resp){
      if(resp && resp.ok){
        var copy=resp.clone();
        caches.open(CACHE).then(function(c){c.put(e.request,copy);});
      }
      return resp;
    });
  }));
});
