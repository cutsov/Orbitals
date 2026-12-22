// Лимиты камеры (data/camera_data.json -> zoom_limits):
//   initial — стартовый зум
//   min     — минимальный зум (1 = карта целиком; меньше 1 не имеет смысла — камера выйдет за карту)
//   max     — максимальный зум
// Чувствительность колёсика: config/game_settings.json -> camera_settings.sensitivity
//   (экспоненциальный зум за единицу deltaY)
// Камера двигает/масштабирует CSS-трансформом все канвасы сразу, остальные скрипты ничего не знают о ней.
// Карта = область канвасов (graphics.width x graphics.height); вид никогда не выходит за её края.
const camera = {
    zoom: 1,
    x: 0,            // смещение карты в пикселях карты (всегда <= 0)
    y: 0,
    minZoom: 1,
    maxZoom: 1,
    speed: 0.0015,

    // Масштаб «пиксель карты -> CSS-пиксель» и положение карты на экране (как в graphics.fitToWindow)
    _view() {
        const scale = Math.min(window.innerWidth / graphics.width, window.innerHeight / graphics.height);
        return {
            scale,
            left: (window.innerWidth - graphics.width * scale) / 2,
            top: (window.innerHeight - graphics.height * scale) / 2
        };
    },

    // Не даёт вылезти за границы карты
    _clamp() {
        this.zoom = Math.min(this.maxZoom, Math.max(this.minZoom, this.zoom));
        this.x = Math.min(0, Math.max(graphics.width * (1 - this.zoom), this.x));
        this.y = Math.min(0, Math.max(graphics.height * (1 - this.zoom), this.y));
    },

    _apply() {
        const { scale } = this._view();
        const transform = `translate(${this.x * scale}px, ${this.y * scale}px) scale(${this.zoom})`;
        for (const canvas of graphics.canvases) {
            canvas.style.transformOrigin = '0 0';
            canvas.style.transform = transform;
        }
    },

    // Зум к точке экрана (clientX, clientY): точка под курсором остаётся на месте
    zoomAt(newZoom, clientX, clientY) {
        const { scale, left, top } = this._view();
        // точка под курсором в пикселях карты (в границах карты)
        const mx = Math.min(graphics.width, Math.max(0, (clientX - left) / scale));
        const my = Math.min(graphics.height, Math.max(0, (clientY - top) / scale));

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
    fetch('data/camera_data.json').then(response => response.json()),
    fetch('config/game_settings.json').then(response => response.json()),
    graphics.ready
]).then(([data, gameSettings]) => {
        const zl = data.zoom_limits;
        camera.minZoom = Math.max(1, parseFloat(zl.min));
        camera.maxZoom = Math.max(camera.minZoom, parseFloat(zl.max));
        camera.speed = parseFloat(gameSettings.camera_settings.sensitivity);
        camera.zoom = parseFloat(zl.initial);
        // стартовый зум — к центру карты
        camera.x = graphics.width * (1 - camera.zoom) / 2;
        camera.y = graphics.height * (1 - camera.zoom) / 2;
        camera._clamp();
        camera._apply();

        window.addEventListener('wheel', event => {
            event.preventDefault();
            // deltaMode 1 = строки (Firefox) -> примерно в пиксели
            const delta = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;
            camera.zoomAt(camera.zoom * Math.exp(-delta * camera.speed), event.clientX, event.clientY);
        }, { passive: false });

        window.addEventListener('resize', () => camera._apply());
    });
