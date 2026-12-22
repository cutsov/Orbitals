const sunCanvas = document.getElementById('sun');
const sunCtx = sunCanvas.getContext('2d');

let sun = null;   // { data, basis, glow }

// glow пульсирует по синусоиде от времени таймера:
//   scale     — размер glow относительно basis (в среднем)
//   amplitude — доля scale, на которую glow раздувается/сжимается
//   speed     — радиан синусоиды за секунду таймера
function drawSun(elapsed) {
    sunCtx.clearRect(0, 0, sunCanvas.width, sunCanvas.height);

    const { data, basis, glow } = sun;
    const cx = sunCanvas.width / 2;
    const cy = sunCanvas.height / 2;
    const size = parseFloat(data.size);

    const gs = data.glow_settings;
    const pulse = 1 + parseFloat(gs.amplitude) * Math.sin(elapsed * parseFloat(gs.speed));
    const glowSize = size * parseFloat(gs.scale) * pulse;

    // glow сзади basis
    if (glow.complete && glow.naturalWidth > 0) {
        sunCtx.drawImage(glow, cx - glowSize / 2, cy - glowSize / 2, glowSize, glowSize);
    }
    if (basis.complete && basis.naturalWidth > 0) {
        sunCtx.drawImage(basis, cx - size / 2, cy - size / 2, size, size);
    }
}

// размер канваса задаёт graphics.js
Promise.all([fetch('data/sun_data.json').then(response => response.json()), graphics.ready])
    .then(([data]) => {
        const basis = new Image();
        basis.src = data.basis_path;
        const glow = new Image();
        glow.src = data.glow_path;
        sun = { data, basis, glow };
        gameTimer.onTick(drawSun);
    });
