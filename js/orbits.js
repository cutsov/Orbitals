const orbitsCanvas = document.getElementById('orbits');
const orbitsCtx = orbitsCanvas.getContext('2d');

let planetsData = {};
let orbitSettings = { width: 1, transparency: 0 };

function drawOrbits() {
    graphics.beginFrame(orbitsCtx);
    const cx = graphics.width / 2;
    const cy = graphics.height / 2;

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
        // толщина не зависит от зума: width пикселей карты при зуме 1
        orbitsCtx.lineWidth = orbitSettings.width / graphics.view.zoom;
        orbitsCtx.globalAlpha = 1 - orbitSettings.transparency / 100;     // 0 = непрозрачно, 100 = невидимо
        orbitsCtx.strokeStyle = settings.color;
        orbitsCtx.stroke();
    }
    orbitsCtx.restore();
}

Promise.all([
    fetch('data/objects/planets_data.json').then(response => response.json()),
    fetch('data/game_settings.json').then(response => response.json()),
    graphics.ready   // размер канваса задаёт graphics.js
]).then(([planets, gameSettings]) => {
    planetsData = planets;
    const os = gameSettings.orbit_settings;
    orbitSettings.width = parseFloat(os.width);
    orbitSettings.transparency = Math.min(100, Math.max(0, parseFloat(os.transparency)));
    graphics.onChange(drawOrbits);   // перерисовка при зуме/ресайзе
    drawOrbits();
});
