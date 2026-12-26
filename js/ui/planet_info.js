// Информация о планете под курсором: карточка в левом нижнем углу. Какая планета под курсором, определяет
// js/ui/planet_aim.js (hoveredPlanet). В карточке — картинка и имя планеты, табличка «YOUR PLANET»
// (только у планеты игрока, player.choosed_planet), описание (planet_info из planets_data.json)
// и процент исследования (player.research, js/player.js).
// Настройки (data/objects/ui/planet_info_data.json), размеры в пикселях экрана — от зума не зависят:
//   frame_sprite_path — картинка рамки
//   width             — ширина карточки, всё содержимое масштабируется вместе с ней.
//     620 — тот же масштаб картинки frame.svg, что у кнопки паузы и ползунка скорости
//   offset_x, offset_y — отступ от левого и нижнего края окна
//   font_family       — шрифт (подключается в styles.css)
//   color             — цвет текста и пустой части полосы исследования
//   accent_color      — цвет таблички и заполненной части полосы
//   badge_text        — текст таблички планеты игрока
//   research_text     — подпись над полосой исследования

// Сетка разметки: всё ниже задано в этих единицах, затем карточка вместе с рамкой масштабируется до width.
// Пропорции сетки совпадают с пропорциями frame.svg
const PLANET_INFO_WIDTH = 330.3;
const PLANET_INFO_HEIGHT = 232.8;
const PLANET_INFO_ICON = 39;    // сторона картинки планеты

function createPlanetInfo(settings) {
    const scale = settings.width / PLANET_INFO_WIDTH;

    // элемент, абсолютно расположенный в координатах рамки
    function createElement(tag, parent, style) {
        const element = document.createElement(tag);
        Object.assign(element.style, { position: 'absolute', boxSizing: 'border-box', margin: '0' }, style);
        parent.append(element);
        return element;
    }

    // карточка не ловит мышь, чтобы не мешать наводке на планеты и перетаскиванию карты
    const root = createElement('div', document.body, {
        left: settings.offset_x + 'px',
        bottom: settings.offset_y + 'px',
        width: PLANET_INFO_WIDTH + 'px',
        height: PLANET_INFO_HEIGHT + 'px',
        transformOrigin: '0 100%',    // левый нижний угол остаётся на месте при масштабировании
        transform: `scale(${scale})`,
        pointerEvents: 'none',
        userSelect: 'none',
        display: 'none',
        fontFamily: `'${settings.font_family}', sans-serif`,
        color: settings.color,
        zIndex: graphics.uiZIndex('planet_info')
    });

    const frame = createElement('img', root, { left: '0', top: '0', width: '100%', height: '100%' });
    frame.src = settings.frame_sprite_path;
    frame.alt = '';

    const icon = createElement('canvas', root, {
        left: '16px',
        top: '13px',
        width: PLANET_INFO_ICON + 'px',
        height: PLANET_INFO_ICON + 'px'
    });
    const iconCtx = icon.getContext('2d');

    const title = createElement('div', root, {
        left: '63px',
        top: '18px',
        lineHeight: '28px',
        fontSize: '21px',
        fontWeight: '600',
        whiteSpace: 'nowrap'
    });

    const badge = createElement('div', root, {
        right: '11px',
        top: '20px',
        height: '26px',
        padding: '0 6px',
        border: `1px solid ${settings.accent_color}`,    // как линии рамки
        color: settings.accent_color,
        lineHeight: '21px',
        fontSize: '13px',
        fontWeight: '600',
        whiteSpace: 'nowrap'
    });
    badge.textContent = settings.badge_text;

    const description = createElement('div', root, {
        left: '18px',
        top: '75px',
        width: '295px',
        lineHeight: '16px',
        fontSize: '12.5px',
        fontWeight: '600'
    });

    const researchLabel = createElement('div', root, {
        left: '0',
        top: '167px',
        width: '100%',
        textAlign: 'center',
        lineHeight: '22px',
        fontSize: '16px',
        fontWeight: '600'
    });
    researchLabel.textContent = settings.research_text;

    const bar = createElement('div', root, {
        left: '19px',
        top: '195px',
        width: '247px',
        height: '19px',
        background: settings.color
    });
    bar.setAttribute('role', 'progressbar');
    const fill = createElement('div', bar, {
        left: '0',
        top: '0',
        height: '100%',
        background: settings.accent_color
    });

    const percentText = createElement('div', root, {
        right: '18px',
        top: '192px',
        lineHeight: '25px',
        fontSize: '19px',
        fontWeight: '700',
        whiteSpace: 'nowrap'
    });

    let shownName = null;      // чья информация сейчас в карточке
    let iconResolution = 0;    // сторона канваса картинки в физических пикселях

    // Картинка планеты без полей спрайта (как в js/planets_control.js), в разрешении экрана
    function drawIcon(image) {
        const resolution = Math.round(PLANET_INFO_ICON * scale * graphics.dpr);
        if (!image.complete || image.naturalWidth === 0) return;
        iconResolution = resolution;
        icon.width = resolution;
        icon.height = resolution;
        const sx = (image.naturalWidth - PLANET_SPRITE_CONTENT) / 2;
        const sy = (image.naturalHeight - PLANET_SPRITE_CONTENT) / 2;
        iconCtx.drawImage(image, sx, sy, PLANET_SPRITE_CONTENT, PLANET_SPRITE_CONTENT, 0, 0, resolution, resolution);
    }

    function update() {
        const name = hoveredPlanet;
        if (!name) {
            root.style.display = 'none';
            shownName = null;
            return;
        }

        const { data, image } = planets[name];
        if (name !== shownName) {
            shownName = name;
            title.textContent = name;
            description.textContent = data.planet_info;
            iconResolution = 0;
            iconCtx.clearRect(0, 0, icon.width, icon.height);
        }
        if (iconResolution !== Math.round(PLANET_INFO_ICON * scale * graphics.dpr)) drawIcon(image);

        // процент и планета игрока могут меняться, пока карточка открыта
        badge.style.display = name === player.choosed_planet ? 'block' : 'none';
        const percent = Math.floor(player.research[name]);
        percentText.textContent = percent + '%';
        fill.style.width = percent + '%';
        bar.setAttribute('aria-valuenow', percent);

        root.style.display = 'block';
    }

    gameTimer.onTick(update);
}

Promise.all([
    fetch('data/objects/ui/planet_info_data.json').then(response => response.json()),
    graphics.ready,
    player.ready
]).then(([settings]) => createPlanetInfo(settings));
