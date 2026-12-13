export function phase(progress, start, end) {
  const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function drawLayer(g, image, x, y, width, angle = 0, opacity = 1) {
  if (opacity <= 0) return;
  const height = width * image.height / image.width;
  g.save();
  g.globalAlpha = opacity;
  g.translate(x, y);
  g.rotate(angle);
  g.drawImage(image, -width / 2, -height / 2, width, height);
  g.restore();
}

function ink(g, d, color, weight = 1) {
  g.strokeStyle = color;
  g.lineWidth = weight;
  g.stroke(new Path2D(d));
}

function chart(g, w, h, opacity, mobile) {
  g.save();
  g.globalAlpha = opacity;
  g.scale(w / 1280, h / 720);
  g.lineCap = "round";
  g.setLineDash([7, 8]);
  ink(g, "M-20 471 C50 406 201 478 159 518 C118 559 91 409 277 448 S307 507 412 495", "#9b4b31", 2);
  ink(g, "M886 487 C974 539 1184 517 1112 557 C1057 587 1168 446 1320 477", "#9b4b31", 2);
  g.setLineDash([]);
  for (let i = 0; i < 42; i++) {
    const x = (i * 231.3) % 1270;
    const y = 316 + (i * 127.4) % 282;
    if (x > 345 && x < 930) continue;
    ink(g, `M${x} ${y}q5 3 10 0t10 0t10 0`, "#57757188", 1.1);
  }
  if (!mobile) {
    for (const [x,y] of [[388,344],[407,332],[431,345],[850,346],[872,333]]) {
      ink(g,`M${x} ${y}q6 -3 10 3q4 -7 10 -7`,"#544632",1.7);
    }
  }
  g.restore();
}

// Sample the crest by horizontal position. Revisiting a position restores its wake.
function sea(g, art, start, end, y, amplitude, travel, opacity, mobile) {
  const length = end - start;
  const crest = u => y + amplitude * Math.sin(u * Math.PI * 4) * Math.sin(u * Math.PI);
  const point = u => [start + u * length, crest(u)];
  const depth = mobile ? 19 : 32;
  const count = Math.ceil(length * travel);
  const samples = Array.from({length: count + 1}, (_, i) => point(Math.min(i / length, travel)));
  g.save();
  g.globalAlpha = opacity;
  g.lineCap = "round";
  for (let j = 0; j < 5; j++) {
    g.beginPath();
    for (const [x, top] of samples) g.lineTo(x, top);
    for (let i = count; i >= 0; i--) {
      const [x, top] = samples[i];
      const wash = depth * Math.min(1, i / 14, (count - i) / 14);
      g.lineTo(x, top + wash * (1 - j * .17) + Math.sin(i * 3.7 + j) * 1.3);
    }
    g.fillStyle = "rgba(53,112,130,.29)";
    g.fill();
  }
  g.beginPath();
  for (const [x, top] of samples) g.lineTo(x, top);
  g.strokeStyle = "#fffae4";
  g.lineWidth = 3.1;
  g.stroke();
  for (let i = 4; i < count; i += 4) {
    const [x, top] = samples[i];
    g.fillStyle = "#fff9dfbb";
    g.fillRect(x, top + Math.sin(i) * 3, 2, 1.4);
    if (i % 12 === 0) g.fillRect(x, top + depth * (.48 + .2 * Math.sin(i)), 5, 1);
  }
  for (const side of [.15,.55]) {
    g.beginPath();
    for (let i = count; i >= Math.max(count - 65, 0); i--) {
      const [x, top] = samples[i];
      g.lineTo(x, top + side * depth * (count - i) / 65);
    }
    g.strokeStyle = "#fff9df";
    g.lineWidth = 1.6;
    g.stroke();
  }
  g.restore();
  const [x, top] = point(travel);
  const angle = Math.atan2(crest(travel) - crest(Math.max(0, travel - .035)), length * .035) * .7;
  const size = boatSize(mobile, length, travel);
  g.save();
  g.translate(x, top);
  g.rotate(angle);
  drawLayer(g, art.boat, -size * .25, -size * .222, size, 0, opacity);
  g.restore();
}

function boatSize(mobile, length, travel) {
  const launch = phase(travel, 0, .23);
  return (mobile ? 67 : Math.min(135, length * .27)) * (.47 + .53 * launch);
}

export function drawVoyage(g, art, w, h, progress) {
  const mobile = w / h < .96;
  const enter = phase(progress, .055, .18);
  const travel = phase(progress, .25, .745);
  const exit = phase(progress, .815, .936);
  const end = phase(progress, .87, .975);
  const middle = enter * (1 - exit);
  g.clearRect(0, 0, w, h);
  chart(g, w, h, 1 - enter, mobile);
  const width = Math.min(w * (mobile ? 1.31 : .71), h * 1.27);
  const mapWidth = width * (1 - enter * .5 + .04 * travel);
  const mapY = mobile ? .573 : .638;
  drawLayer(g, art.island, w * .5, h * (mapY + enter * (.79 - mapY) - exit * .1), mapWidth, 0, (1 - .43 * enter) * (1 - exit));
  const compassWidth = Math.min(w * (mobile ? .21 : .135), h * .21);
  drawLayer(g, art.compass, w * (mobile ? .82 : .851), h * (mobile ? .753 : .56), compassWidth, -.14 + progress * .58, (.91 - middle * .69) * (1 - exit));
  const boatWidth = Math.min(w * (mobile ? .21 : .126), h * .2);
  const harborX = w * (mobile ? .17 : .205);
  const harborY = h * (mobile ? .746 : .644);
  if (enter < 1) {
    g.save();
    g.translate(harborX,harborY);
    g.scale(boatWidth / 100,boatWidth / 100);
    g.globalAlpha = 1 - enter;
    for (let i = 0; i < 7; i++) {
      ink(g,`M${-50 + i * 5} ${19 + i * 2.6}q15 3 29 0t26 0t22 0`,"#45646bc0",.9);
    }
    g.restore();
  }
  const noteWidth = Math.min(w * (mobile ? .365 : .245), h * .50);
  const left = noteWidth * .49 + w * (mobile ? .01 : .055) * enter;
  const row = h * (mobile ? .535 : .54) - exit * h * .09;
  for (let i = 0; i < 2; i++) {
    const x = i ? w - left : left;
    const tilt = i ? .059 : -.073;
    drawLayer(g,art.papers[i],x,row,noteWidth,tilt,middle);
    g.save();
    g.translate(x,row);
    g.rotate(tilt);
    g.globalAlpha = middle * phase(progress,.118,.19);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#34271b";
    g.font = `700 ${noteWidth * .26}px Caveat, cursive`;
    g.fillText(i ? "Me" : "You",i ? 0 : -noteWidth * .055,0);
    g.restore();
  }
  const edge = left + noteWidth * .34;
  if (progress < .25) {
    const approach = phase(progress, .04, .25);
    const size = boatSize(mobile, w - 2 * edge, 0);
    const x = harborX + (edge - size * .25 - harborX) * phase(progress,.04,.145);
    const y = harborY + (row - size * .222 - harborY) * approach - Math.sin(approach * Math.PI) * noteWidth * .48;
    drawLayer(g, art.boat, x, y, boatWidth + (size - boatWidth) * approach, -.07 * (1 - approach));
  } else if (exit < 1) {
    sea(g,art,edge,w-edge,row,Math.min(h*.10,(w-2*edge)*.18),travel,middle,mobile);
  }
  const paperWidth = w < 760 ? Math.min(155,w*.38) : w * .135;
  const offset = w < 760 ? paperWidth * .56 : w * .08;
  for (const side of [-1,1]) {
    drawLayer(g,art.small[side===1?1:0],w*.5+side*offset,h*(.74+(1-end)*.32)+paperWidth*44/173,
      paperWidth*229/173,side*.029,phase(progress,.87,.96));
  }
  return [1,phase(progress,.073,.13),phase(progress,.245,.3),phase(progress,.699,.765),phase(progress,.838,.897)];
}
