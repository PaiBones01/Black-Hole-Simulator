document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 600;
  canvas.height = 600;

  const debugPanel = document.getElementById("debugPanel");

  const G = 0.5;
  const c = 300;
  let massaBN;
  let particulas = [];
  let animacao;
  let engolidas = 0;
  let pausado = false;
  let frame = 0; // usado para animar o gradiente

  function raioSchwarzschild(M) {
    return (2 * G * M) / (c * c);
  }

  class Particula {
    constructor(x, y, vx, vy, massa, cor) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.massa = massa;
      this.cor = cor;
      this.engolida = false;
      this.trilha = [];
    }

    atualizar(dt, massaBN) {
      if (this.engolida) return null;

      const dx = canvas.width/2 - this.x;
      const dy = canvas.height/2 - this.y;
      const r = Math.sqrt(dx*dx + dy*dy);

      const rs = raioSchwarzschild(massaBN);
      if (r <= rs) {
        this.engolida = true;
        engolidas++;
        return null;
      }

      const axNewton = (G * massaBN * dx) / (r*r*r);
      const ayNewton = (G * massaBN * dy) / (r*r*r);

      const L = this.vx * this.y - this.vy * this.x;
      const relativistico = -(G * massaBN * L*L) / (c*c * Math.pow(r,3));
      const axRel = relativistico * dx / r;
      const ayRel = relativistico * dy / r;

      const ax = axNewton + axRel;
      const ay = ayNewton + ayRel;

      this.vx += ax * dt;
      this.vy += ay * dt;

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      this.trilha.push({x: this.x, y: this.y});
      if (this.trilha.length > 50) this.trilha.shift();

      return r;
    }

    desenhar() {
      if (this.engolida) return;

      ctx.beginPath();
      for (let i = 0; i < this.trilha.length - 1; i++) {
        ctx.moveTo(this.trilha[i].x, this.trilha[i].y);
        ctx.lineTo(this.trilha[i+1].x, this.trilha[i+1].y);
      }
      ctx.strokeStyle = this.cor;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.x, this.y, 2, 0, 2 * Math.PI);
      ctx.fillStyle = this.cor;
      ctx.fill();
    }
  }

  function desenharBuracoNegro(rs, energiaMedia, velMedia, engolidas) {
  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height/2, rs, 0, 2 * Math.PI);
  ctx.fillStyle = "black";
  ctx.fill();

  // Normalizar valores para variar cores
  const energiaNorm = Math.min(energiaMedia/50, 1); // escala até 50
  const velNorm = Math.min(velMedia/10, 1);         // escala até 10
  const engolidasNorm = Math.min(engolidas/50, 1);  // escala até 50 partículas

  // Definir cores dinamicamente
  let innerColor = `rgba(${Math.floor(255*energiaNorm)}, ${Math.floor(200*velNorm)}, ${Math.floor(255*(1-energiaNorm))}, 1)`;
  let midColor   = `rgba(${Math.floor(255*velNorm)}, ${Math.floor(100+155*energiaNorm)}, 0, 0.8)`;
  let outerColor = `rgba(255, 255, 255, ${1-engolidasNorm})`;

  const grad = ctx.createRadialGradient(
    canvas.width/2, canvas.height/2, rs,
    canvas.width/2, canvas.height/2, rs+40
  );
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.5, midColor);
  grad.addColorStop(1, outerColor);

  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height/2, rs+40, 0, 2 * Math.PI);
  ctx.fillStyle = grad;
  ctx.fill();
}


  document.getElementById("startBtn").addEventListener("click", () => {
    massaBN = parseFloat(document.getElementById("massaBN").value);
    const planetSize = parseInt(document.getElementById("planetSize").value);
    const planetParticles = parseInt(document.getElementById("planetParticles").value);
    const velInicial = parseFloat(document.getElementById("velInicial").value);

    particulas = [];
    engolidas = 0;

    const cores = [ "cyan"];

    for (let i = 0; i < planetParticles; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const radius = Math.random() * planetSize;
      const x = canvas.width/2 + 150 + radius * Math.cos(angle);
      const y = canvas.height/2 + radius * Math.sin(angle);

      const vx = -Math.sin(angle) * velInicial;
      const vy = Math.cos(angle) * velInicial;

      const cor = cores[Math.floor(Math.random() * cores.length)];
      particulas.push(new Particula(x, y, vx, vy, 1, cor));
    }

    if (animacao) cancelAnimationFrame(animacao);
    pausado = false;
    simular();
  });

  document.getElementById("pauseBtn").addEventListener("click", () => {
    pausado = !pausado;
    if (!pausado) simular();
  });

  // Adicionar partículas com clique
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const vx = (Math.random()-0.5)*2;
    const vy = (Math.random()-0.5)*2;
    particulas.push(new Particula(x, y, vx, vy, 1, "cyan"));
  });

    function simular() {
  if (pausado) return;

  // Camada 1: fundo
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Calcular raio de Schwarzschild primeiro
  const rs = raioSchwarzschild(massaBN);

  // Estatísticas temporárias (serão calculadas depois)
  let distancias = [];

  // Camada 2: buraco negro atrás
  // Aqui você pode passar valores zerados ou placeholders,
  // porque ainda não calculamos energia/velocidade.
  desenharBuracoNegro(rs, 0, 0, engolidas);

  // Camada 3: partículas e trilhas por cima
  particulas.forEach(p => {
    const r = p.atualizar(1, massaBN);
    if (r) distancias.push(r);
    p.desenhar();
  });

  // Estatísticas físicas
  const energiaMedia = distancias.length ? 
    (particulas.filter(p=>!p.engolida)
      .reduce((a,p)=>a+0.5*p.massa*(p.vx*p.vx+p.vy*p.vy),0) / distancias.length).toFixed(2) : 0;

  const velMedia = distancias.length ? 
    (particulas.filter(p=>!p.engolida)
      .reduce((a,p)=>a+Math.sqrt(p.vx*p.vx+p.vy*p.vy),0) / distancias.length).toFixed(2) : 0;

  const minDist = distancias.length ? Math.min(...distancias).toFixed(2) : 0;

  // Atualizar painel
  debugPanel.innerHTML = `
    Massa do buraco negro: ${massaBN}<br>
    Raio de Schwarzschild: ${rs.toFixed(2)} px<br>
    Partículas totais: ${particulas.length}<br>
    Partículas engolidas: ${engolidas}<br>
    Distância média: ${distancias.length ? (distancias.reduce((a,b)=>a+b,0)/distancias.length).toFixed(2) : 0}<br>
    Velocidade média: ${velMedia}<br>
    Energia cinética média: ${energiaMedia}<br>
    Partícula mais próxima: ${minDist}
  `;

  frame++;
  animacao = requestAnimationFrame(simular);
}




});


