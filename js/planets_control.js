const planetsCanvas = document.getElementById('planets');
const planetsCtx = planetsCanvas.getContext('2d');

const PLANET_SPRITE_CONTENT = 52; // сторона квадрата с самой планетой в центре спрайта (у SVG вокруг большие поля)

let planets = {};            // name -> { data, image }

// Позиция точки на орбите (та же эллипсная формула, что и в orbits.js)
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

// Угол планеты на орбите: время таймера умножается на множитель времени игрока (js/player.js)
function planetAngle(data, elapsed) {
    const speed = parseFloat(data.planet_settings.speed);   // радиан орбиты за секунду игрового времени
    return elapsed * player.time_factor * speed / 100;
}

function drawPlanets(elapsed) {
    graphics.beginFrame(planetsCtx);

    const cx = graphics.width / 2;
    const cy = graphics.height / 2;

    for (const name in planets) {
        const { data, image } = planets[name];
        if (!image.complete || image.naturalWidth === 0) continue;

        const planetSize = parseFloat(data.planet_settings.size);     // пкс
        const pos = orbitPosition(data.orbit_settings, planetAngle(data, elapsed), cx, cy);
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

// размер канваса задаёт graphics.js, time_factor — player.js
Promise.all([fetch('data/objects/planets_data.json').then(response => response.json()), graphics.ready, player.ready])
    .then(([data]) => {
        for (const name in data) {
            const image = new Image();
            image.src = data[name].sprite_path;
            planets[name] = { data: data[name], image };
        }
        gameTimer.onTick(drawPlanets);
    });
