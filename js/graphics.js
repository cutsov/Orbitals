// Графические настройки проекта (data/game_settings.json -> graphics_settings):
//   resolution — размер КАРТЫ в «пикселях карты», формат "ШИРИНАxВЫСОТА" (игровые координаты)
//   max_fps    — ограничение частоты кадров
// Порядок отрисовки (data/layers_data.json -> render_order): сначала вся карта, поверх неё — интерфейс.
//   Внутри каждого списка порядок снизу вверх: первый в самом низу, последний поверх остальных.
//   map — слои карты (id канвасов). Сюда же входит UI, привязанный к объектам карты и рисуемый внутри неё
//         (rangefinder, planet_aim, planets_hints). Порядок <canvas> в index.html не важен.
//         Новый слой нужно добавить в index.html, в graphics.canvases и в render_order.map.
//   ui  — элементы интерфейса поверх всей карты. Новый элемент нужно добавить в graphics.uiElements
//         и в render_order.ui, а его zIndex брать из graphics.uiZIndex(имя).
//
// ТЕХНОЛОГИЯ РЕНДЕРА (обязательна для всех новых слоёв/объектов):
//   * Канвасы всегда равны реальному размеру окна в физических пикселях (с учётом devicePixelRatio).
//     Зум камеры НЕ масштабирует готовую картинку (CSS-transform даёт пиксели), а применяется как
//     трансформ контекста при рисовании — SVG и векторы каждый раз растеризуются в нужном размере.
//   * Слой рисует так:   graphics.beginFrame(ctx);  ...рисование в координатах карты...
//     (beginFrame очищает канвас и ставит трансформ карта -> экран с учётом зума и сдвига камеры)
//   * Статичный слой (фон) подписывается на graphics.onChange(draw) — перерисовка при зуме/ресайзе.
//     Анимированный слой рисуется каждый тик таймера.
//   * Всё, что должно оставаться одного размера на экране при зуме (линии орбит, UI), задаётся в
//     «пикселях карты при зуме 1» и делится на graphics.pixelScale(): ctx.lineWidth = w / graphics.pixelScale().
const graphics = {
    width: 0,          // размер карты
    height: 0,
    maxFps: 0,
    dpr: 1,
    canvases: ['background', 'sun', 'orbits', 'rangefinder', 'planets', 'planet_aim', 'planets_hints'].map(id => document.getElementById(id)),
    uiElements: ['pause', 'speed_slider', 'planet_info'],
    _uiOrder: [],
    ready: null,
    view: { zoom: 1, x: 0, y: 0 },   // состояние камеры (пишет camera.js)
    _listeners: [],

    onChange(callback) {
        this._listeners.push(callback);
    },

    _emit() {
        for (const callback of this._listeners) callback();
    },

    // Положение карты (с сохранением пропорций, по центру) в CSS-пикселях окна
    layout() {
        const scale = Math.min(window.innerWidth / this.width, window.innerHeight / this.height);
        return {
            scale,
            left: (window.innerWidth - this.width * scale) / 2,
            top: (window.innerHeight - this.height * scale) / 2
        };
    },

    // Физических пикселей экрана в одном пикселе карты при ТЕКУЩЕМ зуме
    totalScale() {
        return this.layout().scale * this.dpr * this.view.zoom;
    },

    // Физических пикселей в одном пикселе карты при зуме 1 (для размеров, не зависящих от зума)
    pixelScale() {
        return this.layout().scale * this.dpr;
    },

    // Очищает канвас и ставит трансформ карта -> экран
    beginFrame(ctx) {
        const { scale, left, top } = this.layout();
        const k = scale * this.dpr * this.view.zoom;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.setTransform(k, 0, 0, k,
            (left + this.view.x * scale) * this.dpr,
            (top + this.view.y * scale) * this.dpr);
    },

    setView(zoom, x, y) {
        this.view.zoom = zoom;
        this.view.x = x;
        this.view.y = y;
        this._emit();
    },

    // Расставляет канвасы карты по высоте и запоминает порядок интерфейса над ними
    applyLayerOrder(order) {
        const check = (list, names, key) => {
            if (!Array.isArray(list) || list.length !== names.length || !names.every(name => list.includes(name))) {
                throw new Error(`layers_data: render_order.${key} должен содержать каждый элемент ровно один раз: ` +
                    names.join(', '));
            }
        };
        check(order?.map, this.canvases.map(canvas => canvas.id), 'map');
        check(order?.ui, this.uiElements, 'ui');
        for (const canvas of this.canvases) canvas.style.zIndex = order.map.indexOf(canvas.id);
        this._uiOrder = order.ui;
    },

    // Высота элемента интерфейса: всегда выше любого слоя карты
    uiZIndex(name) {
        return this.canvases.length + this._uiOrder.indexOf(name);
    },

    // Канвас = окно в физических пикселях
    resize() {
        this.dpr = window.devicePixelRatio || 1;
        const w = Math.max(1, Math.round(window.innerWidth * this.dpr));
        const h = Math.max(1, Math.round(window.innerHeight * this.dpr));
        for (const canvas of this.canvases) {
            canvas.width = w;      // присвоение очищает канвас — слои перерисовываются в _emit
            canvas.height = h;
            canvas.style.width = window.innerWidth + 'px';
            canvas.style.height = window.innerHeight + 'px';
        }
        this._emit();
    }
};

graphics.ready = Promise.all([
    fetch('data/game_settings.json').then(response => response.json()),
    fetch('data/layers_data.json').then(response => response.json())
]).then(([gameSettings, layersData]) => {
        graphics.applyLayerOrder(layersData.render_order);

        const settings = gameSettings.graphics_settings;
        const [width, height] = String(settings.resolution).toLowerCase().split('x').map(Number);
        if (!(width > 0 && height > 0)) throw new Error('graphics_settings: некорректное resolution "' + settings.resolution + '"');
        graphics.width = width;
        graphics.height = height;

        graphics.resize();
        window.addEventListener('resize', () => graphics.resize());

        // Ограничение FPS: таймер пропускает кадры, пришедшие раньше положенного интервала
        const maxFps = parseFloat(settings.max_fps);
        graphics.maxFps = maxFps > 0 ? maxFps : 0;
        gameTimer.maxFps = graphics.maxFps;

        return graphics;
    });
