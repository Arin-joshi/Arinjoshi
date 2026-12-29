/**
 * Draws one of each kind of stroke, letter and glow that the 3D textures are painted with. The
 * browser prepares its code for them on first use, which freezes the screen for up to a quarter
 * second. This gets it over with while the loading coin has not started moving yet.
 */
export function rehearse(gl: WebGL2RenderingContext) {
  const canvas = document.createElement("canvas");
  const size = (canvas.width = canvas.height = 1024);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const c = size / 2;
  ctx.fillStyle = "#777";
  ctx.fillRect(0, 0, size, size);
  for (const glow of [ctx.createRadialGradient(c, c, 0, c, c, c), ctx.createLinearGradient(0, 0, 0, size)]) {
    [0, 0.2, 0.5, 0.8, 1].forEach((at, i) => glow.addColorStop(at, `rgba(255, ${200 - i * 40}, 120, ${1 - at})`));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }
  ctx.fillStyle = ctx.strokeStyle = "#ccc";
  for (const [width, dash] of [[0.8, []], [3, []], [7, [12, 9]]] as [number, number[]][]) {
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(40, 60);
    ctx.lineTo(700, 330);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c, c, 330, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(200, 200, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineJoin = "round";
  for (const px of [30, 65, 360]) {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(px / 100);
    ctx.scale(1.18, 1);
    ctx.font = `900 ${px}px "Anybody Variable", sans-serif`;
    ctx.lineWidth = 30;
    ctx.strokeText("AJ", 0, 0);
    ctx.fillText("AJ", 0, 0);
    ctx.restore();
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillRect(0, 0, size, size);
  // Handing it to WebGL is what makes the browser really draw it.
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
}
