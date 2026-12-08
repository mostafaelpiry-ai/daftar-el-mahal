(function(){
'use strict';

/* ============================================================
   1) ثوابت وأدوات عامة
   ============================================================ */

/* مفاتيح التخزين القديم (v1) — بنقراها مرة واحدة وقت الترقية بس */
var LS_V1='daftar-el-mahal-v1';
var LS_V1_BACKUP='daftar-el-mahal-v1-backup';   /* نسخة خام من بيانات v1 قبل أي تحويل */
var LS_FALLBACK='daftar-el-mahal-v2';           /* بديل لو المتصفح رفض IndexedDB */
var LS_V2_BACKUP='daftar-el-mahal-v2-backup';   /* نسخة كاملة من بيانات v2 قبل الترقية لـ v3 */
var LS_V3_BACKUP='daftar-el-mahal-v3-backup';
var LS_V4_BACKUP='daftar-el-mahal-v4-backup';
var LS_V5_BACKUP='daftar-el-mahal-v5-backup';
var LS_V6_BACKUP='daftar-el-mahal-v6-backup';
var LS_V7_BACKUP='daftar-el-mahal-v7-backup';   /* نسخة كاملة من بيانات v4 قبل الترقية لـ v5 */   /* نسخة كاملة من بيانات v3 قبل الترقية لـ v4 */
var LS_V8_BACKUP='daftar-el-mahal-v8-backup';   /* نسخة كاملة من بيانات v7 قبل الترقية لـ v8 */

var DB_NAME='daftar-db', DB_VER=7;
var PAGE_SIZE=60;          /* عدد صفوف الزباين اللي بتتعرض في المرة */
var UNDO_MS=8000;          /* مدة زرار التراجع */
var BACKUP_DAYS=7;         /* تذكير النسخة الاحتياطية بعد كام يوم */
var BACKUP_ENTRIES=20;     /* أو بعد كام حركة */

var app=document.getElementById('app');
var hTitle=document.getElementById('hTitle'), hSub=document.getElementById('hSub'), hBack=document.getElementById('hBack');
var tabs=document.getElementById('tabs');
var toastEl=document.getElementById('toast');
var modalEl=document.getElementById('modal'), modalBody=document.getElementById('modalBody');
var splash=document.getElementById('splash');
/* التثبيت على الشاشة الرئيسية */
var installEvt=null;
function isStandalone(){
  return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
}
function isIOS(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
}
function doInstall(){
  if(installEvt&&installEvt.prompt){
    installEvt.prompt();
    var p=installEvt;
    installEvt=null;
    p.userChoice.then(function(r){
      if(r&&r.outcome==='accepted')toast('التطبيق اتثبت على الشاشة');
      else render();
    }).catch(function(){render();});
    return;
  }
  if(isIOS()){
    modal('ثبّت التطبيق على الآيفون',
      'من سفاري: دوس على زرار <b>المشاركة</b> (المربع اللي فيه سهم لفوق) تحت في النص،<br>'+
      'وبعدين اختار <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>«إضافة»</b>.<br><br>'+
      'كده الدفتر هيبقى أيقونة على الشاشة ويفتح لوحده من غير شريط المتصفح.',
      [{label:'تمام',fn:function(){}}]);
    return;
  }
  modal('تثبيت التطبيق',
    'من قائمة المتصفح (النقط التلاتة فوق) اختار <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.<br><br>'+
    'لو الخيار مش موجود، يبقى المتصفح لسه مش شايف إن التطبيق قابل للتثبيت — افتح التطبيق مرة تانية من نفس اللينك وجرب.',
    [{label:'تمام',fn:function(){}}]);
}
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();
  installEvt=e;
  var b=document.getElementById('btnInstall');
  if(b)b.textContent='ثبّت التطبيق على الشاشة';
});
window.addEventListener('appinstalled',function(){
  installEvt=null;
  toast('التطبيق اتثبت على الشاشة');
});

/* الحالة في الذاكرة — بتتحمّل مرة واحدة من التخزين */
var S={shop:'المحل',customers:[],entries:[],items:[],sales:[],expenses:[],drawer:[],boxes:[],transfers:[],accounts:[],journal:[],suppliers:[],purchases:[],returns:[],spayments:[],meta:{}};
var view={name:'customers',id:null,q:'',limit:PAGE_SIZE,age:'all',sort:'amt',expCat:'أخرى',month:''};
var run={list:[],i:0,tone:'soft'};   /* شاشة تذكير المتأخرين */
var storageMode='idb';   /* 'idb' أو 'local' */
var db=null;

function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
/* المظهر: وضع ليلي + حجم خط — بيتحفظ في الإعدادات وبيتطبق على طول */
function uiState(){
  var u=S.meta&&S.meta.ui;
  if(!u||typeof u!=='object')u={};
  return {dark:!!u.dark,fs:(u.fs===2||u.fs===3)?u.fs:1};
}
function applyUi(){
  var u=uiState();
  document.body.classList.toggle('dark',u.dark);
  document.body.classList.remove('fs2','fs3');
  if(u.fs===2)document.body.classList.add('fs2');
  if(u.fs===3)document.body.classList.add('fs3');
}
function setUi(k,v){
  var u=uiState();
  u[k]=v;
  S.meta.ui=u;
  putMeta('ui',u);
  applyUi();
  render();
}
function esc(s){
  return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function pad2(n){return String(n).length<2?'0'+n:String(n);}
/* الكميات: لحد 3 خانات عشرية بتقريب ثابت (كيلو / متر / لتر) */
function q3(n){n=Number(n);if(!isFinite(n))return 0;return Math.round(n*1000)/1000;}
function fmtQty(n){var v=q3(n);return String(v);}
function toNum(v){
  var s=normalizeDigits(String(v==null?'':v)).replace(/[\s,٬]/g,'').replace(/[^\d.\-]/g,'');
  if(!s||s==='-')return 0;
  var n=parseFloat(s);
  return isFinite(n)?q3(n):0;
}
function today(){var d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());}
function dstr(s){if(!s)return '';var p=String(s).split('-');return p.length===3?(p[2]+'/'+p[1]+'/'+p[0]):String(s);}
function daysSince(ts){if(!ts)return null;return Math.floor((Date.now()-ts)/86400000);}
function agoText(ts){
  if(!ts)return 'ولا مرة';
  var d=daysSince(ts);
  if(d<=0)return 'النهارده';
  if(d===1)return 'امبارح';
  if(d<30)return 'من '+d+' يوم';
  return 'من '+Math.round(d/30)+' شهر';
}

/* --- الأرقام العربية-الهندية والفاصلة العربية --- */
var AR='٠١٢٣٤٥٦٧٨٩', FA='۰۱۲۳۴۵۶۷۸۹';
function normalizeDigits(v){
  if(v==null)return '';
  var s=String(v);
  if(!/[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]/.test(s))return s;
  var out='';
  for(var i=0;i<s.length;i++){
    var ch=s.charAt(i), a=AR.indexOf(ch), f=FA.indexOf(ch);
    if(a>-1)out+=String(a);
    else if(f>-1)out+=String(f);
    else if(ch==='٫')out+='.';
    else if(ch==='٬')out+=',';
    else out+=ch;
  }
  return out;
}

/* --- المبالغ: التخزين بالقرش (عدد صحيح) --- */
function toPiasters(v){
  var s=normalizeDigits(v).replace(/[\s,٬]/g,'').replace(/[^\d.\-]/g,'');
  if(!s||s==='-')return 0;
  var neg=s.charAt(0)==='-';
  s=s.replace(/-/g,'');
  var p=s.split('.');
  if(p.length>2)s=p[0]+'.'+p.slice(1).join('');
  var n=parseFloat(s);
  if(!isFinite(n))return 0;
  var pi=Math.round(n*100);
  return neg?-pi:pi;
}
function fmtMoney(pi){
  pi=Math.round(Number(pi)||0);
  var neg=pi<0; if(neg)pi=-pi;
  var g=Math.floor(pi/100), c=pi%100;
  var out=g.toLocaleString('en-US')+(c?('.'+pad2(c)):'');
  return (neg?'-':'')+out;
}
/* من قرش لقيمة تتحط في خانة الإدخال (جنيه) */
function piToInput(pi){
  pi=Math.round(Number(pi)||0);
  var neg=pi<0; if(neg)pi=-pi;
  var g=Math.floor(pi/100), c=pi%100;
  return (neg?'-':'')+g+(c?('.'+pad2(c)):'');
}
function toInt(v){var n=parseFloat(normalizeDigits(v).replace(/[^\d.\-]/g,''));return isFinite(n)?Math.round(n):0;}

/* --- رسائل --- */
var toastTimer=null;
function toast(msg,undoFn){
  toastEl.innerHTML='<span>'+esc(msg)+'</span>';
  if(undoFn){
    var b=document.createElement('button');
    b.type='button'; b.textContent='تراجع';
    b.onclick=function(){undoFn();hideToast();};
    toastEl.appendChild(b);
  }
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(hideToast,undoFn?UNDO_MS:2600);
}
function hideToast(){toastEl.classList.remove('on');clearTimeout(toastTimer);}

/* --- نافذة اختيار --- */
function modal(title,text,buttons){
  var h='<h3>'+esc(title)+'</h3>';
  if(text)h+='<p>'+text+'</p>';
  buttons.forEach(function(b,i){h+='<button class="mbtn '+(b.style||'')+'" data-i="'+i+'">'+esc(b.label)+'</button>';});
  modalBody.innerHTML=h;
  modalEl.classList.add('on');
  modalBody.onclick=function(e){
    var t=e.target.closest('[data-i]');
    if(!t)return;
    var b=buttons[Number(t.getAttribute('data-i'))];
    modalEl.classList.remove('on');
    if(b&&b.fn)b.fn();
  };
}

/* ============================================================
   2) طبقة التخزين: IndexedDB (وبديل localStorage)
   ============================================================ */

function openDB(){
  return new Promise(function(resolve,reject){
    if(!window.indexedDB){reject(new Error('no-indexeddb'));return;}
    var req;
    try{req=indexedDB.open(DB_NAME,DB_VER);}catch(e){reject(e);return;}
    req.onupgradeneeded=function(){
      var d=req.result;
      if(!d.objectStoreNames.contains('customers'))d.createObjectStore('customers',{keyPath:'id'});
      if(!d.objectStoreNames.contains('entries')){
        var es=d.createObjectStore('entries',{keyPath:'id'});
        es.createIndex('customerId','customerId',{unique:false});
      }
      if(!d.objectStoreNames.contains('items'))d.createObjectStore('items',{keyPath:'id'});
      if(!d.objectStoreNames.contains('sales'))d.createObjectStore('sales',{keyPath:'id'});
      if(!d.objectStoreNames.contains('expenses'))d.createObjectStore('expenses',{keyPath:'id'});
      if(!d.objectStoreNames.contains('drawer'))d.createObjectStore('drawer',{keyPath:'id'});
      if(!d.objectStoreNames.contains('boxes'))d.createObjectStore('boxes',{keyPath:'id'});
      if(!d.objectStoreNames.contains('transfers'))d.createObjectStore('transfers',{keyPath:'id'});
      if(!d.objectStoreNames.contains('accounts'))d.createObjectStore('accounts',{keyPath:'code'});
      if(!d.objectStoreNames.contains('journal'))d.createObjectStore('journal',{keyPath:'id'});
      if(!d.objectStoreNames.contains('suppliers'))d.createObjectStore('suppliers',{keyPath:'id'});
      if(!d.objectStoreNames.contains('purchases'))d.createObjectStore('purchases',{keyPath:'id'});
      if(!d.objectStoreNames.contains('returns'))d.createObjectStore('returns',{keyPath:'id'});
      if(!d.objectStoreNames.contains('spayments'))d.createObjectStore('spayments',{keyPath:'id'});
      if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'k'});
    };
    req.onsuccess=function(){resolve(req.result);};
    req.onerror=function(){reject(req.error||new Error('open-failed'));};
    req.onblocked=function(){reject(new Error('blocked'));};
  });
}
function store(name,mode){
  return db.transaction(name,mode).objectStore(name);
}
function dbPut(name,obj){
  return new Promise(function(resolve,reject){
    try{
      var r=store(name,'readwrite').put(obj);
      r.onsuccess=function(){resolve(true);};
      r.onerror=function(){reject(r.error||new Error('put-failed'));};
    }catch(e){reject(e);}
  });
}
function dbDel(name,id){
  return new Promise(function(resolve,reject){
    try{
      var r=store(name,'readwrite').delete(id);
      r.onsuccess=function(){resolve(true);};
      r.onerror=function(){reject(r.error||new Error('del-failed'));};
    }catch(e){reject(e);}
  });
}
function dbClear(name){
  return new Promise(function(resolve,reject){
    try{
      var r=store(name,'readwrite').clear();
      r.onsuccess=function(){resolve(true);};
      r.onerror=function(){reject(r.error||new Error('clear-failed'));};
    }catch(e){reject(e);}
  });
}
function dbAll(name){
  return new Promise(function(resolve,reject){
    try{
      var r=store(name,'readonly').getAll();
      r.onsuccess=function(){resolve(r.result||[]);};
      r.onerror=function(){reject(r.error||new Error('getall-failed'));};
    }catch(e){reject(e);}
  });
}

/* لو IndexedDB مش متاح: بنحفظ كل الحالة في localStorage تحت مفتاح v2 */
function persistLocal(){
  try{
    localStorage.setItem(LS_FALLBACK,JSON.stringify({
      version:9,shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales,expenses:S.expenses,drawer:S.drawer,boxes:S.boxes,transfers:S.transfers,accounts:S.accounts,journal:S.journal,suppliers:S.suppliers,purchases:S.purchases,returns:S.returns,spayments:S.spayments,meta:S.meta
    }));
    return Promise.resolve(true);
  }catch(e){
    toast('مساحة التخزين اتملّت — اعمل نسخة احتياطية بسرعة');
    return Promise.reject(e);
  }
}
function saveFail(e){
  if(window.console)console.error('save',e);
  toast('مشكلة في الحفظ — جرّب تاني');
}

/* واجهة الكتابة الموحّدة اللي كل العمليات بتستخدمها */
function putCustomer(c){
  if(storageMode==='idb')return dbPut('customers',c).catch(saveFail);
  return persistLocal();
}
function putEntry(e){
  if(storageMode==='idb')return dbPut('entries',e).catch(saveFail);
  return persistLocal();
}
function delEntryRec(id){
  if(storageMode==='idb')return dbDel('entries',id).catch(saveFail);
  return persistLocal();
}
function putItem(it){
  if(storageMode==='idb')return dbPut('items',it).catch(saveFail);
  return persistLocal();
}
function delItemRec(id){
  if(storageMode==='idb')return dbDel('items',id).catch(saveFail);
  return persistLocal();
}
function delCustomerRec(id){
  if(storageMode==='idb')return dbDel('customers',id).catch(saveFail);
  return persistLocal();
}
function putMeta(k,v){
  S.meta[k]=v;
  if(storageMode==='idb')return dbPut('meta',{k:k,v:v}).catch(saveFail);
  return persistLocal();
}
function putSale(s){
  if(storageMode==='idb')return dbPut('sales',s).catch(saveFail);
  return persistLocal();
}
function delSaleRec(id){
  if(storageMode==='idb')return dbDel('sales',id).catch(saveFail);
  return persistLocal();
}
function putExpense(x){
  if(storageMode==='idb')return dbPut('expenses',x).catch(saveFail);
  return persistLocal();
}
function delExpenseRec(id){
  if(storageMode==='idb')return dbDel('expenses',id).catch(saveFail);
  return persistLocal();
}
function putAccount(x){
  if(storageMode==='idb')return dbPut('accounts',x).catch(saveFail);
  return persistLocal();
}
function putJournalDoc(x){
  if(storageMode==='idb')return dbPut('journal',x).catch(saveFail);
  return persistLocal();
}
function putBox(x){
  if(storageMode==='idb')return dbPut('boxes',x).catch(saveFail);
  return persistLocal();
}
function putTransfer(x){
  if(storageMode==='idb')return dbPut('transfers',x).catch(saveFail);
  return persistLocal();
}
function putDrawer(x){
  if(storageMode==='idb')return dbPut('drawer',x).catch(saveFail);
  return persistLocal();
}
function putSupplier(x){
  if(storageMode==='idb')return dbPut('suppliers',x).catch(saveFail);
  return persistLocal();
}
function delSupplierRec(id){
  if(storageMode==='idb')return dbDel('suppliers',id).catch(saveFail);
  return persistLocal();
}
function putPurchase(x){
  if(storageMode==='idb')return dbPut('purchases',x).catch(saveFail);
  return persistLocal();
}
function delPurchaseRec(id){
  if(storageMode==='idb')return dbDel('purchases',id).catch(saveFail);
  return persistLocal();
}
function putRet(x){
  if(storageMode==='idb')return dbPut('returns',x).catch(saveFail);
  return persistLocal();
}
function delRetRec(id){
  if(storageMode==='idb')return dbDel('returns',id).catch(saveFail);
  return persistLocal();
}
function putSpay(x){
  if(storageMode==='idb')return dbPut('spayments',x).catch(saveFail);
  return persistLocal();
}
function delSpayRec(id){
  if(storageMode==='idb')return dbDel('spayments',id).catch(saveFail);
  return persistLocal();
}

/* ============================================================
   3) الترقية الآمنة من v1 لـ v2
   ============================================================ */

/* تحويل بيانات v1 (المبالغ بالجنيه كـ float) لشكل v2 (بالقرش) */
function convertV1(d){
  var now=Date.now();
  var customers=(Array.isArray(d.customers)?d.customers:[]).map(function(c){
    return {
      id:String(c&&c.id?c.id:uid()),
      name:String(c&&c.name?c.name:'زبون'),
      phone:String(c&&c.phone?c.phone:''),
      note:String(c&&c.note?c.note:''),
      createdAt:Number(c&&c.createdAt)||now,
      updatedAt:Number(c&&c.createdAt)||now
    };
  });
  var entries=(Array.isArray(d.entries)?d.entries:[]).map(function(e){
    var amt=Number(e&&e.amount);
    return {
      id:String(e&&e.id?e.id:uid()),
      customerId:String(e&&e.customerId?e.customerId:''),
      type:(e&&e.type==='payment')?'payment':'debt',
      amount:isFinite(amt)?Math.round(amt*100):0,
      date:(e&&e.date)?String(e.date):today(),
      note:String(e&&e.note?e.note:''),
      createdAt:Number(e&&e.createdAt)||now,
      updatedAt:Number(e&&e.createdAt)||now
    };
  });
  var items=(Array.isArray(d.items)?d.items:[]).map(function(it){
    var price=Number(it&&it.price), qty=Number(it&&it.qty);
    return {
      id:String(it&&it.id?it.id:uid()),
      name:String(it&&it.name?it.name:'صنف'),
      qty:isFinite(qty)?qty:0,
      price:isFinite(price)?Math.round(price*100):0,
      cost:0,
      minQty:0,
      createdAt:Number(it&&it.createdAt)||now,
      updatedAt:Number(it&&it.createdAt)||now
    };
  });
  return {shop:(d&&d.shop)?String(d.shop):'المحل',customers:customers,entries:entries,items:items};
}

/* بنكتب كل حاجة في التخزين الجديد (بتستخدم في الترقية والاستعادة بـ «استبدال») */
function writeAll(data){
  S.shop=data.shop||'المحل';
  S.customers=data.customers||[];
  S.entries=data.entries||[];
  S.items=data.items||[];
  S.sales=data.sales||[];
  S.expenses=data.expenses||[];
  S.drawer=data.drawer||[];
  S.boxes=data.boxes||[];
  S.transfers=data.transfers||[];
  S.accounts=data.accounts||[];
  S.journal=data.journal||[];
  S.suppliers=data.suppliers||[];
  S.purchases=data.purchases||[];
  S.returns=data.returns||[];
  S.spayments=data.spayments||[];
  if(storageMode!=='idb'){
    return Promise.all([putMeta('shop',S.shop)]).then(persistLocal);
  }
  return Promise.all([dbClear('customers'),dbClear('entries'),dbClear('items'),dbClear('sales'),dbClear('expenses'),dbClear('drawer'),dbClear('boxes'),dbClear('transfers'),dbClear('accounts'),dbClear('journal'),dbClear('suppliers'),dbClear('purchases'),dbClear('returns'),dbClear('spayments')]).then(function(){
    return Promise.all(
      S.customers.map(function(c){return dbPut('customers',c);})
      .concat(S.entries.map(function(e){return dbPut('entries',e);}))
      .concat(S.items.map(function(it){return dbPut('items',it);}))
      .concat(S.sales.map(function(sl){return dbPut('sales',sl);}))
      .concat(S.expenses.map(function(x){return dbPut('expenses',x);}))
      .concat(S.drawer.map(function(x){return dbPut('drawer',x);}))
      .concat(S.boxes.map(function(x){return dbPut('boxes',x);}))
      .concat(S.transfers.map(function(x){return dbPut('transfers',x);}))
      .concat(S.accounts.map(function(x){return dbPut('accounts',x);}))
      .concat(S.journal.map(function(x){return dbPut('journal',x);}))
      .concat(S.suppliers.map(function(x){return dbPut('suppliers',x);}))
      .concat(S.purchases.map(function(x){return dbPut('purchases',x);}))
      .concat(S.returns.map(function(x){return dbPut('returns',x);}))
      .concat(S.spayments.map(function(x){return dbPut('spayments',x);}))
    );
  }).then(function(){return dbPut('meta',{k:'shop',v:S.shop});});
}

/* الترقية: بنحفظ نسخة خام من v1 الأول، وبعدين بنحوّل ونكتب */
function migrateFromV1(){
  var raw=null;
  try{raw=localStorage.getItem(LS_V1);}catch(e){}
  if(!raw)return Promise.resolve({migrated:false});
  if(S.meta&&S.meta.migratedFromV1)return Promise.resolve({migrated:false,already:true});

  /* (1) نسخة v1 خام تتحفظ قبل أي تحويل — مش بنمسحها بعد كده */
  try{localStorage.setItem(LS_V1_BACKUP,raw);}catch(e){}

  var d;
  try{d=JSON.parse(raw);}catch(e){return Promise.resolve({migrated:false,error:'bad-json'});}
  if(!d||typeof d!=='object'||!Array.isArray(d.customers)||!Array.isArray(d.entries)){
    return Promise.resolve({migrated:false,error:'bad-shape'});
  }

  var conv=convertV1(d);
  var counts={customers:conv.customers.length,entries:conv.entries.length,items:conv.items.length};

  /* (2) بنكتب v2 في IndexedDB، وبعدها بنعلّم إن الترقية تمت */
  return writeAll(conv).then(function(){
    return putMeta('migratedFromV1',true);
  }).then(function(){
    return putMeta('migratedAt',Date.now());
  }).then(function(){
    return putMeta('v1BackupAt',Date.now());
  }).then(function(){
    /* بنخزّن نسخة v1 الخام جوه IndexedDB كمان (نسخة تانية للحماية) */
    return dbPut('meta',{k:'v1BackupRaw',v:raw});
  }).catch(function(){
    /* لو الحفظ في IDB فشل، بنكمل ونحفظ في البديل */
    return persistLocal();
  }).then(function(){
    return {migrated:true,counts:counts};
  });
}

/* الترقية من v2 لـ v3: نسخة كاملة من بيانات v2 الأول، وبعدين نجهّز الأصناف
   لأسعار التكلفة والحد الأدنى، ونفتح مخزن المبيعات. */
function migrateToV3(){
  if(S.meta&&S.meta.migratedToV3)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:2,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items
  };
  var raw=JSON.stringify(snapshot);
  /* (1) نسخة v2 كاملة قبل أي تحويل */
  try{localStorage.setItem(LS_V2_BACKUP,raw);}catch(e){}
  /* (2) تجهيز الأصناف */
  var fixed=[];
  S.items.forEach(function(it){
    var changed=false;
    if(typeof it.cost!=='number'){it.cost=Number(it.cost)||0;changed=true;}
    if(typeof it.minQty!=='number'){it.minQty=Number(it.minQty)||0;changed=true;}
    if(changed){it.updatedAt=it.updatedAt||Date.now();fixed.push(it);}
  });
  if(!Array.isArray(S.sales))S.sales=[];
  /* (3) الكتابة + العلامة */
  return putMeta('v2BackupRaw',raw)
    .then(function(){return writeMany('items',fixed);})
    .then(function(){return putMeta('migratedToV3',true);})
    .then(function(){return putMeta('v3BackupAt',Date.now());})
    .then(function(){
      return {migrated:true,counts:{items:fixed.length,customers:S.customers.length,entries:S.entries.length}};
    });
}

/* ترقية v3 → v4: نسخة كاملة الأول، وبعدين وعود السداد وقوالب الرسائل */
function migrateToV4(){
  if(S.meta&&S.meta.migratedToV4)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:3,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales
  };
  var raw=JSON.stringify(snapshot);
  /* (1) نسخة v3 كاملة قبل أي تحويل */
  try{localStorage.setItem(LS_V3_BACKUP,raw);}catch(e){}
  /* (2) تجهيز الزباين: وعد السداد + آخر تذكير */
  var fixed=[];
  S.customers.forEach(function(c){
    var changed=false;
    if(typeof c.promiseDate!=='string'){c.promiseDate='';changed=true;}
    if(typeof c.lastReminderAt!=='number'){c.lastReminderAt=0;changed=true;}
    if(changed){c.updatedAt=c.updatedAt||Date.now();fixed.push(c);}
  });
  /* (3) قوالب الرسائل */
  var tpls=S.meta.tpls;
  if(!tpls||typeof tpls!=='object'||!tpls.soft){
    tpls={soft:TPL_DEFAULT.soft,firm:TPL_DEFAULT.firm,final:TPL_DEFAULT.final};
  }
  return putMeta('v3BackupRaw',raw)
    .then(function(){return writeMany('customers',fixed);})
    .then(function(){return putMeta('tpls',tpls);})
    .then(function(){return putMeta('migratedToV4',true);})
    .then(function(){return putMeta('v4BackupAt',Date.now());})
    .then(function(){
      return {migrated:true,counts:{customers:fixed.length}};
    });
}

/* ترقية v4 → v5: نسخة كاملة الأول، وبعدين مكان المصروفات */
function migrateToV5(){
  if(S.meta&&S.meta.migratedToV5)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:4,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales,meta:{tpls:S.meta.tpls||null}
  };
  var raw=JSON.stringify(snapshot);
  /* (1) نسخة v4 كاملة قبل أي تحويل */
  try{localStorage.setItem(LS_V4_BACKUP,raw);}catch(e){}
  /* (2) مكان المصروفات */
  if(!Array.isArray(S.expenses))S.expenses=[];
  /* (3) العلامة + النسخة التانية جوه قاعدة البيانات */
  return dbPut('meta',{k:'v4BackupRaw',v:raw})
    .then(function(){return putMeta('migratedToV5',true);})
    .then(function(){return putMeta('v4BackupAt',Date.now());})
    .then(function(){
      return {migrated:true,counts:{customers:S.customers.length,sales:S.sales.length,expenses:S.expenses.length}};
    });
}

/* ترقية v5 → v6: نسخة كاملة الأول، وبعدين مكان حساب الدرج */
function migrateToV6(){
  if(S.meta&&S.meta.migratedToV6)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:5,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales,expenses:S.expenses
  };
  var raw=JSON.stringify(snapshot);
  try{localStorage.setItem(LS_V5_BACKUP,raw);}catch(e){}
  if(!Array.isArray(S.drawer))S.drawer=[];
  return dbPut('meta',{k:'v5BackupRaw',v:raw})
    .then(function(){return putMeta('migratedToV6',true);})
    .then(function(){return putMeta('v5BackupAt',Date.now());})
    .then(function(){return {migrated:true,counts:{customers:S.customers.length,expenses:S.expenses.length}};});
}

/* ترقية v6 → v7: خزنة افتراضية اسمها «كاش» وكل الحركات القديمة بتتربط بيها */
function migrateToV7(){
  if(S.meta&&S.meta.migratedToV7)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:6,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales,expenses:S.expenses,drawer:S.drawer
  };
  var raw=JSON.stringify(snapshot);
  try{localStorage.setItem(LS_V6_BACKUP,raw);}catch(e){}
  if(!Array.isArray(S.boxes))S.boxes=[];
  if(!Array.isArray(S.transfers))S.transfers=[];
  var def=S.boxes.length?S.boxes[0]:null;
  var made=0;
  if(!def){
    def={id:uid(),name:'كاش',type:'cash',ref:'',opening:0,createdAt:Date.now(),isDefault:true};
    S.boxes.push(def);
    made=1;
  }
  var touched=0;
  S.sales.forEach(function(x){if(!x.boxId){x.boxId=def.id;touched++;}});
  S.entries.forEach(function(x){if(x.type==='payment'&&!x.boxId){x.boxId=def.id;touched++;}});
  S.expenses.forEach(function(x){if(!x.boxId){x.boxId=def.id;touched++;}});
  S.drawer.forEach(function(x){if(!x.boxId)x.boxId=def.id;});
  return dbPut('meta',{k:'v6BackupRaw',v:raw})
    .then(function(){return Promise.all(S.boxes.map(function(b){return dbPut('boxes',b);}));})
    .then(function(){return Promise.all(S.sales.map(function(x){return dbPut('sales',x);}));})
    .then(function(){return Promise.all(S.entries.map(function(x){return dbPut('entries',x);}));})
    .then(function(){return Promise.all(S.expenses.map(function(x){return dbPut('expenses',x);}));})
    .then(function(){return Promise.all(S.drawer.map(function(x){return dbPut('drawer',x);}));})
    .then(function(){return putMeta('defaultBoxId',def.id);})
    .then(function(){return putMeta('migratedToV7',true);})
    .then(function(){return putMeta('v6BackupAt',Date.now());})
    .then(function(){return {migrated:true,boxes:made,linked:touched};});
}

/* ترقية v7 → v8: دليل حسابات + قيود لكل الحركات القديمة + أرصدة افتتاحية */
function migrateToV8(){
  if(S.meta&&S.meta.migratedToV8)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:7,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales,
    expenses:S.expenses,drawer:S.drawer,boxes:S.boxes,transfers:S.transfers
  };
  var raw=JSON.stringify(snapshot);
  try{localStorage.setItem(LS_V7_BACKUP,raw);}catch(e){}
  if(!Array.isArray(S.accounts))S.accounts=[];
  if(!Array.isArray(S.journal))S.journal=[];
  seedChart();
  S.boxes.forEach(function(b){boxAccount(b.id);});
  var made=0;
  S.sales.forEach(function(sl){if(!sl.boxId)sl.boxId=defaultBoxId();postSaleJournal(sl);made++;});
  S.entries.forEach(function(e){if(e.type==='payment'&&!e.boxId)e.boxId=defaultBoxId();postPaymentJournal(e);made++;});
  S.expenses.forEach(function(x){if(!x.boxId)x.boxId=defaultBoxId();postExpenseJournal(x);made++;});
  S.transfers.forEach(function(t){postTransferJournal(t);made++;});
  /* أرصدة افتتاحية: المخزون الحالي بالتكلفة + رصيد افتتاحي لكل خزنة */
  var invVal=0;
  S.items.forEach(function(it){invVal+=Math.round((Number(it.cost)||0)*q3(Number(it.qty)||0));});
  var openLines=[];
  if(invVal>0){openLines.push({acc:ACC_INV,debit:invVal});}
  var boxOpen=0;
  S.boxes.forEach(function(b){
    var o=Math.round(Number(b.opening)||0);
    if(o>0){openLines.push({acc:boxAccount(b.id),debit:o});boxOpen+=o;}
  });
  if(openLines.length){
    openLines.push({acc:ACC_OPEN,credit:invVal+boxOpen});
    postOpeningJournal(today(),openLines,'أرصدة افتتاحية (مخزون + خزاين)');
  }
  return dbPut('meta',{k:'v7BackupRaw',v:raw})
    .then(function(){return Promise.all(S.accounts.map(function(a){return dbPut('accounts',a);}));})
    .then(function(){return Promise.all(S.boxes.map(function(b){return dbPut('boxes',b);}));})
    .then(function(){return putMeta('migratedToV8',true);})
    .then(function(){return putMeta('v7BackupAt',Date.now());})
    .then(function(){return {migrated:true,entries:made,accounts:S.accounts.length};});
}

function migrateToV9(){
  if(S.meta&&S.meta.migratedToV9)return Promise.resolve({migrated:false});
  var snapshot={
    app:'دفتر المحل',version:8,exportedAt:new Date().toISOString(),
    shop:S.shop,customers:S.customers,entries:S.entries,items:S.items,sales:S.sales,
    expenses:S.expenses,drawer:S.drawer,boxes:S.boxes,transfers:S.transfers,
    accounts:S.accounts,journal:S.journal
  };
  var raw=JSON.stringify(snapshot);
  try{localStorage.setItem(LS_V8_BACKUP,raw);}catch(e){}
  if(!Array.isArray(S.suppliers))S.suppliers=[];
  if(!Array.isArray(S.purchases))S.purchases=[];
  if(!Array.isArray(S.returns))S.returns=[];
  if(!Array.isArray(S.spayments))S.spayments=[];
  var added=seedChart();
  return dbPut('meta',{k:'v8BackupRaw',v:raw})
    .then(function(){return putMeta('migratedToV9',true);})
    .then(function(){return putMeta('v8BackupAt',Date.now());})
    .then(function(){return {migrated:true,accounts:added};});
}

/* ============================================================
   4) تحميل البيانات والفهارس
   ============================================================ */

function loadAll(){
  if(storageMode==='local'){
    var raw=null;
    try{raw=localStorage.getItem(LS_FALLBACK);}catch(e){}
    if(raw){
      try{
        var d=JSON.parse(raw);
        S.shop=d.shop||'المحل';
        S.customers=Array.isArray(d.customers)?d.customers:[];
        S.entries=Array.isArray(d.entries)?d.entries:[];
        S.items=Array.isArray(d.items)?d.items:[];
        S.sales=Array.isArray(d.sales)?d.sales:[];
        S.expenses=Array.isArray(d.expenses)?d.expenses:[];
        S.drawer=Array.isArray(d.drawer)?d.drawer:[];
        S.boxes=Array.isArray(d.boxes)?d.boxes:[];
        S.transfers=Array.isArray(d.transfers)?d.transfers:[];
        S.accounts=Array.isArray(d.accounts)?d.accounts:[];
        S.journal=Array.isArray(d.journal)?d.journal:[];
        S.suppliers=Array.isArray(d.suppliers)?d.suppliers:[];
        S.purchases=Array.isArray(d.purchases)?d.purchases:[];
        S.returns=Array.isArray(d.returns)?d.returns:[];
        S.spayments=Array.isArray(d.spayments)?d.spayments:[];
        S.meta=d.meta||{};
      }catch(e){}
    }
    return Promise.resolve();
  }
  return Promise.all([dbAll('customers'),dbAll('entries'),dbAll('items'),dbAll('sales'),dbAll('expenses'),dbAll('drawer'),dbAll('boxes'),dbAll('transfers'),dbAll('accounts'),dbAll('journal'),dbAll('meta'),dbAll('suppliers'),dbAll('purchases'),dbAll('returns'),dbAll('spayments')]).then(function(r){
    S.customers=r[0]||[];
    S.entries=r[1]||[];
    S.items=r[2]||[];
    S.sales=r[3]||[];
    S.expenses=r[4]||[];
    S.drawer=r[5]||[];
    S.boxes=r[6]||[];
    S.transfers=r[7]||[];
    S.accounts=r[8]||[];
    S.journal=r[9]||[];
    S.suppliers=r[11]||[];
    S.purchases=r[12]||[];
    S.returns=r[13]||[];
    S.spayments=r[14]||[];
    S.meta={};
    (r[10]||[]).forEach(function(m){if(m&&m.k)S.meta[m.k]=m.v;});
    S.shop=S.meta.shop||'المحل';
  });
}

