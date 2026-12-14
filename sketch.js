let cam;
let prevFrame;
let p, b, eBullet, item;
let enemies = [];
let meteors = [];
let particles = [];

let enemyBaseSpeed = 1.5;
let enemySpeed = 1.5;
let enemyDown = 15;
let lastShotTime = 0;
let shotInterval = 1200;

let score = 0;
let highScore = 0;
let stage = 1;
let gameState = 0; 
let transitionTimer = 300;

let wormholeEnergy = 0;
let wormholeAlpha = 60;
let moonAlpha = 0;
let scrollY = -400;

let teamLabStars = [];
let bgObjX, bgObjY, nextMoonX, nextMoonY;

function setup() {
    createCanvas(800, 400);
    noStroke();

    cam = createCapture(VIDEO);
    cam.size(320, 240);
    cam.hide();
    prevFrame = createImage(320, 240);

    for (let i = 0; i < 40; i++) {
        particles.push(new Particle());
    }
    
    for (let i = 0; i < 5; i++) {
        enemies.push(new Enemy(150 + i * 120, 80));
    }

    item = new Item();
    b = new Bullet();
    eBullet = new EnemyBullet();

    meteors.push(new Meteor(0, 0, 200, 2.5, 0, 40));
    meteors.push(new Meteor(1, 0, 0, 0, 0, 20));
    meteors.push(new Meteor(2, 0, 0, 0, 0, 20));

    highScore = int(getItem('highScore')) || 0;

    for (let i = 0; i < 150; i++) {
        teamLabStars.push({
            x: random(width),
            y: random(height),
            size: random(1, 3.5),
            noiseOffsetX: random(1000),
            noiseOffsetY: random(1000),
            speed: random(0.2, 0.8),
            alpha: random(100, 255),
            warpSpeed: random(18, 32) 
        });
    }

    initGame();
}

function initGame() {
    score = 0;
    stage = 1;
    enemyBaseSpeed = 1.5;
    shotInterval = 1200;
    item.active = false;
    p = new Player(400, 350);
    gameState = 0;
    wormholeEnergy = 0;
    wormholeAlpha = 60;
    moonAlpha = 0;
    transitionTimer = 300;
    scrollY = -400;

    bgObjX = width / 2;
    bgObjY = height / 2 - 30;

    nextMoonX = random(width * 0.15, width * 0.85);
    nextMoonY = random(60, 120);

    eBullet.active = false;
    particles.forEach(pt => pt.active = false);
}

function initStage() {
    enemySpeed = enemyBaseSpeed;
    enemies.forEach((enemy, i) => enemy.resetPosition(150 + i * 120, 80));
    b.active = false;
    b.resetSize();
    p.powerTimer = 0;

    bgObjX = nextMoonX;
    bgObjY = nextMoonY;
    moonAlpha = 220;

    nextMoonX = random(width * 0.15, width * 0.85);
    nextMoonY = random(60, 120);

    meteors[0].resetToRandomRoute();
    meteors[1].alive = false;
    meteors[2].alive = false;

    eBullet.active = false;
    particles.forEach(pt => pt.active = false);
}

