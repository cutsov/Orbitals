// Ползунок скорости движения планет справа от кнопки паузы. Меняет player.time_factor (js/player.js),
// поэтому в data/player_data.json у time_factor должно стоять "any" — иначе значение зафиксировано
// и ползунок только показывает его.
// Значение меняется щелчком по дорожке, перетаскиванием и стрелками клавиатуры (Home/End — края).
// Настройки (data/objects/ui/speed_slider_data.json), размеры в пикселях экрана — от зума не зависят:
//   basis_sprite_path         — подложка
//   slider_sprite_path        — ползунок
//   slider_filled_sprite_path — он же при наводке и перетаскивании
//   width, height             — размер подложки
//   offset_x, offset_y        — отступ от левого и верхнего края окна
//   min, max, step            — пределы и шаг множителя скорости
//   label — подпись со значением: left — отступ от левого края подложки, suffix — текст после числа,
//     font_family, font_weight, font_size, color
//   track — дорожка: left — отступ от левого края подложки, width, height,
//     color — цвет справа от ползунка, filled_color — слева
//   slider — размер ползунка (width, height)
function createSpeedSlider(settings) {
    const { label, track, slider, min, max, step } = settings;
    const fixed = isFixed('time_factor');
    const decimals = (String(step).split('.')[1] || '').length;

    const root = document.createElement('div');
    Object.assign(root.style, {
        position: 'fixed',
        left: settings.offset_x + 'px',
        top: settings.offset_y + 'px',
        width: settings.width + 'px',
        height: settings.height + 'px',
        userSelect: 'none',
        zIndex: graphics.canvases.length    // поверх всех слоёв
    });

    // картинка, растянутая ровно в заданный размер
    function createSprite(path, width, height) {
        const image = document.createElement('img');
        image.src = path;
        image.alt = '';
        image.draggable = false;
        Object.assign(image.style, {
            position: 'absolute',
            display: 'block',
            width: width + 'px',
            height: height + 'px'
        });
        return image;
    }

    const basis = createSprite(settings.basis_sprite_path, settings.width, settings.height);
    Object.assign(basis.style, { left: '0', top: '0' });

    const text = document.createElement('span');
    Object.assign(text.style, {
        position: 'absolute',
        left: label.left + 'px',
        top: '0',
        lineHeight: settings.height + 'px',
        fontFamily: `'${label.font_family}', sans-serif`,
        fontWeight: label.font_weight,
        fontSize: label.font_size + 'px',
        color: label.color,
        whiteSpace: 'nowrap'
    });

    // область нажатия: дорожка с полями в полползунка, чтобы ползунок в крайнем положении тоже ловился
    const area = document.createElement('div');
    Object.assign(area.style, {
        position: 'absolute',
        left: (track.left - slider.width / 2) + 'px',
        top: '0',
        width: (track.width + slider.width) + 'px',
        height: settings.height + 'px',
        cursor: fixed ? 'default' : 'pointer',
        touchAction: 'none'
    });
    area.setAttribute('role', 'slider');
    area.setAttribute('aria-label', 'Скорость');
    area.setAttribute('aria-valuemin', min);
    area.setAttribute('aria-valuemax', max);
    area.setAttribute('aria-disabled', fixed);
    area.tabIndex = fixed ? -1 : 0;

    const line = document.createElement('div');
    Object.assign(line.style, {
        position: 'absolute',
        left: (slider.width / 2) + 'px',
        top: ((settings.height - track.height) / 2) + 'px',
        width: track.width + 'px',
        height: track.height + 'px'
    });

    const knob = createSprite(settings.slider_sprite_path, slider.width, slider.height);
    knob.style.top = ((settings.height - slider.height) / 2) + 'px';

    new Image().src = settings.slider_filled_sprite_path;    // заранее, чтобы менялся без мигания

    let hovered = false;
    let dragId = null;    // pointerId, пока ползунок тянут

    function updateSprite() {
        const active = !fixed && (hovered || dragId !== null);
        knob.src = active ? settings.slider_filled_sprite_path : settings.slider_sprite_path;
    }

    function update() {
        const value = player.time_factor;
        const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)));
        const shown = fixed ? String(value) : value.toFixed(decimals);
        text.textContent = shown + label.suffix;
        knob.style.left = (ratio * track.width) + 'px';
        line.style.background = `linear-gradient(to right, ${track.filled_color} ${ratio * 100}%, ` +
            `${track.color} ${ratio * 100}%)`;
        area.setAttribute('aria-valuenow', value);
        area.setAttribute('aria-valuetext', shown + label.suffix);
    }

    // Приводит значение к шагу и пределам и записывает в player
    function setValue(value) {
        if (fixed) return;
        const stepped = min + Math.round((value - min) / step) * step;
        player.time_factor = Number(Math.min(max, Math.max(min, stepped)).toFixed(decimals));
        update();
    }

    function setFromPointer(event) {
        const x = event.clientX - line.getBoundingClientRect().left;
        setValue(min + x / track.width * (max - min));
    }

    // нажатие на панель не должно начинать перетаскивание карты (js/camera.js)
    root.addEventListener('pointerdown', event => event.stopPropagation());

    area.addEventListener('pointerdown', event => {
        if (event.button !== 0 || fixed) return;
        event.preventDefault();
        area.focus({ focusVisible: false });    // чтобы после щелчка работали стрелки
        dragId = event.pointerId;
        area.setPointerCapture(dragId);
        setFromPointer(event);
        updateSprite();
    });
    area.addEventListener('pointermove', event => {
        if (event.pointerId === dragId) setFromPointer(event);
    });
    // срабатывает и после отпускания кнопки, и при отмене нажатия
    area.addEventListener('lostpointercapture', () => {
        dragId = null;
        updateSprite();
    });
    area.addEventListener('pointerenter', () => {
        hovered = true;
        updateSprite();
    });
    area.addEventListener('pointerleave', () => {
        hovered = false;
        updateSprite();
    });
    area.addEventListener('keydown', event => {
        const value = {
            ArrowLeft: player.time_factor - step,
            ArrowDown: player.time_factor - step,
            ArrowRight: player.time_factor + step,
            ArrowUp: player.time_factor + step,
            Home: min,
            End: max
        }[event.key];
        if (value === undefined) return;
        event.preventDefault();
        setValue(value);
    });

    update();
    area.append(line, knob);
    root.append(basis, text, area);
    document.body.append(root);
}

Promise.all([
    fetch('data/objects/ui/speed_slider_data.json').then(response => response.json()),
    graphics.ready,
    player.ready    // значение берётся из player.time_factor
]).then(([settings]) => createSpeedSlider(settings));