/* فهرس الحركات لكل زبون — بيخلي حساب الأرصدة سريع مع 1000+ زبون */
var byCust=Object.create(null);
function rebuildIndex(){
  byCust=Object.create(null);
  for(var i=0;i<S.entries.length;i++){
    var e=S.entries[i];
    if(!byCust[e.customerId])byCust[e.customerId]=[];
    byCust[e.customerId].push(e);
  }
}
function entriesOf(id){return byCust[id]||[];}
function bal(id){
  var a=entriesOf(id),t=0;
  for(var i=0;i<a.length;i++)t+=(a[i].type==='debt'?a[i].amount:-a[i].amount);
  return t;
}
function totalOwed(){
  var t=0;
  for(var i=0;i<S.customers.length;i++){var b=bal(S.customers[i].id);if(b>0)t+=b;}
  return t;
}
function cust(id){
  for(var i=0;i<S.customers.length;i++)if(S.customers[i].id===id)return S.customers[i];
  return null;
}
function item(id){
  for(var i=0;i<S.items.length;i++)if(S.items[i].id===id)return S.items[i];
  return null;
}
function sale(id){
  for(var i=0;i<S.sales.length;i++)if(S.sales[i].id===id)return S.sales[i];
  return null;
}
/* الأصناف اللي وصلت للحد الأدنى */
function lowStock(){
  var out=[];
  for(var i=0;i<S.items.length;i++){
    var it=S.items[i];
    if(Number(it.minQty)>0&&Number(it.qty)<=Number(it.minQty))out.push(it);
  }
  return out;
}
function todaySales(){
  var d=today(),out=[];
  for(var i=0;i<S.sales.length;i++)if(S.sales[i].date===d)out.push(S.sales[i]);
  return out;
}
function sumOf(list,key){
  var t=0;
  for(var i=0;i<list.length;i++)t+=Number(list[i][key])||0;
  return t;
}
function entry(id){
  for(var i=0;i<S.entries.length;i++)if(S.entries[i].id===id)return S.entries[i];
  return null;
}
function waPhone(p){
  var d=normalizeDigits(p).replace(/\D/g,'');
  if(!d)return '';
  if(d.indexOf('00')===0)d=d.slice(2);
  if(d.indexOf('20')===0)return d;
  if(d.charAt(0)==='0')return '20'+d.slice(1);
  if(d.length===10&&d.charAt(0)==='1')return '20'+d;
  return d;
}
/* ===== المرحلة 3: قوالب الرسائل + أعمار الديون + الوعود ===== */

var TONES=[{id:'soft',label:'لطيفة'},{id:'firm',label:'حازمة'},{id:'final',label:'أخيرة'}];
var TPL_DEFAULT={
  soft:'أهلاً {اسم}،\nتذكير بسيط من {محل}: حسابك عندنا {مبلغ} جنيه.\nلو تحب تراجع الحساب أو تظبطه، أنا موجود.\nشكراً ليك.',
  firm:'أهلاً {اسم}،\nحسابك عندنا في {محل} {مبلغ} جنيه، وبقاله {أيام} يوم.\nمحتاجين نضبطه في أقرب وقت من فضلك.',
  final:'أهلاً {اسم}،\nده آخر تذكير بخصوص حسابك في {محل}: {مبلغ} جنيه متأخر {أيام} يوم.\nلو مش قادر تسدد دلوقتي كلمني نتفق على موعد، وإلا هنوقف التعامل الآجل.'
};
function tplOf(tone){
  var t=S.meta&&S.meta.tpls;
  var v=(t&&t[tone])?String(t[tone]):'';
  if(!v.trim())v=TPL_DEFAULT[tone]||TPL_DEFAULT.soft;
  return v;
}
function tplFill(txt,c){
  var ag=agingInfo(c.id);
  return String(txt)
    .replace(/\{اسم\}/g,c.name||'')
    .replace(/\{محل\}/g,S.shop||'المحل')
    .replace(/\{مبلغ\}/g,fmtMoney(bal(c.id)))
    .replace(/\{أيام\}/g,(ag.days==null?'':String(ag.days)));
}
function reminderText(c,tone){
  var shop=S.shop||'المحل';
  if(bal(c.id)<=0)return 'أهلاً '+c.name+'،\nحسابك معانا في '+shop+' متسدد. شكراً ليك.';
  return tplFill(tplOf(tone||'soft'),c);
}

/* تاريخ نصّي (YYYY-MM-DD) → كائن تاريخ */
function dateObj(str){
  if(!str)return null;
  var p=String(str).split('-');
  if(p.length!==3)return null;
  var d=new Date(Number(p[0]),Number(p[1])-1,Number(p[2]));
  return isNaN(d.getTime())?null:d;
}
function daysBetween(fromStr,toStr){
  var a=dateObj(fromStr),b=dateObj(toStr);
  if(!a||!b)return null;
  return Math.round((b.getTime()-a.getTime())/86400000);
}
/* أقدم دين مفتوح: بنسدد الأقدم الأول (FIFO) */
function agingInfo(cid){
  var list=entriesOf(cid).slice().sort(function(x,y){
    var d=String(x.date||'').localeCompare(String(y.date||''));
    return d!==0?d:((x.createdAt||0)-(y.createdAt||0));
  });
  var paid=0,debts=[];
  for(var i=0;i<list.length;i++){
    var e=list[i];
    if(e.type==='payment')paid+=Number(e.amount)||0;
    else debts.push(e);
  }
  var oldest=null,open=0;
  for(var j=0;j<debts.length;j++){
    var amt=Number(debts[j].amount)||0;
    if(paid>=amt){paid-=amt;continue;}
    oldest=debts[j];open=amt-paid;break;
  }
  if(!oldest)return {days:null,date:'',open:0};
  var dd=daysBetween(oldest.date,today());
  return {days:(dd==null?null:dd),date:oldest.date,open:open};
}
function promiseState(c){
  if(!c||!c.promiseDate)return 'none';
  var d=String(c.promiseDate), t=today();
  if(d<t)return 'due';
  if(d===t)return 'today';
  return 'later';
}
/* المتأخرين: عليه فلوس، و(بقاله 30 يوم أو أكتر) أو الوعد فات/النهاردة */
function overdueList(){
  var out=[];
  for(var i=0;i<S.customers.length;i++){
    var c=S.customers[i], b=bal(c.id);
    if(b<=0)continue;
    var ag=agingInfo(c.id), ps=promiseState(c);
    var late=(ag.days!=null&&ag.days>=30);
    if(late||ps==='due'||ps==='today')out.push({c:c,days:(ag.days==null?0:ag.days),b:b});
  }
  out.sort(function(x,y){return (y.days-x.days)||(y.b-x.b);});
  return out;
}
var WA_SVG='<svg viewBox="0 0 24 24"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.6.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.1-.7-1.6-.9-2.2-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 1.8 2.9 4.5 3.9 2.2.9 2.7.7 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3Z"/><path d="M12 3.5a8.5 8.5 0 0 0-7.2 13l-1.3 4 4.2-1.3A8.5 8.5 0 1 0 12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

/* ============================================================
   5) الشاشات
   ============================================================ */

var usageText='';

function backupDue(){
  var n=Number(S.meta.entriesSinceBackup)||0;
  var last=Number(S.meta.lastBackupAt)||0;
  var has=S.entries.length>0||S.items.length>0;
  if(!has)return false;
  if(!last)return true;
  if(n>=BACKUP_ENTRIES)return true;
  return daysSince(last)>=BACKUP_DAYS;
}
function protChip(){
  var st=S.meta.persistState;
  if(st==='granted')return '<button class="chip ok" data-act="goBackup">🛡️ البيانات محفوظة على الموبايل</button>';
  if(st==='denied')return '<button class="chip warn" data-act="goBackup">الحماية مش مضمونة — اضغط للتفاصيل</button>';
  return '<button class="chip warn" data-act="goBackup">البيانات على الموبايل ده بس</button>';
}
function custFiltered(){
  var q=normalizeDigits(view.q).trim().toLowerCase();
  var qd=q.replace(/\D/g,'');
  var list=[];
  for(var i=0;i<S.customers.length;i++){
    var c=S.customers[i];
    if(q){
      var nm=String(c.name||'').toLowerCase();
      var ph=normalizeDigits(c.phone||'').replace(/\D/g,'');
      if(nm.indexOf(q)===-1&&!(qd&&ph.indexOf(qd)>-1))continue;
    }
    list.push({c:c,b:bal(c.id),ag:agingInfo(c.id)});
  }
  if(view.age&&view.age!=='all'){
    var min=Number(view.age)||0;
    list=list.filter(function(x){
      return x.b>0&&x.ag.days!=null&&x.ag.days>=min;
    });
  }
  if(view.sort==='age'){
    list.sort(function(a,b){
      var da=(a.ag.days==null?-1:a.ag.days), db=(b.ag.days==null?-1:b.ag.days);
      return (db-da)||(b.b-a.b);
    });
  }else{
    list.sort(function(a,b){return (b.b-a.b)||String(a.c.name).localeCompare(String(b.c.name),'ar');});
  }
  return list;
}
function custRowHtml(x){
  var b=x.b,cls=b>0?'b-owed':'b-ok',txt=b>0?fmtMoney(b)+' ج.م':'مسدد';
  return '<div class="row tap" role="button" tabindex="0" aria-label="حساب '+esc(x.c.name)+'" data-act="open" data-id="'+esc(x.c.id)+'">'+
    '<div class="info">'+
      '<div class="nm">'+esc(x.c.name)+'</div>'+
      '<div class="cd">'+(x.c.phone?esc(x.c.phone):'من غير رقم')+'</div>'+
      (b>0?('<div>'+agePill(x.c)+promiseBadge(x.c)+'</div>'):'')+
    '</div>'+
    '<div class="badge '+cls+'">'+txt+'</div>'+
    '<button class="wabtn" data-act="remind" data-id="'+esc(x.c.id)+'" aria-label="تذكير واتساب">'+WA_SVG+'</button>'+
  '</div>';
}
function custRows(){
  var list=custFiltered();
  var q=view.q.trim();
  if(!list.length){
    return '<div class="empty">'+(q?'مفيش زبون بالاسم أو الرقم ده':'لسه مفيش زباين.<br>اضغط «زبون جديد» وابدأ تسجّل الآجل.')+'</div>';
  }
  var show=list.slice(0,view.limit);
  var html=show.map(custRowHtml).join('');
  if(list.length>show.length){
    html+='<button class="btn grey" data-act="more">عرض '+Math.min(PAGE_SIZE,list.length-show.length)+' كمان</button>';
  }
  if(list.length>PAGE_SIZE){
    html='<div style="font-size:12.5px;color:#6b7a72;margin:4px 2px 2px">بيظهر '+show.length+' من '+list.length+' زبون</div>'+html;
  }
  return html;
}
function customersView(){
  var html='<div class="topcard">'+
    '<div class="lbl">إجمالي اللي ليك عند الزباين</div>'+
    '<div class="big flex"><span dir="ltr">'+fmtMoney(totalOwed())+'</span> <small>ج.م</small></div>'+
    '<div class="meta">'+S.customers.length+' زبون · '+S.items.length+' صنف في المخزن</div>'+
    protChip()+
  '</div>';
  var od=overdueList();
  if(od.length){
    html+='<div class="banner"><b>فيه '+od.length+' زبون متأخر</b>'+
      'أقدمهم '+esc(od[0].c.name)+' ('+od[0].days+' يوم) وعليه '+fmtMoney(od[0].b)+' ج.م. ابدأ التذكير أو ظبط وعد سداد.'+
      '<button class="btn sm" style="width:100%" data-act="runReminders">ذكّر المتأخرين واحدة واحدة</button>'+
      '<button class="btn sm grey" style="width:100%;margin-top:8px" data-act="goPromises">مواعيد السداد</button></div>';
  }
  if(backupDue()){
    var lastB=Number(S.meta.lastBackupAt)||0;
    var whenB=lastB?('آخر نسخة كانت '+agoText(lastB)):'لسه معملتش ولا نسخة احتياطية';
    html+='<div class="banner"><b>وقت النسخة الاحتياطية</b>'+
      whenB+
      (Number(S.meta.entriesSinceBackup)?'، وفيه '+Number(S.meta.entriesSinceBackup)+' حركة جديدة':'')+
      '. خد نسخة دلوقتي عشان الداتا متضيعش لو الموبايل باظ.'+
      '<button class="btn sm" style="width:100%" data-act="goBackup">اعمل نسخة دلوقتي</button></div>';
  }
  html+='<button class="btn" data-act="newCustomer">+ زبون جديد</button>'+
    '<input type="search" id="q" placeholder="دوّر باسم الزبون أو رقمه" value="'+esc(view.q)+'" autocomplete="off">';
  html+='<div class="filterbar">'+
    [['all','الكل'],['30','متأخر +30 يوم'],['60','+60 يوم'],['90','+90 يوم']].map(function(f){
      return '<button data-act="ageFilter" data-id="'+f[0]+'" class="'+(view.age===f[0]?'on':'')+'">'+f[1]+'</button>';
    }).join('')+
  '</div>'+
  '<div style="margin:0 0 6px">'+
    '<button data-act="sortAge" class="chip '+(view.sort==='age'?'warn':'ok')+'" style="margin:0">ترتيب: '+(view.sort==='age'?'الأقدم ديناً':'الأكبر مبلغاً')+'</button>'+
  '</div>';
  html+='<div id="custList" style="margin-top:4px">'+custRows()+'</div>';
  return html;
}

function customerView(id){
  var c=cust(id);
  if(!c)return '<div class="empty">الزبون مش موجود</div>';
  var b=bal(id);
  var ents=entriesOf(id).slice().sort(function(a,z){
    var d=String(z.date||'').localeCompare(String(a.date||''));
    return d!==0?d:((z.createdAt||0)-(a.createdAt||0));
  });
  var hist=ents.map(function(e){
    var isDebt=e.type==='debt';
    return '<div class="hrow tap" role="button" tabindex="0" aria-label="تعديل حركة" data-act="editEntry" data-id="'+esc(e.id)+'">'+
      '<div class="d">'+dstr(e.date)+'</div>'+
      '<div class="t">'+esc(e.note||(isDebt?'آجل':'دفعة'))+'</div>'+
      '<div class="amt '+(isDebt?'debt':'pay')+'">'+(isDebt?'+':'-')+fmtMoney(e.amount)+'</div>'+
      '<button class="x" data-act="delEntry" data-id="'+esc(e.id)+'" aria-label="امسح">✕</button>'+
    '</div>';
  }).join('');
  var balLine;
  if(b>0)balLine='عليه دلوقتي <span dir="ltr">'+fmtMoney(b)+'</span> ج.م';
  else if(b<0)balLine='دفع زيادة <span dir="ltr">'+fmtMoney(-b)+'</span> ج.م';
  else balLine='حسابه متسدد';
  return '<div class="topcard">'+
      '<div style="font-size:21px;font-weight:900">'+esc(c.name)+'</div>'+
      (c.phone?'<div style="direction:ltr;text-align:right;color:#5b6b62;font-size:14px;margin-top:3px">'+esc(c.phone)+'</div>':'')+
      (c.note?'<div class="meta">'+esc(c.note)+'</div>':'')+
      '<div class="big" style="font-size:25px;margin-top:12px">'+balLine+'</div>'+
      ((b>0||c.promiseDate)?
        '<div class="meta">'+(b>0?(agingInfo(c.id).days==null?'':'أقدم دين '+agingInfo(c.id).days+' يوم'):'')+
        (c.promiseDate?((b>0)?' · ':'')+'وعد السداد '+dstr(c.promiseDate):'')+'</div>':'')+
    '</div>'+
    '<div class="row2">'+
      '<button class="btn" data-act="newDebt" data-id="'+esc(c.id)+'">+ آجل</button>'+
      '<button class="btn ghost" data-act="newPayment" data-id="'+esc(c.id)+'">دفعة</button>'+
    '</div>'+
    '<div class="row2">'+
      '<button class="btn grey" data-act="editPromise" data-id="'+esc(c.id)+'">'+(c.promiseDate?'وعد السداد':'وعد بالسداد')+'</button>'+
      '<button class="btn grey" data-act="openStatement" data-id="'+esc(c.id)+'">كشف حساب</button>'+
    '</div>'+
    '<button class="btn wa" data-act="remind" data-id="'+esc(c.id)+'">فكّره على واتساب</button>'+
    '<div class="card" style="padding:6px 14px">'+
      '<div style="font-size:13px;font-weight:900;color:#3f4f46;padding:10px 0 2px">الحساب <span style="font-weight:700;color:#7b8b82;font-size:12px">(اضغط على أي حركة تعدّلها)</span></div>'+
      (hist||'<div class="empty" style="padding:10px 0 16px">مفيش حركات لسه</div>')+
    '</div>'+
    '<button class="btn grey" data-act="editCustomer" data-id="'+esc(c.id)+'">تعديل بيانات الزبون</button>';
}

function customerForm(id){
  var c=id?cust(id):null;
  return '<div class="card">'+
      '<label class="fld"><span>اسم الزبون</span><input type="text" id="fName" value="'+esc(c?c.name:'')+'" placeholder="مثال: عم صابر"></label>'+
      '<label class="fld"><span>رقم الموبايل (اختياري)</span><input type="tel" id="fPhone" inputmode="tel" dir="ltr" style="text-align:right" value="'+esc(c?c.phone:'')+'" placeholder="01xxxxxxxxx"></label>'+
      '<label class="fld"><span>ملاحظة (اختياري)</span><input type="text" id="fNote" value="'+esc(c?c.note:'')+'" placeholder="مثال: جارنا في الشارع"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveCustomer" data-id="'+esc(c?c.id:'')+'">حفظ</button>'+
    (c?'<button class="btn red" data-act="delCustomer" data-id="'+esc(c.id)+'">امسح الزبون</button>':'');
}

/* فورم الحركة: بيستخدم في الإضافة وفي التعديل */
function entryForm(id,type,entryId){
  var c=cust(id);
  if(!c)return '<div class="empty">الزبون مش موجود</div>';
  var e=entryId?entry(entryId):null;
  var isDebt=(e?e.type:type)==='debt';
  var b=bal(id);
  var title=(e?'تعديل حركة':'')+(e?' — ':'')+(isDebt?'آجل':'دفعة');
  return '<div class="topcard" style="margin-bottom:0">'+
      '<div class="lbl">'+title+' — '+esc(c.name)+'</div>'+
      '<div class="meta">'+(b>0?'عليه دلوقتي '+fmtMoney(b)+' ج.م':(b<0?'دفع زيادة '+fmtMoney(-b)+' ج.م':'حسابه متسدد'))+'</div>'+
    '</div>'+
    '<div class="card">'+
      '<label class="fld"><span>المبلغ (جنيه)</span>'+
        '<input type="text" id="fAmount" inputmode="decimal" dir="ltr" style="text-align:right;font-size:24px;font-weight:900" value="'+(e?piToInput(e.amount):'')+'" placeholder="0"></label>'+
      '<label class="fld"><span>التاريخ</span><input type="date" id="fDate" value="'+(e?esc(e.date):today())+'"></label>'+
      '<label class="fld"><span>'+(isDebt?'الحاجة اللي خدها (اختياري)':'ملاحظة (اختياري)')+'</span>'+
        '<input type="text" id="fNote" value="'+esc(e?e.note:'')+'" placeholder="'+(isDebt?'مثال: طقم كوبايات':'مثال: دفع كاش')+'"></label>'+
    '</div>'+
    ((type==='payment')?boxPickerHtml(formBox,'formBox'):'')+
    '<button class="btn" data-act="saveEntry" data-id="'+esc(id)+'" data-type="'+(isDebt?'debt':'payment')+'" data-entry="'+esc(e?e.id:'')+'">'+(e?'حفظ التعديل':(isDebt?'سجّل الآجل':'سجّل الدفعة'))+'</button>';
}

/* ---------- التحصيل: أعمار الديون + الوعود + كشف الحساب ---------- */

function agePill(c){
  var b=bal(c.id);
  if(b<=0)return '';
  var ag=agingInfo(c.id), d=ag.days;
  if(d==null)return '';
  var cls=(d>=60)?'hot':((d>=30)?'warn':'ok');
  var txt=(d<=0?'دين النهاردة':('أقدم دين '+d+' يوم'));
  return '<span class="agepill '+cls+'">'+txt+'</span>';
}
function promiseBadge(c){
  if(!c.promiseDate)return '';
  var st=promiseState(c);
  if(st==='due')return '<span class="agepill hot">وعد فات معاده</span>';
  if(st==='today')return '<span class="agepill warn">وعد النهاردة</span>';
  return '<span class="agepill ok">وعد '+dstr(c.promiseDate)+'</span>';
}
function promisesView(){
  var withP=[];
  for(var i=0;i<S.customers.length;i++){
    var c=S.customers[i];
    if(!c.promiseDate)continue;
    if(bal(c.id)<=0)continue;
    withP.push(c);
  }
  withP.sort(function(a,b){return String(a.promiseDate).localeCompare(String(b.promiseDate));});
  var due=[],tod=[],later=[];
  withP.forEach(function(c){
    var st=promiseState(c);
    if(st==='due')due.push(c);else if(st==='today')tod.push(c);else later.push(c);
  });
  function block(title,list,hot){
    if(!list.length)return '';
    return '<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">'+title+' ('+list.length+')</div>'+
      list.map(function(c){
        return '<div class="hrow tap" role="button" tabindex="0" data-act="open" data-id="'+esc(c.id)+'">'+
          '<div class="d">'+dstr(c.promiseDate)+'</div>'+
          '<div class="t">'+esc(c.name)+'</div>'+
          '<div class="amt'+(hot?' debt':'')+'">'+fmtMoney(bal(c.id))+'</div>'+
        '</div>';
      }).join('')+'</div>';
  }
  var html=block('فات معاده',due,true)+block('النهاردة',tod,false)+block('بعد كده',later,false);
  if(!html){
    html='<div class="empty">مفيش مواعيد سداد مسجلة.<br>افتح حساب أي زبون وحدد «وعد بالسداد».</div>';
  }else{
    html+='<button class="btn wa" data-act="runReminders">ذكّر المتأخرين واحدة واحدة</button>';
  }
  return html;
}
function promiseForm(id){
  var c=cust(id);if(!c)return '<div class="empty">الزبون مش موجود</div>';
  return '<div class="topcard" style="margin-bottom:0"><div class="lbl">وعد بالسداد — '+esc(c.name)+'</div>'+
      '<div class="meta">عليه دلوقتي '+fmtMoney(bal(id))+' ج.م</div></div>'+
    '<div class="card"><label class="fld"><span>الزبون وعد يسدد في</span>'+
      '<input type="date" id="pDate" value="'+esc(c.promiseDate||today())+'"></label>'+
      '<div class="note" style="margin-top:8px">التاريخ ده بيظهرلك في «مواعيد السداد»، ولو عدّى بيطلعلك تنبيه في أول التطبيق.</div></div>'+
    '<button class="btn" data-act="savePromise" data-id="'+esc(id)+'">حفظ الوعد</button>'+
    (c.promiseDate?'<button class="btn grey" data-act="clearPromise" data-id="'+esc(id)+'">امسح الوعد</button>':'');
}
function reminderRunView(){
  var list=run.list||[];
  if(!list.length)return '<div class="empty">مفيش حد متأخر دلوقتي.<br>كل الحسابات مظبوطة أو لسه مكملتش 30 يوم.</div>';
  if(run.i>=list.length){
    return '<div class="topcard" style="text-align:center"><div class="okmark">'+ICO_OK_BIG+'</div>'+
      '<div class="lbl" style="margin-top:8px">خلصت التذكيرات</div>'+
      '<div class="meta">'+list.length+' زبون</div></div>'+
      '<button class="btn" data-act="doneRun">تم</button>';
  }
  var c=list[run.i], ag=agingInfo(c.id), b=bal(c.id), tone=run.tone||'soft';
  var tonesHtml=TONES.map(function(t){
    return '<button data-act="runTone" data-id="'+t.id+'" class="'+(tone===t.id?'on':'')+'">'+t.label+'</button>';
  }).join('');
  return '<div class="topcard">'+
      '<div style="font-size:20px;font-weight:900">'+esc(c.name)+'</div>'+
      '<div class="big" style="font-size:25px;margin-top:8px"><span dir="ltr">'+fmtMoney(b)+'</span> <small>ج.م</small></div>'+
      '<div class="meta">'+(ag.days==null?'':('أقدم دين '+ag.days+' يوم'))+(c.promiseDate?(' · وعد '+dstr(c.promiseDate)):'')+'</div>'+
      (c.lastReminderAt?('<div class="meta">آخر تذكير '+agoText(c.lastReminderAt)+'</div>'):'')+
    '</div>'+
    '<div class="seg">'+tonesHtml+'</div>'+
    '<div class="card"><div style="font-size:12.5px;color:#6b7a72;font-weight:900;margin-bottom:6px">الرسالة اللي هتتبعت</div>'+
      '<div style="font-size:14px;line-height:1.9;white-space:pre-wrap">'+esc(reminderText(c,tone))+'</div></div>'+
    '<button class="btn wa" data-act="runSend" data-id="'+esc(c.id)+'">ابعت واتساب لـ '+esc(c.name)+'</button>'+
    '<button class="btn grey" data-act="runSkip">تخطى ده</button>';
}
function statementView(id){
  var c=cust(id);if(!c)return '<div class="empty">الزبون مش موجود</div>';
  var b=bal(id), ag=agingInfo(id);
  var ents=entriesOf(id).slice().sort(function(a,z){
    var d=String(a.date||'').localeCompare(String(z.date||''));
    return d!==0?d:((a.createdAt||0)-(z.createdAt||0));
  });
  var rows=ents.map(function(e){
    var isDebt=e.type==='debt';
    return '<div class="r"><span class="d">'+dstr(e.date)+'</span>'+
      '<span class="t">'+esc(e.note||(isDebt?'آجل':'دفعة'))+'</span>'+
      '<span class="a '+(isDebt?'debt':'pay')+'">'+(isDebt?'+':'-')+fmtMoney(e.amount)+'</span></div>';
  }).join('');
  var balLine;
  if(b>0)balLine='عليه <span dir="ltr">'+fmtMoney(b)+'</span> ج.م';
  else if(b<0)balLine='دفع زيادة <span dir="ltr">'+fmtMoney(-b)+'</span> ج.م';
  else balLine='حسابه متسدد';
  return '<div class="topcard">'+
      '<div style="font-size:21px;font-weight:900">'+esc(c.name)+'</div>'+
      (c.phone?'<div style="direction:ltr;text-align:right;color:#5b6b62;font-size:14px;margin-top:3px">'+esc(c.phone)+'</div>':'')+
      '<div class="big" style="font-size:25px;margin-top:12px">'+balLine+'</div>'+
      '<div class="meta">'+(ag.days==null?'مفيش دين مفتوح':('أقدم دين '+ag.days+' يوم'))+'</div>'+
    '</div>'+
    '<div class="card st">'+(rows||'<div class="empty" style="padding:10px 0 16px">مفيش حركات لسه</div>')+'</div>'+
    '<button class="btn wa" data-act="stImage" data-id="'+esc(id)+'">🖼️ ابعت الكشف صورة واتساب</button>'+
    '<button class="btn ghost" data-act="stText" data-id="'+esc(id)+'">📄 ابعت الكشف نص واتساب</button>'+
    '<button class="btn grey" data-act="stPrint" data-id="'+esc(id)+'">🖨️ طباعة / حفظ PDF</button>';
}

function stockView(){
  var low=lowStock();
  var html='';
  if(low.length){
    html+='<div class="banner"><b>فيه '+low.length+' صنف ناقص</b>'+
      low.slice(0,3).map(function(it){return esc(it.name)+' ('+esc(it.qty)+')';}).join(' · ')+(low.length>3?' وكمان':'')+
      ' — زوّد الكمية أو غيّر الحد الأدنى من تعديل الصنف.</div>';
  }
  html+='<div class="salebar">'+
      '<button class="btn" data-act="newSale">🛒 بيع جديد</button>'+
      '<button class="btn grey" data-act="newItem">+ صنف</button>'+
    '</div>';
  var ts=todaySales();
  if(ts.length){
    html+='<div class="card" style="padding:10px 14px">'+
      '<div class="kv"><span class="k">مبيعات النهاردة ('+ts.length+' بيعة)</span><span class="v">'+fmtMoney(sumOf(ts,'total'))+' ج.م</span></div>'+
      '<div class="kv"><span class="k">ربح النهاردة</span><span class="v">'+fmtMoney(sumOf(ts,'profit'))+' ج.م</span></div>'+
      '<button class="btn sm" style="width:100%;margin-top:10px" data-act="allSales">آخر المبيعات</button>'+
    '</div>';
  }else if(S.sales.length){
    html+='<button class="btn grey" data-act="allSales">آخر المبيعات</button>';
  }
  var rows=S.items.map(function(it){
    var isLow=Number(it.minQty)>0&&Number(it.qty)<=Number(it.minQty);
    return '<div class="row">'+
      '<div class="info" role="button" tabindex="0" aria-label="تعديل '+esc(it.name)+'" data-act="editItem" data-id="'+esc(it.id)+'">'+
        (it.img?'<img class="thumb" src="'+esc(it.img)+'" alt="">':'')+
        '<div class="nm">'+esc(it.name)+(isLow?' <span class="badge low">ناقص</span>':'')+'</div>'+
        '<div class="pr">'+fmtMoney(it.price)+' ج.م'+
          (Number(it.cost)>0?' · تكلفة '+fmtMoney(it.cost):'')+
          (Number(it.minQty)>0?' · حد '+esc(it.minQty):'')+'</div>'+
      '</div>'+
      '<div class="qty">'+
        '<button data-act="qtyMinus" data-id="'+esc(it.id)+'" aria-label="ناقص">−</button>'+
        '<b dir="ltr">'+esc(fmtQty(it.qty))+'</b>'+
        '<button data-act="qtyPlus" data-id="'+esc(it.id)+'" aria-label="زائد">+</button>'+
      '</div>'+
    '</div>';
  }).join('');
  return html+(rows||'<div class="empty">مفيش أصناف لسه.<br>اضغط «صنف» وابدأ تكتب اللي عندك.</div>');
}
var pendingImg=null, pendingImgId=null;
function itemForm(id){
  var it=id?item(id):null;
  if(pendingImgId!==(id||'new')){pendingImg=null;pendingImgId=id||'new';}
  var img=(pendingImg!==null)?pendingImg:(it&&it.img?it.img:'');
  return '<div class="card">'+
      '<div class="thumbrow">'+
        (img?'<img class="thumb big" id="iImgPrev" src="'+esc(img)+'" alt="">':'<img class="thumb big" id="iImgPrev" src="" alt="" style="display:none">')+
        '<div style="flex:1">'+
          '<label class="btn grey sm" style="display:inline-block;text-align:center">📷 صورة الصنف<input type="file" id="iImg" accept="image/*" hidden></label>'+
          (img?'<button class="btn ghost sm" style="margin-right:8px" data-act="dropImg">امسح الصورة</button>':'')+
        '</div>'+
      '</div>'+
      '<div class="note" style="margin-top:6px">الصورة بتتصغّر على الموبايل قبل ما تتخزن، عشان تفتكر الصنف بسرعة.</div>'+
      '<label class="fld"><span>اسم الصنف</span><input type="text" id="iName" value="'+esc(it?it.name:'')+'" placeholder="مثال: كوباية سيراميك"></label>'+
      '<label class="fld"><span>الكمية في المخزن</span><input type="text" id="iQty" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(it?esc(fmtQty(it.qty)):'0')+'" placeholder="0"></label>'+
      '<label class="fld"><span>سعر البيع (جنيه)</span><input type="text" id="iPrice" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(it?piToInput(it.price):'0')+'"></label>'+
      '<label class="fld"><span>سعر التكلفة (جنيه) — اختياري</span><input type="text" id="iCost" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(it?piToInput(it.cost||0):'0')+'" placeholder="0"></label>'+
      '<label class="fld"><span>حد التنبيه «ناقص» — اختياري</span><input type="text" id="iMin" inputmode="numeric" dir="ltr" style="text-align:right" value="'+(it?esc(it.minQty||0):'0')+'" placeholder="0"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveItem" data-id="'+esc(it?it.id:'')+'">حفظ</button>'+
    (it?'<button class="btn red" data-act="delItem" data-id="'+esc(it.id)+'">امسح الصنف</button>':'');
}

/* ---------- البيع ---------- */
var draft=null;
function draftNew(){
  draft={qty:Object.create(null),customerId:'',mode:'cash',paidText:'',q:'',limit:PAGE_SIZE};
}
function draftQty(id){return draft&&draft.qty[id]?q3(draft.qty[id]):0;}
function draftLines(){
  var out=[];
  for(var k in draft.qty){
    if(draft.qty[k]>0){
      var it=item(k);
      if(it)out.push({it:it,qty:draft.qty[k]});
    }
  }
  return out;
}
function draftTotal(){
  var t=0,ls=draftLines();
  for(var i=0;i<ls.length;i++)t+=ls[i].it.price*ls[i].qty;
  return t;
}
function draftProfit(){
  var t=0,ls=draftLines();
  for(var i=0;i<ls.length;i++)t+=(ls[i].it.price-(Number(ls[i].it.cost)||0))*ls[i].qty;
  return t;
}
function draftCust(){return draft&&draft.customerId?cust(draft.customerId):null;}

