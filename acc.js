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
  var p={id:uid(),date:purDraft.date,supplierId:purDraft.supplierId,supplierName:s2?s2.name:'',
    lines:lines.map(function(l){return {itemId:l.itemId,name:l.name,qty:q3(l.qty),cost:Math.round(l.cost)};}),
    total:total,paid:paid,due:total-paid,boxId:(purDraft.mode==='cash'?(DM.getFormBox()||defaultBoxId()):''),
    createdAt:Date.now()};
  /* متوسط التكلفة المرجّح: (كمية قديمة × تكلفة قديمة + كمية جديدة × سعر الشراء) ÷ المجموع.
     لو الكمية القديمة صفر أو سالبة، التكلفة الجديدة = سعر الشراء. */
  var qtyUp=[];
  p.lines.forEach(function(l){
    var it=DM.item(l.itemId);
    if(!it)return;
    var oq=q3(Number(it.qty)||0), oc=Math.round(Number(it.cost)||0);
    var nq=q3(l.qty), nc=Math.round(l.cost);
    qtyUp.push({itemId:l.itemId,delta:nq,cost:(oq>0?Math.round((oq*oc+nq*nc)/(oq+nq)):nc)});
  });
  var jl=[{acc:DM.ACC_INV,debit:p.total}];
  if(p.paid>0)jl.push({acc:DM.boxAccount(p.boxId||defaultBoxId()),credit:p.paid});
  if(p.due>0)jl.push({acc:DM.ACC_AP,credit:p.due});
  DM.saveMovement({stores:['purchases'],records:[{store:'purchases',obj:p}],itemQty:qtyUp,
    refType:'purchase',refId:p.id,date:p.date,memo:'فاتورة شراء'+(p.supplierName?' — '+p.supplierName:''),
    lines:jl,memory:function(){S.purchases.push(p);}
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
    lines.push({itemId:l.itemId,name:l.name,qty:q,cost:Math.round(l.cost)});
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
  var r={id:uid(),kind:'purchase',date:today(),purchaseId:p.id,supplierId:p.supplierId,supplierName:p.supplierName,
    lines:lines,total:total,refund:formRetMode||'credit',boxId:(formRetMode==='cash'?(DM.getFormBox()||defaultBoxId()):''),createdAt:Date.now()};
  var jl=[];
  if(r.refund==='cash')jl.push({acc:DM.boxAccount(r.boxId||defaultBoxId()),debit:r.total});
  else jl.push({acc:DM.ACC_AP,debit:r.total});
  jl.push({acc:DM.ACC_INV,credit:r.total});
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
    lines.push({itemId:l.itemId,name:l.name,qty:q,price:Math.round(l.price),cost:Math.round(Number(l.cost)||0)});
    total+=Math.round(l.price*q);
  });
  if(!lines.length){toast('اكتب الكمية الراجعة');return;}
  if(formRetMode!=='cash'&&!sl.customerId){formRetMode='cash';}
  doSaveSaleRet(sl,lines,total);
}
/* المرتجع مش بيغيّر تكلفة الصنف — بيرجّعه للمخزن بنفس تكلفة البيعة */
function doSaveSaleRet(sl,lines,total){
  var saleId=sl.id;
  var r={id:uid(),kind:'sale',date:today(),saleId:saleId,customerId:sl.customerId||'',customerName:sl.customerName||'',
    lines:lines,total:total,refund:formRetMode||'credit',boxId:(formRetMode==='cash'?(DM.getFormBox()||defaultBoxId()):''),createdAt:Date.now()};
  var jl=[{acc:DM.ACC_SRET,debit:r.total}];
  if(r.refund==='cash')jl.push({acc:DM.boxAccount(r.boxId||defaultBoxId()),credit:r.total});
  else jl.push({acc:DM.ACC_AR,credit:r.total});
  var cost=0;
  (r.lines||[]).forEach(function(l){cost+=Math.round((Number(l.cost)||0)*q3(Number(l.qty)||0));});
  if(cost>0){jl.push({acc:DM.ACC_INV,debit:cost});jl.push({acc:DM.ACC_COGS,credit:cost});}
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
  var tb=DM.trialBalance();
  html+='<div class="card"><div class="kv"><span class="k">ميزان المراجعة</span><span class="v">'+
    (tb.balanced?'قافل':'فيه فرق')+'</span></div>'+
    '<div class="kv"><span class="k">مدين / دائن</span><span class="v" dir="ltr">'+
    fmtMoney(tb.debit)+' / '+fmtMoney(tb.credit)+'</span></div></div>';
  html+='<button class="btn" data-act="regenAsk">أعد توليد القيود</button>';
  html+='<div class="note">إعادة التوليد بتاخد نسخة احتياطية الأول، وبعدها بتمسح القيود اللي التطبيق ولّدها من الحركات وتعيدها من جديد. القيود اليدوية والأرصدة الافتتاحية مش بتتمس.</div>';
  return html;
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
  'suggest':suggestView
};
var ACTS={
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
  'purAdd':function(i){purSyncInputs();var it=DM.item(i);if(it&&purDraft){purDraft.lines.push({itemId:it.id,name:it.name,qty:1,cost:Number(it.cost)||0});}render();},
  'purDel':function(i){purSyncInputs();if(purDraft)purDraft.lines.splice(Number(i),1);render();},
  'purMode':function(i){purSyncInputs();if(purDraft)purDraft.mode=i;render();},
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
  act:function(act,id){var f=ACTS[act];if(!f)return false;f(id);return true;},
  hasAct:function(act){return !!ACTS[act];}
};
})();
