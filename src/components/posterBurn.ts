interface AshParticle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  drift: number;
}

const WIDTH = 600;
const HEIGHT = 760;
const noise = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function makeAsh(context: CanvasRenderingContext2D, height: number): AshParticle[] {
  context.font = 'bold 100px Georgia';
  context.textAlign = 'center';
  context.fillStyle = '#fff';
  context.fillText('MUMBAI', WIDTH / 2, height * 0.58);
  const pixels = context.getImageData(0, 0, WIDTH, height).data;
  const particles: AshParticle[] = [];
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < WIDTH; x += 3) {
      if (pixels[(y * WIDTH + x) * 4 + 3] < 120) continue;
      particles.push({ x: noise(x, y) * WIDTH, y: noise(y, x + 1) * height,
        targetX: x + noise(x, y) - 0.5, targetY: y + noise(y, x) - 0.5, drift: noise(x + 2, y) * Math.PI * 2 });
    }
  }
  context.clearRect(0, 0, WIDTH, height);
  return particles;
}

function drawBurn(context: CanvasRenderingContext2D, paper: HTMLCanvasElement, progress: number) {
  context.drawImage(paper, 0, 0);
  context.globalCompositeOperation = 'destination-out';
  const radius = progress * Math.hypot(WIDTH, paper.height) * 1.15;
  const edge: { x: number; y: number }[] = [];
  for (let index = 0; index <= 480; index++) {
    const angle = index / 480 * Math.PI * 2;
    const uneven = radius * (1 + 0.035 * Math.sin(angle * 17) + 0.02 * Math.sin(angle * 31));
    edge.push({ x: WIDTH - 35 + Math.cos(angle) * uneven, y: 45 + Math.sin(angle) * uneven });
  }
  context.beginPath();
  edge.forEach((point, index) => { if (index === 0) context.moveTo(point.x, point.y); else context.lineTo(point.x, point.y); });
  context.closePath();
  context.fill();
  context.globalCompositeOperation = 'source-atop';
  context.strokeStyle = '#21140e';
  context.lineWidth = 23;
  context.stroke();
  context.strokeStyle = '#a0441e';
  context.lineWidth = 7;
  context.stroke();
  context.strokeStyle = '#e6a14e';
  context.lineWidth = 2;
  context.shadowColor = '#e78032';
  context.shadowBlur = 12;
  context.stroke();
  context.shadowBlur = 0;
  context.globalCompositeOperation = 'source-over';
  for (let index = 0; index < edge.length; index += 13) {
    const point = edge[index];
    if (point.x < 0 || point.x > WIDTH || point.y < 0 || point.y > paper.height) continue;
    const smoke = context.createRadialGradient(point.x, point.y - 20, 2, point.x, point.y - 20, 35);
    smoke.addColorStop(0, '#b8aaa01a');
    smoke.addColorStop(1, '#b8aaa000');
    context.fillStyle = smoke;
    context.fillRect(point.x - 35, point.y - 55, 70, 70);
  }
}

/** Burns the loaded poster image into ash lettering; throws if image or Canvas is unavailable. Returns animation cleanup. */
export function animatePosterBurn(canvas: HTMLCanvasElement, onComplete: () => void, image: HTMLImageElement): () => void {
  if (!image.complete || image.naturalWidth === 0) throw new Error('Damaged poster image is not ready.');
  const context = canvas.getContext('2d');
  const paper = document.createElement('canvas');
  const stencil = document.createElement('canvas');
  const height = canvas.clientWidth > 0 ? Math.round(WIDTH * canvas.clientHeight / canvas.clientWidth) : HEIGHT;
  for (const surface of [canvas, paper, stencil]) { surface.width = WIDTH; surface.height = height; }
  const paperContext = paper.getContext('2d');
  const stencilContext = stencil.getContext('2d', { willReadFrequently: true });
  if (!context || !paperContext || !stencilContext) throw new Error('Canvas rendering is unavailable.');
  const scale = Math.min(WIDTH / image.naturalWidth, height / image.naturalHeight);
  const imageWidth = image.naturalWidth * scale;
  const imageHeight = image.naturalHeight * scale;
  paperContext.drawImage(image, (WIDTH - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
  const particles = makeAsh(stencilContext, height);
  let frame = 0;
  let elapsed = 0;
  let previous: number | undefined;
  function draw(now: number) {
    if (previous !== undefined && !document.hidden) elapsed += Math.min(now - previous, 64);
    previous = now;
    const burn = Math.min(elapsed / 6000, 1);
    const settling = Math.max(0, Math.min((elapsed - 5500) / 3500, 1));
    const mix = settling * settling * (3 - 2 * settling);
    context!.clearRect(0, 0, WIDTH, height);
    if (burn < 1) drawBurn(context!, paper, burn);
    for (const particle of particles) {
      const release = noise(particle.targetX, particle.targetY) * 0.6;
      if (burn < release) continue;
      const swirl = Math.sin(elapsed / 1100 + particle.drift) * 35 * (1 - mix);
      const x = particle.x * (1 - mix) + particle.targetX * mix + swirl;
      const y = (particle.y - burn * 100) * (1 - mix) + particle.targetY * mix;
      context!.fillStyle = settling > 0.5 ? ['#d0c8b7', '#ada594', '#e1d8c6'][Math.floor(noise(particle.targetX, particle.targetY) * 3)] : '#9a8873';
      context!.globalAlpha = Math.min(1, (burn - release) * 5);
      const size = 1 + noise(particle.targetY, particle.targetX) * 1.7;
      context!.fillRect(x, y, size, size * 0.8);
    }
    context!.globalAlpha = 1;
    if (elapsed < 9500) frame = requestAnimationFrame(draw);
    else onComplete();
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