function saleItemsHtml(){
  var q=normalizeDigits(draft.q||'').trim().toLowerCase();
  var list=S.items.filter(function(it){
    if(!q)return true;
    return String(it.name||'').toLowerCase().indexOf(q)>-1;
  });
  list.sort(function(a,b){
    var da=draftQty(a.id)>0?0:1, db=draftQty(b.id)>0?0:1;
    if(da!==db)return da-db;
    return String(a.name).localeCompare(String(b.name),'ar');
  });
  var shown=list.slice(0,draft.limit);
  if(!shown.length)return '<div class="empty">'+(q?'مفيش صنف بالاسم ده':'لسه مفيش أصناف في المخزن.<br>ضيف أصناف من تاب المخزن.')+'</div>';
  var html=shown.map(function(it){
    var n=draftQty(it.id), stock=Number(it.qty)||0;
    return '<div class="line">'+
      '<div class="ln" role="button" tabindex="0" aria-label="ضيف '+esc(it.name)+'" data-act="salePlus" data-id="'+esc(it.id)+'">'+
        (it.img?'<img class="thumb" src="'+esc(it.img)+'" alt="">':'')+
        '<b>'+esc(it.name)+'</b>'+
        '<span>'+fmtMoney(it.price)+' ج.م · متاح '+esc(fmtQty(stock))+'</span>'+
      '</div>'+
      '<div class="qty">'+
        (n>0?'<button data-act="saleMinus" data-id="'+esc(it.id)+'" aria-label="قلل">−</button><b dir="ltr">'+n+'</b>':'')+
        '<button data-act="salePlus" data-id="'+esc(it.id)+'" aria-label="زوّد"'+((n>=stock||stock<=0)?' style="opacity:.35"':'')+'>+</button>'+
      '</div>'+
    '</div>';
  }).join('');
  if(list.length>shown.length)html+='<button class="btn grey" data-act="saleMore">عرض المزيد ('+(list.length-shown.length)+' فاضل)</button>';
  return html;
}

function saleView(){
  if(!draft)draftNew();
  var c=draftCust();
  var html='';
  html+='<div class="pick '+(c?'on':'')+'" role="button" tabindex="0" data-act="pickCustomer">'+
      '<div style="min-width:0">'+
        '<div style="font-weight:900;font-size:15px">'+(c?esc(c.name):'زبون نقدي')+'</div>'+
        '<div style="font-size:12.5px;color:#6b7a72;margin-top:3px">'+(c?(c.phone?esc(c.phone):'من غير رقم'):'من غير اسم — كاش')+'</div>'+
      '</div>'+
      '<div style="font-size:13px;font-weight:900;color:#0f5132;white-space:nowrap">تغيير</div>'+
    '</div>';
  var lines=draftLines();
  if(lines.length){
    html+='<div class="card" style="padding:6px 14px">'+
      lines.map(function(l){
        return '<div class="hrow"><div class="t">'+esc(l.it.name)+'</div>'+
          '<input class="lq" data-id="'+esc(l.it.id)+'" inputmode="decimal" dir="ltr" value="'+esc(fmtQty(l.qty))+'">'+
          '<div class="amt" data-amt="'+esc(l.it.id)+'">'+fmtMoney(Math.round(l.it.price*l.qty))+'</div></div>';
      }).join('')+'</div>';
  }
  html+='<input type="search" id="sq" placeholder="دوّر على صنف" value="'+esc(draft.q)+'" autocomplete="off">'+
    '<button class="btn grey sm" style="width:100%;margin-top:8px" data-act="quickItem">+ صنف جديد من غير ما تخرج</button>'+
    '<div id="saleList" style="margin-top:8px">'+saleItemsHtml()+'</div>';
  html+='<div class="seg">'+
    '<button data-act="saleMode" data-id="cash" class="'+(draft.mode==='cash'?'on':'')+'">كاش</button>'+
    '<button data-act="saleMode" data-id="credit" class="'+(draft.mode==='credit'?'on':'')+'">آجل</button>'+
    '<button data-act="saleMode" data-id="part" class="'+(draft.mode==='part'?'on':'')+'">جزء كاش</button>'+
  '</div>';
  if(S.boxes.length>1&&draft.mode!=='credit'){
    var curB=draft.boxId||defaultBoxId();
    html+='<div class="seg" style="margin-top:8px;flex-wrap:wrap">'+S.boxes.map(function(b){
      return '<button data-act="saleBox" data-id="'+esc(b.id)+'" class="'+(b.id===curB?'on':'')+'">'+esc(b.name)+'</button>';
    }).join('')+'</div>';
  }
  if(draft.mode==='part'){
    html+='<div class="card" style="padding:12px 14px">'+
      '<label class="fld" style="margin:0"><span>المدفوع كاش (جنيه)</span>'+
      '<input type="text" id="sPaid" inputmode="decimal" dir="ltr" style="text-align:right;font-size:20px;font-weight:900" value="'+esc(draft.paidText)+'" placeholder="0"></label>'+
      '</div>';
  }
  var tot=draftTotal();
  html+='<div class="totalbar"><div class="tt" id="sTot">الإجمالي <span dir="ltr">'+fmtMoney(tot)+'</span> ج.م</div>'+
    '<button class="btn" data-act="saveSale">تم البيع</button></div>';
  return html;
}

/* صنف سريع: نفس فورم الصنف بس بيحفظ ويرجعك للسلة */
function quickItemForm(){
  return '<div class="topcard" style="margin-bottom:0"><div class="lbl">صنف سريع</div>'+
      '<div class="meta">اتضاف في المخزن على طول، والسلة اللي في شاشة البيع زي ما هي.</div></div>'+
    '<div class="card">'+
      '<label class="fld"><span>اسم الصنف</span><input type="text" id="qName" placeholder="مثال: كوباية سيراميك" autocomplete="off"></label>'+
      '<label class="fld"><span>سعر البيع (جنيه)</span><input type="text" id="qPrice" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
      '<label class="fld"><span>الكمية اللي عندك (اختياري)</span><input type="text" id="qQty" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
      '<label class="fld"><span>سعر التكلفة (جنيه) — اختياري</span><input type="text" id="qCost" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveQuickItem">حفظ وإضافة للسلة</button>'+
    '<button class="btn ghost" data-act="backToSale">رجوع للسلة</button>';
}
function saveQuickItem(){
  var nEl=document.getElementById('qName');
  var name=normalizeDigits(nEl.value||'').trim();
  var price=Math.max(0,toPiasters(document.getElementById('qPrice').value||''));
  var qty=q3(Math.max(0,toNum((document.getElementById('qQty')||{}).value||'')));
  var cost=Math.max(0,toPiasters((document.getElementById('qCost')||{}).value||''));
  if(!name){toast('اكتب اسم الصنف');nEl.focus();return;}
  if(!(price>0)){toast('اكتب سعر البيع');return;}
  var it={id:uid(),name:name,qty:qty,price:price,cost:cost,minQty:0,img:'',createdAt:Date.now(),updatedAt:Date.now()};
  S.items.push(it);
  putItem(it);
  if(!draft)draftNew();
  draft.qty[it.id]=1;
  toast('الصنف اتضاف للسلة');
  go('sale');
}

function pickCustView(){
  var q=normalizeDigits(draft&&draft.q2?draft.q2:'').trim().toLowerCase();
  var list=custFiltered2(q);
  var html='<div class="pick '+(draft&&!draft.customerId?'on':'')+'" role="button" tabindex="0" data-act="pickCash">'+
      '<div><div style="font-weight:900;font-size:15px">زبون نقدي</div>'+
      '<div style="font-size:12.5px;color:#6b7a72;margin-top:3px">من غير اسم — الدفع كاش</div></div>'+
    '</div>'+
    '<input type="search" id="cq" placeholder="دوّر باسم الزبون أو رقمه" value="'+esc(draft&&draft.q2?draft.q2:'')+'" autocomplete="off">'+
    '<div id="custPick" style="margin-top:8px">';
  if(!list.length)html+='<div class="empty">مفيش زبون بالاسم ده</div>';
  else{
    html+=list.slice(0,80).map(function(c){
      return '<div class="row tap" role="button" tabindex="0" data-act="pickOne" data-id="'+esc(c.id)+'">'+
        '<div class="info"><div class="nm">'+esc(c.name)+'</div>'+
        '<div class="cd">'+(c.phone?esc(c.phone):'من غير رقم')+'</div></div>'+
        '<div class="badge '+(bal(c.id)>0?'b-owed':'b-ok')+'">'+(bal(c.id)>0?fmtMoney(bal(c.id))+' ج.م':'مسدد')+'</div>'+
      '</div>';
    }).join('');
  }
  html+='</div>';
  return html;
}
function custFiltered2(q){
  var out=[];
  var qd=String(q||'').replace(/\D/g,'');
  for(var i=0;i<S.customers.length;i++){
    var c=S.customers[i];
    if(q){
      var nm=String(c.name||'').toLowerCase();
      var ph=normalizeDigits(c.phone||'').replace(/\D/g,'');
      if(nm.indexOf(q)===-1&&!(qd&&ph.indexOf(qd)>-1))continue;
    }
    out.push(c);
  }
  out.sort(function(a,b){return String(a.name).localeCompare(String(b.name),'ar');});
  return out;
}

function receiptHtml(s){
  var html='<div class="recv">'+
    '<div class="r" style="font-weight:900"><span>'+esc(S.shop||'المحل')+'</span><span>'+dstr(s.date)+'</span></div>';
  if(s.customerName)html+='<div class="r"><span>الزبون</span><span>'+esc(s.customerName)+'</span></div>';
  (s.lines||[]).forEach(function(l){
    html+='<div class="r"><span class="nm">'+esc(l.name)+' × '+l.qty+'</span><span class="amt">'+fmtMoney(l.price*l.qty)+'</span></div>';
  });
  html+='<div class="r tot"><span>الإجمالي</span><span class="amt">'+fmtMoney(s.total)+' ج.م</span></div>';
  if(s.paid>0)html+='<div class="r"><span>المدفوع</span><span class="amt">'+fmtMoney(s.paid)+' ج.م</span></div>';
  if(s.due>0)html+='<div class="r"><span>الباقي آجل</span><span class="amt" style="color:#b91c1c">'+fmtMoney(s.due)+' ج.م</span></div>';
  html+='</div>';
  return html;
}

function saleDoneView(id){
  var s=sale(id);
  if(!s)return '<div class="empty">البيعة مش موجودة</div>';
  var c=s.customerId?cust(s.customerId):null;
  return '<div class="topcard" style="text-align:center">'+
      '<div class="okmark">'+ICO_OK_BIG+'</div>'+
      '<div class="lbl" style="margin-top:8px">تم البيع</div>'+
      '<div class="big flex" style="justify-content:center"><span dir="ltr">'+fmtMoney(s.total)+'</span> <small>ج.م</small></div>'+
      '<div class="meta">'+(s.paid>0?'مدفوع '+fmtMoney(s.paid)+' ج.م':'كله آجل')+(s.due>0?' · الباقي '+fmtMoney(s.due)+' ج.م':'')+'</div>'+
      (Number(s.profit)>0?'<div class="meta">الربح: '+fmtMoney(s.profit)+' ج.م</div>':'')+
    '</div>'+
    '<div class="card">'+receiptHtml(s)+'</div>'+
    '<button class="btn wa" data-act="invText" data-id="'+esc(s.id)+'">📄 ابعت الفاتورة نص واتساب</button>'+
    '<button class="btn ghost" data-act="invImage" data-id="'+esc(s.id)+'">🖼️ ابعت صورة الفاتورة</button>'+
    '<button class="btn grey" data-act="doneSale">تم</button>';
}

function salesView(){
  if(!S.sales.length)return '<div class="empty">مفيش مبيعات لسه.<br>ابدأ من «بيع جديد».</div>';
  var list=S.sales.slice().sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0);}).slice(0,60);
  return '<div class="card" style="padding:6px 14px">'+
    list.map(function(s){
      return '<div class="hrow tap" role="button" tabindex="0" data-act="openSale" data-id="'+esc(s.id)+'">'+
        '<div class="d">'+dstr(s.date)+'</div>'+
        '<div class="t">'+esc(s.customerName||'زبون نقدي')+'</div>'+
        '<div class="amt">'+fmtMoney(s.total)+'</div>'+
        (s.due>0?'<div class="amt debt" style="font-size:12px">آجل '+fmtMoney(s.due)+'</div>':'')+
      '</div>';
    }).join('')+'</div>';
}

function saleDetailView(id){
  var s=sale(id);
  if(!s)return '<div class="empty">البيعة مش موجودة</div>';
  return '<div class="card">'+receiptHtml(s)+'</div>'+
    '<div class="card" style="padding:10px 14px">'+
      '<div class="kv"><span class="k">الربح</span><span class="v">'+fmtMoney(s.profit)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">عدد الأصناف</span><span class="v">'+(s.lines||[]).length+'</span></div>'+
    '</div>'+
    '<button class="btn wa" data-act="invText" data-id="'+esc(s.id)+'">📄 ابعت الفاتورة نص واتساب</button>'+
    '<button class="btn ghost" data-act="invImage" data-id="'+esc(s.id)+'">🖼️ صورة الفاتورة</button>'+
    '<button class="btn grey" data-act="goSret" data-id="'+esc(s.id)+'">مرتجع مبيعات (بضاعة رجعت)</button>'+
    '<button class="btn red" data-act="delSale" data-id="'+esc(s.id)+'">امسح البيعة (وترجّع المخزن)</button>';
}

function backupView(){
  var st=S.meta.persistState;
  var stTxt = st==='granted' ? 'محفوظة'
            : st==='denied' ? 'مش مضمونة'
            : st==='unsupported' ? 'ℹ️ مش مدعومة'
            : '… بيتأكد';
  var stNote = st==='granted' ? 'المتصفح وعد إنه ميمسحش البيانات.'
             : 'المتصفح مش ضامن حفظ البيانات لو المساحة قلت — نزّل نسخة احتياطية كل فترة.';
  var last=Number(S.meta.lastBackupAt)||0;
  var since=Number(S.meta.entriesSinceBackup)||0;
  var pinOn=!!S.meta.pinHash;
  var ui=uiState();
  var html='';
  html+='<div class="card">'+
      '<div style="font-size:13.5px;font-weight:900;margin-bottom:4px">المظهر</div>'+
      '<div class="note" style="margin:0 0 8px">الوضع الليلي بيريّح العين بالليل، وحجم الخط بيكبّر الكلام في كل الشاشات.</div>'+
      '<div class="seg" style="margin-bottom:8px">'+
        '<button data-act="uiDark" data-id="0" class="'+(ui.dark?'':'on')+'">☀️ فاتح</button>'+
        '<button data-act="uiDark" data-id="1" class="'+(ui.dark?'on':'')+'">🌙 ليلي</button>'+
      '</div>'+
      '<div class="seg">'+
        '<button data-act="uiFs" data-id="1" class="'+(ui.fs===1?'on':'')+'">خط عادي</button>'+
        '<button data-act="uiFs" data-id="2" class="'+(ui.fs===2?'on':'')+'">كبير</button>'+
        '<button data-act="uiFs" data-id="3" class="'+(ui.fs===3?'on':'')+'">أكبر</button>'+
      '</div>'+
    '</div>';

  if(!isStandalone()){
    html+='<div class="card">'+
        '<div style="font-size:13.5px;font-weight:900;margin-bottom:4px">التطبيق على شاشة الموبايل</div>'+
        '<div class="note" style="margin:0 0 8px">لو ثبّت الدفتر على الشاشة، بيفتح بسرعة وبشكل كامل من غير شريط المتصفح، وبيشتغل من غير نت.</div>'+
        '<button class="btn" id="btnInstall" data-act="install">'+(isIOS()?'إزاي أثبّته على الآيفون':'ثبّت التطبيق على الشاشة')+'</button>'+
      '</div>';
  }

  html+='<div class="card">'+
      '<div style="font-size:13.5px;font-weight:900;margin-bottom:4px">قوالب رسالة الواتساب</div>'+
      '<div class="note" style="margin:0 0 6px">عدّل الكلام اللي بيتبعت للزبون. أي حاجة بين قوسين زي {اسم} أو {مبلغ} أو {أيام} أو {محل} بتتغير لوحدها وقت الإرسال.</div>'+
      TONES.map(function(t){
        return '<div style="font-weight:900;font-size:13px;margin:12px 0 4px">'+t.label+'</div>'+
          '<textarea class="tplbox" id="tpl_'+t.id+'">'+esc(tplOf(t.id))+'</textarea>'+
          '<div class="tplchips">'+
            '<button data-act="tplChip" data-id="'+t.id+'" data-token="{اسم}">+ الاسم</button>'+
            '<button data-act="tplChip" data-id="'+t.id+'" data-token="{مبلغ}">+ المبلغ</button>'+
            '<button data-act="tplChip" data-id="'+t.id+'" data-token="{أيام}">+ الأيام</button>'+
            '<button data-act="tplChip" data-id="'+t.id+'" data-token="{محل}">+ اسم المحل</button>'+
          '</div>';
      }).join('')+
      '<button class="btn sm" style="width:100%;margin-top:4px" data-act="saveTpls">حفظ القوالب</button>'+
      '<button class="btn ghost sm" style="width:100%;margin-top:8px" data-act="resetTpls">رجّع القوالب الأصلية</button>'+
    '</div>';

  html+='<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>اسم المحل (بيظهر في رسالة الواتساب)</span><input type="text" id="bShop" value="'+esc(S.shop)+'"></label>'+
      '<button class="btn sm" style="width:100%;margin-top:12px" data-act="saveShop">حفظ الاسم</button>'+
    '</div>';

  html+='<div class="card">'+
      '<div style="font-size:13.5px;font-weight:900;margin-bottom:4px">حالة الحماية</div>'+
      '<div class="kv"><span class="k">مكان التخزين</span><span class="v">'+(storageMode==='idb'?'IndexedDB':'تخزين بديل (محدود)')+'</span></div>'+
      '<div class="kv"><span class="k">حماية البيانات</span><span class="v">'+stTxt+'</span></div>'+
      (usageText?'<div class="kv"><span class="k">المساحة المستخدمة</span><span class="v" dir="ltr">'+esc(usageText)+'</span></div>':'')+
      '<div class="note" style="margin-top:10px">'+stNote+'<br>البيانات متخزنة على الموبايل ده بس، مفيش سيرفر. لو مسحت بيانات المتصفح أو غيّرت الموبايل لازم ترجّع من نسخة احتياطية.</div>'+
    '</div>';

  html+='<div class="card">'+
      '<div style="font-size:13.5px;font-weight:900;margin-bottom:4px">النسخة الاحتياطية</div>'+
      '<div class="kv"><span class="k">آخر نسخة</span><span class="v">'+(last?dstr(new Date(last).toISOString().slice(0,10))+' ('+agoText(last)+')':'ولا مرة')+'</span></div>'+
      '<div class="kv"><span class="k">حركات من غير نسخة (تذكير عند '+BACKUP_ENTRIES+')</span><span class="v">'+since+'</span></div>'+
      (backupDue()?'<div class="banner" style="margin:10px 0 0"><b>وقت النسخة</b>خد نسخة دلوقتي وابعتھا لنفسك على واتساب أو درايف.</div>':'')+
    '</div>';

  html+='<button class="btn" data-act="share">📤 ابعت نسخة احتياطية (واتساب/درايف)</button>'+
    '<button class="btn grey" data-act="export">⬇ نزّل النسخة على الموبايل</button>'+
    '<label class="btn ghost" style="text-align:center;display:block">⬆ رجّع من نسخة احتياطية<input type="file" id="imp" accept=".json,application/json" hidden></label>';

  html+='<div class="card">'+
      '<div style="font-size:13.5px;font-weight:900;margin-bottom:4px">قفل التطبيق</div>'+
      '<button class="btn grey" style="margin-bottom:8px" data-act="openBoxes">💰 الخزاين والأرصدة</button>'+
      '<button class="btn grey" style="margin-bottom:8px" data-act="openAcc">📊 المحاسبة والتقارير المالية</button>'+
      '<div class="kv"><span class="k">قفل بـ PIN</span><span class="v">'+(pinOn?'شغال':'مقفول')+'</span></div>'+
      '<div class="kv"><span class="k">فتح بالبصمة</span><span class="v">'+(bioOn()?'شغال':'مقفول')+'</span></div>'+
      (pinOn
        ? '<button class="btn grey" style="margin-top:12px" data-act="lockNow">اقفل التطبيق دلوقتي</button>'+
          '<button class="btn ghost" data-act="pinChange">تغيير الـ PIN</button>'
        : '<button class="btn" style="margin-top:12px" data-act="pinSet">شغّل قفل بـ PIN (4 أرقام)</button>')+
      (bioOn()
        ? '<button class="btn red" data-act="bioRemove">إلغاء البصمة</button>'
        : '<button class="btn ghost" data-act="bioEnroll">👆 شغّل الفتح بالبصمة</button>')+
      (pinOn||bioOn()
        ? '<button class="btn red" data-act="pinRemove">إلغاء القفل بالكامل</button>'
        : '')+
      '<div class="note" style="margin-top:8px">'+
        (pinOn||bioOn()
          ? 'القفل بيمنع أي حد يفتح الدفتر من غير الرقم أو البصمة. مش بيشفّر البيانات نفسها.'
          : 'القفل اختياري — تقدر تفتح التطبيق بالبصمة أو بـ 4 أرقام أو تسيبه من غير قفل خالص.')+
        (bioOn()?'':'<br>البصمة بتشتغل لو موبايلك فيه قفل شاشة ومتصفحك بيدعمها؛ لو مش متاحة، الـ PIN بيفضل شغال.')+
      '</div>'+
    '</div>';

  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">البيانات فين؟</div>'+
      '<div class="note">كل حاجة متخزنة على الموبايل ده بس، والتطبيق شغال من غير نت.<br>نزّل نسخة احتياطية كل فترة، وخصوصاً قبل ما تمسح بيانات المتصفح أو تغيّر الموبايل. ملف النسخة بيفتح في أي تطبيق تاني وبيترجع منه في أي وقت.</div>'+
    '</div>';
  return html;
}

/* ============================================================
   5-ب) المرحلة 4: شاشة النهارده + المصروفات + التقارير + CSV
   ============================================================ */

var EXP_CATS=['بضاعة','إيجار','كهربا ومياه','مواصلات','مرتبات','نضافة','مصاريف شخصية','أخرى'];
var MONTHS_AR=['يناير','فبراير','مارس','ابريل','مايو','يونيو','يوليو','اغسطس','سبتمبر','اكتوبر','نوفمبر','ديسمبر'];

function monthKey(d){return d.getFullYear()+'-'+pad2(d.getMonth()+1);}
function monthStart(m){return String(m)+'-01';}
function monthEnd(m){
  var p=String(m).split('-');
  var d=new Date(Number(p[0]),Number(p[1]),0);
  return String(m)+'-'+pad2(d.getDate());
}
/* ---------- شاشات المحاسبة ---------- */
function accHomeView(){
  var tb=trialBalance();
  var inc=incomeStatement(monthStart(thisMonth()),today());
  var bs=balanceSheet();
  var html='<div class="topcard"><div class="lbl">ميزان المراجعة</div>'+
      '<div class="big">'+(tb.balanced?('متوازن '+ICO_OK):('فيه فرق '+ICO_WARN))+'</div>'+
      '<div class="meta">مدين '+fmtMoney(tb.debit)+' · دائن '+fmtMoney(tb.credit)+' ج.م</div></div>';
  html+='<div class="card">'+
      '<div class="kv"><span class="k">إيرادات الشهر</span><span class="v">'+fmtMoney(inc.rev)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">تكلفة البضاعة المباعة</span><span class="v">'+fmtMoney(inc.cogs)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">مصروفات التشغيل</span><span class="v">'+fmtMoney(inc.opex)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">صافي الربح</span><span class="v" style="color:'+(inc.net<0?'#b91c1c':'#166534')+'">'+fmtMoney(inc.net)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">إجمالي الأصول</span><span class="v">'+fmtMoney(bs.ta)+' ج.م</span></div>'+
    '</div>';
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">غير محتسب</div>'+
      '<div class="kv"><span class="k">إهلاك الأصول الثابتة</span><span class="v">محتاج نسبة</span></div>'+
      '<div class="kv"><span class="k">ضريبة (مبيعات/مشتريات)</span><span class="v">مش مطبقة</span></div>'+
      '<div class="note" style="margin:8px 0 0">البندين دول بره التقارير لحد ما تبعتلي أرقامهم، فالأرقام اللي فوق مش فيها أي مبلغ مفترض.</div></div>';
  html+='<button class="btn grey" data-act="goBalance">المركز المالي (الأصول والالتزامات)</button>';
  html+='<button class="btn grey" data-act="goCashflow">التدفقات النقدية</button>';
  html+='<button class="btn grey" data-act="goItemsAna">تحليل الأصناف</button>';
  html+='<button class="btn grey" data-act="goSuggest">اقتراحات من أرقامك</button>';
  html+='<button class="btn grey" data-act="goTrial">ميزان المراجعة بالتفصيل</button>';
  html+='<button class="btn grey" data-act="goIncome">قائمة الدخل</button>';
  html+='<button class="btn grey" data-act="goAccounts">دليل الحسابات والأرصدة</button>';
  html+='<button class="btn grey" data-act="goSuppliers">الموردين وفواتير الشراء</button>';
  html+='<button class="btn grey" data-act="goOpening">الأصول والالتزامات (أرصدة افتتاحية)</button>';
  html+='<button class="btn ghost" data-act="goManual">قيد يدوي / تسوية</button>';
  html+='<div class="note">كل حركة في التطبيق بتتولد لها قيد مزدوج تلقائي: مدين ودائن متساويين. القيود دي هي اللي بتطلع منها التقارير، ولو مسحت أو عدّلت حركة القيد بتاعها بيتعدل معاها.</div>';
  return html;
}
function accountsListView(){
  var m=accBalances();
  var rows=S.accounts.slice().sort(function(a,b){return a.code.localeCompare(b.code);}).map(function(a){
    var bal=accBalance(a.code);
    return '<div class="hrow"><div class="d" style="flex:0 0 58px" dir="ltr">'+esc(a.code)+'</div>'+
      '<div class="t">'+esc(a.name)+'</div>'+
      '<div class="amt '+(bal<0?'debt':'pay')+'">'+fmtMoney(Math.abs(bal))+'</div></div>';
  }).join('');
  return '<div class="card">'+rows+'</div>'+
    '<div class="note">الأرصدة دي من القيود نفسها. حسابات النقدية بتاعة كل خزنة لازم تطابق رصيد الخزنة في شاشة الخزاين.</div>';
}
function trialView(){
  var tb=trialBalance();
  var rows=tb.rows.map(function(r){
    return '<div class="hrow"><div class="d" style="flex:0 0 58px" dir="ltr">'+esc(r.code)+'</div>'+
      '<div class="t">'+esc(r.name)+'</div>'+
      '<div class="amt pay" style="flex:0 0 78px">'+fmtMoney(r.debit)+'</div>'+
      '<div class="amt debt" style="flex:0 0 78px">'+fmtMoney(r.credit)+'</div></div>';
  }).join('');
  return '<div class="card">'+
      '<div class="hrow" style="font-weight:900"><div class="d" style="flex:0 0 58px">كود</div><div class="t">الحساب</div><div class="amt" style="flex:0 0 78px">مدين</div><div class="amt" style="flex:0 0 78px">دائن</div></div>'+
      rows+
      '<div class="hrow" style="font-weight:900"><div class="d" style="flex:0 0 58px"></div><div class="t">الإجمالي</div><div class="amt pay" style="flex:0 0 78px">'+fmtMoney(tb.debit)+'</div><div class="amt debt" style="flex:0 0 78px">'+fmtMoney(tb.credit)+'</div></div>'+
    '</div>'+
    '<div class="card"><div class="kv"><span class="k">الفرق</span><span class="v">'+fmtMoney(tb.debit-tb.credit)+' ج.م</span></div>'+
    '<div class="note" style="margin:0">'+(tb.balanced?'الميزان متوازن: مجموع المدين = مجموع الدائن.':'فيه فرق — غالبًا قيد يدوي اتكتب غلط أو حركة قديمة مش متقيدة.')+'</div></div>';
}
function incomeView(){
  var m=view.month||thisMonth();
  var from=monthStart(m),to=monthEnd(m);
  var inc=incomeStatement(from,to);
  return '<div class="topcard"><div class="lbl">صافي ربح شهر '+monthLabel(m)+'</div>'+
      '<div class="big" style="color:'+(inc.net<0?'#b91c1c':'#0f5132')+'">'+fmtMoney(inc.net)+' ج.م</div></div>'+
    '<div class="card">'+
      '<div class="kv"><span class="k">إيرادات المبيعات</span><span class="v">'+fmtMoney(inc.rev)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">− تكلفة البضاعة المباعة</span><span class="v">'+fmtMoney(inc.cogs)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">= الربح الإجمالي</span><span class="v">'+fmtMoney(inc.gross)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">− مصروفات التشغيل</span><span class="v">'+fmtMoney(inc.opex)+' ج.م</span></div>'+
      '<div class="kv"><span class="k">= صافي الربح</span><span class="v" style="color:'+(inc.net<0?'#b91c1c':'#166534')+'">'+fmtMoney(inc.net)+' ج.م</span></div>'+
    '</div>'+
    '<div class="note">الإيرادات والتكلفة من قيود المبيعات (التكلفة = تكلفة الأصناف وقت البيع). المصروفات من قيود المصروفات. الإهلاك والضريبة مش محسوبين هنا (محتاجين أرقامهم).</div>';
}
function openingView(){
  var cur={fixed:0,ap:0,loan:0,cap:0};
  return '<div class="card">'+
      '<div class="note" style="margin:0 0 10px">اكتب الأرصدة اللي بدأت بيها (اللي موجود من قبل الدفتر). التطبيق هيولّد قيد افتتاحي متوازن تلقائي.</div>'+
      '<label class="fld"><span>أصول ثابتة (بضاعة/ديكور/معدات) — جنيه</span><input type="text" id="opFixed" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
      '<label class="fld"><span>مستحق للموردين — جنيه</span><input type="text" id="opAP" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
      '<label class="fld"><span>قروض عليك — جنيه</span><input type="text" id="opLoan" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
      '<label class="fld"><span>رأس المال — جنيه</span><input type="text" id="opCap" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveOpening">سجّل الأرصدة الافتتاحية</button>'+
    '<div class="note">المخزون الحالي والأرصدة الافتتاحية للخزاين اتقيدوا أوتوماتيك وقت التحديث. الشاشة دي للحاجات اللي التطبيق ميعرفهاش لوحده.</div>';
}
function saveOpening(){
  var g=function(id){return Math.max(0,toPiasters((document.getElementById(id)||{}).value||'0'));};
  var fixed=g('opFixed'),ap=g('opAP'),loan=g('opLoan'),cap=g('opCap');
  if(!fixed&&!ap&&!loan&&!cap){toast('اكتب رقم واحد على الأقل');return;}
  var lines=[];
  if(fixed)lines.push({acc:ACC_FIXED,debit:fixed});
  if(ap)lines.push({acc:ACC_AP,credit:ap});
  if(loan)lines.push({acc:ACC_LOAN,credit:loan});
  if(cap)lines.push({acc:ACC_CAP,credit:cap});
  var dr=0,cr=0;
  lines.forEach(function(l){dr+=l.debit||0;cr+=l.credit||0;});
  if(dr>cr)lines.push({acc:ACC_OPEN,credit:dr-cr});
  else if(cr>dr)lines.push({acc:ACC_OPEN,debit:cr-dr});
  postOpeningJournal(today(),lines,'أرصدة افتتاحية يدوية');
  toast('الأرصدة الافتتاحية اتسجلت');
  go('acc');
}
var manualLines=[{acc:'',debit:'',credit:''},{acc:'',debit:'',credit:''}];
function manualView(){
  var opts=function(sel){
    return '<option value="">— اختار حساب —</option>'+S.accounts.slice().sort(function(a,b){return a.code.localeCompare(b.code);}).map(function(a){
      return '<option value="'+esc(a.code)+'"'+(a.code===sel?' selected':'')+'>'+esc(a.code)+' — '+esc(a.name)+'</option>';
    }).join('');
  };
  var html='<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>التاريخ</span><input type="date" id="mDate" value="'+today()+'"></label>'+
      '<label class="fld"><span>البيان</span><input type="text" id="mMemo" autocomplete="off" placeholder="مثلاً: تسوية جرد"></label>'+
    '</div>';
  html+='<div class="card">'+manualLines.map(function(l,i){
    return '<div style="margin-bottom:10px">'+
      '<select id="mAcc'+i+'">'+opts(l.acc)+'</select>'+
      '<div style="display:flex;gap:8px;margin-top:6px">'+
        '<input id="mDr'+i+'" inputmode="decimal" dir="ltr" style="text-align:right;flex:1" placeholder="مدين" value="'+esc(l.debit||'')+'">'+
        '<input id="mCr'+i+'" inputmode="decimal" dir="ltr" style="text-align:right;flex:1" placeholder="دائن" value="'+esc(l.credit||'')+'">'+
      '</div></div>';
  }).join('')+
    '<button class="btn ghost sm" data-act="manualAdd">+ سطر</button>'+
  '</div>';
  html+='<button class="btn" data-act="saveManual">حفظ القيد</button>';
  html+='<div class="note">القيد لازم يكون متوازن: مجموع المدين = مجموع الدائن، وإلا التطبيق هيرفضه.</div>';
  return html;
}
function saveManual(){
  var date=(document.getElementById('mDate')||{}).value||today();
  if(monthClosed(date)){monthLockToast();return;}
  var memo=String((document.getElementById('mMemo')||{}).value||'').trim();
  var lines=[],dr=0,cr=0;
  for(var i=0;i<manualLines.length;i++){
    var a=String((document.getElementById('mAcc'+i)||{}).value||'');
    var d=toPiasters((document.getElementById('mDr'+i)||{}).value||'0');
    var c=toPiasters((document.getElementById('mCr'+i)||{}).value||'0');
    if(!a&&!d&&!c)continue;
    if(!a){toast('اختار الحساب في كل سطر');return;}
    if(d&&c){toast('السطر الواحد يا مدين يا دائن');return;}
    if(d>0){lines.push({acc:a,debit:d});dr+=d;}
    if(c>0){lines.push({acc:a,credit:c});cr+=c;}
  }
  if(lines.length<2){toast('القيد محتاج سطرين على الأقل');return;}
  if(dr!==cr){toast('القيد مش متوازن: مدين '+fmtMoney(dr)+' ودائن '+fmtMoney(cr));return;}
  postJournal(date,memo||'قيد يدوي','manual','',lines);
  manualLines=[{acc:'',debit:'',credit:''},{acc:'',debit:'',credit:''}];
  toast('القيد اتسجل');
  go('acc');
}

