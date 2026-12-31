import { drawSinnohFamilyExt } from './sinnoh-sprites-ext';

export interface SpritePalette {
  main: string;
  dark: string;
  light: string;
  sec: string;
  acc: string;
  outline: string;
}

function fillStroke(ctx: CanvasRenderingContext2D, fill: string, stroke = '#1b1916', lw = 2.0) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 3.0,
  iris = '#1c1917',
  shine = true
) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(x + 0.35, y + 0.25, r * 0.65, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  if (shine) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.32, Math.max(0.8, r * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStarlyLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 35);
  const s = stage === 1 ? 0.9 : stage === 2 ? 1.02 : 1.14;
  ctx.scale(s, s);

  // Tail feathers
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.lineTo(-22, 14);
  ctx.lineTo(-17, 4);
  ctx.closePath();
  fillStroke(ctx, p.dark);

  // Body
  ctx.beginPath();
  ctx.ellipse(0, 6, 11, 10, -0.1, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // White chest oval (iconic Starly mark!)
  ctx.beginPath();
  ctx.ellipse(3, 7, 6.2, 7.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);

  // Wing
  ctx.beginPath();
  ctx.ellipse(-6, 5, 7, 5, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.dark);

  // Head
  ctx.beginPath();
  ctx.arc(4, -7, 9, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // White face mask
  ctx.beginPath();
  ctx.ellipse(6.5, -6, 5.5, 5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.1);

  // Crest (curled plume on Staravia, bold red-tipped crest on Staraptor!)
  ctx.beginPath();
  if (stage === 1) {
    ctx.moveTo(2, -15);
    ctx.quadraticCurveTo(8, -22, 12, -14);
    ctx.quadraticCurveTo(7, -14, 2, -15);
    fillStroke(ctx, p.dark);
  } else {
    ctx.moveTo(-1, -14);
    ctx.quadraticCurveTo(5, -26, 15, -18);
    ctx.quadraticCurveTo(9, -15, 4, -13);
    ctx.closePath();
    fillStroke(ctx, stage === 3 ? p.acc : p.dark);
  }

  // Sharp beak
  ctx.beginPath();
  ctx.moveTo(11, -7);
  ctx.lineTo(18, -4.5);
  ctx.lineTo(11, -2.5);
  ctx.closePath();
  fillStroke(ctx, stage === 1 ? p.acc : '#f59e0b', '#1b1916', 1.5);

  // Claws
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-2, 15);
  ctx.lineTo(-4, 20);
  ctx.moveTo(4, 15);
  ctx.lineTo(6, 20);
  ctx.stroke();

  drawEye(ctx, 7.5, -7.5, 2.4, stage === 3 ? '#dc2626' : '#1c1917');
  ctx.restore();
}

function drawBidoofLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.94 : 1.12;
  ctx.scale(s, s);

  // Beaver tail (tufts on Bidoof, flat paddle on Bibarel)
  if (stage === 1) {
    ctx.beginPath();
    ctx.arc(-14, 4, 5.5, 0, Math.PI * 2);
    ctx.arc(-12, -2, 4.5, 0, Math.PI * 2);
    fillStroke(ctx, '#451a03');
  } else {
    ctx.beginPath();
    ctx.ellipse(-15, 6, 9, 5, -0.35, 0, Math.PI * 2);
    fillStroke(ctx, '#334155');
  }

  // Chubby body
  ctx.beginPath();
  ctx.ellipse(-1, 5, 13.5, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Belly patch
  ctx.beginPath();
  ctx.ellipse(2, 8, 8.5, 6, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.2);

  // Paws
  ctx.beginPath();
  ctx.ellipse(-7, 14, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 14, 4.2, 2.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#451a03');

  // Head + fluffy cheeks
  ctx.beginPath();
  ctx.ellipse(6, -5, 10, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Fluffy tan cheek puffs
  ctx.beginPath();
  ctx.arc(1, -1, 4.2, 0, Math.PI * 2);
  ctx.arc(12, -1, 4.2, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.4);

  // Round ears
  ctx.beginPath();
  ctx.arc(0, -12, 3.2, 0, Math.PI * 2);
  ctx.arc(11, -12, 3.2, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Cute buck teeth!
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.2;
  ctx.fillRect(5.2, 0.5, 2.6, 3.6);
  ctx.strokeRect(5.2, 0.5, 2.6, 3.6);
  ctx.fillRect(8.0, 0.5, 2.6, 3.6);
  ctx.strokeRect(8.0, 0.5, 2.6, 3.6);

  // Red nose
  ctx.beginPath();
  ctx.ellipse(7.8, -3.2, 2.6, 1.9, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1.1);

  drawEye(ctx, 4.2, -7.2, 2.3, '#1c1917');
  drawEye(ctx, 11.2, -7.2, 2.3, '#1c1917');
  ctx.restore();
}

function drawKricketotLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.92 : 1.1;
  ctx.scale(s, s);

  // Antennae
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.quadraticCurveTo(-11, -24, -15, -18);
  ctx.moveTo(4, -14);
  ctx.quadraticCurveTo(11, -24, 15, -18);
  ctx.stroke();

  // Violin/cello body
  ctx.beginPath();
  ctx.ellipse(0, 7, 10.5, 11.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Collar + tuxedo belly
  ctx.beginPath();
  ctx.ellipse(0, 6, 5.5, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);

  // Scythe arms on Kricketune
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.quadraticCurveTo(-21, -2, -17, 11);
    ctx.closePath();
    fillStroke(ctx, p.sec);
    ctx.beginPath();
    ctx.moveTo(10, 3);
    ctx.quadraticCurveTo(21, -2, 17, 11);
    ctx.closePath();
    fillStroke(ctx, p.sec);
  }

  // Head
  ctx.beginPath();
  ctx.arc(0, -8, 8.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Iconic Kricketune mustache!
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(-11, -6, -15, -1);
    ctx.quadraticCurveTo(-7, 0, 0, -3);
    ctx.quadraticCurveTo(7, 0, 15, -1);
    ctx.quadraticCurveTo(11, -6, 0, -5);
    fillStroke(ctx, p.sec, '#1b1916', 1.3);
  }

  drawEye(ctx, -3.5, -9, 2.3, '#f59e0b');
  drawEye(ctx, 3.5, -9, 2.3, '#f59e0b');
  ctx.restore();
}

function drawShinxLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.92 : stage === 2 ? 1.04 : 1.15;
  ctx.scale(s, s);

  // Star-tipped tail
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-10, 4);
  ctx.quadraticCurveTo(-19, -4, -18, -12);
  ctx.stroke();

  // Yellow 4-point star at tail tip
  ctx.beginPath();
  ctx.moveTo(-18, -18);
  ctx.lineTo(-16, -13);
  ctx.lineTo(-11, -12);
  ctx.lineTo(-16, -10);
  ctx.lineTo(-18, -5);
  ctx.lineTo(-20, -10);
  ctx.lineTo(-25, -12);
  ctx.lineTo(-20, -13);
  ctx.closePath();
  fillStroke(ctx, p.acc, '#1b1916', 1.4);

  // Body (front blue, hind dark)
  ctx.beginPath();
  ctx.ellipse(-1, 6, 12.5, 9, 0, 0, Math.PI * 2);
  fillStroke(ctx, stage === 3 ? p.sec : p.main);

  // Dark hindquarters / Luxray mane
  ctx.beginPath();
  ctx.ellipse(-7, 7, 7, 7.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.4);

  if (stage >= 2) {
    // Spiky dark mane around neck
    ctx.beginPath();
    ctx.moveTo(-4, -13);
    ctx.lineTo(-11, -4);
    ctx.lineTo(-6, 3);
    ctx.lineTo(2, 6);
    ctx.lineTo(12, 2);
    ctx.lineTo(14, -7);
    ctx.closePath();
    fillStroke(ctx, p.sec);
  }

  // Paws with golden bands
  ctx.beginPath();
  ctx.ellipse(-7, 15, 3.6, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(7, 15, 3.6, 2.6, 0, 0, Math.PI * 2);
  fillStroke(ctx, stage === 1 ? p.main : p.sec);
  ctx.fillStyle = p.acc;
  ctx.fillRect(4.5, 11, 5, 2.2);

  // Large round lynx ears
  ctx.beginPath();
  ctx.arc(-1, -15, 5.2, 0, Math.PI * 2);
  ctx.arc(12, -15, 5.2, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.fillStyle = p.acc;
  ctx.beginPath();
  ctx.arc(-1, -15, 2.2, 0, Math.PI * 2);
  ctx.arc(12, -15, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.ellipse(6, -6, 9.5, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Cute pink/red nose
  ctx.beginPath();
  ctx.arc(8, -3.5, 1.8, 0, Math.PI * 2);
  fillStroke(ctx, '#f472b6', '#1b1916', 1);

  drawEye(ctx, 3, -7.2, 2.6, stage === 3 ? '#facc15' : '#f59e0b');
  drawEye(ctx, 10.5, -7.2, 2.6, stage === 3 ? '#facc15' : '#f59e0b');
  ctx.restore();
}

function drawAbraLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 35);
  const s = stage === 1 ? 0.94 : stage === 2 ? 1.04 : 1.14;
  ctx.scale(s, s);

  // Psychic aura shimmer
  ctx.fillStyle = 'rgba(217, 70, 239, 0.16)';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.beginPath();
  ctx.moveTo(-8, 10);
  ctx.quadraticCurveTo(-18, 14, -19, 4);
  ctx.quadraticCurveTo(-14, 7, -7, 6);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Body + chest armor plate
  ctx.beginPath();
  ctx.ellipse(0, 7, 9, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(0, 5, 7, 5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.3);

  // Silver spoon(s) for Kadabra / Alakazam!
  if (stage >= 2) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(11, 2);
    ctx.lineTo(18, -5);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(19.5, -6.5, 3, 2, -0.7, 0, Math.PI * 2);
    fillStroke(ctx, '#e2e8f0', '#475569', 1.1);
    if (stage === 3) {
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.lineTo(-18, -5);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-19.5, -6.5, 3, 2, 0.7, 0, Math.PI * 2);
      fillStroke(ctx, '#e2e8f0', '#475569', 1.1);
    }
  }

  // Fox-like triangular head + pointed ears
  ctx.beginPath();
  ctx.moveTo(-11, -18);
  ctx.lineTo(-4, -11);
  ctx.lineTo(4, -11);
  ctx.lineTo(11, -18);
  ctx.lineTo(9, -6);
  ctx.lineTo(0, 1);
  ctx.lineTo(-9, -6);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Mustache for Kadabra/Alakazam
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(-2, -3);
    ctx.quadraticCurveTo(-13, -2, -16, 4);
    ctx.moveTo(2, -3);
    ctx.quadraticCurveTo(13, -2, 16, 4);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // Iconic sleepy closed slit eyes on Abra, sharp eyes on evos
  if (stage === 1) {
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(-2, -6);
    ctx.moveTo(6, -7);
    ctx.lineTo(2, -6);
    ctx.stroke();
  } else {
    drawEye(ctx, -4, -7.5, 2.2, '#1c1917');
    drawEye(ctx, 4, -7.5, 2.2, '#1c1917');
  }
  ctx.restore();
}

function drawZubatLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 33);
  const s = stage === 1 ? 0.94 : stage === 2 ? 1.06 : 1.15;
  ctx.scale(s, s);

  // Bat wings
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.quadraticCurveTo(-18, -16, -24, -4);
  ctx.quadraticCurveTo(-18, 2, -16, 10);
  ctx.quadraticCurveTo(-11, 4, -6, 6);
  ctx.closePath();
  fillStroke(ctx, p.sec);

  ctx.beginPath();
  ctx.moveTo(5, -2);
  ctx.quadraticCurveTo(18, -16, 24, -4);
  ctx.quadraticCurveTo(18, 2, 16, 10);
  ctx.quadraticCurveTo(11, 4, 6, 6);
  ctx.closePath();
  fillStroke(ctx, p.sec);

  // Extra lower wings on Crobat
  if (stage === 3) {
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-18, 16);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    fillStroke(ctx, p.acc);
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(18, 16);
    ctx.lineTo(10, 12);
    ctx.closePath();
    fillStroke(ctx, p.acc);
  }

  // Tall ears
  ctx.beginPath();
  ctx.moveTo(-7, -8);
  ctx.lineTo(-11, -21);
  ctx.lineTo(-2, -11);
  ctx.closePath();
  fillStroke(ctx, p.main);

  ctx.beginPath();
  ctx.moveTo(7, -8);
  ctx.lineTo(11, -21);
  ctx.lineTo(2, -11);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Round bat body
  ctx.beginPath();
  ctx.ellipse(0, 1, 9.5, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Open fanged mouth (iconic Golbat/Zubat!)
  ctx.beginPath();
  ctx.ellipse(0, 3, stage === 2 ? 7 : 5, stage === 2 ? 5.5 : 3.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, '#4c0519', '#1b1916', 1.4);

  // Tiny fangs
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-3.5, 0.5);
  ctx.lineTo(-2.3, 4);
  ctx.lineTo(-1.1, 0.5);
  ctx.moveTo(1.1, 0.5);
  ctx.lineTo(2.3, 4);
  ctx.lineTo(3.5, 0.5);
  ctx.fill();

  if (stage >= 2) {
    drawEye(ctx, -4, -4, 2.3, stage === 3 ? '#facc15' : '#1c1917');
    drawEye(ctx, 4, -4, 2.3, stage === 3 ? '#facc15' : '#1c1917');
  }
  ctx.restore();
}

function drawGeodudeLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 35);
  const s = stage === 1 ? 0.94 : stage === 2 ? 1.06 : 1.16;
  ctx.scale(s, s);

  // Muscular rock arms!
  ctx.beginPath();
  ctx.moveTo(-10, -1);
  ctx.lineTo(-21, -7);
  ctx.lineTo(-23, 1);
  ctx.lineTo(-12, 4);
  ctx.closePath();
  fillStroke(ctx, p.main);

  ctx.beginPath();
  ctx.moveTo(10, -1);
  ctx.lineTo(21, -7);
  ctx.lineTo(23, 1);
  ctx.lineTo(12, 4);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Fists
  ctx.beginPath();
  ctx.arc(-21, -3, 4.5, 0, Math.PI * 2);
  ctx.arc(21, -3, 4.5, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Boulder body
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-8, -12);
  ctx.lineTo(7, -13);
  ctx.lineTo(13, -5);
  ctx.lineTo(12, 8);
  ctx.lineTo(5, 13);
  ctx.lineTo(-7, 12);
  ctx.lineTo(-13, 5);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Craggy shell lines on Graveler/Golem
  ctx.strokeStyle = p.dark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-7, -10);
  ctx.lineTo(-2, -3);
  ctx.lineTo(8, -7);
  ctx.stroke();

  if (stage === 3) {
    // Reptilian head peeking out of boulder shell
    ctx.beginPath();
    ctx.ellipse(0, 2, 7.5, 6.2, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
  }

  // Heavy rocky brows + determined eyes
  drawEye(ctx, -4.5, -1.5, 2.5, '#1c1917');
  drawEye(ctx, 4.5, -1.5, 2.5, '#1c1917');
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-8, -5.5);
  ctx.lineTo(-1.5, -3.5);
  ctx.moveTo(8, -5.5);
  ctx.lineTo(1.5, -3.5);
  ctx.stroke();
  ctx.restore();
}

function drawPsyduckLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);

  // 3 head hairs (Psyduck) or fin crest (Golduck)
  if (stage === 1) {
    ctx.strokeStyle = '#1b1916';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(-4, -22);
    ctx.moveTo(0, -16);
    ctx.lineTo(0, -23);
    ctx.moveTo(0, -16);
    ctx.lineTo(4, -22);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-3, -16);
    ctx.lineTo(0, -24);
    ctx.lineTo(5, -15);
    ctx.closePath();
    fillStroke(ctx, p.dark);
  }

  // Duck body
  ctx.beginPath();
  ctx.ellipse(0, 8, 11.5, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Webbed feet
  ctx.beginPath();
  ctx.ellipse(-6, 18, 5, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 18, 5, 2.6, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Head
  ctx.beginPath();
  ctx.arc(0, -7, 10, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Forehead ruby gem on Golduck
  if (stage >= 2) {
    ctx.beginPath();
    ctx.arc(0, -11.5, 2.6, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.1);
  }

  // Wide flat duck bill!
  ctx.beginPath();
  ctx.ellipse(0, -1.5, 7.5, 4.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  drawEye(ctx, -4.5, -8.5, 2.8, '#1c1917');
  drawEye(ctx, 4.5, -8.5, 2.8, '#1c1917');
  ctx.restore();
}

function drawOnixLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 1.0 : 1.12;
  ctx.scale(s, s);

  // Coiled boulder segments from back to front
  const segs = [
    { x: -16, y: 12, r: 5 },
    { x: -11, y: 14, r: 6.5 },
    { x: -4, y: 13, r: 7.5 },
    { x: 4, y: 11, r: 8.2 },
    { x: 10, y: 5, r: 8.8 },
    { x: 6, y: -3, r: 9.2 },
  ];
  for (const seg of segs) {
    ctx.beginPath();
    ctx.arc(seg.x, seg.y, seg.r, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(seg.x - 1, seg.y - 1, seg.r * 0.55, 0.3, 2.2);
    ctx.stroke();
  }

  // Horn on head
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-10, -25);
  ctx.lineTo(2, -16);
  ctx.closePath();
  fillStroke(ctx, stage === 2 ? p.acc : p.light);

  // Iconic angular rock-serpent head
  ctx.beginPath();
  ctx.ellipse(-2, -10, 10.5, 8.5, -0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Heavy lower jaw (Steelix iron jaw)
  ctx.beginPath();
  ctx.ellipse(-5, -4, 8, 4.2, 0.1, 0, Math.PI * 2);
  fillStroke(ctx, stage === 2 ? '#e2e8f0' : p.sec);

  drawEye(ctx, -6, -11, 2.6, stage === 2 ? '#dc2626' : '#1c1917');
  ctx.restore();
}

function drawCranidosLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.14;
  ctx.scale(s, s);

  // Tail
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.lineTo(-21, 10);
  ctx.lineTo(-11, 14);
  ctx.closePath();
  fillStroke(ctx, p.main);

  // Dino body
  ctx.beginPath();
  ctx.ellipse(0, 7, 10, 10.5, 0.15, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Blue stripes
  ctx.fillStyle = p.sec;
  ctx.fillRect(-6, 4, 12, 3.2);

  // Legs
  ctx.beginPath();
  ctx.ellipse(-5, 16, 4.2, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 16, 4.2, 3, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Head
  ctx.beginPath();
  ctx.ellipse(4, -6, 10.5, 9, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Iconic thick blue pachycephalosaurus dome!
  ctx.beginPath();
  ctx.arc(4, -10.5, 9.5, Math.PI, 0);
  ctx.closePath();
  fillStroke(ctx, p.sec);

  // Spikes around dome rim
  ctx.beginPath();
  ctx.moveTo(-5, -12);
  ctx.lineTo(-11, -17);
  ctx.lineTo(-2, -15);
  ctx.closePath();
  fillStroke(ctx, '#f8fafc', '#1b1916', 1.3);
  if (stage >= 2) {
    ctx.beginPath();
    ctx.moveTo(12, -12);
    ctx.lineTo(19, -18);
    ctx.lineTo(10, -15);
    ctx.closePath();
    fillStroke(ctx, '#f8fafc', '#1b1916', 1.3);
  }

  drawEye(ctx, 8, -5.5, 2.7, p.acc);
  ctx.restore();
}

function drawBudewLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.92 : stage === 2 ? 1.04 : 1.14;
  ctx.scale(s, s);

  if (stage === 1) {
    // Budew: cute little green flower bud with yellow bib & twin stalks
    ctx.beginPath();
    ctx.ellipse(0, 6, 9, 10, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.ellipse(0, 8, 6.2, 5, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
    // Bud head
    ctx.beginPath();
    ctx.ellipse(0, -6, 9.5, 9, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Twin curled leaf stalks on top
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.quadraticCurveTo(-9, -22, -4, -22);
    ctx.moveTo(2, -14);
    ctx.quadraticCurveTo(9, -22, 4, -22);
    ctx.strokeStyle = p.sec;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    drawEye(ctx, -3.5, -5.5, 2.3, '#1c1917');
    drawEye(ctx, 3.5, -5.5, 2.3, '#1c1917');
  } else {
    // Roselia / Roserade: rose-bouquet hands + leafy cape + white flower crest!
    // Leafy cape
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-14, 15);
    ctx.lineTo(14, 15);
    ctx.closePath();
    fillStroke(ctx, p.dark);

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 6, 7.5, 10, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);

    // Iconic red & blue rose bouquet hands!
    ctx.beginPath();
    ctx.arc(-15, 2, stage === 3 ? 6.5 : 5.5, 0, Math.PI * 2);
    fillStroke(ctx, '#ef4444');
    ctx.beginPath();
    ctx.arc(15, 2, stage === 3 ? 6.5 : 5.5, 0, Math.PI * 2);
    fillStroke(ctx, '#3b82f6');

    // Head + Roserade white floral hair & masquerade mask
    ctx.beginPath();
    ctx.arc(0, -9, 8.5, 0, Math.PI * 2);
    fillStroke(ctx, stage === 3 ? '#f8fafc' : p.main);

    if (stage === 3) {
      // Green masquerade eye mask
      ctx.beginPath();
      ctx.ellipse(0, -8.5, 7.5, 3.2, 0, 0, Math.PI * 2);
      fillStroke(ctx, '#16a34a', '#1b1916', 1.2);
    }

    drawEye(ctx, -3.2, -8.5, 2.2, '#dc2626');
    drawEye(ctx, 3.2, -8.5, 2.2, '#dc2626');
  }
  ctx.restore();
}

function drawCherubiLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.94 : 1.08;
  ctx.scale(s, s);

  if (stage === 1) {
    // Stem + leaf
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(3, -22, 13, -8);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-2, -18, 6.5, 3.2, -0.4, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);

    // Second tiny sleeping cherry!
    ctx.beginPath();
    ctx.arc(13, -2, 6, 0, Math.PI * 2);
    fillStroke(ctx, p.dark);

    // Main cherry body
    ctx.beginPath();
    ctx.arc(-4, 3, 12.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);

    drawEye(ctx, -8, 1, 2.6, '#1c1917');
    drawEye(ctx, 0.5, 1, 2.6, '#1c1917');
  } else {
    // Cherrim Sunshine blossom!
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 10, -4 + Math.sin(a) * 9, 8.5, 5.5, a, 0, Math.PI * 2);
      fillStroke(ctx, p.main, '#1b1916', 1.5);
    }
    // Yellow body
    ctx.beginPath();
    ctx.ellipse(0, 7, 7, 8, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.acc);
    // Happy blossom face
    ctx.beginPath();
    ctx.arc(0, -4, 7.5, 0, Math.PI * 2);
    fillStroke(ctx, p.sec);
    drawEye(ctx, -2.8, -5, 2.2, '#1c1917');
    drawEye(ctx, 2.8, -5, 2.2, '#1c1917');
  }
  ctx.restore();
}

function drawCombeeLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 35);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);

  // Translucent bee wings
  ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-15, -6, 8, 4.5, -0.45, 0, Math.PI * 2);
  ctx.ellipse(15, -6, 8, 4.5, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (stage === 1) {
    // 3 cute honeycomb hexagons!
    const drawHex = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      fillStroke(ctx, p.main);
    };
    drawHex(-8, -5, 8.2);
    drawHex(8, -5, 8.2);
    drawHex(0, 7, 8.2);
    // Red forehead triangle on bottom cell
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(-3, 6);
    ctx.lineTo(3, 6);
    ctx.closePath();
    fillStroke(ctx, p.acc, '#1b1916', 1);

    drawEye(ctx, -10.5, -5, 1.8, '#1c1917');
    drawEye(ctx, -5.5, -5, 1.8, '#1c1917');
    drawEye(ctx, 5.5, -5, 1.8, '#1c1917');
    drawEye(ctx, 10.5, -5, 1.8, '#1c1917');
    drawEye(ctx, -2.5, 8.5, 1.8, '#1c1917');
    drawEye(ctx, 2.5, 8.5, 1.8, '#1c1917');
  } else {
    // Vespiquen queen dress
    ctx.beginPath();
    ctx.moveTo(-11, -1);
    ctx.lineTo(11, -1);
    ctx.lineTo(14, 17);
    ctx.lineTo(-14, 17);
    ctx.closePath();
    fillStroke(ctx, p.main);
    ctx.fillStyle = p.sec;
    ctx.fillRect(-12, 5, 24, 3.5);
    ctx.fillRect(-13, 12, 26, 3.5);
    // Queen crown head + ruby gem
    ctx.beginPath();
    ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-3, -12);
    ctx.lineTo(3, -12);
    ctx.closePath();
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
    drawEye(ctx, -3.2, -9.5, 2.2, '#ef4444');
    drawEye(ctx, 3.2, -9.5, 2.2, '#ef4444');
  }
  ctx.restore();
}

function drawBunearyLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.1;
  ctx.scale(s, s);

  // Fluffy cream bunny ear puffs!
  ctx.beginPath();
  ctx.ellipse(-10, -17, 5, 9, -0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.arc(-13, -13, 5.2, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  ctx.beginPath();
  ctx.ellipse(10, -15, 5, 8.5, 0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.arc(13, -10, 5.2, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Body + fluffy cream skirt/collar
  ctx.beginPath();
  ctx.ellipse(0, 7, 9.5, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  ctx.beginPath();
  ctx.ellipse(0, 9, 11.5, 6.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Head
  ctx.beginPath();
  ctx.arc(0, -6, 9, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Pink nose
  ctx.beginPath();
  ctx.arc(0, -4, 1.8, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1);

  drawEye(ctx, -3.8, -7, 2.5, '#1c1917');
  drawEye(ctx, 3.8, -7, 2.5, '#1c1917');
  ctx.restore();
}

function drawBuizelLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.94 : 1.12;
  ctx.scale(s, s);

  // Twin propeller tails!
  ctx.beginPath();
  ctx.ellipse(-15, 6, 8, 3.5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(-15, 12, 8, 3.5, 0.35, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Otter body
  ctx.beginPath();
  ctx.ellipse(0, 7, 10, 10.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Cream belly
  ctx.beginPath();
  ctx.ellipse(1, 8, 6, 7.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.2);

  // Iconic yellow flotation sac around neck!
  ctx.beginPath();
  ctx.ellipse(0, -1, 12, 5.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.acc);

  // Head + ear fins
  ctx.beginPath();
  ctx.ellipse(1, -9, 9.5, 8.2, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Blue forearm fins
  ctx.beginPath();
  ctx.ellipse(-11, 5, 4.5, 2.4, -0.4, 0, Math.PI * 2);
  ctx.ellipse(11, 5, 4.5, 2.4, 0.4, 0, Math.PI * 2);
  fillStroke(ctx, '#0284c7');

  drawEye(ctx, -3, -10, 2.4, '#1c1917');
  drawEye(ctx, 5, -10, 2.4, '#1c1917');
  ctx.restore();
}

function drawShellosLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 37);
  const s = stage === 1 ? 0.96 : 1.14;
  ctx.scale(s, s);

  // Slug body
  ctx.beginPath();
  ctx.ellipse(-1, 8, 15, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Yellow/white rim underbelly
  ctx.beginPath();
  ctx.ellipse(-1, 13, 14, 3.8, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1.3);

  // Dorsal spots/shell pattern
  ctx.beginPath();
  ctx.ellipse(-5, 6, 6.5, 4.2, -0.1, 0, Math.PI * 2);
  fillStroke(ctx, p.sec, '#1b1916', 1.2);

  // Neck + rounded slug head with curly ear-frills
  ctx.beginPath();
  ctx.ellipse(7, -4, 9, 9.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Cute horn-buds on top
  ctx.beginPath();
  ctx.arc(3, -14, 3.5, 0, Math.PI * 2);
  ctx.arc(11, -14, 3.5, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  drawEye(ctx, 4.5, -5.5, 2.3, '#1c1917');
  drawEye(ctx, 11.5, -5.5, 2.3, '#1c1917');
  ctx.restore();
}

function drawPachirisuLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.98 : 1.08;
  ctx.scale(s, s);

  // Huge fluffy curled squirrel tail with blue stripe!
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.bezierCurveTo(-26, 12, -26, -20, -6, -18);
  ctx.bezierCurveTo(-12, -10, -14, 0, -4, 4);
  ctx.closePath();
  fillStroke(ctx, p.main);

  ctx.strokeStyle = p.sec;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-18, 2);
  ctx.quadraticCurveTo(-19, -11, -9, -14);
  ctx.stroke();

  // Body
  ctx.beginPath();
  ctx.ellipse(2, 7, 9, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Pointed blue squirrel ears
  ctx.beginPath();
  ctx.moveTo(-2, -13);
  ctx.lineTo(-5, -22);
  ctx.lineTo(3, -15);
  ctx.closePath();
  fillStroke(ctx, p.sec);

  ctx.beginPath();
  ctx.moveTo(6, -13);
  ctx.lineTo(10, -22);
  ctx.lineTo(12, -13);
  ctx.closePath();
  fillStroke(ctx, p.sec);

  // Head
  ctx.beginPath();
  ctx.ellipse(4, -7, 9.5, 8.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Yellow electric cheek pouches!
  ctx.beginPath();
  ctx.arc(-1, -4, 2.8, 0, Math.PI * 2);
  ctx.arc(10, -4, 2.8, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#b45309', 1.1);

  drawEye(ctx, 1.2, -8, 2.4, '#1c1917');
  drawEye(ctx, 7.8, -8, 2.4, '#1c1917');
  ctx.restore();
}

function drawDrifloonLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 33);
  const s = stage === 1 ? 0.96 : 1.12;
  ctx.scale(s, s);

  // Dangling string hands with yellow heart/tassel tips
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, 9);
  ctx.quadraticCurveTo(-9, 17, -11, 21);
  ctx.moveTo(5, 9);
  ctx.quadraticCurveTo(9, 17, 11, 21);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-11, 21, 2.8, 0, Math.PI * 2);
  ctx.arc(11, 21, 2.8, 0, Math.PI * 2);
  fillStroke(ctx, p.acc, '#1b1916', 1.1);

  // Balloon body
  ctx.beginPath();
  ctx.ellipse(0, -1, stage === 2 ? 14 : 11.5, stage === 2 ? 13 : 11.5, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // White cloud puff on top!
  ctx.beginPath();
  ctx.arc(-5, -13, 4.5, 0, Math.PI * 2);
  ctx.arc(0, -15, 5.2, 0, Math.PI * 2);
  ctx.arc(5, -13, 4.5, 0, Math.PI * 2);
  fillStroke(ctx, p.sec);

  // Iconic yellow X tape over mouth!
  ctx.strokeStyle = p.acc;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-4, -3);
  ctx.lineTo(4, 5);
  ctx.moveTo(4, -3);
  ctx.lineTo(-4, 5);
  ctx.stroke();

  // Small bead eyes
  ctx.fillStyle = '#1b1916';
  ctx.beginPath();
  ctx.arc(-5.5, -2.5, 1.8, 0, Math.PI * 2);
  ctx.arc(5.5, -2.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWurmpleLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : stage === 2 ? 1.02 : 1.15;
  ctx.scale(s, s);

  if (stage === 1) {
    // Cute red caterpillar segments
    for (const seg of [
      { x: -13, y: 8, r: 5.5 },
      { x: -6, y: 6, r: 6.5 },
      { x: 1, y: 5, r: 7 },
    ]) {
      ctx.beginPath();
      ctx.arc(seg.x, seg.y, seg.r, 0, Math.PI * 2);
      fillStroke(ctx, p.main);
    }
    // Yellow spikes
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-4, -1);
    ctx.closePath();
    fillStroke(ctx, p.acc, '#1b1916', 1.2);
    // Head
    ctx.beginPath();
    ctx.arc(9, -2, 8, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    drawEye(ctx, 11, -4, 2.5, p.acc);
  } else if (stage === 2) {
    // Silcoon cocoon!
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 12, 0, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    drawEye(ctx, 3, 1, 2.8, p.acc);
  } else {
    // Beautifly butterfly wings!
    ctx.beginPath();
    ctx.ellipse(-13, -5, 11, 8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(13, -5, 11, 8, 0.35, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    ctx.beginPath();
    ctx.ellipse(-11, 8, 8, 6, 0.3, 0, Math.PI * 2);
    ctx.ellipse(11, 8, 8, 6, -0.3, 0, Math.PI * 2);
    fillStroke(ctx, p.main);
    // Colorful wing spots
    ctx.beginPath();
    ctx.arc(-14, -6, 3.6, 0, Math.PI * 2);
    ctx.arc(14, -6, 3.6, 0, Math.PI * 2);
    fillStroke(ctx, p.acc, '#1b1916', 1.1);
    // Body
    ctx.beginPath();
    ctx.ellipse(0, 2, 4.5, 11, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#334155');
    drawEye(ctx, -2, -6, 2.1, '#38bdf8');
    drawEye(ctx, 2, -6, 2.1, '#38bdf8');
  }
  ctx.restore();
}

function drawGastlyLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 34);
  const s = stage === 1 ? 0.96 : stage === 2 ? 1.06 : 1.14;
  ctx.scale(s, s);

  if (stage === 1) {
    // Purple spectral gas aura!
    ctx.fillStyle = 'rgba(147, 51, 234, 0.42)';
    for (const puff of [
      [-12, -8, 9],
      [11, -10, 8],
      [-14, 6, 8],
      [13, 5, 9],
      [0, -15, 9],
      [0, 12, 8],
    ]) {
      ctx.beginPath();
      ctx.arc(puff[0], puff[1], puff[2], 0, Math.PI * 2);
      ctx.fill();
    }
    // Dark core orb
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    fillStroke(ctx, '#1e1b24');
  } else {
    // Spiky Haunter/Gengar silhouette
    ctx.beginPath();
    ctx.moveTo(-13, -16);
    ctx.lineTo(-5, -10);
    ctx.lineTo(0, -16);
    ctx.lineTo(5, -10);
    ctx.lineTo(13, -16);
    ctx.lineTo(14, 6);
    ctx.lineTo(8, 15);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 15);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    fillStroke(ctx, p.main);
  }

  // Mischievous white grin!
  ctx.beginPath();
  ctx.moveTo(-7, 4);
  ctx.quadraticCurveTo(0, 10, 7, 4);
  ctx.quadraticCurveTo(0, 5.5, -7, 4);
  fillStroke(ctx, '#ffffff', '#1b1916', 1.2);

  // Sharp glowing slanted eyes
  ctx.fillStyle = stage === 3 ? '#ef4444' : '#ffffff';
  ctx.strokeStyle = '#1b1916';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-1.5, -1);
  ctx.lineTo(-7, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(1.5, -1);
  ctx.lineTo(7, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMurkrowLine(ctx: CanvasRenderingContext2D, stage: number, p: SpritePalette) {
  ctx.save();
  ctx.translate(32, 36);
  const s = stage === 1 ? 0.96 : 1.14;
  ctx.scale(s, s);

  // Crow wings
  ctx.beginPath();
  ctx.ellipse(-11, 5, 7, 5, -0.45, 0, Math.PI * 2);
  ctx.ellipse(11, 5, 7, 5, 0.45, 0, Math.PI * 2);
  fillStroke(ctx, p.dark);

  // Body + white chest fluff on Honchkrow
  ctx.beginPath();
  ctx.ellipse(0, 7, 10.5, 10, 0, 0, Math.PI * 2);
  fillStroke(ctx, p.main);
  if (stage >= 2) {
    ctx.beginPath();
    ctx.ellipse(0, 8, 7.5, 6.5, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f8fafc', '#1b1916', 1.3);
  }

  // Head
  ctx.beginPath();
  ctx.arc(0, -6, 8.8, 0, Math.PI * 2);
  fillStroke(ctx, p.main);

  // Iconic witch hat / Honchkrow fedora brim!
  ctx.beginPath();
  ctx.moveTo(-15, -10);
  ctx.quadraticCurveTo(0, -24, 15, -10);
  ctx.quadraticCurveTo(0, -7, -15, -10);
  ctx.closePath();
  fillStroke(ctx, p.dark);

  // Yellow hooked beak
  ctx.beginPath();
  ctx.moveTo(4, -6);
  ctx.lineTo(13, -3.5);
  ctx.lineTo(4, -1.5);
  ctx.closePath();
  fillStroke(ctx, p.acc, '#1b1916', 1.4);

  drawEye(ctx, -3, -6.5, 2.5, p.sec);
  drawEye(ctx, 4.5, -6.5, 2.5, p.sec);
  ctx.restore();
}

export function drawSinnohFamily(
  ctx: CanvasRenderingContext2D,
  family: string,
  stage: number,
  p: SpritePalette
): boolean {
  switch (family) {
    case 'starly':
      drawStarlyLine(ctx, stage, p);
      return true;
    case 'bidoof':
      drawBidoofLine(ctx, stage, p);
      return true;
    case 'kricketot':
      drawKricketotLine(ctx, stage, p);
      return true;
    case 'shinx':
      drawShinxLine(ctx, stage, p);
      return true;
    case 'abra':
      drawAbraLine(ctx, stage, p);
      return true;
    case 'zubat':
      drawZubatLine(ctx, stage, p);
      return true;
    case 'geodude':
      drawGeodudeLine(ctx, stage, p);
      return true;
    case 'psyduck':
      drawPsyduckLine(ctx, stage, p);
      return true;
    case 'onix':
      drawOnixLine(ctx, stage, p);
      return true;
    case 'cranidos':
      drawCranidosLine(ctx, stage, p);
      return true;
    case 'budew':
      drawBudewLine(ctx, stage, p);
      return true;
    case 'cherubi':
      drawCherubiLine(ctx, stage, p);
      return true;
    case 'combee':
      drawCombeeLine(ctx, stage, p);
      return true;
    case 'buneary':
      drawBunearyLine(ctx, stage, p);
      return true;
    case 'buizel':
      drawBuizelLine(ctx, stage, p);
      return true;
    case 'shellos':
      drawShellosLine(ctx, stage, p);
      return true;
    case 'pachirisu':
      drawPachirisuLine(ctx, stage, p);
      return true;
    case 'drifloon':
      drawDrifloonLine(ctx, stage, p);
      return true;
    case 'wurmple':
      drawWurmpleLine(ctx, stage, p);
      return true;
    case 'gastly':
      drawGastlyLine(ctx, stage, p);
      return true;
    case 'murkrow':
      drawMurkrowLine(ctx, stage, p);
      return true;
    default:
      return drawSinnohFamilyExt(ctx, family, stage, p);
  }
}
