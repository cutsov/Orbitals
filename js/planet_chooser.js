// Выбор планеты наведением: при наведении курсора на планету рисуется отрезок
// от планеты игрока (player.choosed_planet, js/player.js) до планеты под курсором.
// Рисуется на отдельном слое 'chooser' каждый тик таймера (высота слоя — data/layers_data.json).
// Настройки (data/objects/planet_chooser_data.json):
//   min_distance — на каком расстоянии от центра планеты (в пикселях экрана) курсор уже выбирает её.
//     Не зависит от зума. Сама планета выбирается всегда, даже если min_distance меньше её радиуса.
const chooserCanvas = document.getElementById('chooser');
const chooserCtx = chooserCanvas.getContext('2d');

const CHOOSER_LINE_WIDTH = 1;      // толщина линии, пкс карты при зуме 1 (не зависит от зума)
const CHOOSER_LINE_COLOR = '#ffffff';
const CHOOSER_LINE_ALPHA = 0.6;

const chooserMouse = { x: -1, y: -1, inside: false };
let hoveredPlanet = null;          // имя планеты под курсором или null
let chooserMinDistance = 0;        // min_distance из planet_chooser_data.json

window.addEventListener('pointermove', event => {
    chooserMouse.x = event.clientX;
    chooserMouse.y = event.clientY;
    chooserMouse.inside = true;
});
document.addEventListener('mouseleave', () => { chooserMouse.inside = false; });

// Положение планеты в координатах карты
function chooserPlanetPos(name, elapsed) {
    const { data } = planets[name];
    return orbitPosition(data.orbit_settings, planetAngle(data, elapsed), graphics.width / 2, graphics.height / 2);
}

// Курсор (CSS-пиксели окна) -> координаты карты с учётом раскладки и камеры
function chooserMouseToMap() {
    const { scale, left, top } = graphics.layout();
    const { zoom, x, y } = graphics.view;
    return {
        x: ((chooserMouse.x - left) / scale - x) / zoom,
        y: ((chooserMouse.y - top) / scale - y) / zoom
    };
}

function drawChooser(elapsed) {
    graphics.beginFrame(chooserCtx);
    hoveredPlanet = null;
    if (!chooserMouse.inside) return;

    const m = chooserMouseToMap();
    // радиус попадания в пикселях карты: не меньше min_distance на экране
    const minRadius = chooserMinDistance * graphics.dpr / graphics.totalScale();
    let best = Infinity;
    for (const name in planets) {
        const pos = chooserPlanetPos(name, elapsed);
        const radius = Math.max(parseFloat(planets[name].data.planet_settings.size) / 2, minRadius);
        const d = Math.hypot(pos.x - m.x, pos.y - m.y);
        if (d <= radius && d < best) {
            best = d;
            hoveredPlanet = name;
        }
    }

    const own = player.choosed_planet;
    if (!hoveredPlanet || !own || !planets[own] || hoveredPlanet === own) return;

    const from = chooserPlanetPos(own, elapsed);
    const to = chooserPlanetPos(hoveredPlanet, elapsed);
    chooserCtx.globalAlpha = CHOOSER_LINE_ALPHA;
    chooserCtx.strokeStyle = CHOOSER_LINE_COLOR;
    chooserCtx.lineWidth = CHOOSER_LINE_WIDTH / graphics.view.zoom;
    chooserCtx.beginPath();
    chooserCtx.moveTo(from.x, from.y);
    chooserCtx.lineTo(to.x, to.y);
    chooserCtx.stroke();
    chooserCtx.globalAlpha = 1;
}

Promise.all([
    fetch('data/objects/planet_chooser_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(([settings]) => {
    chooserMinDistance = settings.min_distance;
    gameTimer.onTick(drawChooser);
});