/* ================= المرحلة 8: الموردين وفواتير الشراء والمرتجعات ================= */
var ICO_OK='<svg viewBox="0 0 24 24" width="19" height="19" style="vertical-align:-4px"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#166534" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var ICO_WARN='<svg viewBox="0 0 24 24" width="19" height="19" style="vertical-align:-4px"><path d="M12 3.5l9 16H3z" fill="none" stroke="#b45309" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v4.5" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.2" fill="#b45309"/></svg>';
var ICO_OK_BIG='<svg viewBox="0 0 24 24" width="42" height="42"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#166534" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function supRowsHtml(list){
  return list.map(function(s2){
    var b=supBal(s2.id);
    return '<div class="hrow tap" role="button" tabindex="0" data-act="openSup" data-id="'+esc(s2.id)+'">'+
      '<div class="t">'+esc(s2.name)+(s2.phone?'<div style="font-size:11.5px;color:#6b7280" dir="ltr">'+esc(s2.phone)+'</div>':'')+'</div>'+
      '<div class="amt '+(b>0?'debt':'pay')+'">'+fmtMoney(Math.abs(b))+'</div></div>';
  }).join('');
}
function suppliersView(){
  var list=S.suppliers.slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),'ar');});
  var html='<div class="topcard"><div class="lbl">إجمالي اللي عليك للموردين</div>'+
    '<div class="big">'+fmtMoney(totalSupOwed())+' <small>ج.م</small></div>'+
    '<div class="meta">'+list.length+' مورد</div></div>';
  if(!list.length){
    html+='<div class="card"><div class="note" style="margin:0">لسه مفيش موردين. ضيف مورد الأول عشان تسجل فاتورة شراء باسمه.</div></div>';
  }else{
    html+='<div class="card">'+supRowsHtml(list)+'</div>';
  }
  html+='<button class="btn" data-act="newSup">+ مورد جديد</button>';
  html+='<button class="btn grey" data-act="goPurchases">فواتير الشراء</button>';
  return html;
}
function supFormView(id){
  var s2=id?sup(id):null;
  return '<div class="card">'+
    '<label class="fld" style="margin-top:0"><span>اسم المورد</span><input id="sName" autocomplete="off" value="'+esc(s2?s2.name:'')+'" placeholder="مثلاً: الجملة — شارع السوق"></label>'+
    '<label class="fld"><span>التليفون (اختياري)</span><input id="sPhone" inputmode="tel" dir="ltr" style="text-align:right" value="'+esc(s2?s2.phone:'')+'" placeholder="01000000000"></label>'+
    '<label class="fld"><span>ملاحظة (اختياري)</span><input id="sNote" autocomplete="off" value="'+esc(s2?s2.note:'')+'" placeholder="بيوصل يوم كذا، بيقبل آجل…"></label>'+
  '</div>'+
  '<button class="btn" data-act="saveSup" data-id="'+esc(id||'')+'">'+(id?'حفظ التعديل':'حفظ المورد')+'</button>';
}
function saveSup(id){
  var nm=String((document.getElementById('sName')||{}).value||'').trim();
  var ph=normalizeDigits(String((document.getElementById('sPhone')||{}).value||'')).trim();
  var nt=String((document.getElementById('sNote')||{}).value||'').trim();
  if(!nm){toast('اكتب اسم المورد');return;}
  if(id){
    var s2=sup(id);if(!s2)return;
    s2.name=nm;s2.phone=ph;s2.note=nt;s2.updatedAt=Date.now();
    putSupplier(s2);
    toast('اتحفظ');go('supAcc',id);
  }else{
    var o={id:uid(),name:nm,phone:ph,note:nt,createdAt:Date.now(),updatedAt:Date.now()};
    S.suppliers.push(o);putSupplier(o);
    toast('المورد اتضاف');go('supAcc',o.id);
  }
}
function supAccView(id){
  var s2=sup(id);
  if(!s2)return '<div class="empty">المورد مش موجود</div>';
  var rows=[];
  S.purchases.forEach(function(p){
    if(p.supplierId!==id)return;
    rows.push({date:p.date,t:'فاتورة شراء',sub:(p.lines||[]).length+' صنف'+(p.due>0?' · آجل '+fmtMoney(p.due):' · مدفوعة كاش'),amt:p.total,act:'openPur',id:p.id});
  });
  S.returns.forEach(function(r){
    if(r.kind!=='purchase'||r.supplierId!==id)return;
    rows.push({date:r.date,t:'مرتجع مشتريات',sub:(r.refund==='cash'?'فلوس رجعت':'خصم من حسابه'),amt:-r.total,act:'',id:''});
  });
  S.spayments.forEach(function(x){
    if(x.supplierId!==id)return;
    rows.push({date:x.date,t:'دفعة',sub:boxName(x.boxId),amt:-x.amount,act:'',id:''});
  });
  rows.sort(function(a,b){var d=String(b.date).localeCompare(String(a.date));return d!==0?d:0;});
  var bal=supBal(id);
  var html='<div class="topcard"><div class="lbl">'+esc(s2.name)+'</div>'+
    '<div class="big" style="color:'+(bal>0?'#b91c1c':'#0f5132')+'">'+fmtMoney(Math.abs(bal))+' <small>ج.م</small></div>'+
    '<div class="meta">'+(bal>0?'عليه ليه (انت مدين له)':(bal<0?'ليه عندك (دفعت زيادة)':'الحساب مقفول'))+'</div></div>';
  html+='<button class="btn" data-act="goSupPay" data-id="'+esc(id)+'">سجّل دفعة للمورد</button>';
  html+='<button class="btn grey" data-act="goPurNew">فاتورة شراء جديدة</button>';
  if(rows.length){
    html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">كشف الحساب</div>'+
      rows.map(function(r){
        var tap=r.act?(' tap" role="button" tabindex="0" data-act="'+r.act+'" data-id="'+esc(r.id)+'"'):'"';
        return '<div class="hrow'+tap+'>'+
          '<div class="d" dir="ltr">'+dstr(r.date)+'</div>'+
          '<div class="t">'+esc(r.t)+'<div style="font-size:11.5px;color:#6b7280">'+esc(r.sub)+'</div></div>'+
          '<div class="amt '+(r.amt<0?'pay':'debt')+'">'+fmtMoney(Math.abs(r.amt))+'</div></div>';
      }).join('')+'</div>';
  }else{
    html+='<div class="card"><div class="note" style="margin:0">مفيش حركات على المورد ده لسه.</div></div>';
  }
  html+='<button class="btn ghost" data-act="editSup" data-id="'+esc(id)+'">تعديل بيانات المورد</button>';
  return html;
}
function supPayFormView(id){
  var s2=sup(id);
  if(!s2)return '<div class="empty">المورد مش موجود</div>';
  return '<div class="topcard"><div class="lbl">دفعة لـ '+esc(s2.name)+'</div>'+
    '<div class="meta">عليه ليه '+fmtMoney(Math.max(0,supBal(id)))+' ج.م</div></div>'+
    '<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>المبلغ (ج.م)</span><input id="spAmt" inputmode="decimal" dir="ltr" style="text-align:right" placeholder="0"></label>'+
      '<label class="fld"><span>التاريخ</span><input type="date" id="spDate" value="'+today()+'"></label>'+
      '<label class="fld"><span>ملاحظة (اختياري)</span><input id="spNote" autocomplete="off" placeholder="مثلاً: دفعة مقدمة"></label>'+
    '</div>'+
    boxPickerHtml(formBox,'formBox')+
    '<button class="btn" data-act="saveSupPay" data-id="'+esc(id)+'">حفظ الدفعة</button>';
}
function saveSupPay(id){
  var s2=sup(id);if(!s2)return;
  var amt=toPiasters((document.getElementById('spAmt')||{}).value||'');
  if(!(amt>0)){toast('اكتب المبلغ');return;}
  var dt=(document.getElementById('spDate')||{}).value||today();
  if(monthClosed(dt)){monthLockToast();return;}
  var note=String((document.getElementById('spNote')||{}).value||'').trim();
  var x={id:uid(),supplierId:id,supplierName:s2.name,amount:amt,date:dt,boxId:formBox||defaultBoxId(),note:note,createdAt:Date.now()};
  S.spayments.push(x);
  putSpay(x);
  setLastBox(x.boxId);
  postSpayJournal(x);
  toast('الدفعة اتسجلت');
  go('supAcc',id);
}
function purchasesView(){
  var list=S.purchases.slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date));}).slice(0,60);
  var html='<div class="topcard"><div class="lbl">فواتير الشراء</div><div class="big">'+list.length+' <small>فاتورة</small></div>'+
    '<div class="meta">إجمالي اللي عليك للموردين '+fmtMoney(totalSupOwed())+' ج.م</div></div>';
  html+='<button class="btn" data-act="goPurNew">+ فاتورة شراء جديدة</button>';
  if(!list.length){
    html+='<div class="card"><div class="note" style="margin:0">مفيش فواتير شراء لسه. أول فاتورة هتزوّد المخزون وتفتح رصيد على المورد.</div></div>';
    return html;
  }
  html+='<div class="card">'+list.map(function(p){
    return '<div class="hrow tap" role="button" tabindex="0" data-act="openPur" data-id="'+esc(p.id)+'">'+
      '<div class="d" dir="ltr">'+dstr(p.date)+'</div>'+
      '<div class="t">'+esc(p.supplierName||'مورد')+(p.due>0?'<div style="font-size:11.5px;color:#b91c1c">آجل '+fmtMoney(p.due)+' ج.م</div>':'')+'</div>'+
      '<div class="amt debt">'+fmtMoney(p.total)+'</div></div>';
  }).join('')+'</div>';
  return html;
}
var purDraft=null;
function purNew(){
  purDraft={supplierId:'',date:today(),lines:[],mode:'cash',boxId:defaultBoxId(),note:''};
}
function purLineTotal(l){return Math.round((Number(l.cost)||0)*q3(Number(l.qty)||0));}
function purTotal(){
  var t=0;(purDraft?purDraft.lines:[]).forEach(function(l){t+=purLineTotal(l);});
  return t;
}
function purSyncInputs(){
  if(!purDraft)return;
  var dEl=document.getElementById('pDate');
  if(dEl&&dEl.value)purDraft.date=dEl.value;
  purDraft.lines.forEach(function(l,i){
    var cEl=document.getElementById('pCost'+i);
    if(cEl&&String(cEl.value).trim()!=='')l.cost=Math.max(0,toPiasters(cEl.value));
    var qEl=document.getElementById('pQty'+i);
    if(qEl&&String(qEl.value).trim()!=='')l.qty=q3(Math.max(0,toNum(qEl.value)));
  });
}
function purFormView(){
  if(!purDraft)purNew();
  if(!purDraft.supplierId&&S.suppliers.length===1)purDraft.supplierId=S.suppliers[0].id;
  var s2=purDraft.supplierId?sup(purDraft.supplierId):null;
  var html='<div class="card">'+
    '<label class="fld" style="margin-top:0"><span>التاريخ</span><input type="date" id="pDate" value="'+esc(purDraft.date)+'"></label>'+
    '<div class="kv"><span class="k">المورد</span><span class="v">'+(s2?esc(s2.name):'—')+'</span></div>'+
    '</div>';
  html+='<button class="btn '+(s2?'grey':'')+'" data-act="goPickSup">'+(s2?'غيّر المورد':'اختار المورد')+'</button>';
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">الأصناف</div>';
  if(!purDraft.lines.length){
    html+='<div class="note" style="margin:0 0 8px">اضغط على الصنف تحت عشان تضيفه للفاتورة.</div>';
  }else{
    html+=purDraft.lines.map(function(l,i){
      return '<div style="margin-bottom:10px">'+
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'+
          '<div style="font-weight:800;font-size:13px">'+esc(l.name)+'</div>'+
          '<button class="x" data-act="purDel" data-id="'+i+'" aria-label="امسح السطر">✕</button>'+
        '</div>'+
        '<div style="display:flex;gap:8px;margin-top:4px">'+
          '<input id="pQty'+i+'" inputmode="decimal" dir="ltr" style="text-align:right;flex:1" value="'+esc(fmtQty(l.qty))+'" placeholder="الكمية">'+
          '<input id="pCost'+i+'" inputmode="decimal" dir="ltr" style="text-align:right;flex:1" value="'+esc(piToInput(l.cost))+'" placeholder="سعر الشراء">'+
          '<div style="flex:0 0 78px;text-align:left;font-weight:800;font-size:12.5px;align-self:center" dir="ltr">'+fmtMoney(purLineTotal(l))+'</div>'+
        '</div></div>';
    }).join('');
  }
  html+='</div>';
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">أصناف المخزن</div>'+
    '<div class="tplchips">'+S.items.slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),'ar');}).slice(0,80).map(function(it){
      return '<button data-act="purAdd" data-id="'+esc(it.id)+'">'+esc(it.name)+'</button>';
    }).join('')+'</div></div>';
  var tot=purTotal();
  html+='<div class="card"><div class="kv"><span class="k">إجمالي الفاتورة</span><span class="v">'+fmtMoney(tot)+' ج.م</span></div></div>';
  html+='<div class="seg"><button data-act="purMode" data-id="cash" class="'+(purDraft.mode==='cash'?'on':'')+'">كاش</button>'+
    '<button data-act="purMode" data-id="credit" class="'+(purDraft.mode==='credit'?'on':'')+'">آجل</button></div>';
  if(purDraft.mode==='cash')html+=boxPickerHtml(formBox,'formBox');
  html+='<button class="btn" data-act="savePurchase">حفظ فاتورة الشراء</button>';
  html+='<div class="note">الفاتورة بتزوّد المخزون بالكميات اللي بتكتبها، وبتقيد: المخزون مدين / الخزنة أو الموردين دائن.</div>';
  return html;
}
function purPickSupView(){
  var list=S.suppliers.slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),'ar');});
  var html='<div class="card">';
  if(!list.length)html+='<div class="note" style="margin:0">مفيش موردين. ضيف مورد الأول.</div>';
  else html+=list.map(function(s2){
    return '<div class="hrow tap" role="button" tabindex="0" data-act="purPickSup" data-id="'+esc(s2.id)+'">'+
      '<div class="t">'+esc(s2.name)+'</div><div class="amt '+(supBal(s2.id)>0?'debt':'pay')+'">'+fmtMoney(Math.abs(supBal(s2.id)))+'</div></div>';
  }).join('');
  html+='</div>';
  html+='<button class="btn ghost" data-act="newSup">+ مورد جديد</button>';
  return html;
}
function savePurchase(){
  if(!purDraft)return;
  purSyncInputs();
  if(!purDraft.supplierId){toast('اختار المورد الأول');return;}
  var lines=purDraft.lines.filter(function(l){return l.itemId&&q3(l.qty)>0&&l.cost>0;});
  if(!lines.length){toast('ضيف صنف بكمية وسعر شراء');return;}
  if(monthClosed(purDraft.date)){monthLockToast();return;}
  var total=0;
  lines.forEach(function(l){total+=purLineTotal(l);});
  if(!(total>0)){toast('إجمالي الفاتورة صفر');return;}
  var s2=sup(purDraft.supplierId);
  var paid=purDraft.mode==='cash'?total:0;
  var p={id:uid(),date:purDraft.date,supplierId:purDraft.supplierId,supplierName:s2?s2.name:'',
    lines:lines.map(function(l){return {itemId:l.itemId,name:l.name,qty:q3(l.qty),cost:Math.round(l.cost)};}),
    total:total,paid:paid,due:total-paid,boxId:(purDraft.mode==='cash'?(formBox||defaultBoxId()):''),
    createdAt:Date.now()};
  S.purchases.push(p);
  putPurchase(p);
  stockApply(p.lines,1);
  if(p.boxId)setLastBox(p.boxId);
  postPurchaseJournal(p);
  purDraft=null;
  toast('فاتورة الشراء اتسجلت');
  go('purDetail',p.id);
}
function purDetailView(id){
  var p=purchase(id);
  if(!p)return '<div class="empty">الفاتورة مش موجودة</div>';
  var rets=S.returns.filter(function(r){return r.kind==='purchase'&&r.purchaseId===id;});
  var html='<div class="card">'+
    '<div class="kv"><span class="k">المورد</span><span class="v">'+esc(p.supplierName||'—')+'</span></div>'+
    '<div class="kv"><span class="k">التاريخ</span><span class="v" dir="ltr">'+dstr(p.date)+'</span></div>'+
    (p.lines||[]).map(function(l){
      return '<div class="kv"><span class="k">'+esc(l.name)+' × '+fmtQty(l.qty)+'</span><span class="v">'+fmtMoney(purLineTotal(l))+' ج.م</span></div>';
    }).join('')+
    '<div class="kv"><span class="k">الإجمالي</span><span class="v">'+fmtMoney(p.total)+' ج.م</span></div>'+
    (p.paid>0?'<div class="kv"><span class="k">مدفوع كاش</span><span class="v">'+fmtMoney(p.paid)+' ج.م</span></div>':'')+
    (p.due>0?'<div class="kv"><span class="k">آجل على المورد</span><span class="v" style="color:#b91c1c">'+fmtMoney(p.due)+' ج.م</span></div>':'')+
  '</div>';
  if(rets.length){
    html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">مرتجعات على الفاتورة</div>'+
      rets.map(function(r){
        return '<div class="kv"><span class="k">'+dstr(r.date)+' · '+(r.refund==='cash'?'رجّع كاش':'خصم من الحساب')+'</span><span class="v">'+fmtMoney(r.total)+' ج.م</span></div>';
      }).join('')+'</div>';
  }
  html+='<button class="btn grey" data-act="goPurRet" data-id="'+esc(id)+'">مرتجع مشتريات (بضاعة رجعت للمورد)</button>';
  html+='<button class="btn red" data-act="delPurchase" data-id="'+esc(id)+'">امسح الفاتورة (وترجّع المخزون)</button>';
  return html;
}
function purRetFormView(purId){
  var p=purchase(purId);
  if(!p)return '<div class="empty">الفاتورة مش موجودة</div>';
  var rows=(p.lines||[]).map(function(l,i){
    var back=returnedQtyOfPurchase(purId,l.itemId);
    var left=q3(q3(l.qty)-back);
    return '<div style="margin-bottom:12px">'+
      '<div style="font-weight:800;font-size:13px">'+esc(l.name)+'</div>'+
      '<div style="font-size:11.5px;color:#6b7280;margin:2px 0 4px">اتشترى '+fmtQty(l.qty)+' · رجع '+fmtQty(back)+' · فاضل '+fmtQty(left)+'</div>'+
      '<div style="display:flex;gap:8px">'+
        '<input id="rQty'+i+'" inputmode="decimal" dir="ltr" style="text-align:right;flex:1" placeholder="الكمية الراجعة" value="0">'+
        '<div style="flex:0 0 90px;align-self:center;font-size:12px;color:#6b7280">سعر '+piToInput(l.cost)+'</div>'+
      '</div></div>';
  }).join('');
  return '<div class="topcard"><div class="lbl">مرتجع مشتريات</div><div class="meta">'+esc(p.supplierName||'')+' · '+dstr(p.date)+'</div></div>'+
    '<div class="card">'+rows+'</div>'+
    '<div class="seg"><button data-act="retMode" data-id="credit" class="'+(formRetMode==='credit'?'on':'')+'">خصم من حساب المورد</button>'+
    '<button data-act="retMode" data-id="cash" class="'+(formRetMode==='cash'?'on':'')+'">رجّعلي كاش</button></div>'+
    (formRetMode==='cash'?boxPickerHtml(formBox,'formBox'):'')+
    '<button class="btn" data-act="savePurRet" data-id="'+esc(purId)+'">حفظ المرتجع</button>'+
    '<div class="note">المرتجع بينقص المخزون، وبيقلل اللي عليك للمورد (أو بيرجّع كاش للخزنة).</div>';
}
function savePurRet(purId){
  var p=purchase(purId);if(!p)return;
  var lines=[],total=0;
  (p.lines||[]).forEach(function(l,i){
    var el=document.getElementById('rQty'+i);
    var q=q3(Math.max(0,toNum(el?el.value:0)));
    if(!(q>0))return;
    var left=q3(q3(l.qty)-returnedQtyOfPurchase(purId,l.itemId));
    if(q>left){toast('الكمية الراجعة أكبر من المتبقي في '+l.name);return;}
    lines.push({itemId:l.itemId,name:l.name,qty:q,cost:Math.round(l.cost)});
    total+=Math.round(l.cost*q);
  });
  if(!lines.length){toast('اكتب الكمية الراجعة');return;}
  var r={id:uid(),kind:'purchase',date:today(),purchaseId:purId,supplierId:p.supplierId,supplierName:p.supplierName,
    lines:lines,total:total,refund:formRetMode||'credit',boxId:(formRetMode==='cash'?(formBox||defaultBoxId()):''),createdAt:Date.now()};
  S.returns.push(r);
  putRet(r);
  stockApply(r.lines,-1);
  postPurReturnJournal(r);
  toast('المرتجع اتسجل');
  go('purDetail',purId);
}
function sretFormView(saleId){
  var sl=sale(saleId);
  if(!sl)return '<div class="empty">البيعة مش موجودة</div>';
  var rows=(sl.lines||[]).map(function(l,i){
    var back=returnedQtyOfSale(saleId,l.itemId);
    var left=q3(q3(l.qty)-back);
    return '<div style="margin-bottom:12px">'+
      '<div style="font-weight:800;font-size:13px">'+esc(l.name)+'</div>'+
      '<div style="font-size:11.5px;color:#6b7280;margin:2px 0 4px">اتباع '+fmtQty(l.qty)+' · رجع '+fmtQty(back)+' · فاضل '+fmtQty(left)+'</div>'+
      '<div style="display:flex;gap:8px">'+
        '<input id="sqQty'+i+'" inputmode="decimal" dir="ltr" style="text-align:right;flex:1" placeholder="الكمية الراجعة" value="0">'+
        '<div style="flex:0 0 90px;align-self:center;font-size:12px;color:#6b7280">سعر '+piToInput(l.price)+'</div>'+
      '</div></div>';
  }).join('');
  return '<div class="topcard"><div class="lbl">مرتجع مبيعات</div>'+
    '<div class="meta">'+esc(sl.customerName||'بيع كاش')+' · '+dstr(sl.date)+'</div></div>'+
    '<div class="card">'+rows+'</div>'+
    '<div class="seg"><button data-act="retMode" data-id="credit" class="'+(formRetMode==='credit'?'on':'')+'">'+(sl.customerId?'خصم من حساب الزبون':'خصم من الإيراد بس')+'</button>'+
    '<button data-act="retMode" data-id="cash" class="'+(formRetMode==='cash'?'on':'')+'">رجّعتله فلوس كاش</button></div>'+
    (formRetMode==='cash'?boxPickerHtml(formBox,'formBox'):'')+
    '<button class="btn" data-act="saveSaleRet" data-id="'+esc(saleId)+'">حفظ المرتجع</button>'+
    '<div class="note">الصنف بيرجع للمخزون، والإيراد بيقل (بيظهر في قائمة الدخل كتخفيض مبيعات مش كبيع)، وحساب الزبون أو الخزنة بيتظبط.</div>';
}
function saveSaleRet(saleId){
  var sl=sale(saleId);if(!sl)return;
  var lines=[],total=0,cost=0;
  (sl.lines||[]).forEach(function(l,i){
    var el=document.getElementById('sqQty'+i);
    var q=q3(Math.max(0,toNum(el?el.value:0)));
    if(!(q>0))return;
    var left=q3(q3(l.qty)-returnedQtyOfSale(saleId,l.itemId));
    if(q>left){toast('الكمية الراجعة أكبر من المتبقي في '+l.name);return;}
    lines.push({itemId:l.itemId,name:l.name,qty:q,price:Math.round(l.price),cost:Math.round(Number(l.cost)||0)});
    total+=Math.round(l.price*q);
    cost+=Math.round((Number(l.cost)||0)*q);
  });
  if(!lines.length){toast('اكتب الكمية الراجعة');return;}
  if(formRetMode!=='cash'&&!sl.customerId){formRetMode='cash';}
  var r={id:uid(),kind:'sale',date:today(),saleId:saleId,customerId:sl.customerId||'',customerName:sl.customerName||'',
    lines:lines,total:total,refund:formRetMode||'credit',boxId:(formRetMode==='cash'?(formBox||defaultBoxId()):''),createdAt:Date.now()};
  S.returns.push(r);
  putRet(r);
  stockApply(r.lines,1);
  postSaleReturnJournal(r);
  toast('المرتجع اتسجل');
  go('saleDetail',saleId);
}

/* ---------- المركز المالي ---------- */
function balanceSheet(){
  var m=accBalances();
  var assets=[],liabs=[],eq=[],ta=0,tl=0,te=0;
  S.accounts.slice().sort(function(a,b){return a.code.localeCompare(b.code);}).forEach(function(a){
    var r=m[a.code];if(!r)return;
    var net=r.dr-r.cr;
    if(a.type==='asset'){if(net!==0){assets.push({name:a.name,amt:net});ta+=net;}}
    else if(a.type==='liability'){if(net!==0){liabs.push({name:a.name,amt:-net});tl-=net;}}
    else if(a.type==='equity'){if(net!==0){eq.push({name:a.name,amt:-net});te-=net;}}
  });
  var inc=incomeStatement('','9999-12-31');
  return {assets:assets,liabs:liabs,equity:eq,ta:ta,tl:tl,te:te,profit:inc.net,balanced:ta===(tl+te+inc.net)};
}
function balanceView(){
  var b=balanceSheet();
  function sec(title,rows,total){
    return '<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">'+title+'</div>'+
      (rows.length?rows.map(function(r){return '<div class="kv"><span class="k">'+esc(r.name)+'</span><span class="v">'+fmtMoney(Math.abs(r.amt))+' ج.م</span></div>';}).join(''):'<div class="note" style="margin:0">مفيش</div>')+
      '<div class="kv" style="border-top:1px solid #e5e7eb;margin-top:6px;padding-top:6px"><span class="k">الإجمالي</span><span class="v">'+fmtMoney(Math.abs(total))+' ج.م</span></div></div>';
  }
  var html='<div class="topcard"><div class="lbl">المركز المالي</div>'+
    '<div class="big">'+(b.balanced?('متوازن '+ICO_OK):('فيه فرق '+ICO_WARN))+'</div>'+
    '<div class="meta">الأصول '+fmtMoney(b.ta)+' · الالتزامات وحقوق الملكية '+fmtMoney(b.tl+b.te+b.profit)+' ج.م</div></div>';
  html+=sec('الأصول',b.assets,b.ta);
  html+=sec('الالتزامات (اللي عليك)',b.liabs,b.tl);
  html+=sec('حقوق الملكية',b.equity,b.te);
  html+='<div class="card"><div class="kv"><span class="k">صافي الربح التراكمي</span><span class="v">'+fmtMoney(b.profit)+' ج.م</span></div>'+
    '<div class="note" style="margin:8px 0 0">الأصول = الالتزامات + رأس المال + الأرباح. لو فيه فرق، يبقى فيه قيد ناقص أو رصيد افتتاحي مش متسجل.</div></div>';
  return html;
}
/* ---------- التدفقات النقدية ---------- */
var CF_LABEL={sale:'تحصيل مبيعات',entry:'دفعات من الزباين',expense:'مصروفات مدفوعة',transfer:'تحويلات بين الخزاين',
  purchase:'دفع لموردين (شراء كاش)',return:'مرتجعات',spay:'دفعات لموردين',opening:'أرصدة افتتاحية',manual:'قيود يدوية'};
function cashflowData(from,to){
  var boxCodes=Object.create(null);
  S.accounts.forEach(function(a){if(a.boxId)boxCodes[a.code]=1;});
  var inn=0,out=0,byType={};
  S.journal.forEach(function(j){
    if(!isInRange(j.date,from,to))return;
    var t=(j.ref&&j.ref.t)||'manual';
    var label=CF_LABEL[t]||'حركات تانية';
    (j.lines||[]).forEach(function(l){
      if(!boxCodes[l.acc])return;
      if(!byType[label])byType[label]={inn:0,out:0};
      if(l.debit){inn+=l.debit;byType[label].inn+=l.debit;}
      if(l.credit){out+=l.credit;byType[label].out+=l.credit;}
    });
  });
  return {inn:inn,out:out,net:inn-out,byType:byType};
}
function cashflowView(){
  var m=view.month||thisMonth();
  var d=cashflowData(monthStart(m),monthEnd(m));
  var boxes=0;S.boxes.forEach(function(b){boxes+=boxBalance(b.id);});
  var html='<div class="topcard"><div class="lbl">الكاش الداخل − الخارج · '+monthLabel(m)+'</div>'+
    '<div class="big" style="color:'+(d.net<0?'#b91c1c':'#0f5132')+'">'+fmtMoney(d.net)+' <small>ج.م</small></div>'+
    '<div class="meta">دخل '+fmtMoney(d.inn)+' · خرج '+fmtMoney(d.out)+' ج.م</div></div>';
  html+='<div class="seg" style="margin-bottom:10px">'+
    '<button data-act="cfPrev">◀ '+monthLabel(shiftMonth(m,-1))+'</button>'+
    '<button data-act="cfNext">'+monthLabel(shiftMonth(m,1))+' ▶</button></div>';
  var keys=Object.keys(d.byType);
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">منين وفين</div>'+
    (keys.length?keys.map(function(k){
      var v=d.byType[k];
      return '<div class="kv"><span class="k">'+esc(k)+'</span><span class="v" dir="ltr">'+(v.inn?'+'+fmtMoney(v.inn)+' ':'')+(v.out?'−'+fmtMoney(v.out):'')+'</span></div>';
    }).join(''):'<div class="note" style="margin:0">مفيش حركة كاش الشهر ده.</div>')+
    '</div>';
  html+='<div class="card"><div class="kv"><span class="k">إجمالي الكاش في الخزاين دلوقتي</span><span class="v">'+fmtMoney(boxes)+' ج.م</span></div>'+
    '<div class="note" style="margin:8px 0 0">التحويل بين الخزاين بيظهر داخل وخارج بنفس المبلغ، عشان كده مابيغيّرش الصافي. الآجل مش كاش لحد ما يتحصل.</div></div>';
  return html;
}
/* ---------- تحليل الأصناف ---------- */
function itemStats(from,to){
  var m={};
  function add(l,sign){
    var k=l.itemId||l.name;
    if(!m[k])m[k]={name:l.name,qty:0,rev:0,cost:0};
    m[k].qty+=sign*q3(Number(l.qty)||0);
    m[k].rev+=sign*Math.round((Number(l.price)||0)*q3(Number(l.qty)||0));
    m[k].cost+=sign*Math.round((Number(l.cost)||0)*q3(Number(l.qty)||0));
  }
  S.sales.forEach(function(sl){if(!isInRange(sl.date,from,to))return;(sl.lines||[]).forEach(function(l){add(l,1);});});
  S.returns.forEach(function(r){
    if(r.kind!=='sale'||!isInRange(r.date,from,to))return;
    (r.lines||[]).forEach(function(l){add(l,-1);});
  });
  return m;
}
function lastSaleOfItem(itemId){
  var d='';
  S.sales.forEach(function(sl){
    (sl.lines||[]).forEach(function(l){if(l.itemId===itemId&&String(sl.date)>d)d=String(sl.date);});
  });
  return d;
}
function itemsAnalysisView(){
  var m=view.month||thisMonth();
  var st=itemStats(monthStart(m),monthEnd(m));
  var arr=Object.keys(st).map(function(k){var o=st[k];o.profit=o.rev-o.cost;o.margin=o.rev>0?Math.round(o.profit*100/o.rev):0;return o;});
  var top=arr.slice().sort(function(a,b){return b.profit-a.profit;}).slice(0,5);
  var dead=[];
  S.items.forEach(function(it){
    if(!(Number(it.qty)>0))return;
    var last=lastSaleOfItem(it.id);
    var days=last?Math.floor((new Date(today())-new Date(last))/86400000):999;
    if(days>=60)dead.push({name:it.name,qty:q3(it.qty),val:Math.round((Number(it.cost)||0)*q3(it.qty)),days:days,last:last});
  });
  dead.sort(function(a,b){return b.val-a.val;});
  var html='<div class="topcard"><div class="lbl">تحليل الأصناف · '+monthLabel(m)+'</div>'+
    '<div class="big">'+arr.length+' <small>صنف اتباع</small></div></div>';
  html+='<div class="seg" style="margin-bottom:10px">'+
    '<button data-act="iaPrev">◀ '+monthLabel(shiftMonth(m,-1))+'</button>'+
    '<button data-act="iaNext">'+monthLabel(shiftMonth(m,1))+' ▶</button></div>';
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">أكتر ٥ أصناف بيكسبوا</div>'+
    (top.length?top.map(function(x){
      return '<div class="kv"><span class="k">'+esc(x.name)+' · اتباع '+fmtQty(x.qty)+' · هامش '+x.margin+'%</span><span class="v">'+fmtMoney(x.profit)+' ج.م</span></div>';
    }).join(''):'<div class="note" style="margin:0">مفيش مبيعات الشهر ده.</div>')+'</div>';
  var deadVal=0;dead.forEach(function(d){deadVal+=d.val;});
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">أصناف واقفة (بقالها ٦٠ يوم مابتتباعش)</div>'+
    (dead.length?dead.slice(0,10).map(function(d){
      return '<div class="kv"><span class="k">'+esc(d.name)+' · '+fmtQty(d.qty)+' قطعة'+(d.last?' · آخر بيعة '+dstr(d.last):' · مفيش بيعة خالص')+'</span><span class="v">'+fmtMoney(d.val)+' ج.م</span></div>';
    }).join(''):'<div class="note" style="margin:0">مفيش أصناف واقفة — كل حاجة بتتحرك.</div>')+
    (dead.length?'<div class="kv" style="border-top:1px solid #e5e7eb;margin-top:6px;padding-top:6px"><span class="k">فلوس واقفة في المخزن</span><span class="v">'+fmtMoney(deadVal)+' ج.م</span></div>':'')+
    '</div>';
  return html;
}
/* ---------- اقتراحات من أرقامه ---------- */
function suggestView(){
  var st=itemStats(monthStart(thisMonth()),monthEnd(thisMonth()));
  var arr=Object.keys(st).map(function(k){var o=st[k];o.profit=o.rev-o.cost;o.margin=o.rev>0?Math.round(o.profit*100/o.rev):0;return o;});
  var tips=[];
  var dead=[];
  S.items.forEach(function(it){
    if(!(Number(it.qty)>0))return;
    var last=lastSaleOfItem(it.id);
    var days=last?Math.floor((new Date(today())-new Date(last))/86400000):999;
    if(days>=60)dead.push({name:it.name,qty:q3(it.qty),val:Math.round((Number(it.cost)||0)*q3(it.qty)),days:days});
  });
  dead.sort(function(a,b){return b.val-a.val;});
  if(dead.length){
    var d0=dead[0];
    tips.push('عندك '+fmtMoney(d0.val)+' ج.م واقفين في '+dead.length+' صنف مش بيتباعوا. ابدأ بـ«'+d0.name+'» ('+fmtQty(d0.qty)+' قطعة) — اعمل عليه عرض «٢ بواحد» أو خصم ١٠٪ وحدد له مكان قدام في المحل.');
  }
  var lowMargin=arr.filter(function(x){return x.margin<15&&x.qty>0;}).sort(function(a,b){return a.margin-b.margin;});
  if(lowMargin.length){
    var lm=lowMargin[0];
    tips.push('«'+lm.name+'» هامشه '+lm.margin+'% بس — يعني كل ١٠٠ جنيه بيع بتكسبك '+lm.margin+' جنيه. لو رفعت سعره ٥ جنيه أو اشتريته أرخص، هامشه يبقى أحسن من غير ما تبيع أقل.');
  }
  var best=arr.filter(function(x){return x.margin>=30;}).sort(function(a,b){return b.profit-a.profit;});
  if(best.length){
    var b0=best[0];
    tips.push('أحسن حاجة عندك «'+b0.name+'»: هامش '+b0.margin+'% وكسبك '+fmtMoney(b0.profit)+' ج.م الشهر ده. خلّيه قريب من الكاشير ولفت نظر الزباين عليه.');
  }
  var owed=totalOwed();
  if(owed>0){
    var old=overdueList();
    tips.push('عندك '+fmtMoney(owed)+' ج.م عند الزباين'+(old.length?('، منهم '+old.length+' حساب متأخر أكتر من ٣٠ يوم'):'')+'. التحصيل أرخص مكسب — ابعت تذكير واتساب من تاب الزباين.');
  }
  var supOwed=totalSupOwed();
  if(supOwed>0)tips.push('عليك '+fmtMoney(supOwed)+' ج.م للموردين. لو دفعتهم قبل ميعادهم اطلب خصم كاش — كتير بيوافقوا.');
  var boxTot=0;S.boxes.forEach(function(b){boxTot+=boxBalance(b.id);});
  if(boxTot>0&&supOwed>0)tips.push('فيه '+fmtMoney(boxTot)+' ج.م في الخزاين وعليك '+fmtMoney(supOwed)+' ج.م. سدّد اللي عليك الأول قبل ما تشتري بضاعة جديدة بالكاش.');
  if(!tips.length)tips.push('لسه مفيش أرقام كفاية. سجّل مبيعاتك ومشترياتك أسبوع وهتلاقي اقتراحات مبنية على أرقامك.');
  var html='<div class="topcard"><div class="lbl">اقتراحات من أرقامك</div>'+
    '<div class="meta">مبنية على مبيعاتك ومخزونك وحسابات زباينك — مش كلام عام</div></div>';
  html+=tips.map(function(t){return '<div class="card"><div style="font-size:13px;line-height:1.7">'+esc(t)+'</div></div>';}).join('');
  return html;
}

