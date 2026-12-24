// Кнопка паузы движения планет в левом верхнем углу (само состояние паузы — planetsPause, js/planets_control.js).
// Пока планеты движутся, на кнопке значок паузы, на паузе — значок продолжения.
// Настройки (data/objects/ui/pause_data.json), размеры в пикселях экрана — от зума не зависят:
//   pause_sprite_path    — картинка кнопки, пока планеты движутся
//   continue_sprite_path — картинка кнопки на паузе
//   size                 — сторона кнопки
//   offset_x, offset_y   — отступ от левого и верхнего края окна
function createPauseButton(settings) {
    const button = document.createElement('button');
    button.type = 'button';
    Object.assign(button.style, {
        position: 'fixed',
        left: settings.offset_x + 'px',
        top: settings.offset_y + 'px',
        width: settings.size + 'px',
        height: settings.size + 'px',
        padding: '0',
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        zIndex: graphics.canvases.length    // поверх всех слоёв
    });

    const icon = document.createElement('img');
    icon.draggable = false;
    Object.assign(icon.style, { display: 'block', width: '100%', height: '100%' });
    button.append(icon);

    // обе картинки грузятся заранее, чтобы значок менялся без мигания
    new Image().src = settings.continue_sprite_path;

    function update() {
        icon.src = planetsPause.paused ? settings.continue_sprite_path : settings.pause_sprite_path;
        const label = planetsPause.paused ? 'Продолжить' : 'Пауза';
        button.title = label;
        button.setAttribute('aria-label', label);
    }

    // нажатие на кнопку не должно начинать перетаскивание карты (js/camera.js)
    button.addEventListener('pointerdown', event => event.stopPropagation());
    button.addEventListener('click', () => {
        planetsPause.toggle();
        update();
    });

    update();
    document.body.append(button);
}

Promise.all([
    fetch('data/objects/ui/pause_data.json').then(response => response.json()),
    graphics.ready,
    player.ready    // пауза считается от player.time
]).then(([settings]) => createPauseButton(settings));
