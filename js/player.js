// Данные игрока (data/player_data.json).
// Правило для всех параметров файла, включая добавленные в будущем:
//   значение — параметр зафиксирован: берётся из файла, код изменить его не может;
//   "any"    — параметр свободный: остаётся значение из памяти (player), и код может его менять.
// Для нового параметра достаточно добавить ключ в файл. Если при "any" ему нужно
// начальное значение, оно задаётся в объекте player ниже (иначе будет null).
//
//   choosed_planet — выбранная планета (имя из planets_data.json).
//     Выбрать можно только планету с "playable": true; иначе choosed_planet = null.
//   time_factor — множитель времени движения планет: 1 = обычная скорость, 0.5 = вдвое медленнее.
//     Если задано значение, оно действует всё время и start_time_factor не учитывается.
//   start_time_factor — множитель времени, с которым игра начинается при запуске, когда
//     time_factor свободный ("any"); дальше его можно менять ползунком.
//   start_time — время (секунды игрового времени), с которого игра начинается при запуске.
//   time — текущее игровое время. При "any" начинается со start_time и растёт каждый тик таймера
//     с учётом time_factor.
//   research — процент исследования каждой планеты: имя планеты -> число от 0 до 100 или "any".
//     Правило то же, но для каждой планеты отдельно: число фиксирует процент этой планеты,
//     при "any" (или если планеты нет в списке) она начинает с 0, дальше процент меняет код
//     через player.setResearch.
const PLAYER_ANY = 'any';

const player = {
    choosed_planet: null,
    start_time: 0,
    time: null,             // при "any" после загрузки равно start_time
    start_time_factor: 1,
    time_factor: null,      // при "any" после загрузки равно start_time_factor
    research: {}            // после загрузки содержит все планеты
};

let playablePlanets = new Set();   // имена планет с playable: true

// true, если параметр зафиксирован значением из файла
function isFixed(key) {
    const property = Object.getOwnPropertyDescriptor(player, key);
    return property !== undefined && !property.writable;
}

// Выбор планеты: только playable, иначе null. Возвращает true, если выбор принят
// (при зафиксированной планете выбор не меняется)
function choosePlanet(name) {
    if (isFixed('choosed_planet')) return false;
    const ok = playablePlanets.has(name);
    player.choosed_planet = ok ? name : null;
    return ok;
}

function clampPercent(percent) {
    return Math.min(100, Math.max(0, percent));
}

// Меняет процент исследования планеты, значение ограничивается диапазоном 0..100.
// Возвращает true, если изменение принято (нет — если планета неизвестна, значение не число
// или процент этой планеты зафиксирован файлом)
function setResearch(name, percent) {
    const property = Object.getOwnPropertyDescriptor(player.research, name);
    if (!property?.writable || !Number.isFinite(percent)) return false;
    player.research[name] = clampPercent(percent);
    return true;
}

// Фиксирует проценты тех планет, для которых в файле задано число
function applyResearch(research) {
    for (const name in research) {
        if (!Object.hasOwn(player.research, name) || !Number.isFinite(research[name])) continue;
        Object.defineProperty(player.research, name, { value: clampPercent(research[name]), writable: false });
    }
}

// Замораживает и вложенные объекты/массивы, чтобы их нельзя было поменять изнутри
function deepFreeze(value) {
    if (value !== null && typeof value === 'object') {
        Object.values(value).forEach(deepFreeze);
        Object.freeze(value);
    }
    return value;
}

// Применяет данные из файла к player по правилу из шапки
function applyPlayerData(data) {
    for (const key in data) {
        if (key === 'research') {   // разбирается по планетам, сам объект остаётся изменяемым
            applyResearch(data[key]);
            continue;
        }
        if (data[key] === PLAYER_ANY) {
            if (!(key in player)) player[key] = null;
            continue;
        }
        if (key === 'choosed_planet') choosePlanet(data[key]);
        else player[key] = deepFreeze(data[key]);
        Object.defineProperty(player, key, { writable: false });
    }
}

player.choosePlanet = choosePlanet;
player.setResearch = setResearch;

player.ready = Promise.all([
    fetch('data/player_data.json').then(response => response.json()),
    fetch('data/objects/planets_data.json').then(response => response.json())
]).then(([playerData, planetsData]) => {
    playablePlanets = new Set(Object.keys(planetsData).filter(name => planetsData[name].playable === true));
    // сначала 0 для всех планет; числа из файла заменят и зафиксируют значения
    player.research = Object.fromEntries(Object.keys(planetsData).map(name => [name, 0]));
    applyPlayerData(playerData);
    if (!isFixed('time_factor')) player.time_factor = player.start_time_factor;
    if (!isFixed('time')) {
        player.time = player.start_time;
        // подписка раньше отрисовки: все слои ждут player.ready, поэтому видят уже обновлённое время
        gameTimer.onTick((elapsed, delta) => { player.time += delta * player.time_factor; });
    }
});