function draw() {
    if (gameState === 0) {
        motionTracking();
    }

    background(8, 8, 22);

    if (gameState === 5) {
        let speedMultiplier = 1.0;
        if (transitionTimer < 120) {
            speedMultiplier = map(transitionTimer, 120, 0, 1.0, 0.0);
        }

        if (speedMultiplier > 0.05) {
            strokeWeight(2);
            teamLabStars.forEach(s => {
                let lineLength = s.speed * 25 * speedMultiplier;
                stroke(220, 240, 255, 180 * speedMultiplier);
                line(s.x, s.y, s.x, s.y + lineLength);

                s.y += s.speed * 30 * speedMultiplier;
                if (s.y > height) {
                    s.y = -lineLength;
                    s.x = random(width);
                }
            });
            noStroke();
        } else {
            fill(255);
            teamLabStars.forEach(s => {
                ellipse(s.x, s.y, s.size, s.size);
            });
        }
    } else {
        teamLabStars.forEach(s => {
            let nx = noise(s.noiseOffsetX) - 0.5;
            let ny = noise(s.noiseOffsetY) - 0.5;
            
            s.x += nx * s.speed;
            s.y += ny * s.speed;
            
            if (s.x < 0 || s.x > width || s.y < 0 || s.y > height) {
                s.x = random(width);
                s.y = random(height);
            }
            
            s.noiseOffsetX += 0.005;
            s.noiseOffsetY += 0.005;
            
            let pulse = map(noise(s.noiseOffsetX * 2), 0, 1, 0.5, 1.2);
            fill(255, 255, 255, s.alpha * pulse);
            ellipse(s.x, s.y, s.size * pulse, s.size * pulse);
        });
    }

    blendMode(ADD); 
    if (gameState === 0 || (gameState === 5 && transitionTimer > 260)) {
        drawWormhole(); 
    }
    particles.forEach(pt => {
        pt.move();
        pt.display();
    });
    blendMode(BLEND); 

    if (gameState === 0) {
        if (wormholeEnergy >= 300) {
            gameState = 5;
            initStage();
        }
    } 
    else if (gameState === 5) {
        if (transitionTimer > 0) transitionTimer--;
        if (transitionTimer <= 150) {
            scrollY = lerp(scrollY, 0, 0.025);
        }

        push();
        translate(0, scrollY);
        drawMoon();
        enemies.forEach(e => e.display());
        meteors.forEach(m => m.display());
        pop();

        p.move();
        p.displayTransition(transitionTimer);

        if (transitionTimer <= 0 && abs(scrollY) < 0.5) {
            scrollY = 0;
            gameState = 1;
        }
    } 
    else if (gameState === 1) {
        textAlign(LEFT, TOP);
        textSize(16);
        fill(255);
        text("STAGE: " + (stage > 3 ? 3 : stage) + "/3", 20, 15);
        text("SCORE: " + score, 160, 15);
        text("HIGH-SCORE: " + highScore, 300, 15);

        if (p.powerTimer > 0) {
            fill(100, 255, 100);
            text("POWER UP!", 520, 15);
            rect(620, 19, p.powerTimer * 0.2, 8, 4);
        }

        drawMoon();
        p.move();
        p.display();

        if (p.powerTimer > 0) {
            p.powerTimer--;
            if (p.powerTimer === 0) {
                triggerExplosion(p.x + 20, p.y, color(100, 255, 100));
                b.resetSize();
            }
        }

        b.move();
        b.display();

        if (mouseIsPressed && !b.active) {
            b.launch(p.x + 20, p.y - 5);
        }

        moveEnemies();

        meteors.forEach(m => {
            m.move();
            m.display();
            m.checkHitPlayerBullet(b);
            m.checkHitEnemyBullet(eBullet);
            m.checkHitPlayer(p);
        });

        item.move();
        item.display();
        item.checkHit(p);

        let anyAlive = false;
        enemies.forEach(e => {
            e.checkHit(b);
            e.display();
            if (e.alive) anyAlive = true;
        });

        if (!anyAlive) {
            if (stage === 3) {
                gameState = 4;
                updateHighScore();
            } else {
                gameState = 2;
            }
            lastShotTime = millis();
        }

        enemyShoot();
        eBullet.move();
        eBullet.display();
        p.checkHit(eBullet);
    } 
    else if (gameState === 2) {
        drawEndScreen("STAGE " + stage + " CLEAR", color(0, 255, 0), "Next Transformation...");
        if (millis() - lastShotTime > 3000) {
            stage++;
            enemyBaseSpeed += 0.5;
            shotInterval = max(500, shotInterval - 150);
            initStage();
            gameState = 5;
            transitionTimer = 200;
            scrollY = -400;
        }
    } 
    else if (gameState === 3) {
        drawEndScreen("GAME OVER", color(255, 0, 0), "Click to Restart");
    } 
    else if (gameState === 4) {
        drawEndScreen("VICTORY! ALL CLEAR", color(255, 215, 0), "Art Space Completed. Click to Play Again");
    }
}

