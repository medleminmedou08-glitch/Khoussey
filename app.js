var S = { works: [], machines: [], logs: [], fuel: [] };
var tab = "setup", work = "main", armed = null, editId = null, editFuelId = null, repDate = "";
var DEF = { id: "main", name: "المشروع الرئيسي", ended: "" };

function $(id) { return document.getElementById(id); }
function works() { return S.works.length ? S.works : [DEF]; }
function esc(s) {
  if (s === null || s === undefined) return "";
  return String(s).replace(/[&<>"']/g, function(c) { return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]; });
}
function pad(n) { return n < 10 ? "0" + n : "" + n; }
function day(t) { var d = new Date(t); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function clock(t) { var d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function netPause(l) { return (l.pause || 0) + (l.pausedAt ? Math.round((Date.now() - l.pausedAt) / 60000) : 0); }
function mins(l) { return Math.max(0, Math.round(((l.end || Date.now()) - l.start) / 60000) - netPause(l)); }
function hm(m) { return Math.floor(m / 60) + " س و " + pad(m % 60) + " د"; }
function hmShort(m) { return Math.floor(m / 60) + ":" + pad(m % 60); }
function num(n) { return (Math.round(n * 100) / 100).toString(); }

function findById(arr, id) {
  for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
  return null;
}
function mname(id) { var m = findById(S.machines, id); return m ? m.name : "آلية محذوفة"; }

function say(t) {
  var el = $("msg");
  el.textContent = t;
  el.style.display = "block";
  clearTimeout(say.t);
  say.t = setTimeout(function() { el.style.display = "none"; }, 3000);
}

function load() {
  try {
    var d = JSON.parse(localStorage.getItem("kousey_v2") || "{}");
    if (d.works) S.works = d.works;
    if (d.machines) S.machines = d.machines;
    if (d.logs) S.logs = d.logs;
    if (d.fuel) S.fuel = d.fuel;
  } catch (e) {}
  if (S.machines.length > 0) tab = "time";
}

function save() {
  try { localStorage.setItem("kousey_v2", JSON.stringify(S)); } catch (e) { alert("تعذر حفظ البيانات على الجهاز"); }
}

function setTab(t) {
  tab = t; armed = null; editId = null; editFuelId = null;
  render();
}

function changeWork(w) {
  work = w; editId = null; editFuelId = null;
  render();
}

function addWork() {
  var n = $("wname").value.trim();
  if (!n) return say("اكتب اسم المشروع");
  var id = "w" + Date.now();
  S.works.push({ id: id, name: n, ended: "" });
  work = id;
  save(); render(); say("تم حفظ المشروع");
}

function addMachine() {
  var n = $("mn").value.trim();
  if (!n) return say("اكتب اسم الآلية");
  var d = $("md").value.trim();
  S.machines.push({ id: "m" + Date.now(), name: n, driver: d });
  tab = "time";
  save(); render(); say("تمت إضافة الآلية");
}

function delItem(k, id) {
  if (armed !== k + id) { armed = k + id; return render(); }
  armed = null;
  S[k] = S[k].filter(function(x) { return x.id !== id; });
  save(); render();
}

function startWork(mid) {
  if (!S.works.length) S.works.push(DEF);
  S.logs.push({ id: "l" + Date.now(), work: work, machine: mid, start: Date.now(), end: 0, pause: 0, pausedAt: 0, reason: "" });
  save(); render();
}

function pauseWork(lid) {
  var l = findById(S.logs, lid);
  if (!l) return;
  if (l.pausedAt) {
    l.pause = (l.pause || 0) + Math.round((Date.now() - l.pausedAt) / 60000);
    l.pausedAt = 0;
  } else {
    var r = prompt("سبب التوقف (اختياري):", l.reason || "");
    l.pausedAt = Date.now();
    if (r !== null) l.reason = r;
  }
  save(); render();
}

function stopWork(lid) {
  var l = findById(S.logs, lid);
  if (!l) return;
  l.pause = netPause(l);
  l.pausedAt = 0;
  l.end = Date.now();
  save(); render();
}

function saveManualLog() {
  var d = $("ld").value, f = $("lf").value, t = $("lt").value;
  var p = Math.max(0, Math.round(Number($("lp").value) || 0));
  if (!d || !f || !t) return say("أدخل التاريخ ووقت البدء والانتهاء");
  if (f === t) return say("وقت الانتهاء يساوي وقت البدء");
  var s = new Date(d + "T" + f).getTime();
  var e = new Date(d + "T" + t).getTime();
  if (e <= s) e += 86400000;
  if (p >= (e - s) / 60000) return say("مدة الاستراحة أطول من مدة العمل");
  var mid = $("lm").value;
  if (S.logs.some(function(x) { return x.id !== editId && x.machine === mid && s < (x.end || Date.now()) && e > x.start; })) return say("هذا الوقت يتداخل مع سجل آخر لنفس الآلية");
  if (!S.works.length) S.works.push(DEF);
  var rec = { id: editId || ("l" + Date.now()), work: work, machine: $("lm").value, start: s, end: e, pause: p, reason: $("lr").value.trim() };
  S.logs = S.logs.filter(function(x) { return x.id !== rec.id; }).concat([rec]);
  editId = null;
  save(); render(); say("تم حفظ السجل");
}

function saveFuel() {
  var d = $("fd").value, lit = Number($("fl").value);
  if (!d || !(lit > 0)) return say("أدخل كمية وقود صحيحة");
  if (!S.works.length) S.works.push(DEF);
  var rec = { id: editFuelId || ("f" + Date.now()), work: work, machine: $("fm").value, date: d, liters: lit, receipt: $("fr").value.trim() };
  S.fuel = S.fuel.filter(function(x) { return x.id !== rec.id; }).concat([rec]);
  editFuelId = null;
  save(); render(); say("تم تسجيل الوقود");
}

function toggleEndWork() {
  var W = findById(works(), work);
  if (W.ended) { W.ended = ""; save(); return render(); }
  if (S.logs.some(function(x) { return x.work === work && !x.end; })) return say("أوقف الآليات العاملة أولاً");
  if (armed !== "end") { armed = "end"; return render(); }
  armed = null;
  W.ended = day(Date.now());
  save(); render();
}

function shareReport() {
  var W = findById(works(), work);
  var T = getTotals();
  var txt = "تقرير مشروع: " + W.name + "\n" + T.map(function(t) {
    return "- " + t.name + ": " + hmShort(t.min) + " ساعة | " + num(t.lit) + " لتر";
  }).join("\n");
  if (repDate) txt = "يوم " + repDate + "\n" + txt;
  var copy = function() {
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function() { say("تم نسخ التقرير، ألصقه في أي تطبيق"); }, function() { prompt("انسخ التقرير:", txt); });
    else prompt("انسخ التقرير:", txt);
  };
  if (navigator.share) navigator.share({ title: "تقرير قصي", text: txt }).catch(function(err) { if (err.name !== "AbortError") copy(); });
  else copy();
}

function getTotals() {
  var out = {};
  S.logs.forEach(function(l) {
    if (l.work === work && l.end && (!repDate || day(l.start) === repDate)) {
      if (!out[l.machine]) out[l.machine] = { id: l.machine, days: {}, min: 0, lit: 0 };
      out[l.machine].min += mins(l);
      out[l.machine].days[day(l.start)] = true;
    }
  });
  S.fuel.forEach(function(f) {
    if (f.work === work && (!repDate || f.date === repDate)) {
      if (!out[f.machine]) out[f.machine] = { id: f.machine, days: {}, min: 0, lit: 0 };
      out[f.machine].lit += f.liters;
    }
  });
  var res = [];
  for (var k in out) {
    var t = out[k];
    res.push({ name: mname(k), days: Object.keys(t.days).length, min: t.min, lit: t.lit, rate: t.min > 0 ? t.lit / (t.min / 60) : null });
  }
  return res;
}

function render() {
  var ws = works();
  var W = findById(ws, work) || ws[0];
  work = W.id;

  $("workbar").innerHTML = '<select onchange="changeWork(this.value)">' + ws.map(function(w) {
    return '<option value="' + esc(w.id) + '" ' + (w.id === work ? "selected" : "") + '>' + esc(w.name) + (w.ended ? " (منتهٍ)" : "") + '</option>';
  }).join("") + '</select>';

  ["time", "fuel", "report", "setup"].forEach(function(t) {
    var el = $("t-" + t);
    if (el) el.className = (t === tab) ? "active" : "";
  });

  var h = "";
  if (tab === "setup") {
    h = '<h2>1. إضافة مشروع جديد</h2><div class="card"><label>اسم المشروع<input id="wname" placeholder="مثال: مشروع كرمسين"></label><button class="p" onclick="addWork()">حفظ المشروع</button></div>' +
        '<h2>2. إدخال آلية للخدمة</h2><div class="card"><label>اسم الآلية<input id="mn" placeholder="مثال: حفارة 01"></label><label>اسم السائق (اختياري)<input id="md"></label><button class="p" onclick="addMachine()">إضافة الآلية</button></div>' +
        '<h2>الآليات المسجلة</h2>' + (S.machines.length ? S.machines.map(function(m) {
          var used = S.logs.concat(S.fuel).some(function(x) { return x.machine === m.id; });
          return '<div class="card"><div class="row"><b>' + esc(m.name) + '</b>' +
                 (used ? '' : '<button class="del" onclick="delItem(\'machines\',\'' + m.id + '\')">' + (armed === "machines" + m.id ? "تأكيد" : "حذف") + '</button>') +
                 '</div><div class="mut">' + esc(m.driver || "بدون سائق") + '</div></div>';
        }).join("") : '<p class="mut">لا توجد آليات مسجلة بعد.</p>') + backupHtml();
  } else if (!S.machines.length) {
    h = '<div class="card"><b>مرحباً بك في تطبيق قصي</b><p class="mut">أضف الآليات التي دخلت الخدمة للبدء.</p><button class="p" onclick="setTab(\'setup\')">إضافة آلية الآن</button></div>';
  } else if (tab === "time") {
    if (!W.ended) {
      h = '<h2>العدّاد المباشر</h2>' + S.machines.map(function(m) {
        var r = S.logs.find(function(l) { return l.machine === m.id && !l.end; });
        var other = r && r.work !== work, paused = r && r.pausedAt;
        var st = r ? (other ? "تعمل في مشروع آخر" : paused ? '<span class="warn">متوقفة مؤقتاً (' + esc(r.reason || "استراحة") + ')</span>' : 'بدأت ' + clock(r.start) + ' · <span data-live="' + r.id + '">' + hm(mins(r)) + '</span>') : "متوقفة";
        var btns = other ? "" : '<div class="row">' +
          (r ? '<button onclick="pauseWork(\'' + r.id + '\')">' + (paused ? "استئناف" : "توقف مؤقت") + '</button>' : '') +
          '<button class="' + (r ? "" : "p") + '" onclick="' + (r ? 'stopWork(\'' + r.id + '\')' : 'startWork(\'' + m.id + '\')') + '">' + (r ? "إنهاء العمل" : "بدء العمل") + '</button></div>';
        return '<div class="card"><div class="row"><div><b>' + esc(m.name) + '</b><div class="' + (r && !paused ? "run" : "mut") + '">' + st + '</div></div>' + btns + '</div></div>';
      }).join("");

      var e = editId ? findById(S.logs, editId) : null;
      h += '<h2>' + (e ? "تعديل سجل" : "إدخال وقت يدوياً") + '</h2><div class="card">' +
           '<label>الآلية<select id="lm">' + S.machines.map(function(m) { return '<option value="' + m.id + '" ' + (e && e.machine === m.id ? "selected" : "") + '>' + esc(m.name) + '</option>'; }).join("") + '</select></label>' +
           '<div class="row"><label>التاريخ<input id="ld" type="date" value="' + (e ? day(e.start) : day(Date.now())) + '"></label>' +
           '<label>وقت البدء<input id="lf" type="time" value="' + (e ? clock(e.start) : "") + '"></label>' +
           '<label>وقت الانتهاء<input id="lt" type="time" value="' + (e ? clock(e.end) : "") + '"></label></div>' +
           '<div class="row"><label>مدة الاستراحة (دقيقة)<input id="lp" type="number" min="0" inputmode="numeric" value="' + (e && e.pause ? e.pause : "") + '"></label>' +
           '<label>سبب الاستراحة<input id="lr" value="' + esc(e ? e.reason : "") + '"></label></div>' +
           '<button class="p" onclick="saveManualLog()">' + (e ? "حفظ التعديل" : "حفظ السجل") + '</button>' +
           (e ? '<button onclick="setTab(\'time\')">إلغاء التعديل</button>' : '') + '</div>';
    } else {
      h = '<div class="card"><b>انتهت الأشغال في هذا المشروع</b></div>';
    }
    var logs = S.logs.filter(function(l) { return l.work === work && l.end; }).sort(function(a, b) { return b.start - a.start; });
    h += '<h2>سجل المواقيت</h2>' + (logs.length ? logs.map(function(l) {
      return '<div class="card"><div class="row"><b>' + esc(mname(l.machine)) + '</b><b>' + hm(mins(l)) + '</b></div>' +
        '<div class="mut">' + day(l.start) + ' · من ' + clock(l.start) + ' إلى ' + clock(l.end) +
        (l.pause ? ' · استراحة ' + l.pause + ' د' : '') + (l.reason ? ' · ' + esc(l.reason) : '') + '</div>' +
        (W.ended ? '' : '<div class="row"><button class="edit" onclick="editLog(\'' + l.id + '\')">تعديل</button>' + delButton("logs", l.id) + '</div>') + '</div>';
    }).join("") : '<p class="mut">لا توجد سجلات بعد.</p>');
  } else if (tab === "fuel") {
    var ef = editFuelId ? findById(S.fuel, editFuelId) : null;
    if (!W.ended) {
      h = '<h2>' + (ef ? "تعديل تزويد" : "تزويد بالوقود") + '</h2><div class="card">' +
        '<label>الآلية<select id="fm">' + S.machines.map(function(m) { return '<option value="' + m.id + '" ' + (ef && ef.machine === m.id ? "selected" : "") + '>' + esc(m.name) + '</option>'; }).join("") + '</select></label>' +
        '<div class="row"><label>التاريخ<input id="fd" type="date" value="' + (ef ? ef.date : day(Date.now())) + '"></label>' +
        '<label>الكمية (لتر)<input id="fl" type="number" min="0" step="any" inputmode="decimal" value="' + (ef ? ef.liters : "") + '"></label>' +
        '<label>رقم الوصل<input id="fr" value="' + esc(ef ? ef.receipt : "") + '"></label></div>' +
        '<button class="p" onclick="saveFuel()">' + (ef ? "حفظ التعديل" : "تسجيل الوقود") + '</button>' +
        (ef ? '<button onclick="setTab(\'fuel\')">إلغاء التعديل</button>' : '') + '</div>';
    }
    var fuel = S.fuel.filter(function(f) { return f.work === work; }).sort(function(a, b) { return b.date.localeCompare(a.date); });
    h += '<h2>سجل الوقود</h2>' + (fuel.length ? fuel.map(function(f) {
      return '<div class="card"><div class="row"><b>' + esc(mname(f.machine)) + '</b><b>' + num(f.liters) + ' لتر</b></div>' +
        '<div class="mut">' + esc(f.date) + (f.receipt ? ' · وصل ' + esc(f.receipt) : '') + '</div>' +
        (W.ended ? '' : '<div class="row"><button class="edit" onclick="editFuel(\'' + f.id + '\')">تعديل</button>' + delButton("fuel", f.id) + '</div>') + '</div>';
    }).join("") : '<p class="mut">لا يوجد وقود مسجل بعد.</p>');
  } else {
    var T = getTotals();
    var sumMin = T.reduce(function(a, t) { return a + t.min; }, 0);
    var sumLit = T.reduce(function(a, t) { return a + t.lit; }, 0);
    h = '<h2>التقرير</h2><div class="card"><label>تقرير يوم محدد (اتركه فارغاً للمجموع الكلي)<input type="date" value="' + repDate + '" onchange="setDate(this.value)"></label>' +
      (repDate ? '<button onclick="setDate(\'\')">عرض الكل</button>' : '') + '</div>' +
      '<div class="card"><div class="mut">' + (W.ended ? "انتهت الأشغال في " + W.ended : "الأشغال جارية") + '</div>' +
      '<div class="big">' + hm(sumMin) + '</div><div>مجموع الوقود: <b>' + num(sumLit) + '</b> لتر</div></div>' +
      '<div class="card scroll"><table><tr><th>الآلية</th><th>الأيام</th><th>الساعات</th><th>اللترات</th><th>لتر/ساعة</th></tr>' +
      T.map(function(t) {
        return '<tr><td>' + esc(t.name) + '</td><td>' + t.days + '</td><td>' + hmShort(t.min) + '</td><td>' + num(t.lit) + '</td><td>' + (t.rate === null ? "–" : num(t.rate)) + '</td></tr>';
      }).join("") + '</table></div>' +
      '<button class="p" onclick="printReport()">طباعة / حفظ PDF</button>' +
      '<div class="row"><button onclick="shareReport()">مشاركة التقرير</button>' +
      '<button class="p" onclick="toggleEndWork()">' + (W.ended ? "إعادة فتح الأشغال" : armed === "end" ? "اضغط للتأكيد" : "إنهاء الأشغال") + '</button></div>';
  }
  var late = S.logs.filter(function(l) { return !l.end && Date.now() - l.start > 12 * 3600000; });
  if (late.length) h = '<div class="card alert">تنبيه: العدّاد يعمل منذ أكثر من 12 ساعة: ' + late.map(function(l) { return esc(mname(l.machine)); }).join("، ") + '. إن نسيت إيقافه، أنهِ العمل ثم صحّح الوقت من زر تعديل.</div>' + h;
  $("view").innerHTML = h;
}

function delButton(k, id) {
  return '<button class="del" onclick="delItem(\'' + k + '\',\'' + id + '\')">' + (armed === k + id ? "تأكيد" : "حذف") + '</button>';
}
function editLog(id) { editId = id; render(); window.scrollTo(0, 0); }
function editFuel(id) { editFuelId = id; render(); window.scrollTo(0, 0); }
function setDate(d) { repDate = d; armed = null; render(); }

// تحديث العدّاد دون إعادة رسم الصفحة حتى لا تُمسح الحقول
setInterval(function() {
  var els = document.querySelectorAll("[data-live]");
  for (var i = 0; i < els.length; i++) {
    var l = findById(S.logs, els[i].getAttribute("data-live"));
    if (l) els[i].textContent = hm(mins(l));
  }
}, 15000);

/* ===== الطباعة ===== */
function table(head, rows) {
  return '<table><tr>' + head.map(function(x) { return '<th>' + x + '</th>'; }).join("") + '</tr>' +
    (rows.length ? rows.map(function(r) { return '<tr>' + r.map(function(c) { return '<td>' + esc(c) + '</td>'; }).join("") + '</tr>'; }).join("")
                 : '<tr><td colspan="' + head.length + '">لا توجد بيانات</td></tr>') + '</table>';
}
function buildReport() {
  var W = findById(works(), work), T = getTotals();
  var logs = S.logs.filter(function(l) { return l.work === work && l.end && (!repDate || day(l.start) === repDate); }).sort(function(a, b) { return a.start - b.start; });
  var fuel = S.fuel.filter(function(f) { return f.work === work && (!repDate || f.date === repDate); }).sort(function(a, b) { return a.date.localeCompare(b.date); });
  var min = T.reduce(function(a, t) { return a + t.min; }, 0), lit = T.reduce(function(a, t) { return a + t.lit; }, 0);
  $("print").innerHTML =
    '<div class="phead"><img src="icon-192.png" alt=""><div><h1>قصي</h1><div>تقرير الآليات والمحروقات</div></div></div>' +
    '<p>المشروع: <b>' + esc(W.name) + '</b><br>الفترة: ' + (repDate ? esc(repDate) : "كامل المشروع") +
    '<br>الحالة: ' + (W.ended ? "انتهت الأشغال في " + esc(W.ended) : "الأشغال جارية") + '<br>تاريخ الطباعة: ' + day(Date.now()) + '</p>' +
    '<h2>الملخص</h2>' + table(["الآلية", "الأيام", "الساعات", "اللترات", "لتر/ساعة"],
      T.map(function(t) { return [t.name, t.days, hmShort(t.min), num(t.lit), t.rate === null ? "–" : num(t.rate)]; })) +
    '<p><b>مجموع الساعات: ' + hmShort(min) + ' · مجموع الوقود: ' + num(lit) + ' لتر</b></p>' +
    '<h2>سجل المواقيت</h2>' + table(["التاريخ", "الآلية", "من", "إلى", "استراحة (د)", "المدة", "السبب"],
      logs.map(function(l) { return [day(l.start), mname(l.machine), clock(l.start), clock(l.end), l.pause || 0, hmShort(mins(l)), l.reason || ""]; })) +
    '<h2>سجل الوقود</h2>' + table(["التاريخ", "الآلية", "اللترات", "رقم الوصل"],
      fuel.map(function(f) { return [f.date, mname(f.machine), num(f.liters), f.receipt || ""]; })) +
    '<div class="sign"><span>توقيع المراقب:</span><span>توقيع المسؤول:</span></div>';
}
function printReport() {
  buildReport();
  if (window.KPrint) window.KPrint.print("تقرير قصي " + day(Date.now()), function() {}, function() { say("تعذرت الطباعة"); });
  else if (window.cordova) say("الطباعة غير مضافة في هذه النسخة");
  else window.print();
}

/* ===== النسخ الاحتياطي ===== */
function backupHtml() {
  return '<h2>النسخ الاحتياطي</h2><div class="card"><p class="mut">انسخ النص واحفظه في رسالة لنفسك أو في بريدك. للاسترجاع ألصقه هنا ثم اضغط استرجاع.</p>' +
    '<label>نص النسخة<textarea id="bk" rows="4" dir="ltr"></textarea></label>' +
    '<div class="row"><button onclick="makeBackup()">إنشاء ونسخ</button><button onclick="restoreBackup()">استرجاع</button></div></div>';
}
function makeBackup() {
  var el = $("bk");
  el.value = JSON.stringify(S);
  el.select();
  var manual = function() { say("النص محدد، انسخه يدوياً"); };
  if (navigator.clipboard) navigator.clipboard.writeText(el.value).then(function() { say("تم النسخ. ألصقه في مكان آمن"); }, manual);
  else manual();
}
function cleanData(d) {
  var id = /^[A-Za-z0-9_-]+$/, date = /^\d{4}-\d{2}-\d{2}$/;
  var str = function(v) { return typeof v === "string" ? v : ""; };
  if (!d || ![d.works, d.machines, d.logs, d.fuel].every(Array.isArray)) throw new Error("format");
  var ok = function(c) { if (!c) throw new Error("record"); };
  return {
    works: d.works.map(function(w) { ok(id.test(w.id)); return { id: w.id, name: str(w.name), ended: date.test(w.ended) ? w.ended : "" }; }),
    machines: d.machines.map(function(m) { ok(id.test(m.id)); return { id: m.id, name: str(m.name), driver: str(m.driver) }; }),
    logs: d.logs.map(function(l) { ok(id.test(l.id) && id.test(l.work) && id.test(l.machine) && l.start > 0); return { id: l.id, work: l.work, machine: l.machine, start: Number(l.start), end: Number(l.end) || 0, pause: Number(l.pause) || 0, pausedAt: Number(l.pausedAt) || 0, reason: str(l.reason) }; }),
    fuel: d.fuel.map(function(f) { ok(id.test(f.id) && id.test(f.work) && id.test(f.machine) && date.test(f.date)); return { id: f.id, work: f.work, machine: f.machine, date: f.date, liters: Number(f.liters) || 0, receipt: str(f.receipt) }; })
  };
}
function restoreBackup() {
  var d;
  try { d = cleanData(JSON.parse($("bk").value)); } catch (e) { return say("النص غير صالح أو ناقص"); }
  if (!confirm("سيتم استبدال البيانات الحالية بالنسخة. متابعة؟")) return;
  S = d; work = "main"; repDate = ""; save(); render(); say("تم استرجاع البيانات");
}

load();
render();
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0 && !window.cordova) navigator.serviceWorker.register("sw.js");