/* ================= الخزاين ================= */
function thisMonth(){return monthKey(new Date());}
function monthLabel(m){
  var p=String(m||'').split('-');
  if(p.length!==2)return '';
  var i=Number(p[1])-1;
  return (MONTHS_AR[i]||'')+' '+p[0];
}
function shiftMonth(m,delta){
  var p=String(m||thisMonth()).split('-');
  var y=Number(p[0]), mo=Number(p[1])-1+delta;
  return monthKey(new Date(y,mo,1));
}
function inMonth(dateStr,m){return String(dateStr||'').indexOf(String(m||''))===0;}

function todayExpenses(){
  var d=today(),out=[];
  for(var i=0;i<S.expenses.length;i++)if(S.expenses[i].date===d)out.push(S.expenses[i]);
  return out;
}
function todayPayments(){
  var d=today(),out=[];
  for(var i=0;i<S.entries.length;i++){var e=S.entries[i];if(e.type==='payment'&&e.date===d)out.push(e);}
  return out;
}
/* أرقام النهارده: المبيعات، الكاش اللي دخل، الآجل اللي اتسجل، الدفعات، المصروفات، الصافي */
function todayStats(){
  var ts=todaySales(), ps=todayPayments(), ex=todayExpenses();
  var cashFromSales=sumOf(ts,'paid');
  var paidIn=sumOf(ps,'amount');
  var cash=cashFromSales+paidIn;
  var exp=sumOf(ex,'amount');
  return {
    salesCount:ts.length, salesTotal:sumOf(ts,'total'),
    cashFromSales:cashFromSales, credit:sumOf(ts,'due'),
    payCount:ps.length, paidIn:paidIn,
    cash:cash, exp:exp, net:cash-exp
  };
}
/* ================= المحاسبة: دليل حسابات وقيود مزدوجة ================= */
var CHART=[
  {code:'1000',name:'النقدية',type:'asset'},
  {code:'1100',name:'العملاء (مدينون)',type:'asset'},
  {code:'1200',name:'المخزون',type:'asset'},
  {code:'1300',name:'أصول ثابتة',type:'asset'},
  {code:'1350',name:'مجمع الإهلاك',type:'asset'},
  {code:'2000',name:'الموردون',type:'liability'},
  {code:'2100',name:'قروض',type:'liability'},
  {code:'3000',name:'رأس المال',type:'equity'},
  {code:'3100',name:'مسحوبات',type:'equity'},
  {code:'3900',name:'أرصدة افتتاحية',type:'equity'},
  {code:'4000',name:'إيرادات المبيعات',type:'revenue'},
  {code:'4100',name:'إيرادات أخرى',type:'revenue'},
  {code:'4010',name:'مرتجع مبيعات (تخفيض)',type:'revenue'},
  {code:'5000',name:'تكلفة البضاعة المباعة',type:'expense'},
  {code:'6000',name:'مصروفات تشغيل',type:'expense'}
];
var ACC_CASH='1000', ACC_AR='1100', ACC_INV='1200', ACC_FIXED='1300', ACC_ACCUM='1350',
    ACC_AP='2000', ACC_LOAN='2100', ACC_CAP='3000', ACC_DRAW='3100', ACC_OPEN='3900',
    ACC_SALES='4000', ACC_SRET='4010', ACC_OTHER='4100', ACC_COGS='5000', ACC_OPEX='6000';
function acc(code){
  for(var i=0;i<S.accounts.length;i++)if(S.accounts[i].code===code)return S.accounts[i];
  return null;
}
function accName(code){
  var a=acc(code);
  return a?a.name:code;
}
function seedChart(){
  var added=0;
  CHART.forEach(function(c){
    if(!acc(c.code)){S.accounts.push({code:c.code,name:c.name,type:c.type,system:true});added++;}
  });
  return added;
}
/* حساب نقدية لكل خزنة */
function boxAccount(boxId){
  var b=box(boxId);
  if(!b)return ACC_CASH;
  if(b.acc&&acc(b.acc))return b.acc;
  var n=1001;
  while(acc(String(n)))n++;
  var code=String(n);
  S.accounts.push({code:code,name:'نقدية: '+b.name,type:'asset',boxId:b.id});
  putAccount(S.accounts[S.accounts.length-1]);
  b.acc=code;
  putBox(b);
  return code;
}
function postJournal(date,memo,refType,refId,lines){
  var dr=0,cr=0,i;
  for(i=0;i<lines.length;i++){dr+=Math.round(lines[i].debit||0);cr+=Math.round(lines[i].credit||0);}
  if(dr!==cr||!dr){if(window.console)console.error('unbalanced journal',memo,dr,cr);return null;}
  var j={id:uid(),date:date||today(),memo:memo||'',ref:{t:refType||'manual',id:refId||''},
    lines:lines.map(function(l){return {acc:l.acc,debit:Math.round(l.debit||0),credit:Math.round(l.credit||0)};}),
    createdAt:Date.now()};
  S.journal.push(j);
  putJournalDoc(j);
  return j;
}
function unpostRef(refType,refId){
  if(!refType||!refId)return 0;
  var keep=[],gone=[];
  S.journal.forEach(function(j){
    if(j.ref&&j.ref.t===refType&&j.ref.id===refId)gone.push(j);else keep.push(j);
  });
  if(!gone.length)return 0;
  S.journal=keep;
  if(storageMode==='idb')gone.forEach(function(j){dbDel('journal',j.id).catch(saveFail);});
  else persistLocal();
  return gone.length;
}
function accBalances(){
  var m={};
  S.accounts.forEach(function(a){m[a.code]={dr:0,cr:0};});
  S.journal.forEach(function(j){
    (j.lines||[]).forEach(function(l){
      if(!m[l.acc])m[l.acc]={dr:0,cr:0};
      m[l.acc].dr+=l.debit||0;
      m[l.acc].cr+=l.credit||0;
    });
  });
  return m;
}
function accBalance(code){
  var m=accBalances()[code];
  if(!m)return 0;
  var a=acc(code),t=a?a.type:'asset';
  if(t==='asset'||t==='expense')return m.dr-m.cr;
  return m.cr-m.dr;
}
function trialBalance(){
  var m=accBalances(),rows=[],tdr=0,tcr=0;
  Object.keys(m).sort().forEach(function(code){
    var r=m[code];
    if(!r.dr&&!r.cr)return;
    var net=r.dr-r.cr;
    var row={code:code,name:accName(code),debit:net>0?net:0,credit:net<0?-net:0};
    tdr+=row.debit;tcr+=row.credit;
    rows.push(row);
  });
  return {rows:rows,debit:tdr,credit:tcr,balanced:tdr===tcr};
}
function isInRange(d,a,b){return (!a||d>=a)&&(!b||d<=b);}
function incomeStatement(from,to){
  var rev=0,cogs=0,opex=0,other=0;
  S.journal.forEach(function(j){
    if(!isInRange(j.date,from,to))return;
    (j.lines||[]).forEach(function(l){
      var a=acc(l.acc);
      if(!a)return;
      var net=(l.credit||0)-(l.debit||0);
      if(a.code===ACC_SALES||a.code===ACC_SRET)rev+=net;
      else if(a.code===ACC_COGS)cogs+=(l.debit||0)-(l.credit||0);
      else if(a.code===ACC_OPEX)opex+=(l.debit||0)-(l.credit||0);
      else if(a.code===ACC_OTHER)other+=net;
    });
  });
  return {rev:rev+other,cogs:cogs,opex:opex,gross:rev-cogs,net:rev-cogs-opex+other};
}

/* القيود الأوتوماتيك */
function postSaleJournal(sl){
  unpostRef('sale',sl.id);
  var lines=[];
  if(sl.paid>0)lines.push({acc:boxAccount(sl.boxId||defaultBoxId()),debit:sl.paid});
  if(sl.due>0)lines.push({acc:ACC_AR,debit:sl.due});
  lines.push({acc:ACC_SALES,credit:sl.total});
  var cost=0;
  (sl.lines||[]).forEach(function(l){cost+=Math.round((Number(l.cost)||0)*q3(Number(l.qty)||0));});
  if(cost>0){
    lines.push({acc:ACC_COGS,debit:cost});
    lines.push({acc:ACC_INV,credit:cost});
  }
  return postJournal(sl.date,'بيعة'+(sl.customerName?' — '+sl.customerName:''),'sale',sl.id,lines);
}
function postPaymentJournal(e){
  unpostRef('entry',e.id);
  if(e.type==='payment'){
    return postJournal(e.date,'دفعة من زبون','entry',e.id,[
      {acc:boxAccount(e.boxId||defaultBoxId()),debit:e.amount},
      {acc:ACC_AR,credit:e.amount}
    ]);
  }
  /* آجل جاي من فاتورة بيع: البيعة نفسها قيّدت الإيراد والعملاء، فمفيش قيد تاني */
  if(e.saleId)return null;
  return postJournal(e.date,'آجل مسجل','entry',e.id,[
    {acc:ACC_AR,debit:e.amount},
    {acc:ACC_SALES,credit:e.amount}
  ]);
}
function postExpenseJournal(x){
  unpostRef('expense',x.id);
  return postJournal(x.date,'مصروف: '+(x.cat||'أخرى'),'expense',x.id,[
    {acc:ACC_OPEX,debit:x.amount},
    {acc:boxAccount(x.boxId||defaultBoxId()),credit:x.amount}
  ]);
}
function postTransferJournal(t){
  unpostRef('transfer',t.id);
  return postJournal(t.date,'تحويل بين خزنتين'+(t.note?' — '+t.note:''),'transfer',t.id,[
    {acc:boxAccount(t.to),debit:t.amount},
    {acc:boxAccount(t.from),credit:t.amount}
  ]);
}
function postOpeningJournal(date,lines,memo){
  return postJournal(date||today(),memo||'قيد افتتاحي','opening','',lines);
}

/* ================= الموردين وفواتير الشراء والمرتجعات ================= */
function sup(id){
  for(var i=0;i<S.suppliers.length;i++)if(S.suppliers[i].id===id)return S.suppliers[i];
  return null;
}
function supName(id){var s2=sup(id);return s2?s2.name:'';}
function purchase(id){
  for(var i=0;i<S.purchases.length;i++)if(S.purchases[i].id===id)return S.purchases[i];
  return null;
}
function ret(id){
  for(var i=0;i<S.returns.length;i++)if(S.returns[i].id===id)return S.returns[i];
  return null;
}
function spay(id){
  for(var i=0;i<S.spayments.length;i++)if(S.spayments[i].id===id)return S.spayments[i];
  return null;
}
/* رصيد المورد = اللي عليه من فواتير الشراء − المرتجعات اللي خصمناها من حسابه − الدفعات */
function supBal(sid){
  var b=0;
  S.purchases.forEach(function(p){if(p.supplierId===sid)b+=Math.round(Number(p.due)||0);});
  S.returns.forEach(function(r){if(r.kind==='purchase'&&r.supplierId===sid&&r.refund==='credit')b-=Math.round(Number(r.total)||0);});
  S.spayments.forEach(function(x){if(x.supplierId===sid)b-=Math.round(Number(x.amount)||0);});
  return b;
}
function totalSupOwed(){
  var t=0;S.suppliers.forEach(function(s2){var b=supBal(s2.id);if(b>0)t+=b;});
  return t;
}
/* حركة المخزون من فاتورة أو مرتجع: sign = +1 يزوّد، -1 ينقص */
function stockApply(lines,sign){
  (lines||[]).forEach(function(l){
    var it=item(l.itemId);
    if(!it)return;
    it.qty=q3(Math.max(0,(Number(it.qty)||0)+sign*q3(Number(l.qty)||0)));
    it.updatedAt=Date.now();
    putItem(it);
  });
}
function postPurchaseJournal(p){
  unpostRef('purchase',p.id);
  var lines=[{acc:ACC_INV,debit:p.total}];
  if(p.paid>0)lines.push({acc:boxAccount(p.boxId||defaultBoxId()),credit:p.paid});
  if(p.due>0)lines.push({acc:ACC_AP,credit:p.due});
  return postJournal(p.date,'فاتورة شراء'+(p.supplierName?' — '+p.supplierName:''),'purchase',p.id,lines);
}
function postPurReturnJournal(r){
  unpostRef('return',r.id);
  var lines=[];
  if(r.refund==='cash')lines.push({acc:boxAccount(r.boxId||defaultBoxId()),debit:r.total});
  else lines.push({acc:ACC_AP,debit:r.total});
  lines.push({acc:ACC_INV,credit:r.total});
  return postJournal(r.date,'مرتجع مشتريات'+(r.supplierName?' — '+r.supplierName:''),'return',r.id,lines);
}
function postSaleReturnJournal(r){
  unpostRef('return',r.id);
  var lines=[{acc:ACC_SRET,debit:r.total}];
  if(r.refund==='cash')lines.push({acc:boxAccount(r.boxId||defaultBoxId()),credit:r.total});
  else lines.push({acc:ACC_AR,credit:r.total});
  var cost=0;
  (r.lines||[]).forEach(function(l){cost+=Math.round((Number(l.cost)||0)*q3(Number(l.qty)||0));});
  if(cost>0){
    lines.push({acc:ACC_INV,debit:cost});
    lines.push({acc:ACC_COGS,credit:cost});
  }
  return postJournal(r.date,'مرتجع مبيعات'+(r.customerName?' — '+r.customerName:''),'return',r.id,lines);
}
function postSpayJournal(x){
  unpostRef('spay',x.id);
  return postJournal(x.date,'دفعة لمورد'+(x.supplierName?' — '+x.supplierName:''),'spay',x.id,[
    {acc:ACC_AP,debit:x.amount},
    {acc:boxAccount(x.boxId||defaultBoxId()),credit:x.amount}
  ]);
}
/* المرتجعات المرتبطة بفاتورة بيع: الكمية اللي رجعت فعلاً لكل سطر */
function returnedQtyOfSale(saleId,itemId){
  var t=0;
  S.returns.forEach(function(r){
    if(r.kind!=='sale'||r.saleId!==saleId)return;
    (r.lines||[]).forEach(function(l){if(l.itemId===itemId)t+=q3(Number(l.qty)||0);});
  });
  return q3(t);
}
function returnedQtyOfPurchase(purId,itemId){
  var t=0;
  S.returns.forEach(function(r){
    if(r.kind!=='purchase'||r.purchaseId!==purId)return;
    (r.lines||[]).forEach(function(l){if(l.itemId===itemId)t+=q3(Number(l.qty)||0);});
  });
  return q3(t);
}
/* مسح فاتورة شراء: بنرجّع المخزون ونشيل القيد */
function delPurchaseAction(id){
  var p=purchase(id);if(!p)return;
  modal('مسح فاتورة الشراء','الفاتورة هتتشال، والمخزون هينقص بالكميات اللي دخلت، والقيد بيتشال. تقدر ترجع في أول ٨ ثواني.',[
    {label:'امسح',style:'grey',fn:function(){
      var idx=S.purchases.indexOf(p);
      S.purchases=S.purchases.filter(function(x){return x.id!==id;});
      delPurchaseRec(id);
      stockApply(p.lines,-1);
      unpostRef('purchase',id);
      go('purchases');
      toast('الفاتورة اتمسحت',function(){
        S.purchases.splice(idx,0,p);
        putPurchase(p);
        stockApply(p.lines,1);
        postPurchaseJournal(p);
        go('purchases');
        toast('رجّعنا الفاتورة');
      });
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}
  ]);
}
function delReturnAction(id){
  var r=ret(id);if(!r)return;
  modal('مسح المرتجع','المرتجع هيتشال والقيد بيتشال، والمخزون والرصيد يرجعوا زي الأول.',[
    {label:'امسح',style:'grey',fn:function(){
      var idx=S.returns.indexOf(r);
      S.returns=S.returns.filter(function(x){return x.id!==id;});
      delRetRec(id);
      stockApply(r.lines,r.kind==='purchase'?1:-1);
      unpostRef('return',id);
      render();
      toast('المرتجع اتمسح',function(){
        S.returns.splice(idx,0,r);
        putRet(r);
        stockApply(r.lines,r.kind==='purchase'?-1:1);
        if(r.kind==='purchase')postPurReturnJournal(r);else postSaleReturnJournal(r);
        render();
        toast('رجّعنا المرتجع');
      });
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}
  ]);
}
function delSpayAction(id){
  var x=spay(id);if(!x)return;
  S.spayments=S.spayments.filter(function(y){return y.id!==id;});
  delSpayRec(id);
  unpostRef('spay',id);
  render();
  toast('الدفعة اتمسحت');
}

/* ================= الخزاين ================= */
var BOX_TYPES=[
  {id:'cash',label:'كاش',ref:'',ph:''},
  {id:'vodafone',label:'فودافون كاش',ref:'رقم المحفظة',ph:'01012345678'},
  {id:'instapay',label:'إنستاباي',ref:'رقم الموبايل أو العنوان',ph:'name@instapay'},
  {id:'bank',label:'حساب بنكي',ref:'آخر ٤ أرقام من الحساب',ph:'1234'},
  {id:'other',label:'غير ذلك',ref:'تعريف مختصر (اختياري)',ph:''}
];
function boxType(id){
  for(var i=0;i<BOX_TYPES.length;i++)if(BOX_TYPES[i].id===id)return BOX_TYPES[i];
  return BOX_TYPES[0];
}
function box(id){
  for(var i=0;i<S.boxes.length;i++)if(S.boxes[i].id===id)return S.boxes[i];
  return null;
}
function boxName(id){
  var b=box(id);
  return b?b.name:'بدون خزنة';
}
function defaultBoxId(){
  if(S.meta&&S.meta.defaultBoxId&&box(S.meta.defaultBoxId))return S.meta.defaultBoxId;
  if(S.meta&&S.meta.lastBoxId&&box(S.meta.lastBoxId))return S.meta.lastBoxId;
  return S.boxes.length?S.boxes[0].id:'';
}
function setLastBox(id){
  if(!box(id))return;
  S.meta.lastBoxId=id;
  putMeta('lastBoxId',id);
}
function boxBalance(id){
  var bal=0;
  var b=box(id);
  if(b)bal+=Number(b.opening)||0;
  for(var i=0;i<S.sales.length;i++)if(S.sales[i].boxId===id)bal+=(Number(S.sales[i].paid)||0);
  for(var j=0;j<S.entries.length;j++){var e=S.entries[j];if(e.type==='payment'&&e.boxId===id)bal+=(Number(e.amount)||0);}
  for(var k=0;k<S.expenses.length;k++)if(S.expenses[k].boxId===id)bal-=(Number(S.expenses[k].amount)||0);
  for(var m=0;m<S.transfers.length;m++){
    var t=S.transfers[m];
    if(t.from===id)bal-=(Number(t.amount)||0);
    if(t.to===id)bal+=(Number(t.amount)||0);
  }
  return bal;
}
function boxesSplit(){
  var cash=0,digital=0;
  S.boxes.forEach(function(b){
    var v=boxBalance(b.id);
    if(b.type==='cash')cash+=v; else digital+=v;
  });
  return {cash:cash,digital:digital,total:cash+digital};
}
function boxChip(id){
  var b=box(id);
  if(!b)return '';
  var t=boxType(b.type);
  return '<span class="chip">'+esc(b.name)+' · '+esc(t.label)+(b.ref?' · '+esc(b.ref):'')+'</span>';
}

var formBox=null;   /* الخزنة المختارة في فورم الدفعة أو المصروف */
var formRetMode='credit';   /* طريقة رد المرتجع: خصم من الحساب أو كاش */
var drawerBox=null; /* الخزنة المختارة في شاشة الدرج */
function boxPickerHtml(cur,act){
  if(!S.boxes.length)return '';
  var c=cur||defaultBoxId();
  return '<div style="font-size:13px;font-weight:900;margin:12px 0 6px">الخزنة</div>'+
    '<div class="seg" style="flex-wrap:wrap">'+S.boxes.map(function(b){
      return '<button data-act="'+act+'" data-id="'+esc(b.id)+'" class="'+(b.id===c?'on':'')+'">'+esc(b.name)+'</button>';
    }).join('')+'</div>';
}
function boxToday(id){
  var inn=0,out=0,td=today();
  S.sales.forEach(function(x){if(x.boxId===id&&x.date===td)inn+=(Number(x.paid)||0);});
  S.entries.forEach(function(e){if(e.type==='payment'&&e.boxId===id&&e.date===td)inn+=(Number(e.amount)||0);});
  S.expenses.forEach(function(x){if(x.boxId===id&&x.date===td)out+=(Number(x.amount)||0);});
  S.transfers.forEach(function(t){
    if(t.date!==td)return;
    if(t.to===id)inn+=(Number(t.amount)||0);
    if(t.from===id)out+=(Number(t.amount)||0);
  });
  return {inn:inn,out:out,net:inn-out};
}
function boxesTodayHtml(){
  if(!S.boxes.length)return '';
  var sp=boxesSplit();
  var rows=S.boxes.map(function(b){
    var bal=boxBalance(b.id);
    var tl=boxType(b.type).label;
    return '<div class="hrow">'+(b.name.indexOf(tl)<0?'<div class="d" style="flex:0 0 66px">'+esc(tl)+'</div>':'')+
      '<div class="t">'+esc(b.name)+(b.ref?' · '+esc(b.ref):'')+'</div>'+
      '<div class="amt '+(bal<0?'debt':'pay')+'">'+fmtMoney(bal)+'</div></div>';
  }).join('');
  return '<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">الخزاين</div>'+
    rows+
    '<div class="kv" style="margin-top:6px"><span class="k">إجمالي الكاش</span><span class="v">'+fmtMoney(sp.cash)+' ج.م</span></div>'+
    '<div class="kv"><span class="k">إجمالي الديجيتال</span><span class="v">'+fmtMoney(sp.digital)+' ج.م</span></div>'+
    '<div class="kv"><span class="k">الإجمالي</span><span class="v">'+fmtMoney(sp.total)+' ج.م</span></div>'+
    '<button class="btn ghost sm" style="margin-top:8px" data-act="openBoxes">إدارة الخزاين</button></div>';
}

function installView(){
  var stand=isStandalone();
  var html='<div class="topcard"><div class="lbl">التطبيق على شاشة الموبايل</div>'+
      '<div class="big" style="font-size:24px">ثبّت الدفتر</div>'+
      '<div class="meta">'+(stand?'التطبيق مثبت وشغال من الشاشة':'لسه بيفتح من المتصفح')+'</div></div>';
  if(stand){
    html+='<div class="card"><div class="note" style="margin:0">التطبيق مثبت على الشاشة بالفعل — بيفتح من غير شريط المتصفح وبيشتغل من غير نت. لو عايز تشيله، اضغط مطولًا على الأيقونة واختار «إزالة».</div></div>';
    return html;
  }
  html+='<div class="card">'+
      '<div class="note" style="margin:0 0 10px">التثبيت بيخلي الدفتر أيقونة على شاشة الموبايل: بيفتح بسرعة، من غير شريط المتصفح، وبيشتغل من غير نت بعد أول فتح.</div>'+
      '<button class="btn" id="btnInstall" data-act="install">'+(isIOS()?'إزاي أثبّته على الآيفون':'ثبّت التطبيق على الشاشة')+'</button>'+
    '</div>';
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">لو الزرار مش شغال</div>'+
      '<div class="note" style="margin:0">'+
      (isIOS()
        ? 'على الآيفون: من سفاري دوس زرار <b>المشاركة</b> تحت في النص ← <b>«إضافة إلى الشاشة الرئيسية»</b> ← <b>«إضافة»</b>.'
        : 'من قائمة المتصفح (النقط التلاتة) اختار <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.<br>لو الخيار مش موجود، افتح التطبيق مرة تانية من نفس اللينك وجرب — بعض المتصفحات بتسمح بالتثبيت بعد أول أو تاني فتح.')+
      '</div></div>';
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">بعد التثبيت</div>'+
      '<div class="note" style="margin:0">بياناتك بتفضل زي ما هي — التثبيت مجرد اختصار للشاشة. وبرضه نزّل نسخة احتياطية كل فترة من «إعدادات».</div></div>';
  return html;
}

function boxesView(){
  var html='<div class="topcard"><div class="lbl">إجمالي الفلوس في كل الخزاين</div>'+
      '<div class="big">'+fmtMoney(boxesSplit().total)+' ج.م</div>'+
      '<div class="meta">كاش '+fmtMoney(boxesSplit().cash)+' · ديجيتال '+fmtMoney(boxesSplit().digital)+'</div></div>';
  html+='<div class="card">';
  if(!S.boxes.length){
    html+='<div class="empty">لسه مفيش خزاين — دوس «خزنة جديدة» تحت</div>';
  }else{
    html+=S.boxes.map(function(b){
      var t=boxType(b.type),bal=boxBalance(b.id);
      var showType=b.name.indexOf(t.label)<0;
      return '<div class="hrow" data-act="editBox" data-id="'+esc(b.id)+'">'+
        (showType?'<div class="d" style="flex:0 0 74px">'+esc(t.label)+'</div>':'')+
        '<div class="t">'+esc(b.name)+(b.ref?' · '+esc(b.ref):'')+'</div>'+
        '<div class="amt '+(bal<0?'debt':'pay')+'">'+fmtMoney(bal)+'</div></div>';
    }).join('');
  }
  html+='</div>';
  html+='<button class="btn" data-act="newBox">+ خزنة جديدة</button>';
  html+='<button class="btn ghost" data-act="newTransfer">⇄ تحويل بين خزنتين</button>';
  html+='<div class="note">الرصيد بيتحسب من الحركات نفسها: الافتتاحي + اللي دخل − اللي خرج + التحويلات. يعني بيفضل مظبوط لوحده ومحتاجش تعدّله بإيدك.</div>';
  return html;
}
function transferForm(){
  if(S.boxes.length<2){
    return '<div class="empty">التحويل محتاج خزنتين على الأقل. ضيف خزنة تانية الأول.</div>'+
      '<button class="btn" data-act="newBox">+ خزنة جديدة</button>'+
      '<button class="btn ghost" data-act="openBoxes">رجوع للخزاين</button>';
  }
  var opts=function(sel){
    return S.boxes.map(function(b){
      return '<option value="'+esc(b.id)+'"'+(b.id===sel?' selected':'')+'>'+esc(b.name)+' ('+esc(boxType(b.type).label)+') — '+fmtMoney(boxBalance(b.id))+'</option>';
    }).join('');
  };
  var fromId=view.transFrom||S.boxes[0].id;
  var toId=view.transTo||((S.boxes[1]&&S.boxes[1].id)||S.boxes[0].id);
  return '<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>من خزنة</span><select id="tfFrom">'+opts(fromId)+'</select></label>'+
      '<label class="fld"><span>إلى خزنة</span><select id="tfTo">'+opts(toId)+'</select></label>'+
      '<label class="fld"><span>المبلغ (جنيه)</span><input type="text" id="tfAmount" inputmode="decimal" dir="ltr" style="text-align:right;font-size:22px;font-weight:900" placeholder="0"></label>'+
      '<label class="fld"><span>ملاحظة (اختياري)</span><input type="text" id="tfNote" autocomplete="off" placeholder="مثلاً: تحويل من الدرج للمحفظة"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveTransfer">سجّل التحويل</button>'+
    '<div class="note">التحويل بينقص من خزنة ويزود التانية بنفس اللحظة، فمجموع فلوسك مش بيتغير — الفلوس بتتنقل بس.</div>';
}
function saveTransfer(){
  var f=document.getElementById('tfFrom'),t=document.getElementById('tfTo');
  var a=document.getElementById('tfAmount'),n=document.getElementById('tfNote');
  var from=f?f.value:'',to=t?t.value:'';
  var amt=toPiasters(a?a.value:'');
  if(!from||!to||from===to){toast('اختار خزنتين مختلفتين');return;}
  if(!(amt>0)){toast('اكتب مبلغ التحويل');if(a)a.focus();return;}
  var fromBal=boxBalance(from);
  if(amt>fromBal){
    toast('اللي في '+boxName(from)+' أقل من كده ('+fmtMoney(fromBal)+' ج.م)');
    return;
  }
  var rec={id:uid(),date:today(),from:from,to:to,amount:amt,
    note:(n&&n.value?String(n.value).trim():''),createdAt:Date.now()};
  S.transfers.push(rec);
  putTransfer(rec);
  try{postTransferJournal(rec);}catch(e4){if(window.console)console.error('post transfer',e4);}
  toast('التحويل اتسجل');
  go('boxes');
}

function boxForm(id){
  var b=id?box(id):null;
  var type=b?b.type:'cash';
  var html='<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>اسم الخزنة</span><input type="text" id="bxName" value="'+(b?esc(b.name):'')+'" placeholder="مثلاً: فودافون كاش ١"></label>'+
      '<div style="font-size:13px;font-weight:900;margin:12px 0 6px">نوع الخزنة</div>'+
      '<div class="seg" id="bxTypeSeg">'+BOX_TYPES.map(function(t){
        return '<button data-act="boxType" data-id="'+t.id+'" class="'+(t.id===type?'on':'')+'">'+esc(t.label)+'</button>';
      }).join('')+'</div>'+
      '<div id="bxRefWrap" style="'+(boxType(type).ref?'':'display:none')+'">'+
        '<label class="fld"><span id="bxRefLbl">'+esc(boxType(type).ref)+'</span><input type="text" id="bxRef" dir="ltr" style="text-align:right" value="'+(b?esc(b.ref||''):'')+'" placeholder="'+esc(boxType(type).ph)+'"></label>'+
      '</div>'+
      '<label class="fld"><span>رصيد افتتاحي (جنيه) — لو الخزنة فيها فلوس من قبل الدفتر</span><input type="text" id="bxOpen" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(b?esc(piToInput(b.opening||0)):'0')+'" placeholder="0"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveBox" data-id="'+(b?esc(b.id):'')+'">'+(b?'حفظ التعديل':'إضافة الخزنة')+'</button>'+
    (b?'<button class="btn red" data-act="delBox" data-id="'+esc(b.id)+'">مسح الخزنة</button>':'')+
    '<div class="note">الخزنة اللي فيها حركات مينفعش تتمسح — تقدر تسيبها برصيد صفر.</div>';
  return html;
}
function setBoxType(t){
  boxFormType=t;
  var seg=document.getElementById('bxTypeSeg');
  if(seg)[].forEach.call(seg.querySelectorAll('button'),function(b){
    b.classList.toggle('on',b.getAttribute('data-id')===t);
  });
  var info=boxType(t);
  var wrap=document.getElementById('bxRefWrap');
  var lbl=document.getElementById('bxRefLbl');
  var inp=document.getElementById('bxRef');
  if(wrap)wrap.style.display=info.ref?'':'none';
  if(lbl)lbl.textContent=info.ref;
  if(inp)inp.placeholder=info.ph;
}
var boxFormType='cash';
function saveBox(id){
  var nEl=document.getElementById('bxName');
  var name=String(nEl&&nEl.value||'').trim();
  if(!name){toast('اكتب اسم الخزنة');if(nEl)nEl.focus();return;}
  var type=boxFormType||'cash';
  var refEl=document.getElementById('bxRef');
  var ref=refEl?String(refEl.value||'').trim():'';
  if(boxType(type).ref&&!ref){toast('اكتب '+boxType(type).ref);if(refEl)refEl.focus();return;}
  var openEl=document.getElementById('bxOpen');
  var opening=Math.max(0,toPiasters(openEl?openEl.value:'0'));
  var cur=id?box(id):null;
  var rec=cur?cur:{id:uid(),createdAt:Date.now()};
  rec.name=name;rec.type=type;rec.ref=ref;rec.opening=opening;rec.updatedAt=Date.now();
  if(!cur)S.boxes.push(rec);
  putBox(rec);
  if(!S.meta.defaultBoxId)putMeta('defaultBoxId',rec.id);
  toast(cur?'الخزنة اتعدلت':'الخزنة اتضافت');
  go('boxes');
}
function delBox(id){
  var b=box(id);
  if(!b)return;
  var used=0;
  S.sales.forEach(function(x){if(x.boxId===id)used++;});
  S.entries.forEach(function(x){if(x.boxId===id)used++;});
  S.expenses.forEach(function(x){if(x.boxId===id)used++;});
  S.transfers.forEach(function(x){if(x.from===id||x.to===id)used++;});
  if(used){toast('الخزنة دي عليها '+used+' حركة — مينفعش تتمسح');return;}
  if(S.boxes.length<=1){toast('لازم تفضل خزنة واحدة على الأقل');return;}
  modal('مسح خزنة '+b.name,'مفيش عليها أي حركة، فهتتمسح خالص. متأكد؟',[
    {label:'امسح',style:'red',fn:function(){
      S.boxes=S.boxes.filter(function(x){return x.id!==id;});
      if(storageMode==='idb')dbDel('boxes',id).catch(saveFail);else persistLocal();
      if(S.meta.defaultBoxId===id){S.meta.defaultBoxId=S.boxes.length?S.boxes[0].id:'';putMeta('defaultBoxId',S.meta.defaultBoxId);}
      toast('الخزنة اتمسحت');
      go('boxes');
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}
  ]);
}

/* تقفيل الشهر: أي شهر مقفول ميتعدلش فيه */
function monthOf(ds){return String(ds||'').slice(0,7);}
function monthClosed(ds){
  var m=monthOf(ds);
  return !!(m&&S.meta&&S.meta.closed&&S.meta.closed[m]);
}
function monthLockToast(){toast('الشهر ده مقفول — افتحه من «تقارير الشهر» الأول');}
function closeMonth(m){
  if(!m)return;
  if(m===thisMonth()){toast('الشهر الحالي لسه شغال — اقفله بعد ما يخلص');return;}
  var sales=[],exps=[];
  for(var i=0;i<S.sales.length;i++)if(inMonth(S.sales[i].date,m))sales.push(S.sales[i]);
  for(var j=0;j<S.expenses.length;j++)if(inMonth(S.expenses[j].date,m))exps.push(S.expenses[j]);
  var sum={at:Date.now(),sales:sales.length,total:sumOf(sales,'total'),profit:sumOf(sales,'profit'),exp:sumOf(exps,'amount')};
  sum.net=sum.profit-sum.exp;
  modal('تقفيل شهر '+monthLabel(m),
    'هيتقفل الشهر ده ومش هتقدر تعدّل أو تمسح أي حركة أو مصروف أو بيعة فيه من التطبيق.<br><br>'+
    'مبيعات الشهر: '+fmtMoney(sum.total)+' ج.م · الربح: '+fmtMoney(sum.profit)+' ج.م · المصروفات: '+fmtMoney(sum.exp)+' ج.م'+
    '<br><br>تقدر تفتحه تاني في أي وقت من نفس الشاشة.',
    [{label:'اقفل الشهر',fn:function(){
        var c=S.meta.closed||{};
        c[m]=sum;
        S.meta.closed=c;
        putMeta('closed',c);
        toast('شهر '+monthLabel(m)+' اتقفل');
        render();
      }},
     {label:'إلغاء',style:'ghost',fn:function(){}}]);
}
function openMonth(m){
  modal('فتح شهر '+monthLabel(m)+' تاني','لو فتحت الشهر هيرجع يتعدل فيه عادي. متأكد؟',[
    {label:'افتحه',style:'grey',fn:function(){
      var c=S.meta.closed||{};
      delete c[m];
      S.meta.closed=c;
      putMeta('closed',c);
      toast('شهر '+monthLabel(m)+' اتفتح');
      render();
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}]);
}

/* حساب الدرج: الكاش اللي عدّيته في الدرج مقابل المتوقع */
function drawerToday(bid){
  bid=bid||defaultBoxId();
  for(var i=0;i<S.drawer.length;i++)if(S.drawer[i].date===today()&&(S.drawer[i].boxId||defaultBoxId())===bid)return S.drawer[i];
  return null;
}
function drawerView(){
  var bid=(drawerBox&&box(drawerBox))?drawerBox:defaultBoxId();
  var st=boxToday(bid);
  var expect=st.net;
  var rec=drawerToday(bid);
  var html='';
  if(S.boxes.length>1){
    html+='<div class="seg" style="flex-wrap:wrap">'+S.boxes.map(function(b){
      return '<button data-act="drawerBox" data-id="'+esc(b.id)+'" class="'+(b.id===bid?'on':'')+'">'+esc(b.name)+'</button>';
    }).join('')+'</div>';
  }
  html+='<div class="topcard"><div class="lbl">المتوقع في '+esc(boxName(bid))+' النهارده</div>'+
      '<div class="big">'+fmtMoney(expect)+' ج.م</div>'+
      '<div class="meta">داخل '+fmtMoney(st.inn)+' − خارج '+fmtMoney(st.out)+'</div></div>';
  html+='<div class="card">'+
      '<label class="fld" style="margin:0"><span>المبلغ اللي عدّيته (جنيه)</span>'+
        '<input type="text" id="dCount" inputmode="decimal" dir="ltr" style="text-align:right;font-size:22px;font-weight:900" value="'+(rec?esc(piToInput(rec.counted)):'')+'" placeholder="0"></label>'+
      '<div class="kv" style="margin-top:8px"><span class="k">الفرق</span><span class="v" id="dDiff">—</span></div>'+
      '<label class="fld"><span>ملاحظة (اختياري)</span><input type="text" id="dNote" autocomplete="off" value="'+(rec?esc(rec.note||''):'')+'" placeholder="مثلاً: 20 جنيه فكة"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveDrawer">حفظ حساب الدرج</button>';
  var list=S.drawer.slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date));}).slice(0,14);
  if(list.length){
    html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">آخر الأيام</div>'+
      list.map(function(r){
        return '<div class="hrow"><div class="d">'+dstr(r.date)+'</div>'+
          '<div class="t">'+esc(boxName(r.boxId||defaultBoxId()))+' · '+fmtMoney(r.counted)+' من '+fmtMoney(r.expected)+'</div>'+
          '<div class="amt '+(Math.round(r.diff)===0?'pay':'debt')+'">'+(Math.round(r.diff)===0?'مظبوط':((r.diff<0?'ناقص ':'زيادة ')+fmtMoney(Math.abs(r.diff))))+'</div></div>';
      }).join('')+'</div>';
  }
  html+='<div class="note">الفرق = الكاش اللي عدّيته − المتوقع. لو الفرق بالسالب يبقى فيه نقص، ولو بالموجب يبقى فيه زيادة.</div>';
  return html;
}
function saveDrawer(){
  var el=document.getElementById('dCount');
  var counted=toPiasters(el?el.value:'');
  if(!(counted>=0)||!el||String(el.value).trim()===''){toast('اكتب الكاش اللي عدّيته');if(el)el.focus();return;}
  var bid=(drawerBox&&box(drawerBox))?drawerBox:defaultBoxId();
  var st=boxToday(bid);
  var expect=st.net;
  var noteEl=document.getElementById('dNote');
  var old=drawerToday(bid);
  var rec={id:old?old.id:uid(),date:today(),boxId:bid,counted:counted,expected:expect,diff:counted-expect,
    note:(noteEl&&noteEl.value?String(noteEl.value).trim():''),createdAt:old?old.createdAt:Date.now(),updatedAt:Date.now()};
  if(old){
    for(var i=0;i<S.drawer.length;i++)if(S.drawer[i].id===old.id)S.drawer[i]=rec;
  }else{
    S.drawer.push(rec);
  }
  putDrawer(rec);
  toast('حساب الدرج اتحفظ');
  go('today');
}