function motionTracking() {
    if (!cam.width) return;
    cam.loadPixels();
    
    if (prevFrame.width !== cam.width) {
        prevFrame = createImage(cam.width, cam.height);
        prevFrame.copy(cam, 0, 0, cam.width, cam.height, 0, 0, cam.width, cam.height);
        return;
    }
    
    prevFrame.loadPixels();

    for (let y = 0; y < cam.height; y += 12) {
        for (let x = 0; x < cam.width; x += 12) {
            let loc = (x + y * cam.width) * 4;

            let r1 = cam.pixels[loc];
            let g1 = cam.pixels[loc + 1];
            let b1 = cam.pixels[loc + 2];

            let r2 = prevFrame.pixels[loc];
            let g2 = prevFrame.pixels[loc + 1];
            let b2 = prevFrame.pixels[loc + 2];

            let d = dist(r1, g1, b1, r2, g2, b2);

            if (d > 80) {
                let mappedX = map(cam.width - x, 0, cam.width, 0, width);
                let mappedY = map(y, 0, cam.height, 0, height);

                if (gameState === 0) {
                    if (random(100) < 12) {
                        let pIndex = particles.findIndex(pt => !pt.active);
                        if (pIndex !== -1) {
                            particles[pIndex].launch(mappedX, mappedY, color(255, random(200, 255), 100));
                            particles[pIndex].vx = (bgObjX - particles[pIndex].x) * 0.04;
                            particles[pIndex].vy = (bgObjY - particles[pIndex].y) * 0.04;
                        }
                    }
                    wormholeEnergy = min(300, wormholeEnergy + (0.08 * 0.75));
                    wormholeAlpha = map(wormholeEnergy, 0, 300, 60, 240);
                }
            }
        }
    }
    prevFrame.copy(cam, 0, 0, cam.width, cam.height, 0, 0, cam.width, cam.height);
}

function drawWormhole() {
    push();
    translate(width / 2, height / 2 - 30);
    
    let sizeMultiplier;
    let coreScale = 1.0; 
    
    if (gameState === 5) {
        sizeMultiplier = map(transitionTimer, 300, 260, 4.5, 25.0, true);
        coreScale = map(transitionTimer, 300, 280, 1.0, 60.0, true);
    } else {
        sizeMultiplier = map(wormholeEnergy, 0, 300, 0.1, 4.5);
    }
    
    let alphaFade = (gameState === 5) ? map(transitionTimer, 280, 260, 240, 0, true) : wormholeAlpha;

    if (alphaFade > 0) {
        for (let r = 150; r > 0; r -= 15) {
            fill(235, 160, 0, (alphaFade * 0.02) * (150 - r) / 150);
            ellipse(0, 0, r * sizeMultiplier * 2, r * sizeMultiplier * 1.6);
        }

        strokeWeight(1.5);
        for (let i = 0; i < 180; i++) {
            let theta = map(i, 0, 180, 0, TWO_PI * 4); 
            let r = 8 * exp(0.14 * theta) * sizeMultiplier; 
            
            if (r > width * 3) continue; 
            
            let rotatedTheta = theta + frameCount * 0.025;
            let lx = cos(rotatedTheta) * r;
            let ly = sin(rotatedTheta) * r * 0.8; 
            
            let glow = map(r, 0, width * 1.5, 255, 50, true);
            stroke(255, map(r, 0, width * 1.5, 245, 140, true), map(r, 0, width * 1.5, 180, 0, true), alphaFade * (glow / 255) * 0.4);
            
            if (i % 3 === 0) {
                strokeWeight(random(2, 5)); 
                line(lx, ly, lx + cos(rotatedTheta)*8, ly + sin(rotatedTheta)*6);
            } else {
                strokeWeight(random(0.5, 1.5)); 
                point(lx, ly);
            }
        }
        noStroke();
        
        fill(255, 255, 255, alphaFade);
        ellipse(0, 0, 25 * sizeMultiplier * coreScale, 20 * sizeMultiplier * coreScale);
    }
    
    pop();
}

