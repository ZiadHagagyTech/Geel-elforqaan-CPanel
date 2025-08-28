function getInvoiceIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

async function getInvoiceData(invoiceId) {
  const ref = firebase.database().ref('invoices/' + invoiceId);
  const snapshot = await ref.once('value');
  return snapshot.val();
}

function getSemesterName(key) {
  if (key === "first") return "الفصل الدراسي الأول";
  if (key === "second") return "الفصل الدراسي الثاني";
  return "—";
}

// تحويل رقم الشهر إلى اسم شهر عربي
function getMonthName(num) {
  const months = [
    "يناير", "فبراير", "مارس", "إبريل", "مايو", "يونيو", "يوليو",
    "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];
  return months[num-1] || num;
}

// جدول أفقي للأقساط
function renderInstallmentDetails(invoice) {
  if (invoice.installmentsEnable && invoice.manualInstallments && invoice.manualInstallments.length) {
    // رأس الجدول الأفقي: رقم القسط 1،2،3...
    let headerRow = '<tr>';
    invoice.manualInstallments.forEach((v, i) => {
      headerRow += `<th>قسط ${i+1}</th>`;
    });
    headerRow += '</tr>';
    // صف القيم
    let valueRow = '<tr>';
    invoice.manualInstallments.forEach((v) => {
      valueRow += `<td>${v.amount ? v.amount + " جنيه" : "—"}</td>`;
    });
    valueRow += '</tr>';
    // صف التاريخ
    let dateRow = '<tr>';
    invoice.manualInstallments.forEach((v) => {
      let dateStr = "—";
      if (v.day && v.month && v.year) {
        dateStr = `${v.day} / ${getMonthName(v.month)} / ${v.year}`;
      }
      dateRow += `<td>${dateStr}</td>`;
    });
    dateRow += '</tr>';

    return `
      <table class="horizontal-installments-table" style="margin-bottom:0;">
        ${headerRow}
        ${valueRow}
        ${dateRow}
      </table>
    `;
  }
  return '';
}

function renderInvoice(invoice) {
  if (!invoice) {
    document.getElementById('invoiceData').innerHTML =
      "<div style='color:red;font-weight:bold;'>لم يتم العثور على الفاتورة.</div>";
    document.getElementById('footerSignatureArea').innerHTML = "";
    return;
  }

  // رقم الفاتورة أسفل "فاتورة إلكترونية"
  document.getElementById('invoiceNumberRow').innerHTML =
    invoice.invoiceNumber ? `رقم الفاتورة: ${invoice.invoiceNumber}` : "";

  // بيانات ولي الأمر ورقم الهاتف بجانب بعض، ثم سطر تاريخ التسجيل والملاحظات بجانب بعض مباشرة أسفلهم دون فراغ كبير
  let metaHtml = `
    <div class="meta-row-top">
      <span>
        اسم ولي الأمر: <b style="color:#f3706c;">${invoice.parentName}</b>
        &nbsp;|&nbsp;
        رقم الهاتف: <b style="color:#4a7f2c;">${invoice.parentPhone ? invoice.parentPhone : ""}</b>
      </span>
    </div>
    <div class="meta-row-bottom">
      <span>
        تاريخ التسجيل: <b style="color:#e44d26;">${invoice.date || ""}</b>
        ${
          invoice.note
            ? `<span class="note">&nbsp;|&nbsp;<b>ملاحظات إضافية:</b> ${invoice.note}</span>`
            : ''
        }
      </span>
    </div>
  `;
  document.getElementById('invoiceMetaBlock').innerHTML = metaHtml;

  let html = `
    <table>
      <tr>
        <th>اسم الطفل</th>
        <th>المرحلة الدراسية</th>
        <th>الفصل الدراسي</th>
        <th>رسوم التسجيل</th>
        <th>الرسوم السنوية</th>
        <th>رسوم الكتب</th>
        <th>نشاط السباحة</th>
        <th>نشاط البرمجة</th>
        <th>الإجمالي</th>
      </tr>
      ${
        (invoice.children || []).map(child => `
          <tr>
            <td>${child.name}</td>
            <td>${child.stage}</td>
            <td>${getSemesterName(child.semester)}</td>
            <td>${child.regFee ? child.regFee + " جنيه" : "0 جنيه"}</td>
            <td>${child.annualFee ? child.annualFee + " جنيه" : "0 جنيه"}</td>
            <td>${child.booksFee ? child.booksFee + " جنيه" : "0 جنيه"}</td>
            <td>${child.activityFee ? child.activityFee + " جنيه" : "0 جنيه"}</td>
            <td>${child.codingFee ? child.codingFee + " جنيه" : "0 جنيه"}</td>
            <td>${child.total ? child.total + " جنيه" : "0 جنيه"}</td>
          </tr>
        `).join('')
      }
      <tr>
        <th colspan="8" style="text-align:left;">إجمالي الفاتورة</th>
        <td style="font-weight:bold;color:#f3706c;">${invoice.total} جنيه</td>
      </tr>
    </table>
    <div class="installments-summary-row">
      <span>المدفوع عند التسجيل: <b style="color:#2a5d34;">${invoice.paidAmount || 0} جنيه</b></span>
      <span>المتبقي: <b style="color:#e44d26;">${invoice.remainingAmount || 0} جنيه</b></span>
      ${
        invoice.installmentsEnable
          ? `<span>عدد الأقساط: <b style="color:#f3706c;">${invoice.installmentMonths || 1}</b></span>`
          : ""
      }
    </div>
    ${
      invoice.installmentsEnable
        ? renderInstallmentDetails(invoice)
        : ""
    }
  `;

  document.getElementById('invoiceData').innerHTML = html;

  // التوقيع والختم أسفل جدول التقسيط مباشرة
  document.getElementById('footerSignatureArea').innerHTML = `
    <div style="height:18px;"></div>
    <div class="invoice-footer no-border-footer">
      <div class="manager-signature">
        <span class="signature-label">توقيع المدير:</span>
        <div class="signature-line"></div>
      </div>
      <div class="nursery-stamp">
        <span class="stamp-label">الختم:</span>
      </div>
    </div>
  `;
}

window.addEventListener('DOMContentLoaded', async function() {
  const invoiceId = getInvoiceIdFromUrl();
  if (!invoiceId) {
    document.getElementById('invoiceData').innerHTML =
      "<div style='color:red;font-weight:bold;'>لم يتم العثور على رقم الفاتورة!</div>";
    document.getElementById('footerSignatureArea').innerHTML = "";
    document.getElementById('invoiceNumberRow').innerHTML = "";
    document.getElementById('invoiceMetaBlock').innerHTML = "";
    return;
  }
  const invoice = await getInvoiceData(invoiceId);
  renderInvoice(invoice);
});