const orbitsCanvas = document.getElementById('orbits');
const orbitsCtx = orbitsCanvas.getContext('2d');

let planetsData = {};
let orbitSettings = { width: 1, transparency: 0, tailTransparency: 100 };

// Из скольких дуг складывается орбита: чем больше, тем плавнее затухание
const ORBIT_SEGMENTS = 120;

// Орбита рисуется как след планеты: сразу за планетой самая непрозрачная (transparency),
// дальше назад по пути постепенно затухает до tail_transparency (перед самой планетой).
// Рисуется дугами, а не градиентом: линии тоньше пикселя браузер заливает градиентом почти ровно.
function drawOrbits(elapsed) {
    graphics.beginFrame(orbitsCtx);
    const cx = graphics.width / 2;
    const cy = graphics.height / 2;

    const headAlpha = 1 - orbitSettings.transparency / 100;       // 0 = непрозрачно, 100 = невидимо
    const tailAlpha = 1 - orbitSettings.tailTransparency / 100;
    const step = Math.PI * 2 / ORBIT_SEGMENTS;

    orbitsCtx.save();
    // толщина не зависит от зума: width пикселей карты при зуме 1
    orbitsCtx.lineWidth = orbitSettings.width / graphics.view.zoom;
    for (const name in planetsData) {
        const settings = planetsData[name].orbit_settings;

        const size = parseFloat(settings.size);          // большая полуось
        const ellipse = parseFloat(settings.ellipse);    // вытянутость: 0 = круг
        const angle = parseFloat(settings.angle) * Math.PI / 180; // градусы -> радианы

        const radiusX = size;
        const radiusY = size * (1 - ellipse);
        const planetT = planetAngle(planetsData[name], elapsed);  // где планета сейчас

        orbitsCtx.strokeStyle = settings.color;
        for (let i = 0; i < ORBIT_SEGMENTS; i++) {
            // i = 0 — дуга сразу за планетой, последняя — прямо перед ней
            const end = planetT - i * step;
            orbitsCtx.globalAlpha = headAlpha + (tailAlpha - headAlpha) * i / (ORBIT_SEGMENTS - 1);
            orbitsCtx.beginPath();
            orbitsCtx.ellipse(cx, cy, radiusX, radiusY, angle, end - step, end);
            orbitsCtx.stroke();
        }
    }
    orbitsCtx.restore();
}

Promise.all([
    fetch('data/objects/planets_data.json').then(response => response.json()),
    fetch('data/game_settings.json').then(response => response.json()),
    graphics.ready,   // размер канваса задаёт graphics.js
    player.ready      // time_factor влияет на положение планет
]).then(([planets, gameSettings]) => {
    planetsData = planets;
    const os = gameSettings.orbit_settings;
    orbitSettings.width = parseFloat(os.width);
    // 0 = непрозрачно, 100 = невидимо
    const percent = value => Math.min(100, Math.max(0, parseFloat(value)));
    orbitSettings.transparency = percent(os.transparency);
    orbitSettings.tailTransparency = percent(os.tail_transparency);
    gameTimer.onTick(drawOrbits);    // градиент следует за планетой
    graphics.onChange(() => drawOrbits(gameTimer.elapsed));   // перерисовка при зуме/ресайзе
});
