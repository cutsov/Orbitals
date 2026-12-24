// Имена планет: над каждой планетой всегда подписано её имя, между планетой и именем — стрелка.
// Размеры и отступы не зависят от зума, подпись и стрелка следуют за планетой.
// Настройки (data/objects/ui/planets_hints_data.json):
//   max_zoom  — подписи и стрелки видны, пока зум камеры не больше этого значения
//               (1 = карта целиком, пределы зума — data/objects/camera_data.json)
//   fade_duration — за сколько секунд они плавно появляются и скрываются (0 = мгновенно)
//   font_family, font_weight — шрифт (подключается в styles.css)
//   font_size — высота шрифта в пикселях экрана
//   color     — цвет текста
//   arrow — стрелка под именем (размеры в пикселях экрана):
//     sprite_path — картинка стрелки
//     width       — ширина стрелки, высота берётся по пропорциям картинки
//     offset      — отступ от верхнего края планеты до стрелки
//     text_offset — отступ от стрелки до имени
const hintsCanvas = document.getElementById('planets_hints');
const hintsCtx = hintsCanvas.getContext('2d');

const hintArrowImage = new Image();

let hintsSettings = null;
let hintsAlpha = null;   // текущая непрозрачность 0..1 (null — ещё не было ни одного кадра)

// Двигает непрозрачность к нужной со скоростью 1 / fade_duration
function updateHintsAlpha(delta) {
    const target = graphics.view.zoom > hintsSettings.max_zoom ? 0 : 1;
    const duration = hintsSettings.fade_duration;
    if (hintsAlpha === null || !(duration > 0)) hintsAlpha = target;   // на старте без анимации
    else if (hintsAlpha < target) hintsAlpha = Math.min(target, hintsAlpha + delta / duration);
    else hintsAlpha = Math.max(target, hintsAlpha - delta / duration);
}

function drawPlanetsHints(elapsed, delta) {
    graphics.beginFrame(hintsCtx);   // очищает слой, даже если подписи скрыты
    updateHintsAlpha(delta);
    if (hintsAlpha === 0) return;

    const { scale, left, top } = graphics.layout();
    const { zoom, x, y } = graphics.view;
    const dpr = graphics.dpr;

    // Текст рисуется прямо в пикселях экрана, поэтому зум камеры на него не влияет
    hintsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hintsCtx.font = `${hintsSettings.font_weight} ${hintsSettings.font_size}px '${hintsSettings.font_family}', sans-serif`;
    hintsCtx.globalAlpha = hintsAlpha;
    hintsCtx.fillStyle = hintsSettings.color;
    hintsCtx.textAlign = 'center';
    hintsCtx.textBaseline = 'bottom';

    const arrow = hintsSettings.arrow;
    const arrowReady = hintArrowImage.complete && hintArrowImage.naturalWidth > 0;
    const arrowHeight = arrowReady ? arrow.width * hintArrowImage.naturalHeight / hintArrowImage.naturalWidth : 0;

    for (const name in planets) {
        const { data, orbit } = planets[name];
        const pos = orbitPosition(orbit, planetAngle(data), graphics.width / 2, graphics.height / 2);
        const topEdge = pos.y - parseFloat(data.planet_settings.size) / 2;
        // координаты карты -> CSS-пиксели окна
        const screenX = left + (pos.x * zoom + x) * scale;
        const arrowBottom = top + (topEdge * zoom + y) * scale - arrow.offset;
        const arrowTop = arrowBottom - arrowHeight;

        if (arrowReady) {
            hintsCtx.drawImage(hintArrowImage, screenX - arrow.width / 2, arrowTop, arrow.width, arrowHeight);
        }
        hintsCtx.fillText(name, screenX, arrowTop - arrow.text_offset);
    }
}

Promise.all([
    fetch('data/objects/ui/planets_hints_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(([settings]) => {
    hintsSettings = settings;
    hintArrowImage.src = settings.arrow.sprite_path;
    gameTimer.onTick(drawPlanetsHints);
});
