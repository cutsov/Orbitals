// Данные игрока (data/player_data.json).
// Значение из файла перезаписывает переменную в памяти (player), кроме значения "any" —
// такой параметр не трогается и остаётся тем, что уже есть в памяти.
//   choosed_planet — выбранная планета (имя из planets_data.json) или "any"
const PLAYER_ANY = 'any';

const player = {
    choosed_planet: null
};

// Применяет данные из файла к player: всё, что не "any", перезаписывает память
function applyPlayerData(data) {
    for (const key in data) {
        if (data[key] === PLAYER_ANY) continue;
        player[key] = data[key];
    }
}

player.ready = fetch('data/player_data.json')
    .then(response => response.json())
    .then(applyPlayerData);
