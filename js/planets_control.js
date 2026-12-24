const planetsCanvas = document.getElementById('planets');
const planetsCtx = planetsCanvas.getContext('2d');

const PLANET_SPRITE_CONTENT = 52; // сторона квадрата с самой планетой в центре спрайта (у SVG вокруг большие поля)
const ORBIT_PERIOD = 360;           // игровое время, за которое планета со speed = 1 делает полный круг

let planets = {};            // name -> { data, orbit, image }

// Пауза движения планет (кнопка — js/ui/pause.js). Останавливает только планеты: player.time и остальные
// слои идут дальше. После паузы планеты продолжают с того же места.
const planetsPause = {
    paused: false,
    _frozenTime: 0,      // время планет в момент паузы
    _skippedTime: 0,     // сколько времени планеты простояли за все прошлые паузы

    toggle() {
        if (this.paused) this._skippedTime = player.time - this._frozenTime;
        else this._frozenTime = player.time - this._skippedTime;
        this.paused = !this.paused;
    },

    // Время, по которому считается положение планет
    time() {
        return this.paused ? this._frozenTime : player.time - this._skippedTime;
    }
};

// Позиция точки на орбите (та же эллипсная формула, что и в orbits.js)
// settings — орбита планеты из data/objects/orbits_data.json
function orbitPosition(settings, t, cx, cy) {
    const size = parseFloat(settings.size);
    const ellipse = parseFloat(settings.ellipse);
    const rotation = parseFloat(settings.angle) * Math.PI / 180;

    const rx = size;
    const ry = size * (1 - ellipse);

    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);

    return {
        x: cx + ex * Math.cos(rotation) - ey * Math.sin(rotation),
        y: cy + ex * Math.sin(rotation) + ey * Math.cos(rotation)
    };
}

// Угол планеты на орбите по времени планет (player.time из js/player.js за вычетом пауз)
function planetAngle(data) {
    const speed = parseFloat(data.planet_settings.speed);   // кругов орбиты за ORBIT_PERIOD игрового времени
    return planetsPause.time() * speed * Math.PI * 2 / ORBIT_PERIOD;
}

function drawPlanets() {
    graphics.beginFrame(planetsCtx);

    const cx = graphics.width / 2;
    const cy = graphics.height / 2;

    for (const name in planets) {
        const { data, orbit, image } = planets[name];
        if (!image.complete || image.naturalWidth === 0) continue;

        const planetSize = parseFloat(data.planet_settings.size);     // пкс
        const pos = orbitPosition(orbit, planetAngle(data), cx, cy);
        const sx = (image.naturalWidth - PLANET_SPRITE_CONTENT) / 2;
        const sy = (image.naturalHeight - PLANET_SPRITE_CONTENT) / 2;
        planetsCtx.drawImage(
            image,
            sx, sy, PLANET_SPRITE_CONTENT, PLANET_SPRITE_CONTENT,
            pos.x - planetSize / 2,
            pos.y - planetSize / 2,
            planetSize,
            planetSize
        );
    }
}

// размер канваса задаёт graphics.js, время — player.js
Promise.all([
    fetch('data/objects/planets_data.json').then(response => response.json()),
    fetch('data/objects/orbits_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(([data, { orbits }]) => {
        for (const name in data) {
            const image = new Image();
            image.src = data[name].sprite_path;
            planets[name] = { data: data[name], orbit: orbits[name], image };
        }
        gameTimer.onTick(drawPlanets);
    });
