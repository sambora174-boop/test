const startButton = document.getElementById('startButton');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let audioContext;
let analyser;
let dataArray;
let particles = []; // Array untuk menyimpan partikel

// Class untuk membuat partikel bercahaya
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 4 + 1;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        this.velocityX = Math.cos(angle) * speed;
        this.velocityY = Math.sin(angle) * speed;
        this.life = 1.0; // Opacity partikel
    }

    update() {
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.life -= 0.02; // Partikel memudar seiring waktu
    }

    draw(context) {
        context.beginPath();
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.fillStyle = this.color.replace(')', `, ${this.life})`).replace('hsl', 'hsla');
        context.fill();
    }
}

startButton.addEventListener('click', async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        startButton.style.display = 'none';

        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;

        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);

        draw();
    } catch (err) {
        console.error('Akses mikrofon ditolak atau error:', err);
        alert('Tolong izinkan akses mikrofon!');
    }
});

function draw() {
    requestAnimationFrame(draw);
    analyser.getByteFrequencyData(dataArray);

    let bassSum = 0;
    for (let i = 0; i < 10; i++) {
        bassSum += dataArray[i];
    }
    const avgBass = bassSum / 10;

    // Warna bergeser sangat cepat, background kilat saat bass keras
    const hue = (Date.now() / 10) % 360;
    const lightness = 2 + (avgBass / 255) * 30; // Bisa menyala lebih terang
    document.body.style.backgroundColor = `hsl(${hue}, 80%, ${lightness}%)`;

    // Jejak yang lebih transparan agar efek glow terlihat jelas
    ctx.fillStyle = 'rgba(2, 2, 2, 0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 100 + (avgBass * 0.4);

    // Menambahkan partikel jika ada suara keras (bass)
    if (avgBass > 200) {
        for (let i = 0; i < 5; i++) {
            particles.push(new Particle(centerX, centerY, `hsl(${hue}, 100%, 70%)`));
        }
    }

    // Menggambar dan memperbarui partikel
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw(ctx);
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }

    // Menggambar Visualizer Garis dengan Efek Neon (Glow)
    for (let i = 0; i < dataArray.length; i++) {
        const value = dataArray[i];
        const percent = value / 255;
        const barHeight = canvas.height * 0.4 * percent;

        const angle = (i / dataArray.length) * Math.PI * 2;

        const x1 = centerX + Math.cos(angle) * radius;
        const y1 = centerY + Math.sin(angle) * radius;
        const x2 = centerX + Math.cos(angle) * (radius + barHeight);
        const y2 = centerY + Math.sin(angle) * (radius + barHeight);

        const lineColor = `hsl(${hue + (i * 3)}, 100%, 60%)`;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 4; // Garis lebih tebal
        ctx.lineCap = 'round';

        // Efek Neon / Cahaya Glow
        ctx.shadowBlur = 20;
        ctx.shadowColor = lineColor;

        ctx.stroke();

        // Reset shadow untuk elemen berikutnya agar tidak terlalu berat di browser
        ctx.shadowBlur = 0;
    }
}

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});