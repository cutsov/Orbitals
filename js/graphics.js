// Графические настройки проекта (config/graphics_settings.json):
//   resolution — внутреннее разрешение всех канвасов, формат "ШИРИНАxВЫСОТА"
//   max_fps    — ограничение частоты кадров
// Остальные скрипты размеры канвасов и FPS не трогают: они ждут graphics.ready
// и берут размеры из graphics.width / graphics.height.
const graphics = {
    width: 0,
    height: 0,
    maxFps: 0,
    canvases: ['background', 'sun', 'orbits', 'planets'].map(id => document.getElementById(id)),
    ready: null,

    // Растягивает канвасы по окну с сохранением пропорций (по центру, чёрные поля по краям)
    fitToWindow() {
        const scale = Math.min(window.innerWidth / this.width, window.innerHeight / this.height);
        const cssWidth = this.width * scale;
        const cssHeight = this.height * scale;
        for (const canvas of this.canvases) {
            canvas.style.width = cssWidth + 'px';
            canvas.style.height = cssHeight + 'px';
            canvas.style.left = (window.innerWidth - cssWidth) / 2 + 'px';
            canvas.style.top = (window.innerHeight - cssHeight) / 2 + 'px';
        }
    }
};

graphics.ready = fetch('config/graphics_settings.json')
    .then(response => response.json())
    .then(settings => {
        const [width, height] = String(settings.resolution).toLowerCase().split('x').map(Number);
        if (!(width > 0 && height > 0)) throw new Error('graphics_settings: некорректное resolution "' + settings.resolution + '"');
        graphics.width = width;
        graphics.height = height;

        // Внутреннее разрешение (меняется один раз — повторное присвоение очищает канвас)
        for (const canvas of graphics.canvases) {
            canvas.width = width;
            canvas.height = height;
        }
        graphics.fitToWindow();
        window.addEventListener('resize', () => graphics.fitToWindow());

        // Ограничение FPS: таймер пропускает кадры, пришедшие раньше положенного интервала
        const maxFps = parseFloat(settings.max_fps);
        graphics.maxFps = maxFps > 0 ? maxFps : 0;
        gameTimer.maxFps = graphics.maxFps;

        return graphics;
    });
