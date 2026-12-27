// Off-screen 3D trailer. The game supplies geometry, animation, destruction and sound.
// The camera, framing, cuts, motion graphics and timing are specific to the film.
#include "egl.h"
#include "ui.h"
#include "audio.h"
#include <cassert>
#ifdef PORTRAIT
constexpr bool vertical = true;
#else
constexpr bool vertical = false;
#endif
constexpr int W = vertical ? 1080 : 1920, H = vertical ? 1920 : 1080;
float ease(float x) {
  x = limit(x);
  return x * x * (3 - 2 * x);
}
float pop(float x) {
  return 1 - powf(1 - limit(x), 4);
}
void lookAt(Game &g, V target, float amount = 1) {
  V d = (target - g.eye).norm();
  g.yaw += remainderf(atan2f(d.x, -d.z) - g.yaw, TAU) * amount;
  g.pitch = lerp(g.pitch, asinf(limit(d.y, -.99f, .99f)), amount);
}
struct Film {
  Game g;
  UI u;
  V eye, focus;
  float roll = 0, lens = .49f;
  int scene = -1;
  static constexpr int cuts[] = {0, 150, 300, 570, 870, 1020, 1170, 1350, 1560};
  void setup(int n) {
    scene = n;
    constexpr int zones[] = {0, 1, 2, 0, 1, 2, 0, 2};
    g.save.map = zones[n];
    g.save.mode = n == 2 ? 4 : n == 5 ? 3 : 0;
    g.save.tips = 0;
    g.save.rain = n == 2 || n == 5;
    g.start();
    g.W = W;
    g.H = H;
    if (n == 4) {
      g.eye = {.3f, 42.f, 27.f};
      g.tool = STORM;
    }
    if (n == 6)
      g.eye = {.3f, 1.92f, 18.5f};
  }
  void plan(int i) {
    if (i == cuts[scene + 1])
      setup(scene + 1);
    int f = i - cuts[scene];
    float s = f / 60.f, t = float(f) / (cuts[scene + 1] - cuts[scene]);
    g.held = false;
    g.slow = false;
    roll = 0;
    lens = .49f;
    switch (scene) {
    case 0: {
      float x = 54.f * sinf((s + .01667f) * .236f - .27f) + 17.2f;
      eye = {x + 6.65f - 8.3f * t, 9.47f + 6.2f * t * t, 3.5f + 1.65f * t};
      focus = {x - .2f - 6.73f * t, 10.19f, .0f};
      lens = .41f + .075f * t;
      roll = -.052f + .08f * t;
      break;
    }
    case 1: {
      float a = .36f + (.42f * t);
      eye = {sinf(a) * 97.f, 55.f - 18.f * t, cosf(a) * 97.f};
      focus = {-16, 14, 0};
      roll = .07f * (1 - t);
      lens = .415f;
      break;
    }
    case 2: {
      if (f == 17)
        g.lift();
      if (f >= 22)
        lookAt(g, g.ringCenter(), .076f);
      if (f == 137)
        g.launch();
      eye = lerp(V{1.25f, 1.21f, 31.65f}, V{.53f, 2.72f, 33.8f}, ease(s * .5f));
      eye += V{3.65f, -.95f, 0} * ease((s - 2.04f) / 1.61f);
      eye.z -= 13.61f * ease((s - 2.22f) / 2.32f);
      focus = lerp(V{-.32f, 1.38f, 25}, V{-2.39f, 3.55f, 24.2f}, ease((s - .27f) * 1.36f));
      focus = lerp(focus, V{0, 6.35f, 11}, ease((s - 1.7f) * .98f));
      focus = lerp(focus, g.ringCenter(), ease((s - 3.65f) * 1.15f));
      lens = .459f - .069f * sinf(PI * t);
      roll = .052f * cosf(t * PI);
      break;
    }
    case 3: {
      g.held = s > .064f && s < 1.45f;
      g.pitch = .175f - .092f * ease((s - .34f) * 1.7f);
      g.yaw = -.623f + .021f * ease(s - .51f);
      g.slow = s > 1.45f && s < 2.48f;
      eye = {1.95f - 6.72f * t, 2.42f + 10.4f * t, 28.f - 2.95f * t};
      focus = {-11.7f, 7.33f + 3.22f * ease(s) - 7.33f * ease((s - 2.45f) * .55f), 13.5f};
      lens = .508f + .055f * sinf(t * PI);
      roll = .038f - .109f * t;
      break;
    }
    case 4: {
      lookAt(g, {-13, 7, 13});
      g.held = f < 5;
      g.thrust = true;
      float a = .58f + 1.24f * t;
      eye = {-13 + 25 * sinf(a), 44.f - 10 * t, 13 + 25 * cosf(a)};
      focus = {-13, 10, 13};
      roll = -.115f + .16f * t;
      lens = .449f;
      break;
    }
    case 5: {
      if (!g.bots.empty()) {
        V best = g.bots.front().p;
        float d = -2;
        for (auto &q : g.bots) {
          float k = dot((q.p - g.eye).norm(), g.look());
          if (k > d) {
            d = k;
            best = q.p;
          }
        }
        lookAt(g, best, .13f);
        g.held = d > .976f && s > .57f;
      }
      eye = g.eye + V{2.01f - 3 * t, 1.f + 1.21f * t, .97f};
      focus = g.eye + g.look() * 14.f;
      lens = .43f;
      roll = .047f - .107f * t;
      break;
    }
    case 6: {
      g.yaw = -.098f;
      g.pitch = .34f;
      g.held = f >= 23 && f < 30;
      eye = {-2.89f + 5.22f * t, 3.76f + 2.7f * t, 16.f + 3.4f * t};
      focus = {.03f, 9.27f - 6.76f * ease((s - 1.22f) * .94f), 0};
      g.slow = s > .91f && s < 1.55f;
      lens = .445f;
      roll = -.062f + .113f * t;
      break;
    }
    default: {
      float a = .38f + .36f * t;
      eye = {sinf(a) * 102, 55.f - 12 * t, cosf(a) * 102};
      focus = {-13, 15, 0};
      lens = .439f;
      break;
    }
    }
    float dt = (scene == 2 && f >= 137 && f < 205) ? .34f / 60.f : 1.f / 60.f;
    g.advance(dt);
    if (vertical) {
      // A second camera pass, with a wider vertical field for tall displays.
      static constexpr float multiplier[] = {1.82f, 1.80f, 2.16f, 1.92f, 1.93f, 1.84f, 1.92f, 1.65f};
      lens *= multiplier[scene];
      if (scene == 0) {
        focus.y += .29f;
        eye.x += 1.45f;
      }
      if (scene == 1) {
        focus.y += 7.f;
        focus.x += 10.f;
      }
      if (scene == 2) {
        focus.x -= .85f * ease((s - .36f) * 1.56f) * (1 - ease((s - 2.24f) * 2.27f));
        focus.y += .37f;
      }
      if (scene == 3) {
        focus.y += 1.85f * (1 - ease((s - 2.69f) / 1.51f));
      }
      if (scene == 5)
        eye.x -= .78f;
    }
    if (scene == 6) {
      eye.z -= 4.7f * ease((s - 1.06f) / 1.92f);
      eye.y += 1.78f * ease((s - 1.02f) / 1.90f);
    }
  }
  void heading(string a, string b, float x, float y, float fs, float time, float life, bool right = false) {
    float enter = pop(time / .24f), exit = ease((time - life + .2f) / .2f), show = enter * (1 - exit);
    if (show < .004f)
      return;
    if (vertical) {
      bool high = scene == 0 || scene == 2 || scene == 5;
      if (high)
        u.grad(0, 0, W, 810, 0x061320, .91f * show, 0, true);
      else
        u.grad(0, H - 845, W, 845, 0x071525, 0, .94f * show, true);
      float base = high ? 392 : 1310;
      float size = scene == 0 ? 138 : 157;
      float dx = (1 - show) * 285;
      auto line = [&](const string &msg, float x, float y, u32 c) {
        u.text(msg, x + 4, y + 7, size, 0x051118, 0, .5f, .69f * show, 1.5f);
        u.text(msg, x, y, size, c, 0, .5f, show, 1.5f);
      };
      line(a, 526 - dx, base, bone);
      line(b, 524 + dx, base + size * .81f, lime);
      u.rect(467 - dx, base - .917f * size, 98 * show, 8, orange, show, 4);
      u.rect(574 - dx, base - .917f * size, 16, 8, bone, show, 4);
      return;
    }
    float dx = (right ? 1 : -1) * (1 - show) * 175;
    if (right)
      u.grad(W - 900, 0, 900, H, 0x071525, 0, .84f * show);
    else
      u.grad(0, 0, 905, H, 0x071525, .84f * show, 0);
    float k = right ? 1 : 0;
    auto draw = [&](string word, float d, float y, u32 c) {
      float start = x + dx * d;
      u.text(word, start + 3, y + 6, fs, 0x00101b, 0, k, .53f * show, .9);
      u.text(word, start, y, fs, c, 0, k, show, .9);
    };
    draw(a, 1.f, y, bone);
    draw(b, 1.46f, y + fs * .795f, lime);
    float bx = right ? x - 104 : x + 6;
    u.rect(bx + dx, y - fs * .93f, 98 * show, 8, orange, show, 4);
    u.rect(bx + dx + 106, y - fs * .93f, 16, 8, bone, show, 4);
  }
  void title(float t) {
    float e = pop(t / .45f), a = ease(t / .28f);
    u.rect(0, 0, W, H, 0x06101c, .62f * a);
    u.grad(0, 0, W, H, 0x04131e, 0, .48f * a, true);
    if (!a)
      return;
    if (vertical) {
      float size = 183.f + 41.f * (1 - e) + t;
      float w0 = u.length("BREAK", size, 0), w1 = u.length("TIDE", size, 0);
      float x = (W - w0 - w1) * .5f - 10.f;
      u.text("BREAK", x - 330 * (1 - e), 916, size, bone, 0, 0, a);
      u.text("TIDE", x + w0 + 330 * (1 - e), 916, size, lime, 0, 0, a);
      float k = pop((t - .17f) / .41f);
      u.rect(535 - 305 * k, 967, 610 * k, 78, orange, k, 13);
      u.text("OVERDRIVE", 543, 1025, 59, ink, 1, .5f, k, 13);
      if (t > .38f)
        u.logo(455, 494, 2.55f);
      float sub = ease((t - .49f) / .32f);
      u.text("PLAY OFFLINE ON ANDROID", 536, 1190 + 41 * (1 - sub), 41, 0xf8fbef, 2, .5f, sub, 4);
      u.rect(492, 1245, 84 * sub, 6, lime, sub, 3);
      return;
    }
    float fs = 244 + 55 * (1 - e) + t * 1.63f;
    float w0 = u.length("BREAK", fs, 0), w1 = u.length("TIDE", fs, 0);
    float x = (W - w0 - w1) / 2;
    float base = 537;
    u.text("BREAK", x - 510 * (1 - e), base, fs, bone, 0, 0, a);
    u.text("TIDE", x + w0 + 510 * (1 - e), base, fs, lime, 0, 0, a);
    if (t > .17f) {
      float k = pop((t - .17f) / .41f);
      u.rect(960 - 305 * k, 574, 610 * k, 71, orange, k, 13);
      u.text("OVERDRIVE", 968, 629, 59, ink, 1, .5f, k, 13);
    }
    if (t > .38f)
      u.logo(915, 162, 1.6f);
    float sub = ease((t - .49f) / .32f);
    u.text("PLAY OFFLINE ON ANDROID", 960, 771 + 41 * (1 - sub), 37, 0xf8fbef, 2, .5f, sub, 4.15f);
    u.rect(918, 823, 84 * sub, 5, lime, sub, 3);
  }
  void lettering(int i) {
    u.v.clear();
    float s = (i - cuts[scene]) / 60.f;

    u.grad(0, 0, W, 131, 0x050d18, .21f, 0, true);
    u.grad(0, H - 170, W, 170, 0x050d18, 0, .31f, true);
    switch (scene) {
    case 0:
      if (vertical)
        heading("OFFLINE", "DEMOLITION", 0, 0, 0, s - .11f, 2.18f);
      break;
    case 1:
      heading("THREE", "DISTRICTS", 114, 603, 148, s - .11f, 2.31f);
      break;
    case 2:
      heading("THROW", "A CAR", W - 102, 665, 142, s - .48f, 1.91f, true);
      break;
    case 3:
      heading("DROP", "A TOWER", W - 90, 332, 129, s - .63f, 2.25f, true);
      break;
    case 5:
      heading("FIVE", "MODES", 104, 707, 123, s - .25f, 1.96f);
      break;
    case 7:
      title(s);
      break;
    }
    if (i < 14)
      u.rect(0, 0, W, H, 0x040913, 1 - ease(i / 14.f));
    if (i >= 1538)
      u.rect(0, 0, W, H, 0x040913, ease((i - 1538) / 21.f));
    for (int cut : {150, 570, 870, 1350}) {
      float f = (i - cut + 6) / 12.f;
      if (f < 0 || f > 1)
        continue;
      float pos = lerp(-935.f, W + 140.f, f);
      u.rect(pos - 63, 0, 40, H, orange, 1, 285);
      u.rect(pos, 0, 620, H, cut == 1350 ? lime : ink, 1, 285);
      u.rect(pos + 625, 0, 24, H, lime, 1, 285);
    }
  }
  void render(Render &r, int i, int width, int height) {
    g.present();
    g.weapon.clear();
    float k = g.shake;
    V aim = focus - eye + V{sinf(i * .731f), cosf(i * .681f), 0} * (k * .071f);
    g.cam.set(eye, aim, W / float(H), lens, roll + k * .004f * sinf(i));
    r.resize(width, height, 1.f);
    r.scene(g.cam, g.zone, g.time, g.island, false, g.motion, g.weapon, g.flash, g.flashPower, g.save.rain);
    lettering(i);
    r.overlay(u.v, W, H);
  }
};
int main(int argc, char **) {
  bool sample = argc > 1;
  int w = sample ? W / 2 : W, h = sample ? H / 2 : H;
  Surface s;
  Render r;
  if (!s.open(0, w, h))
    return 1;
  vector<char> a(2048 * 1024);
  if (!readTexture("types.bin", a.data(), a.size()) || !r.setup(a.data()))
    return 2;
  Film shot;
  double elapsed = now();
  FILE *audio = sample || vertical ? nullptr : fopen("build/fx.f32", "wb");
  for (int i = 0; i < 1560; i++) {
    shot.plan(i);
    float pcm[800];
    mix.samples(pcm, 800);
    if (audio)
      fwrite(pcm, 4, 800, audio);
    if (!sample || i % 30 == 15) {
      shot.render(r, i, w, h);
      if (sample) {
        char name[64];
        snprintf(name, 64, vertical ? "build/tall%04d.ppm" : "build/beat%04d.ppm", i);
        snapshot(name, w, h);
      } else
        snapshot(nullptr, w, h, stdout);
    }
    if (i % 150 == 0)
      logit("frame %d, %.1f sec", i, now() - elapsed);
  }
  if (audio)
    fclose(audio);
  logit("Film completed in %.1fs", now() - elapsed);
}
