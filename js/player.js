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
const PLAYER_ANY = 'any';

const player = {
    choosed_planet: null,
    start_time: 0,
    time: null,             // при "any" после загрузки равно start_time
    start_time_factor: 1,
    time_factor: null       // при "any" после загрузки равно start_time_factor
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

player.ready = Promise.all([
    fetch('data/player_data.json').then(response => response.json()),
    fetch('data/objects/planets_data.json').then(response => response.json())
]).then(([playerData, planetsData]) => {
    playablePlanets = new Set(Object.keys(planetsData).filter(name => planetsData[name].playable === true));
    applyPlayerData(playerData);
    if (!isFixed('time_factor')) player.time_factor = player.start_time_factor;
    if (!isFixed('time')) {
        player.time = player.start_time;
        // подписка раньше отрисовки: все слои ждут player.ready, поэтому видят уже обновлённое время
        gameTimer.onTick((elapsed, delta) => { player.time += delta * player.time_factor; });
    }
});
