// Лимиты камеры (data/objects/camera_data.json -> zoom_limits):
//   initial — стартовый зум
//   min     — минимальный зум (1 = карта целиком; меньше 1 не имеет смысла — камера выйдет за карту)
//   max     — максимальный зум
// Границы камеры (data/objects/camera_data.json -> position_limits), в пикселях карты, начало координат — центр (солнце):
//   x_min, x_max, y_min, y_max — рамка, за которую не может выйти видимая область.
//   Если рамка меньше экрана при min зуме, зум автоматически ограничивается снизу, чтобы камера не вышла за рамку.
// Чувствительность колёсика: data/game_settings.json -> camera_settings.sensitivity
//   (экспоненциальный зум за единицу deltaY)
// Плавность зума (data/objects/camera_data.json -> smoothing):
//   enabled  — включить плавный зум
//   duration — длительность анимации в секундах (ease по sine, от старого зума к целевому)
//   mode     — режим плавности: "in" (медленный старт), "out" (медленное завершение), "in_out" (оба)
// Перетаскивание: зажать левую кнопку мыши и тянуть — карта двигается за курсором, в пределах position_limits.
// Анимация идёт по общему таймеру gameTimer (js/timer.js), частота кадров — max_fps из data/game_settings.json -> graphics_settings.
// Камера хранит зум и сдвиг и передаёт их в graphics.setView — слои сами перерисовываются в нужном
// разрешении (никакого CSS-масштабирования картинки, см. graphics.js). Вид не выходит за рамку position_limits.
const camera = {
    zoom: 1,
    x: 0,            // смещение карты в пикселях карты (всегда <= 0)
    y: 0,
    minZoom: 1,
    maxZoom: 1,
    speed: 0.0015,
    smoothEnabled: true,
    smoothDuration: 0.25,   // секунды
    smoothMode: 'out',      // 'in' | 'out' | 'in_out'
    // текущая анимация зума: { from, to, t, cx, cy } (t — прошедшее время в секундах)
    _anim: null,
    // рамка в координатах канваса (0..width, 0..height)
    left: 0, right: 0, top: 0, bottom: 0,

    _view() {
        return graphics.layout();
    },

    // Не даёт вылезти за границы карты
    _clamp() {
        // минимальный зум, при котором экран целиком помещается в рамку
        const fitZoom = Math.max(graphics.width / (this.right - this.left), graphics.height / (this.bottom - this.top));
        const minZoom = Math.max(this.minZoom, fitZoom);
        this.zoom = Math.min(Math.max(this.maxZoom, minZoom), Math.max(minZoom, this.zoom));
        this.x = Math.min(-this.left * this.zoom, Math.max(graphics.width - this.right * this.zoom, this.x));
        this.y = Math.min(-this.top * this.zoom, Math.max(graphics.height - this.bottom * this.zoom, this.y));
    },

    // Ближайший допустимый зум (с учётом min/max и рамки)
    _limitZoom(z) {
        const fitZoom = Math.max(graphics.width / (this.right - this.left), graphics.height / (this.bottom - this.top));
        const minZoom = Math.max(this.minZoom, fitZoom);
        return Math.min(Math.max(this.maxZoom, minZoom), Math.max(minZoom, z));
    },

    // Запрос зума к точке экрана: плавно (по sine) или мгновенно
    zoomTo(targetZoom, clientX, clientY) {
        const to = this._limitZoom(targetZoom);
        if (!this.smoothEnabled || this.smoothDuration <= 0) {
            this._anim = null;
            this.zoomAt(to, clientX, clientY);
            return;
        }
        this._anim = { from: this.zoom, to, t: 0, cx: clientX, cy: clientY };
    },

    // Шаг анимации; вызывается из gameTimer.onTick
    _tick(delta) {
        const a = this._anim;
        if (!a) return;
        a.t += delta;
        const p = Math.min(1, a.t / this.smoothDuration);
        let e;
        if (this.smoothMode === 'in') e = 1 - Math.cos(p * Math.PI / 2);          // easeInSine
        else if (this.smoothMode === 'in_out') e = -(Math.cos(Math.PI * p) - 1) / 2; // easeInOutSine
        else e = Math.sin(p * Math.PI / 2);                                       // easeOutSine
        // интерполяция в лог-пространстве — одинаковая скорость при приближении и отдалении
        this.zoomAt(a.from * Math.pow(a.to / a.from, e), a.cx, a.cy);
        if (p >= 1) this._anim = null;
    },

    _apply() {
        graphics.setView(this.zoom, this.x, this.y);
    },

    // Зум к точке экрана (clientX, clientY): точка под курсором остаётся на месте
    zoomAt(newZoom, clientX, clientY) {
        const { scale, left, top } = this._view();
        // точка под курсором в пикселях карты (в границах карты)
        const mx = Math.min(graphics.width, Math.max(0, (clientX - left) / scale));
        const my = Math.min(graphics.height, Math.max(0, (clientY - top) / scale));
        // (mx, my) — экранные координаты в пикселях карты; ниже зум держит эту точку на месте

        const old = this.zoom;
        this.zoom = newZoom;
        this._clamp();
        const ratio = this.zoom / old;
        this.x = mx - (mx - this.x) * ratio;
        this.y = my - (my - this.y) * ratio;
        this._clamp();
        this._apply();
    }
};

