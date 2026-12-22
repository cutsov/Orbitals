// Глобальный таймер игры. elapsed — время в секундах с момента запуска.
// Подписка: gameTimer.onTick((elapsed, delta) => { ... })
const gameTimer = {
    elapsed: 0,        // секунды
    running: true,
    listeners: [],
    _last: null,
    maxFps: 0,         // 0 = без ограничения; выставляется в graphics.js

    onTick(callback) {
        this.listeners.push(callback);
    },

    start() {
        this.running = true;
    },

    stop() {
        this.running = false;
    },

    reset() {
        this.elapsed = 0;
    },

    _frame(now) {
        if (this._last === null) this._last = now;
        // допуск 2 мс, чтобы джиттер rAF не отбрасывал кадры при maxFps ≈ частоте монитора
        if (this.maxFps > 0 && now - this._last < 1000 / this.maxFps - 2) {
            requestAnimationFrame(t => this._frame(t));
            return;
        }
        const delta = (now - this._last) / 1000;
        this._last = now;

        if (this.running) {
            this.elapsed += delta;
            for (const callback of this.listeners) callback(this.elapsed, delta);
        }
        requestAnimationFrame(t => this._frame(t));
    }
};

requestAnimationFrame(t => gameTimer._frame(t));
