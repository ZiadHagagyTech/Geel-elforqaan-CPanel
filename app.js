const FIXED_REGFEE = 200;
const FIXED_ANNUAL_FEE = 3500;
const FIXED_BOOKS_FEE = 500;
const FIXED_ACTIVITY = 400;
const FIXED_CODING_ACTIVITY = 300;

const SEMESTER_OPTIONS = [
  { value: "first", label: "الفصل الدراسي الأول" },
  { value: "second", label: "الفصل الدراسي الثاني" }
];

// توليد الأيام والشهور والسنين للقسط
function getDaysOptions() {
  let opts = '';
  for (let i = 1; i <= 31; i++) opts += `<option value="${i}">${i}</option>`;
  return opts;
}
function getMonthsOptions() {
  const months = [
    "يناير", "فبراير", "مارس", "إبريل", "مايو", "يونيو", "يوليو",
    "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];
  return months.map((m, i) => `<option value="${i+1}">${m}</option>`).join('');
}
function getYearsOptions() {
  const currentYear = new Date().getFullYear();
  let opts = '';
  for (let y = currentYear; y <= currentYear + 5; y++) opts += `<option value="${y}">${y}</option>`;
  return opts;
}

// Navbar
document.querySelectorAll('.navbar-link').forEach(link => {
  if (window.location.pathname.endsWith(link.getAttribute('href'))) {
    link.classList.add('active');
  } else {
    link.classList.remove('active');
  }
});

function showStep(id) {
  document.querySelectorAll('.wizard-step').forEach(step => step.style.display = 'none');
  const el = document.getElementById(id);
  if (el) el.style.display = '';
  updateLiveInvoice();
  setLiveListeners();
}

document.getElementById('toStep2').onclick = function() {
  if (!document.getElementById('parentName').value.trim()) {
    alert('يرجى إدخال اسم ولي الأمر');
    return;
  }
  if (!document.getElementById('parentPhone').value.trim()) {
    alert('يرجى إدخال رقم الهاتف');
    return;
  }
  showStep('step2');
};
document.getElementById('backToStep1').onclick = function() { showStep('step1'); };
document.getElementById('toStep3').onclick = function() {
  let valid = true;
  document.querySelectorAll('.childName').forEach(input => {
    if (!input.value.trim()) valid = false;
  });
  if (!valid) { alert('يرجى إدخال أسماء جميع الأطفال'); return; }
  renderChildrenDetailsFields();
  showStep('step3');
};
document.getElementById('backToStep2').onclick = function() { showStep('step2'); };
document.getElementById('toStep4').onclick = function() {
  let valid = true;
  document.querySelectorAll('.child-detail-group').forEach(group => {
    if (!group.querySelector('.stage-input').value.trim()) valid = false;
    if (!group.querySelector('.semester-select').value) valid = false;
  });
  if (!valid) { alert('يرجى إدخال المرحلة والفصل لكل طفل'); return; }
  renderReview();
  showStep('step4');
};
document.getElementById('backToStep3').onclick = function() { showStep('step3'); };

// إضافة/حذف طفل
document.getElementById('addChildBtn').onclick = function() {
  const childrenFields = document.getElementById('childrenFields');
  const childCount = childrenFields.querySelectorAll('.child-group').length;
  const div = document.createElement('div');
  div.className = 'form-group child-group';
  div.innerHTML = `
    <label>اسم الطفل <span class="child-number">${childCount+1}</span></label>
    <input type="text" name="childName[]" class="childName" required />
  `;
  childrenFields.appendChild(div);
  document.getElementById('removeChildBtn').style.display = (childCount+1 > 1) ? 'inline-block' : 'none';
  updateLiveInvoice();
  setLiveListeners();
};
document.getElementById('removeChildBtn').onclick = function() {
  const childrenFields = document.getElementById('childrenFields');
  const childGroups = childrenFields.querySelectorAll('.child-group');
  if (childGroups.length > 1) {
    childrenFields.removeChild(childGroups[childGroups.length-1]);
    document.getElementById('removeChildBtn').style.display = (childGroups.length-1 > 1) ? 'inline-block' : 'none';
    updateLiveInvoice();
    setLiveListeners();
  }
};

// توليد تفاصيل الطفل
function renderChildrenDetailsFields() {
  const childrenFields = document.getElementById('childrenFields');
  const childNames = Array.from(childrenFields.querySelectorAll('.childName')).map(i=>i.value.trim());
  const detailsDiv = document.getElementById('childrenDetailsFields');
  detailsDiv.innerHTML = '';
  childNames.forEach((name, idx) => {
    detailsDiv.innerHTML += `
      <div class="form-group child-detail-group">
        <div class="child-detail-title">الطفل (${idx+1}): <span>${name}</span></div>
        <label>المرحلة الدراسية</label>
        <input type="text" class="stage-input" required placeholder="اكتب المرحلة الدراسية" />
        <label>الفصل الدراسي</label>
        <select class="semester-select" required>
          <option value="">اختر الفصل الدراسي</option>
          ${SEMESTER_OPTIONS.map(opt=>`<option value="${opt.value}">${opt.label}</option>`).join('')}
        </select>
        <label>
          <input type="checkbox" class="activity-checkbox" value="1" style="width:auto;display:inline-block;"/>
          نشاط السباحة (${FIXED_ACTIVITY} جنيه شهرياً)
        </label>
        <label>
          <input type="checkbox" class="coding-checkbox" value="1" style="width:auto;display:inline-block;"/>
          نشاط تعليم البرمجة (${FIXED_CODING_ACTIVITY} جنيه شهرياً)
        </label>
      </div>
    `;
  });
  updateLiveInvoice();
  setLiveListeners();
}

// مراجعة البيانات النهائية
function renderReview() {
  const parentName = document.getElementById('parentName').value.trim();
  const parentPhone = document.getElementById('parentPhone').value.trim();
  const note = document.getElementById('invoiceNote')?.value?.trim() || '';
  const childNames = Array.from(document.querySelectorAll('.childName')).map(i=>i.value.trim());
  const children = [];
  document.querySelectorAll('.child-detail-group').forEach((group, idx) => {
    children.push({
      name: childNames[idx],
      stage: group.querySelector('.stage-input').value.trim(),
      semester: group.querySelector('.semester-select').value,
      activity: group.querySelector('.activity-checkbox').checked,
      coding: group.querySelector('.coding-checkbox').checked
    });
  });

  let total = 0;
  let reviewHtml = `<div><strong>اسم ولي الأمر: </strong> ${parentName}</div>`;
  reviewHtml += `<div><strong>رقم الهاتف: </strong> ${parentPhone}</div>`;
  if (note) reviewHtml += `<div><strong>ملاحظات:</strong> ${note}</div>`;
  reviewHtml += `<div><strong>عدد الأطفال:</strong> ${children.length}</div>`;
  reviewHtml += `<ol>`;
  children.forEach((child, idx) => {
    let reg = FIXED_REGFEE;
    let annual = FIXED_ANNUAL_FEE;
    let books = FIXED_BOOKS_FEE;
    let activity = child.activity ? FIXED_ACTIVITY : 0;
    let coding = child.coding ? FIXED_CODING_ACTIVITY : 0;
    let semesterText = SEMESTER_OPTIONS.find(s=>s.value===child.semester)?.label || '';
    reviewHtml += `<li>
      <div>اسم الطفل: <strong>${child.name}</strong></div>
      <div>المرحلة الدراسية: ${child.stage}</div>
      <div>الفصل الدراسي: ${semesterText}</div>
      <div>رسوم التسجيل: ${reg} جنيه</div>
      <div>الرسوم السنوية للحضانة: ${annual} جنيه</div>
      <div>رسوم الكتب الدراسية: ${books} جنيه</div>
      <div>نشاط السباحة الشهري: ${activity} جنيه</div>
      <div>نشاط البرمجة الشهري: ${coding} جنيه</div>
      <div style="font-weight:bold;">الإجمالي: ${reg+annual+books+activity+coding} جنيه</div>
    </li>`;
    total += reg+annual+books+activity+coding;
  });
  reviewHtml += `</ol>`;
  reviewHtml += `<div style="font-size:1.14rem;font-weight:bold;border-top:1px dashed #ffa;padding-top:8px;margin-top:7px;">إجمالي الفاتورة: ${total} جنيه</div>`;
  document.getElementById('reviewData').innerHTML = reviewHtml;
  updateLiveInvoice();
}

// جمع البيانات من الحقول
function getWizardData() {
  const parentName = document.getElementById('parentName')?.value.trim() || '';
  const parentPhone = document.getElementById('parentPhone')?.value.trim() || '';
  const note = document.getElementById('invoiceNote')?.value?.trim() || '';
  let childNames = [];
  if (document.getElementById('childrenFields')) {
    childNames = Array.from(document.getElementById('childrenFields').querySelectorAll('.childName')).map(i=>i.value.trim());
  }
  const children = [];
  if (document.getElementById('childrenDetailsFields')) {
    document.getElementById('childrenDetailsFields').querySelectorAll('.child-detail-group').forEach((group, idx) => {
      children.push({
        name: childNames[idx] || '',
        stage: group.querySelector('.stage-input')?.value.trim() || '',
        semester: group.querySelector('.semester-select')?.value || '',
        activity: group.querySelector('.activity-checkbox')?.checked || false,
        coding: group.querySelector('.coding-checkbox')?.checked || false
      });
    });
  }
  // جمع بيانات الأقساط
  let installments = [];
  if (document.getElementById('manualInstallmentsContainer')) {
    Array.from(document.querySelectorAll('.installment-amount')).forEach((el, i) => {
      const amount = el.value;
      const day = document.getElementById('installmentDay_'+i)?.value || '';
      const month = document.getElementById('installmentMonth_'+i)?.value || '';
      const year = document.getElementById('installmentYear_'+i)?.value || '';
      installments.push({ amount, day, month, year });
    });
  }
  return { parentName, parentPhone, children, note, installments };
}

// حقول الأقساط مع قيمة وتاريخ منفصل
function updateInstallmentFields() {
  const total = getTotalInvoiceAmount();
  const paid = Number(document.getElementById('paidAmount')?.value) || 0;
  const enable = document.getElementById('installmentsEnable')?.checked;
  const months = Number(document.getElementById('installmentMonths')?.value) || 1;
  const remain = Math.max(total - paid, 0);

  if (document.getElementById('installmentFields')) {
    document.getElementById('installmentFields').style.display = enable ? 'block' : 'none';
    let remainEl = document.getElementById('remainingAfterPaid');
    if (!remainEl) {
      remainEl = document.createElement('div');
      remainEl.id = 'remainingAfterPaid';
      remainEl.style = "margin-bottom:10px; font-weight:bold; color:#e44d26;";
      document.getElementById('installmentFields').prepend(remainEl);
    }
    remainEl.textContent = enable ? `المبلغ المتبقي بعد دفع المقدم: ${remain} جنيه` : '';

    let container = document.getElementById('manualInstallmentsContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'manualInstallmentsContainer';
      document.getElementById('installmentFields').appendChild(container);
    }
    container.innerHTML = '';
    if (enable) {
      for (let i = 0; i < months; i++) {
        container.innerHTML += `
          <div class="installment-row-custom">
            <label>قيمة القسط رقم ${i+1}:</label>
            <input type="number" class="installment-amount" id="installmentAmount_${i}" min="0" value="" />
            <label>تاريخ القسط:</label>
            <select id="installmentDay_${i}" class="installment-day">${getDaysOptions()}</select>
            <select id="installmentMonth_${i}" class="installment-month">${getMonthsOptions()}</select>
            <select id="installmentYear_${i}" class="installment-year">${getYearsOptions()}</select>
          </div>
        `;
      }
    }
  }
  updateLiveInvoice();
}

function getTotalInvoiceAmount() {
  const children = getWizardData().children;
  let total = 0;
  children.forEach(child => {
    let reg = FIXED_REGFEE;
    let annual = FIXED_ANNUAL_FEE;
    let books = FIXED_BOOKS_FEE;
    let activity = child.activity ? FIXED_ACTIVITY : 0;
    let coding = child.coding ? FIXED_CODING_ACTIVITY : 0;
    total += reg+annual+books+activity+coding;
  });
  return total;
}

// معاينة الإيصال المصغر
function renderMiniInvoice(targetId) {
  const { parentName, parentPhone, children, note, installments } = getWizardData();
  let total = 0;
  const paidAmount = Number(document.getElementById('paidAmount')?.value) || 0;
  const remainValue = Math.max(getTotalInvoiceAmount() - paidAmount, 0);
  let html = `
    <div class="mini-header">
      <img src="logo.png" class="mini-logo" alt="شعار الحضانة"/>
      <div>
        <span class="mini-title">دار جيـــل الفرقـــان</span>
        <span class="mini-desc">برحمة القرآن نرعي قلوبهم الصغيرة</span>
      </div>
    </div>
    <hr/>
    <div class="mini-content">
      <div><b>ولي الأمر:</b> ${parentName}</div>
      <div><b>رقم الهاتف:</b> ${parentPhone}</div>
      ${note ? `<div><b>ملاحظات:</b> ${note}</div>` : ''}
      <div><b>عدد الأطفال:</b> ${children.length}</div>
      <table>
        <tr>
          <th>اسم الطفل</th>
          <th>المرحلة</th>
          <th>الفصل الدراسي</th>
          <th>رسوم التسجيل</th>
          <th>الرسوم السنوية</th>
          <th>رسوم الكتب</th>
          <th>سباحة</th>
          <th>برمجة</th>
          <th>الإجمالي</th>
        </tr>
        ${
          children.map(c=>{
            let reg = FIXED_REGFEE;
            let annual = FIXED_ANNUAL_FEE;
            let books = FIXED_BOOKS_FEE;
            let activity = c.activity ? FIXED_ACTIVITY : 0;
            let coding = c.coding ? FIXED_CODING_ACTIVITY : 0;
            let semesterText = SEMESTER_OPTIONS.find(s=>s.value===c.semester)?.label || '';
            let t = reg+annual+books+activity+coding;
            total+=t;
            return `<tr>
              <td>${c.name}</td>
              <td>${c.stage}</td>
              <td>${semesterText}</td>
              <td>${reg}ج</td>
              <td>${annual}ج</td>
              <td>${books}ج</td>
              <td>${activity}ج</td>
              <td>${coding}ج</td>
              <td>${t}ج</td>
            </tr>`;
          }).join('')
        }
      </table>
      <div class="mini-total">الإجمالي: ${total} جنيه</div>
      <div style="margin-top:7px;font-size:1.01rem;">
        <span>المدفوع الآن: <b>${paidAmount} جنيه</b></span><br>
        <span>المتبقي: <b>${remainValue} جنيه</b></span><br>
        ${
          document.getElementById('installmentsEnable')?.checked && installments.length ?
            `<span>تفاصيل الأقساط:</span>
             <ul style="padding-right:12px;">
             ${
                installments.map((el, i) =>
                  `<li>قسط رقم ${i+1}: <b>${el.amount ? el.amount + " جنيه" : "—"}</b> بتاريخ <b>${el.day}/${el.month}/${el.year}</b></li>`
                ).join('')
             }
             </ul>`
          : ''
        }
      </div>
    </div>
  `;
  if (document.getElementById(targetId))
    document.getElementById(targetId).innerHTML = html;
}

function updateLiveInvoice() {
  renderMiniInvoice('liveInvoice');
  renderMiniInvoice('sideLiveInvoice');
}

function setLiveListeners() {
  document.getElementById('parentName')?.addEventListener('input', updateLiveInvoice);
  document.getElementById('parentPhone')?.addEventListener('input', updateLiveInvoice);

  if (document.getElementById('childrenFields')) {
    document.getElementById('childrenFields').querySelectorAll('.childName').forEach(inp=>{
      inp.addEventListener('input', updateLiveInvoice);
    });
  }
  if (document.getElementById('childrenDetailsFields')) {
    document.getElementById('childrenDetailsFields').querySelectorAll('.stage-input').forEach(inp=>{
      inp.addEventListener('input', updateLiveInvoice);
    });
    document.getElementById('childrenDetailsFields').querySelectorAll('.semester-select').forEach(sel=>{
      sel.addEventListener('change', updateLiveInvoice);
    });
    document.getElementById('childrenDetailsFields').querySelectorAll('.activity-checkbox').forEach(chk=>{
      chk.addEventListener('change', updateLiveInvoice);
    });
    document.getElementById('childrenDetailsFields').querySelectorAll('.coding-checkbox').forEach(chk=>{
      chk.addEventListener('change', updateLiveInvoice);
    });
  }
  document.getElementById('paidAmount')?.addEventListener('input', function(){
    updateInstallmentFields(); updateLiveInvoice();
  });
  document.getElementById('installmentsEnable')?.addEventListener('change', function(){
    updateInstallmentFields(); updateLiveInvoice();
  });
  document.getElementById('installmentMonths')?.addEventListener('input', function(){
    updateInstallmentFields(); updateLiveInvoice();
  });
  Array.from(document.querySelectorAll('.installment-amount')).forEach(inp=>{
    inp.addEventListener('input', updateLiveInvoice);
  });
  Array.from(document.querySelectorAll('.installment-day')).forEach(inp=>{
    inp.addEventListener('input', updateLiveInvoice);
  });
  Array.from(document.querySelectorAll('.installment-month')).forEach(inp=>{
    inp.addEventListener('input', updateLiveInvoice);
  });
  Array.from(document.querySelectorAll('.installment-year')).forEach(inp=>{
    inp.addEventListener('input', updateLiveInvoice);
  });
}

document.addEventListener('DOMContentLoaded', function() {
  showStep('step1');
  updateInstallmentFields();
  updateLiveInvoice();
  setLiveListeners();
});

async function getNextInvoiceNumberUnique() {
  const ref = firebase.database().ref('settings/invoiceNumber');
  let invoiceNumber;
  await ref.transaction(current => {
    let val = (typeof current === 'number' && current >= 101) ? current : 101;
    invoiceNumber = val;
    return val + 1;
  });
  const invoicesRef = firebase.database().ref('invoices');
  let tryCount = 0;
  while (true) {
    const snap = await invoicesRef.orderByChild('invoiceNumber').equalTo(invoiceNumber).once('value');
    if (!snap.exists()) break;
    invoiceNumber++;
    tryCount++;
    if (tryCount > 20) {
      throw new Error("حدث خطأ في توليد رقم الفاتورة الفريد");
    }
  }
  await ref.set(invoiceNumber+1);
  return invoiceNumber;
}

document.getElementById('submitInvoiceBtn').onclick = async function() {
  document.getElementById('invoiceError').textContent = '';
  try {
    const parentName = document.getElementById('parentName').value.trim();
    const parentPhone = document.getElementById('parentPhone').value.trim();
    const note = document.getElementById('invoiceNote')?.value?.trim() || '';
    const childrenFields = document.querySelectorAll('.childName');
    const childNames = Array.from(childrenFields).map(i=>i.value.trim());
    const children = [];
    document.querySelectorAll('.child-detail-group').forEach((group, idx) => {
      children.push({
        name: childNames[idx],
        stage: group.querySelector('.stage-input').value.trim(),
        semester: group.querySelector('.semester-select').value,
        activity: group.querySelector('.activity-checkbox').checked,
        coding: group.querySelector('.coding-checkbox').checked
      });
    });
    let invoiceData = {
      parentName,
      parentPhone,
      children,
      date: new Date().toLocaleDateString('ar-EG'),
      nursery: "دار جيـــل الفرقـــان",
      note: note
    };
    invoiceData.children.forEach(child=>{
      child.regFee = FIXED_REGFEE;
      child.annualFee = FIXED_ANNUAL_FEE;
      child.booksFee = FIXED_BOOKS_FEE;
      child.activityFee = child.activity?FIXED_ACTIVITY:0;
      child.codingFee = child.coding?FIXED_CODING_ACTIVITY:0;
      child.total = child.regFee+child.annualFee+child.booksFee+child.activityFee+child.codingFee;
    });
    invoiceData.total = invoiceData.children.reduce((sum,c)=>sum+c.total,0);

    invoiceData.paidAmount = Number(document.getElementById('paidAmount').value)||0;
    invoiceData.remainingAmount = Math.max(invoiceData.total - invoiceData.paidAmount, 0);
    invoiceData.installmentsEnable = document.getElementById('installmentsEnable').checked;
    invoiceData.installmentMonths = invoiceData.installmentsEnable ? Number(document.getElementById('installmentMonths').value)||1 : 0;
    // الأقساط مع القيمة والتاريخ المفصل
    invoiceData.manualInstallments = [];
    if (invoiceData.installmentsEnable) {
      Array.from(document.querySelectorAll('.installment-amount')).forEach((el, i) => {
        const amount = el.value;
        const day = document.getElementById('installmentDay_'+i)?.value || '';
        const month = document.getElementById('installmentMonth_'+i)?.value || '';
        const year = document.getElementById('installmentYear_'+i)?.value || '';
        invoiceData.manualInstallments.push({ amount, day, month, year });
      });
    }

    invoiceData.invoiceNumber = await getNextInvoiceNumberUnique();

    const ref = firebase.database().ref('invoices').push();
    await ref.set(invoiceData);
    window.location.href = `invoice.html?id=${ref.key}`;
  } catch (err) {
    document.getElementById('invoiceError').textContent = "حدث خطأ في إصدار الفاتورة. يرجى المحاولة مرة أخرى.";
  }
};




// تعطيل الزر الأيمن
document.addEventListener("contextmenu", function (e) {
  e.preventDefault();
});

// تعطيل اختصارات F12 و Ctrl+Shift+I و Ctrl+Shift+J و Ctrl+U
document.addEventListener("keydown", function (e) {
  if (e.key === "F12" || 
      (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "J")) || 
      (e.ctrlKey && e.key === "U")) {
      e.preventDefault();
  }
});