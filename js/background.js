const backgroundCanvas = document.getElementById('background');
const backgroundCtx = backgroundCanvas.getContext('2d');

function drawBackground() {
    backgroundCanvas.width = window.innerWidth;
    backgroundCanvas.height = window.innerHeight;

    backgroundCtx.fillStyle = '#000000';
    backgroundCtx.fillRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);
}

window.addEventListener('resize', drawBackground);
drawBackground();