function drawMoon() {
    push();
    translate(bgObjX, bgObjY);
    rotate(-PI / 6);

    fill(230, 230, 250, moonAlpha * 0.2); ellipse(0, 0, 100, 100);
    fill(255, 255, 200, moonAlpha); ellipse(0, 0, 80, 80);
    fill(10, 10, 30); ellipse(18, -4, 75, 75);

    pop();
}

function triggerExplosion(x, y, c) {
    let count = 0;
    for (let i = 0; i < 40; i++) {
        if (!particles[i].active) {
            particles[i].launch(x, y, c);
            count++;
            if (count >= 10) break;
        }
    }
}

function drawEndScreen(message, c, subMessage) {
    textAlign(CENTER, CENTER);
    fill(0);
    textSize(55);
    text(message, width / 2 + 3, height / 2 - 30 + 3);
    fill(c);
    text(message, width / 2, height / 2 - 30);
    fill(255);
    textSize(22);
    text(subMessage, width / 2, height / 2 + 40);
}

function moveEnemies() {
    let leftMost = width, rightMost = 0;
    let allDeployed = true;

    enemies.forEach(e => {
        if (!e.alive) return;
        e.move();
        if (e.y < e.targetY) allDeployed = false;

        leftMost = min(leftMost, e.x - 20);
        rightMost = max(rightMost, e.x + 20);

        if (e.y > 330) {
            triggerExplosion(e.x, e.y, color(255, 0, 0));
            updateHighScore();
            gameState = 3;
        }
    });

    if (allDeployed) {
        if (rightMost > width - 10 || leftMost < 10) {
            enemySpeed *= -1;
            enemies.forEach(e => e.y += enemyDown);
        }
    }
}

function enemyShoot() {
    let interval = shotInterval; 
    if (millis() - lastShotTime > interval && !eBullet.active) {
        let n = int(random(5));
        for (let i = 0; i < 5; i++) {
            let idx = (n + i) % 5;
            if (enemies[idx].alive && enemies[idx].y >= enemies[idx].targetY) {
                eBullet.launch(enemies[idx].x, enemies[idx].y + 20);
                lastShotTime = millis();
                break;
            }
        }
    }
}

function updateHighScore() {
    if (score > highScore) {
        highScore = score;
        storeItem('highScore', highScore);
    }
}

function mousePressed() {
    if (gameState === 3 || gameState === 4) {
        initGame();
    }
}

class Item {
    constructor() { this.x = 0; this.y = 0; this.vy = 2; this.active = false; }
    spawn(sx, sy) { this.x = sx; this.y = sy; this.active = true; }
    move() { if (!this.active) return; this.y += this.vy; if (this.y > height) this.active = false; }
    display() {
        if (!this.active) return;
        fill(100, 255, 100); ellipse(this.x, this.y, 20, 20);
        fill(0); textAlign(CENTER, CENTER); textSize(12); text("P", this.x, this.y - 1);
    }
    checkHit(player) {
        if (!this.active) return;
        if (this.x > player.x && this.x < player.x + 40 && this.y > player.y - 10 && this.y < player.y + 10) {
            this.active = false; b.powerUp(); player.powerTimer = 600; triggerExplosion(this.x, this.y, color(100, 255, 100));
        }
    }
}

