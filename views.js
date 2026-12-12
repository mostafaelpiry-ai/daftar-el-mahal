/* دفتر المحل — شاشات الواجهة (اتفصلت من app.js عشان حجم الملف) */
(function(){
var DM=window.DM;
var BOX_TYPES=DM.BOX_TYPES;
var EXP_CATS=DM.EXP_CATS;
var TONES=DM.TONES;
var agingInfo=DM.agingInfo;
var agoText=DM.agoText;
var app=DM.app;
var backupDue=DM.backupDue;
var boxToday=DM.boxToday;
var boxType=DM.boxType;
var boxesSplit=DM.boxesSplit;
var boxesTodayHtml=DM.boxesTodayHtml;
var clearPromise=DM.clearPromise;
var closeMonth=DM.closeMonth;
var cust=DM.cust;
var custFiltered2=DM.custFiltered2;
var custRows=DM.custRows;
var db=DM.db;
var delBox=DM.delBox;
var delCustomer=DM.delCustomer;
var delExpense=DM.delExpense;
var delItem=DM.delItem;
var delSale=DM.delSale;
var draftCust=DM.draftCust;
var draftLines=DM.draftLines;
var draftNew=DM.draftNew;
var draftQty=DM.draftQty;
var draftTotal=DM.draftTotal;
var drawerBox=DM.drawerBox;
var drawerToday=DM.drawerToday;
var entriesOf=DM.entriesOf;
var formBox=DM.formBox;
var inMonth=DM.inMonth;
var invImage=DM.invImage;
var invText=DM.invText;
var kvRow=DM.kvRow;
var lowStock=DM.lowStock;
var manualLines=DM.manualLines;
var openMonth=DM.openMonth;
var promiseState=DM.promiseState;
var protChip=DM.protChip;
var receiptHtml=DM.receiptHtml;
var remind=DM.remind;
var reminderText=DM.reminderText;
var render=DM.render;
var run=DM.run;
var runSend=DM.runSend;
var saleMinus=DM.saleMinus;
var saleMode=DM.saleMode;
var salePlus=DM.salePlus;
var saveBox=DM.saveBox;
var saveCustomer=DM.saveCustomer;
var saveDrawer=DM.saveDrawer;
var saveEntry=DM.saveEntry;
var saveExpense=DM.saveExpense;
var saveItem=DM.saveItem;
var saveManual=DM.saveManual;
var saveOpening=DM.saveOpening;
var savePromise=DM.savePromise;
var saveQuickItem=DM.saveQuickItem;
var saveSale=DM.saveSale;
var saveTransfer=DM.saveTransfer;
var stImage=DM.stImage;
var stPrint=DM.stPrint;
var stText=DM.stText;
var sumOf=DM.sumOf;
var todayExpenses=DM.todayExpenses;
var todaySales=DM.todaySales;
var todayStats=DM.todayStats;
var ICO_OK=DM.ICO_OK;
var ICO_OK_BIG=DM.ICO_OK_BIG;
var ICO_WARN=DM.ICO_WARN;
var S=DM.S;
var acc=DM.acc;
var accBalance=DM.accBalance;
var accBalances=DM.accBalances;
var bal=DM.bal;
var balanceSheet=DM.balanceSheet;
var box=DM.box;
var boxBalance=DM.boxBalance;
var boxName=DM.boxName;
var boxPickerHtml=DM.boxPickerHtml;
var defaultBoxId=DM.defaultBoxId;
var dstr=DM.dstr;
var entry=DM.entry;
var esc=DM.esc;
var fmtMoney=DM.fmtMoney;
var fmtQty=DM.fmtQty;
var incomeStatement=DM.incomeStatement;
var item=DM.item;
var monthEnd=DM.monthEnd;
var monthLabel=DM.monthLabel;
var monthStart=DM.monthStart;
var normalizeDigits=DM.normalizeDigits;
var overdueList=DM.overdueList;
var piToInput=DM.piToInput;
var sale=DM.sale;
var thisMonth=DM.thisMonth;
var today=DM.today;
var totalOwed=DM.totalOwed;
var trialBalance=DM.trialBalance;
var view=DM.view;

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
    '</div>'+
    '<div class="salebar" style="margin-top:-4px">'+
      '<button class="btn" data-act="opsOpen" data-id="pur">+ شراء (فاتورة مشتريات)</button>'+
      '<button class="btn grey" data-act="opsOpen" data-id="sup">الموردين</button>'+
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

function saleView(){
  if(!DM.getDraft())draftNew();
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
        return '<div class="hrow"><div class="t">'+esc(l.it.name)+(l.it.unit?' <span style="font-size:11px;color:#6b7280">('+esc(l.it.unit)+')</span>':'')+DM.buyInfo(l.it.id)+'</div>'+
          '<input class="lq" data-id="'+esc(l.it.id)+'" inputmode="decimal" dir="ltr" value="'+esc(fmtQty(l.qty))+'">'+
          '<div class="amt" data-amt="'+esc(l.it.id)+'">'+fmtMoney(Math.round(l.it.price*l.qty))+'</div></div>';
      }).join('')+'</div>';
  }
  html+='<input type="search" id="sq" placeholder="دوّر على صنف" value="'+esc(DM.getDraft().q)+'" autocomplete="off">'+
    '<button class="btn grey sm" style="width:100%;margin-top:8px" data-act="quickItem">+ صنف جديد من غير ما تخرج</button>'+
    '<div id="saleList" style="margin-top:8px">'+saleItemsHtml()+'</div>';
  html+='<div class="seg">'+
    '<button data-act="saleMode" data-id="cash" class="'+(DM.getDraft().mode==='cash'?'on':'')+'">كاش</button>'+
    '<button data-act="saleMode" data-id="credit" class="'+(DM.getDraft().mode==='credit'?'on':'')+'">آجل</button>'+
    '<button data-act="saleMode" data-id="part" class="'+(DM.getDraft().mode==='part'?'on':'')+'">جزء كاش</button>'+
  '</div>';
  if(S.boxes.length>1&&DM.getDraft().mode!=='credit'){
    var curB=DM.getDraft().boxId||defaultBoxId();
    html+='<div class="seg" style="margin-top:8px;flex-wrap:wrap">'+S.boxes.map(function(b){
      return '<button data-act="saleBox" data-id="'+esc(b.id)+'" class="'+(b.id===curB?'on':'')+'">'+esc(b.name)+'</button>';
    }).join('')+'</div>';
  }
  if(DM.getDraft().mode==='part'){
    html+='<div class="card" style="padding:12px 14px">'+
      '<label class="fld" style="margin:0"><span>المدفوع كاش (جنيه)</span>'+
      '<input type="text" id="sPaid" inputmode="decimal" dir="ltr" style="text-align:right;font-size:20px;font-weight:900" value="'+esc(DM.getDraft().paidText)+'" placeholder="0"></label>'+
      '</div>';
  }
  var tot=draftTotal();
  html+='<div class="totalbar"><div class="tt" id="sTot">الإجمالي <span dir="ltr">'+fmtMoney(tot)+'</span> ج.م</div>'+
    '<button class="btn" data-act="saveSale">تم البيع</button></div>';
  return html;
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

