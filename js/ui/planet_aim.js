// Выбор планеты наведением: при наведении курсора на планету на неё ставится прицел и рисуется отрезок
// от планеты игрока (player.choosed_planet, js/player.js) до планеты под курсором.
// Отрезок рисуется на слое 'rangefinder', прицел — на слое 'planet_aim', каждый тик таймера
// (высота слоёв — data/layers_data.json).
// Настройки (data/objects/ui/planet_aim_data.json):
//   min_distance — на каком расстоянии от центра планеты (в пикселях экрана) курсор уже выбирает её.
//     Не зависит от зума. Сама планета выбирается всегда, даже если min_distance меньше её радиуса.
//   sprite_path — картинка прицела.
//   sprite_size — сторона прицела в пикселях экрана. Не зависит от зума и размера планеты.
const rangefinderCanvas = document.getElementById('rangefinder');
const rangefinderCtx = rangefinderCanvas.getContext('2d');
const planetAimCanvas = document.getElementById('planet_aim');
const planetAimCtx = planetAimCanvas.getContext('2d');

const aimImage = new Image();

const aimMouse = { x: -1, y: -1, inside: false };
let hoveredPlanet = null;          // имя планеты под курсором или null
let aimMinDistance = 0;            // min_distance из planet_aim_data.json
let aimSpriteSize = 0;             // sprite_size из planet_aim_data.json
let rangefinderStyle = null;       // rangefinder (color, width) из planet_aim_data.json

window.addEventListener('pointermove', event => {
    aimMouse.x = event.clientX;
    aimMouse.y = event.clientY;
    aimMouse.inside = true;
});
document.addEventListener('mouseleave', () => { aimMouse.inside = false; });

// Положение планеты в координатах карты
function aimPlanetPos(name) {
    const { data, orbit } = planets[name];
    return orbitPosition(orbit, planetAngle(data), graphics.width / 2, graphics.height / 2);
}

// Курсор (CSS-пиксели окна) -> координаты карты с учётом раскладки и камеры
function aimMouseToMap() {
    const { scale, left, top } = graphics.layout();
    const { zoom, x, y } = graphics.view;
    return {
        x: ((aimMouse.x - left) / scale - x) / zoom,
        y: ((aimMouse.y - top) / scale - y) / zoom
    };
}

// Прицел фиксированного размера по центру планеты
function drawAimSprite(pos) {
    if (!aimImage.complete || aimImage.naturalWidth === 0) return;
    const size = aimSpriteSize * graphics.dpr / graphics.totalScale();
    planetAimCtx.drawImage(aimImage, pos.x - size / 2, pos.y - size / 2, size, size);
}

function drawAim() {
    graphics.beginFrame(rangefinderCtx);
    graphics.beginFrame(planetAimCtx);
    hoveredPlanet = null;
    if (!aimMouse.inside) return;

    const m = aimMouseToMap();
    // радиус попадания в пикселях карты: не меньше min_distance на экране
    const minRadius = aimMinDistance * graphics.dpr / graphics.totalScale();
    let best = Infinity;
    for (const name in planets) {
        const pos = aimPlanetPos(name);
        const radius = Math.max(parseFloat(planets[name].data.planet_settings.size) / 2, minRadius);
        const d = Math.hypot(pos.x - m.x, pos.y - m.y);
        if (d <= radius && d < best) {
            best = d;
            hoveredPlanet = name;
        }
    }

    if (!hoveredPlanet) return;

    const to = aimPlanetPos(hoveredPlanet);
    const own = player.choosed_planet;
    if (own && planets[own] && hoveredPlanet !== own) {
        drawRangefinder(rangefinderCtx, aimPlanetPos(own), to, rangefinderStyle);
    }
    drawAimSprite(to);
}

Promise.all([
    fetch('data/objects/ui/planet_aim_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(([settings]) => {
    aimMinDistance = settings.min_distance;
    rangefinderStyle = settings.rangefinder;
    aimSpriteSize = settings.sprite_size;
    aimImage.src = settings.sprite_path;
    gameTimer.onTick(drawAim);
});