class Player {
    constructor(x, y) { this.x = x; this.y = y; this.alive = true; this.powerTimer = 0; }
    move() { if (!this.alive) return; if (gameState !== 0) this.x = mouseX - 20; this.x = constrain(this.x, 0, width - 40); }
    display() {
        if (!this.alive || gameState !== 1) return;
        fill(50, 200, 50);
        rect(this.x, this.y, 40, 10); rect(this.x + 15, this.y - 5, 10, 5); rect(this.x + 18, this.y - 10, 4, 5);
    }
    displayTransition(timer) {
        let amt = map(timer, 300, 0, 0, 1);
        push(); translate(this.x + 20, this.y); fill(50, 200, 50, amt * 255);
        rect(-20, 0, 40, 10); rect(-5, -5, 10, 5); rect(-2, -10, 4, 5); pop();
    }
    checkHit(eb) {
        if (!this.alive || !eb.active) return;
        if (eb.x > this.x && eb.x < this.x + 40 && eb.y > this.y - 10 && eb.y < this.y + 10) {
            eb.active = false; this.alive = false; triggerExplosion(this.x + 20, this.y, color(50, 200, 50)); updateHighScore(); gameState = 3;
        }
    }
}

class Enemy {
    constructor(x0, y0) { this.resetPosition(x0, y0); }
    resetPosition(x0, y0) { this.x = x0; this.y = -40; this.targetY = y0; this.alive = true; }
    move() { if (!this.alive) return; if (this.y < this.targetY) this.y += 2; else this.x += enemySpeed; }
    display() {
        if (!this.alive) return;
        fill(255, 100, 100); 
        rect(this.x - 15, this.y - 10, 30, 15, 3);
        fill(10, 10, 30); rect(this.x - 8, this.y - 5, 5, 5); rect(this.x + 3, this.y - 5, 5, 5);
        fill(255, 100, 100);
        rect(this.x - 15, this.y + 5, 5, 8); rect(this.x - 5, this.y + 5, 5, 5); rect(this.x + 5, this.y + 5, 5, 5); rect(this.x + 10, this.y + 5, 5, 8);
    }
    checkHit(bullet) {
        if (!this.alive || !bullet.active) return;
        let halfW = bullet.w / 2;
        if (bullet.x > this.x - 20 - halfW && bullet.x < this.x + 20 + halfW && bullet.y > this.y - 15 && bullet.y < this.y + 15) {
            this.alive = false; bullet.active = false; score += 100; 
            triggerExplosion(this.x, this.y, color(255, 100, 100));
            if (enemySpeed > 0) enemySpeed += 0.3; else enemySpeed -= 0.3;
            if (random(100) < 20 && !item.active && bullet.w === 4) item.spawn(this.x, this.y);
        }
    }
}

