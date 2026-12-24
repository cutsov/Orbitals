const orbitsCanvas = document.getElementById('orbits');
const orbitsCtx = orbitsCanvas.getContext('2d');

// Настройки (data/objects/orbits_data.json):
//   tail_transparency — прозрачность хвоста, общая для всех орбит.
//   orbits — орбита каждой планеты по имени из planets_data.json: size, ellipse, color, angle.
let planetsData = {};
let orbitsData = {};
let orbitSettings = { width: 1, transparency: 0, tailTransparency: 100 };

// Из скольких точек задаётся затухание вдоль орбиты: чем больше, тем точнее
const FADE_STOPS = 64;

// Орбита рисуется как след планеты: сразу за планетой самая непрозрачная (transparency),
// дальше назад по пути постепенно затухает до tail_transparency (перед самой планетой).
// Орбита — ОДНА замкнутая линия с коническим градиентом. Склеивать её из отдельных дуг нельзя:
// на стыках тонких линий сглаживание ломается и орбита выглядит пиксельной.
function drawOrbits() {
    graphics.beginFrame(orbitsCtx);
    const cx = graphics.width / 2;
    const cy = graphics.height / 2;

    const headAlpha = 1 - orbitSettings.transparency / 100;       // 0 = непрозрачно, 100 = невидимо
    const tailAlpha = 1 - orbitSettings.tailTransparency / 100;

    orbitsCtx.save();
    // толщина не зависит от зума: width пикселей карты при зуме 1
    orbitsCtx.lineWidth = orbitSettings.width / graphics.view.zoom;
    for (const name in orbitsData) {
        const settings = orbitsData[name];

        const size = parseFloat(settings.size);          // большая полуось
        const ellipse = parseFloat(settings.ellipse);    // вытянутость: 0 = круг
        const angle = parseFloat(settings.angle) * Math.PI / 180; // градусы -> радианы

        const radiusX = size;
        const radiusY = size * (1 - ellipse);
        const planetT = planetAngle(planetsData[name]);  // где планета сейчас

        // Угол конического градиента — это направление из центра, а не параметр эллипса t,
        // поэтому каждую точку затухания переводим из t в направление
        const direction = t => Math.atan2(radiusY * Math.sin(t), radiusX * Math.cos(t));
        const start = direction(planetT);
        const gradient = orbitsCtx.createConicGradient(angle + start, cx, cy);
        for (let i = 0; i <= FADE_STOPS; i++) {
            // i = 0 — сразу перед планетой (хвост), последняя — сразу за ней (голова)
            const turned = direction(planetT + i / FADE_STOPS * Math.PI * 2) - start;
            const offset = i === FADE_STOPS ? 1 : ((turned / (Math.PI * 2)) % 1 + 1) % 1;
            const alpha = tailAlpha + (headAlpha - tailAlpha) * i / FADE_STOPS;
            gradient.addColorStop(offset, settings.color + Math.round(alpha * 255).toString(16).padStart(2, '0'));
        }

        orbitsCtx.strokeStyle = gradient;
        orbitsCtx.beginPath();
        orbitsCtx.ellipse(cx, cy, radiusX, radiusY, angle, 0, Math.PI * 2);
        orbitsCtx.stroke();
    }
    orbitsCtx.restore();
}

Promise.all([
    fetch('data/objects/planets_data.json').then(response => response.json()),
    fetch('data/objects/orbits_data.json').then(response => response.json()),
    fetch('data/game_settings.json').then(response => response.json()),
    graphics.ready,   // размер канваса задаёт graphics.js
    player.ready      // player.time определяет положение планет
]).then(([planets, orbits, gameSettings]) => {
    planetsData = planets;
    orbitsData = orbits.orbits;
    const os = gameSettings.orbit_settings;
    orbitSettings.width = parseFloat(os.width);
    // 0 = непрозрачно, 100 = невидимо
    const percent = value => Math.min(100, Math.max(0, parseFloat(value)));
    orbitSettings.transparency = percent(os.transparency);
    orbitSettings.tailTransparency = percent(orbits.tail_transparency);
    gameTimer.onTick(drawOrbits);    // градиент следует за планетой
    graphics.onChange(() => drawOrbits());   // перерисовка при зуме/ресайзе
});
