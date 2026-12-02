// Neon Courier — everything the player sees, drawn on one canvas:
// the neon city, the courier, drones and bonuses, the HUD (score top
// centre, hulls top left, wave top right, parcel timer bar) and the
// title / pause / game-over screens.
import { HUD_HEIGHT, PLAY, VIEW } from './settings.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function starPath(ctx, x, y, r, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  draw(g) {
    const ctx = this.ctx;
    this.time += 1 / 60;
    ctx.save();
    if (g.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
    }
    this.drawBackground(ctx);
    this.drawStreets(ctx, g);
    this.drawDoors(ctx, g);
    this.drawPads(ctx, g);
    if (g.bonus) this.drawBonus(ctx, g);
    this.drawDrones(ctx, g);
    this.drawPlayer(ctx, g);
    this.drawParticles(ctx, g);
    this.drawHud(ctx, g);
    ctx.restore();
    if (g.state === 'title') this.drawTitle(ctx, g);
    if (g.state === 'paused') this.drawPaused(ctx);
    if (g.state === 'gameover') this.drawGameOver(ctx, g);
  }

  drawBackground(ctx) {
    ctx.fillStyle = '#070818';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.strokeStyle = 'rgba(56,189,248,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 40; x < VIEW.width; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW.height);
    }
    for (let y = 40; y < VIEW.height; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
    }
    ctx.stroke();
  }

  drawStreets(ctx, g) {
    // Lane bands with dashed centre lines.
    for (const lane of g.city.lanes) {
      ctx.fillStyle = '#0d1030';
      ctx.fillRect(PLAY.left, lane.y - 20, PLAY.right - PLAY.left, 40);
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.setLineDash([14, 18]);
      ctx.beginPath();
      ctx.moveTo(PLAY.left, lane.y);
      ctx.lineTo(PLAY.right, lane.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Play-area frame.
    ctx.strokeStyle = 'rgba(56,189,248,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(PLAY.left, PLAY.top, PLAY.right - PLAY.left, PLAY.bottom - PLAY.top);
  }

  drawDoors(ctx, g) {
    for (const door of g.city.doors) {
      const active =
        g.parcel && g.parcel.pickedUp && g.parcel.dest === door;
      const pulse = active ? 0.6 + 0.4 * Math.sin(this.time * 6) : 0.25;
      ctx.save();
      ctx.shadowColor = door.colour.main;
      ctx.shadowBlur = active ? 26 : 10;
      ctx.fillStyle = door.colour.dark;
      ctx.strokeStyle = door.colour.main;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.55 + pulse * 0.45;
      roundRect(ctx, door.x - 26, door.y - 26, 52, 52, 10);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = door.colour.main;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(door.colour.name.slice(0, 1), door.x, door.y + 1);
      ctx.restore();
      ctx.fillStyle = door.colour.soft;
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DOOR', door.x, door.y + 40);
    }
  }

  drawPads(ctx, g) {
    for (const pad of g.city.pads) {
      const isTarget = g.parcel && !g.parcel.pickedUp && g.parcel.pad === pad;
      const pulse = isTarget ? 0.6 + 0.4 * Math.sin(this.time * 6) : 0.2;
      ctx.save();
      ctx.strokeStyle = pad.colour.main;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.5 + pulse * 0.5;
      ctx.shadowColor = pad.colour.main;
      ctx.shadowBlur = isTarget ? 22 : 8;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, pad.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, pad.r - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pad.colour.soft;
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAD', pad.x, pad.y + pad.r + 12);
      // The waiting parcel: a glowing box on its pad.
      if (isTarget) {
        ctx.save();
        ctx.shadowColor = pad.colour.main;
        ctx.shadowBlur = 18;
        ctx.fillStyle = pad.colour.main;
        const bob = Math.sin(this.time * 4) * 3;
        ctx.fillRect(pad.x - 11, pad.y - 11 + bob, 22, 22);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad.x - 11, pad.y - 11 + bob, 22, 22);
        ctx.restore();
      }
    }
  }

  drawBonus(ctx, g) {
    const b = g.bonus;
    const blink = b.ttl < 3 ? (Math.sin(this.time * 12) > 0 ? 1 : 0.25) : 1;
    const bobY = Math.sin(b.bob * 3) * 4;
    ctx.save();
    ctx.globalAlpha = blink;
    if (b.kind === 'star') {
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#fbbf24';
      starPath(ctx, b.x, b.y + bobY, 15);
      ctx.fill();
      ctx.fillStyle = '#fff7cc';
      starPath(ctx, b.x, b.y + bobY, 7);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+250', b.x, b.y + 30 + bobY);
    } else {
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#0b4a6e';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y + bobY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', b.x, b.y + bobY + 1);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('HULL', b.x, b.y + 30 + bobY);
    }
    ctx.restore();
  }

  drawDrones(ctx, g) {
    for (const d of g.drones) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.dir > 0 ? 0 : Math.PI);
      ctx.shadowColor = '#fb7185';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#7f1d2d';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlayer(ctx, g) {
    const p = g.player;
    // Motion streak from the trail.
    ctx.save();
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      const a = 0.22 * (1 - i / p.trail.length);
      ctx.fillStyle = `rgba(56,189,248,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, p.r * (1 - i / (p.trail.length * 1.4)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const blink = p.invulnerable > 0 && Math.sin(this.time * 18) > 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.face);
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-11, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(3, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Carried parcel rides on the courier's roof.
    if (g.parcel && g.parcel.pickedUp) {
      ctx.save();
      ctx.shadowColor = g.parcel.colour.main;
      ctx.shadowBlur = 14;
      ctx.fillStyle = g.parcel.colour.main;
      ctx.fillRect(p.x - 8, p.y - 26, 16, 16);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x - 8, p.y - 26, 16, 16);
      ctx.restore();
      // Guide line toward the matching door.
      ctx.save();
      ctx.strokeStyle = g.parcel.colour.main;
      ctx.globalAlpha = 0.35;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(g.parcel.dest.x, g.parcel.dest.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, g) {
    for (const pt of g.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.ttl / pt.maxTtl);
      ctx.fillStyle = pt.colour;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }
  }

  drawHud(ctx, g) {
    // Top strip.
    ctx.fillStyle = 'rgba(5,6,20,0.92)';
    ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT);
    ctx.strokeStyle = 'rgba(56,189,248,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, HUD_HEIGHT);
    ctx.lineTo(VIEW.width, HUD_HEIGHT);
    ctx.stroke();

    // Hulls, top left.
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HULLS', 16, 20);
    for (let i = 0; i < g.lives; i++) {
      const x = 78 + i * 26;
      ctx.save();
      ctx.translate(x, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(String(g.score).padStart(6, '0'), VIEW.width / 2, 24);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SCORE', VIEW.width / 2, 46);
    if (g.combo > 1 && g.state === 'playing') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`COMBO x${g.comboMultiplier().toFixed(2).replace(/0$/, '')}`, VIEW.width / 2, 60);
    }

    // Wave and deliveries, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`WAVE ${g.wave}`, VIEW.width - 16, 20);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`${g.delivered} DELIVERED`, VIEW.width - 16, 42);

    // Parcel timer: full-width bar under the HUD.
    if (g.parcel && g.state === 'playing') {
      const p = g.parcel;
      const frac = Math.max(0, p.timeLeft / p.total);
      const barY = HUD_HEIGHT + 2;
      const barH = 6;
      ctx.fillStyle = 'rgba(148,163,184,0.25)';
      ctx.fillRect(0, barY, VIEW.width, barH);
      const urgent = p.timeLeft <= 5;
      ctx.fillStyle = urgent && Math.sin(this.time * 10) > 0 ? '#ff4d6d' : p.colour.main;
      ctx.fillRect(0, barY, VIEW.width * frac, barH);
      const verb = p.pickedUp ? 'DELIVER TO' : 'PICK UP';
      const noun = p.pickedUp ? p.colour.name : `${p.colour.name} PARCEL`;
      ctx.fillStyle = urgent ? '#ff8fa3' : p.colour.soft;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${verb} ${noun} — ${Math.ceil(Math.max(0, p.timeLeft))}s`,
        VIEW.width / 2,
        barY + barH + 16,
      );
    }

    // Flash message, centre of the street.
    if (g.flash) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, g.flash.ttl);
      ctx.fillStyle = g.flash.colour;
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.shadowColor = g.flash.colour;
      ctx.shadowBlur = 16;
      ctx.fillText(g.flash.text, VIEW.width / 2, 150);
      ctx.restore();
    }

    // Muted note.
    if (g.muted) {
      ctx.fillStyle = '#64748b';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('MUTED (M)', VIEW.width - 12, VIEW.height - 12);
    }
  }

  drawTitle(ctx, g) {
    ctx.fillStyle = 'rgba(4,5,16,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 64px monospace';
    ctx.fillText('NEON COURIER', VIEW.width / 2, 190);
    ctx.restore();
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('PARCEL PANIC — A DELIVERY DASH', VIEW.width / 2, 228);
    if (g.best > 0) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`BEST SCORE ${String(g.best).padStart(6, '0')}`, VIEW.width / 2, 266);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px monospace';
    ctx.fillText('Pick up the parcel at its coloured pad.', VIEW.width / 2, 320);
    ctx.fillText('Deliver it to the door of the same colour before the timer runs out.', VIEW.width / 2, 344);
    ctx.fillText('Dodge the traffic drones. Chain deliveries for a combo bonus.', VIEW.width / 2, 368);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText('WASD / ARROWS — fly    SPACE / CLICK — dash', VIEW.width / 2, 410);
    ctx.fillText('P — pause    M — mute    R — restart', VIEW.width / 2, 432);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(this.time * 2.4));
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW.width / 2, 492);
    ctx.restore();
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(4,5,16,0.7)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('PAUSED', VIEW.width / 2, 280);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '16px monospace';
    ctx.fillText('Press P to keep flying', VIEW.width / 2, 320);
  }

  drawGameOver(ctx, g) {
    ctx.fillStyle = 'rgba(4,5,16,0.82)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffe4e6';
    ctx.font = 'bold 56px monospace';
    ctx.fillText('SHIFT OVER', VIEW.width / 2, 170);
    ctx.restore();
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 216);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px monospace';
    ctx.fillText(String(g.score).padStart(6, '0'), VIEW.width / 2, 268);
    if (g.newBest) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('★ NEW BEST! ★', VIEW.width / 2, 306);
    } else if (g.best > 0) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`BEST ${String(g.best).padStart(6, '0')}`, VIEW.width / 2, 306);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '16px monospace';
    ctx.fillText(
      `WAVE ${g.wave}    ${g.delivered} PARCELS    BEST COMBO x${g.bestCombo}`,
      VIEW.width / 2,
      350,
    );
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText('WASD / ARROWS — fly    SPACE / CLICK — dash    P — pause    M — mute', VIEW.width / 2, 392);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(this.time * 2.4));
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PRESS ENTER OR R TO RUN IT AGAIN', VIEW.width / 2, 452);
    ctx.restore();
  }
}
