export interface SpritePaletteExt {
  main: string;
  dark: string;
  light: string;
  sec: string;
  acc: string;
  outline: string;
}

function fillStroke(
  ctx: CanvasRenderingContext2D,
  fill: string,
  stroke = '#1b1916',
  lw = 2.0
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.fill();
  ctx.stroke();
}

function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, r = 2.4, iris = '#1c1917') {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, r + 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x + 0.3, y, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 0.5, y - 0.6, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawPonytaLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 38);
  const s = stage === 1 ? 0.94 : 1.1;
  ctx.scale(s, s);
  // Blazing flame tail & mane!
  ctx.beginPath();
  ctx.moveTo(-14, 2);
  ctx.quadraticCurveTo(-26, -8, -16, -18);
  ctx.quadraticCurveTo(-12, -10, -8, -2);
  ctx.closePath();
  fillStroke(ctx, p.sec, '#7c2d12', 1.6);
  // Legs
  for (const lx of [-10, -3, 5, 11]) {
    ctx.beginPath();
    ctx.roundRect(lx - 2, 7, 4, 12, 2);
    fillStroke(ctx, p.main);
    ctx.fillStyle = '#334155';
    ctx.fillRect(lx - 2, 16, 4, 3);
  }
  // Equine body
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Fiery neck mane
  ctx.beginPath();
  ctx.moveTo(4, -3);
  ctx.quadraticCurveTo(-4, -18, 8, -24);
  ctx.quadraticCurveTo(10, -14, 12, -4);
  ctx.closePath();
  fillStroke(ctx, p.sec, '#9a3412', 1.6);
  // Head & Rapidash horn
  ctx.beginPath();
  ctx.ellipse(11, -9, 7.5, 6, 0.25, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(12, -15);
    ctx.lineTo(18, -25);
    ctx.lineTo(15, -13);
    ctx.closePath();
    fillStroke(ctx, '#f8fafc');
  }
  drawEye(ctx, 13, -10, 2.2, '#b91c1c');
  ctx.restore();
}

function drawBronzorLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 34);
  if (stage === 1) {
    // Ancient bronze disc with geometric ring
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    fillStroke(ctx, p.sec, '#0f172a', 1.5);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 2.4, 0, Math.PI * 2);
      fillStroke(ctx, p.light, '#0f172a', 1.2);
    }
    drawEye(ctx, -4.8, 0, 2.6, p.acc);
    drawEye(ctx, 4.8, 0, 2.6, p.acc);
  } else {
    // Bronzong giant temple bell + floating side arms
    ctx.beginPath();
    ctx.roundRect(-22, -4, 7, 15, 3);
    ctx.roundRect(15, -4, 7, 15, 3);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(-14, 15);
    ctx.lineTo(-12, -10);
    ctx.arc(0, -10, 12, Math.PI, 0);
    ctx.lineTo(14, 15);
    ctx.closePath();
    fillStroke(ctx, p.main);
    // Bell crown ring
    ctx.beginPath();
    ctx.arc(0, -21, 5, Math.PI, 0);
    ctx.strokeStyle = p.sec;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Carved geometric band + red eyes
    ctx.fillStyle = p.sec;
    ctx.fillRect(-12, -4, 24, 5);
    drawEye(ctx, -5, -1, 2.6, p.acc);
    drawEye(ctx, 5, -1, 2.6, p.acc);
  }
  ctx.restore();
}

function drawGibleLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.94 : stage === 2 ? 1.05 : 1.15;
  ctx.scale(s, s);
  // Shark dorsal fin!
  ctx.beginPath();
  ctx.moveTo(-4, -10);
  ctx.lineTo(-11, -24);
  ctx.lineTo(4, -14);
  ctx.closePath();
  fillStroke(ctx, p.main);
  // Tail
  ctx.beginPath();
  ctx.moveTo(-8, 10);
  ctx.lineTo(-22, 13);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  fillStroke(ctx, p.main);
  // Torso
  ctx.beginPath();
  ctx.ellipse(0, 6, stage === 1 ? 13 : 11, stage === 1 ? 12 : 14, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Red belly + yellow star/chevron on Garchomp
  ctx.beginPath();
  ctx.ellipse(2, 7, 7, 9, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.4);
  if (stage >= 2) {
    // Winged arm scythes!
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-22, -6);
    ctx.lineTo(-14, 8);
    ctx.closePath();
    ctx.moveTo(10, 0);
    ctx.lineTo(22, -6);
    ctx.lineTo(14, 8);
    ctx.closePath();
    fillStroke(ctx, p.main);
  }
  // Hammerhead / shark snout
  ctx.beginPath();
  ctx.ellipse(2, -9, stage === 3 ? 13 : 10, 7.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage === 3) {
    // Hammerhead side pods + yellow forehead star
    ctx.beginPath();
    ctx.ellipse(-12, -10, 4.5, 2.8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(16, -10, 4.5, 2.8, 0.2, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.arc(2, -11, 2.8, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.1);
  }
  drawEye(ctx, -3, -9, 2.3, '#facc15');
  drawEye(ctx, 7, -9, 2.3, '#facc15');
  ctx.restore();
}

function drawMachopLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.92 : stage === 2 ? 1.06 : 1.14;
  ctx.scale(s, s);
  // Extra pair of muscular arms for Machamp!
  if (stage === 3) {
    ctx.beginPath();
    ctx.ellipse(-18, -7, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(18, -7, 7, 4, 0.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
  }
  // Primary arms
  ctx.beginPath();
  ctx.ellipse(-15, 4, 7, 4.5, -0.25, 0, Math.PI * 2);
  ctx.ellipse(15, 4, 7, 4.5, 0.25, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Torso
  ctx.beginPath();
  ctx.ellipse(0, 6, 11, 12, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Power belt on Machoke/Machamp
  if (stage >= 2) {
    ctx.fillStyle = p.sec;
    ctx.fillRect(-10, 10, 20, 5);
    ctx.beginPath();
    ctx.arc(0, 12.5, 3.2, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
  }
  // Head + triple crest ridges
  ctx.beginPath();
  ctx.arc(0, -10, 8.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  for (const cx of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.ellipse(cx, -18, 2.2, 4.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
  }
  drawEye(ctx, -3.5, -10, 2.3, '#dc2626');
  drawEye(ctx, 3.5, -10, 2.3, '#dc2626');
  ctx.restore();
}

function drawMedititeLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.1;
  ctx.scale(s, s);
  // Puffy meditative trousers/legs
  ctx.beginPath();
  ctx.ellipse(-6, 12, 6.5, 7, 0.2, 0, Math.PI * 2);
  ctx.ellipse(6, 12, 6.5, 7, -0.2, 0, Math.PI * 2);
  fillStroke(ctx, stage === 1 ? p.sec : p.main);
  // Torso
  ctx.beginPath();
  ctx.ellipse(0, 3, 7, 9, 0, 0, Math.PI * 2);
  fillStroke(ctx, stage === 1 ? p.main : p.sec);
  // Iconic onion-crest helmet head!
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.quadraticCurveTo(13, -15, 9, -4);
  ctx.quadraticCurveTo(0, -1, -9, -4);
  ctx.quadraticCurveTo(-13, -15, 0, -23);
  ctx.closePath();
  fillStroke(ctx, stage === 1 ? p.sec : p.main);
  // Yellow forehead jewel on Medicham
  if (stage >= 2) {
    ctx.beginPath();
    ctx.arc(0, -15, 3, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
  }
  drawEye(ctx, -3.5, -8, 2.2, '#1e293b');
  drawEye(ctx, 3.5, -8, 2.2, '#1e293b');
  ctx.restore();
}

function drawRioluLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.94 : 1.12;
  ctx.scale(s, s);
  // Aura sensor dreadlocks!
  ctx.beginPath();
  ctx.ellipse(-11, -7, 3.5, 7.5, 0.35, 0, Math.PI * 2);
  ctx.ellipse(11, -7, 3.5, 7.5, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);
  // Tall pointed jackal ears
  ctx.beginPath();
  ctx.moveTo(-7, -14);
  ctx.lineTo(-10, -25);
  ctx.lineTo(-2, -16);
  ctx.closePath();
  ctx.moveTo(7, -14);
  ctx.lineTo(10, -25);
  ctx.lineTo(2, -16);
  ctx.closePath();
  fillStroke(ctx, p.main);
  // Body + golden fur chest (Lucario) + steel spike!
  ctx.beginPath();
  ctx.ellipse(0, 6, 9, 12, 0, 0, Math.PI * 2);
  fillStroke(ctx, stage === 2 ? p.acc : p.main);
  if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-3, 6);
    ctx.lineTo(3, 6);
    ctx.closePath();
    fillStroke(ctx, '#e2e8f0', '#1b1916', 1.3);
  }
  // Blue shorts/legs
  ctx.beginPath();
  ctx.ellipse(-5, 16, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 16, 4.5, 6, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Head + black aura mask
  ctx.beginPath();
  ctx.ellipse(0, -10, 9.5, 8.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(0, -10, 7.5, 3.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.2);
  drawEye(ctx, -3.5, -10.2, 2.2, '#ef4444');
  drawEye(ctx, 3.5, -10.2, 2.2, '#ef4444');
  ctx.restore();
}

function drawHoundourLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);
  // Devilish arrow tail on Houndoom
  if (stage >= 2) {
    ctx.strokeStyle = p.main;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-22, -4, -18, -14);
    ctx.stroke();
  }
  // Dark hound body + bone ribs
  ctx.beginPath();
  ctx.ellipse(-1, 6, 13, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.strokeStyle = p.acc;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-6, 1);
  ctx.lineTo(-4, 8);
  ctx.moveTo(0, 1);
  ctx.lineTo(1, 8);
  ctx.stroke();
  // Legs
  for (const lx of [-9, -3, 6, 10]) {
    ctx.beginPath();
    ctx.roundRect(lx - 2, 10, 4, 9, 2);
    fillStroke(ctx, p.main);
  }
  // Curved ram horns on Houndoom!
  if (stage >= 2) {
    ctx.strokeStyle = p.acc;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(4, -16, 9, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }
  // Head + crimson snout
  ctx.beginPath();
  ctx.arc(8, -7, 8.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(13, -4, 5.5, 4.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);
  drawEye(ctx, 10, -8.5, 2.3, '#ef4444');
  ctx.restore();
}

function drawRhyhornLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.96 : stage === 2 ? 1.08 : 1.16;
  ctx.scale(s, s);
  // Armored rock body
  ctx.beginPath();
  ctx.ellipse(-1, 5, stage === 1 ? 15 : 13, stage === 1 ? 10.5 : 14, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Orange protector armor plates on Rhyperior
  if (stage === 3) {
    ctx.beginPath();
    ctx.roundRect(-11, -3, 22, 13, 4);
    fillStroke(ctx, p.sec);
  }
  // Head + drill horn!
  ctx.beginPath();
  ctx.ellipse(8, -8, 9.5, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.moveTo(13, -12);
  ctx.lineTo(24, -18);
  ctx.lineTo(15, -5);
  ctx.closePath();
  fillStroke(ctx, p.acc);
  drawEye(ctx, 9, -9, 2.4, '#ef4444');
  ctx.restore();
}

function drawHippopotasLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 38);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);
  // Chunky sand hippo body
  ctx.beginPath();
  ctx.ellipse(-3, 5, 14, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Sand crater spots on back
  ctx.beginPath();
  ctx.ellipse(-6, 1, 5, 3.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);
  // Wide hippo snout
  ctx.beginPath();
  ctx.roundRect(3, -7, 15, 13, 6);
  fillStroke(ctx, p.main);
  // Nostrils + bold eyes
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(13, -1, 1.8, 0, Math.PI * 2);
  ctx.arc(16, -1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  drawEye(ctx, 6, -7, 2.5, stage === 2 ? '#ef4444' : '#1e293b');
  ctx.restore();
}

function drawCroagunkLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);
  // Frog torso + chest bandages / throat sac
  ctx.beginPath();
  ctx.ellipse(0, 7, 10, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage === 1) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-9, 4, 18, 3.5);
  } else {
    // Toxicroak crimson vocal sac + head horn
    ctx.beginPath();
    ctx.arc(0, -1, 5.5, 0, Math.PI * 2);
    fillStroke(ctx, p.acc);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(-4, -14);
    ctx.lineTo(4, -14);
    ctx.closePath();
    fillStroke(ctx, p.acc);
  }
  // Head + bright orange toxic cheek sacs!
  ctx.beginPath();
  ctx.ellipse(0, -8, 10.5, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.arc(-8.5, -5, 3.8, 0, Math.PI * 2);
  ctx.arc(8.5, -5, 3.8, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1.3);
  drawEye(ctx, -4, -9.5, 2.5, '#facc15');
  drawEye(ctx, 4, -9.5, 2.5, '#facc15');
  ctx.restore();
}

function drawSkorupiLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.14;
  ctx.scale(s, s);
  // Segmented scorpion tail curving overhead!
  ctx.beginPath();
  ctx.arc(-12, -4, 6, 0, Math.PI * 2);
  ctx.arc(-14, -13, 5, 0, Math.PI * 2);
  ctx.arc(-6, -19, 4.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Pincers
  ctx.beginPath();
  ctx.ellipse(-15, 9, 6, 4.2, -0.3, 0, Math.PI * 2);
  ctx.ellipse(15, 9, 6, 4.2, 0.3, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);
  // Armored torso
  ctx.beginPath();
  ctx.ellipse(1, 7, 11, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Head
  ctx.beginPath();
  ctx.ellipse(2, -5, 9, 7.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  drawEye(ctx, -2, -6, 2.4, p.acc);
  drawEye(ctx, 6, -6, 2.4, p.acc);
  ctx.restore();
}

function drawWooperLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.14;
  ctx.scale(s, s);
  // Tail
  ctx.beginPath();
  ctx.ellipse(-13, 10, 9, 4.8, -0.25, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Round amphibian body
  ctx.beginPath();
  ctx.ellipse(0, 7, stage === 1 ? 9 : 13, stage === 1 ? 9.5 : 13, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Head
  ctx.beginPath();
  ctx.ellipse(1, -7, stage === 1 ? 11 : 12, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Pink axolotl gill antennae on Wooper
  if (stage === 1) {
    ctx.strokeStyle = p.acc;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-19, -11);
    ctx.moveTo(12, -8);
    ctx.lineTo(21, -11);
    ctx.stroke();
  }
  // Happy derpy smile + bead eyes
  ctx.fillStyle = '#1b1916';
  ctx.beginPath();
  ctx.arc(-4, -8, 2, 0, Math.PI * 2);
  ctx.arc(6, -8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(1, -4, 4.8, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.restore();
}

function drawMagikarpLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 35);
  if (stage === 1) {
    // Classic Magikarp carp with golden crown dorsal fin!
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-22, -9);
    ctx.lineTo(-22, 9);
    ctx.closePath();
    fillStroke(ctx, p.acc);
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-2, -20);
    ctx.lineTo(2, -13);
    ctx.lineTo(6, -20);
    ctx.lineTo(8, -10);
    ctx.closePath();
    fillStroke(ctx, p.sec);
    ctx.beginPath();
    ctx.ellipse(2, 1, 14, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Whiskers
    ctx.strokeStyle = p.sec;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.quadraticCurveTo(20, 8, 17, 15);
    ctx.stroke();
    drawEye(ctx, 8, -2, 3.0, '#1b1916');
  } else {
    // Ferocious coiled Gyarados sea serpent!
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-16, 14);
    ctx.bezierCurveTo(-22, -6, 16, -2, 10, 14);
    ctx.stroke();
    ctx.strokeStyle = p.main;
    ctx.lineWidth = 8.5;
    ctx.stroke();
    // Dragon head + 3-pronged crest
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.lineTo(-10, -25);
    ctx.lineTo(0, -18);
    ctx.lineTo(6, -25);
    ctx.lineTo(9, -14);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.ellipse(2, -9, 12, 9, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Roaring crimson jaws
    ctx.beginPath();
    ctx.ellipse(6, -4, 7, 4.5, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.4);
    drawEye(ctx, 0, -11, 2.5, '#ef4444');
    drawEye(ctx, 8, -11, 2.5, '#ef4444');
  }
  ctx.restore();
}

function drawMarillLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);
  // Zigzag buoy tail!
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-18, -3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-19, -7, 4.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Ears (round on Marill, tall bunny on Azumarill)
  if (stage === 1) {
    ctx.beginPath();
    ctx.arc(-9, -11, 5.2, 0, Math.PI * 2);
    ctx.arc(9, -11, 5.2, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.arc(-9, -11, 2.8, 0, Math.PI * 2);
    ctx.arc(9, -11, 2.8, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1);
  } else {
    ctx.beginPath();
    ctx.ellipse(-6, -18, 3.6, 8.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(6, -18, 3.6, 8.5, 0.2, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
  }
  // Plump blue egg body + white bubbly belly
  ctx.beginPath();
  ctx.ellipse(0, 3, stage === 1 ? 12 : 12.5, stage === 1 ? 12 : 14.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(0, 8, 8.5, 7, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);
  drawEye(ctx, -4, -2, 2.4, '#1b1916');
  drawEye(ctx, 4, -2, 2.4, '#1b1916');
  ctx.restore();
}

function drawMisdreavusLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 35);
  const s = stage === 1 ? 0.96 : 1.1;
  ctx.scale(s, s);
  // Flowing spectral cloak
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.quadraticCurveTo(16, 4, 13, 17);
  ctx.lineTo(5, 12);
  ctx.lineTo(0, 18);
  ctx.lineTo(-5, 12);
  ctx.lineTo(-13, 17);
  ctx.quadraticCurveTo(-16, 4, 0, -10);
  ctx.closePath();
  fillStroke(ctx, p.main);
  // Crimson pearl necklace!
  for (const bx of [-7, -2.5, 2.5, 7]) {
    ctx.beginPath();
    ctx.arc(bx, 4, 2.6, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.1);
  }
  // Head + iconic Mismagius witch hat!
  ctx.beginPath();
  ctx.arc(0, -6, 9, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(-17, -11);
    ctx.quadraticCurveTo(0, -28, 17, -11);
    ctx.quadraticCurveTo(0, -7, -17, -11);
    ctx.closePath();
    fillStroke(ctx, p.main);
  } else {
    // Pink hair tips on Misdreavus
    ctx.beginPath();
    ctx.arc(-11, -9, 4, 0, Math.PI * 2);
    ctx.arc(11, -9, 4, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
  }
  drawEye(ctx, -3.5, -6, 2.4, '#facc15');
  drawEye(ctx, 3.5, -6, 2.4, '#facc15');
  ctx.restore();
}

function drawDuskullLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 35);
  const s = stage === 1 ? 0.96 : stage === 2 ? 1.08 : 1.14;
  ctx.scale(s, s);
  // Shrouded ghost body
  ctx.beginPath();
  ctx.ellipse(0, 6, stage === 1 ? 10 : 14, stage === 1 ? 12 : 14, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage === 1) {
    // White skull mask!
    ctx.beginPath();
    ctx.arc(0, -6, 9.5, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -9, 12, 5.5);
  } else {
    // Mummy wraps / Dusknoir golden chest mouth & antenna
    ctx.fillStyle = p.sec;
    ctx.fillRect(-11, 2, 22, 4);
    ctx.fillRect(-9, 9, 18, 3.5);
    ctx.beginPath();
    ctx.arc(0, -9, 9.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    if (stage === 3) {
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -25);
      ctx.strokeStyle = p.sec;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  // Single glowing crimson cyclops eye!
  ctx.beginPath();
  ctx.arc(0, stage === 1 ? -6.5 : -9, 3.4, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1.3);
  ctx.restore();
}

function drawSpiritomb(ctx: CanvasRenderingContext2D, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  // Odd Keystone base!
  ctx.beginPath();
  ctx.roundRect(-11, 8, 22, 11, 3);
  fillStroke(ctx, p.acc);
  // Swirling purple & green spectral vortex!
  ctx.beginPath();
  ctx.arc(0, -4, 15, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 11, -4 + Math.sin(a) * 10, 3.2, 0, Math.PI * 2);
    fillStroke(ctx, p.sec, '#1b1916', 1.1);
  }
  // Jagged glowing green eyes & grin
  ctx.fillStyle = p.sec;
  ctx.beginPath();
  ctx.arc(-5, -6, 2.8, 0, Math.PI * 2);
  ctx.arc(5, -6, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.sec;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-6, 1);
  ctx.lineTo(-2, 4);
  ctx.lineTo(2, 1);
  ctx.lineTo(6, 4);
  ctx.stroke();
  ctx.restore();
}

function drawRotom(ctx: CanvasRenderingContext2D, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 35);
  // Glowing blue plasma aura & lightning bolts!
  ctx.strokeStyle = p.sec;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-22, -6);
  ctx.lineTo(-17, 3);
  ctx.moveTo(10, 0);
  ctx.lineTo(22, -6);
  ctx.lineTo(17, 3);
  ctx.stroke();
  // Plasma core + lightning spike on top
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.lineTo(6, -11);
  ctx.arc(0, 0, 12, -0.5, Math.PI + 0.5);
  ctx.closePath();
  fillStroke(ctx, p.main, p.sec, 2.6);
  drawEye(ctx, -4.5, -2, 3.2, '#38bdf8');
  drawEye(ctx, 4.5, -2, 3.2, '#38bdf8');
  ctx.restore();
}

function drawShieldonLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.96 : 1.14;
  ctx.scale(s, s);
  // Sturdy armored body
  ctx.beginPath();
  ctx.ellipse(-4, 6, 13, 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Massive castle-wall steel face shield!
  ctx.beginPath();
  ctx.roundRect(0, -14, stage === 1 ? 15 : 19, stage === 1 ? 20 : 25, 4);
  fillStroke(ctx, p.sec);
  // Battlement cutouts / white windows on Bastiodon
  if (stage >= 2) {
    ctx.fillStyle = p.acc;
    ctx.fillRect(4, -10, 4, 5);
    ctx.fillRect(11, -10, 4, 5);
    ctx.fillRect(4, -1, 4, 5);
    ctx.fillRect(11, -1, 4, 5);
  }
  drawEye(ctx, 6, -4, 2.4, '#1b1916');
  ctx.restore();
}

function drawMagnemiteLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 35);
  if (stage === 1) {
    // Horseshoe magnets!
    ctx.strokeStyle = p.main;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-13, 0, 6, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, 0, 6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.fillStyle = p.sec;
    ctx.fillRect(-16, -7, 4, 4);
    ctx.fillRect(12, -7, 4, 4);
    ctx.fillStyle = p.acc;
    ctx.fillRect(-16, 3, 4, 4);
    ctx.fillRect(12, 3, 4, 4);
    // Steel orb + big single eye
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    drawEye(ctx, 0, 0, 4.2, '#1b1916');
  } else if (stage === 2) {
    // Magneton trio!
    for (const [cx, cy] of [[0, -9], [-9, 7], [9, 7]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 8.2, 0, Math.PI * 2);
      fillStroke(ctx, p.main);
      drawEye(ctx, cx, cy, 3.0, '#1b1916');
    }
  } else {
    // Magnezone UFO magnetic saucer!
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Yellow top antenna
    ctx.strokeStyle = p.acc;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(0, -21);
    ctx.stroke();
    // Red central scanner eye + 2 side eyes
    ctx.beginPath();
    ctx.arc(0, 2, 5.2, 0, Math.PI * 2);
    fillStroke(ctx, p.sec, '#1b1916', 1.4);
    drawEye(ctx, -11, 2, 2.6, '#1b1916');
    drawEye(ctx, 11, 2, 2.6, '#1b1916');
  }
  ctx.restore();
}

function drawScytherLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 1.0 : 1.1;
  ctx.scale(s, s);
  // Translucent insect wings
  ctx.beginPath();
  ctx.ellipse(-11, -6, 10, 5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(11, -6, 10, 5, 0.4, 0, Math.PI * 2);
  fillStroke(ctx, 'rgba(226, 232, 240, 0.78)', '#475569', 1.4);
  // Torso
  ctx.beginPath();
  ctx.ellipse(0, 7, 8.5, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage === 1) {
    // Razor mantis scythe blades!
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-22, -8);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.moveTo(8, 2);
    ctx.lineTo(22, -8);
    ctx.lineTo(14, 10);
    ctx.closePath();
    fillStroke(ctx, '#f8fafc');
  } else {
    // Scizor heavy crimson steel pincer claws!
    ctx.beginPath();
    ctx.arc(-16, 4, 6.5, 0, Math.PI * 2);
    ctx.arc(16, 4, 6.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.arc(-16, 4, 2.5, 0, Math.PI * 2);
    ctx.arc(16, 4, 2.5, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.1);
  }
  // Sharp mantis head + crests
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(-8, -11);
  ctx.lineTo(0, -4);
  ctx.lineTo(8, -11);
  ctx.closePath();
  fillStroke(ctx, p.main);
  drawEye(ctx, -3.2, -11, 2.1, p.acc);
  drawEye(ctx, 3.2, -11, 2.1, p.acc);
  ctx.restore();
}

function drawSneaselLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);
  // Iconic red feather fan crown (Weavile) or single feather ear (Sneasel)!
  if (stage === 2) {
    for (const ang of [-0.55, 0, 0.55]) {
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -7, 3.5, 8.5, 0, 0, Math.PI * 2);
      fillStroke(ctx, p.sec);
      ctx.restore();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(-10, -17, 3.5, 8, -0.4, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
  }
  // Sleek dark weasel torso + red collar
  ctx.beginPath();
  ctx.ellipse(0, 7, 8.5, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(0, -1, 10, 4, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);
  // Sharp white ice claws!
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(-17, 11);
  ctx.moveTo(10, 6);
  ctx.lineTo(17, 11);
  ctx.stroke();
  // Head + golden forehead gem
  ctx.beginPath();
  ctx.arc(0, -9, 8.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.arc(0, -12, 2.5, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1);
  drawEye(ctx, -3.5, -8.5, 2.2, '#ef4444');
  drawEye(ctx, 3.5, -8.5, 2.2, '#ef4444');
  ctx.restore();
}

function drawSnoverLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.96 : 1.15;
  ctx.scale(s, s);
  // Snowy evergreen tree body!
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(14, -4);
  ctx.lineTo(18, 16);
  ctx.lineTo(-18, 16);
  ctx.lineTo(-14, -4);
  ctx.closePath();
  fillStroke(ctx, p.main);
  // Green pine skirt & evergreen tufts
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(16, 4);
  ctx.lineTo(18, 16);
  ctx.lineTo(-18, 16);
  ctx.closePath();
  fillStroke(ctx, p.sec);
  // Purple/brown chest accents & fierce snowy eyes
  drawEye(ctx, -4.5, -7, 2.5, '#facc15');
  drawEye(ctx, 4.5, -7, 2.5, '#facc15');
  ctx.restore();
}

function drawSwinubLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.94 : stage === 2 ? 1.06 : 1.16;
  ctx.scale(s, s);
  // Shaggy mammoth/boar mound body
  ctx.beginPath();
  ctx.ellipse(0, 5, stage === 1 ? 13 : 16, stage === 1 ? 9.5 : 13, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Huge curved ivory tusks on Piloswine / Mamoswine!
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(8, 5);
    ctx.quadraticCurveTo(22, 4, 21, -10);
    ctx.quadraticCurveTo(16, 0, 7, 1);
    ctx.closePath();
    fillStroke(ctx, p.acc);
  }
  // Blue ice face mask on Mamoswine
  if (stage === 3) {
    ctx.beginPath();
    ctx.ellipse(6, -2, 8, 5.5, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.sec, '#1b1916', 1.3);
  }
  // Pink snout on Swinub
  if (stage === 1) {
    ctx.beginPath();
    ctx.ellipse(10, 6, 4.5, 3.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
  }
  drawEye(ctx, 5, -2, 2.3, '#1b1916');
  ctx.restore();
}

function drawSnoruntLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  if (stage === 1) {
    // Cozy triangular yellow snow-cape!
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(15, 16);
    ctx.lineTo(-15, 16);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
    drawEye(ctx, -3, 0, 2.1, '#38bdf8');
    drawEye(ctx, 3, 0, 2.1, '#38bdf8');
  } else {
    // Froslass elegant ice kimono & red obi sash!
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.lineTo(7, -6);
    ctx.lineTo(14, 18);
    ctx.lineTo(-14, 18);
    ctx.closePath();
    fillStroke(ctx, p.main);
    // Crimson kimono obi sash!
    ctx.fillStyle = p.acc;
    ctx.fillRect(-10, 4, 20, 4.5);
    // Floating wide sleeves
    ctx.beginPath();
    ctx.ellipse(-14, 1, 6, 9, 0.35, 0, Math.PI * 2);
    ctx.ellipse(14, 1, 6, 9, -0.35, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Crystal horn crown head
    ctx.beginPath();
    ctx.ellipse(0, -12, 10, 8, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(-13, -24);
    ctx.lineTo(-3, -19);
    ctx.closePath();
    ctx.moveTo(8, -16);
    ctx.lineTo(13, -24);
    ctx.lineTo(3, -19);
    ctx.closePath();
    fillStroke(ctx, p.sec);
    drawEye(ctx, -3.5, -12, 2.2, '#facc15');
    drawEye(ctx, 3.5, -12, 2.2, '#facc15');
  }
  ctx.restore();
}

function drawElectabuzzLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 1.0 : 1.14;
  ctx.scale(s, s);
  // Twin plug cables on Electivire
  if (stage >= 2) {
    ctx.strokeStyle = p.sec;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-22, 14, -20, -2);
    ctx.moveTo(8, 8);
    ctx.quadraticCurveTo(22, 14, 20, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-20, -3, 3, 0, Math.PI * 2);
    ctx.arc(20, -3, 3, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.1);
  }
  // Hulking yellow tiger-striped torso
  ctx.beginPath();
  ctx.ellipse(0, 6, stage === 2 ? 15 : 12, 12.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  // Black lightning stripes!
  ctx.fillStyle = p.sec;
  ctx.fillRect(-10, 2, 20, 3.5);
  ctx.fillRect(-9, 9, 18, 3);
  // Head + twin antennae
  ctx.beginPath();
  ctx.arc(0, -10, 9.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.strokeStyle = p.sec;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-5, -18);
  ctx.lineTo(-9, -24);
  ctx.moveTo(5, -18);
  ctx.lineTo(9, -24);
  ctx.stroke();
  drawEye(ctx, -3.8, -10, 2.4, '#ef4444');
  drawEye(ctx, 3.8, -10, 2.4, '#ef4444');
  ctx.restore();
}

function drawWingullLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 35);
  if (stage === 1) {
    // Sweeping seagull wings!
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.quadraticCurveTo(-12, -16, 0, -4);
    ctx.quadraticCurveTo(12, -16, 24, -4);
    ctx.quadraticCurveTo(12, 4, 0, 4);
    ctx.quadraticCurveTo(-12, 4, -24, -4);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.fillStyle = p.sec;
    ctx.fillRect(-20, -6, 6, 4);
    ctx.fillRect(14, -6, 6, 4);
    // Yellow beak
    ctx.beginPath();
    ctx.moveTo(-3, 2);
    ctx.lineTo(0, 12);
    ctx.lineTo(3, 2);
    ctx.closePath();
    fillStroke(ctx, p.acc);
    drawEye(ctx, -3.2, -2, 1.9, '#1b1916');
    drawEye(ctx, 3.2, -2, 1.9, '#1b1916');
  } else {
    // Pelipper huge yellow pelican pouch!
    ctx.beginPath();
    ctx.ellipse(-14, 0, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(14, 0, 9, 5, 0.3, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
    ctx.beginPath();
    ctx.ellipse(0, 7, 14, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.acc);
    ctx.beginPath();
    ctx.ellipse(0, -6, 12, 9, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    drawEye(ctx, -4, -7, 2.5, '#1b1916');
    drawEye(ctx, 4, -7, 2.5, '#1b1916');
  }
  ctx.restore();
}

function drawChatot(ctx: CanvasRenderingContext2D, p: SpritePaletteExt) {
  ctx.save();
  ctx.translate(32, 36);
  // Musical eighth-note head!
  ctx.beginPath();
  ctx.ellipse(-10, 6, 7, 5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(10, 6, 7, 5, 0.4, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);
  ctx.beginPath();
  ctx.ellipse(0, 8, 9.5, 9, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#4ade80');
  // White collar + yellow chest
  ctx.beginPath();
  ctx.ellipse(0, 2, 10, 4.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#f8fafc', '#1b1916', 1.3);
  // Musical note head & stem
  ctx.beginPath();
  ctx.arc(0, -7, 9, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.strokeStyle = p.main;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(6, -12);
  ctx.lineTo(10, -23);
  ctx.lineTo(17, -18);
  ctx.stroke();
  // Colorful beak
  ctx.beginPath();
  ctx.moveTo(3, -6);
  ctx.lineTo(11, -3);
  ctx.lineTo(3, -1);
  ctx.closePath();
  fillStroke(ctx, p.acc);
  drawEye(ctx, -2, -7.5, 2.5, '#ef4444');
  ctx.restore();
}

export function drawSinnohFamilyExt(
  ctx: CanvasRenderingContext2D,
  family: string,
  stage: number,
  p: SpritePaletteExt
): boolean {
  switch (family) {
    case 'ponyta':
      drawPonytaLine(ctx, stage, p);
      return true;
    case 'bronzor':
      drawBronzorLine(ctx, stage, p);
      return true;
    case 'gible':
      drawGibleLine(ctx, stage, p);
      return true;
    case 'machop':
      drawMachopLine(ctx, stage, p);
      return true;
    case 'meditite':
      drawMedititeLine(ctx, stage, p);
      return true;
    case 'riolu':
      drawRioluLine(ctx, stage, p);
      return true;
    case 'houndour':
      drawHoundourLine(ctx, stage, p);
      return true;
    case 'rhyhorn':
      drawRhyhornLine(ctx, stage, p);
      return true;
    case 'hippopotas':
      drawHippopotasLine(ctx, stage, p);
      return true;
    case 'croagunk':
      drawCroagunkLine(ctx, stage, p);
      return true;
    case 'skorupi':
      drawSkorupiLine(ctx, stage, p);
      return true;
    case 'wooper':
      drawWooperLine(ctx, stage, p);
      return true;
    case 'magikarp':
      drawMagikarpLine(ctx, stage, p);
      return true;
    case 'marill':
      drawMarillLine(ctx, stage, p);
      return true;
    case 'misdreavus':
      drawMisdreavusLine(ctx, stage, p);
      return true;
    case 'duskull':
      drawDuskullLine(ctx, stage, p);
      return true;
    case 'spiritomb':
      drawSpiritomb(ctx, p);
      return true;
    case 'rotom':
      drawRotom(ctx, p);
      return true;
    case 'shieldon':
      drawShieldonLine(ctx, stage, p);
      return true;
    case 'magnemite':
      drawMagnemiteLine(ctx, stage, p);
      return true;
    case 'scyther':
      drawScytherLine(ctx, stage, p);
      return true;
    case 'sneasel':
      drawSneaselLine(ctx, stage, p);
      return true;
    case 'snover':
      drawSnoverLine(ctx, stage, p);
      return true;
    case 'swinub':
      drawSwinubLine(ctx, stage, p);
      return true;
    case 'snorunt':
      drawSnoruntLine(ctx, stage, p);
      return true;
    case 'electabuzz':
      drawElectabuzzLine(ctx, stage, p);
      return true;
    case 'wingull':
      drawWingullLine(ctx, stage, p);
      return true;
    case 'chatot':
      drawChatot(ctx, p);
      return true;
    default:
      return false;
  }
}
