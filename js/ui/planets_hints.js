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

// Заранее отрисованные подписи.
// fillText округляет базовую линию до целого пикселя, и движущийся текст идёт «лесенкой», а сдвиг готовой
// картинки на долю пикселя её размывает. Поэтому каждое имя заранее рисуется со всеми сдвигами на 1/4 пикселя,
// и нужный вариант выводится точно по пиксельной сетке.
const HINT_PHASES = 4;           // положений на один физический пиксель по каждой оси
const hintLabels = new Map();    // имя -> { anchorX, anchorY, phases[сдвиг по Y][сдвиг по X] }
let hintLabelsDpr = 0;           // под какой devicePixelRatio нарисованы подписи

function hintsFont() {
    return `${hintsSettings.font_weight} ${hintsSettings.font_size}px '${hintsSettings.font_family}', sans-serif`;
}

// Уменьшает крупный текст в HINT_PHASES раз, сдвигая его на (shiftX, shiftY) долей пикселя
function downsampleHintLabel(source, width, height, shiftX, shiftY) {
    const canvas = document.createElement('canvas');
    canvas.width = width + 1;    // +1 пиксель под сдвиг
    canvas.height = height + 1;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(canvas.width, canvas.height);

    for (let y = 0; y < source.height; y++) {
        const outY = Math.floor((y + shiftY) / HINT_PHASES);
        for (let x = 0; x < source.width; x++) {
            const outX = Math.floor((x + shiftX) / HINT_PHASES);
            image.data[(outY * canvas.width + outX) * 4 + 3] +=
                source.data[(y * source.width + x) * 4 + 3] / (HINT_PHASES * HINT_PHASES);
        }
    }

    ctx.putImageData(image, 0, 0);
    ctx.globalCompositeOperation = 'source-in';   // красим получившийся силуэт в цвет текста
    ctx.fillStyle = hintsSettings.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}

function getHintLabel(name) {
    const dpr = graphics.dpr;
    if (hintLabelsDpr !== dpr) {
        hintLabels.clear();
        hintLabelsDpr = dpr;
    }
    let label = hintLabels.get(name);
    if (label) return label;

    const fontSize = hintsSettings.font_size;
    const padding = Math.ceil(fontSize / 2);   // поле, чтобы не обрезались выступающие части букв

    const big = document.createElement('canvas');
    const ctx = big.getContext('2d', { willReadFrequently: true });
    ctx.font = hintsFont();
    const width = Math.ceil((ctx.measureText(name).width + padding * 2) * dpr);
    const height = Math.ceil((fontSize + padding * 2) * dpr);
    const anchorX = Math.floor(width / 2);                    // середина текста, физические пиксели
    const anchorY = Math.ceil((padding + fontSize) * dpr);    // нижний край текста
    big.width = width * HINT_PHASES;
    big.height = height * HINT_PHASES;

    // изменение размера канваса сбрасывает настройки контекста — задаём их после
    ctx.setTransform(dpr * HINT_PHASES, 0, 0, dpr * HINT_PHASES, anchorX * HINT_PHASES, anchorY * HINT_PHASES);
    ctx.font = hintsFont();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(name, 0, 0);

    const source = ctx.getImageData(0, 0, big.width, big.height);
    const phases = [];
    for (let shiftY = 0; shiftY < HINT_PHASES; shiftY++) {
        phases.push([]);
        for (let shiftX = 0; shiftX < HINT_PHASES; shiftX++) {
            phases[shiftY].push(downsampleHintLabel(source, width, height, shiftX, shiftY));
        }
    }

    label = { anchorX, anchorY, phases };
    hintLabels.set(name, label);
    return label;
}

// Выводит подпись так, что середина её нижнего края попадает в точку (x, y) в CSS-пикселях
function drawHintLabel(name, x, y) {
    const { anchorX, anchorY, phases } = getHintLabel(name);
    const stepsX = Math.round(x * graphics.dpr * HINT_PHASES);
    const stepsY = Math.round(y * graphics.dpr * HINT_PHASES);
    const pixelX = Math.floor(stepsX / HINT_PHASES);
    const pixelY = Math.floor(stepsY / HINT_PHASES);

    hintsCtx.save();
    hintsCtx.setTransform(1, 0, 0, 1, 0, 0);
    hintsCtx.drawImage(phases[stepsY - pixelY * HINT_PHASES][stepsX - pixelX * HINT_PHASES],
        pixelX - anchorX, pixelY - anchorY);
    hintsCtx.restore();
}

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

    // Подписи рисуются прямо в пикселях экрана, поэтому зум камеры на них не влияет
    hintsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hintsCtx.globalAlpha = hintsAlpha;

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
        drawHintLabel(name, screenX, arrowTop - arrow.text_offset);
    }
}

Promise.all([
    fetch('data/objects/ui/planets_hints_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(async ([settings]) => {
    hintsSettings = settings;
    // подписи кэшируются, поэтому шрифт должен загрузиться до первой отрисовки
    // (если не загрузится — нарисуются запасным)
    await document.fonts.load(hintsFont()).catch(() => {});
    hintArrowImage.src = settings.arrow.sprite_path;
    gameTimer.onTick(drawPlanetsHints);
});
