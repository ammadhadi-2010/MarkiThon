function saPaintBcLogs() {
    const root = document.getElementById('saBcLogs');
    if (!root) return;
    const rows = saBcLogs.map((row) => `<tr>
        <td>${saText(row.channel)}</td>
        <td>${saText(row.status)}</td>
        <td>${saCount(row.recipientCount)}</td>
        <td>${saText(row.groupName || '—')}</td>
        <td>${saText(row.subject || '—')}</td>
        <td>${saText(String(row.message || '').slice(0, 80))}</td>
        <td>${saText(row.senderIdentifier || '—')}</td>
        <td>${saText(typeof saBcDate === 'function' ? saBcDate(row.createdAt) : row.createdAt)}</td>
    </tr>`).join('') || '<tr><td colspan="8">No broadcasts yet.</td></tr>';
    root.innerHTML = `
        <section class="sa-card">
            <h3>Broadcast history</h3>
            <div class="sa-table"><table>
                <thead><tr>
                    <th>Channel</th><th>Status</th><th>Recipients</th><th>Group</th>
                    <th>Subject</th><th>Message</th><th>Sender</th><th>When</th>
                </tr></thead>
                <tbody>${rows}</tbody>
            </table></div>
        </section>`;
}
