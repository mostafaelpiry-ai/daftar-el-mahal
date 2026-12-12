/* دفتر المحل — الطباعة (8.9)
   بتضيف زرار «طباعة» في شاشات الفواتير والكشوفات والتقارير والجرد.
   مفيش أي تغيير في شكل الشاشة: الطباعة بتبني ورقة مستقلة (#dmPrint) مخفية على الشاشة،
   وقواعد @media print في style.css بتخفي الواجهة كلها وتظهر الورقة دي بس.
   الأرقام كلها من نفس دوال التطبيق (fmtMoney / fmtQty / dstr)، فبتطلع بالجنيه بنفس الشكل. */
(function(){
'use strict';
var DM=window.DM;
if(!DM)return;
var esc=DM.esc, fmtMoney=DM.fmtMoney, fmtQty=DM.fmtQty, dstr=DM.dstr;
var S=DM.S;

/* الشاشات اللي فيها طباعة: العنوان، وهل ليها نسخة ريسيت ٨٠ مم */
var MAP={
  saleDetail:{title:'فاتورة بيع',receipt:true},
  saleDone:{title:'فاتورة بيع',receipt:true},
  purDetail:{title:'فاتورة شراء'},
  statement:{title:'كشف حساب زبون',own:true},
  supAcc:{title:'كشف حساب مورد'},
  reports:{title:'التقرير الشهري'},
  income:{title:'قائمة الدخل'},
  stock:{title:'قائمة الجرد'}
};

function shortNo(id){return String(id||'').slice(-6).toUpperCase();}
/* المبلغ بالحروف — مصري بسيط */
var W_ONES=['','واحد','اتنين','تلاتة','أربعة','خمسة','ستة','سبعة','تمانية','تسعة'];
var W_TEENS=['عشرة','حداشر','اتناشر','تلاتاشر','أربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر'];
var W_TENS=['','عشرة','عشرين','تلاتين','أربعين','خمسين','ستين','سبعين','تمانين','تسعين'];
var W_HUND=['','مية','ميتين','تلتمية','ربعمية','خمسمية','ستمية','سبعمية','تمنمية','تسعمية'];
function wHund(n){
  var out=[],h=Math.floor(n/100),r=n%100;
  if(h)out.push(W_HUND[h]);
  if(r){
    if(r<10)out.push(W_ONES[r]);
    else if(r<20)out.push(W_TEENS[r-10]);
    else{var t=Math.floor(r/10),o=r%10;out.push(o?(W_ONES[o]+' و'+W_TENS[t]):W_TENS[t]);}
  }
  return out.join(' و');
}
function wScale(n,one,two,many){
  if(!n)return '';
  if(n===1)return one;
  if(n===2)return two;
  if(n<=10)return wHund(n)+' '+many;
  return wHund(n)+' '+one;
}
function arWords(pi){
  pi=Math.max(0,Math.round(Number(pi)||0));
  var g=Math.floor(pi/100),c=pi%100;
  var mil=Math.floor(g/1000000),th=Math.floor((g%1000000)/1000),rest=g%1000;
  var parts=[];
  if(mil)parts.push(wScale(mil,'مليون','مليونين','ملايين'));
  if(th)parts.push(wScale(th,'ألف','ألفين','آلاف'));
  if(rest)parts.push(wHund(rest));
  var t=parts.join(' و')||'صفر';
  var out=t+' جنيه';
  if(c)out+=' و'+wHund(c)+' قرش';
  return out;
}
function timeOf(ts){
  if(!ts)return '';
  var d=new Date(Number(ts));
  if(isNaN(d.getTime()))return '';
  var h=d.getHours(),m=d.getMinutes();
  var ap=h<12?'ص':'م';
  var hh=h%12;if(!hh)hh=12;
  return hh+':'+(m<10?'0':'')+m+' '+ap;
}
function shopContact(){
  var ph=(S.meta&&S.meta.shopPhone)||'';
  var ad=(S.meta&&S.meta.shopAddr)||'';
  var out=[];
  if(ph)out.push('ت: '+ph);
  if(ad)out.push(ad);
  return out.length?'<div class="pcontact">'+esc(out.join(' · '))+'</div>':'';
}
function unitTxt(l){return l&&l.unit?' '+esc(l.unit):'';}
function money(n){return fmtMoney(n)+' ج.م';}

/* ---------- محتوى كل ورقة ---------- */
function saleBody(s){
  var rows=(s.lines||[]).map(function(l,i){
    return '<tr><td class="c-no">'+(i+1)+'</td><td class="c-nm">'+esc(l.name)+'</td>'+
      '<td class="c-q">'+esc(fmtQty(l.qty))+unitTxt(l)+'</td><td class="c-price">'+fmtMoney(l.price)+'</td>'+
      '<td class="c-amt">'+fmtMoney(l.price*l.qty)+'</td></tr>';
  }).join('');
  var cu=s.customerId?DM.cust(s.customerId):null;
  var meta='<div class="pmeta"><div>الزبون: <b>'+esc(s.customerName||'زبون نقدي')+'</b>'+
    (cu&&cu.phone?' · '+esc(cu.phone):'')+'</div>'+
    '<div>تاريخ الفاتورة: <b>'+dstr(s.date)+'</b>'+(s.createdAt?' · الوقت: '+timeOf(s.createdAt):'')+'</div></div>';
  var rets=(S.returns||[]).filter(function(r){return r.kind==='sale'&&r.saleId===s.id;}).sort(function(a,z){
    var d=String(a.date||'').localeCompare(String(z.date||''));return d!==0?d:((a.createdAt||0)-(z.createdAt||0));});
  var retTotal=0;
  var retRows=rets.map(function(r){retTotal+=Math.round(Number(r.total)||0);
    return '<div class="ret"><span>مرتجع بتاريخ '+dstr(r.date)+'</span><b><span dir="ltr">-'+fmtMoney(r.total)+'</span> ج.م</b></div>';}).join('');
  var tot='<div class="ptot"><div class="g"><span>الإجمالي</span><b>'+money(s.total)+'</b></div>'+
    (s.paid>0?'<div><span>المدفوع</span><b>'+money(s.paid)+'</b></div>':'')+
    (s.due>0?'<div><span>الباقي آجل</span><b>'+money(s.due)+'</b></div>':'')+
    retRows+
    (rets.length?'<div class="g net"><span>الصافي بعد المرتجع</span><b>'+money(s.total-retTotal)+'</b></div>':'')+'</div>'+
    '<div class="pwords">فقط '+esc(arWords(s.total-retTotal))+' لا غير</div>'+
    '<div class="psig"><span>توقيع المستلم: ..............................</span><span>عدد الأصناف: '+((s.lines||[]).length)+'</span></div>';
  return meta+'<table><thead><tr><th class="c-no">#</th><th class="c-nm">الصنف</th><th class="c-q">الكمية</th>'+
    '<th class="c-price">السعر</th><th class="c-amt">الإجمالي</th></tr></thead><tbody>'+rows+'</tbody></table>'+tot;
}
function purLine(l){return Math.round((Number(l.cost)||0)*DM.q3(Number(l.qty)||0));}
function purBody(p){
  var rows=(p.lines||[]).map(function(l,i){
    return '<tr><td class="c-no">'+(i+1)+'</td><td class="c-nm">'+esc(l.name)+'</td>'+
      '<td class="c-q">'+esc(fmtQty(l.qty))+unitTxt(l)+'</td><td class="c-price">'+esc(DM.piToInput(l.cost))+'</td>'+
      '<td class="c-amt">'+fmtMoney(purLine(l))+'</td></tr>';
  }).join('');
  var meta='<div class="pmeta"><div>المورد: <b>'+esc(p.supplierName||'—')+'</b></div>'+
    '<div>تاريخ الفاتورة: <b>'+dstr(p.date)+'</b></div></div>';
  var tot='<div class="ptot"><div class="g"><span>الإجمالي</span><b>'+money(p.total)+'</b></div>'+
    (p.paid>0?'<div><span>مدفوع كاش</span><b>'+money(p.paid)+'</b></div>':'')+
    (p.due>0?'<div><span>آجل على المورد</span><b>'+money(p.due)+'</b></div>':'')+'</div>'+
    '<div class="pwords">فقط '+esc(arWords(p.total))+' لا غير</div>';
  return meta+'<table><thead><tr><th class="c-no">#</th><th class="c-nm">الصنف</th><th class="c-q">الكمية</th>'+
    '<th class="c-price">سعر الوحدة</th><th class="c-amt">الإجمالي</th></tr></thead><tbody>'+rows+'</tbody></table>'+tot;
}
function stmtBody(id){
  var c=DM.cust(id);if(!c)return '';
  var b=DM.bal(id), ag=DM.agingInfo(id);
  var ents=DM.entriesOf(id).slice().sort(function(a,z){
    var d=String(a.date||'').localeCompare(String(z.date||''));
    return d!==0?d:((a.createdAt||0)-(z.createdAt||0));
  });
  var run=0;
  var rows=ents.map(function(e){
    var isDebt=e.type==='debt';
    run+=isDebt?e.amount:-e.amount;
    return '<tr><td class="c-d">'+dstr(e.date)+'</td><td class="c-nm">'+esc(e.note||(isDebt?'آجل':'دفعة'))+'</td>'+
      '<td class="c-amt">'+(isDebt?'+':'-')+fmtMoney(e.amount)+'</td><td class="c-run">'+fmtMoney(run)+'</td></tr>';
  }).join('');
  var balLine=b>0?('عليه '+money(b)):(b<0?('دفع زيادة '+money(-b)):'حسابه متسدد');
  return '<div class="pmeta"><div>الزبون: <b>'+esc(c.name)+'</b></div>'+(c.phone?'<div>التليفون: <b dir="ltr">'+esc(c.phone)+'</b></div>':'')+'</div>'+
    '<table><thead><tr><th class="c-d">التاريخ</th><th class="c-nm">البيان</th><th class="c-amt">المبلغ (ج.م)</th><th class="c-run">الرصيد بعد الحركة</th></tr></thead><tbody>'+
    (rows||'<tr><td colspan="4">مفيش حركات</td></tr>')+'</tbody></table>'+
    '<div class="ptot"><div class="g"><span>الرصيد</span><b>'+balLine+'</b></div>'+
    (ag.days!=null?'<div><span>أقدم دين</span><b>'+ag.days+' يوم</b></div>':'')+'</div>';
}
function stockBody(){
  var items=S.items.slice().sort(function(a,z){return String(a.name).localeCompare(String(z.name),'ar');});
  var total=0;
  var rows=items.map(function(it,i){
    var val=Math.round((Number(it.cost)||0)*DM.q3(Number(it.qty)||0));
    total+=val;
    return '<tr><td class="c-no">'+(i+1)+'</td><td class="c-nm">'+esc(it.name)+'</td>'+
      '<td class="c-q">'+esc(fmtQty(it.qty))+'</td><td class="c-price">'+fmtMoney(it.price)+'</td>'+
      '<td class="c-amt">'+fmtMoney(val)+'</td><td class="c-cnt"></td></tr>';
  }).join('');
  return '<div class="pmeta"><div>عدد الأصناف: <b>'+items.length+'</b></div></div>'+
    '<table><thead><tr><th class="c-no">#</th><th class="c-nm">الصنف</th><th class="c-q">الكمية</th>'+
    '<th class="c-price">سعر البيع</th><th class="c-amt">قيمة المخزون</th><th class="c-cnt">العدد الفعلي</th></tr></thead><tbody>'+
    (rows||'<tr><td colspan="6">مفيش أصناف</td></tr>')+'</tbody></table>'+
    '<div class="ptot"><div class="g"><span>إجمالي قيمة المخزون</span><b>'+money(total)+'</b></div></div>';
}
/* الشاشات اللي بتتطبع زي ما هي (تقارير / قائمة دخل / كشف مورد): نسخة من المحتوى من غير أزرار وحقول */
function cloneBody(){
  var app=document.getElementById('app');
  var c=app.cloneNode(true);
  var kill=c.querySelectorAll('button,input,select,textarea,script,.noprint,.seg,.salebar,.banner,.wabtn,#dmPrintBar');
  for(var i=0;i<kill.length;i++)kill[i].parentNode&&kill[i].parentNode.removeChild(kill[i]);
  var tap=c.querySelectorAll('[data-act]');
  for(var j=0;j<tap.length;j++){tap[j].removeAttribute('data-act');tap[j].removeAttribute('role');tap[j].removeAttribute('tabindex');}
  return '<div class="pclone">'+c.innerHTML+'</div>';
}

function docInfo(v){
  var m=MAP[v.name];
  var sub=(document.getElementById('hSub')||{}).textContent||'';
  var no='';
  if(v.name==='saleDetail'||v.name==='saleDone'){var sl=DM.sale(v.id);no='رقم الفاتورة: '+((sl&&sl.no)?DM.invNo('sale',sl.no):shortNo(v.id));}
  else if(v.name==='purDetail'){var pu=DM.purchase(v.id);no='رقم الفاتورة: '+((pu&&pu.no)?DM.invNo('purchase',pu.no):shortNo(v.id));}
  else if(v.name==='supAcc'){var sp=DM.sup(v.id);no=sp?('المورد: '+sp.name):'';}
  else if(v.name==='reports'||v.name==='income'){no=sub;}
  return {title:m.title,no:no};
}

/* بناء الورقة. mode: 'a4' أو 'receipt' */
function build(mode){
  var v=DM.view, m=MAP[v.name];
  if(!m)return null;
  var body='';
  if(v.name==='saleDetail'||v.name==='saleDone'){var s=DM.sale(v.id);if(!s)return null;body=saleBody(s);}
  else if(v.name==='purDetail'){var p=DM.purchase(v.id);if(!p)return null;body=purBody(p);}
  else if(v.name==='statement'){body=stmtBody(v.id);if(!body)return null;}
  else if(v.name==='stock'){body=stockBody();}
  else body=cloneBody();
  var info=docInfo(v);
  var receipt=(mode==='receipt'&&m.receipt);
  var html='<div class="phead"><div class="pshop">'+esc(S.shop||'المحل')+'</div>'+shopContact()+
    '<div class="ptitle">'+esc(info.title)+'</div>'+
    '<div class="pinfo"><span>تاريخ الطباعة: '+dstr(DM.today())+' '+timeOf(Date.now())+'</span>'+(info.no?'<span>'+esc(info.no)+'</span>':'')+'</div></div>'+
    body+
    '<div class="pfoot">'+(v.name==='saleDetail'||v.name==='saleDone'?'شكراً لتعاملكم معانا · ':'')+'اتطبع من دفتر المحل · '+dstr(DM.today())+'</div>';
  return {html:html,receipt:receipt};
}

function cleanup(){
  var o=document.getElementById('dmPrint');if(o&&o.parentNode)o.parentNode.removeChild(o);
  var ps=document.getElementById('dmPageStyle');if(ps&&ps.parentNode)ps.parentNode.removeChild(ps);
}
function run(mode){
  var d=build(mode);
  if(!d){DM.toast('مفيش حاجة تتطبع هنا');return false;}
  cleanup();
  var box=document.createElement('div');
  box.id='dmPrint';
  box.className=d.receipt?'dm-r':'dm-a4';
  box.setAttribute('dir','rtl');
  box.innerHTML=d.html;
  document.body.appendChild(box);
  if(d.receipt){
    var st=document.createElement('style');st.id='dmPageStyle';st.setAttribute('media','print');
    /* كروم مش بيفهم «auto» في مقاس الصفحة، فبنقيس طول الريسيت ونحطه بالمللي */
    var hmm=120;
    try{
      var cs=box.style;cs.display='block';cs.position='absolute';cs.visibility='hidden';cs.width='72mm';cs.fontSize='11px';
      hmm=Math.ceil(box.getBoundingClientRect().height*25.4/96)+18;
      cs.display='';cs.position='';cs.visibility='';cs.width='';cs.fontSize='';
    }catch(e){}
    hmm=Math.max(90,Math.min(1500,hmm));
    st.textContent='@page{size:80mm '+hmm+'mm;margin:3mm}';
    document.head.appendChild(st);
  }
  var done=function(){window.removeEventListener('afterprint',done);cleanup();};
  window.addEventListener('afterprint',done);
  setTimeout(function(){try{window.print();}catch(e){DM.toast('الطباعة مش شغالة على الجهاز ده');cleanup();}},120);
  return true;
}

/* ---------- زرار الطباعة في الشاشات ---------- */
function decorate(){
  var app=document.getElementById('app');
  if(!app)return;
  var v=DM.view, m=MAP[v.name];
  var old=document.getElementById('dmPrintBar');
  if(!m||m.own){if(old&&old.parentNode)old.parentNode.removeChild(old);return;}
  if(old&&old.parentNode===app)return;
  if(!app.firstChild||(app.querySelector('.empty')&&app.children.length===1))return;
  var bar=document.createElement('div');
  bar.id='dmPrintBar';bar.className='noprint';
  bar.innerHTML='<button class="btn grey" id="dmPrintBtn" type="button">🖨️ طباعة</button>'+
    (m.receipt?'<button class="btn grey" id="dmPrintRcpt" type="button">🧾 ريسيت ٨٠ مم</button>':'');
  app.appendChild(bar);
  bar.querySelector('#dmPrintBtn').onclick=function(){run('a4');};
  var r=bar.querySelector('#dmPrintRcpt');
  if(r)r.onclick=function(){run('receipt');};
}
var app0=document.getElementById('app');
if(app0&&window.MutationObserver){
  new MutationObserver(function(){decorate();}).observe(app0,{childList:true});
}
decorate();

window.DM_PRINT={has:function(n){return !!MAP[n];},views:function(){return Object.keys(MAP);},build:build,run:run,decorate:decorate,cleanup:cleanup};
})();