function saleItemsHtml(){
  var q=normalizeDigits(DM.getDraft().q||'').trim().toLowerCase();
  var list=S.items.filter(function(it){
    if(!q)return true;
    return String(it.name||'').toLowerCase().indexOf(q)>-1;
  });
  list.sort(function(a,b){
    var da=draftQty(a.id)>0?0:1, db=draftQty(b.id)>0?0:1;
    if(da!==db)return da-db;
    return String(a.name).localeCompare(String(b.name),'ar');
  });
  var shown=list.slice(0,DM.getDraft().limit);
  if(!shown.length)return '<div class="empty">'+(q?'مفيش صنف بالاسم ده':'لسه مفيش أصناف في المخزن.<br>ضيف أصناف من تاب المخزن.')+'</div>';
  var html=shown.map(function(it){
    var n=draftQty(it.id), stock=Number(it.qty)||0;
    return '<div class="line">'+
      '<div class="ln" role="button" tabindex="0" aria-label="ضيف '+esc(it.name)+'" data-act="salePlus" data-id="'+esc(it.id)+'">'+
        (it.img?'<img class="thumb" src="'+esc(it.img)+'" alt="">':'')+
        '<b>'+esc(it.name)+'</b>'+
        '<span>'+fmtMoney(it.price)+' ج.م · متاح '+esc(fmtQty(stock))+(it.unit?' '+esc(it.unit):'')+'</span>'+
        DM.buyInfo(it.id)+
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

function itemForm(id){
  var it=id?item(id):null;
  if(DM.getPendingImgId()!==(id||'new')){DM.setPendingImg(null);DM.setPendingImgId(id||'new');}
  var img=(DM.getPendingImg()!==null)?DM.getPendingImg():(it&&it.img?it.img:'');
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
      '<label class="fld"><span>وحدة القياس — اختياري</span><select id="iUnit">'+
        ['','قطعة','كيلو','متر','لتر','علبة','كرتونة','شوال','جرام'].map(function(u){
          var cur=it&&it.unit?it.unit:'';
          return '<option value="'+esc(u)+'"'+(u===cur?' selected':'')+'>'+(u?esc(u):'من غير وحدة')+'</option>';
        }).join('')+
      '</select></label>'+
      '<label class="fld"><span>الكمية في المخزن</span><input type="text" id="iQty" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(it?esc(fmtQty(it.qty)):'0')+'" placeholder="0"></label>'+
      '<label class="fld"><span>سعر البيع (جنيه)</span><input type="text" id="iPrice" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(it?piToInput(it.price):'0')+'"></label>'+
      '<label class="fld"><span>سعر التكلفة (جنيه) — اختياري</span><input type="text" id="iCost" inputmode="decimal" dir="ltr" style="text-align:right" value="'+(it?piToInput(it.cost||0):'0')+'" placeholder="0"></label>'+
      '<label class="fld"><span>حد التنبيه «ناقص» — اختياري</span><input type="text" id="iMin" inputmode="numeric" dir="ltr" style="text-align:right" value="'+(it?esc(it.minQty||0):'0')+'" placeholder="0"></label>'+
    '</div>'+
    '<button class="btn" data-act="saveItem" data-id="'+esc(it?it.id:'')+'">حفظ</button>'+
    (it?'<button class="btn red" data-act="delItem" data-id="'+esc(it.id)+'">امسح الصنف</button>':'');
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
  html+='<button class="btn grey" data-act="goAccCheck">فحص الأرصدة (كل خزنة = حسابها)</button>'+
    '<button class="btn grey" data-act="goTrial">ميزان المراجعة بالتفصيل</button>';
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
    return '<div class="hrow" style="align-items:flex-start"><div class="d" style="flex:0 0 46px" dir="ltr">'+esc(r.code)+'</div>'+
      '<div class="t" style="white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3;font-size:12.5px;font-weight:800">'+esc(r.name)+'</div>'+
      '<div class="amt pay" style="flex:0 0 70px">'+(r.debit?fmtMoney(r.debit):'—')+'</div>'+
      '<div class="amt debt" style="flex:0 0 70px">'+(r.credit?fmtMoney(r.credit):'—')+'</div></div>';
  }).join('');
  return '<div class="card">'+
      '<div class="hrow" style="font-weight:900"><div class="d" style="flex:0 0 46px">كود</div><div class="t">الحساب</div><div class="amt" style="flex:0 0 70px">مدين</div><div class="amt" style="flex:0 0 70px">دائن</div></div>'+
      rows+
      '<div class="hrow" style="font-weight:900"><div class="d" style="flex:0 0 46px"></div><div class="t">الإجمالي</div><div class="amt pay" style="flex:0 0 70px">'+fmtMoney(tb.debit)+'</div><div class="amt debt" style="flex:0 0 70px">'+fmtMoney(tb.credit)+'</div></div>'+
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
      '<div class="kv"><span class="k">− فروق تكلفة وتقريب (5030)</span><span class="v">'+fmtMoney(inc.diff)+' ج.م</span></div>'+
      '<div class="kv" style="padding-right:14px"><span class="k" style="font-size:12px;color:#6b7280">من المرتجعات</span><span class="v" style="font-size:12.5px">'+fmtMoney(inc.diffRet)+' ج.م</span></div>'+
      '<div class="kv" style="padding-right:14px"><span class="k" style="font-size:12px;color:#6b7280">من التقريب</span><span class="v" style="font-size:12.5px">'+fmtMoney(inc.diffRound)+' ج.م</span></div>'+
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

function pickCustView(){
  var q=normalizeDigits(DM.getDraft()&&DM.getDraft().q2?DM.getDraft().q2:'').trim().toLowerCase();
  var list=custFiltered2(q);
  var html='<div class="pick '+(DM.getDraft()&&!DM.getDraft().customerId?'on':'')+'" role="button" tabindex="0" data-act="pickCash">'+
      '<div><div style="font-weight:900;font-size:15px">زبون نقدي</div>'+
      '<div style="font-size:12.5px;color:#6b7a72;margin-top:3px">من غير اسم — الدفع كاش</div></div>'+
    '</div>'+
    '<input type="search" id="cq" placeholder="دوّر باسم الزبون أو رقمه" value="'+esc(DM.getDraft()&&DM.getDraft().q2?DM.getDraft().q2:'')+'" autocomplete="off">'+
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
var VF={
  'todayView':todayView,
  'reportsView':reportsView,
  'customersView':customersView,
  'customerView':customerView,
  'stockView':stockView,
  'drawerView':drawerView,
  'promisesView':promisesView,
  'manualView':manualView,
  'saleView':saleView,
  'salesView':salesView,
  'saleDetailView':saleDetailView,
  'saleItemsHtml':saleItemsHtml,
  'itemForm':itemForm,
  'boxesView':boxesView,
  'boxForm':boxForm,
  'transferForm':transferForm,
  'statementView':statementView,
  'reminderRunView':reminderRunView,
  'accHomeView':accHomeView,
  'accountsListView':accountsListView,
  'trialView':trialView,
  'incomeView':incomeView,
  'openingView':openingView,
  'balanceView':balanceView,
  'saleDoneView':saleDoneView,
  'pickCustView':pickCustView,
  'expenseForm':expenseForm,
  'expensesView':expensesView,
  'customerForm':customerForm,
  'entryForm':entryForm,
  'promiseForm':promiseForm,
  'quickItemForm':quickItemForm
};

window.DM_V={f:VF,has:function(n){return !!VF[n];},render:function(n,id){return VF[n](id);}};
})();
