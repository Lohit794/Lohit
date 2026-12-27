#pragma once
#include "city.h"
enum Screen { HOME, PLAY, PAUSE, RESULT, SETTING, ARSENAL, GUIDE, SELECT };
enum TouchMode { NONE, MOVE, AIM, TRIGGER, BOOST, HOOK, UI_TOUCH };
struct Finger {
  int mode = NONE;
  float startX = 0, startY = 0, x = 0, y = 0;
};
struct Shot {
  V p, vel;
  float time;
  int tool;
  float span;
};
struct Trace {
  V a, b, color;
  float life, duration, radius;
};
struct Debris {
  V p, v, col;
  float size, life, total, spin;
  int type;
};
struct Event {
  V p;
  float time, r;
  int effect;
};
struct Load {
  Batch model;
  V pos{}, vel{}, pivot{}, releaseDelta{};
  float age = 0, roll = 0, radius = 1, strength = 4.f, turned = 0;
  int kind = -1;
  bool live() const { return !model.empty(); }
};
struct Wreck {
  Batch model;
  V pivot, v, axis, p;
  float start, angle, speed, height;
  int source = -1;
  float lag = 0, age = 0, radius = 0, probeIn = 0;
  bool struck = false;
  vector<V> probes;
};
struct Bot {
  V p, home, lock;
  float age, phase, timer;
  bool dead = false;
};
struct Ray {
  V point;
  float dist;
  int tower = -1, cell = -1, prop = -1, bot = -1;
  bool solid = false;
};
struct FlashText {
  string line;
  float left = 0;
  u32 color = 0xd9ff49;
};
struct Game {
  Save save;
  bool saveDue = false, leave = false, win = false, first = true;
  Screen screen = HOME, previous = HOME;
  Island island;
  int mode = 0, zone = 0, job = 0, tool = 0, score = 0, towers = 0, cargo = 0, cores = 0, kills = 0,
      combo = 0, recordCombo = 0, health = 5, wave = 0, toolUsed = 0;
  float clearTime = 0, time = 0, elapsed = 0, clock = 0, yaw = 0, pitch = 0, boost = 1, shake = 0,
        recoil = 0, cool = 0, bob = 0, lean = 0, stepAmt = 0, jetSound = 0;
  float chain = 0, pulse = 0, flashPower = 0, hurt = 0, hitTime = 0, drop = 0, nextWave = 0, readyCue = 0;
  V eye{}, velocity{}, anchor{}, flash{};
  bool anchored = false, grounded = true, held = false, thrust = false, grip = false, quick = false;
  bool usedMove = false, usedAim = false, usedJet = false;
  float moveX = 0, moveY = 0;
  Finger fingers[32]{};
  FlashText info;
  Random rng;
  vector<Shot> shots;
  vector<Debris> chips;
  vector<Event> events;
  vector<Trace> traces;
  vector<Bot> bots;
  vector<Wreck> wrecks;
  Load magnet;
  vector<Load> throws;
  bool slow = false;
  int rings = 0;
  float ringDelay = 0, magnetLock = 0, groundPulse = 0;
  Batch motion, weapon;
  Camera cam;
  float W = 1280, H = 720, fps = 0, scale = 1, dtSmooth = 1.f / 60;
  Game() {
    chips.reserve(800);
    traces.reserve(120);
    events.reserve(64);
    shots.reserve(64);
    bots.reserve(16);
    wrecks.reserve(16);
    motion.reserve(4500);
    weapon.reserve(144);
  }
  V look() const { return raydir(yaw, pitch); }
  V side() const { return {cosf(yaw), 0, sinf(yaw)}; }
  V muzzle() const { return eye + side() * .181f + look() * 1.13f - cross(side(), look()) * .201f; }
  void toast(string s, u32 c = 0xdfff5b, float t = 1.65) { info = {std::move(s), t, c}; }
  void resetInput() {
    for (auto &f : fingers)
      f.mode = NONE;
    moveX = moveY = 0;
    thrust = held = grip = quick = anchored = false;
  }
  void change(Screen what) {
    resetInput();
    screen = what;
  }
  void home() {
    change(HOME);
    zone = save.map;
    mode = save.mode;
    job = save.mission;
    island.build(zone);
    clear();
    saveDue = true;
  }
  void clear() {
    shots.clear();
    chips.clear();
    events.clear();
    traces.clear();
    bots.clear();
    wrecks.clear();
    magnet = {};
    throws.clear();
    slow = false;
    rings = 0;
    magnetLock = ringDelay = groundPulse = 0;
    info.left = 0;
    motion.clear();
    weapon.clear();
    shake = flashPower = hitTime = hurt = 0;
  }
  void fade(float &v, float dt) { v = max(0.f, v - dt); }
  void start() {
    job = save.mission;
    mode = save.mode;
    if (mode == 1)
      save.map = job / 3;
    zone = save.map;
    island.build(zone);
    clear();
    change(PLAY);
    score = towers = cargo = cores = kills = combo = recordCombo = toolUsed = wave = 0;
    health = 5;
    tool = 0;
    clearTime = elapsed = chain = pulse = jetSound = drop = nextWave = readyCue = 0;
    usedMove = usedAim = usedJet = false;
    eye = {.35f, 1.92f, 32.6f};
    velocity = {};
    yaw = -.621f;
    pitch = .196f;
    boost = 1;
    grounded = true;
    bob = recoil = cool = stepAmt = lean = 0;
    clock = mode == 1 ? float(jobs[job].seconds) : (mode == 2 || mode == 4) ? 90.f : 0.f;
    if (mode == 4) {
      yaw = -.062f;
      pitch = .001f;
      island.decor(VAN, -.12f, 25.f, 0);
      island.dirty = true;
      island.rebuild();
      toast("Tap LIFT on the car. Aim at the ring and tap THROW.", 0x72ffed, 4.1f);
    }
    win = false;
    if (mode == 3 || isHunt())
      spawn();
    if (mode == 1 && !isHunt())
      toast(jobs[job].detail, 0xffffff, 3.5f);
    if (mode == 2)
      toast("90 SECONDS   /   MAKE IT COUNT", 0xe3ff53, 2.2f);
    saveDue = true;
    sound(S_UP, .72f);
  }
  void finish(bool success) {
    if (screen != PLAY)
      return;
    change(RESULT);
    win = success;
    if (mode == 1 && win) {
      int v = max(1, int(elapsed * 100));
      save.won |= 1 << job;
      auto &r = save.best[job];
      r = r == 0 ? v : min(v, r);
    } else if (mode == 2)
      save.rush[zone] = max(save.rush[zone], score);
    else if (mode == 3)
      save.waves[zone] = max(save.waves[zone], kills);
    else if (mode == 4)
      save.sling[zone] = max(save.sling[zone], rings);
    saveDue = true;
    sound(success ? S_UP : S_DOWN, .95f);
  }
  int progress() const {
    switch (jobs[job].goal) {
    case TOWERS:
      return towers;
    case CARGO:
      return cargo;
    case SCORE:
      return score;
    case SALVAGE:
      return cores;
    case DRONES:
      return kills;
    default:
      return recordCombo;
    }
  }
  bool isHunt() const { return mode == 1 && jobs[job].goal == DRONES; }
  bool hostile() const { return mode == 3 || (isHunt() && job == 7); }
  bool timed() const { return mode == 4 || mode == 2 || (mode == 1 && jobs[job].seconds); }
  Ray cast(V origin, V d, float far = 160, bool assist = true) const {
    V inv = inverse(d);
    Ray h{{}, far};
    auto accept = [&](float dist, int t, int n, int p, int bot = -1) {
      if (dist < h.dist) {
        h = {origin + d * dist, dist, t, n, p, bot, true};
      }
    };
    if (d.y < -.001f)
      accept(max(.01f, -origin.y / d.y), -1, -1, -1);
    for (int j = 0; j < (int)island.towers.size(); j++) {
      auto &t = island.towers[j];
      if (t.left == 0)
        continue;
      if (t.has(t.core()))
        accept(Hitbox{t.beacon() - Y * .44f, {1.4f, 2.34f, 1.4f}}.hit(origin, inv, h.dist), j, t.core(),
               -1);
      if (t.bounds().hit(origin, inv, h.dist) >= h.dist)
        continue;
      for (int n = 0; n < (int)t.live.size(); n++)
        if (t.live[n])
          accept(t.cell(n).hit(origin, inv, h.dist), j, n, -1);
    }
    for (int j = 0; j < (int)island.props.size(); j++)
      if (island.props[j].live)
        accept(island.props[j].shape.hit(origin, inv, h.dist), -1, -1, j);
    for (int j = 0; j < (int)bots.size(); j++) {
      auto &b = bots[j];
      if (b.dead)
        continue;
      V p = b.p - origin;
      float z = dot(p, d);
      float r = assist ? 1.64f + min(1.1f, z * .03f) : 1.48f;
      if (z > .0f && z < h.dist + .45f && p.len2() - z * z < sq(r))
        accept(max(.02f, z - 1.f), -1, -1, -1, j);
    }
    h.point = origin + d * h.dist;
    if (h.bot >= 0 && assist)
      h.point = bots[h.bot].p;
    return h;
  }
  void points(int n, int amount = 1) {
    if (!amount)
      return;
    if (chain <= 0)
      combo = 0;
    combo += amount;
    chain = 2.14f;
    recordCombo = max(combo, recordCombo);
    score += int(n * (10 + min(20, combo / 3))) / 10;
    pulse = .2f;
    hitTime = .17f;
  }
  V randomDir() { return V{rng.get(-1, 1), rng.get(-.47f, 1.3f), rng.get(-1, 1)}.norm(); }
  void speck(V p, V v, V c, float size, float t, int type) {
    if (chips.size() >= 680)
      return;
    chips.push_back({p, v, c, size, t, t, rng.get(-6, 6), type});
  }
  void ember(V p, V c, int count, float speed) {
    for (int j = 0; j < count; j++) {
      V d = randomDir();
      speck(p + d * .45f, d * rng.get(1.4f, speed), c * rng.get(.55f, 1.12f), rng.get(.11f, .68f),
            rng.get(1.05f, 3.1f), 0);
    }
  }
  void shock(V p, float r, int kind) {
    bool mini = r < 3.f;
    flashPower = max(flashPower, mini ? .44f : 1.12f);
    flash = p;
    float att = limit(1.22f - (p - eye).len() * .018f, .12f, 1.f);
    shake = max(shake, att * (mini ? .25f : 1.f));
    if (kind != RAIL)
      sound(S_BOOM, att * (mini ? .25f : .72f));
    for (int i = 0; i < (mini ? 7 : 21); i++) {
      V d = randomDir(), q = p + d * rng.get(.06f, .52f) * r;
      V col = kind == PULSE  ? rgb(i % 2 ? 0xb37fff : 0x50defe)
              : kind == RAIL ? rgb(0x50efff)
                             : rgb(i % 2 ? 0xff4c15 : 0xffcd21);
      speck(q, d * r * rng.get(.8f, 2.6f), col, rng.get(.09f, .38f) * r, rng.get(.12f, .42f), 1);
      if (!mini || i % 2 == 0)
        speck(q, d * rng.get(1.2f, 4.1f) + Y * 2, rgb(i % 2 ? 0x646170 : 0x84818a), r * rng.get(.25f, .58f),
              rng.get(.67f, 1.41f), 2);
    }
    for (int j = 0; j < (mini ? 6 : 28); j++) {
      V d = randomDir();
      speck(p + d * .5f, d * rng.get(9, 32), rgb(kind == PULSE ? 0xe9afff : 0xffc64b), rng.get(.035f, .11f),
            rng.get(.3, .91), 3);
    }
  }
  void core(Tower &t) {
    cores++;
    points(1400);
    events.push_back({t.beacon() - Y * 2.5f, .14f, 6.3f, ROCKET});
  }
  void take(Tower &t, int n) {
    if (!t.has(n))
      return;
    t.live[n] = 0;
    --t.left;
    island.dirty = true;
    if (n == t.core())
      core(t);
  }
  // Fracture tall groups in bands and propagate failure upwards.
  void dropGroup(Tower &t, const vector<int> &cells, V cause, int stage = -1) {
    if (cells.empty())
      return;
    if (cells.size() <= 2 || wrecks.size() >= 15) {
      for (int n : cells) {
        take(t, n);
        ember(t.center(n), t.color, 4, 9);
      }
      points(75 * cells.size(), (int)cells.size());
      return;
    }
    if (stage < 0 && cells.size() > 24 && wrecks.size() < 13) {
      int lo = t.ny, hi = 0;
      for (int n : cells) {
        lo = min(lo, t.layer(n));
        hi = max(hi, t.layer(n));
      }
      int count = hi - lo + 1;
      int pieces = min(15 - int(wrecks.size()), min(7, (count + 1) / 2));
      if (pieces > 1) {
        vector<vector<int>> layers(pieces);
        for (int n : cells)
          layers[(t.layer(n) - lo) * pieces / count].push_back(n);
        for (int i = 0; i < pieces; i++)
          dropGroup(t, layers[i], cause, i);
        return;
      }
    }
    Wreck f{};
    f.source = t.number;
    f.lag = .103f * max(0, stage);
    f.model.reserve(cells.size() * 4);
    float bottom = 90;
    for (int n : cells) {
      t.block(f.model, n);
      V a = t.center(n);
      f.pivot += a;
      bottom = min(bottom, a.y - FLOOR * .5f);
      take(t, n);
    }
    f.pivot = f.pivot / float(cells.size());
    f.p = f.pivot;
    f.start = f.p.y;
    for (int n : cells) {
      V v = t.center(n) - f.p;
      f.radius = max(f.radius, sqrtf(v.x * v.x + v.z * v.z) + 1.22f);
      if ((n % t.nx == 0 || n % t.nx == t.nx - 1) && (n / t.nx % t.nz == 0 || n / t.nx % t.nz == t.nz - 1))
        f.probes.push_back(v);
    }
    V dir = cause - f.p;
    dir.y = 0;
    dir = (dir + randomDir() * .4f).norm();
    f.axis = cross(Y, dir).norm();
    f.v = dir * (rng.get(1.25f, 2.66f) + f.start * .103f) + Y * .12f;
    f.speed = rng.get(.17f, .34f) + .036f * max(0, stage);
    f.height = f.p.y - bottom;
    wrecks.push_back(std::move(f));
    points(82 * cells.size(), int(cells.size()));
    if (cells.size() >= 10)
      sound(S_FALL, .8f);
  }
  void supports(Tower &t, V cause) {
    // A floor gives way if there is too little load-bearing area below it.
    int above = t.left;
    for (int level = 0; level < t.ny - 1; level++) {
      int n = 0;
      for (int j = 0; j < t.area(); j++)
        n += t.live[level * t.area() + j];
      above -= n;
      if (above >= t.area() * .6f && n <= t.area() * (level == 0 ? .38f : .23f)) {
        vector<int> fractured;
        for (int i = level * t.area(); i < (int)t.live.size(); i++)
          if (t.live[i])
            fractured.push_back(i);
        dropGroup(t, fractured, cause);
        break;
      }
    }
    // Flood from all surviving foundation cells. Split disconnected mass into rigid clusters.
    vector<uint8_t> visited(t.live.size());
    vector<int> queue;
    queue.reserve(t.live.size());
    auto add = [&](int n) {
      if (t.has(n) && !visited[n]) {
        queue.push_back(n);
        visited[n] = 1;
      }
    };
    auto flood = [&]() {
      for (size_t k = 0; k < queue.size(); k++) {
        int i = queue[k], x = i % t.nx, z = i / t.nx % t.nz;
        if (x > 0)
          add(i - 1);
        if (x < t.nx - 1)
          add(i + 1);
        if (z > 0)
          add(i - t.nx);
        if (z < t.nz - 1)
          add(i + t.nx);
        add(i - t.area());
        add(i + t.area());
      }
    };
    for (int j = 0; j < t.area(); j++)
      add(j);
    flood();
    for (int i = 0; i < (int)t.live.size(); i++)
      if (t.live[i] && !visited[i]) {
        queue.clear();
        add(i);
        flood();
        dropGroup(t, queue, cause);
      }
    if (t.left <= max(1, int(t.live.size()) / 8) && !t.down) {
      island.ruin(t);
      t.down = true;
      towers++;
      points(2450);
      sound(S_POINT);
      toast("TOWER DOWN   +2450");
    }
  }
  void derail(Prop &q) {
    bool car = q.type == SKYTRAM;
    q.live = false;
    island.dirty = true;
    if (wrecks.size() < 15) {
      Wreck f{};
      f.model = q.model;
      f.pivot = car ? V{} : q.shape.p;
      f.p = q.shape.p;
      f.start = f.p.y;
      f.height = car ? 1.49f : .65f;
      f.axis = V{.39f, 0, .92f};
      f.speed = car ? 1.4f : .54f;
      f.v = {car ? 7.f * cosf(.236f * elapsed - .27f) : 0, 1.6f, car ? 3.23f : 1.7f};
      wrecks.push_back(std::move(f));
    }
    if (car) {
      points(4750);
      toast("SKYRAIL    /    +4750", 0xffdb76);
      events.push_back({q.shape.p + V{0, -7, 2}, .89f, 5.1f, ROCKET});
    } else
      points(740);
    sound(S_FALL, .65f);
  }
  void trains() {
    for (auto &q : island.props)
      if (q.type == SKYTRAM && q.live) {
        q.shape.p.x = Island::carX(elapsed, q.index);
        for (auto &t : island.props)
          if (t.type == TRACK && !t.live && fabsf(q.shape.p.x - t.shape.p.x) < 6.51f) {
            derail(q);
            break;
          }
      }
  }
  void blast(V p, float r, int kind) {
    shock(p, r, kind);
    island.scorch(p, r);
    float r2 = r * r;
    for (auto &b : bots)
      if (!b.dead && (b.p - p).len2() < sq(r + 1.35f)) {
        b.dead = true;
        kills++;
        points(1850);
        ember(b.p, rgb(0xe6512b), 13, 13);
        sound(S_POINT, .6f);
        if (kills % 5 == 0 && hostile()) {
          health = min(5, health + 1);
          toast("REPAIR   +1", 0x78ffee);
        }
      }
    for (auto &q : island.props)
      if (q.live && q.shape.d2(p) < r2) {
        q.live = false;
        island.dirty = true;
        if (q.type == PIER) {
          for (auto &t : island.props)
            if (t.type == TRACK && t.live && t.index == q.index)
              derail(t);
          points(660);
        }
        if (q.type == SKYTRAM || q.type == TRACK) {
          derail(q);
          continue;
        }
        if (q.type == FUEL || q.type == VAN) {
          V pt = q.shape.p;
          pt.y = .187f;
          island.ruins.put(pt, {4.2f, .036f, 4.9f}, 0x383643, PAINT, ry(pt.x));
          for (int k = 0; k < 7; k++)
            island.ruins.put(pt + V{sinf(k * 9.f) * 1.5f, .18f, cosf(k * 5.f) * 1.6f}, {.86f, .3f, .48f},
                             k % 2 ? 0x444959 : 0x353141, TRIM, ry(k) * rx(k * .24f));
        }
        V a = q.shape.p;
        ember(a, q.model.front().color, 8, 11);
        if (q.type == FUEL) {
          cargo++;
          events.push_back({a, .11f, 8.2f, ROCKET});
          points(850);
        } else if (q.type == VAN) {
          events.push_back({a, .22f, 4.68f, ROCKET});
          points(650);
        } else
          points(180);
      }
    for (auto &t : island.towers) {
      if (!t.left)
        continue;
      int count = 0;
      if (t.has(t.core()) && (p - t.beacon()).len2() < sq(r + 1.6f)) {
        take(t, t.core());
        count++;
      }
      if (t.bounds().d2(p) <= r2)
        t.near(p - same(r), p + same(r), [&](int n) {
          if (t.cell(n).d2(p) > r2)
            return;
          V c = t.center(n);
          take(t, n);
          if (count < 12) {
            size_t before = chips.size();
            ember(c, t.color, 3, 13);
            if (t.surface(n) && before < chips.size()) {
              chips[before].type = 4;
              chips[before].col = rgb(0x88daef);
              chips[before].spin *= 2.84f;
            }
          }
          ++count;
        });
      if (count) {
        points(count * 113, count);
        supports(t, p);
      }
    }
  }
  void spawn() {
    wave++;
    int n = isHunt() ? min(4, jobs[job].need - kills) : min(3 + wave / 2, 9);
    for (int j = 0; j < n; j++) {
      V p;
      for (int test = 0; test < 15; test++) {
        float hdg = yaw + ((j - (n - 1) * .5f) * .55f) + rng.get(-.12f, .12f) + (test ? test * 1.35f : 0.f);
        V d = raydir(hdg, rng.get(.14f, .5f));
        float dist = cast(eye, d, 31, false).dist;
        if (dist < 9.f && test < 14)
          continue;
        if (dist < 9.f)
          d = Y, dist = 16;
        p = eye + d * min(rng.get(13, 27), dist - 3.4f);
        break;
      }
      bots.push_back({p, p, V{}, 0, rng.get(0, 6), 3.f + j * 1.3f});
    }
    if (mode == 3)
      toast("WAVE  " + std::to_string(wave) + "    /    " + std::to_string(n) + "  INBOUND", 0xffe277);
    else
      toast(jobs[job].detail, 0xffe277, 2);
    nextWave = 0;
    sound(S_ALARM, .42f);
  }
#include "magnet.h"
  void trigger() {
    if (magnet.live()) {
      if (magnetLock <= 0)
        launch();
      held = quick = false;
      return;
    }
    V d = look(), from = muzzle();
    Ray h = cast(eye, d, 140);
    V hit = h.point;
    recoil = 1;
    cool = delay[tool];
    toolUsed++;
    quick = false;
    sound(tool == RAIL ? S_BEAM : S_LAUNCH, tool == RAIL ? .64f : .94f);
    if (tool == ROCKET || tool == SCATTER || tool == PULSE) {
      int n = tool == SCATTER ? 5 : 1;
      for (int i = 0; i < n; i++) {
        V dir = h.bot >= 0 ? (hit - eye).norm() : d;
        if (i > 0) {
          float theta = (i - 1) * PI * .5f + time;
          dir = (dir + (side() * cosf(theta) + cross(side(), d) * sinf(theta)) * .15f).norm();
        }
        float speed = tool == ROCKET ? 67 : tool == PULSE ? 48 : 54;
        shots.push_back({eye, dir * speed, 2.7f, tool, 0});
        traces.push_back({from, from + dir * .82f, rgb(toolCol[tool]), .057f, .057f, .044f});
      }
    } else if (tool == RAIL) {
      float len = h.dist;
      traces.push_back({from, hit + d * 6, rgb(0x3febff), .14f, .14f, .108f});
      if (h.solid) {
        blast(hit + d * .5f, 1.18f, RAIL);
        if (h.tower >= 0 && len < 100)
          blast(hit + d * 4.1f, 1.85f, RAIL);
      }
      recoil = .28f;
    } else if (tool == STORM) {
      if (!h.solid)
        hit = eye + d * 35;
      for (int i = 0; i < 6; i++) {
        float a = TAU * i / 5;
        V q = hit + V{cosf(a), 0, sinf(a)} * (i == 0 ? 0.f : 5.7f);
        auto ground = cast({q.x, 88, q.z}, -Y, 100, false);
        events.push_back({ground.point, .43f + i * .18f, 5.75f, STORM});
      }
    } else {
      V line = raydir(yaw, 0);
      for (int i = 0; i < 9; i++) {
        V q = eye + line * (4.f + i * 4.75f);
        q.y = 1.3f;
        events.push_back({q, .025f + i * .095f, 4.65f, QUAKE});
      }
    }
  }
  void updateShots(float dt) {
    for (auto &s : shots) {
      V old = s.p;
      float dist = s.vel.len() * dt;
      auto h = cast(s.p, s.vel.norm(), dist, false);
      s.time -= dt;
      s.span += dt;
      s.p = h.point;
      if (s.tool == SCATTER)
        s.vel.y -= 9.f * dt;
      if (s.span >= .028f) {
        s.span = 0;
        speck(old, -s.vel * .05f, rgb(0xd8ceaf), limit((old - eye).len() * .038f, .015f, .18f),
              rng.get(.12f, .31f), 2);
      }
      if (h.solid || s.time <= 0) {
        s.time = -1;
        if (!h.solid)
          continue;
        if (s.tool == PULSE) {
          events.push_back({s.p, .64f, 8.45f, PULSE});
          sound(S_PULL);
        } else
          blast(s.p, s.tool == SCATTER ? 3.1f : 4.62f, s.tool);
      }
    }
    shots.erase(std::remove_if(shots.begin(), shots.end(), [](Shot a) { return a.time <= 0; }),
                shots.end());
    int count = 0;
    for (int i = int(events.size()) - 1; i >= 0; i--) {
      Event &e = events[i];
      e.time -= dt;
      if (e.effect == PULSE) {
        for (auto &c : chips) {
          V a = e.p - c.p;
          if (a.len2() < 380)
            c.v += a.norm() * dt * 80;
        }
        for (auto &b : bots)
          if ((b.p - e.p).len2() < 350)
            b.p = lerp(b.p, e.p, dt * 3.5f);
        V a = e.p + randomDir() * e.time * 13;
        speck(a, (e.p - a) * 4, rgb(0xb843ff), .19f, .25f, 1);
      }
      if (e.time <= 0 && count < 5) {
        Event q = e;
        events[i] = events.back();
        events.pop_back();
        count++;
        if (q.effect == STORM)
          traces.push_back({q.p + Y * 73, q.p, rgb(0xe3ff65), .28f, .28f, .89f});
        blast(q.p, q.r, q.effect);
      }
    }
  }
  void updateBots(float dt) {
    for (auto &b : bots)
      if (!b.dead) {
        b.age += dt;
        float t = b.age + b.phase;
        V goal = b.home + V{2.25f * sinf(t), sinf(t * 1.8f), 2 * cosf(t * .78f)};
        if ((goal - eye).len() > 27.f)
          b.home += (eye - b.home).norm() * (6.5f * dt);
        b.p = lerp(b.p, goal, limit(dt * 4.3f));
        if (hostile()) {
          float before = b.timer;
          b.timer -= dt;
          if (before > 1.15f && b.timer <= 1.15f) {
            b.lock = eye;
            sound(S_BLIP, .7f);
          }
          if (b.timer <= 0) {
            V dir = (b.lock - b.p).norm();
            Ray h = cast(b.p + dir * 1.8f, dir, max(.1f, (b.lock - b.p).len() - 1.8f), false);
            traces.push_back({b.p, h.point, rgb(0xff2818), .32f, .32f, .14f});
            if (!h.solid && (b.lock - eye).len2() < 5.85f && hurt < .25f) {
              health--;
              hurt = .67f;
              shake = .73f;
              sound(S_HIT);
            }
            b.timer = rng.get(4.9f, 7.8f) - min(wave * .13f, 1.8f);
          }
        }
      }
    bots.erase(std::remove_if(bots.begin(), bots.end(), [](const Bot &b) { return b.dead; }), bots.end());
    if (bots.empty() && (mode == 3 || (isHunt() && kills < jobs[job].need))) {
      nextWave += dt;
      if (nextWave > 1.7f)
        spawn();
    }
  }
  void updateFx(float dt) {
    for (auto &c : chips) {
      c.life -= dt;
      if (c.type == 0 || c.type == 3 || c.type == 4)
        c.v.y -= dt * 21;
      c.p += c.v * dt;
      if (c.p.y < .1f && c.v.y < 0) {
        c.p.y = .1f;
        c.v.y *= -.35f;
        c.v.x *= .6f;
        c.v.z *= .6f;
      }
    }
    chips.erase(std::remove_if(chips.begin(), chips.end(), [](const Debris &a) { return a.life <= 0; }),
                chips.end());
    for (auto &s : traces)
      s.life -= dt;
    traces.erase(std::remove_if(traces.begin(), traces.end(), [](const Trace &s) { return s.life <= 0; }),
                 traces.end());
    for (int i = int(wrecks.size()) - 1; i >= 0; i--) {
      auto &g = wrecks[i];
      if (g.lag > 0) {
        g.lag -= dt;
        continue;
      }
      g.age += dt;
      g.v.y -= (g.source < 0 ? 21.5f : 16.2f) * dt;
      g.p += g.v * dt;
      g.angle += g.speed * dt;
      Basis rot = rx(g.angle * g.axis.x) * rz(g.angle * g.axis.z);
      if (g.source >= 0) {
        g.speed += .124f * dt;
        g.probeIn -= dt;
        if (!g.struck && g.age > .42f && g.probeIn <= 0) {
          g.probeIn = .057f;
          for (auto &t : island.towers) {
            if (t.number == g.source || !t.left || t.bounds().d2(g.p) > sq(g.radius + g.height + 1.6f))
              continue;
            for (V v : g.probes) {
              V p = g.p + rot * v;
              if (t.bounds().d2(p) > 3.f)
                continue;
              t.near(p - same(1.32f), p + same(1.32f), [&](int n) {
                if (g.struck || t.cell(n).d2(p) > 2.1f)
                  return;
                g.struck = true;
                events.push_back({p, .022f, limit(2.5f + g.v.len() * .13f, 3.f, 6.25f), QUAKE});
                g.v.x *= -.16f;
                g.v.z *= -.16f;
                g.speed *= -.7f;
              });
              if (g.struck)
                break;
            }
            if (g.struck)
              break;
          }
        }
      }
      float contact = g.height * .68f + .2f;
      if (g.source >= 0)
        contact += min(2.f, fabsf(sinf(g.angle)) * g.radius * .36f);
      if (g.p.y <= contact && g.age > .115f) {
        float att = limit(1.2f - (eye - g.p).len() * .016f, .15f, 1.f);
        sound(S_FALL, att);
        island.scorch({g.p.x, .22f, g.p.z}, min(6.f, 2.1f + g.height * .6f));
        shake = max(shake, att);
        if (g.source >= 0) {
          groundPulse = max(groundPulse, att * .68f);
          if (island.ruins.size() < 3400) {
            Random scatter{unsigned(g.source * 137 + g.model.size() + 3421)};
            for (int n = 0; n < min(14, 2 + (int)g.model.size() / 9); n++) {
              float angle = scatter.get(-PI, PI), rad = scatter.get(.2f, 1.f) * min(9.f, g.radius);
              V p = {g.p.x + rad * cosf(angle), scatter.get(.17f, .47f), g.p.z + rad * sinf(angle)};
              Basis spin = ry(angle) * rx(scatter.get(-.5f, .5f)) * rz(scatter.get(-.32f, .32f));
              auto &o = g.model[scatter.index(int(g.model.size()))];
              if (n % 4 == 0) {
                island.ruins.put(p, {.19f, .27f, scatter.get(1.75f, 4.33f)}, 0x3c414a, TRIM, spin);
                V q = p + spin * Z * .88f;
                island.ruins.tube(q, q + V{.37f, .71f, .46f}, .053f, 0x4f4845);
              } else
                island.ruins.put(
                    p, {scatter.get(.55f, 2.85f), scatter.get(.2f, .81f), scatter.get(.55f, 1.8f)},
                    o.color * .71f, n % 2 == 0 ? CONCRETE + ROCK : TRIM + CHAMFER, spin);
            }
            island.dirty = true;
          }
        }
        for (size_t j = 0; j < g.model.size(); j += max<size_t>(1, g.model.size() / 32)) {
          auto &b = g.model[j];
          V p = g.p + rot * (b.pos - g.pivot);
          p.y = rng.get(.3, 2);
          ember(p, b.color, 2, 13);
          V plume = (p - g.p);
          plume.y = 0;
          speck(p, plume.norm() * rng.get(1.3f, 4.2f) + randomDir() * 1.7f + Y * 3.1f, rgb(0x999393),
                rng.get(2.23f, 4.63f), rng.get(1.14f, 2.46f), 2);
        }
        if (i != (int)wrecks.size() - 1)
          g = std::move(wrecks.back());
        wrecks.pop_back();
      }
    }
  }
  void walk(float dt) {
    V forward = raydir(yaw, 0), right = side();
    V aim = forward * (-moveY) + right * moveX;
    if (aim.len2() > 1)
      aim = aim.norm();
    stepAmt = lerp(stepAmt, aim.len(), limit(dt * 11));
    lean = lerp(lean, moveX, limit(dt * 7));
    bob += dt * stepAmt * (grounded ? 12.f : 3.f);
    if (!anchored) {
      float acc = limit(dt * (grounded ? 16.f : 6.f));
      velocity.x = lerp(velocity.x, aim.x * 9.3f, acc);
      velocity.z = lerp(velocity.z, aim.z * 9.3f, acc);
    }
    if (grip && !anchored) {
      Ray h = cast(eye, look(), 76);
      if (h.solid && h.dist > 2.f) {
        anchored = true;
        anchor = h.point;
        sound(S_PULL, .63f);
      } else {
        grip = false;
        toast("Aim at a wall or roof", 0xffdd7c, 1.26f);
      }
    }
    velocity.y = max(-38.f, velocity.y - 22.f * dt);
    if (anchored) {
      V d = anchor - eye;
      velocity = lerp(velocity, d.norm() * min(32.f, d.len() * 3 + 5), limit(dt * 13));
      if (d.len() < 2.48f || !grip) {
        grip = anchored = false;
        velocity.y = max(velocity.y * .35f, 7.15f);
      }
    }
    if (thrust && boost > .001f) {
      if (grounded)
        velocity.y = 8;
      velocity.y = min(15.0f, velocity.y + dt * 52.f);
      boost = max(0.f, boost - dt * .259f);
      if (jetSound <= 0) {
        sound(S_JET, .53f);
        jetSound = .21f;
      }
      if (boost == 0)
        thrust = false;
    } else
      boost = min(1.f, boost + dt * (grounded ? .48f : .22f));
    constexpr float hh = .89f, r = .37f;
    V feet = eye - Y * 1.77f;
    grounded = false;
    for (int axis : {0, 2, 1}) {
      V a = axis == 0 ? X : axis == 1 ? Y : Z;
      float ds = dot(velocity, a) * dt;
      if (!ds)
        continue;
      V after = feet + a * ds, low = after + V{-r, .006f, -r}, high = after + V{r, hh * 2, r};
      auto resolve = [&](Hitbox h) {
        V d = h.p - h.half, e = h.p + h.half;
        if (high.x <= d.x || low.x >= e.x || high.z <= d.z || low.z >= e.z || high.y <= d.y || low.y >= e.y)
          return;
        float adj = ds > 0 ? dot(d - high, a) : dot(e - low, a);
        if (fabsf(adj) > fabsf(ds) + .06f)
          return;
        after += a * adj;
        low += a * adj;
        high += a * adj;
        if (axis == 1 && ds < 0)
          grounded = true;
        velocity -= a * dot(velocity, a);
      };
      for (auto &t : island.towers)
        if (t.left && t.bounds().d2(after) < 6) {
          t.near(low, high, [&](int n) { resolve(t.cell(n)); });
          if (t.has(t.core()))
            resolve({t.beacon() - Y * .35f, {1.54f, 2.4f, 1.54f}});
        }
      for (auto &q : island.props)
        if (q.live)
          resolve(q.shape);
      feet = after;
    }
    feet.x = limit(feet.x, -78.4f, 78.4f);
    feet.z = limit(feet.z, -78.4f, 78.4f);
    if (feet.y <= .16f) {
      feet.y = .16f;
      velocity.y = 0;
      grounded = true;
    }
    if (feet.y >= 78.f) {
      feet.y = 78.f;
      velocity.y = min(0.f, velocity.y);
    }
    eye = feet + Y * 1.77f;
  }
  void tick(float dt) {
    if (clearTime > 0) {
      clearTime -= dt;
      fade(info.left, dt);
      fade(recoil, dt * 5);
      fade(shake, dt * 2.8f);
      fade(flashPower, dt * 5);
      fade(hitTime, dt);
      updateShots(dt);
      updateFx(dt);
      if (clearTime <= 0)
        finish(true);
      return;
    }
    elapsed += dt;
    fade(magnetLock, dt);
    fade(ringDelay, dt);
    fade(groundPulse, dt * 1.5f);
    trains();
    fade(info.left, dt);
    fade(chain, dt);
    fade(pulse, dt);
    fade(hurt, dt);
    fade(hitTime, dt);
    fade(cool, dt);
    fade(jetSound, dt);
    fade(recoil, dt * 5.8f);
    fade(shake, dt * 2.75f);
    fade(flashPower, dt * 5.4f);
    fade(drop, dt * 4.7f);
    walk(dt);
    gravityTool(dt);
    if ((held || quick) && cool <= 0)
      trigger();
    updateShots(dt);
    updateFx(dt);
    updateBots(dt);
    if (health <= 0) {
      finish(false);
      return;
    }
    if (mode == 1 && progress() >= jobs[job].need) {
      clearTime = 1.65f;
      resetInput();
      toast("TARGET REACHED", 0xdfff50, 1.65f);
      return;
    }
    if (timed()) {
      clock -= dt;
      if (clock <= 0) {
        clock = 0;
        finish(mode == 2 || mode == 4);
      }
    }
  }
  void advance(float dt) {
    dt = limit(dt, .0001f, .075f);
    if (screen == PLAY && slow && mode == 0)
      dt *= .25f;
    time += dt;
    if (screen == PLAY) {
      int n = int(ceilf(dt * 120.f));
      for (int i = 0; i < n && screen == PLAY; i++)
        tick(dt / n);
      island.rebuild();
    }
  }
  void pickTool(int n) {
    tool = n;
    cool = min(cool, .19f);
    drop = 1;
    sound(S_CLICK);
    toast(string(toolName[tool]) + "   /   " + toolDesc[tool], 0xffffff, 1.36f);
  }
  void present();
  void gunModel();
  void input(int action, int id, float x, float y);
  void menu(float x, float y);
  void back();
};
