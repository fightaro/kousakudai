// ====== グラフィックス改善システム ======
// このファイルは対戦ゲームのグラフィックスを大幅に改善します

(function() {
  'use strict';

  // ====== アニメーションシステム ======
  const AnimationSystem = {
    animations: new Map(),
    
    // アニメーションを登録
    register(name, frames, duration, loop = true) {
      this.animations.set(name, {
        frames,
        duration,
        loop,
        currentFrame: 0,
        time: 0
      });
    },
    
    // アニメーションを更新
    update(name, dt) {
      const anim = this.animations.get(name);
      if (!anim) return;
      
      anim.time += dt;
      const frameTime = anim.duration / anim.frames.length;
      anim.currentFrame = Math.floor(anim.time / frameTime);
      
      if (anim.loop) {
        anim.currentFrame = anim.currentFrame % anim.frames.length;
      } else {
        anim.currentFrame = Math.min(anim.currentFrame, anim.frames.length - 1);
      }
    },
    
    // 現在のフレームを取得
    getFrame(name) {
      const anim = this.animations.get(name);
      return anim ? anim.frames[anim.currentFrame] : 0;
    },
    
    // アニメーションをリセット
    reset(name) {
      const anim = this.animations.get(name);
      if (anim) {
        anim.time = 0;
        anim.currentFrame = 0;
      }
    }
  };

  // ====== 強化されたパーティクルシステム ======
  const EnhancedParticles = {
    particles: [],
    
    // パーティクルを追加
    add(type, x, y, options = {}) {
      const base = {
        x, y,
        vx: options.vx || 0,
        vy: options.vy || 0,
        life: options.life || 1.0,
        maxLife: options.life || 1.0,
        size: options.size || 4,
        color: options.color || 'rgba(255,255,255,1)',
        rotation: options.rotation || 0,
        rotationSpeed: options.rotationSpeed || 0,
        gravity: options.gravity || 0,
        friction: options.friction || 0.98,
        type: type
      };
      
      this.particles.push(base);
      return base;
    },
    
    // パーティクルを更新
    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        
        p.vy += p.gravity * dt;
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.rotationSpeed * dt;
      }
    },
    
    // パーティクルを描画
    draw(ctx) {
      for (const p of this.particles) {
        const alpha = p.life / p.maxLife;
        const size = p.size * (0.5 + 0.5 * alpha);
        
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        
        switch(p.type) {
          case 'spark':
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, size, 0, Math.PI * 2);
            ctx.fill();
            // トレイル
            ctx.strokeStyle = p.color;
            ctx.lineWidth = size * 0.5;
            ctx.beginPath();
            ctx.moveTo(-p.vx * 0.02, -p.vy * 0.02);
            ctx.lineTo(0, 0);
            ctx.stroke();
            break;
            
          case 'smoke':
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, size, 0, Math.PI * 2);
            ctx.fill();
            break;
            
          case 'star':
            ctx.fillStyle = p.color;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
              const angle = (i * Math.PI * 2 / 5) - Math.PI / 2;
              const x = Math.cos(angle) * size;
              const y = Math.sin(angle) * size;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            break;
        }
        
        ctx.restore();
      }
    },
    
    // 全パーティクルをクリア
    clear() {
      this.particles = [];
    }
  };

  // ====== ライティングシステム ======
  const LightingSystem = {
    lights: [],
    
    // ライトを追加
    add(x, y, radius, intensity, color = 'rgba(255,255,255,1)', life = Infinity) {
      this.lights.push({
        x, y, radius, intensity, color, life, maxLife: life
      });
    },
    
    // ライトを更新
    update(dt) {
      for (let i = this.lights.length - 1; i >= 0; i--) {
        const light = this.lights[i];
        if (light.life !== Infinity) {
          light.life -= dt;
          if (light.life <= 0) {
            this.lights.splice(i, 1);
            continue;
          }
        }
      }
    },
    
    // ライティング効果を描画
    draw(ctx, width, height) {
      if (this.lights.length === 0) return;
      
      // ライティング用のオフスクリーンキャンバス
      const lightCanvas = document.createElement('canvas');
      lightCanvas.width = width;
      lightCanvas.height = height;
      const lightCtx = lightCanvas.getContext('2d');
      
      // 暗い背景
      lightCtx.fillStyle = 'rgba(0,0,0,0.7)';
      lightCtx.fillRect(0, 0, width, height);
      
      // 各ライトを描画
      for (const light of this.lights) {
        const alpha = light.life === Infinity ? light.intensity : 
                     (light.life / light.maxLife) * light.intensity;
        
        const gradient = lightCtx.createRadialGradient(
          light.x, light.y, 0,
          light.x, light.y, light.radius
        );
        gradient.addColorStop(0, light.color.replace('1)', `${alpha})`));
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        
        lightCtx.globalCompositeOperation = 'lighter';
        lightCtx.fillStyle = gradient;
        lightCtx.beginPath();
        lightCtx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
        lightCtx.fill();
      }
      
      // メインキャンバスに合成
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(lightCanvas, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    },
    
    // 全ライトをクリア
    clear() {
      this.lights = [];
    }
  };

  // ====== 背景改善システム ======
  const BackgroundEnhancements = {
    stars: [],
    clouds: [],
    
    // 星を生成
    initStars(count = 200) {
      this.stars = [];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * 1040,
          y: Math.random() * 300,
          size: Math.random() * 2 + 0.5,
          brightness: Math.random() * 0.5 + 0.5,
          twinkle: Math.random() * Math.PI * 2
        });
      }
    },
    
    // 雲を生成
    initClouds(count = 8) {
      this.clouds = [];
      for (let i = 0; i < count; i++) {
        this.clouds.push({
          x: Math.random() * 1040,
          y: Math.random() * 200 + 50,
          speed: Math.random() * 20 + 10,
          size: Math.random() * 60 + 40,
          opacity: Math.random() * 0.3 + 0.1
        });
      }
    },
    
    // 背景を更新
    update(dt) {
      // 星のきらめき
      for (const star of this.stars) {
        star.twinkle += dt * 2;
      }
      
      // 雲の移動
      for (const cloud of this.clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > 1100) cloud.x = -100;
      }
    },
    
    // 背景を描画
    draw(ctx, width, height) {
      // 星を描画
      for (const star of this.stars) {
        const twinkle = Math.sin(star.twinkle) * 0.3 + 0.7;
        ctx.globalAlpha = star.brightness * twinkle;
        ctx.fillStyle = 'rgba(255,255,255,1)';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      
      // 雲を描画
      ctx.globalAlpha = 1;
      for (const cloud of this.clouds) {
        ctx.globalAlpha = cloud.opacity;
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        this.drawCloud(ctx, cloud.x, cloud.y, cloud.size);
      }
      ctx.globalAlpha = 1;
    },
    
    // 雲を描画
    drawCloud(ctx, x, y, size) {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
      ctx.arc(x + size * 0.4, y, size * 0.6, 0, Math.PI * 2);
      ctx.arc(x + size * 0.8, y, size * 0.5, 0, Math.PI * 2);
      ctx.arc(x + size * 0.2, y - size * 0.3, size * 0.4, 0, Math.PI * 2);
      ctx.arc(x + size * 0.6, y - size * 0.3, size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // ====== スクリーンエフェクト ======
  const ScreenEffects = {
    shake: { time: 0, intensity: 0 },
    flash: { time: 0, color: 'rgba(255,255,255,0)' },
    fade: { time: 0, color: 'rgba(0,0,0,0)' },
    
    // シェイクを追加
    addShake(intensity, duration) {
      this.shake.time = Math.max(this.shake.time, duration);
      this.shake.intensity = Math.max(this.shake.intensity, intensity);
    },
    
    // フラッシュを追加
    addFlash(color, duration) {
      this.flash.time = Math.max(this.flash.time, duration);
      this.flash.color = color;
    },
    
    // フェードを追加
    addFade(color, duration) {
      this.fade.time = Math.max(this.fade.time, duration);
      this.fade.color = color;
    },
    
    // エフェクトを更新
    update(dt) {
      this.shake.time = Math.max(0, this.shake.time - dt);
      this.flash.time = Math.max(0, this.flash.time - dt);
      this.fade.time = Math.max(0, this.fade.time - dt);
      
      if (this.shake.time <= 0) {
        this.shake.intensity = 0;
      }
    },
    
    // エフェクトを適用
    apply(ctx, width, height) {
      // シェイク
      if (this.shake.time > 0) {
        const shakeX = (Math.random() - 0.5) * this.shake.intensity;
        const shakeY = (Math.random() - 0.5) * this.shake.intensity;
        ctx.translate(shakeX, shakeY);
      }
      
      // フラッシュ
      if (this.flash.time > 0) {
        const alpha = this.flash.time / 0.3;
        const color = this.flash.color.replace(/[\d\.]+\)$/, `${alpha})`);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, width, height);
      }
      
      // フェード
      if (this.fade.time > 0) {
        const alpha = this.fade.time / 1.0;
        const color = this.fade.color.replace(/[\d\.]+\)$/, `${alpha})`);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, width, height);
      }
    }
  };

  // ====== グローバルに公開 ======
  window.GraphicsEnhancements = {
    AnimationSystem,
    EnhancedParticles,
    LightingSystem,
    BackgroundEnhancements,
    ScreenEffects
  };

})();

