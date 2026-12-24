// Дальномер: отрезок между двумя точками карты. Вызывается из js/ui/planet_aim.js.
// style — раздел rangefinder из data/objects/ui/planet_aim_data.json:
//   color — цвет линии;
//   width — толщина линии, пкс карты при зуме 1 (не зависит от зума).
const RANGEFINDER_ALPHA = 0.6;

function drawRangefinder(ctx, from, to, style) {
    ctx.globalAlpha = RANGEFINDER_ALPHA;
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.width / graphics.view.zoom;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
}