Promise.all([
    fetch('data/objects/camera_data.json').then(response => response.json()),
    fetch('data/game_settings.json').then(response => response.json()),
    graphics.ready
]).then(([data, gameSettings]) => {
        const zl = data.zoom_limits;
        camera.minZoom = Math.max(1, parseFloat(zl.min));
        camera.maxZoom = Math.max(camera.minZoom, parseFloat(zl.max));
        camera.speed = parseFloat(gameSettings.camera_settings.sensitivity);
        const sm = data.zoom_smoothing || {};
        camera.smoothEnabled = sm.enabled !== false;
        camera.smoothMode = String(sm.mode ?? 'out').toLowerCase().replace(/[\s-]+/g, '_');
        camera.smoothDuration = Math.max(0, parseFloat(sm.duration ?? 0.25));
        camera.zoom = parseFloat(zl.initial);
        // стартовый зум — к центру карты
        const pl = data.position_limits;
        const cx = graphics.width / 2, cy = graphics.height / 2;
        const px = v => parseFloat(v);
        camera.left = Math.max(0, cx + px(pl.x_min));
        camera.right = Math.min(graphics.width, cx + px(pl.x_max));
        camera.top = Math.max(0, cy + px(pl.y_min));
        camera.bottom = Math.min(graphics.height, cy + px(pl.y_max));
        // центр рамки в центре экрана
        camera.x = graphics.width / 2 - camera.zoom * (camera.left + camera.right) / 2;
        camera.y = graphics.height / 2 - camera.zoom * (camera.top + camera.bottom) / 2;
        camera._clamp();
        camera._apply();

        window.addEventListener('wheel', event => {
            event.preventDefault();
            // deltaMode 1 = строки (Firefox) -> примерно в пиксели
            const delta = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;
            // накапливаем цель: несколько тиков колёсика подряд складываются
            const base = camera._anim ? camera._anim.to : camera.zoom;
            camera.zoomTo(base * Math.exp(-delta * camera.speed), event.clientX, event.clientY);
        }, { passive: false });

        // Перетаскивание: зажатая левая кнопка мыши двигает карту; границы держит _clamp (position_limits)
        let drag = null;
        window.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
        });
        window.addEventListener('pointermove', event => {
            if (!drag || event.pointerId !== drag.id) return;
            const { scale } = camera._view();
            camera.x += (event.clientX - drag.x) / scale;
            camera.y += (event.clientY - drag.y) / scale;
            drag.x = event.clientX;
            drag.y = event.clientY;
            camera._clamp();
            camera._apply();
        });
        const endDrag = event => {
            if (drag && event.pointerId === drag.id) drag = null;
        };
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);

        gameTimer.onTick((elapsed, delta) => camera._tick(delta));
    });