class Meteor {
    constructor(id, x0, y0, tempVx, tempVy, tempSize) {
        this.id = id; this.x = x0; this.y = y0; this.vx = tempVx; this.vy = tempVy; this.size = tempSize; this.alive = (id === 0); this.respawnTimer = 0; this.routeType = 0;
    }
    spawn(sx, sy, svx, svy) { this.x = sx; this.y = sy; this.vx = svx; this.vy = svy; this.alive = true; this.respawnTimer = 0; }
    resetToRandomRoute() {
        this.routeType = int(random(0, 3));
        if (this.routeType === 0) this.spawn(-this.size, random(120, 220), random(2, 3.5), 0);
        else if (this.routeType === 1) this.spawn(width + this.size, random(120, 220), random(-3.5, -2), 0);
        else this.spawn(random(100, width - 100), -this.size, random(-0.5, 0.5), random(1.5, 3));
    }
    move() {
        if (this.alive) {
            this.x += this.vx; this.y += this.vy;
            if (this.id === 0) {
                if ((this.routeType === 0 && this.x > width + this.size) || (this.routeType === 1 && this.x < -this.size) || (this.routeType === 2 && this.y > height + this.size)) this.alive = false;
            } else {
                if (this.y < 50 || this.y > 300) this.vy *= -1;
                if (this.x < -this.size || this.x > width + this.size || this.y > height + this.size) this.alive = false;
            }
        } else if (this.id === 0) {
            this.respawnTimer++;
            if (this.respawnTimer > 150 && !meteors[1].alive && !meteors[2].alive) this.resetToRandomRoute();
        }
    }
    display() {
        if (!this.alive) return;
        push(); translate(this.x, this.y); rotate(frameCount * 0.015 * (this.id + 1));
        fill(0, 150, 255, 60); rect(-this.size * 0.7, -this.size * 0.7, this.size * 1.4, this.size * 1.4, this.size * 0.3);
        fill(220, 245, 255, 230); rect(-this.size / 2, -this.size / 2, this.size, this.size, this.size * 0.2);
        pop();
    }
    checkHitPlayerBullet(pb) {
        if (!this.alive || !pb.active) return;
        let halfW = pb.w / 2;
        if (pb.x > this.x - this.size / 2 - halfW && pb.x < this.x + this.size / 2 + halfW && pb.y > this.y - this.size / 2 && pb.y < this.y + this.size / 2) {
            this.alive = false; pb.active = false; 
            triggerExplosion(this.x, this.y, color(0, 180, 255)); 
            if (this.id === 0) {
                let baseVx = (this.routeType === 1) ? -2.0 : 2.0;
                meteors[1].spawn(this.x, this.y, baseVx, 1.2); meteors[2].spawn(this.x, this.y, baseVx, -1.2);
            }
        }
    }
    checkHitEnemyBullet(eb) {
        if (!this.alive || !eb.active) return;
        if (eb.x > this.x - this.size / 2 && eb.x < this.x + this.size / 2 && eb.y > this.y - this.size / 2 && eb.y < this.y + this.size / 2) {
            eb.active = false; triggerExplosion(eb.x, eb.y, color(255, 255, 100));
        }
    }
    checkHitPlayer(player) {
        if (!this.alive || !player.alive) return;
        if (this.x + this.size / 2 > player.x && this.x - this.size / 2 < player.x + 40 && this.y + this.size / 2 > player.y - 10 && this.y - this.size / 2 < player.y + 10) {
            player.alive = false; triggerExplosion(player.x + 20, player.y, color(50, 200, 50)); updateHighScore(); gameState = 3;
        }
    }
}

class Bullet {
    constructor() { this.x = 0; this.y = 0; this.w = 4; this.h = 15; this.vy = 6; this.active = false; }
    powerUp() { this.w = 16; this.h = 22; }
    resetSize() { this.w = 4; this.h = 15; }
    display() {
        if (!this.active) return;
        fill(100, 255, 100);
        rect(this.x - this.w / 2, this.y, this.w, this.h);
    }
    move() { if (this.active) { this.y -= this.vy; if (this.y < 0) this.active = false; } }
    launch(lx, ly) { this.x = lx; this.y = ly; this.active = true; }
}

class EnemyBullet {
    constructor() { this.x = 0; this.y = 0; this.vy = 3; this.active = false; }
    launch(lx, ly) { this.x = lx; this.y = ly; this.active = true; }
    move() { if (this.active) { this.y += this.vy; if (this.y > height) this.active = false; } }
    display() { if (!this.active) return; fill(255, 255, 100); push(); translate(this.x, this.y); rotate(PI / 4); rect(-5, -5, 10, 10); pop(); }
}

class Particle {
    constructor() { this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.c = 0; this.life = 0; this.active = false; }
    launch(lx, ly, lc) { this.x = lx; this.y = ly; this.c = lc; this.vx = random(-3, 3); this.vy = random(-3, 3); this.life = 30; this.active = true; }
    move() { if (this.active) { this.x += this.vx; this.y += this.vy; this.life--; if (this.life <= 0) this.active = false; } }
    display() { if (this.active) { let alphaColor = color(red(this.c), green(this.c), blue(this.c), this.life * 8); fill(alphaColor); rect(this.x, this.y, 6, 6); } }
}