let dashBarPoints = [];
let dashHighlight = '';

function dashMoneyShort(value) {
    const n = Number(value) || 0;
    if (n >= 1000) return `${Math.round(n / 1000)}K`;
    return String(Math.round(n));
}

function dashBarContext(canvas) {
    const parent = canvas.parentElement;
    canvas.style.width = '100%';
    canvas.style.height = '240px';
    const w = Math.max(parent ? parent.clientWidth : 0, 240);
    const h = 240;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
}

function dashAxisMax(max) {
    if (max <= 0) return 1000;
    const pow = Math.pow(10, Math.floor(Math.log10(max)));
    return Math.ceil(max / pow) * pow;
}

function drawDashCallout(ctx, x, y, text) {
    ctx.font = '600 11px Segoe UI';
    const tw = ctx.measureText(text).width;
    const bw = tw + 18;
    const bh = 22;
    const left = Math.max(8, x - bw / 2);
    ctx.fillStyle = '#2563eb';
    if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(left, y - bh - 10, bw, bh, 8);
        ctx.fill();
    } else {
        ctx.fillRect(left, y - bh - 10, bw, bh);
    }
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 10);
    ctx.lineTo(x + 5, y - 10);
    ctx.lineTo(x, y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(text, left + bw / 2, y - 16);
}

function drawDashBars(canvas, points, highlightDate) {
    showChartStatus(canvas, '');
    dashBarPoints = Array.isArray(points) ? points : [];
    dashHighlight = highlightDate || '';
    if (!dashBarPoints.length) {
        showChartStatus(canvas, 'No sales in this range');
        return;
    }
    const { ctx, w, h } = dashBarContext(canvas);
    const pad = { l: 36, r: 12, t: 36, b: 28 };
    const max = dashAxisMax(Math.max(...dashBarPoints.map((p) => Number(p.total) || 0), 1));
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const gap = 12;
    const barW = Math.max(10, (innerW / dashBarPoints.length) - gap);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Segoe UI';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i += 1) {
        const val = max * (i / 4);
        const y = pad.t + innerH - (innerH * (i / 4));
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(w - pad.r, y);
        ctx.stroke();
        ctx.fillText(dashMoneyShort(val), pad.l - 8, y + 4);
    }
    dashBarPoints.forEach((p, i) => {
        const total = Number(p.total) || 0;
        const x = pad.l + i * (barW + gap) + gap / 2;
        const bh = Math.max(6, (total / max) * innerH);
        const y = pad.t + innerH - bh;
        const active = p.date === dashHighlight || (!dashHighlight && i === dashBarPoints.length - 1);
        const grad = ctx.createLinearGradient(0, y, 0, y + bh);
        grad.addColorStop(0, active ? '#60a5fa' : '#3b82f6');
        grad.addColorStop(1, active ? '#1d4ed8' : '#1e3a8a');
        if (ctx.roundRect) {
            ctx.beginPath();
            ctx.roundRect(x, y, barW, bh, 8);
            ctx.fillStyle = grad;
            ctx.fill();
        } else {
            ctx.fillStyle = grad;
            ctx.fillRect(x, y, barW, bh);
        }
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.font = '11px Segoe UI';
        const showLabel = dashBarPoints.length <= 12 || i % 3 === 0 || i === dashBarPoints.length - 1;
        if (showLabel) ctx.fillText(p.label || '', x + barW / 2, h - 8);
        if (active) {
            const label = typeof money === 'function' ? money(total) : `Rs. ${total}`;
            drawDashCallout(ctx, x + barW / 2, y, `${label} ${p.label || ''}`.trim());
        }
        p._bar = { x, y, w: barW, h: bh };
    });
    canvas.onmousemove = (event) => {
        const rect = canvas.getBoundingClientRect();
        const mx = event.clientX - rect.left;
        const hit = dashBarPoints.find((p) => p._bar && mx >= p._bar.x && mx <= p._bar.x + p._bar.w);
        const tip = canvas.parentElement.querySelector('.chart-tip');
        if (!tip) return;
        if (!hit) {
            tip.hidden = true;
            return;
        }
        tip.hidden = false;
        tip.textContent = `${hit.label}: ${typeof money === 'function' ? money(hit.total) : hit.total}`;
    };
    canvas.onmouseleave = () => {
        const tip = canvas.parentElement.querySelector('.chart-tip');
        if (tip) tip.hidden = true;
    };
}
