/* دفتر المحل — شاشات المحاسبة والتحليلات (المرحلة 8+)
   بتستخدم المحرك من window.DM اللي app.js بيعرّضه. */
(function(){
'use strict';
var DM=window.DM;
var S=DM.S;
var acc=DM.acc;
var bal=DM.bal;
var boxBalance=DM.boxBalance;
var boxName=DM.boxName;
var boxPickerHtml=DM.boxPickerHtml;
var defaultBoxId=DM.defaultBoxId;
var dstr=DM.dstr;
var entry=DM.entry;
var esc=DM.esc;
var fmtMoney=DM.fmtMoney;
var fmtQty=DM.fmtQty;
var formBox=DM.formBox;
var go=DM.go;
var isInRange=DM.isInRange;
var monthClosed=DM.monthClosed;
var monthEnd=DM.monthEnd;
var monthLabel=DM.monthLabel;
var monthLockToast=DM.monthLockToast;
var ACC_ADJ=DM.ACC_ADJ;
var ACC_AP=DM.ACC_AP;
var ACC_AR=DM.ACC_AR;
var ACC_CAP=DM.ACC_CAP;
var ACC_CASH=DM.ACC_CASH;
var ACC_COGS=DM.ACC_COGS;
var ACC_INV=DM.ACC_INV;
var ACC_OPEN=DM.ACC_OPEN;
var ACC_OPEX=DM.ACC_OPEX;
var ACC_OTHER=DM.ACC_OTHER;
var ACC_SALES=DM.ACC_SALES;
var ACC_SRET=DM.ACC_SRET;
var CHART=DM.CHART;
var accBalance=DM.accBalance;
var accBalances=DM.accBalances;
var accName=DM.accName;
var applyStockMove=DM.applyStockMove;
var backupFileName=DM.backupFileName;
var balanceSheet=DM.balanceSheet;
var box=DM.box;
var boxAccount=DM.boxAccount;
var buildBackup=DM.buildBackup;
var buildJournal=DM.buildJournal;
var delPurchaseAction=DM.delPurchaseAction;
var delReturnAction=DM.delReturnAction;
var delSpayAction=DM.delSpayAction;
var downloadBackup=DM.downloadBackup;
var getFormBox=DM.getFormBox;
var incomeStatement=DM.incomeStatement;
var invValue=DM.invValue;
var markBackupDone=DM.markBackupDone;
var postBoxOpening=DM.postBoxOpening;
var postJournal=DM.postJournal;
var putBox=DM.putBox;
var putEntry=DM.putEntry;
var putExpense=DM.putExpense;
var putItem=DM.putItem;
var putJournalDoc=DM.putJournalDoc;
var putMeta=DM.putMeta;
var putSale=DM.putSale;
var putStockMove=DM.putStockMove;
var putTransfer=DM.putTransfer;
var render=DM.render;
var ret=DM.ret;
var saveMovement=DM.saveMovement;
var seedChart=DM.seedChart;
var setFormBox=DM.setFormBox;
var stockAfterItemSave=DM.stockAfterItemSave;
var stockSrcAsk=DM.stockSrcAsk;
var storageMode=DM.storageMode;
var trialBalance=DM.trialBalance;
var txRun=DM.txRun;
var unpostRef=DM.unpostRef;
var unpostRefIn=DM.unpostRefIn;

var modal=DM.modal;
var item=DM.item;
var monthStart=DM.monthStart;
var normalizeDigits=DM.normalizeDigits;
var overdueList=DM.overdueList;
var piToInput=DM.piToInput;
var postPurReturnJournal=DM.postPurReturnJournal;
var postPurchaseJournal=DM.postPurchaseJournal;
var postSaleReturnJournal=DM.postSaleReturnJournal;
var postSpayJournal=DM.postSpayJournal;
var purchase=DM.purchase;
var putPurchase=DM.putPurchase;
var putRet=DM.putRet;
var putSpay=DM.putSpay;
var putSupplier=DM.putSupplier;
var q3=DM.q3;
var returnedQtyOfPurchase=DM.returnedQtyOfPurchase;
var returnedQtyOfSale=DM.returnedQtyOfSale;
var sale=DM.sale;
var setLastBox=DM.setLastBox;
var shiftMonth=DM.shiftMonth;
var spay=DM.spay;
var stockApply=DM.stockApply;
var sup=DM.sup;
var supBal=DM.supBal;
var thisMonth=DM.thisMonth;
var toNum=DM.toNum;
var toPiasters=DM.toPiasters;
var toast=DM.toast;
var today=DM.today;
var totalOwed=DM.totalOwed;
var totalSupOwed=DM.totalSupOwed;
var uid=DM.uid;
var view=DM.view;

function render(){DM.render();}
function go(n,i){DM.go(n,i);}
function thisMonth(){return DM.thisMonth();}
function shiftMonth(m,d){return DM.shiftMonth(m,d);}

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
    boxPickerHtml(DM.getFormBox(),'DM.getFormBox()')+
    '<button class="btn" data-act="saveSupPay" data-id="'+esc(id)+'">حفظ الدفعة</button>';
}
function saveSupPay(id){
  var s2=sup(id);if(!s2)return;
  var amt=toPiasters((document.getElementById('spAmt')||{}).value||'');
  if(!(amt>0)){toast('اكتب المبلغ');return;}
  var dt=(document.getElementById('spDate')||{}).value||today();
  if(monthClosed(dt)){monthLockToast();return;}
  var note=String((document.getElementById('spNote')||{}).value||'').trim();
  var x={id:uid(),supplierId:id,supplierName:s2.name,amount:amt,date:dt,boxId:DM.getFormBox()||defaultBoxId(),note:note,createdAt:Date.now()};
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
var formRetMode='credit';
function purNew(){
  purDraft={supplierId:'',date:today(),lines:[],mode:'cash',boxId:defaultBoxId(),note:'',qa:{name:'',cost:'',qty:''}};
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
/* مورد افتراضي للمشتريات النقدية من السوق */
function isCashMarket(id){return id==='cash-market';}
function cashMarketSupplier(){
  var sp=null;
  S.suppliers.forEach(function(x){if(x.id==='cash-market')sp=x;});
  if(!sp){
    sp={id:'cash-market',name:'مشتريات نقدية',phone:'',system:true,createdAt:Date.now()};
    S.suppliers.push(sp);DM.putSupplier(sp);
  }
  return sp;
}
function quickSupView(){
  return '<div class="topcard"><div class="lbl">مورد سريع</div>'+
    '<div class="meta">اكتب الاسم وخلّي الفاتورة مفتوحة</div></div>'+
    '<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>اسم المورد</span><input type="text" id="qsName" placeholder="مثلاً: الجملة"></label>'+
      '<label class="fld"><span>التليفون (اختياري)</span><input type="tel" id="qsPhone" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveQuickSup">حفظ واختياره في الفاتورة</button>'+
    '<button class="btn grey" data-act="cancelQuickSup">رجوع للفاتورة</button>';
}
function saveQuickSup(){
  var n=document.getElementById('qsName');
  var name=(n&&n.value||'').trim();
  if(!name){toast('اكتب اسم المورد');if(n)n.focus();return;}
  var ph=(document.getElementById('qsPhone').value||'').trim();
  var sp={id:uid(),name:name,phone:normalizeDigits(ph),createdAt:Date.now()};
  S.suppliers.push(sp);
  DM.putSupplier(sp);
  if(purDraft)purDraft.supplierId=sp.id;
  toast('المورد اتضاف واتختار');
  go('pur');
}

function purFormView(){
  if(!purDraft)purNew();
  if(!purDraft.supplierId&&S.suppliers.length===1)purDraft.supplierId=S.suppliers[0].id;
  var s2=purDraft.supplierId?sup(purDraft.supplierId):null;
  var html='<div class="card">'+
    '<label class="fld" style="margin-top:0"><span>التاريخ</span><input type="date" id="pDate" value="'+esc(purDraft.date)+'"></label>'+
    '<div class="kv"><span class="k">المورد</span><span class="v">'+(s2?esc(s2.name):'—')+'</span></div>'+
    '</div>';
  html+='<button class="btn '+(s2?'grey':'')+'" data-act="goPickSup">'+(s2?'غيّر المورد':'اختار المورد')+'</button>'+
    '<div class="salebar" style="margin-top:-4px">'+
      '<button class="btn grey" data-act="goQuickSup">+ مورد سريع</button>'+
      '<button class="btn grey" data-act="purCashMarket">شراء كاش من السوق</button>'+
    '</div>'+
    (isCashMarket(purDraft.supplierId)?'<div class="note">«مشتريات نقدية»: فاتورة كاش بالكامل من غير مورد — مفيش آجل معاها.</div>':'');
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">الأصناف</div>';
  if(!purDraft.lines.length){
    html+='<div class="note" style="margin:0 0 8px">اضغط على الصنف تحت عشان تضيفه للفاتورة.</div>';
  }else{
    html+=purDraft.lines.map(function(l,i){
      return '<div style="margin-bottom:10px">'+
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'+
          '<div style="font-weight:800;font-size:13px">'+esc(l.name)+DM.buyInfo(l.itemId)+'</div>'+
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
  var qa=(purDraft.qa||{name:'',cost:'',qty:''});
  html+='<div class="card"><div style="font-size:13.5px;font-weight:900;margin-bottom:6px">الصنف مش موجود؟ ضيفه من هنا</div>'+
    '<label class="fld" style="margin-top:0"><span>اسم الصنف</span><input type="text" id="qaName" autocomplete="off" value="'+esc(qa.name||'')+'" placeholder="مثال: كوباية سيراميك"></label>'+
    '<div style="display:flex;gap:8px">'+
      '<label class="fld" style="flex:1;margin-top:0"><span>سعر الشراء (جنيه)</span><input type="text" id="qaCost" inputmode="decimal" dir="ltr" style="text-align:right" value="'+esc(qa.cost||'')+'" placeholder="0"></label>'+
      '<label class="fld" style="flex:1;margin-top:0"><span>الكمية</span><input type="text" id="qaQty" inputmode="decimal" dir="ltr" style="text-align:right" value="'+esc(qa.qty||'')+'" placeholder="0"></label>'+
    '</div>'+
    '<button class="btn grey" data-act="purQuickAdd">أضف الصنف للفاتورة</button>'+
    '<div class="note">لو الاسم موجود عندك في المخزن بنستخدمه هو ونضيفه للفاتورة بدل ما نعمل صنف مكرر. الصنف الجديد بيتسجل في المخزن على طول، والكمية بتدخل المخزن لما تحفظ الفاتورة.</div>'+
  '</div>';
  var tot=purTotal();
  html+='<div class="card"><div class="kv"><span class="k">إجمالي الفاتورة</span><span class="v">'+fmtMoney(tot)+' ج.م</span></div></div>';
  if(isCashMarket(purDraft.supplierId)){
    html+='<div class="card"><div class="kv"><span class="k">الدفع</span><span class="v">كاش بالكامل (مفيش آجل)</span></div></div>';
  }else{
    html+='<div class="seg"><button data-act="purMode" data-id="cash" class="'+(purDraft.mode==='cash'?'on':'')+'">كاش</button>'+
      '<button data-act="purMode" data-id="credit" class="'+(purDraft.mode==='credit'?'on':'')+'">آجل</button></div>';
  }
  if(purDraft.mode==='cash')html+=boxPickerHtml(DM.getFormBox(),'DM.getFormBox()');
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
/* إضافة صنف من جوه فاتورة الشراء: لو الاسم موجود في المخزن بنستخدمه هو (مفيش صنف مكرر)،
   ولو مش موجود بنعمله صنف جديد بكمية صفر. الكمية بتدخل المخزن لما الفاتورة تتحفظ زي أي سطر —
   عشان الكمية متتحسبش مرتين. */
function purQuickAdd(){
  if(!purDraft)purNew();
  purSyncInputs();
  var nEl=document.getElementById('qaName'),cEl=document.getElementById('qaCost'),qEl=document.getElementById('qaQty');
  var name=normalizeDigits(String((nEl&&nEl.value)||'')).trim();
  var cost=Math.max(0,toPiasters(String((cEl&&cEl.value)||'')));
  var qty=q3(Math.max(0,toNum(String((qEl&&qEl.value)||''))));
  if(!name){toast('اكتب اسم الصنف');if(nEl)nEl.focus();return;}
  if(!(qty>0)){toast('اكتب الكمية اللي في الفاتورة');if(qEl)qEl.focus();return;}
  if(!(cost>0)){toast('اكتب سعر الشراء');if(cEl)cEl.focus();return;}
  var key=name.toLowerCase();
  var found=null;
  for(var i=0;i<S.items.length;i++){
    if(String(S.items[i].name||'').trim().toLowerCase()===key){found=S.items[i];break;}
  }
  var it=found;
  if(!it){
    it={id:uid(),name:name,qty:0,price:cost,cost:cost,minQty:0,img:'',createdAt:Date.now(),updatedAt:Date.now()};
    S.items.push(it);
    putItem(it);
  }
  var line=null;
  for(var j=0;j<purDraft.lines.length;j++){if(purDraft.lines[j].itemId===it.id){line=purDraft.lines[j];break;}}
  if(line){line.qty=q3(Number(line.qty)+qty);line.cost=cost;}
  else purDraft.lines.push({itemId:it.id,name:it.name,qty:qty,cost:cost,unit:it.unit||''});
  purDraft.qa={name:'',cost:'',qty:''};
  toast(found?'الصنف موجود في المخزن — اتضاف للفاتورة':'الصنف اتضاف للمخزن وللفاتورة');
  render();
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
  if(isCashMarket(purDraft.supplierId))purDraft.mode='cash';
  var paid=purDraft.mode==='cash'?total:0;
  var p={id:uid(),no:DM.nextInvNo('purchase'),date:purDraft.date,supplierId:purDraft.supplierId,supplierName:s2?s2.name:'',
    lines:lines.map(function(l){return {itemId:l.itemId,name:l.name,qty:q3(l.qty),cost:Math.round(l.cost),unit:l.unit||''};}),
    total:total,paid:paid,due:total-paid,boxId:(purDraft.mode==='cash'?(DM.getFormBox()||defaultBoxId()):''),
    createdAt:Date.now()};
  /* متوسط التكلفة المرجّح: (كمية قديمة × تكلفة قديمة + كمية جديدة × سعر الشراء) ÷ المجموع.
     لو الكمية القديمة صفر أو سالبة، التكلفة الجديدة = سعر الشراء. */
  var qtyUp=[],invAdd=0;
  p.lines.forEach(function(l){
    var it=DM.item(l.itemId);
    if(!it)return;
    var oq=q3(Number(it.qty)||0), oc=Math.round(Number(it.cost)||0);
    var nq=q3(l.qty), nc=Math.round(l.cost);
    var newCost=(oq>0?Math.round((oq*oc+nq*nc)/(oq+nq)):nc);
    invAdd+=Math.round((oq+nq)*newCost)-Math.round(oq*oc);
    qtyUp.push({itemId:l.itemId,delta:nq,cost:newCost});
  });
  /* 1200 بيتحرك بالفرق الحقيقي في قيمة المخزون بعد تقريب متوسط التكلفة،
     وكسر القروش بيتقيد في 5030 فروق تكلفة عشان 1200 = مجموع الكمية × التكلفة بالقرش. */
  var jl=[{acc:DM.ACC_INV,debit:invAdd}];
  if(p.paid>0)jl.push({acc:DM.boxAccount(p.boxId||defaultBoxId()),credit:p.paid});
  if(p.due>0)jl.push({acc:DM.ACC_AP,credit:p.due});
  var cdiff=p.total-invAdd;
  if(cdiff>0)jl.push({acc:DM.ACC_DIFF,debit:cdiff,src:'round'});
  else if(cdiff<0)jl.push({acc:DM.ACC_DIFF,credit:-cdiff,src:'round'});
  p.jl=jl.map(function(l){return {acc:l.acc,debit:Math.round(l.debit||0),credit:Math.round(l.credit||0)};});
  DM.saveMovement({stores:['purchases','meta'],records:[{store:'purchases',obj:p},{store:'meta',obj:{k:DM.INV_KEY.purchase,v:p.no}}],itemQty:qtyUp,
    refType:'purchase',refId:p.id,date:p.date,memo:'فاتورة شراء'+(p.supplierName?' — '+p.supplierName:''),
    lines:jl,memory:function(){S.purchases.push(p);S.meta[DM.INV_KEY.purchase]=p.no;}
  }).then(function(){
    if(p.boxId)setLastBox(p.boxId);
    purDraft=null;
    toast('فاتورة الشراء اتسجلت');
    go('purDetail',p.id);
  }).catch(function(e){
    if(window.console)console.error('purchase',e);
    toast('الفاتورة ما اتسجلتش — '+e.message);
  });
}
function purDetailView(id){
  var p=purchase(id);
  if(!p)return '<div class="empty">الفاتورة مش موجودة</div>';
  var rets=S.returns.filter(function(r){return r.kind==='purchase'&&r.purchaseId===id;});
  var html='<div class="card">'+
    (p.no?'<div class="kv"><span class="k">رقم الفاتورة</span><span class="v" dir="ltr">'+DM.invNo('purchase',p.no)+'</span></div>':'')+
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
      '<div style="font-weight:800;font-size:13px">'+esc(l.name)+DM.buyInfo(l.itemId)+'</div>'+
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
    (formRetMode==='cash'?boxPickerHtml(DM.getFormBox(),'DM.getFormBox()'):'')+
    '<button class="btn" data-act="savePurRet" data-id="'+esc(purId)+'">حفظ المرتجع</button>'+
    '<div class="note">المرتجع بينقص المخزون، وبيقلل اللي عليك للمورد (أو بيرجّع كاش للخزنة).</div>';
}
function savePurRet(purId){
  var p=purchase(purId);if(!p)return;
  var lines=[],total=0,short=[];
  (p.lines||[]).forEach(function(l,i){
    var el=document.getElementById('rQty'+i);
    var q=q3(Math.max(0,toNum(el?el.value:0)));
    if(!(q>0))return;
    var left=q3(q3(l.qty)-returnedQtyOfPurchase(purId,l.itemId));
    if(q>left){toast('الكمية الراجعة أكبر من المتبقي في '+l.name);return;}
    lines.push({itemId:l.itemId,name:l.name,qty:q,cost:Math.round(l.cost),unit:l.unit||''});
    total+=Math.round(l.cost*q);
    var it=DM.item(l.itemId);
    var have=it?(Number(it.qty)||0):0;
    if(q>have)short.push({name:l.name,want:q,have:have});
  });
  if(!lines.length){toast('اكتب الكمية الراجعة');return;}
  if(short.length){
    modal('الكمية الراجعة أكبر من المتاح',
      short.map(function(x){return esc(x.name)+': راجع '+fmtQty(x.want)+' والمتاح '+fmtQty(x.have);}).join('<br>')+
      '<br><br>لو كمّلت، المخزن هيبقى بالسالب للصنف ده لحد ما تظبطه.',
      [{label:'كمّل برضه',fn:function(){doSavePurRet(p,lines,total);}},
       {label:'رجوع',style:'ghost',fn:function(){}}]);
    return;
  }
  doSavePurRet(p,lines,total);
}
function doSavePurRet(p,lines,total){
  if(monthClosed(today())){monthLockToast();return;}
  var r={id:uid(),kind:'purchase',date:today(),purchaseId:p.id,supplierId:p.supplierId,supplierName:p.supplierName,
    lines:lines,total:total,refund:formRetMode||'credit',boxId:(formRetMode==='cash'?(DM.getFormBox()||defaultBoxId()):''),createdAt:Date.now()};
  var jl=DM.purReturnLines(r);
  DM.saveMovement({stores:['returns'],records:[{store:'returns',obj:r}],
    itemQty:lines.map(function(l){return {itemId:l.itemId,delta:-q3(l.qty)};}),
    refType:'return',refId:r.id,date:r.date,memo:'مرتجع مشتريات'+(r.supplierName?' — '+r.supplierName:''),
    lines:jl,memory:function(){S.returns.push(r);}
  }).then(function(){
    toast('المرتجع اتسجل');
    go('purDetail',p.id);
  }).catch(function(e){
    if(window.console)console.error('purret',e);
    toast('المرتجع ما اتسجلش — '+e.message);
  });
}
function sretFormView(saleId){
  var sl=sale(saleId);
  if(!sl)return '<div class="empty">البيعة مش موجودة</div>';
  var rows=(sl.lines||[]).map(function(l,i){
    var back=returnedQtyOfSale(saleId,l.itemId);
    var left=q3(q3(l.qty)-back);
    return '<div style="margin-bottom:12px">'+
      '<div style="font-weight:800;font-size:13px">'+esc(l.name)+DM.buyInfo(l.itemId)+'</div>'+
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
    (formRetMode==='cash'?boxPickerHtml(DM.getFormBox(),'DM.getFormBox()'):'')+
    '<button class="btn" data-act="saveSaleRet" data-id="'+esc(saleId)+'">حفظ المرتجع</button>'+
    '<div class="note">الصنف بيرجع للمخزون، والإيراد بيقل (بيظهر في قائمة الدخل كتخفيض مبيعات مش كبيع)، وحساب الزبون أو الخزنة بيتظبط.</div>';
}
function saveSaleRet(saleId){
  var sl=sale(saleId);if(!sl)return;
  var lines=[],total=0;
  (sl.lines||[]).forEach(function(l,i){
    var el=document.getElementById('sqQty'+i);
    var q=q3(Math.max(0,toNum(el?el.value:0)));
    if(!(q>0))return;
    var left=q3(q3(l.qty)-returnedQtyOfSale(saleId,l.itemId));
    if(q>left){toast('الكمية الراجعة أكبر من المتبقي في '+l.name);return;}
    lines.push({itemId:l.itemId,name:l.name,qty:q,price:Math.round(l.price),cost:Math.round(Number(l.cost)||0),unit:l.unit||''});
    total+=Math.round(l.price*q);
  });
  if(!lines.length){toast('اكتب الكمية الراجعة');return;}
  if(formRetMode!=='cash'&&!sl.customerId){formRetMode='cash';}
  doSaveSaleRet(sl,lines,total);
}
/* المرتجع مش بيغيّر تكلفة الصنف — بيرجّعه للمخزن بنفس تكلفة البيعة */
function doSaveSaleRet(sl,lines,total){
  if(monthClosed(today())){monthLockToast();return;}
  var saleId=sl.id;
  var r={id:uid(),kind:'sale',date:today(),saleId:saleId,customerId:sl.customerId||'',customerName:sl.customerName||'',
    lines:lines,total:total,refund:formRetMode||'credit',boxId:(formRetMode==='cash'?(DM.getFormBox()||defaultBoxId()):''),createdAt:Date.now()};
  var jl=DM.saleReturnLines(r);
  /* مرتجع على حساب الزبون: بينزل من رصيده كتخفيض (مش دفعة كاش) */
  var e2=null;
  if(r.refund!=='cash'&&r.customerId){
    e2={id:uid(),customerId:r.customerId,type:'return',amount:r.total,date:r.date,note:'مرتجع مبيعات',saleId:saleId,createdAt:Date.now(),updatedAt:Date.now()};
  }
  var recs=[{store:'returns',obj:r}];
  if(e2)recs.push({store:'entries',obj:e2});
  DM.saveMovement({stores:['returns','entries'],records:recs,
    itemQty:lines.map(function(l){return {itemId:l.itemId,delta:q3(l.qty)};}),
    refType:'return',refId:r.id,date:r.date,memo:'مرتجع مبيعات'+(r.customerName?' — '+r.customerName:''),
    lines:jl,memory:function(){S.returns.push(r);if(e2){S.entries.push(e2);DM.rebuildIndex();}}
  }).then(function(){
    toast('المرتجع اتسجل');
    go('saleDetail',saleId);
  }).catch(function(e){
    if(window.console)console.error('saleret',e);
    toast('المرتجع ما اتسجلش — '+e.message);
  });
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
/* آخر تاريخ بيع لكل صنف — بيتحسب مرة واحدة بالمبيعات، مش مرة لكل صنف */
var lastSaleCache=null,lastSaleSig=-1;
function lastSaleMap(){
  if(lastSaleCache&&lastSaleSig===S.sales.length)return lastSaleCache;
  var m={};
  for(var i=0;i<S.sales.length;i++){
    var sl=S.sales[i],ls=sl.lines||[];
    for(var k=0;k<ls.length;k++){
      var key=ls[k].itemId||ls[k].name;
      if(!m[key]||String(sl.date)>m[key])m[key]=String(sl.date);
    }
  }
  lastSaleCache=m;lastSaleSig=S.sales.length;
  return m;
}
function lastSaleOfItem(itemId){
  var m=lastSaleMap();
  return m[itemId]||'';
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



/* ===== فحص الأرصدة: كل خزنة = حسابها، المخزون = 1200، الزباين = 1100، الموردين = 2000 ===== */
function accCheckView(){
  var rows=DM.accCheckRows();
  var bad=rows.filter(function(r){return Math.round(r.got)!==Math.round(r.expect);});
  var html='<div class="topcard"><div class="lbl">فحص الأرصدة</div>'+
    '<div class="big" style="font-size:19px">'+(bad.length?('فيه '+bad.length+' فرق '+DM.ICO_WARN):('كله متطابق '+DM.ICO_OK))+'</div>'+
    '<div class="meta">كل خزنة = حساب نقديتها · المخزون = 1200 · الزباين = 1100 · الموردين = 2000</div></div>';
  html+='<div class="card">'+rows.map(function(r){
    var d=Math.round(r.got)-Math.round(r.expect);
    return '<div class="kv"><span class="k">'+esc(r.name)+
      '<div style="font-size:11px;color:#6b7280">'+esc(r.src)+'</div></span>'+
      '<span class="v" style="color:'+(d?'#b91c1c':'#166534')+'">'+fmtMoney(r.expect)+' ج.م'+
      (d?('<div style="font-size:11px">فرق '+fmtMoney(d)+'</div>'):'')+'</span></div>';
  }).join('')+'</div>';
  var d5030=Math.round(DM.accBalance(DM.ACC_DIFF));
  var invNow=Math.round(DM.invValue());
  var pct=invNow>0?(Math.abs(d5030)/invNow)*100:0;
  var hot=invNow>0&&pct>0.5;
  html+='<div class="card"><div class="kv"><span class="k">فروق تكلفة وتقريب (5030)'+
    '<div style="font-size:11px;color:#6b7280">الفرق بين سعر الشراء ومتوسط التكلفة + كسور القروش</div></span>'+
    '<span class="v">'+fmtMoney(d5030)+' ج.م</span></div>'+
    '<div class="kv"><span class="k">نسبتها من قيمة المخزون</span><span class="v">'+
    (invNow>0?((Math.round(pct*100)/100)+'%'):'—')+'</span></div>'+
    (hot?'<div class="note" style="background:#fef3c7;border:1px solid #f59e0b;color:#92400e;margin:8px 0 0">'+
      'تنبيه: فروق التكلفة والتقريب عدّت 0.5% من قيمة المخزون. راجع أسعار الشراء ومتوسط التكلفة.'+'</div>':'')+
    '</div>';
  var tb=DM.trialBalance();
  html+='<div class="card"><div class="kv"><span class="k">ميزان المراجعة</span><span class="v">'+
    (tb.balanced?'قافل':'فيه فرق')+'</span></div>'+
    '<div class="kv"><span class="k">مدين / دائن</span><span class="v" dir="ltr">'+
    fmtMoney(tb.debit)+' / '+fmtMoney(tb.credit)+'</span></div></div>';
  html+='<button class="btn" data-act="regenAsk">أعد توليد القيود</button>';
  html+='<div class="note">إعادة التوليد بتاخد نسخة احتياطية الأول، وبعدها بتمسح القيود اللي التطبيق ولّدها من الحركات وتعيدها من جديد. القيود اليدوية والأرصدة الافتتاحية مش بتتمس.</div>';
  return html;
}

/* ============================================================
   شاشات العمليات: إذن إضافة / إذن صرف / جرد / اختيار فاتورة / تحصيل
   كل فورم بيقيد قيده في نفس معاملة IndexedDB زي باقي الحركات.
   ============================================================ */
var stkIn={itemId:null,q:'',qty:'',cost:'',src:'cash',boxId:'',supplierId:''};
var stkOut={itemId:null,q:'',qty:'',reason:'damage'};
var cntState={q:'',vals:{}};
var retPickState={mode:'sale',q:''};
var colState={q:''};
var OUT_REASONS=[{k:'damage',label:'تالف / بايظ'},{k:'personal',label:'استهلاك شخصي'},{k:'sample',label:'عينة'}];

function outReasonLabel(k){
  var r=null;OUT_REASONS.forEach(function(x){if(x.k===k)r=x.label;});
  return r||'تالف / بايظ';
}
function opsItemFilter(q){
  q=normalizeDigits(String(q||'')).trim().toLowerCase();
  var list=S.items.slice();
  if(q)list=list.filter(function(it){return String(it.name||'').toLowerCase().indexOf(q)>-1;});
  return list.sort(function(a,b){return String(a.name).localeCompare(String(b.name),'ar');});
}
function opsItemRows(kind,q){
  var list=opsItemFilter(q).slice(0,40);
  if(!list.length)return '<div class="empty">مفيش صنف بالاسم ده</div>';
  return list.map(function(it){
    return '<div class="row tap" role="button" tabindex="0" data-act="'+(kind==='in'?'oiPick':'ooPick')+'" data-id="'+esc(it.id)+'">'+
      '<div class="info"><div class="nm">'+esc(it.name)+'</div>'+
      '<div class="cd">في المخزن '+fmtQty(it.qty)+' · التكلفة '+piToInput(it.cost)+' ج.م</div></div></div>';
  }).join('');
}
/* ---------- إذن إضافة ---------- */
function stockInView(){
  if(!stkIn.boxId)stkIn.boxId=getFormBox()||defaultBoxId();
  var it=stkIn.itemId?item(stkIn.itemId):null;
  var html='<div class="topcard"><div class="lbl">إذن إضافة</div><div class="meta">بضاعة داخلة المخزن، والقيد بيتعمل على طول</div></div>';
  html+='<div class="card">'+
    '<label class="fld" style="margin-top:0"><span>دوّر على الصنف</span><input type="text" id="oiq" value="'+esc(stkIn.q)+'" placeholder="اسم الصنف" autocomplete="off"></label>'+
    (it?('<div class="kv"><span class="k">الصنف المختار</span><span class="v">'+esc(it.name)+'</span></div>'):'')+
    '</div>';
  html+='<div class="card" id="oiList">'+opsItemRows('in',stkIn.q)+'</div>';
  if(it){
    var costVal=(stkIn.cost!==''?stkIn.cost:piToInput(it.cost));
    html+='<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>الكمية الداخلة</span><input type="text" id="oiQty" inputmode="decimal" dir="ltr" style="text-align:right" value="'+esc(stkIn.qty)+'" placeholder="0"></label>'+
      '<label class="fld"><span>سعر التكلفة للوحدة (جنيه)</span><input type="text" id="oiCost" inputmode="decimal" dir="ltr" style="text-align:right" value="'+esc(costVal)+'" placeholder="0"></label>'+
      '</div>';
    html+='<div class="card"><div style="font-size:13px;font-weight:900;margin-bottom:6px">الفلوس جاية منين؟</div>'+
      '<div class="seg">'+
        '<button data-act="oiSrc" data-id="cash" class="'+(stkIn.src==='cash'?'on':'')+'">من الخزنة</button>'+
        '<button data-act="oiSrc" data-id="capital" class="'+(stkIn.src==='capital'?'on':'')+'">رأس مال</button>'+
        (S.suppliers.length?'<button data-act="oiSrc" data-id="supplier" class="'+(stkIn.src==='supplier'?'on':'')+'">على حساب مورد</button>':'')+
      '</div>'+
      (stkIn.src==='cash'?boxPickerHtml(stkIn.boxId,'DM.getFormBox()'):'')+
      (stkIn.src==='supplier'?('<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">'+S.suppliers.map(function(sp){
          return '<button class="chip '+(stkIn.supplierId===sp.id?'ok':'')+'" data-act="oiSup" data-id="'+esc(sp.id)+'">'+esc(sp.name)+'</button>';
        }).join('')+'</div>'):'')+
      '</div>';
    html+='<button class="btn" data-act="saveStockIn">حفظ إذن الإضافة</button>'+
      '<div class="note">المخزون (1200) بيزيد بقيمة الكمية × التكلفة، والخزنة أو المورد أو رأس المال بيتقيدوا دائن. وتكلفة الصنف بتتحدث بمتوسط مرجّح زي فاتورة الشراء.</div>';
  }
  return html;
}
function saveStockIn(){
  var it=stkIn.itemId?item(stkIn.itemId):null;
  if(!it){toast('اختار الصنف الأول');return;}
  var qEl=document.getElementById('oiQty'),cEl=document.getElementById('oiCost');
  var q=q3(Math.max(0,toNum(qEl?qEl.value:0)));
  var cost=toPiasters(cEl?cEl.value:'');
  if(!(q>0)){toast('اكتب الكمية');if(qEl)qEl.focus();return;}
  if(!(cost>0)){toast('اكتب سعر التكلفة');if(cEl)cEl.focus();return;}
  if(stkIn.src==='supplier'&&!stkIn.supplierId){toast('اختار المورد');return;}
  var boxId=stkIn.src==='cash'?(getFormBox()||defaultBoxId()):'';
  var mv={id:uid(),date:today(),itemId:it.id,name:it.name,qty:q,cost:cost,dir:'in',src:stkIn.src,
    boxId:boxId,supplierId:stkIn.src==='supplier'?stkIn.supplierId:'',note:''};
  var val=Math.round(q*cost);
  var oldQty=q3(Number(it.qty)||0),oldCost=Math.round(Number(it.cost)||0);
  var newCost=(oldQty>0)?Math.round((oldQty*oldCost+q*cost)/(oldQty+q)):cost;
  /* قيمة المخزون بتزيد بالفرق الحقيقي بعد تقريب متوسط التكلفة، وأي كسر قروش بيتقيد في 5030
     عشان شرط «1200 = مجموع الكمية × التكلفة» يفضل صح بالقرش. */
  var invAdd=Math.round((oldQty+q)*newCost)-Math.round(oldQty*oldCost);
  var creditAcc=stkIn.src==='supplier'?ACC_AP:(stkIn.src==='capital'?ACC_CAP:boxAccount(boxId));
  var lines=[{acc:ACC_INV,debit:invAdd},{acc:creditAcc,credit:val}];
  var cdiff=val-invAdd;
  if(cdiff>0)lines.push({acc:DM.ACC_DIFF,debit:cdiff,src:'round'});
  else if(cdiff<0)lines.push({acc:DM.ACC_DIFF,credit:-cdiff,src:'round'});
  var pur=null;
  if(stkIn.src==='supplier'){
    var sp=sup(stkIn.supplierId);
    pur={id:'sm-'+mv.id,no:DM.nextInvNo('purchase'),kind:'stockin',date:mv.date,supplierId:stkIn.supplierId,supplierName:sp?sp.name:'',
      lines:[{itemId:it.id,name:it.name,qty:q,cost:cost}],total:val,paid:0,due:val,boxId:'',createdAt:Date.now()};
  }
  var stores=['stockmoves'];
  if(pur){stores.push('purchases');stores.push('meta');}
  saveMovement({stores:stores,records:(pur?[{store:'purchases',obj:pur},{store:'meta',obj:{k:DM.INV_KEY.purchase,v:pur.no}}]:[]).concat([{store:'stockmoves',obj:mv}]),
    itemQty:[{itemId:it.id,delta:q,cost:newCost}],
    refType:'stock',refId:mv.id,date:mv.date,memo:'إذن إضافة — '+it.name,lines:lines,
    memory:function(){S.stockmoves.push(mv);if(pur){S.purchases.push(pur);S.meta[DM.INV_KEY.purchase]=pur.no;}}
  }).then(function(){
    toast('إذن الإضافة اتسجل');
    stkIn={itemId:null,q:'',qty:'',cost:'',src:'cash',boxId:'',supplierId:''};
    go('ops');
  }).catch(function(e){
    if(window.console)console.error('stockin',e);
    toast('ما اتسجلش — '+e.message);
  });
}
/* ---------- إذن صرف / تالف ---------- */
function stockOutView(){
  var it=stkOut.itemId?item(stkOut.itemId):null;
  var html='<div class="topcard"><div class="lbl">إذن صرف / تالف</div><div class="meta">بضاعة خارجة من غير بيع — بتتقيد على 5020</div></div>';
  html+='<div class="card">'+
    '<label class="fld" style="margin-top:0"><span>دوّر على الصنف</span><input type="text" id="ooq" value="'+esc(stkOut.q)+'" placeholder="اسم الصنف" autocomplete="off"></label>'+
    (it?('<div class="kv"><span class="k">الصنف المختار</span><span class="v">'+esc(it.name)+'</span></div>'):'')+
    '</div>';
  html+='<div class="card" id="ooList">'+opsItemRows('out',stkOut.q)+'</div>';
  if(it){
    html+='<div class="card">'+
      '<label class="fld" style="margin-top:0"><span>الكمية الخارجة</span><input type="text" id="ooQty" inputmode="decimal" dir="ltr" style="text-align:right" value="'+esc(stkOut.qty)+'" placeholder="0"></label>'+
      '<div class="kv"><span class="k">المتاح في المخزن</span><span class="v">'+fmtQty(it.qty)+'</span></div>'+
      '<div class="kv"><span class="k">التكلفة</span><span class="v">'+piToInput(it.cost)+' ج.م للوحدة</span></div>'+
      '</div>';
    html+='<div class="card"><div style="font-size:13px;font-weight:900;margin-bottom:6px">السبب</div>'+
      '<div class="seg">'+OUT_REASONS.map(function(r){
        return '<button data-act="ooReason" data-id="'+r.k+'" class="'+(stkOut.reason===r.k?'on':'')+'">'+r.label+'</button>';
      }).join('')+'</div></div>';
    html+='<button class="btn" data-act="saveStockOut">حفظ إذن الصرف</button>'+
      '<div class="note">بينقص المخزون بقيمته، وبيتقيد: 5020 تسوية جرد / تالف مدين — المخزون (1200) دائن.</div>';
  }
  return html;
}
function saveStockOut(){
  var it=stkOut.itemId?item(stkOut.itemId):null;
  if(!it){toast('اختار الصنف الأول');return;}
  var qEl=document.getElementById('ooQty');
  var q=q3(Math.max(0,toNum(qEl?qEl.value:0)));
  if(!(q>0)){toast('اكتب الكمية');if(qEl)qEl.focus();return;}
  var reason=outReasonLabel(stkOut.reason);
  var mv={id:uid(),date:today(),itemId:it.id,name:it.name,qty:q,cost:Math.round(Number(it.cost)||0),
    dir:'out',src:'damage',boxId:'',supplierId:'',note:reason};
  var done=function(){
    applyStockMove(mv).then(function(){
      toast('إذن الصرف اتسجل — '+reason);
      stkOut={itemId:null,q:'',qty:'',reason:'damage'};
      go('ops');
    }).catch(function(e){
      if(window.console)console.error('stockout',e);
      toast('ما اتسجلش — '+e.message);
    });
  };
  var have=q3(Number(it.qty)||0);
  if(q>have){
    modal('الكمية أكبر من المتاح','رايح تصرف '+fmtQty(q)+' والمتاح '+fmtQty(have)+'.<br>لو كمّلت، المخزن هيبقى بالسالب للصنف ده.',
      [{label:'كمّل برضه',fn:done},{label:'رجوع',style:'ghost',fn:function(){}}]);
    return;
  }
  done();
}
/* ---------- جرد ---------- */
function countRows(q){
  var list=opsItemFilter(q);
  if(!list.length)return '<div class="empty">مفيش صنف بالاسم ده</div>';
  return list.map(function(it){
    var v=cntState.vals[it.id];
    return '<div style="margin-bottom:12px">'+
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">'+
        '<div style="font-weight:800;font-size:13px">'+esc(it.name)+'</div>'+
        '<div style="font-size:11.5px;color:#6b7280">دفتر '+fmtQty(it.qty)+'</div>'+
      '</div>'+
      '<input id="cj'+esc(it.id)+'" inputmode="decimal" dir="ltr" style="text-align:right;width:100%;margin-top:4px" placeholder="الكمية الفعلية" value="'+esc(v===undefined?'':v)+'">'+
      '</div>';
  }).join('');
}
function countSheetView(){
  var html='<div class="topcard"><div class="lbl">جرد المخزن</div><div class="meta">اكتب الكمية اللي عدّيتها، والقيد بيتعمل على الفرق بس</div></div>';
  html+='<div class="card"><label class="fld" style="margin-top:0"><span>دوّر على صنف</span><input type="text" id="ojq" value="'+esc(cntState.q)+'" placeholder="اسم الصنف" autocomplete="off"></label></div>';
  html+='<div class="card" id="ojList">'+countRows(cntState.q)+'</div>';
  html+='<button class="btn" data-act="saveCount">حفظ الجرد</button>';
  html+='<div class="note">الأصناف اللي مالهاش فرق مش هيتعملها أي قيد. الفرق الزيادة بيتقيد على 1200 مدين / 5020 دائن، والنقص بالعكس.</div>';
  return html;
}
function saveCount(){
  var date=today(),cid=uid(),diffs=[],lines=[],deltas=[],moves=[];
  S.items.forEach(function(it){
    var el=document.getElementById('cj'+it.id);
    var raw=el?String(el.value||'').trim():(cntState.vals[it.id]===undefined?'':String(cntState.vals[it.id]));
    if(raw==='')return;
    var actual=q3(Math.max(0,toNum(raw)));
    var book=q3(Number(it.qty)||0);
    var d=q3(actual-book);
    if(d===0)return;
    var val=Math.round(Math.abs(d)*(Number(it.cost)||0));
    if(!val)return;
    diffs.push({itemId:it.id,name:it.name,book:book,actual:actual,diff:d,val:val});
    deltas.push({itemId:it.id,delta:d});
    moves.push({id:uid(),date:date,itemId:it.id,name:it.name,qty:Math.abs(d),cost:Math.round(Number(it.cost)||0),
      dir:d>0?'in':'out',src:'adjust',boxId:'',supplierId:'',note:'جرد'});
    if(d>0){lines.push({acc:ACC_INV,debit:val});lines.push({acc:ACC_ADJ,credit:val});}
    else{lines.push({acc:ACC_ADJ,debit:val});lines.push({acc:ACC_INV,credit:val});}
  });
  if(!diffs.length){toast('مفيش فروق — مفيش قيد');return;}
  saveMovement({stores:['stockmoves'],records:moves.map(function(m){return {store:'stockmoves',obj:m};}),
    itemQty:deltas,refType:'stockcount',refId:cid,date:date,
    memo:'تسوية جرد — '+diffs.length+' صنف',lines:lines,
    memory:function(){moves.forEach(function(m){S.stockmoves.push(m);});}
  }).then(function(){
    toast('الجرد اتسجل — '+diffs.length+' صنف اتعملهم قيد');
    cntState={q:'',vals:{}};
    go('ops');
  }).catch(function(e){
    if(window.console)console.error('count',e);
    toast('الجرد ما اتسجلش — '+e.message);
  });
}
/* ---------- اختيار فاتورة للمرتجع ---------- */
function retPickRows(q){
  var qq=normalizeDigits(String(q||'')).trim().toLowerCase();
  var rows=[];
  if(retPickState.mode==='sale'){
    var list=S.sales.slice().sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0);});
    if(qq)list=list.filter(function(s){
      var t=(String(s.customerName||'بيع كاش')+' '+dstr(s.date)+' '+fmtMoney(s.total)+' '+String(s.id||'')).toLowerCase();
      return t.indexOf(qq)>-1;
    });
    rows=list.slice(0,40).map(function(s){
      return '<div class="row tap" role="button" tabindex="0" data-act="retPickGo" data-id="'+esc(s.id)+'">'+
        '<div class="info"><div class="nm">'+esc(s.customerName||'بيع كاش')+'</div>'+
        '<div class="cd">'+dstr(s.date)+' · '+(s.lines?s.lines.length:0)+' صنف</div></div>'+
        '<div class="badge b-ok">'+fmtMoney(s.total)+' ج.م</div></div>';
    }).join('');
  }else{
    var plist=S.purchases.slice().sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0);});
    if(qq)plist=plist.filter(function(p){
      var t=(String(p.supplierName||'')+' '+dstr(p.date)+' '+fmtMoney(p.total)+' '+String(p.id||'')).toLowerCase();
      return t.indexOf(qq)>-1;
    });
    rows=plist.slice(0,40).map(function(p){
      return '<div class="row tap" role="button" tabindex="0" data-act="retPickGo" data-id="'+esc(p.id)+'">'+
        '<div class="info"><div class="nm">'+esc(p.supplierName||'فاتورة شراء')+'</div>'+
        '<div class="cd">'+dstr(p.date)+' · '+(p.lines?p.lines.length:0)+' صنف</div></div>'+
        '<div class="badge b-ok">'+fmtMoney(p.total)+' ج.م</div></div>';
    }).join('');
  }
  return rows||'<div class="empty">مفيش فواتير بالبحث ده</div>';
}
function retPickView(){
  var isSale=retPickState.mode==='sale';
  var html='<div class="topcard"><div class="lbl">'+(isSale?'مرتجع بيع':'مرتجع شراء')+'</div>'+
    '<div class="meta">اختار الفاتورة الأول، وبعدها فورم المرتجع هيفتح على طول</div></div>';
  html+='<div class="seg">'+
    '<button data-act="retPickMode" data-id="sale" class="'+(isSale?'on':'')+'">مرتجع بيع</button>'+
    '<button data-act="retPickMode" data-id="purchase" class="'+(!isSale?'on':'')+'">مرتجع شراء</button></div>';
  html+='<div class="card"><label class="fld" style="margin-top:0"><span>دوّر برقم الفاتورة أو اسم '+(isSale?'الزبون':'المورد')+'</span>'+
    '<input type="text" id="orq" value="'+esc(retPickState.q)+'" placeholder="'+(isSale?'اسم الزبون':'اسم المورد')+'" autocomplete="off"></label></div>';
  html+='<div class="card" id="orList">'+retPickRows(retPickState.q)+'</div>';
  return html;
}
/* ---------- تحصيل من زبون ---------- */
function custPickRows(q){
  var qq=normalizeDigits(String(q||'')).trim().toLowerCase();
  var list=S.customers.slice();
  if(qq)list=list.filter(function(c){return (String(c.name||'')+' '+String(c.phone||'')).toLowerCase().indexOf(qq)>-1;});
  list.sort(function(a,b){return bal(b.id)-bal(a.id);});
  if(!list.length)return '<div class="empty">مفيش زبون بالاسم ده</div>';
  return list.slice(0,40).map(function(c){
    var b=bal(c.id);
    return '<div class="row tap" role="button" tabindex="0" data-act="collectGo" data-id="'+esc(c.id)+'">'+
      '<div class="info"><div class="nm">'+esc(c.name)+'</div>'+
      '<div class="cd">'+(c.phone?esc(c.phone):'من غير رقم')+'</div></div>'+
      '<div class="badge '+(b>0?'b-owed':'b-ok')+'">'+(b>0?fmtMoney(b)+' ج.م':'مسدد')+'</div></div>';
  }).join('');
}
function collectPickView(){
  return '<div class="topcard"><div class="lbl">تحصيل من زبون</div><div class="meta">دوّر على الزبون وافتح فورم الدفعة على طول</div></div>'+
    '<div class="card"><label class="fld" style="margin-top:0"><span>دوّر باسم الزبون أو رقمه</span>'+
    '<input type="text" id="ocq" value="'+esc(colState.q)+'" placeholder="اسم الزبون أو رقمه" autocomplete="off"></label></div>'+
    '<div class="card" id="ocList">'+custPickRows(colState.q)+'</div>';
}

var VIEWS={
  'accCheck':accCheckView,
  'supQuick':quickSupView,
  'suppliers':suppliersView,
  'supForm':supFormView,
  'supAcc':supAccView,
  'supPay':supPayFormView,
  'purchases':purchasesView,
  'pur':purFormView,
  'purDetail':purDetailView,
  'purRet':purRetFormView,
  'pickSup':purPickSupView,
  'sret':sretFormView,
  'cashflow':cashflowView,
  'itemsAna':itemsAnalysisView,
  'suggest':suggestView,
  'stockIn':stockInView,
  'stockOut':stockOutView,
  'countSheet':countSheetView,
  'retPick':retPickView,
  'collectPick':collectPickView
};
var ACTS={
  'opsCard':function(k){
    if(k==='sret'){retPickState={mode:'sale',q:''};go('retPick');}
    else if(k==='pret'){retPickState={mode:'purchase',q:''};go('retPick');}
    else if(k==='stockIn'){stkIn={itemId:null,q:'',qty:'',cost:'',src:'cash',boxId:'',supplierId:''};go('stockIn');}
    else if(k==='stockOut'){stkOut={itemId:null,q:'',qty:'',reason:'damage'};go('stockOut');}
    else if(k==='count'){cntState={q:'',vals:{}};go('countSheet');}
    else if(k==='collect'){colState={q:''};go('collectPick');}
    else return false;
  },
  'oiPick':function(i){stkIn.itemId=i;stkIn.cost='';stkIn.qty='';render();},
  'ooPick':function(i){stkOut.itemId=i;stkOut.qty='';render();},
  'oiSrc':function(s){stkIn.src=s;if(s!=='supplier')stkIn.supplierId='';render();},
  'oiSup':function(i){stkIn.supplierId=i;render();},
  'saveStockIn':function(){saveStockIn();},
  'ooReason':function(r){stkOut.reason=r;render();},
  'saveStockOut':function(){saveStockOut();},
  'saveCount':function(){saveCount();},
  'retPickMode':function(m){retPickState={mode:m,q:''};render();},
  'retPickGo':function(i){formRetMode='credit';go(retPickState.mode==='sale'?'sret':'purRet',i);},
  'collectGo':function(i){DM.setFormBox(DM.defaultBoxId());go('payment',i);},
  'goQuickSup':function(){go('supQuick');},
  'saveQuickSup':function(){saveQuickSup();},
  'cancelQuickSup':function(){go('pur');},
  'purCashMarket':function(){var sp=cashMarketSupplier();if(purDraft){purDraft.supplierId=sp.id;purDraft.mode='cash';}render();},
  'goAccCheck':function(){go('accCheck');},
  'regenAsk':function(){
    modal('أعد توليد القيود',
      'هناخد نسخة احتياطية كاملة الأول، وبعدها نمسح القيود المولّدة ونعيدها من الحركات. القيود اليدوية والأرصدة الافتتاحية مش هتتمس.',
      [{label:'ابدأ',fn:function(){
        var r=DM.regenJournal();
        toast('اتولدت '+r.made+' قيد'+(r.failed?(' · فشل '+r.failed):''));
        render();
      }},
      {label:'إلغاء',style:'ghost',fn:function(){}}]);
  },
  'openSup':function(i){go('supAcc',i);},
  'newSup':function(){go('supForm');},
  'editSup':function(i){go('supForm',i);},
  'saveSup':function(i){saveSup(i);},
  'goSupPay':function(i){DM.setFormBox(DM.defaultBoxId());go('supPay',i);},
  'saveSupPay':function(i){saveSupPay(i);},
  'goPurchases':function(){go('purchases');},
  'goPurNew':function(){purNew();go('pur');},
  'openPur':function(i){go('purDetail',i);},
  'goPickSup':function(){go('pickSup');},
  'purPickSup':function(i){if(purDraft){purSyncInputs();purDraft.supplierId=i;}go('pur');},
  'purAdd':function(i){purSyncInputs();var it=DM.item(i);if(it&&purDraft){purDraft.lines.push({itemId:it.id,name:it.name,qty:1,cost:Number(it.cost)||0,unit:it.unit||''});}render();},
  'purDel':function(i){purSyncInputs();if(purDraft)purDraft.lines.splice(Number(i),1);render();},
  'purMode':function(i){purSyncInputs();if(purDraft)purDraft.mode=i;render();},
  'purQuickAdd':function(){purQuickAdd();},
  'savePurchase':function(){savePurchase();},
  'goPurRet':function(i){formRetMode='credit';go('purRet',i);},
  'savePurRet':function(i){savePurRet(i);},
  'delPurchase':function(i){delPurchaseAction(i);},
  'goSret':function(i){formRetMode='credit';go('sret',i);},
  'saveSaleRet':function(i){saveSaleRet(i);},
  'retMode':function(i){formRetMode=i;render();},
  'goBalance':function(){go('balance');},
  'goCashflow':function(){view.month=view.month||thisMonth();go('cashflow');},
  'goItemsAna':function(){view.month=view.month||thisMonth();go('itemsAna');},
  'goSuggest':function(){go('suggest');},
  'cfPrev':function(){view.month=shiftMonth(view.month||thisMonth(),-1);go('cashflow');},
  'cfNext':function(){view.month=shiftMonth(view.month||thisMonth(),1);go('cashflow');},
  'iaPrev':function(){view.month=shiftMonth(view.month||thisMonth(),-1);go('itemsAna');},
  'iaNext':function(){view.month=shiftMonth(view.month||thisMonth(),1);go('itemsAna');}
};
window.DM_ACC={
  render:function(name,id){var f=VIEWS[name];return f?f(id):'';},
  hasView:function(name){return !!VIEWS[name];},
  act:function(act,id){var f=ACTS[act];if(!f)return false;var r=f(id);return r===false?false:true;},
  hasAct:function(act){return !!ACTS[act];},
  opsSearch:function(kind,v){
    if(kind==='in'){stkIn.q=v;var a=document.getElementById('oiList');if(a)a.innerHTML=opsItemRows('in',v);}
    else if(kind==='out'){stkOut.q=v;var b=document.getElementById('ooList');if(b)b.innerHTML=opsItemRows('out',v);}
    else if(kind==='cust'){colState.q=v;var c=document.getElementById('ocList');if(c)c.innerHTML=custPickRows(v);}
    else if(kind==='ret'){retPickState.q=v;var d=document.getElementById('orList');if(d)d.innerHTML=retPickRows(v);}
    else if(kind==='count'){cntState.q=v;var e=document.getElementById('ojList');if(e)e.innerHTML=countRows(v);}
  },
  countSet:function(id,v){cntState.vals[id]=v;},
  qtySet:function(kind,v){if(kind==='in')stkIn.qty=v;else stkOut.qty=v;},
  qaSet:function(k,v){if(!purDraft)purNew();if(!purDraft.qa)purDraft.qa={name:'',cost:'',qty:''};if(k==='Name')purDraft.qa.name=v;else if(k==='Cost')purDraft.qa.cost=v;else if(k==='Qty')purDraft.qa.qty=v;},
  hasUnsaved:function(){
    try{
      if(purDraft&&purDraft.lines&&purDraft.lines.length)return true;
      if(stkIn&&stkIn.itemId&&String(stkIn.qty||'').trim()!=='')return true;
      if(stkOut&&stkOut.itemId&&String(stkOut.qty||'').trim()!=='')return true;
      for(var k in cntState.vals){if(String(cntState.vals[k]||'').trim()!=='')return true;}
    }catch(e){}
    return false;
  }
};
})();
