(function (root) {
  'use strict';

  function ellipse(context, x, y, width, height, fill) {
    context.beginPath();
    context.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
  }

  function leaf(context, x, y, angle, length, width, dark = '#45721b') {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    const shade = context.createLinearGradient(-width, -length, width, -length / 3);
    shade.addColorStop(0, '#d2df55');
    shade.addColorStop(.47, '#86aa2b');
    shade.addColorStop(1, dark);
    context.beginPath();
    context.moveTo(0, 0);
    context.bezierCurveTo(-width * 1.12, -length * .38, -width, -length * .92, 0, -length);
    context.bezierCurveTo(width * .89, -length * .9, width * .78, -length * .45, 0, 0);
    context.fillStyle = shade;
    context.shadowColor = '#30220559';
    context.shadowOffsetY = 1.7;
    context.shadowBlur = 2.5;
    context.fill();
    context.shadowColor = 'transparent';
    context.beginPath();
    context.moveTo(0, -length * .12);
    context.quadraticCurveTo(-width * .16, -length * .47, 0, -length * .8);
    context.strokeStyle = '#e1ed8170';
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }

  function stem(context, baseX, baseY, topX, topY, width = 5) {
    const color = context.createLinearGradient(topX - width / 2, 0, topX + width / 2, 0);
    color.addColorStop(0, '#afca50');
    color.addColorStop(1, '#47751b');
    context.beginPath();
    context.moveTo(baseX, baseY);
    context.quadraticCurveTo(baseX - 1, (baseY + topY) / 2, topX, topY);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.stroke();
  }

  function sprout(context, tomato) {
    const color = tomato ? '#3d792d' : '#618020';
    stem(context, 49, 77, 51, tomato ? 43 : 51, 6);
    leaf(context, 51, 59, tomato ? -1.18 : -.92, 30, 12, color);
    leaf(context, 51, 56, tomato ? 1.17 : .91, 28, 11, color);
    if (tomato) leaf(context, 51, 48, -.10, 25, 9, color);
  }

  function carrot(context, mature) {
    context.save();
    const size = mature ? 1 : .72;
    context.translate(50, mature ? 47 : 55);
    context.scale(size, size);
    stem(context, 0, 5, -3, -20, 5);
    leaf(context, -3, 3, -.81, 32, 10);
    leaf(context, -4, -2, -.37, 40, 10);
    leaf(context, -1, -4, .12, 42, 10);
    leaf(context, 3, 1, .62, 35, 10);
    if (mature) leaf(context, 5, 3, 1.03, 28, 8);
    const body = context.createRadialGradient(-8, 7, 2, 2, 21, 39);
    body.addColorStop(0, '#ffcc5c');
    body.addColorStop(.36, '#ff8c20');
    body.addColorStop(.76, '#dd5110');
    body.addColorStop(1, '#8c310c');
    context.beginPath();
    context.moveTo(-21, 12);
    context.bezierCurveTo(-20, -3, 17, -7, 23, 9);
    context.bezierCurveTo(28, 18, 10, 47, 2, 47);
    context.bezierCurveTo(-5, 48, -21, 24, -21, 12);
    context.fillStyle = body;
    context.shadowColor = '#331a0e9c';
    context.shadowBlur = 4;
    context.shadowOffsetY = 3;
    context.fill();
    context.shadowColor = 'transparent';
    for (const [x, y, direction] of [[-15, 12, 1], [11, 19, -1], [-8, 28, 1], [7, 35, -1]]) {
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + 3 * direction, y + 1, x + 7 * direction, y + 2);
      context.lineWidth = 1.7;
      context.strokeStyle = '#a93c1375';
      context.stroke();
    }
    context.restore();
  }

  function tomatoFruit(context, x, y, radius, mature) {
    const shade = context.createRadialGradient(x - radius * .42, y - radius * .52, 1, x, y, radius * 1.1);
    if (mature) {
      shade.addColorStop(0, '#ffb16d');
      shade.addColorStop(.36, '#ff532b');
      shade.addColorStop(1, '#a92214');
    } else {
      shade.addColorStop(0, '#e6e77c');
      shade.addColorStop(.47, '#97b334');
      shade.addColorStop(1, '#426620');
    }
    ellipse(context, x, y, radius, radius * .92, shade);
    const top = y - radius * .78;
    for (const angle of [-1.5, -.61, .61, 1.5]) {
      leaf(context, x, top, angle, radius * .68, radius * .24, '#235b1c');
    }
  }

  function tomatoes(context, mature) {
    stem(context, 47, 81, 47, 23, 5);
    stem(context, 64, 62, 47, 32, 3.7);
    leaf(context, 45, 30, -.85, 25, 9, '#326b28');
    leaf(context, 48, 28, .5, 25, 8, '#326b28');
    leaf(context, 48, 36, 1.1, 25, 8, '#326b28');
    leaf(context, 48, 46, -1.25, 23, 8, '#326b28');
    leaf(context, 48, 48, 1.32, 24, 8, '#326b28');
    if (mature) tomatoFruit(context, 35, 68, 20, true);
    tomatoFruit(context, mature ? 65 : 55, mature ? 63 : 65, mature ? 19 : 17, mature);
  }

  function sprite(tile) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    const context = canvas.getContext('2d');
    context.scale(1.92, 1.92);
    const ground = context.createRadialGradient(49, 83, 1, 49, 83, 40);
    ground.addColorStop(0, '#1b1007a6');
    ground.addColorStop(1, '#38201400');
    ellipse(context, 49, 83, tile === 6 ? 42 : 31, 9, ground);
    if (tile === 1 || tile === 4) sprout(context, tile === 4);
    if (tile === 2 || tile === 3) carrot(context, tile === 3);
    if (tile === 5 || tile === 6) tomatoes(context, tile === 6);
    return canvas.toDataURL();
  }

  const sprites = [];
  root.GardenArt = Object.freeze({
    sprite(tile) {
      if (!sprites[tile]) sprites[tile] = sprite(tile);
      return sprites[tile];
    }
  });
}(globalThis));