function kvRow(k,v){return '<div class="kv"><span class="k">'+k+'</span><span class="v">'+v+'</span></div>';}

function todayView(){
  var st=todayStats();
  var ex=todayExpenses().slice().sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0);});
  var html='';
  html+='<div class="topcard">'+
      '<div class="lbl">صافي النهارده (كاش داخل − مصروفات)</div>'+
      '<div class="big"'+(st.net<0?' style="color:#b42318"':'')+'>'+fmtMoney(st.net)+' ج.م</div>'+
      '<div class="meta">'+dstr(today())+'</div>'+
    '</div>';
  html+='<div class="card">'+
      kvRow('مبيعات النهاردة ('+st.salesCount+' بيعة)',fmtMoney(st.salesTotal)+' ج.م')+
      kvRow('كاش داخل',fmtMoney(st.cash)+' ج.م')+
      kvRow('آجل اتسجل',fmtMoney(st.credit)+' ج.م')+
      kvRow('دفعات اتحصلت ('+st.payCount+')',fmtMoney(st.paidIn)+' ج.م')+
      kvRow('مصروفات النهارده',fmtMoney(st.exp)+' ج.م')+
    '</div>';
  html+='<div class="salebar">'+
      '<button class="btn" data-act="newExpense">+ مصروف</button>'+
      '<button class="btn grey" data-act="openReports">تقارير الشهر</button>'+
    '</div>';
  var drec=drawerToday(defaultBoxId());
  html+='<button class="btn '+(drec?'grey':'ghost')+'" data-act="openDrawer">'+(drec?('حساب الدرج: عدّيت '+fmtMoney(drec.counted)+' ج.م'):'حساب الدرج آخر اليوم')+'</button>';
  html+=boxesTodayHtml();
  if(ex.length){
    html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">مصروفات النهارده ('+ex.length+')</div>'+
      ex.map(function(x){
        return '<div class="hrow tap" role="button" tabindex="0" data-act="delExpense" data-id="'+esc(x.id)+'">'+
          '<div class="d">'+esc(x.cat||'أخرى')+'</div>'+
          '<div class="t">'+esc(x.note||'')+'</div>'+
          '<div class="amt debt">'+fmtMoney(x.amount)+' ج.م</div>'+
        '</div>';
      }).join('')+
      '<div class="note" style="margin-top:8px">اضغط على أي مصروف عشان تمسحه (فيه تراجع 8 ثواني).</div></div>';
  }else{
    html+='<div class="card"><div class="note">مفيش مصروفات متسجلة النهارده. لو اشتريت حاجة للمحل أو دفعت إيجار أو كهربا، سجّلها من «+ مصروف» عشان صافي اليوم يطلع صح.</div></div>';
  }
  html+='<button class="btn ghost" data-act="openExpenses">كل المصروفات</button>';
  html+='<div class="note" style="margin-top:10px">الصافي = الكاش اللي دخل النهارده ناقص مصروفات النهارده. الآجل مش كاش، عشان كده بيتحسب لوحده.</div>';
  return html;
}

function expenseForm(){
  var cats=EXP_CATS.map(function(c){
    return '<button data-act="expCat" data-id="'+esc(c)+'" class="'+(view.expCat===c?'on':'')+'">'+esc(c)+'</button>';
  }).join('');
  return '<div class="card">'+
      '<label class="fld"><span>المبلغ (ج.م)</span>'+
        '<input id="xAmount" inputmode="decimal" autocomplete="off" placeholder="0"></label>'+
      '<div style="margin-top:12px"><div class="note" style="margin-bottom:6px">التصنيف</div>'+
        '<div class="tplchips">'+cats+'</div></div>'+
      '<label class="fld" style="margin-top:12px"><span>ملاحظة (اختياري)</span>'+
        '<input id="xNote" autocomplete="off" placeholder="مثلاً: بضاعة من الجملة"></label>'+
      '<label class="fld" style="margin-top:12px"><span>التاريخ</span>'+
        '<input type="date" id="xDate" value="'+today()+'"></label>'+
    '</div>'+
    boxPickerHtml(formBox,'formBox')+
    '<button class="btn" data-act="saveExpense">حفظ المصروف</button>';
}

function saveExpense(){
  var a=document.getElementById('xAmount');
  var amt=toPiasters(a?a.value:'');
  if(!(amt>0)){toast('اكتب مبلغ المصروف');if(a)a.focus();return;}
  var dEl=document.getElementById('xDate');
  var dt=(dEl&&dEl.value)?dEl.value:today();
  if(monthClosed(dt)){monthLockToast();return;}
  var nEl=document.getElementById('xNote');
  var x={id:uid(),date:dt,cat:view.expCat||'أخرى',amount:amt,boxId:formBox||defaultBoxId(),
    note:(nEl&&nEl.value?String(nEl.value).trim():''),createdAt:Date.now(),updatedAt:Date.now()};
  S.expenses.push(x);
  putExpense(x);
  setLastBox(x.boxId);
  try{postExpenseJournal(x);}catch(e2){if(window.console)console.error('post exp',e2);}
  toast('المصروف اتسجل');
  go('today');
}

