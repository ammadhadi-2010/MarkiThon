function qrSlipEsc(value) {
    return typeof escapeHtml === 'function' ? escapeHtml(value) : String(value || '');
}

function qrSlipProducts() {
    if (Array.isArray(window.qrSlipCatalog) && window.qrSlipCatalog.length) return window.qrSlipCatalog;
    return [];
}

function qrSlipPrice(row) {
    const n = Number(row.retailPrice || row.minSellingRate || row.wholesalePrice || 0);
    return n > 0 ? 'Rs. ' + n.toLocaleString() : '';
}

function qrSlipPayload(row) {
    const sku = String(row.sku || row.id || '').trim();
    const title = String(row.title || '').trim().slice(0, 40);
    return encodeURIComponent('MT|' + sku + '|' + title);
}

function qrSlipCardHtml(row, showPrice) {
    const sku = String(row.sku || '-');
    const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=' + qrSlipPayload(row);
    const price = showPrice ? qrSlipPrice(row) : '';
    return `<article class="qr-slip">
        <img src="${qr}" alt="QR">
        <div>
            <p class="qs-name">${qrSlipEsc(row.title || 'Item')}</p>
            <p class="qs-meta">SKU ${qrSlipEsc(sku)}</p>
            ${price ? `<p class="qs-meta">${qrSlipEsc(price)}</p>` : ''}
        </div>
    </article>`;
}

function qrSlipModalMarkup() {
    return `<div class="qr-slip-modal" id="qrSlipModal" hidden>
        <div class="qr-slip-card">
            <h3>Product QR Slips</h3>
            <p class="wl-hint">Small 38mm × 25mm cuttable labels. Tick items and set copies, then print.</p>
            <div class="qr-slip-tools">
                <label><input type="checkbox" id="qrSlipAll" autocomplete="off"> Select all</label>
                <label>Default copies
                    <input type="number" id="qrSlipCopies" min="1" max="40" value="1" autocomplete="off">
                </label>
                <label><input type="checkbox" id="qrSlipPrice" checked autocomplete="off"> Show price</label>
            </div>
            <div class="qr-slip-list" id="qrSlipList"></div>
            <div class="qr-slip-actions">
                <button type="button" class="ghost" id="qrSlipClose">Close</button>
                <button type="button" class="primary" id="qrSlipPrint">Print slips</button>
            </div>
        </div>
    </div>`;
}

function paintQrSlipList(selectAll) {
    const host = document.getElementById('qrSlipList');
    if (!host) return;
    const fallback = Math.min(40, Math.max(1, Number(document.getElementById('qrSlipCopies')?.value) || 1));
    const rows = qrSlipProducts();
    if (!rows.length) {
        host.innerHTML = '<p class="wl-hint">No stock-in items to print.</p>';
        return;
    }
    host.innerHTML = rows.map((row) => {
        const copies = Math.min(40, Math.max(1, Number(row.copies) || fallback));
        const on = selectAll ? ' checked' : '';
        return `<label class="qr-slip-row">
            <input type="checkbox" data-qrslip="${qrSlipEsc(row.id)}"${on} autocomplete="off">
            <div><strong>${qrSlipEsc(row.title)}</strong><span>${qrSlipEsc(row.sku || 'No SKU')}</span></div>
            <input type="number" min="1" max="40" value="${copies}" data-qrcopies="${qrSlipEsc(row.id)}" autocomplete="off">
        </label>`;
    }).join('');
}

function selectedQrSlips() {
    const showPrice = Boolean(document.getElementById('qrSlipPrice')?.checked);
    const cards = [];
    document.querySelectorAll('#qrSlipList [data-qrslip]:checked').forEach((box) => {
        const row = qrSlipProducts().find((p) => String(p.id) === String(box.dataset.qrslip));
        if (!row) return;
        const copiesInput = document.querySelector('[data-qrcopies="' + box.dataset.qrslip + '"]');
        const copies = Math.min(40, Math.max(1, Number(copiesInput && copiesInput.value) || 1));
        for (let i = 0; i < copies; i += 1) cards.push(qrSlipCardHtml(row, showPrice));
    });
    return cards.join('');
}

function printQrSlipSheet(inner) {
    if (typeof printHtmlFrame !== 'function') return showToast('Print helper is not ready.');
    const css = `<style>
      @page { size: A4; margin: 8mm; }
      .printable-area { width: 194mm !important; padding: 0 !important; font-family: Arial, sans-serif; }
      .printable-area .qr-slip-sheet { display: flex; flex-wrap: wrap; gap: 2mm; width: 100%; }
      .printable-area .qr-slip {
        box-sizing: border-box; width: 38mm; height: 25mm; margin: 0;
        display: grid; grid-template-columns: 16mm 1fr; gap: 1.2mm; align-items: center;
        border: 0.35mm dashed #64748b; border-radius: 1mm; padding: 1.2mm;
        background: #fff; color: #111; overflow: hidden; break-inside: avoid; page-break-inside: avoid;
      }
      .printable-area .qr-slip img { width: 16mm; height: 16mm; object-fit: contain; }
      .printable-area .qr-slip p { margin: 0; line-height: 1.15; }
      .printable-area .qs-name { font-size: 7.2pt; font-weight: 700; max-height: 16pt; overflow: hidden; }
      .printable-area .qs-meta { font-size: 6pt; color: #334155; }
    </style>`;
    printHtmlFrame(css + `<div class="printable-area"><div class="qr-slip-sheet">${inner}</div></div>`, {
        mode: 'a4',
        title: 'Product QR Slips'
    });
}

function printQrSlips() {
    const inner = selectedQrSlips();
    if (!inner) return showToast('Select at least one product.');
    printQrSlipSheet(inner);
}

function openQrSlipModalWithRows(rows) {
    const modal = document.getElementById('qrSlipModal');
    if (!modal) return;
    window.qrSlipCatalog = Array.isArray(rows) ? rows : [];
    paintQrSlipList(true);
    const all = document.getElementById('qrSlipAll');
    if (all) all.checked = true;
    modal.hidden = false;
}

function closeQrSlipModal() {
    const modal = document.getElementById('qrSlipModal');
    if (modal) modal.hidden = true;
}

function bindProductQrSlips() {
    if (!document.getElementById('qrSlipModal')) {
        document.body.insertAdjacentHTML('beforeend', qrSlipModalMarkup());
        document.getElementById('qrSlipClose').addEventListener('click', closeQrSlipModal);
        document.getElementById('qrSlipPrint').addEventListener('click', printQrSlips);
        document.getElementById('qrSlipModal').addEventListener('click', (event) => {
            if (event.target.id === 'qrSlipModal') closeQrSlipModal();
        });
        document.getElementById('qrSlipAll').addEventListener('change', (event) => {
            document.querySelectorAll('#qrSlipList [data-qrslip]').forEach((box) => {
                box.checked = event.target.checked;
            });
        });
        document.getElementById('qrSlipCopies').addEventListener('change', () => {
            const copies = Math.min(40, Math.max(1, Number(document.getElementById('qrSlipCopies').value) || 1));
            document.querySelectorAll('#qrSlipList [data-qrcopies]').forEach((input) => {
                input.value = copies;
            });
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindProductQrSlips);
} else {
    bindProductQrSlips();
}
