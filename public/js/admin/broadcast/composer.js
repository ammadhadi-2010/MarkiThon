function saBcTargetMode() {
    return (document.getElementById('saBcTarget') || {}).value || 'all';
}

function saBcSelectedShops() {
    return [...document.querySelectorAll('#saBcShopPick input:checked')].map((box) => Number(box.value));
}

function saBcPayload() {
    const channel = document.getElementById('saBcChannel').value;
    const target = saBcTargetMode();
    const body = {
        channel,
        message: document.getElementById('saBcMessage').value,
        subject: document.getElementById('saBcSubject').value,
        senderIdentifier: document.getElementById('saBcSender').value
    };
    if (target === 'all') body.all = true;
    else if (target === 'group') body.groupId = Number(document.getElementById('saBcGroupPick').value);
    else body.shopIds = saBcSelectedShops();
    return body;
}

function saPaintBcComposer() {
    const root = document.getElementById('saBcComposer');
    if (!root) return;
    const groupOpts = saBcGroups.map((row) =>
        `<option value="${row.id}">${saText(row.name)}</option>`).join('');
    const shopBoxes = saBcShops.map((row) =>
        `<label><input type="checkbox" value="${row.shopId}"> ${saText(row.shopName)}</label>`).join('');
    root.innerHTML = `
        <section class="sa-card sa-bc-composer">
            <h3>Composer</h3>
            <label>Send to
                <select id="saBcTarget">
                    <option value="all">All shopkeepers</option>
                    <option value="group">A group</option>
                    <option value="shops">Selected shops</option>
                </select>
            </label>
            <label id="saBcGroupWrap" hidden>Group
                <select id="saBcGroupPick">${groupOpts || '<option value="">No groups</option>'}</select>
            </label>
            <div id="saBcShopWrap" class="sa-bc-shops" hidden>${shopBoxes || '<p class="sa-muted">No shops</p>'}</div>
            <label>Channel
                <select id="saBcChannel">
                    <option value="email">MarkiThon Email</option>
                    <option value="whatsapp">WhatsApp</option>
                </select>
            </label>
            <label>Admin sender (email or WhatsApp number)
                <input id="saBcSender" autocomplete="off" value="${saText(saBcMeta.fromEmail || saBcMeta.fromWhatsapp)}">
            </label>
            <p class="sa-muted" id="saBcChanNote"></p>
            <label>Email subject<input id="saBcSubject" autocomplete="off" value="MarkiThon notice"></label>
            <label>Message<textarea id="saBcMessage" placeholder="Write the notice…"></textarea></label>
            <div class="sa-bc-preview" id="saBcPreview">Preview appears here.</div>
            <div class="sa-bc-actions">
                <button type="button" class="ghost" id="saBcPreviewBtn">Preview</button>
                <button type="button" class="sa-add" id="saBcSend">Send</button>
            </div>
            <p class="sa-note-line" id="saBcNote"></p>
        </section>`;
    const paintNote = () => {
        const channel = document.getElementById('saBcChannel').value;
        const note = document.getElementById('saBcChanNote');
        if (channel === 'email') {
            note.textContent = saBcMeta.smtpReady
                ? 'Uses configured MarkiThon SMTP.'
                : 'SMTP is not configured. Email send will be blocked.';
        } else {
            note.textContent = saBcMeta.whatsappApiReady
                ? 'Uses configured WhatsApp API.'
                : 'No WhatsApp API. Send will return wa.me links.';
        }
        document.getElementById('saBcSender').value = channel === 'email'
            ? (saBcMeta.fromEmail || '')
            : (saBcMeta.fromWhatsapp || document.getElementById('saBcSender').value);
    };
    const syncTarget = () => {
        const mode = saBcTargetMode();
        document.getElementById('saBcGroupWrap').hidden = mode !== 'group';
        document.getElementById('saBcShopWrap').hidden = mode !== 'shops';
    };
    document.getElementById('saBcTarget').addEventListener('change', syncTarget);
    document.getElementById('saBcChannel').addEventListener('change', paintNote);
    document.getElementById('saBcMessage').addEventListener('input', () => {
        document.getElementById('saBcPreview').textContent =
            document.getElementById('saBcMessage').value || 'Preview appears here.';
    });
    document.getElementById('saBcPreviewBtn').addEventListener('click', () => {
        document.getElementById('saBcPreview').textContent =
            document.getElementById('saBcMessage').value || 'Preview appears here.';
    });
    document.getElementById('saBcSend').addEventListener('click', () => {
        saBcSend().catch((err) => {
            document.getElementById('saBcNote').textContent = err.message;
        });
    });
    paintNote();
    syncTarget();
}

async function saBcSend() {
    const note = document.getElementById('saBcNote');
    const response = await fetch('/api/admin/broadcast/send', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saBcPayload())
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Could not send.');
    note.textContent = data.message || 'Broadcast saved.';
    if (Array.isArray(data.links) && data.links.length) {
        data.links.slice(0, 3).forEach((row) => window.open(row.url, '_blank', 'noopener'));
    }
    await saMountBroadcast();
}
