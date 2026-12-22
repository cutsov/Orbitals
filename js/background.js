const backgroundCanvas = document.getElementById('background');
const backgroundCtx = backgroundCanvas.getContext('2d');

function drawBackground() {
    graphics.beginFrame(backgroundCtx);
    backgroundCtx.fillStyle = '#000000';
    backgroundCtx.fillRect(0, 0, graphics.width, graphics.height);
}

// размер канваса задаёт graphics.js
graphics.ready.then(() => {
    graphics.onChange(drawBackground);
    drawBackground();
});
