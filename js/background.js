const backgroundCanvas = document.getElementById('background');
const backgroundCtx = backgroundCanvas.getContext('2d');

function drawBackground() {
    backgroundCtx.fillStyle = '#000000';
    backgroundCtx.fillRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);
}

// размер канваса задаёт graphics.js
graphics.ready.then(drawBackground);
