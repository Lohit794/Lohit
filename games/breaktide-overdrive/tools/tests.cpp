#include "ui.h"
#include "audio.h"
#include "performance.h"
#include <cassert>
#include <cstdio>
#include <cstring>
static void step(Game &g, float s) {
  for (int n = 0; n < (int)(s * 120.0f); n++)
    g.advance(1.f / 120);
}
static void button(Game &g, int id) {
  g.present();
  overlay.scene(g);
  for (Pad pad : overlay.buttons)
    if (pad.action == id) {
      g.input(0, 1, pad.x + pad.w / 2, pad.y + pad.h / 2);
      g.input(1, 1, pad.x + pad.w / 2, pad.y + pad.h / 2);
      return;
    }
  logit("Button %d missing, screen %d", id, g.screen);
  abort();
}
static void look(Game &g, V p) {
  V d = (p - g.eye).norm();
  g.yaw = atan2f(d.x, -d.z);
  g.pitch = asinf(limit(d.y, -.999f, .999f));
}
static void validate(const Game &g) {
  assert(std::isfinite(g.eye.x + g.eye.y + g.eye.z) && g.eye.y > 1.9f && g.eye.y < 81);
  assert(g.chips.size() <= 680 && g.wrecks.size() <= 15);
  for (auto &t : g.island.towers) {
    int n = 0;
    for (auto x : t.live)
      n += x;
    assert(n == t.left && t.live.size() <= 384);
  }
}
static void doContract(Game &g, int index) {
  g.save.mode = 1;
  g.save.mission = index;
  g.start();
  int target = jobs[index].goal;
  float t = 0;
  for (int j = 0; j < 600 && g.screen == PLAY; j++) {
    if (target == CARGO || target == SALVAGE) {
      g.thrust = t < 3.05f;
      if (t > 2.f) {
        V p{};
        float near = 1e6f;
        if (target == CARGO) {
          for (auto &p0 : g.island.props)
            if (p0.type == FUEL && p0.live) {
              V d = p0.shape.p - g.eye;
              if (d.len() < near) {
                p = p0.shape.p;
                near = d.len();
              }
            }
        } else
          for (auto &tower : g.island.towers)
            if (tower.has(tower.core())) {
              V d = tower.beacon() - g.eye;
              if (d.len() < near) {
                p = tower.beacon();
                near = d.len();
              }
            }
        look(g, p);
        g.held = true;
      }
    } else if (target == DRONES) {
      if (!g.bots.empty()) {
        look(g, g.bots.front().p);
        g.held = true;
      } else
        g.held = false;
    } else {
      float best = 1e9f;
      V p{};
      for (auto &t : g.island.towers)
        if (!t.down && t.left) {
          for (int i = 0; i < (int)t.live.size(); i++)
            if (t.live[i]) {
              V d = t.center(i) - g.eye;
              float pri = d.len() + max(d.y, 0.f) * 1.25f;
              if (pri < best) {
                p = t.center(i);
                best = pri;
              }
            }
        }
      look(g, p);
      g.held = true;
    }
    step(g, .15f);
    t += .15f;
    validate(g);
  }
  logit("Contract %d / %s  %s  progress %d  time %.2fs  points %d  hits %d", index + 1, jobs[index].title,
        g.win ? "PASS" : "FAILED", g.progress(), g.elapsed, g.score, g.toolUsed);
  assert(g.win && g.screen == RESULT);
}
static void soak(Game &g) {
  Random r{14061};
  for (int map = 0; map < 3; map++) {
    g.save.mode = 0;
    g.save.map = map;
    g.start();
    for (int i = 0; i < 7200; i++) {
      if (i % 230 == 0)
        g.pickTool((i / 230) % 6);
      if (i % 120 == 0) {
        if (i % 240)
          look(g, g.island.towers[r.index(g.island.towers.size())].bounds().p);
        else {
          g.pitch = r.get(-1.42f, 1.38f);
          g.yaw = r.get(-5, 5);
        }
      }
      if (i % 70 == 0) {
        g.moveX = r.get(-1, 1);
        g.moveY = r.get(-1, 1);
        g.grip = r.get() < .18;
        g.thrust = r.get() < .44;
      }
      g.held = true;
      g.advance(r.get(1.f / 165.f, 1.f / 38.f));
      if (i % 8 == 0) {
        g.present();
        validate(g);
      }
    }
    logit("Stress / %s  %d shots  %d towers  %d points", zoneCaps[map], g.toolUsed, g.towers, g.score);
  }
}
int main() {
  Game g;
  g.home();
  for (auto screen : vector<std::pair<int, int>>{{2400, 1080}, {1920, 1080}, {1280, 720}, {1024, 768}}) {
    layout(g, screen.first, screen.second);
    button(g, B_MODE);
    button(g, B_PLAY);
    assert(g.screen == PLAY);
    g.present();
    overlay.scene(g);
    float r = overlay.R;
    V prev = g.eye;
    g.input(0, 0, 120, g.H - 146);
    g.input(2, 0, 121, g.H - 220);
    g.input(0, 1, r - 114, g.H - 173);
    g.input(2, 1, r - 110, g.H - 175);
    step(g, .5f);
    assert(g.held && g.moveY < -.7f && g.toolUsed == 1 && (g.eye - prev).len() > 2.f);
    g.input(1, 0, 0, 0);
    g.input(1, 1, 0, 0);
    assert(!g.held && !g.moveY);
    g.input(0, 3, r - 235, g.H - 93);
    step(g, .5f);
    assert(g.thrust && g.eye.y > 4);
    g.input(1, 3, 0, 0);
    button(g, B_PAUSE);
    float elapsed = g.elapsed;
    step(g, .5);
    assert(g.elapsed == elapsed);
    button(g, B_OPTIONS);
    button(g, B_QUALITY);
    button(g, B_BACK);
    button(g, B_BACK);
    assert(g.screen == PLAY);
    button(g, B_ARM);
    button(g, B_TOOL + 2);
    assert(g.tool == 2 && g.screen == PLAY);
    button(g, B_PAUSE);
    button(g, B_HOME);
    assert(g.screen == HOME);
    button(g, B_MODE1);
    button(g, B_PLAY);
    button(g, B_JOB + 3);
    button(g, B_PLAY);
    assert(g.zone == 1 && g.mode == 1 && g.job == 3);
    g.home();
  }
  for (int m = 0; m < 3; m++) {
    g.save.map = m;
    g.save.mode = 0;
    g.home();
    button(g, B_RAIN);
    assert(g.save.rain == (m % 2 == 0));
    button(g, B_MODE4);
    button(g, B_PLAY);
    assert(g.mode == 4);
    button(g, B_LIFT);
    assert(g.magnet.live() && g.magnet.kind == VAN);
    step(g, .55f);
    assert((g.magnet.pos - g.carrySpot()).len() < .5f);
    look(g, g.ringCenter());
    button(g, B_LIFT);
    assert(!g.magnet.live() && g.throws.size() == 1);
    step(g, .75f);
    assert(g.rings == 1);
    step(g, .81f);
    look(g, g.ringCenter());
    button(g, B_LIFT);
    step(g, .4f);
    assert(g.magnet.live());
    g.held = true;
    step(g, 1.4f);
    assert(g.rings >= 2);
    step(g, 91.f);
    assert(g.screen == RESULT && g.win && g.save.sling[m] == g.rings);
    button(g, B_HOME);
    button(g, B_MODE);
    button(g, B_PLAY);
    button(g, B_TIME);
    step(g, 1);
    assert(g.slow && fabsf(g.elapsed - .25f) < .004f);
    button(g, B_TIME);
    assert(!g.slow);
    look(g, {-13, 5, 13});
    auto hit = g.cast(g.eye, g.look());
    assert(hit.tower >= 0);
    int cells = g.island.towers[hit.tower].left;
    button(g, B_LIFT);
    assert(g.magnet.live() && g.island.towers[hit.tower].left < cells);
    step(g, .55f);
    button(g, B_LIFT);
    step(g, 1.35f);
    assert(g.score > 0 && g.throws.empty());
    g.home();
  }
  g.save.rain = 0;
  logit("PASS / magnetic lift, wall removal, throw, all Sling Run maps, weather, quarter speed");
  for (int k = 0; k < 6; k++) {
    g.save.mode = 0;
    g.save.map = 0;
    g.start();
    g.pickTool(k);
    g.held = true;
    step(g, 2.4f);
    validate(g);
    logit("Tool %s / %d", toolName[k], g.score);
    assert(g.score > 0);
  }
  g.start();
  auto broken = [&](int type) {
    int n = 0;
    for (auto &p : g.island.props)
      if (p.type == type && !p.live)
        n++;
    return n;
  };
  assert(g.island.towers.size() >= 24);
  assert(!broken(PIER) && !broken(TRACK) && !broken(SKYTRAM));
  g.blast({-6.5f, 2.f, 0.f}, 3.f, ROCKET);
  assert(*std::max_element(g.island.soot.begin(), g.island.soot.end()) > 50);
  assert(broken(PIER) == 1 && broken(TRACK) == 1 && !broken(SKYTRAM));
  step(g, .45f);
  assert(broken(SKYTRAM) >= 1 && g.wrecks.size() >= 2);
  step(g, 2.7f);
  validate(g);
  assert(g.wrecks.empty());
  logit("PASS / pier to viaduct to car collapse, %d cars derailed", broken(SKYTRAM));
  g.start();
  assert(!broken(PIER) && !broken(TRACK) && !broken(SKYTRAM));
  assert(*std::max_element(g.island.soot.begin(), g.island.soot.end()) == 0);
  V prev = g.eye;
  g.grip = true;
  step(g, .27f);
  assert((g.eye - prev).len() > 3 && g.anchored);
  g.save.mode = 2;
  g.start();
  g.held = true;
  step(g, 91);
  assert(g.win && g.screen == RESULT && g.save.rush[0] > 0);
  g.save.mode = 3;
  g.start();
  step(g, 90);
  assert(!g.win && g.screen == RESULT && g.health <= 0);
  logit("PASS / touch, pause, options, tools, grappling, jet, timer, siege");
  for (int i = 0; i < 9; i++)
    doContract(g, i);
  assert(g.save.won == 511);
  Progress st{"build/scores-test"};
  st.write(g);
  g.save.won = 0;
  st.read(g);
  assert(g.save.won == 511);
  g.save.mode = 2;
  FILE *old = fopen(st.path.c_str(), "wb");
  assert(old);
  assert(fwrite(&g.save, 1, offsetof(Save, rain), old) == offsetof(Save, rain));
  fclose(old);
  Game restored;
  st.read(restored);
  assert(restored.save.won == 511 && restored.save.mode == 2 && !restored.save.rain);
  remove(st.path.c_str());
  Pacing a;
  a.target = 120;
  g.screen = PLAY;
  g.save.quality = 0;
  float v0 = a.update(g, 1080, .0083f), v1 = 1;
  for (int i = 0; i < 260; i++)
    v1 = a.update(g, 1080, .028);
  assert(v1 < v0 && g.fps > 35);
  logit("Adaptive scale at 1080px: %.3f -> %.3f", v0, v1);
  assert(v0 == 1.f);
  g.save.quality = 1;
  assert(a.update(g, 1080, .01f) < v0);
  g.save.quality = 2;
  assert(a.update(g, 2160, .01f) == 1.f);
  float buf[2000];
  mix.samples(buf, 2000);
  float sum = 0;
  for (float f : buf) {
    assert(fabsf(f) <= 1 && std::isfinite(f));
    sum += fabsf(f);
  }
  assert(sum > 0);
  soak(g);
  logit("All checks passed.");
}
