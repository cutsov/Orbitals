const orbitsCanvas = document.getElementById('orbits');
const orbitsCtx = orbitsCanvas.getContext('2d');

let planetsData = {};
let orbitSettings = { width: 1, transparency: 0 };

function drawOrbits() {
    orbitsCanvas.width = window.innerWidth;
    orbitsCanvas.height = window.innerHeight;

    const cx = orbitsCanvas.width / 2;
    const cy = orbitsCanvas.height / 2;

    orbitsCtx.save();
    for (const name in planetsData) {
        const settings = planetsData[name].orbit_settings;

        const size = parseFloat(settings.size);          // большая полуось
        const ellipse = parseFloat(settings.ellipse);    // вытянутость: 0 = круг
        const angle = parseFloat(settings.angle) * Math.PI / 180; // градусы -> радианы

        const radiusX = size;
        const radiusY = size * (1 - ellipse);

        orbitsCtx.beginPath();
        orbitsCtx.ellipse(cx, cy, radiusX, radiusY, angle, 0, Math.PI * 2);
        orbitsCtx.lineWidth = orbitSettings.width;                        // в пикселях
        orbitsCtx.globalAlpha = 1 - orbitSettings.transparency / 100;     // 0 = непрозрачно, 100 = невидимо
        orbitsCtx.strokeStyle = settings.color;
        orbitsCtx.stroke();
    }
    orbitsCtx.restore();
}

Promise.all([
    fetch('data/planets_data.json').then(response => response.json()),
    fetch('game_settings.json').then(response => response.json())
]).then(([planets, gameSettings]) => {
    planetsData = planets;
    const os = gameSettings.orbit_settings;
    orbitSettings.width = parseFloat(os.width);
    orbitSettings.transparency = Math.min(100, Math.max(0, parseFloat(os.transparency)));
    drawOrbits();
});

window.addEventListener('resize', drawOrbits);
