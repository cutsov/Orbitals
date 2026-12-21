const planetsCanvas = document.getElementById('planets');
const planetsCtx = planetsCanvas.getContext('2d');

const PLANET_SPRITE_CONTENT = 52; // сторона квадрата с самой планетой в центре спрайта (у SVG вокруг большие поля)

let planets = {};            // name -> { data, image }

function resizePlanets() {
    planetsCanvas.width = window.innerWidth;
    planetsCanvas.height = window.innerHeight;
}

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

function drawPlanets(elapsed) {
    planetsCtx.clearRect(0, 0, planetsCanvas.width, planetsCanvas.height);

    const cx = planetsCanvas.width / 2;
    const cy = planetsCanvas.height / 2;

    for (const name in planets) {
        const { data, image } = planets[name];
        if (!image.complete || image.naturalWidth === 0) continue;

        const planetSize = parseFloat(data.planet_settings.size);     // пкс
        const planetSpeed = parseFloat(data.planet_settings.speed);   // радиан орбиты за секунду таймера
        const pos = orbitPosition(data.orbit_settings, elapsed * planetSpeed, cx, cy);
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

fetch('data/planets_data.json')
    .then(response => response.json())
    .then(data => {
        for (const name in data) {
            const image = new Image();
            image.src = data[name].sprite_directory;
            planets[name] = { data: data[name], image };
        }
        resizePlanets();
        gameTimer.onTick(drawPlanets);
    });

window.addEventListener('resize', resizePlanets);
