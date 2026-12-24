// Имена планет: над каждой планетой всегда подписано её имя. Размер текста и отступ не зависят от зума,
// подпись следует за планетой.
// Настройки (data/objects/ui/planets_hints_data.json):
//   font_family, font_weight — шрифт (подключается в styles.css)
//   font_size — высота шрифта в пикселях экрана
//   color     — цвет текста
//   offset    — отступ от верхнего края планеты в пикселях экрана
const hintsCanvas = document.getElementById('planets_hints');
const hintsCtx = hintsCanvas.getContext('2d');

let hintsSettings = null;

function drawPlanetsHints() {
    graphics.beginFrame(hintsCtx);

    const { scale, left, top } = graphics.layout();
    const { zoom, x, y } = graphics.view;
    const dpr = graphics.dpr;

    // Текст рисуется прямо в пикселях экрана, поэтому зум камеры на него не влияет
    hintsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hintsCtx.font = `${hintsSettings.font_weight} ${hintsSettings.font_size}px '${hintsSettings.font_family}', sans-serif`;
    hintsCtx.fillStyle = hintsSettings.color;
    hintsCtx.textAlign = 'center';
    hintsCtx.textBaseline = 'bottom';

    for (const name in planets) {
        const { data, orbit } = planets[name];
        const pos = orbitPosition(orbit, planetAngle(data), graphics.width / 2, graphics.height / 2);
        const topEdge = pos.y - parseFloat(data.planet_settings.size) / 2;
        // координаты карты -> CSS-пиксели окна
        hintsCtx.fillText(
            name,
            left + (pos.x * zoom + x) * scale,
            top + (topEdge * zoom + y) * scale - hintsSettings.offset
        );
    }
}

Promise.all([
    fetch('data/objects/ui/planets_hints_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(([settings]) => {
    hintsSettings = settings;
    gameTimer.onTick(drawPlanetsHints);
});
