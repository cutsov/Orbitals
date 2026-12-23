// Данные игрока (data/player_data.json).
// Значение из файла перезаписывает переменную в памяти (player), кроме значения "any" —
// такой параметр не трогается и остаётся тем, что уже есть в памяти.
//   choosed_planet — выбранная планета (имя из planets_data.json) или "any".
//     Выбрать можно только планету с "playable": true; иначе choosed_planet = null.
//   time_factor — множитель времени движения планет: 1 = обычная скорость, 0.5 = вдвое медленнее.
const PLAYER_ANY = 'any';

const player = {
    choosed_planet: null,
    time_factor: 1
};

let playablePlanets = new Set();   // имена планет с playable: true

// Выбор планеты: только playable, иначе null. Возвращает true, если выбор принят
function choosePlanet(name) {
    const ok = playablePlanets.has(name);
    player.choosed_planet = ok ? name : null;
    return ok;
}

// Применяет данные из файла к player: всё, что не "any", перезаписывает память
function applyPlayerData(data) {
    for (const key in data) {
        if (data[key] === PLAYER_ANY) continue;
        if (key === 'choosed_planet') choosePlanet(data[key]);
        else player[key] = data[key];
    }
}

player.choosePlanet = choosePlanet;

player.ready = Promise.all([
    fetch('data/player_data.json').then(response => response.json()),
    fetch('data/objects/planets_data.json').then(response => response.json())
]).then(([playerData, planetsData]) => {
    playablePlanets = new Set(Object.keys(planetsData).filter(name => planetsData[name].playable === true));
    applyPlayerData(playerData);
});