function delExpense(id){
  var x=null;
  for(var i=0;i<S.expenses.length;i++)if(S.expenses[i].id===id)x=S.expenses[i];
  if(!x)return;
  if(monthClosed(x.date)){monthLockToast();return;}
  unpostRef('expense',id);
  modal('مسح المصروف','هيتشال من حساب النهارده والشهر. تقدر ترجعه بـ«تراجع» لمدة 8 ثواني.',[
    {label:'امسح',style:'grey',fn:function(){
      S.expenses=S.expenses.filter(function(y){return y.id!==id;});
      delExpenseRec(id);
      render();
      toast('المصروف اتمسح',function(){
        S.expenses.push(x);
        putExpense(x);
        render();
        toast('رجّعنا المصروف');
      });
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}
  ]);
}

function expensesView(){
  var list=S.expenses.slice().sort(function(a,b){
    var d=String(b.date||'').localeCompare(String(a.date||''));
    return d!==0?d:((b.createdAt||0)-(a.createdAt||0));
  }).slice(0,60);
  if(!list.length)return '<div class="empty">مفيش مصروفات لسه.<br>سجّل أول مصروف من شاشة «النهارده».</div>';
  var total=0;
  for(var i=0;i<list.length;i++)total+=Number(list[i].amount)||0;
  var html='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">آخر '+list.length+' مصروف</div>'+
    '<div class="kv"><span class="k">الإجمالي</span><span class="v">'+fmtMoney(total)+' ج.م</span></div></div>';
  html+=list.map(function(x){
    return '<div class="hrow tap" role="button" tabindex="0" data-act="delExpense" data-id="'+esc(x.id)+'">'+
      '<div class="d">'+dstr(x.date)+'</div>'+
      '<div class="t">'+esc(x.cat||'أخرى')+(x.note?' · '+esc(x.note):'')+'</div>'+
      '<div class="amt debt">'+fmtMoney(x.amount)+' ج.م</div>'+
    '</div>';
  }).join('');
  return html;
}

function reportsView(){
  var m=view.month||thisMonth();
  var sales=[],exps=[],pays=[];
  var i,e;
  for(i=0;i<S.sales.length;i++)if(inMonth(S.sales[i].date,m))sales.push(S.sales[i]);
  for(i=0;i<S.expenses.length;i++)if(inMonth(S.expenses[i].date,m))exps.push(S.expenses[i]);
  for(i=0;i<S.entries.length;i++){e=S.entries[i];if(e.type==='payment'&&inMonth(e.date,m))pays.push(e);}
  var salesTotal=sumOf(sales,'total'), profit=sumOf(sales,'profit');
  var expTotal=sumOf(exps,'amount'), paidIn=sumOf(pays,'amount');
  var net=profit-expTotal;

  var html='<div class="salebar">'+
      '<button class="btn grey" data-act="repPrev">الشهر اللي فات</button>'+
      '<button class="btn grey" data-act="repNext">الشهر اللي جاي</button>'+
    '</div>';
  html+='<div class="topcard"><div class="lbl">شهر '+monthLabel(m)+'</div>'+
      '<div class="big"'+(net<0?' style="color:#b42318"':'')+'>'+fmtMoney(net)+' ج.م</div>'+
      '<div class="meta">صافي الشهر = الربح − المصروفات</div></div>';
  html+=boxesTodayHtml();
  html+='<button class="btn grey" data-act="openAcc">📊 المحاسبة (قيود، ميزان، دخل)</button>';
  var closedNow=!!(S.meta.closed&&S.meta.closed[m]);
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">تقفيل الشهر</div>'+
      (closedNow
        ? '<div class="note">الشهر ده <b>مقفول</b> — أي تعديل أو مسح في حركاته أو مصروفاته أو مبيعاته ممنوع.</div>'+
          '<button class="btn ghost" data-act="openMonth" data-id="'+esc(m)+'">افتح الشهر تاني</button>'
        : '<div class="note">لو قفلت الشهر، مفيش تعديل ولا مسح في حساباته، وأرقامه بتتحفظ كأرشيف.</div>'+
          '<button class="btn grey" data-act="closeMonth" data-id="'+esc(m)+'">اقفل شهر '+monthLabel(m)+'</button>')+
    '</div>';
  html+='<div class="card">'+
      kvRow('مبيعات الشهر ('+sales.length+' بيعة)',fmtMoney(salesTotal)+' ج.م')+
      kvRow('الربح',fmtMoney(profit)+' ج.م')+
      kvRow('مصروفات الشهر ('+exps.length+')',fmtMoney(expTotal)+' ج.م')+
      kvRow('دفعات اتحصلت من الزباين ('+pays.length+')',fmtMoney(paidIn)+' ج.م')+
    '</div>';

  /* أعلى المدينين */
  var debtors=[];
  for(i=0;i<S.customers.length;i++){
    var b=bal(S.customers[i].id);
    if(b>0)debtors.push({c:S.customers[i],b:b});
  }
  debtors.sort(function(x,y){return y.b-x.b;});
  var topD=debtors.slice(0,5);
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">أعلى المدينين دلوقتي</div>'+
    (topD.length?topD.map(function(o){
      var ag=agingInfo(o.c.id);
      return '<div class="hrow tap" role="button" tabindex="0" data-act="open" data-id="'+esc(o.c.id)+'">'+
        '<div class="d">'+(ag.days==null?'':(ag.days+' يوم'))+'</div>'+
        '<div class="t">'+esc(o.c.name)+'</div>'+
        '<div class="amt debt">'+fmtMoney(o.b)+' ج.م</div>'+
      '</div>';
    }).join(''):'<div class="note">مفيش حد عليه فلوس.</div>')+
    '</div>';

  /* أكتر الأصناف مبيعاً */
  var imap=Object.create(null),keys=[];
  sales.forEach(function(sl){
    (sl.lines||[]).forEach(function(l){
      var key=String(l.itemId||l.name);
      if(!imap[key]){imap[key]={name:l.name,qty:0,val:0};keys.push(key);}
      imap[key].qty+=Number(l.qty)||0;
      imap[key].val+=(Number(l.qty)||0)*(Number(l.price)||0);
    });
  });
  var topI=keys.map(function(k){return imap[k];});
  topI.sort(function(x,y){return y.qty-x.qty;});
  topI=topI.slice(0,5);
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">أكتر الأصناف مبيعاً في الشهر</div>'+
    (topI.length?topI.map(function(o){
      return '<div class="hrow">'+
        '<div class="d">'+esc(o.qty)+'</div>'+
        '<div class="t">'+esc(o.name)+'</div>'+
        '<div class="amt">'+fmtMoney(o.val)+' ج.م</div>'+
      '</div>';
    }).join(''):'<div class="note">مفيش مبيعات في الشهر ده.</div>')+
    '</div>';

  /* تصدير */
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:4px">تصدير الجداول</div>'+
      '<div class="note" style="margin-bottom:8px">كل جدول بينزل ملف CSV يفتح في إكسل أو جوجل شيتس، والمبالغ فيه بالجنيه.</div>'+
      '<button class="btn grey" style="width:100%;margin-bottom:8px" data-act="csv" data-id="customers">الزباين والأرصدة</button>'+
      '<button class="btn grey" style="width:100%;margin-bottom:8px" data-act="csv" data-id="entries">كل الحركات (آجل ودفعات)</button>'+
      '<button class="btn grey" style="width:100%;margin-bottom:8px" data-act="csv" data-id="sales">المبيعات</button>'+
      '<button class="btn grey" style="width:100%;margin-bottom:8px" data-act="csv" data-id="items">المخزن والأصناف</button>'+
      '<button class="btn grey" style="width:100%" data-act="csv" data-id="expenses">المصروفات</button>'+
    '</div>';
  return html;
}

/* ---------- تصدير CSV ---------- */
function money2(pi){return (Math.round(Number(pi)||0)/100).toFixed(2);}
function csvEsc(v){
  var t=String(v==null?'':v);
  t=t.replace(/"/g,'""');
  if(/[",\n\r;]/.test(t))t='"'+t+'"';
  return t;
}
function downloadTextFile(text,name,mime){
  try{
    var blob=new Blob(['\ufeff'+text],{type:(mime||'text/csv')+';charset=utf-8'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){try{URL.revokeObjectURL(a.href);}catch(e){}},8000);
    return true;
  }catch(e){return false;}
}
function byDateAsc(a,b){return String(a.date||'').localeCompare(String(b.date||''));}
function csvOf(kind){
  var rows=[];
  if(kind==='customers'){
    rows.push(['الاسم','التليفون','عليه دلوقتي (ج.م)','أقدم دين (يوم)','وعد السداد','ملاحظة']);
    S.customers.forEach(function(c){
      var ag=agingInfo(c.id);
      rows.push([c.name,c.phone||'',money2(bal(c.id)),(ag.days==null?'':ag.days),c.promiseDate||'',c.note||'']);
    });
  }else if(kind==='entries'){
    rows.push(['التاريخ','الزبون','النوع','المبلغ (ج.م)','ملاحظة']);
    S.entries.slice().sort(byDateAsc).forEach(function(e){
      var c=cust(e.customerId);
      rows.push([e.date,c?c.name:'',(e.type==='payment'?'دفعة':'آجل'),money2(e.amount),e.note||'']);
    });
  }else if(kind==='items'){
    rows.push(['الصنف','الكمية','سعر البيع (ج.م)','سعر التكلفة (ج.م)','الحد الأدنى','قيمة المخزن (ج.م)']);
    S.items.forEach(function(it){
      rows.push([it.name,it.qty,money2(it.price),money2(it.cost),(it.minQty||0),
        money2((Number(it.qty)||0)*(Number(it.price)||0))]);
    });
  }else if(kind==='sales'){
    rows.push(['التاريخ','الزبون','الإجمالي (ج.م)','المدفوع كاش (ج.م)','الآجل (ج.م)','الربح (ج.م)','الأصناف']);
    S.sales.slice().sort(byDateAsc).forEach(function(sl){
      var its=(sl.lines||[]).map(function(l){return l.name+' ×'+l.qty;}).join(' · ');
      rows.push([sl.date,(sl.customerName||'زبون نقدي'),money2(sl.total),money2(sl.paid),money2(sl.due),money2(sl.profit),its]);
    });
  }else if(kind==='expenses'){
    rows.push(['التاريخ','التصنيف','المبلغ (ج.م)','ملاحظة']);
    S.expenses.slice().sort(byDateAsc).forEach(function(x){
      rows.push([x.date,x.cat||'أخرى',money2(x.amount),x.note||'']);
    });
  }
  var out=[];
  for(var i=0;i<rows.length;i++){
    var cells=[];
    for(var j=0;j<rows[i].length;j++)cells.push(csvEsc(rows[i][j]));
    out.push(cells.join(','));
  }
  return out.join('\r\n')+'\r\n';
}
function exportCsv(kind){
  var names={customers:'zabayen',entries:'harakat',items:'asnaf',sales:'mabi3at',expenses:'masarif'};
  if(!kind||!names[kind])return;
  var txt=csvOf(kind);
  var lines=txt.split('\r\n').length-2;
  if(lines<=0){toast('مفيش بيانات في الجدول ده');return;}
  if(!downloadTextFile(txt,(names[kind]||'export')+'-'+today()+'.csv','text/csv')){
    toast('مش قادر أعمل الملف');
    return;
  }
  toast('الملف نزل — افتحه بإكسل أو جوجل شيتس');
}

/* ============================================================
   6) الهيدر والرسم
   ============================================================ */

function setHeader(){
  var v=view, title='دفتر المحل', sub='', root=(v.name==='today'||v.name==='customers'||v.name==='stock'||v.name==='backup');
  if(v.name==='today'){title='النهارده';sub=dstr(today());}
  else if(v.name==='reports'){title='تقارير الشهر';sub=monthLabel(view.month||thisMonth());}
  else if(v.name==='expenses'){title='المصروفات';sub=S.expenses.length+' مصروف';}
  else if(v.name==='expense'){title='مصروف جديد';}
  else if(v.name==='customers'){sub='إجمالي اللي ليك '+fmtMoney(totalOwed())+' ج.م';}
  else if(v.name==='customer'){var c=cust(v.id);title=c?c.name:'زبون';var b=bal(v.id);sub=b>0?('عليه '+fmtMoney(b)+' ج.م'):(b<0?'دفع زيادة':'حسابه متسدد');}
  else if(v.name==='newCustomer'){title='زبون جديد';}
  else if(v.name==='editCustomer'){title='تعديل زبون';}
  else if(v.name==='debt'){title='آجل جديد';}
  else if(v.name==='payment'){title='دفعة';}
  else if(v.name==='editEntry'){title='تعديل حركة';}
  else if(v.name==='stock'){title='المخزن';sub=S.items.length+' صنف';}
  else if(v.name==='promises'){title='مواعيد السداد';sub='الوعود اللي اتفق عليها';}
  else if(v.name==='promise'){title='وعد بالسداد';}
  else if(v.name==='reminderRun'){title='تذكير المتأخرين';sub=((run.i||0)+1)+' من '+((run.list||[]).length);}
  else if(v.name==='statement'){title='كشف حساب';}
  else if(v.name==='drawer'){title='حساب الدرج';sub=dstr(today());}
  else if(v.name==='boxes'){title='الخزاين';}
  else if(v.name==='install'){title='ثبّت التطبيق';sub=isStandalone()?'مثبت على الشاشة':'لسه من المتصفح';}
  else if(v.name==='acc'){title='المحاسبة';}
  else if(v.name==='accList'){title='دليل الحسابات';}
  else if(v.name==='trial'){title='ميزان المراجعة';}
  else if(v.name==='income'){title='قائمة الدخل';sub=monthLabel(view.month||thisMonth());}
  else if(v.name==='opening'){title='أرصدة افتتاحية';}
  else if(v.name==='manual'){title='قيد يدوي';}
  else if(v.name==='suppliers'){title='الموردين';sub=S.suppliers.length+' مورد';}
  else if(v.name==='supForm'){title=v.id?'تعديل مورد':'مورد جديد';}
  else if(v.name==='supAcc'){var _sp=sup(v.id);title=_sp?_sp.name:'كشف حساب مورد';}
  else if(v.name==='supPay'){title='دفعة لمورد';}
  else if(v.name==='purchases'){title='فواتير الشراء';sub=S.purchases.length+' فاتورة';}
  else if(v.name==='pur'){title='فاتورة شراء';sub=(purDraft&&purTotal()>0)?('الإجمالي '+fmtMoney(purTotal())+' ج.م'):'اختار المورد والأصناف';}
  else if(v.name==='purDetail'){title='فاتورة شراء';}
  else if(v.name==='purRet'){title='مرتجع مشتريات';}
  else if(v.name==='pickSup'){title='اختار مورد';}
  else if(v.name==='sret'){title='مرتجع مبيعات';}
  else if(v.name==='balance'){title='المركز المالي';}
  else if(v.name==='cashflow'){title='التدفقات النقدية';sub=monthLabel(view.month||thisMonth());}
  else if(v.name==='itemsAna'){title='تحليل الأصناف';sub=monthLabel(view.month||thisMonth());}
  else if(v.name==='suggest'){title='اقتراحات من أرقامك';}
  else if(v.name==='boxForm'){title=v.id?'تعديل خزنة':'خزنة جديدة';}
  else if(v.name==='transfer'){title='تحويل بين خزنتين';}
  else if(v.name==='quickItem'){title='صنف سريع';sub='من غير ما تسيب شاشة البيع';}
  else if(v.name==='sale'){title='بيع جديد';sub=(draft&&draftTotal()>0)?('الإجمالي '+fmtMoney(draftTotal())+' ج.م'):'اختار الأصناف';}
  else if(v.name==='pickCust'){title='اختار زبون';}
  else if(v.name==='saleDone'){title='تم البيع';}
  else if(v.name==='sales'){title='آخر المبيعات';sub=S.sales.length+' بيعة';}
  else if(v.name==='saleDetail'){title='فاتورة';}
  else if(v.name==='newItem'){title='صنف جديد';}
  else if(v.name==='editItem'){title='تعديل صنف';}
  else if(v.name==='backup'){title='إعدادات';sub='الرسائل والنسخة الاحتياطية';}
  hTitle.textContent=title;
  hSub.textContent=sub;
  hSub.style.display=sub?'block':'none';
  hBack.classList.toggle('hidden',root);
  var todayNames={today:1,reports:1,expenses:1,expense:1,acc:1,accList:1,trial:1,income:1,opening:1,manual:1,balance:1,cashflow:1,itemsAna:1,suggest:1,boxes:1};
  var stockNames={stock:1,newItem:1,editItem:1,suppliers:1,supForm:1,supAcc:1,supPay:1,purchases:1,pur:1,purDetail:1,purRet:1,pickSup:1};
  var saleNames={drawer:1,sale:1,quickItem:1,pickCust:1,saleDone:1,sales:1,saleDetail:1,sret:1};
  var tab=todayNames[v.name]?'today':(stockNames[v.name]?'stock':(v.name==='backup'?'backup':(saleNames[v.name]?'sale':'customers')));
  Array.prototype.forEach.call(tabs.querySelectorAll('button'),function(b){
    if(b.getAttribute('data-tab')==='install')b.style.display=isStandalone()?'none':'';
    b.classList.toggle('on',b.getAttribute('data-tab')===tab);
  });
}
function render(){
  var v=view, html='';
  if(v.name==='today')html=todayView();
  else if(v.name==='reports')html=reportsView();
  else if(v.name==='expenses')html=expensesView();
  else if(v.name==='expense')html=expenseForm();
  else if(v.name==='customers')html=customersView();
  else if(v.name==='customer')html=customerView(v.id);
  else if(v.name==='newCustomer')html=customerForm(null);
  else if(v.name==='editCustomer')html=customerForm(v.id);
  else if(v.name==='debt')html=entryForm(v.id,'debt',null);
  else if(v.name==='payment')html=entryForm(v.id,'payment',null);
  else if(v.name==='editEntry'){var e=entry(v.id);html=e?entryForm(e.customerId,e.type,e.id):'<div class="empty">الحركة مش موجودة</div>';}
  else if(v.name==='stock')html=stockView();
  else if(v.name==='promises')html=promisesView();
  else if(v.name==='promise')html=promiseForm(v.id);
  else if(v.name==='reminderRun')html=reminderRunView();
  else if(v.name==='statement')html=statementView(v.id);
  else if(v.name==='sale')html=saleView();
  else if(v.name==='quickItem')html=quickItemForm();
  else if(v.name==='drawer')html=drawerView();
  else if(v.name==='boxes')html=boxesView();
  else if(v.name==='install')html=installView();
  else if(v.name==='acc')html=accHomeView();
  else if(v.name==='accList')html=accountsListView();
  else if(v.name==='trial')html=trialView();
  else if(v.name==='income')html=incomeView();
  else if(v.name==='opening')html=openingView();
  else if(v.name==='manual')html=manualView();
  else if(v.name==='boxForm')html=boxForm(v.id);
  else if(v.name==='transfer')html=transferForm();
  else if(v.name==='pickCust')html=pickCustView();
  else if(v.name==='saleDone')html=saleDoneView(v.id);
  else if(v.name==='sales')html=salesView();
  else if(v.name==='saleDetail')html=saleDetailView(v.id);
  else if(v.name==='newItem')html=itemForm(null);
  else if(v.name==='editItem')html=itemForm(v.id);
  else if(v.name==='suppliers')html=suppliersView();
  else if(v.name==='supForm')html=supFormView(v.id);
  else if(v.name==='supAcc')html=supAccView(v.id);
  else if(v.name==='supPay')html=supPayFormView(v.id);
  else if(v.name==='purchases')html=purchasesView();
  else if(v.name==='pur')html=purFormView();
  else if(v.name==='purDetail')html=purDetailView(v.id);
  else if(v.name==='purRet')html=purRetFormView(v.id);
  else if(v.name==='pickSup')html=purPickSupView();
  else if(v.name==='sret')html=sretFormView(v.id);
  else if(v.name==='balance')html=balanceView();
  else if(v.name==='cashflow')html=cashflowView();
  else if(v.name==='itemsAna')html=itemsAnalysisView();
  else if(v.name==='suggest')html=suggestView();
  else if(v.name==='backup')html=backupView();
  app.innerHTML=html;
  setHeader();
}
function go(name,id){
  view.name=name;
  view.id=id||null;
  if(name!=='customers')view.limit=PAGE_SIZE;
  if(name==='sale'&&!draft)draftNew();
  render();
  window.scrollTo(0,0);
}

/* ============================================================
   7) العمليات (زباين / حركات / مخزن)
   ============================================================ */

function saveCustomer(id){
  var nameEl=document.getElementById('fName');
  var name=normalizeDigits(nameEl.value||'').trim();
  var phone=normalizeDigits(document.getElementById('fPhone').value||'').trim();
  var note=(document.getElementById('fNote').value||'').trim();
  if(!name){toast('اكتب اسم الزبون الأول');nameEl.focus();return;}
  if(id){
    var c=cust(id);if(!c)return;
    c.name=name;c.phone=phone;c.note=note;c.updatedAt=Date.now();
    putCustomer(c);
    toast('اتحفظ');go('customer',id);
  }else{
    var n={id:uid(),name:name,phone:phone,note:note,createdAt:Date.now(),updatedAt:Date.now()};
    S.customers.push(n);
    putCustomer(n);
    toast('الزبون اتضاف');go('customer',n.id);
  }
}

function delCustomer(id){
  var c=cust(id);if(!c)return;
  modal('مسح الزبون','هتمسح '+esc(c.name)+' وكل حركاته. تقدر ترجعهم بـ«تراجع» لمدة 8 ثواني.',[
    {label:'امسح',style:'grey',fn:function(){
      var goneC=c, goneE=entriesOf(id).slice();
      S.customers=S.customers.filter(function(x){return x.id!==id;});
      S.entries=S.entries.filter(function(e){return e.customerId!==id;});
      rebuildIndex();
      delCustomerRec(id);
      goneE.forEach(function(e){delEntryRec(e.id);});
      go('customers');
      toast('الزبون اتمسح',function(){
        S.customers.push(goneC);
        goneE.forEach(function(e){S.entries.push(e);});
        rebuildIndex();
        putCustomer(goneC);
        goneE.forEach(function(e){putEntry(e);});
        render();
        toast('رجّعناه');
      });
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}
  ]);
}

function saveEntry(id,type,entryId){
  var amount=toPiasters(document.getElementById('fAmount').value);
  var date=document.getElementById('fDate').value||today();
  if(monthClosed(date)){monthLockToast();return;}
  var note=(document.getElementById('fNote').value||'').trim();
  if(!(amount>0)){toast('اكتب مبلغ أكبر من صفر');document.getElementById('fAmount').focus();return;}
  var old=entryId?entry(entryId):null;
  if(old){
    var oldAmt=old.amount, oldType=old.type;
    var newBal=bal(id)-((oldType==='debt'?oldAmt:-oldAmt))+((oldType==='debt'?amount:-amount));
    if(oldType==='payment'&&newBal<0){
      if(!confirm('بعد التعديل الحساب هيبقى دفع زيادة. تحفظ كده؟'))return;
    }
    old.amount=amount;old.date=date;old.note=note;old.updatedAt=Date.now();
    putEntry(old);
    toast('التعديل اتحفظ');
    go('customer',id);
    return;
  }
  if(type==='payment'&&amount>bal(id)){
    if(!confirm('الدفعة أكبر من اللي عليه. أسجلها زي ما هي؟'))return;
  }
  var e={id:uid(),customerId:id,type:type,amount:amount,date:date,note:note,createdAt:Date.now(),updatedAt:Date.now()};
  if(type==='payment'){e.boxId=formBox||defaultBoxId();setLastBox(e.boxId);}
  S.entries.push(e);
  rebuildIndex();
  if(entryId)unpostRef('entry',entryId);
  putEntry(e);
  try{postPaymentJournal(e);}catch(e3){if(window.console)console.error('post entry',e3);}
  putMeta('entriesSinceBackup',(Number(S.meta.entriesSinceBackup)||0)+1);
  toast(type==='debt'?'الآجل اتسجل':'الدفعة اتسجلت');
  go('customer',id);
}

function deleteEntryAction(id){
  var e=entry(id);if(!e)return;
  if(monthClosed(e.date)){monthLockToast();return;}
  unpostRef('entry',id);
  if(e.saleId){
    modal('الحركة دي مربوطة ببيعة',
      'قيد الآجل ده اتعمل أوتوماتيك مع فاتورة بيع، ومينفعش يتمسح لوحده عشان حساب الزبون ما يختلفش عن الفاتورة.'+
      '<br><br>لو عايز تلغي البيعة كلها (وترجّع الأصناف للمخزن وتشيل قيد الآجل)، افتح «آخر المبيعات» ← البيعة ← «امسح البيعة».',
      [{label:'افتح آخر المبيعات',fn:function(){go('sales');}},
       {label:'تمام',style:'ghost',fn:function(){}}]);
    return;
  }
  var idx=S.entries.indexOf(e);
  S.entries=S.entries.filter(function(x){return x.id!==id;});
  rebuildIndex();
  delEntryRec(id);
  render();
  toast('الحركة اتمسحت',function(){
    S.entries.splice(idx,0,e);
    rebuildIndex();
    putEntry(e);
    render();
    toast('رجّعنا الحركة');
  });
}

function remind(id){
  var c=cust(id);if(!c)return;
  var ph=waPhone(c.phone);
  if(!ph){toast('مفيش رقم موبايل للزبون ده. ضيفه من «تعديل بيانات الزبون».');return;}
  var url='https://wa.me/'+ph+'?text='+encodeURIComponent(reminderText(c));
  var w=window.open(url,'_blank');
  if(!w)window.location.href=url;
}

function openWa(c,tone){
  var ph=waPhone(c.phone);
  if(!ph){toast('مفيش رقم موبايل للزبون ده');return false;}
  var url='https://wa.me/'+ph+'?text='+encodeURIComponent(reminderText(c,tone||'soft'));
  var w=window.open(url,'_blank');
  if(!w)window.location.href=url;
  c.lastReminderAt=Date.now();
  putCustomer(c);
  return true;
}
function remind(id){
  var c=cust(id);if(!c)return;
  var ph=waPhone(c.phone);
  if(!ph){toast('مفيش رقم موبايل للزبون ده. ضيفه من «تعديل بيانات الزبون».');return;}
  var btns=TONES.map(function(t){
    return {label:'نبرة '+t.label,style:(t.id==='soft'?'ghost':''),fn:function(){openWa(c,t.id);}};
  });
  btns.push({label:'إلغاء',style:'grey',fn:function(){}});
  modal('نبرة الرسالة',esc(c.name)+' — اختار النبرة:',btns);
}

/* ---------- التحصيل: الوعود + التذكير الجماعي + كشف الحساب ---------- */

function savePromise(id){
  var c=cust(id);if(!c)return;
  var el=document.getElementById('pDate');
  var v=el?String(el.value||''):'';
  if(!v){toast('اختار التاريخ');return;}
  c.promiseDate=v;c.updatedAt=Date.now();
  putCustomer(c);
  toast('الوعد اتحفظ');
  go('customer',id);
}
function clearPromise(id){
  var c=cust(id);if(!c)return;
  c.promiseDate='';c.updatedAt=Date.now();
  putCustomer(c);
  toast('الوعد اتشال');
  go('customer',id);
}
function startReminders(){
  var od=overdueList();
  if(!od.length){toast('مفيش حد متأخر دلوقتي');return;}
  run={list:od.map(function(x){return x.c;}),i:0,tone:'soft'};
  go('reminderRun');
}
function runSend(id){
  var c=cust(id);if(!c)return;
  var ok=openWa(c,run.tone||'soft');
  run.i=(run.i||0)+1;
  if(!ok)toast('الزبون ده ملوش رقم — كمّلنا للي بعده');
  render();
}
function saveTpls(){
  var t={},bad=false;
  TONES.forEach(function(x){
    var el=document.getElementById('tpl_'+x.id);
    var v=el?String(el.value||''):'';
    if(!v.trim())bad=true;
    t[x.id]=v;
  });
  if(bad){toast('فيه قالب فاضي — اكتب فيه أو دوس «رجّع القوالب الأصلية»');return;}
  putMeta('tpls',t);
  toast('القوالب اتحفظت');
  render();
}
function resetTpls(){
  modal('رجّع القوالب الأصلية','الكلام اللي كتبته في القوالب هيتشال ويرجع الأصل. تكمل؟',[
    {label:'رجّع الأصلي',fn:function(){
      putMeta('tpls',{soft:TPL_DEFAULT.soft,firm:TPL_DEFAULT.firm,final:TPL_DEFAULT.final});
      toast('القوالب رجعت زي الأصل');
      render();
    }},
    {label:'إلغاء',style:'grey',fn:function(){}}
  ]);
}
function tplChip(tone,token){
  var ta=document.getElementById('tpl_'+tone);
  if(!ta||!token)return;
  var st=(ta.selectionStart==null?ta.value.length:ta.selectionStart);
  var en=(ta.selectionEnd==null?st:ta.selectionEnd);
  ta.value=ta.value.slice(0,st)+token+ta.value.slice(en);
  try{ta.focus();ta.setSelectionRange(st+token.length,st+token.length);}catch(e){}
}

/* صورة أو مشاركة — نفس المسار المستخدم في فاتورة البيع */
function shareOrDownloadImage(dataUrl,name,title,okMsg){
  var file=null;
  try{file=dataUrlToFile(dataUrl,name);}catch(e){file=null;}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
    navigator.share({files:[file],title:title||''})
      .then(function(){})
      .catch(function(err){
        if(err&&err.name==='AbortError')return;
        downloadDataUrl(dataUrl,name);
        toast(okMsg||'الصورة نزلت على الموبايل');
      });
  }else{
    downloadDataUrl(dataUrl,name);
    toast(okMsg||'الصورة نزلت على الموبايل — ابعتها واتساب من الصور');
  }
}
function sortedEntries(cid){
  return entriesOf(cid).slice().sort(function(a,z){
    var d=String(a.date||'').localeCompare(String(z.date||''));
    return d!==0?d:((a.createdAt||0)-(z.createdAt||0));
  });
}
function statementText(c){
  var b=bal(c.id), ag=agingInfo(c.id);
  var ents=sortedEntries(c.id);
  var out='كشف حساب — '+(S.shop||'المحل')+'\n'+c.name+'\n'+dstr(today())+'\n\n';
  ents.forEach(function(e){
    var isDebt=e.type==='debt';
    out+=dstr(e.date)+' · '+(e.note||(isDebt?'آجل':'دفعة'))+' · '+(isDebt?'+':'-')+fmtMoney(e.amount)+' ج.م\n';
  });
  out+='\nالإجمالي عليه: '+fmtMoney(b>0?b:0)+' ج.م';
  if(ag.days!=null)out+='\nأقدم دين: '+ag.days+' يوم';
  return out;
}
function clipTxt(v,n){
  var s=String(v==null?'':v);
  return s.length>n?(s.slice(0,n-1)+'…'):s;
}
function statementCanvas(c){
  var ents=sortedEntries(c.id);
  var lines=ents.slice(-28);
  var W=760;
  var H=330+lines.length*54+(ents.length>lines.length?36:0)+110;
  var cv=document.createElement('canvas');
  cv.width=W;cv.height=H;
  var x=cv.getContext('2d');
  var FONT='system-ui,"Segoe UI",Tahoma,sans-serif';
  x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
  x.fillStyle='#0f5132';x.fillRect(0,0,W,120);
  x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';
  x.fillStyle='#ffffff';
  x.font='bold 40px '+FONT;
  x.fillText(clipTxt(S.shop||'المحل',22),W-32,58);
  x.font='22px '+FONT;
  x.fillText('كشف حساب · '+dstr(today()),W-32,96);
  var y=176;
  x.fillStyle='#12211a';
  x.font='bold 28px '+FONT;
  x.fillText(clipTxt(c.name,26),W-32,y);
  if(c.phone){
    x.font='20px '+FONT;x.fillStyle='#6b7a72';x.textAlign='left';
    x.fillText(String(c.phone),32,y);x.textAlign='right';
  }
  y+=38;
  var b=bal(c.id), ag=agingInfo(c.id);
  x.font='20px '+FONT;x.fillStyle='#6b7a72';
  x.fillText(ag.days==null?'مفيش دين مفتوح':('أقدم دين '+ag.days+' يوم'),W-32,y);
  y+=20;
  x.strokeStyle='#e2ebe5';x.lineWidth=2;
  x.beginPath();x.moveTo(32,y);x.lineTo(W-32,y);x.stroke();
  y+=34;
  lines.forEach(function(e){
    var isDebt=e.type==='debt';
    x.textAlign='right';x.font='24px '+FONT;x.fillStyle='#12211a';
    x.fillText(clipTxt(e.note||(isDebt?'آجل':'دفعة'),26),W-32,y);
    x.font='18px '+FONT;x.fillStyle='#6b7a72';
    x.fillText(dstr(e.date),W-32,y+24);
    x.textAlign='left';x.font='bold 24px '+FONT;x.direction='ltr';
    x.fillStyle=isDebt?'#b91c1c':'#166534';
    x.fillText((isDebt?'+':'-')+fmtMoney(e.amount),32,y);
    x.direction='rtl';
    y+=54;
  });
  if(ents.length>lines.length){
    x.textAlign='right';x.font='18px '+FONT;x.fillStyle='#6b7a72';
    x.fillText('وفيه '+(ents.length-lines.length)+' حركة أقدم مش ظاهرة هنا',W-32,y);
    y+=30;
  }
  x.strokeStyle='#e2ebe5';
  x.beginPath();x.moveTo(32,y);x.lineTo(W-32,y);x.stroke();
  y+=42;
  x.textAlign='right';x.font='bold 30px '+FONT;x.fillStyle='#12211a';
  x.fillText('الإجمالي عليه',W-32,y);
  x.textAlign='left';x.fillStyle='#0f5132';x.direction='ltr';
  x.fillText(fmtMoney(b>0?b:0)+' ج.م',32,y);
  x.direction='rtl';
  x.textAlign='center';x.font='20px '+FONT;x.fillStyle='#6b7a72';
  x.fillText('شكراً ليك',W/2,H-26);
  return cv;
}
function stImage(id){
  var c=cust(id);if(!c)return;
  var cv,dataUrl;
  try{cv=statementCanvas(c);}catch(e){toast('مش قادر أعمل صورة الكشف');return;}
  try{dataUrl=cv.toDataURL('image/png');}catch(e){toast('مش قادر أعمل صورة الكشف');return;}
  shareOrDownloadImage(dataUrl,'kashf-'+today()+'.png','كشف حساب من '+(S.shop||'المحل'),'الكشف نزل على الموبايل — ابعته واتساب من الصور');
}
function stText(id){
  var c=cust(id);if(!c)return;
  var ph=waPhone(c.phone);
  var url='https://wa.me/'+(ph||'')+'?text='+encodeURIComponent(statementText(c));
  var w=window.open(url,'_blank');
  if(!w)window.location.href=url;
}
function stPrint(id){
  var c=cust(id);if(!c)return;
  var b=bal(c.id), ag=agingInfo(c.id);
  var ents=sortedEntries(c.id);
  var rows=ents.map(function(e){
    var isDebt=e.type==='debt';
    return '<tr><td>'+dstr(e.date)+'</td><td>'+esc(e.note||(isDebt?'آجل':'دفعة'))+'</td>'+
      '<td style="color:'+(isDebt?'#b91c1c':'#166534')+';font-weight:900">'+(isDebt?'+':'-')+fmtMoney(e.amount)+'</td></tr>';
  }).join('');
  var body='<h1>'+esc(S.shop||'المحل')+'</h1>'+
    '<div>كشف حساب · '+dstr(today())+'</div>'+
    '<h2>'+esc(c.name)+(c.phone?' — '+esc(c.phone):'')+'</h2>'+
    '<table><thead><tr><th>التاريخ</th><th>البيان</th><th>المبلغ (ج.م)</th></tr></thead><tbody>'+
    (rows||'<tr><td colspan="3">مفيش حركات</td></tr>')+'</tbody></table>'+
    '<div class="t">الإجمالي عليه: '+fmtMoney(b>0?b:0)+' ج.م</div>'+
    (ag.days!=null?'<div>أقدم دين: '+ag.days+' يوم</div>':'')+
    '<div style="margin-top:18px;font-size:12px;color:#6b7a72">شكراً ليك</div>';
  var html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>كشف حساب</title>'+
    '<style>body{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;padding:18px;color:#12211a}'+
    'h1{font-size:20px;color:#0f5132;margin:0 0 4px}h2{font-size:16px;margin:14px 0 6px}'+
    'table{width:100%;border-collapse:collapse;font-size:13px}th,td{border-bottom:1px solid #dfe7e2;padding:7px 4px;text-align:right}'+
    'th{color:#5b6b62;font-size:12px}.t{font-weight:900;font-size:16px;margin-top:14px}'+
    '</style></head><body>'+body+'</body></html>';
  var w=window.open('','_blank');
  if(!w){toast('المتصفح منع نافذة الطباعة — ابعت الصورة بدلها');return;}
  try{
    w.document.open();w.document.write(html);w.document.close();
    setTimeout(function(){try{w.focus();w.print();}catch(e){}},450);
  }catch(e){
    toast('المتصفح منع الطباعة — ابعت الصورة بدلها');
  }
}

function saveItem(id){
  var nameEl=document.getElementById('iName');
  var name=normalizeDigits(nameEl.value||'').trim();
  var qty=q3(Math.max(0,toNum(document.getElementById('iQty').value)));
  var price=Math.max(0,toPiasters(document.getElementById('iPrice').value));
  var costEl=document.getElementById('iCost'), minEl=document.getElementById('iMin');
  var cost=costEl?Math.max(0,toPiasters(costEl.value)):0;
  var minQty=minEl?Math.max(0,toInt(minEl.value)):0;
  if(!name){toast('اكتب اسم الصنف');nameEl.focus();return;}
  if(cost>0&&price>0&&cost>price){
    if(!confirm('سعر التكلفة أكبر من سعر البيع — هيطلع خسارة. تحفظ كده؟'))return;
  }
  var img=(pendingImg!==null)?pendingImg:((id&&item(id)&&item(id).img)?item(id).img:'');
  if(id){
    var it=item(id);if(!it)return;
    it.name=name;it.qty=qty;it.price=price;it.cost=cost;it.minQty=minQty;it.img=img;it.updatedAt=Date.now();
    putItem(it);
    pendingImg=null;
    toast('اتحفظ');go('stock');
  }else{
    var n={id:uid(),name:name,qty:qty,price:price,cost:cost,minQty:minQty,img:img,createdAt:Date.now(),updatedAt:Date.now()};
    S.items.push(n);
    putItem(n);
    pendingImg=null;
    toast('الصنف اتضاف');go('stock');
  }
}

function delItem(id){
  var it=item(id);if(!it)return;
  var idx=S.items.indexOf(it);
  S.items=S.items.filter(function(x){return x.id!==id;});
  delItemRec(id);
  render();
  toast('الصنف اتمسح',function(){
    S.items.splice(idx,0,it);
    putItem(it);
    render();
    toast('رجّعنا الصنف');
  });
}

function bumpQty(id,d){
  var it=item(id);if(!it)return;
  it.qty=q3(Math.max(0,(Number(it.qty)||0)+d));
  it.updatedAt=Date.now();
  putItem(it);
  render();
}

function saveShop(){
  var v=(document.getElementById('bShop').value||'').trim();
  S.shop=v||'المحل';
  putMeta('shop',S.shop);
  toast('اسم المحل اتحفظ');render();
}

/* ============================================================
   7ب) عمليات البيع والفاتورة
   ============================================================ */

function salePlus(id){
  if(!draft)draftNew();
  var it=item(id);
  if(!it)return;
  var n=draftQty(id);
  /* مفيش منع هنا: لو الكمية أكبر من المتاح بنحذّره وقت الحفظ ونسيبه يكمّل */
  draft.qty[id]=q3(n+1);
  render();
}
function saleMinus(id){
  if(!draft)return;
  var n=draftQty(id);
  if(n>1)draft.qty[id]=q3(n-1);
  else delete draft.qty[id];
  render();
}
function saleQtySet(id,val){
  if(!draft)return;
  var v=q3(val);
  if(v>0)draft.qty[id]=v;
  else delete draft.qty[id];
}
function saleMode(m){
  if(!draft)return;
  draft.mode=m;
  render();
}

/* حفظ البيعة: خصم المخزن + تسجيل البيعة + آجل على الزبون لو فيه باقي */
var savingSale=false;
function saveSale(){
  if(savingSale)return;            /* ضغطتين ورا بعض = بيعة واحدة */
  if(!draft)return;
  var lines=draftLines();
  if(!lines.length){toast('اختار صنف الأول');return;}
  var total=draftTotal();
  if(!(total>0)){toast('الإجمالي صفر — زوّد كمية أو راجع السعر');return;}
  var paid;
  if(draft.mode==='cash')paid=total;
  else if(draft.mode==='credit')paid=0;
  else{
    paid=toPiasters(draft.paidText);
    if(!(paid>0)){toast('اكتب المبلغ المدفوع كاش');return;}
    if(paid>=total){toast('المدفوع لازم يكون أقل من الإجمالي — لو كله كاش اختار «كاش»');return;}
  }
  var due=total-paid;
  var c=draftCust();
  if(due>0&&!c){toast('الآجل محتاج زبون — اختار الزبون الأول');go('pickCust');return;}
  /* الكمية أكبر من المتاح: تحذير مش منع (الجرد ممكن يكون متأخر) */
  var short=[];
  for(var i=0;i<lines.length;i++){
    var chk=item(lines[i].it.id);
    var have=chk?(Number(chk.qty)||0):0;
    if(lines[i].qty>have)short.push({name:lines[i].it.name,want:lines[i].qty,have:have});
  }
  if(short.length){
    modal('الكمية أكبر من المتاح',
      short.map(function(x){return esc(x.name)+': طالب '+esc(fmtQty(x.want))+' والمتاح '+esc(fmtQty(x.have));}).join('<br>')+
      '<br><br>لو الجرد متأخر كمّل عادي — المخزن هيبقى بالسالب لحد ما تظبطه.',
      [{label:'كمّل برضه',fn:function(){doSaveSale(lines,total,paid,due,c);}},
       {label:'رجوع',style:'ghost',fn:function(){}}]);
    return;
  }
  doSaveSale(lines,total,paid,due,c);
}

/* كل حاجة في معاملة واحدة: البيعة + خصم المخزن + قيد الآجل. يا كلها يا ولا حاجة. */
function commitSale(sl,lines,entry){
  var updates=[];
  lines.forEach(function(l){
    var it=item(l.it.id);
    if(it)updates.push({it:it,qty:q3((Number(it.qty)||0)-l.qty)});
  });
  function apply(){
    updates.forEach(function(u){u.it.qty=u.qty;u.it.updatedAt=Date.now();});
    S.sales.push(sl);
    if(entry){S.entries.push(entry);rebuildIndex();}
    S.meta.entriesSinceBackup=(Number(S.meta.entriesSinceBackup)||0)+(entry?1:0);
  }
  if(storageMode!=='idb'){
    apply();
    return persistLocal().then(function(){return true;});
  }
  return new Promise(function(resolve,reject){
    var t;
    try{t=db.transaction(['sales','items','entries','meta'],'readwrite');}catch(e){reject(e);return;}
    t.oncomplete=function(){apply();resolve(true);};
    t.onerror=function(){reject(t.error||new Error('tx-failed'));};
    t.onabort=function(){reject(t.error||new Error('tx-aborted'));};
    try{
      t.objectStore('sales').put(sl);
      updates.forEach(function(u){
        var copy={};
        for(var k in u.it)copy[k]=u.it[k];
        copy.qty=u.qty;copy.updatedAt=Date.now();
        t.objectStore('items').put(copy);
      });
      if(entry)t.objectStore('entries').put(entry);
      t.objectStore('meta').put({k:'entriesSinceBackup',v:(Number(S.meta.entriesSinceBackup)||0)+(entry?1:0)});
    }catch(e){reject(e);}
  });
}

function doSaveSale(lines,total,paid,due,c){
  if(savingSale)return;
  savingSale=true;
  var sl={
    id:uid(),
    customerId:c?c.id:'',
    customerName:c?c.name:'',
    date:today(),
    lines:lines.map(function(l){
      return {itemId:l.it.id,name:l.it.name,qty:q3(l.qty),price:l.it.price,cost:Number(l.it.cost)||0};
    }),
    boxId:(draft&&draft.boxId)||defaultBoxId(),
    total:total,paid:paid,due:due,profit:draftProfit(),
    createdAt:Date.now(),updatedAt:Date.now()
  };
  var e=null;
  if(due>0){
    e={id:uid(),customerId:c.id,type:'debt',amount:due,date:sl.date,note:'فاتورة بيع',saleId:sl.id,createdAt:Date.now(),updatedAt:Date.now()};
  }
  commitSale(sl,lines,e).then(function(){
    savingSale=false;
    draft=null;
    setLastBox(sl.boxId);
    try{postSaleJournal(sl);}catch(e1){if(window.console)console.error('post sale',e1);}
    toast('البيعة اتسجلت');
    go('saleDone',sl.id);
  }).catch(function(err){
    savingSale=false;
    if(window.console)console.error('sale',err);
    toast('البيعة ما اتسجلتش — جرّب تاني');
  });
}

function delSale(id){
  var sl=sale(id);
  if(!sl)return;
  if(monthClosed(sl.date)){monthLockToast();return;}
  unpostRef('sale',id);
  modal('مسح البيعة','هترجع الأصناف للمخزن ويتشال الآجل اللي عليها. تقدر ترجعها بـ«تراجع» لمدة 8 ثواني.',[
    {label:'امسح',style:'grey',fn:function(){
      var linked=S.entries.filter(function(e){return e.saleId===id;});
      (sl.lines||[]).forEach(function(l){
        var it=item(l.itemId);
        if(it){it.qty=Number(it.qty)+l.qty;putItem(it);}
      });
      S.sales=S.sales.filter(function(x){return x.id!==id;});
      S.entries=S.entries.filter(function(e){return e.saleId!==id;});
      rebuildIndex();
      delSaleRec(id);
      linked.forEach(function(e){delEntryRec(e.id);});
      go('sales');
      toast('البيعة اتمسحت',function(){
        S.sales.push(sl);
        putSale(sl);
        (sl.lines||[]).forEach(function(l){
          var it=item(l.itemId);
          if(it){it.qty=Math.max(0,Number(it.qty)-l.qty);putItem(it);}
        });
        linked.forEach(function(e){S.entries.push(e);putEntry(e);});
        rebuildIndex();
        render();
        toast('رجّعنا البيعة');
      });
    }},
    {label:'إلغاء',style:'ghost',fn:function(){}}
  ]);
}

/* ---------- الفاتورة ---------- */
function invoiceText(sl){
  var shop=S.shop||'المحل';
  var out='فاتورة من '+shop+'\n'+dstr(sl.date)+'\n';
  if(sl.customerName)out+='الزبون: '+sl.customerName+'\n';
  out+='\n';
  (sl.lines||[]).forEach(function(l){
    out+='• '+l.name+' × '+l.qty+' = '+fmtMoney(l.price*l.qty)+' ج.م\n';
  });
  out+='\nالإجمالي: '+fmtMoney(sl.total)+' ج.م';
  if(sl.paid>0)out+='\nالمدفوع: '+fmtMoney(sl.paid)+' ج.م';
  if(sl.due>0)out+='\nالباقي آجل: '+fmtMoney(sl.due)+' ج.م';
  out+='\n\nشكراً ليك 🌿';
  return out;
}
function invText(id){
  var sl=sale(id);
  if(!sl)return;
  var c=sl.customerId?cust(sl.customerId):null;
  var ph=c?waPhone(c.phone):'';
  var url='https://wa.me/'+(ph||'')+'?text='+encodeURIComponent(invoiceText(sl));
  var w=window.open(url,'_blank');
  if(!w)window.location.href=url;
}

/* رسم الفاتورة كصورة على canvas (من غير أي مكتبة) */
function invoiceCanvas(sl){
  var lines=sl.lines||[];
  var W=760;
  var H=300+lines.length*52+(sl.due>0?56:0)+(sl.paid>0?40:0);
  var cv=document.createElement('canvas');
  cv.width=W;cv.height=H;
  var x=cv.getContext('2d');
  var FONT='system-ui,"Segoe UI",Tahoma,sans-serif';
  x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
  x.fillStyle='#0f5132';x.fillRect(0,0,W,120);
  x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';
  x.fillStyle='#ffffff';
  x.font='bold 40px '+FONT;
  x.fillText(S.shop||'المحل',W-32,58);
  x.font='22px '+FONT;
  x.fillText('فاتورة '+dstr(sl.date),W-32,96);
  var y=176;
  x.fillStyle='#12211a';
  if(sl.customerName){
    x.font='bold 24px '+FONT;
    x.fillText('الزبون: '+sl.customerName,W-32,y);
    y+=44;
  }
  x.strokeStyle='#e2ebe5';x.lineWidth=2;
  x.beginPath();x.moveTo(32,y-16);x.lineTo(W-32,y-16);x.stroke();
  lines.forEach(function(l){
    x.font='24px '+FONT;x.textAlign='right';x.fillStyle='#12211a';
    x.fillText(l.name+' × '+l.qty,W-32,y);
    x.textAlign='left';
    x.fillText(fmtMoney(l.price*l.qty),32,y);
    y+=52;
  });
  x.beginPath();x.moveTo(32,y-18);x.lineTo(W-32,y-18);x.stroke();
  x.textAlign='right';x.font='bold 30px '+FONT;
  x.fillText('الإجمالي',W-32,y+18);
  x.textAlign='left';
  x.fillText(fmtMoney(sl.total)+' ج.م',32,y+18);
  y+=64;
  if(sl.paid>0){
    x.textAlign='right';x.font='24px '+FONT;x.fillStyle='#166534';
    x.fillText('المدفوع',W-32,y);
    x.textAlign='left';
    x.fillText(fmtMoney(sl.paid)+' ج.م',32,y);
    y+=40;
  }
  if(sl.due>0){
    x.textAlign='right';x.font='bold 26px '+FONT;x.fillStyle='#b91c1c';
    x.fillText('الباقي آجل',W-32,y);
    x.textAlign='left';
    x.fillText(fmtMoney(sl.due)+' ج.م',32,y);
  }
  x.fillStyle='#6b7a72';x.font='20px '+FONT;x.textAlign='center';
  x.fillText('شكراً ليك',W/2,H-28);
  return cv;
}
function dataUrlBytes(dataUrl){
  var b64=dataUrl.split(',')[1], bin=atob(b64), arr=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
  return arr;
}
function dataUrlToFile(dataUrl,name){
  return new File([dataUrlBytes(dataUrl)],name,{type:'image/png'});
}
function downloadDataUrl(dataUrl,name){
  var url;
  try{url=URL.createObjectURL(new Blob([dataUrlBytes(dataUrl)],{type:'image/png'}));}
  catch(e){url=dataUrl;}
  var a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},8000);
}
function invImage(id){
  var sl=sale(id);
  if(!sl)return;
  var cv;
  try{cv=invoiceCanvas(sl);}catch(e){toast('مش قادر أعمل صورة الفاتورة');return;}
  var name='fatoura-'+sl.date+'.png'; /* اسم لاتيني عشان الموبايل ميبوّظش اسم الملف */
  /* بنعمل الصورة فوراً (من غير انتظار) عشان الزرار يفضل شغال على الموبايل */
  var dataUrl;
  try{dataUrl=cv.toDataURL('image/png');}catch(e){toast('مش قادر أعمل صورة الفاتورة');return;}
  var file=null;
  try{file=dataUrlToFile(dataUrl,name);}catch(e){file=null;}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
    navigator.share({files:[file],title:'فاتورة من '+(S.shop||'المحل')})
      .then(function(){})
      .catch(function(err){
        if(err&&err.name==='AbortError')return;
        downloadDataUrl(dataUrl,name);
        toast('الصورة نزلت على الموبايل');
      });
  }else{
    downloadDataUrl(dataUrl,name);
    toast('الصورة نزلت على الموبايل — ابعتها واتساب من الصور');
  }
}

/* ============================================================
   8) النسخة الاحتياطية: تصدير / مشاركة / استرجاع
   ============================================================ */

function buildBackup(){
  return {
    app:'دفتر المحل',
    version:9,
    exportedAt:new Date().toISOString(),
    shop:S.shop,
    customers:S.customers,
    entries:S.entries,
    items:S.items,
    sales:S.sales,
    expenses:S.expenses,
    drawer:S.drawer,
    boxes:S.boxes,
    transfers:S.transfers,
    accounts:S.accounts,
    journal:S.journal,
    suppliers:S.suppliers,
    purchases:S.purchases,
    returns:S.returns,
    spayments:S.spayments
  };
}
function backupFileName(){return 'daftar-backup-'+today()+'.json';}
function markBackupDone(){
  putMeta('lastBackupAt',Date.now());
  putMeta('entriesSinceBackup',0);
}
function downloadBackup(txt,name){
  var blob=new Blob([txt],{type:'application/json'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},8000);
}
function exportData(){
  var txt=JSON.stringify(buildBackup(),null,2);
  downloadBackup(txt,backupFileName());
  markBackupDone();
  toast('النسخة نزلت على الموبايل');
  if(view.name==='backup')render();
}
function shareBackup(){
  var txt=JSON.stringify(buildBackup(),null,2);
  var name=backupFileName();
  var file=null;
  try{file=new File([txt],name,{type:'application/json'});}catch(e){file=null;}
  var canShareFiles=!!(file&&navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share);
  if(!canShareFiles){
    downloadBackup(txt,name);
    markBackupDone();
    toast('المشاركة مش متاحة — النسخة نزلت على الموبايل');
    if(view.name==='backup')render();
    return;
  }
  navigator.share({files:[file],title:'نسخة دفتر المحل',text:'نسخة احتياطية من دفتر المحل'})
    .then(function(){
      markBackupDone();
      toast('النسخة اتبعتت');
      if(view.name==='backup')render();
    })
    .catch(function(err){
      if(err&&err.name==='AbortError')return;
      downloadBackup(txt,name);
      markBackupDone();
      toast('النسخة نزلت على الموبايل');
      if(view.name==='backup')render();
    });
}

/* فحص ملف النسخة قبل أي استرجاع */
function validateBackup(d){
  if(!d||typeof d!=='object')return {ok:false,msg:'الملف فاضي أو مش مقروء'};
  if(!Array.isArray(d.customers)||!Array.isArray(d.entries))return {ok:false,msg:'الملف ده مش نسخة احتياطية من دفتر المحل'};
  var bad=0;
  d.entries.forEach(function(e){
    if(!e||typeof e!=='object'||!e.customerId||(e.type!=='debt'&&e.type!=='payment')||!(Number(e.amount)>=0))bad++;
  });
  if(bad)return {ok:false,msg:'فيه '+bad+' حركة ناقصة أو بايظة في الملف'};
  var version=Number(d.version)||1;
  var isV1=version<2;
  if(!isV1){
    /* لو المبالغ فيها كسور عشرية يبقى دي نسخة قديمة (بالجنيه) */
    var frac=false;
    for(var i=0;i<d.entries.length;i++){if(Math.round(Number(d.entries[i].amount))!==Number(d.entries[i].amount)){frac=true;break;}}
    if(frac)isV1=true;
  }
  var data=isV1?convertV1(d):{
    shop:d.shop||S.shop,
    customers:d.customers.map(function(c){
      if(typeof c.promiseDate!=='string')c.promiseDate='';
      if(typeof c.lastReminderAt!=='number')c.lastReminderAt=0;
      return c;
    }),
    entries:d.entries,
    items:(Array.isArray(d.items)?d.items:[]).map(function(it){
      if(typeof it.cost!=='number')it.cost=Number(it.cost)||0;
      if(typeof it.minQty!=='number')it.minQty=Number(it.minQty)||0;
      return it;
    }),
    sales:Array.isArray(d.sales)?d.sales:[],
    expenses:Array.isArray(d.expenses)?d.expenses:[],
    drawer:Array.isArray(d.drawer)?d.drawer:[],
    boxes:Array.isArray(d.boxes)?d.boxes:[],
    transfers:Array.isArray(d.transfers)?d.transfers:[],
    accounts:Array.isArray(d.accounts)?d.accounts:[],
    journal:Array.isArray(d.journal)?d.journal:[],
    suppliers:Array.isArray(d.suppliers)?d.suppliers:[],
    purchases:Array.isArray(d.purchases)?d.purchases:[],
    returns:Array.isArray(d.returns)?d.returns:[],
    spayments:Array.isArray(d.spayments)?d.spayments:[]
  };
  if(!Array.isArray(data.expenses))data.expenses=[];
  if(!Array.isArray(data.drawer))data.drawer=[];
  if(!Array.isArray(data.boxes))data.boxes=[];
  if(!Array.isArray(data.accounts))data.accounts=[];
  if(!Array.isArray(data.journal))data.journal=[];
  if(!Array.isArray(data.transfers))data.transfers=[];
  if(!Array.isArray(data.suppliers))data.suppliers=[];
  if(!Array.isArray(data.purchases))data.purchases=[];
  if(!Array.isArray(data.returns))data.returns=[];
  if(!Array.isArray(data.spayments))data.spayments=[];
  return {ok:true,data:data,isV1:isV1,counts:{customers:data.customers.length,entries:data.entries.length,items:data.items.length,sales:(data.sales||[]).length}};
}

function writeMany(name,arr){
  if(!arr.length)return Promise.resolve(true);
  if(storageMode!=='idb')return persistLocal();
  return Promise.all(arr.map(function(o){return dbPut(name,o);}));
}

/* دمج: بنضيف اللي مش موجود بس، من غير ما نلمس اللي على الموبايل */
function mergeData(d){
  var res={customers:0,entries:0,items:0};
  var cids=Object.create(null);S.customers.forEach(function(c){cids[c.id]=1;});
  var eids=Object.create(null);S.entries.forEach(function(e){eids[e.id]=1;});
  var iids=Object.create(null);S.items.forEach(function(it){iids[it.id]=1;});
  var newC=[],newE=[],newI=[];
  (d.customers||[]).forEach(function(c){if(!cids[c.id]){newC.push(c);cids[c.id]=1;res.customers++;}});
  (d.entries||[]).forEach(function(e){if(!eids[e.id]&&cids[e.customerId]){newE.push(e);eids[e.id]=1;res.entries++;}});
  (d.items||[]).forEach(function(it){if(!iids[it.id]){newI.push(it);iids[it.id]=1;res.items++;}});
  var sids=Object.create(null);S.sales.forEach(function(sl){sids[sl.id]=1;});
  var newS=[];
  (d.sales||[]).forEach(function(sl){if(!sids[sl.id]){newS.push(sl);sids[sl.id]=1;res.sales=(res.sales||0)+1;}});
  var xids=Object.create(null);S.expenses.forEach(function(x){xids[x.id]=1;});
  var newX=[];
  (d.expenses||[]).forEach(function(x){if(x&&x.id&&!xids[x.id]){newX.push(x);xids[x.id]=1;res.expenses=(res.expenses||0)+1;}});
  function mergeStore(arrName,key,newArr,idsMap){
    var ids=Object.create(null);
    (S[arrName]||[]).forEach(function(o){ids[o.id]=1;});
    (d[arrName]||[]).forEach(function(o){
      if(o&&o.id&&!ids[o.id]){newArr.push(o);ids[o.id]=1;res[key]=(res[key]||0)+1;}
    });
    S[arrName]=(S[arrName]||[]).concat(newArr);
    return writeMany(arrName,newArr);
  }
  S.customers=S.customers.concat(newC);
  S.entries=S.entries.concat(newE);
  S.items=S.items.concat(newI);
  S.sales=S.sales.concat(newS);
  S.expenses=S.expenses.concat(newX);
  rebuildIndex();
  return Promise.all([writeMany('customers',newC),writeMany('entries',newE),writeMany('items',newI),writeMany('sales',newS),writeMany('expenses',newX)]).then(function(){
    var more=[];
    ['suppliers','purchases','returns','spayments'].forEach(function(k){more.push(mergeStore(k,k,[],null));});
    return Promise.all(more);
  }).then(function(){
    return res;
  });
}

function replaceData(d){
  return writeAll(d).then(function(){
    rebuildIndex();
    return {customers:S.customers.length,entries:S.entries.length,items:S.items.length};
  });
}

function importData(file){
  var r=new FileReader();
  r.onload=function(){
    var d=null;
    try{d=JSON.parse(String(r.result));}catch(e){toast('الملف ده مش JSON صالح');return;}
    var v=validateBackup(d);
    if(!v.ok){toast(v.msg);return;}
    var info='الملف فيه '+v.counts.customers+' زبون و '+v.counts.entries+' حركة و '+v.counts.items+' صنف'+(v.isV1?' (نسخة قديمة)':'')+'.';
    modal('استرجاع نسخة',esc(info)+'<br>«دمج» بيضيف اللي مش موجود عندك. «استبدال» بيمسح اللي على الموبايل ويحط النسخة دي مكانه.',[
      {label:'دمج',fn:function(){
        mergeData(v.data).then(function(res){
          toast('اتضاف '+res.customers+' زبون و '+res.entries+' حركة');
          go('customers');
        }).catch(saveFail);
      }},
      {label:'استبدال',style:'grey',fn:function(){
        modal('تأكيد الاستبدال','كل البيانات اللي على الموبايل هتتمسح وتتحط مكانها النسخة دي. تقدر تمسك؟',[
          {label:'أيوه استبدل',style:'grey',fn:function(){
            replaceData(v.data).then(function(){
              toast('رجعت النسخة');go('customers');
            }).catch(saveFail);
          }},
          {label:'إلغاء',style:'ghost',fn:function(){}}
        ]);
      }},
      {label:'إلغاء',style:'ghost',fn:function(){}}
    ]);
  };
  r.onerror=function(){toast('مش قادر أقرا الملف');};
  r.readAsText(file);
}

/* ============================================================
   9) قفل التطبيق بـ PIN
   ============================================================ */

var lockEl=document.getElementById('lock');
var lockTitle=document.getElementById('lockTitle'), lockSub=document.getElementById('lockSub');
var lockDots=document.getElementById('lockDots'), lockPad=document.getElementById('lockPad'), lockCancel=document.getElementById('lockCancel');
var pinState={mode:null,phase:'enter',buf:'',first:'',fails:0,after:null,blockedUntil:0};

function randSalt(){
  var a=new Uint8Array(8);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(var i=0;i<8;i++)a[i]=Math.floor(Math.random()*256);
  var o='';
  for(var j=0;j<a.length;j++)o+=('0'+a[j].toString(16)).slice(-2);
  return o;
}
function sha256Hex(str){
  if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
    try{
      var b=new TextEncoder().encode(str);
      return crypto.subtle.digest('SHA-256',b).then(function(h){
        var a=new Uint8Array(h),o='';
        for(var i=0;i<a.length;i++)o+=('0'+a[i].toString(16)).slice(-2);
        return o;
      });
    }catch(e){/* بنكمل على البديل */}
  }
  /* بديل للمتصفحات القديمة: مش تشفير قوي، بس بيخفي الرقم */
  var h=5381;
  for(var i2=0;i2<str.length;i2++)h=((h<<5)+h+str.charCodeAt(i2))|0;
  return Promise.resolve('djb2-'+Math.abs(h).toString(16));
}
function hashPin(code,salt){return sha256Hex(String(salt||'')+':'+String(code));}
function verifyPin(code){return hashPin(code,S.meta.pinSalt||'').then(function(h){return h===(S.meta.pinHash||'');});}
function savePin(code){
  var salt=randSalt();
  return hashPin(code,salt).then(function(h){
    return putMeta('pinSalt',salt).then(function(){return putMeta('pinHash',h);});
  });
}
function removePin(){
  return putMeta('pinSalt','').then(function(){return putMeta('pinHash','');})
    .then(function(){return putMeta('bioOn',false);})
    .then(function(){return putMeta('bioId','');});
}

