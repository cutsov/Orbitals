const orbitsCanvas = document.getElementById('orbits');
const orbitsCtx = orbitsCanvas.getContext('2d');

const ORBIT_LINE_WIDTH = 3;

let planetsData = {};

function drawOrbits() {
    orbitsCanvas.width = window.innerWidth;
    orbitsCanvas.height = window.innerHeight;

    const cx = orbitsCanvas.width / 2;
    const cy = orbitsCanvas.height / 2;

    for (const name in planetsData) {
        const settings = planetsData[name].orbit_settings;

        const size = parseFloat(settings.size);          // большая полуось
        const ellipse = parseFloat(settings.ellipse);    // вытянутость: 0 = круг
        const angle = parseFloat(settings.angle) * Math.PI / 180; // градусы -> радианы

        const radiusX = size;
        const radiusY = size * (1 - ellipse);

        orbitsCtx.beginPath();
        orbitsCtx.ellipse(cx, cy, radiusX, radiusY, angle, 0, Math.PI * 2);
        orbitsCtx.lineWidth = ORBIT_LINE_WIDTH;
        orbitsCtx.strokeStyle = settings.color;
        orbitsCtx.stroke();
    }
}

fetch('data/planets_data.json')
    .then(response => response.json())
    .then(data => {
        planetsData = data;
        drawOrbits();
    });

window.addEventListener('resize', drawOrbits);