/* ---------- البصمة (WebAuthn) — طريقة فتح زيادة، والـ PIN بيفضل بديل ---------- */
function b64url(buf){
  var a=new Uint8Array(buf),o='';
  for(var i=0;i<a.length;i++)o+=String.fromCharCode(a[i]);
  return btoa(o).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function unb64url(str){
  var t=String(str||'').replace(/-/g,'+').replace(/_/g,'/');
  while(t.length%4)t+='=';
  var bin=atob(t),a=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
  return a;
}
function randBytes(n){
  var a=new Uint8Array(n);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(var i=0;i<n;i++)a[i]=Math.floor(Math.random()*256);
  return a;
}
function bioApiOk(){
  return !!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create&&navigator.credentials.get);
}
var bioReady=null;
function bioCheck(){
  if(bioReady!==null)return Promise.resolve(bioReady);
  if(!bioApiOk()||!window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable){
    bioReady=false;return Promise.resolve(false);
  }
  return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(ok){
    bioReady=!!ok;return bioReady;
  }).catch(function(){bioReady=false;return false;});
}
function bioOn(){return !!(S.meta&&S.meta.bioOn&&S.meta.bioId);}
function bioEnroll(){
  bioCheck().then(function(ok){
    if(!ok){toast('الموبايل أو المتصفح ده مش بيدعم البصمة — استخدم الـ PIN');return;}
    return navigator.credentials.create({publicKey:{
      challenge:randBytes(32),
      rp:{name:'دفتر المحل',id:location.hostname},
      user:{id:randBytes(16),name:'daftar',displayName:S.shop||'دفتر المحل'},
      pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
      authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},
      timeout:60000,attestation:'none'
    }}).then(function(cred){
      if(!cred||!cred.rawId)throw new Error('no cred');
      var id=b64url(cred.rawId);
      return putMeta('bioId',id).then(function(){return putMeta('bioOn',true);}).then(function(){
        toast('البصمة اتفعّلت');
        render();
      });
    });
  }).catch(function(e){
    if(e&&(e.name==='NotAllowedError'||e.name==='AbortError'))return;
    toast('مقدرتش أفعّل البصمة على الجهاز ده');
  });
}
function bioRemove(){
  return putMeta('bioOn',false).then(function(){return putMeta('bioId','');}).then(function(){
    toast('البصمة اتلغت');
    render();
  });
}
function bioUnlock(){
  if(!bioOn())return;
  var btn=document.getElementById('lockBio');
  if(btn)btn.textContent='بصمة… استنى';
  navigator.credentials.get({publicKey:{
    challenge:randBytes(32),
    allowCredentials:[{type:'public-key',id:unb64url(S.meta.bioId)}],
    userVerification:'required',timeout:60000
  }}).then(function(a){
    if(a&&a.id){pinState.fails=0;closeLock();toast('أهلاً بيك 👋');}
    else if(btn)btn.textContent='👆 افتح بالبصمة';
  }).catch(function(){
    if(btn)btn.textContent='👆 افتح بالبصمة';
  });
}
function refreshLockBio(){
  var btn=document.getElementById('lockBio');
  if(!btn)return;
  if(pinState.mode!=='unlock'||!bioOn()){btn.classList.add('hidden');return;}
  bioCheck().then(function(ok){
    btn.classList.toggle('hidden',!ok);
    btn.textContent='👆 افتح بالبصمة';
  });
}

function drawDots(){
  var dots=lockDots.querySelectorAll('.dot');
  for(var i=0;i<dots.length;i++)dots[i].classList.toggle('on',i<pinState.buf.length);
}
function updateLockText(){
  var t='اكتب الـ PIN', s='4 أرقام';
  if(pinState.mode==='unlock'){
    t='التطبيق مقفول';
    s=pinState.fails?('الرقم غلط — جرّب تاني ('+pinState.fails+')'):'اكتب الـ PIN بتاعك';
  }else if(pinState.mode==='set'){
    if(pinState.phase==='confirm'){t='كرر الـ PIN';s='اكتب نفس الأربع أرقام تاني';}
    else {t='PIN جديد';s='اكتب 4 أرقام تحفظها';}
  }else if(pinState.mode==='verify'){
    t='اكتب الـ PIN الحالي';
    s='محتاجينه قبل التغيير';
  }
  if(pinState.mode==='unlock'&&!S.meta.pinHash&&bioOn()){
    t='افتح بالبصمة';
    s='حطّ صباعك على الحسّاس';
  }
  lockTitle.textContent=t;
  lockSub.textContent=s;
  lockCancel.classList.toggle('hidden',pinState.mode==='unlock');
  var hasPin=!!S.meta.pinHash;
  if(lockDots)lockDots.classList.toggle('hidden',!hasPin);
  if(lockPad)lockPad.classList.toggle('hidden',!hasPin);
}
function startPin(mode,after){
  pinState={mode:mode,phase:'enter',buf:'',first:'',fails:pinState.fails||0,after:after||null,blockedUntil:0};
  lockEl.classList.remove('hidden');
  lockEl.classList.remove('shake');
  updateLockText();
  drawDots();
  refreshLockBio();
}
function closeLock(){
  pinState.buf='';
  lockEl.classList.add('hidden');
}
function pinWrong(msg){
  pinState.fails++;
  lockEl.classList.add('shake');
  setTimeout(function(){lockEl.classList.remove('shake');},340);
  if(pinState.fails>=5){
    pinState.blockedUntil=Date.now()+30000;
    lockSub.textContent='جرّبت كتير — استنى 30 ثانية';
    setTimeout(function(){pinState.fails=0;pinState.blockedUntil=0;updateLockText();},30000);
  }else{
    updateLockText();
    if(msg)lockSub.textContent=msg;
  }
}
function pinInput(ch){
  if(pinState.blockedUntil&&Date.now()<pinState.blockedUntil)return;
  if(ch==='del'){pinState.buf=pinState.buf.slice(0,-1);drawDots();return;}
  if(pinState.buf.length>=4)return;
  pinState.buf+=ch;
  drawDots();
  if(pinState.buf.length===4)setTimeout(pinComplete,120);
}
function pinComplete(){
  var code=pinState.buf;
  pinState.buf='';
  drawDots();
  if(code.length<4)return;
  if(pinState.mode==='unlock'){
    verifyPin(code).then(function(ok){
      if(ok){pinState.fails=0;closeLock();}
      else pinWrong();
    });
  }else if(pinState.mode==='set'){
    if(pinState.phase==='enter'){
      pinState.first=code;
      pinState.phase='confirm';
      updateLockText();
    }else if(code!==pinState.first){
      pinState.phase='enter';
      pinState.first='';
      pinWrong('الرقمين مش زي بعض — من الأول');
    }else{
      savePin(code).then(function(){
        closeLock();
        toast('القفل اتفعّل');
        if(view.name==='backup')render();
      });
    }
  }else if(pinState.mode==='verify'){
    verifyPin(code).then(function(ok){
      if(!ok){pinWrong();return;}
      var a=pinState.after;
      closeLock();
      if(a==='remove'){
        removePin().then(function(){toast('القفل اتلغى');if(view.name==='backup')render();});
      }else{
        startPin('set');
      }
    });
  }
}
(function buildPad(){
  var keys=['1','2','3','4','5','6','7','8','9','del','0',''];
  var html='';
  keys.forEach(function(k){
    if(k==='')html+='<span></span>';
    else if(k==='del')html+='<button type="button" data-k="del">⌫</button>';
    else html+='<button type="button" data-k="'+k+'">'+k+'</button>';
  });
  lockPad.innerHTML=html;
  var lockBioBtn=document.getElementById('lockBio');
  if(lockBioBtn)lockBioBtn.addEventListener('click',bioUnlock);
  lockPad.addEventListener('click',function(e){
    var b=e.target.closest('[data-k]');
    if(!b)return;
    pinInput(b.getAttribute('data-k'));
  });
  lockCancel.addEventListener('click',function(){
    closeLock();
    if(pinState.mode==='set'&&!S.meta.pinHash)toast('اتلغى');
  });
})();

/* ============================================================
   10) حماية التخزين (persist) والمساحة
   ============================================================ */

function askPersist(){
  if(!navigator.storage||!navigator.storage.persist){S.meta.persistState='unsupported';return Promise.resolve();}
  var p;
  try{p=navigator.storage.persisted();}catch(e){p=Promise.resolve(false);}
  return Promise.resolve(p).then(function(already){
    if(already){S.meta.persistState='granted';return;}
    return navigator.storage.persist().then(function(ok){
      S.meta.persistState=ok?'granted':'denied';
    });
  }).catch(function(){S.meta.persistState='denied';});
}
function estimateUsage(){
  if(!navigator.storage||!navigator.storage.estimate)return Promise.resolve();
  return navigator.storage.estimate().then(function(est){
    var u=Number(est&&est.usage)||0;
    if(u<1024)usageText=u+' بايت';
    else if(u<1024*1024)usageText=(u/1024).toFixed(0)+' كيلو';
    else usageText=(u/1024/1024).toFixed(1)+' ميجا';
  }).catch(function(){});
}

/* ============================================================
   11) تحديث الـ Service Worker
   ============================================================ */

var swReg=null;
function showUpdateBar(worker){
  var bar=document.getElementById('updateBar');
  bar.classList.remove('hidden');
  document.getElementById('btnUpdate').onclick=function(){
    bar.classList.add('hidden');
    if(worker&&worker.state==='installed'){
      try{worker.postMessage({type:'SKIP_WAITING'});}catch(e){location.reload();}
    }else{
      location.reload();
    }
  };
}
function initSW(){
  if(!('serviceWorker' in navigator))return;
  navigator.serviceWorker.register('sw.js').then(function(reg){
    swReg=reg;
    if(reg.waiting&&navigator.serviceWorker.controller)showUpdateBar(reg.waiting);
    reg.addEventListener('updatefound',function(){
      var nw=reg.installing;
      if(!nw)return;
      nw.addEventListener('statechange',function(){
        if(nw.state==='installed'&&navigator.serviceWorker.controller)showUpdateBar(nw);
      });
    });
    document.addEventListener('visibilitychange',function(){
      if(document.visibilityState==='visible'){try{reg.update();}catch(e){}}
    });
  }).catch(function(){});
  var reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(reloaded)return;
    reloaded=true;
    location.reload();
  });
}

/* ============================================================
   12) الأحداث
   ============================================================ */

app.addEventListener('click',function(e){
  var el=e.target.closest('[data-act]');
  if(!el)return;
  var act=el.getAttribute('data-act'), id=el.getAttribute('data-id');
  if(act==='open')go('customer',id);
  else if(act==='newCustomer')go('newCustomer');
  else if(act==='editCustomer')go('editCustomer',id);
  else if(act==='newDebt')go('debt',id);
  else if(act==='newPayment')go('payment',id);
  else if(act==='editEntry')go('editEntry',id);
  else if(act==='saveCustomer')saveCustomer(id);
  else if(act==='delCustomer')delCustomer(id);
  else if(act==='saveEntry')saveEntry(id,el.getAttribute('data-type'),el.getAttribute('data-entry'));
  else if(act==='delEntry')deleteEntryAction(id);
  else if(act==='remind')remind(id);
  else if(act==='newItem')go('newItem');
  else if(act==='editItem')go('editItem',id);
  else if(act==='saveItem')saveItem(id);
  else if(act==='delItem')delItem(id);
  else if(act==='qtyPlus')bumpQty(id,1);
  else if(act==='qtyMinus')bumpQty(id,-1);
  else if(act==='saveShop')saveShop();
  else if(act==='export')exportData();
  else if(act==='share')shareBackup();
  else if(act==='goBackup')go('backup');
  else if(act==='more'){view.limit+=PAGE_SIZE;render();}
  else if(act==='pinSet')startPin('set');
  else if(act==='pinChange')startPin('verify','set');
  else if(act==='pinRemove')startPin('verify','remove');
  else if(act==='lockNow')startPin('unlock');
  else if(act==='newSale'){draftNew();go('sale');}
  else if(act==='install')doInstall();
  else if(act==='bioEnroll')bioEnroll();
  else if(act==='bioRemove')bioRemove();
  else if(act==='openDrawer')go('drawer');
  else if(act==='openBoxes')go('boxes');
  else if(act==='openAcc')go('acc');
  else if(act==='goTrial')go('trial');
  else if(act==='goIncome'){view.month=view.month||thisMonth();go('income');}
  else if(act==='goAccounts')go('accList');
  else if(act==='goOpening')go('opening');
  else if(act==='goManual'){manualLines=[{acc:'',debit:'',credit:''},{acc:'',debit:'',credit:''}];go('manual');}
  else if(act==='saveOpening')saveOpening();
  else if(act==='saveManual')saveManual();
  else if(act==='manualAdd'){manualLines.push({acc:'',debit:'',credit:''});render();}
  else if(act==='newBox'){boxFormType='cash';go('boxForm');}
  else if(act==='newTransfer'){view.transFrom=null;view.transTo=null;go('transfer');}
  else if(act==='saveTransfer')saveTransfer();
  else if(act==='formBox'){formBox=id;var _fb=document.querySelectorAll('[data-act="formBox"]');[].forEach.call(_fb,function(b){b.classList.toggle('on',b.getAttribute('data-id')===id);});}
  else if(act==='saleBox'){if(draft)draft.boxId=id;var _sb=document.querySelectorAll('[data-act="saleBox"]');[].forEach.call(_sb,function(b){b.classList.toggle('on',b.getAttribute('data-id')===id);});}
  else if(act==='drawerBox'){drawerBox=id;render();}
  else if(act==='editBox'){var _b=box(id);boxFormType=_b?_b.type:'cash';go('boxForm',id);}
  else if(act==='boxType')setBoxType(id);
  else if(act==='saveBox')saveBox(id);
  else if(act==='delBox')delBox(id);
  else if(act==='saveDrawer')saveDrawer();
  else if(act==='closeMonth')closeMonth(id);
  else if(act==='openMonth')openMonth(id);
  else if(act==='uiDark')setUi('dark',id==='1');
  else if(act==='uiFs')setUi('fs',Number(id)||1);
  else if(act==='quickItem')go('quickItem');
  else if(act==='saveQuickItem')saveQuickItem();
  else if(act==='backToSale')go('sale');
  else if(act==='dropImg'){pendingImg='';render();}
  else if(act==='salePlus')salePlus(id);
  else if(act==='saleMinus')saleMinus(id);
  else if(act==='saleMode')saleMode(id);
  else if(act==='saveSale')saveSale();
  else if(act==='pickCustomer')go('pickCust');
  else if(act==='pickCash'){if(draft)draft.customerId='';go('sale');}
  else if(act==='pickOne'){if(draft)draft.customerId=id;go('sale');}
  else if(act==='allSales')go('sales');
  else if(act==='openSale')go('saleDetail',id);
  else if(act==='doneSale')go('customers');
  else if(act==='invText')invText(id);
  else if(act==='invImage')invImage(id);
  else if(act==='delSale')delSale(id);
  else if(act==='goSuppliers')go('suppliers');
  else if(act==='newSup')go('supForm');
  else if(act==='editSup')go('supForm',id);
  else if(act==='openSup')go('supAcc',id);
  else if(act==='saveSup')saveSup(id);
  else if(act==='goSupPay'){formBox=defaultBoxId();go('supPay',id);}
  else if(act==='saveSupPay')saveSupPay(id);
  else if(act==='goPurchases')go('purchases');
  else if(act==='goPurNew'){purNew();go('pur');}
  else if(act==='openPur')go('purDetail',id);
  else if(act==='goPickSup')go('pickSup');
  else if(act==='purPickSup'){if(purDraft){purSyncInputs();purDraft.supplierId=id;}go('pur');}
  else if(act==='purAdd'){purSyncInputs();var _it=item(id);if(_it&&purDraft){purDraft.lines.push({itemId:_it.id,name:_it.name,qty:1,cost:Number(_it.cost)||0});}render();}
  else if(act==='purDel'){purSyncInputs();if(purDraft)purDraft.lines.splice(Number(id),1);render();}
  else if(act==='purMode'){purSyncInputs();if(purDraft)purDraft.mode=id;render();}
  else if(act==='savePurchase')savePurchase();
  else if(act==='goPurRet'){formRetMode='credit';go('purRet',id);}
  else if(act==='savePurRet')savePurRet(id);
  else if(act==='delPurchase')delPurchaseAction(id);
  else if(act==='goSret'){formRetMode='credit';go('sret',id);}
  else if(act==='saveSaleRet')saveSaleRet(id);
  else if(act==='retMode'){formRetMode=id;render();}
  else if(act==='goBalance')go('balance');
  else if(act==='goCashflow'){view.month=view.month||thisMonth();go('cashflow');}
  else if(act==='goItemsAna'){view.month=view.month||thisMonth();go('itemsAna');}
  else if(act==='goSuggest')go('suggest');
  else if(act==='cfPrev'){view.month=shiftMonth(view.month||thisMonth(),-1);go('cashflow');}
  else if(act==='cfNext'){view.month=shiftMonth(view.month||thisMonth(),1);go('cashflow');}
  else if(act==='iaPrev'){view.month=shiftMonth(view.month||thisMonth(),-1);go('itemsAna');}
  else if(act==='iaNext'){view.month=shiftMonth(view.month||thisMonth(),1);go('itemsAna');}
  else if(act==='saleMore'){if(draft)draft.limit+=PAGE_SIZE;render();}
  else if(act==='goPromises')go('promises');
  else if(act==='editPromise')go('promise',id);
  else if(act==='savePromise')savePromise(id);
  else if(act==='clearPromise')clearPromise(id);
  else if(act==='runReminders')startReminders();
  else if(act==='runTone'){run.tone=id;render();}
  else if(act==='runSend')runSend(id);
  else if(act==='runSkip'){run.i=(run.i||0)+1;render();}
  else if(act==='doneRun')go('customers');
  else if(act==='openStatement')go('statement',id);
  else if(act==='stImage')stImage(id);
  else if(act==='stText')stText(id);
  else if(act==='stPrint')stPrint(id);
  else if(act==='saveTpls')saveTpls();
  else if(act==='resetTpls')resetTpls();
  else if(act==='tplChip')tplChip(id,el.getAttribute('data-token'));
  else if(act==='newExpense')go('expense');
  else if(act==='saveExpense')saveExpense();
  else if(act==='delExpense')delExpense(id);
  else if(act==='openExpenses')go('expenses');
  else if(act==='openReports'){view.month=thisMonth();go('reports');}
  else if(act==='repPrev'){view.month=shiftMonth(view.month||thisMonth(),-1);render();}
  else if(act==='repNext'){view.month=shiftMonth(view.month||thisMonth(),1);render();}
  else if(act==='expCat'){
    view.expCat=id;
    /* بنغيّر الشيبس من غير ما نعيد رسم الشاشة عشان المبلغ اللي مكتوب ميتمسحش */
    Array.prototype.forEach.call(document.querySelectorAll('[data-act="expCat"]'),function(b){
      b.classList.toggle('on',b.getAttribute('data-id')===id);
    });
  }
  else if(act==='csv')exportCsv(id);
  else if(act==='ageFilter'){view.age=id;view.limit=PAGE_SIZE;render();}
  else if(act==='sortAge'){view.sort=(view.sort==='age'?'amt':'age');render();}
});

app.addEventListener('change',function(e){
  var t=e.target;
  if(t&&t.classList&&t.classList.contains('lq')){render();return;}
  if(t&&t.id==='iImg'&&t.files&&t.files[0]){shrinkImage(t.files[0]);}
});

/* بنصغّر صورة الصنف على الموبايل قبل التخزين (حد أقصى 320 بكسل، JPEG) */
function shrinkImage(file){
  var fr=new FileReader();
  fr.onload=function(){
    var img=new Image();
    img.onload=function(){
      var max=320,w=img.width,h=img.height;
      if(w>h&&w>max){h=Math.round(h*max/w);w=max;}
      else if(h>=w&&h>max){w=Math.round(w*max/h);h=max;}
      var cv=document.createElement('canvas');
      cv.width=w;cv.height=h;
      var ctx=cv.getContext('2d');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);
      ctx.drawImage(img,0,0,w,h);
      var out;
      try{out=cv.toDataURL('image/jpeg',0.72);}catch(err){toast('مش قادر أقرا الصورة');return;}
      if(out.length>160000){toast('الصورة كبيرة — جرّب صورة تانية');return;}
      pendingImg=out;
      render();
      toast('الصورة اتظبطت');
    };
    img.onerror=function(){toast('مش قادر أقرا الصورة');};
    img.src=String(fr.result);
  };
  fr.onerror=function(){toast('مش قادر أقرا الملف');};
  fr.readAsDataURL(file);
}
app.addEventListener('keydown',function(e){
  if(e.key!=='Enter'&&e.key!==' ')return;
  var el=e.target.closest&&e.target.closest('[role=button]');
  if(el){e.preventDefault();el.click();}
});

/* تحويل الأرقام العربية-الهندية أثناء الكتابة في أي خانة */
app.addEventListener('input',function(e){
  var t=e.target;
  if(!t)return;
  if(t.id==='q'){
    view.q=t.value;
    view.limit=PAGE_SIZE;
    var l=document.getElementById('custList');
    if(l)l.innerHTML=custRows();
    return;
  }
  if(t.id==='sq'&&draft){
    draft.q=t.value;
    draft.limit=PAGE_SIZE;
    var sl2=document.getElementById('saleList');
    if(sl2)sl2.innerHTML=saleItemsHtml();
    return;
  }
  if(t.id==='cq'&&draft){
    draft.q2=t.value;
    var cp=document.getElementById('custPick');
    if(cp){
      var list=custFiltered2(normalizeDigits(t.value).trim().toLowerCase());
      cp.innerHTML=list.length?list.slice(0,80).map(function(c){
        return '<div class="row tap" role="button" tabindex="0" data-act="pickOne" data-id="'+esc(c.id)+'">'+
          '<div class="info"><div class="nm">'+esc(c.name)+'</div>'+
          '<div class="cd">'+(c.phone?esc(c.phone):'من غير رقم')+'</div></div>'+
          '<div class="badge '+(bal(c.id)>0?'b-owed':'b-ok')+'">'+(bal(c.id)>0?fmtMoney(bal(c.id))+' ج.م':'مسدد')+'</div>'+
        '</div>';
      }).join(''):'<div class="empty">مفيش زبون بالاسم ده</div>';
    }
    return;
  }
  if(t.id==='sPaid'&&draft){
    draft.paidText=t.value;
    return;
  }
  if(t.id==='dCount'){
    var dv=toPiasters(t.value);
    var stD=boxToday((drawerBox&&box(drawerBox))?drawerBox:defaultBoxId());
    var dd=dv-stD.net;
    var ddEl=document.getElementById('dDiff');
    if(ddEl){
      ddEl.innerHTML=(Math.round(dd)===0?'مظبوط':((dd<0?'ناقص ':'زيادة ')+fmtMoney(Math.abs(dd))+' ج.م'));
      ddEl.style.color=Math.round(dd)===0?'#166534':(dd<0?'#b91c1c':'#92400e');
    }
    return;
  }
  if(t.classList&&t.classList.contains('lq')&&draft){
    var lid=t.getAttribute('data-id');
    var raw=normalizeDigits(t.value);
    if(raw!==t.value)t.value=raw;
    saleQtySet(lid,toNum(raw));
    var li=item(lid);
    var amtEl=document.querySelector('[data-amt="'+lid+'"]');
    if(li&&amtEl)amtEl.textContent=fmtMoney(Math.round(li.price*draftQty(lid)));
    var totEl=document.getElementById('sTot');
    if(totEl)totEl.innerHTML='الإجمالي <span dir="ltr">'+fmtMoney(draftTotal())+'</span> ج.م';
    return;
  }
  var v=t.value;
  if(typeof v!=='string')return;
  var n=normalizeDigits(v);
  if(n!==v){
    var pos=(t.selectionStart==null?v.length:t.selectionStart);
    t.value=n;
    try{t.setSelectionRange(pos,pos);}catch(err){}
  }
});

app.addEventListener('change',function(e){
  if(e.target&&e.target.id==='imp'&&e.target.files&&e.target.files[0]){
    importData(e.target.files[0]);
    e.target.value='';
  }
});

hBack.addEventListener('click',function(){
  var v=view;
  if(v.name==='reports'||v.name==='expenses'||v.name==='expense')go('today');
  else if(v.name==='customer')go('customers');
  else if(v.name==='newCustomer')go('customers');
  else if(v.name==='editCustomer'||v.name==='debt'||v.name==='payment')go('customer',v.id);
  else if(v.name==='editEntry'){var e=entry(v.id);go('customer',e?e.customerId:null);}
  else if(v.name==='newItem'||v.name==='editItem')go('stock');
  else if(v.name==='pickCust')go('sale');
  else if(v.name==='quickItem')go('sale');
  else if(v.name==='drawer')go('today');
  else if(v.name==='boxes')go('backup');
  else if(v.name==='boxForm')go('boxes');
  else if(v.name==='transfer')go('boxes');
  else if(v.name==='acc'||v.name==='accList'||v.name==='trial'||v.name==='income'||v.name==='opening'||v.name==='manual')go('reports');
  else if(v.name==='saleDone')go('customers');
  else if(v.name==='sales')go('stock');
  else if(v.name==='promises')go('customers');
  else if(v.name==='promise')go('customer',v.id);
  else if(v.name==='reminderRun')go('customers');
  else if(v.name==='statement')go('customer',v.id);
  else if(v.name==='saleDetail')go('sales');
  else if(v.name==='sale')go('customers');
  else go('customers');
});

tabs.addEventListener('click',function(e){
  var b=e.target.closest('[data-tab]');
  if(!b)return;
  var t=b.getAttribute('data-tab');
  if(t==='today')go('today');
  else if(t==='customers')go('customers');
  else if(t==='sale')go('sale');
  else if(t==='stock')go('stock');
  else if(t==='backup')go('backup');
  else if(t==='install')go('install');
});

/* ============================================================
   13) التشغيل
   ============================================================ */

function boot(){
  openDB().then(function(d){
    db=d;storageMode='idb';
  }).catch(function(){
    storageMode='local';db=null;
  }).then(function(){
    return loadAll();
  }).then(function(){
    return migrateFromV1();
  }).then(function(migV1){
    return migrateToV3().then(function(migV3){
      return migrateToV4().then(function(migV4){
        return migrateToV5().then(function(migV5){
          return migrateToV6().then(function(migV6){
            return migrateToV7().then(function(migV7){
              return migrateToV8().then(function(migV8){
                return migrateToV9().then(function(migV9){return {v1:migV1,v3:migV3,v4:migV4,v5:migV5,v6:migV6,v7:migV7,v8:migV8,v9:migV9};});
              });
            });
          });
        });
      });
    });
  }).then(function(migAll){
    var mig=migAll.v1, mig3=migAll.v3, mig4=migAll.v4, mig5=migAll.v5, mig6=migAll.v6, mig7=migAll.v7, mig8=migAll.v8, mig9=migAll.v9;
    rebuildIndex();
    applyUi();
    return askPersist().then(estimateUsage).then(function(){
      splash.classList.add('hidden');
      render();
      if(S.meta.pinHash||bioOn())startPin('unlock');
      if(mig9&&mig9.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث — الموردين وفواتير الشراء جاهزين');},700);
      }else if(mig8&&mig8.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث — القيود المحاسبية اتولدت لحركاتك القديمة');},700);
      }else if(mig7&&mig7.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث — الخزاين جاهزة، وحركاتك القديمة على خزنة «كاش»');},700);
      }else if(mig6&&mig6.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث — حساب الدرج وتقفيل الشهر جاهزين');},700);
      }else if(mig5&&mig5.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث — شاشة النهارده والمصروفات جاهزة');},700);
      }else if(mig4&&mig4.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث — أعمار الديون والتحصيل جاهزين');},700);
      }else if(mig3&&mig3.migrated&&!mig.migrated){
        setTimeout(function(){toast('التطبيق اتحدث لنسخة البيع — بياناتك زي ما هي');},700);
      }else if(mig&&mig.migrated){
        setTimeout(function(){
          toast('اترقّت بياناتك القديمة — '+mig.counts.customers+' زبون و '+mig.counts.entries+' حركة');
        },700);
      }else if(mig&&mig.error){
        setTimeout(function(){toast('البيانات القديمة موجودة بس محتاجة مراجعة');},700);
      }
    });
  }).catch(function(err){
    if(window.console)console.error('boot',err);
    splash.classList.add('hidden');
    render();
    toast('فيه مشكلة في التخزين — التطبيق شغال بس ممكن ميحفظش');
  });
  initSW();
}

boot();
})();
