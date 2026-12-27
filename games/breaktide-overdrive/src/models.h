#pragma once
#include "game.h"
void Game::gunModel() {
  auto &b = weapon;
  float kick = recoil * recoil;
  V origin = {.253f + .017f * sinf(bob * .5f) * stepAmt,
              -.251f - .19f * drop + .008f * sinf(bob) * stepAmt + .004f * sinf(time * 3) + kick * .012f,
              -.625f + kick * .074f};
  Basis m = ry(.16f) * rx(.09f + kick * .12f + drop * -.28f) * rz(-.046f - lean * .09f);
  const u32 accent = toolCol[tool], dark = 0x142132, carbon = 0x27374a, steel = 0x536677, ivory = 0xf2ead3,
            light = 0xcdf947;
  auto part = [&](float x, float y, float z, float w, float h, float d, u32 c, int type = SKIN,
                  Basis o = {}) {
    if (type == SKIN || type == TRIM || type == Fabric || type == METAL)
      type += CHAMFER;
    b.put(origin + m * V{x, y, z}, {w, h, d}, c, type, m * o);
  };
  auto ring = [&](float z, float r, float len, u32 c, int type = SKIN) {
    part(0, 0, z, r * 2, len, r * 2, c, type + ROUND, rx(PI * .5f));
  };
  auto screw = [&](float x, float y, float z, float r) {
    part(x, y, z, r, .005, r, 0x151822, METAL + ROUND, rz(PI * .5f));
    part(x - .0031f, y, z, r * .63f, .003, r * .63f, 0x98a2a7, METAL + ROUND, rz(PI * .5f));
    part(x - .0048f, y, z, .0012, r * .15f, r * .48f, dark, PAINT, rx(.45f));
  };
  // A pressure housing slides inside an armoured yoke.
  part(.009, -.039, .052, .163, .127, .396, dark, Fabric);
  ring(-.034, .101, .308, carbon);
  ring(-.005, .103, .028, ivory);
  ring(.119, .106, .083, accent);
  ring(.174, .099, .049, dark);
  ring(.193, .093, .036, steel);
  ring(.213, .087, .031, carbon);
  ring(.231, .071, .012, dark, Fabric);
  ring(.238, .051, .01, 0x3e5564, METAL);
  ring(.245, .042, .01, 0x172030);
  ring(.252, .036, .008, accent);
  ring(.259, .033, .008, dark);
  for (int i = 0; i < 12; i++) {
    float a = i * PI / 6;
    part(.095f * cosf(a), .095f * sinf(a), .165f, .023, .031, .133, carbon, TRIM, rz(a));
    part(.108f * cosf(a), .108f * sinf(a), .155f, .006, .013, .079, steel, TRIM, rz(a));
  }
  part(-.085, .003, -.005, .052, .132, .224, accent);
  part(-.102, .014, -.015, .028, .066, .210, ivory);
  part(-.117, .014, -.01, .004, .044, .176, 0xffffff, SIGN + 10);
  for (float z : {-.093f, .064f})
    for (float y : {-.038f, .056f})
      screw(-.111, y, z, .012);
  part(-.098, -.046, -.021, .04, .039, .23, dark);
  part(-.119, -.045, -.018, .005, .023, .175, 0x070f12, TRIM);
  for (int j = 0; j < 7; j++) {
    bool lit = cool / delay[tool] < (j + 1.f) / 7;
    part(-.123, -.045, .052 - j * .024, .004, .014, .016, lit ? light : 0x314f52, lit ? LAMP : PAINT,
         rx(-.26));
  }
  // Hinged breech with machined guides and fibre optic sights.
  part(-.013, .091, -.017, .134, .036, .249, carbon);
  for (int j = 0; j < 10; j++)
    part(-.018, .109, .098 - j * .024, .103, .011, .013, j % 3 == 0 ? steel : 0x354353, TRIM);
  part(-.018, .114, -.025, .107, .027, .109, dark);
  for (float i : {-1.f, 1.f}) {
    float x = i * .043f - .018f;
    part(x, .144, -.03, .016, .061, .054, carbon);
    part(x, .146, .001, .012, .029, .006, accent, LAMP);
    part(x, .171, -.03, .019, .043, .049, dark, TRIM, rz(i * .65f));
  }
  part(-.018, .187, -.03, .069, .014, .051, carbon);
  part(-.018, .127, -.03, .009, .021, .009, light, LAMP);
  part(-.083, .084, -.047, .017, .018, .193, 0xe1c380, METAL + ROUND, rx(PI * .5f));
  for (int j = 0; j < 4; j++)
    part(-.082, .084, -.024 - j * .017, .026, .009, .026, dark, TRIM + ROUND, rx(PI * .5f));
  // Different silhouettes correspond to different charge systems.
  if (tool == RAIL || tool == STORM) {
    part(0, 0, -.25, .12, .12, .29, dark);
    for (int i : {-1, 1}) {
      part(.051 * i, 0, -.39, .049, .112, .44, ivory);
      part(.052 * i, .057, -.415, .03, .008, .335, accent, LAMP);
      part(.051 * i, 0, -.579, .058, .131, .08, carbon);
    }
    part(0, .009, -.4, .044, .047, .37, accent, LAMP);
    for (int j = 0; j < 6; j++)
      part(-.073, 0, -.16 - .036 * j, .027, .157, .019, steel);
  } else if (tool == SCATTER) {
    ring(-.22, .127, .16, carbon);
    ring(-.18, .131, .05, accent);
    for (int k = 0; k < 5; k++) {
      float a = TAU * k * .2 + cool * 1.25;
      float x = .067f * cosf(a), y = .067f * sinf(a);
      part(x, y, -.366, .074, .29, .074, steel, SKIN + ROUND, rx(PI / 2));
      part(x, y, -.454, .078, .044, .078, accent, SKIN + ROUND, rx(PI / 2));
      part(x, y, -.504, .078, .044, .078, dark, SKIN + ROUND, rx(PI / 2));
    }
  } else if (tool == PULSE) {
    ring(-.18, .1, .12, steel);
    for (int j = 0; j < 2; j++)
      part(0, 0, -.345, .135, .135, .135, accent, LAMP, rx(time * 3) * rz(time * 2.8f + j));
    for (int j = 0; j < 4; j++) {
      float a = j * PI * .5f + time * .86f;
      Basis rot = rz(a);
      part(.112 * cosf(a), .112 * sinf(a), -.31, .064, .052, .26, dark, SKIN, rot);
      part(.112 * cosf(a), .112 * sinf(a), -.418, .066, .062, .06, accent, LAMP, rot);
    }
  } else {
    ring(-.236, .094, .228, carbon);
    ring(-.161, .108, .037, dark);
    ring(-.209, .109, .036, steel);
    ring(-.29, .101, .089, accent);
    ring(-.341, .108, .026, ivory);
    float r = tool == QUAKE ? .129f : .092f;
    ring(-.435, r, .17, dark);
    ring(-.453, r * 1.1, .064, steel);
    ring(-.497, r * 1.09, .019, accent, LAMP);
    ring(-.52, r * 1.14, .035, carbon);
    for (int j = 0; j < 12; j++) {
      float a = TAU * j / 12.f;
      part(.101 * cosf(a), .101 * sinf(a), -.258, .014, .028, .067, dark, TRIM, rz(a));
      part(.108 * cosf(a), .108 * sinf(a), -.258, .004, .016, .041, steel, TRIM, rz(a));
      part(r * cosf(a), r * sinf(a), -.397, .012, .033, .069, carbon, TRIM, rz(a));
    }
    for (int j = 0; j < 5; j++)
      ring(-.35 - j * .013, r + .004, .006, steel);
    if (tool == QUAKE) {
      for (int j = 0; j < 6; j++) {
        float a = j * PI / 3 + cool * .82f;
        part(.145 * cosf(a), .145 * sinf(a), -.478, .043, .093, .176, ivory, SKIN, rz(a));
        part(.163 * cosf(a), .163 * sinf(a), -.478, .018, .018, .132, accent, LAMP, rz(a));
      }
    }
    part(0, .117, -.465, .016, .048, .033, carbon);
    part(0, .14, -.465, .012, .012, .029, light, LAMP);
  }
  if (magnet.live()) {
    V at = {-.287f, -.251f, -.603f};
    Basis rot = ry(-.34f) * rx(.44f) * rz(-.16f);
    auto wrist = [&](V p, V s, u32 c, int material = SKIN + CHAMFER, Basis r = {}) {
      b.put(at + rot * p, s, c, material, rot * r);
    };
    auto band = [&](float z, float d, float height, u32 c, int mat) {
      wrist({0, 0, z}, {d, height, d}, c, mat + ROUND, rx(PI / 2));
    };
    band(.163f, .14f, .31f, 0x23354a, Fabric);
    band(.091f, .161f, .09f, 0xb7c6c5, SKIN);
    band(.111f, .164f, .026f, 0xdb561b, SKIN);
    band(.044f, .166f, .033f, 0x1b2333, METAL);
    band(.023f, .167f, .014f, 0x57fff7, LAMP);
    band(.003f, .163f, .039f, 0x364353, SKIN);
    wrist({0, .013f, -.057f}, {.153f, .095f, .109f}, 0x1e293a, Fabric + CHAMFER);
    wrist({0, .058f, -.036f}, {.113f, .043f, .109f}, 0x44607a);
    wrist({0, .08f, -.041f}, {.09f, .025f, .09f}, 0x0f1a2b, SKIN + ROUND);
    wrist({0, .096f, -.041f}, {.079f, .012f, .079f}, 0x11c7e6, LAMP + ROUND);
    wrist({0, .104f, -.041f}, {.062f, .009f, .062f}, 0x213446, TRIM + ROUND);
    wrist({0, .11f, -.041f}, {.036f, .017f, .036f}, 0xb8fff2, LAMP + ROUND);
    for (int i = 0; i < 4; i++) {
      float u = i - 1.5f;
      float x = .034f * u, z = -.117f + .011f * fabsf(u);
      wrist({x, .021f, z}, {.031f, .052f, .068f}, carbon, TRIM + CHAMFER, ry(-u * .137f) * rx(.22f));
      wrist({x, .047f, z}, {.027f, .021f, .043f}, 0xc2c4b6);
      wrist({x + .009f * u, .046f, z - .045f}, {.029f, .034f, .055f}, 0x2a3845, TRIM + CHAMFER,
            ry(-u * .151f) * rx(.69f));
      wrist({x + .014f * u, .065f, z - .061f}, {.025f, .015f, .022f}, 0x61eded, LAMP);
    }
    wrist({.081f, .018f, -.059f}, {.042f, .052f, .097f}, 0x253647, TRIM + CHAMFER, ry(-.66f) * rx(.34f));
    wrist({.111f, .047f, -.098f}, {.04f, .049f, .057f}, 0x778d97, TRIM + CHAMFER, ry(-.11f) * rx(.68f));
  } else {
    // Forearm and glove on the forward grip.
    part(-.066, -.134, -.205, .107, .114, .16, 0x172333, Fabric);
    part(-.113, -.102, -.207, .079, .127, .163, 0x313b45, Fabric, rz(-.28));
    for (int k = 0; k < 4; k++) {
      float z = -.266 + k * .037, y = -.038f - .006f * abs(2 - k);
      part(-.143, y, z, .051, .081, .037, 0x192536, Fabric, rz(-.43f));
      part(-.124, y + .029, z, .063, .041, .035, 0x363e4b, Fabric, rz(-.48f));
      part(-.163, y - .009, z, .026, .041, .033, 0x56616a, TRIM, rz(-.39f));
      part(-.175, y - .012, z, .008, .016, .019, 0x171d24, TRIM, rz(-.32f));
    }
    Basis arm = rz(-.61f) * rx(-.38f);
    part(-.193, -.229, -.133, .153, .224, .166, 0x283243, Fabric + ROUND, arm);
    part(-.173, -.157, -.158, .162, .055, .176, ivory, SKIN + ROUND, arm);
    part(-.184, -.181, -.151, .165, .018, .176, accent, SKIN + ROUND, arm);
    for (int k = 0; k < 3; k++)
      part(-.201 - k * .01, -.208 - k * .014, -.138 + k * .006, .163, .009, .168, carbon, TRIM + ROUND,
           arm);
  }
  if (kick > .3f && tool != STORM) {
    for (int k = 0; k < 4; k++)
      part(.05f * cosf(PI * .5 * k), .05f * sinf(PI * .5 * k), -.617, .04f * kick, .066f * kick,
           .25f * kick, toolCol[tool], LAMP, rz(k + time * 2));
  }
}
void Game::present() {
  motion.clear();
  weapon.clear();
  bool flyover =
      (screen == HOME || screen == SELECT || ((screen == SETTING || screen == GUIDE) && previous == HOME));
  float tm = flyover ? time : elapsed;
  float aspect = W / H;
  if (flyover) {
    float a = .53f + .13f * sinf(time * .143f);
    V p = {sinf(a) * 117, 47 + 4 * sinf(time * .21f), cosf(a) * 117};
    cam.set(p, V{-28, 16, -2} - p, aspect, limit(.945f / aspect, .405f, .62f));
  } else {
    float s = save.shake ? shake : 0;
    V dir = raydir(yaw + s * .013f * sinf(tm * 69), pitch + s * .015f * cosf(tm * 83) + recoil * .013f);
    cam.set(eye + Y * (.036f * stepAmt * sinf(bob)), dir, aspect,
            .625f + velocity.len() * .0017f + recoil * .01f + (save.shake ? groundPulse * .018f : 0.f),
            -lean * .024f + s * .011f * sinf(tm * 53));
    if (screen == PLAY || screen == ARSENAL || screen == PAUSE)
      gunModel();
  }
  Batch &b = motion;
  for (auto &q : island.props)
    if (q.live && q.type == SKYTRAM) {
      V at = q.shape.p;
      if (flyover)
        at.x = Island::carX(tm, q.index);
      for (auto &o : q.model)
        b.add(o, at, {});
    }
  auto fx = [&](V at, int type, V tint, float size, float angle, float alpha, int index) {
    if (size < .001f || alpha < .004f || dot(at - cam.pos, cam.f) < .12f)
      return;
    b.push_back({at, float(type), {size, 0, 0}, {angle, 0, 0}, {alpha, float(index), 0}, tint});
  };
  if (save.rain) {
    V center = cam.pos + cam.f * 8.4f;
    auto wrap = [](float v, float size) { return v - floorf(v / size + .5f) * size; };
    Random weather{86377};
    for (int j = 0; j < (save.quality == 1 ? 825 : 1550); j++) {
      float fall = tm * (17.f + weather.get(0, 4.f));
      V q = V{weather.get(0, 32) + .166f * fall, weather.get(0, 28) - fall,
              weather.get(0, 32) - fall * .058f} -
            center;
      V p = center + V{wrap(q.x, 32), wrap(q.y, 28), wrap(q.z, 32)};
      float z = dot(p - cam.pos, cam.f);
      if (z < 1.35f || p.y < .23f || z > 25.f ||
          fabsf(dot(p - cam.pos, cam.r)) > cam.tanF * cam.aspect * z + .5f ||
          fabsf(dot(p - cam.pos, cam.u)) > z * cam.tanF + .5f)
        continue;
      float alpha = limit((z - 1.35f) * .38f) * limit((25.f - z) * .087f) * .6f;
      b.push_back({p, 56.f, {.46f + .022f * (j % 7), z * .0038f, 0}, {}, {alpha, 0, 0}, rgb(0xc6e5ff)});
    }
  }
  if (!flyover && flashPower > 0)
    fx(flash, FLARE, rgb(0xff8331), 20.f, 0, flashPower * 1.15f, 1);
  auto lifted = [&](const Load &o, bool held) {
    Basis rot = ry(o.turned) * rz(o.roll) * rx(held ? .058f : -o.roll * .51f);
    V display = o.pos + o.releaseDelta * sq(limit(1.f - o.age / .13f));
    for (auto &box : o.model)
      b.add(box, display, rot, o.pivot);
    if (held) {
      V source = eye + cam.f * .9f - cam.r * .409f - cam.u * .249f;
      for (float i : {-1.f, 1.f}) {
        V last = source;
        for (int k = 1; k <= 12; k++) {
          float q = k / 12.f;
          V pt = lerp(source, o.pos, q) + cam.r * (i * (.068f + q * .75f) * sinf(q * PI)) +
                 cam.u * (.147f * sinf(PI * q) * sinf(tm * 6.f + q * 7.f + i * 1.3f));
          b.beam(last, pt, .008f + .029f * q, 0x3dfbea, LAMP);
          last = pt;
        }
        float a = fmodf(tm * .67f + i * .19f + 1.f, 1.f);
        fx(lerp(source, o.pos, a), FLARE, rgb(0x55eaff), .19f + a * .76f, 0, .94f, 1);
      }
      for (int j = 0; j < 14; j++) {
        float a = j * TAU / 14 + elapsed * 2.1f;
        V at = o.pos + V{cosf(a) * 2.73f, sinf(a * 3.f + elapsed) * .67f, sinf(a) * 2.73f};
        b.beam(at, at + Y * .094f, .031f, 0x51ffe7, LAMP);
      }
    } else {
      fx(display - o.vel.norm() * 1.26f, GLOW, rgb(0x68ffee), 4.1f, 0, .9f, 0);
      for (float s : {-1.f, 1.f}) {
        V pt = display + cam.r * (s * o.radius);
        b.beam(pt, pt - o.vel * .068f, .038f, 0x5afff0, LAMP);
      }
    }
  };
  if (magnet.live())
    lifted(magnet, true);
  for (auto &o : throws)
    lifted(o, false);
  if (!flyover && mode == 4 && ringDelay <= 0) {
    V p = ringCenter();
    Basis ring = orient(eye - p);
    float radius = ringRadius();
    auto spoke = [&](float a) { return ring.x * cosf(a) + ring.y * sinf(a); };
    for (int j = 0; j < 48; j++) {
      float a = j * TAU / 48 + elapsed * .56f;
      V x = spoke(a), y = spoke(a + TAU / 48);
      b.beam(p + x * radius, p + y * radius, .106f, 0x84ffc8, LAMP);
      if (j % 4 != 0)
        b.beam(p + x * (radius + .26f), p + y * (radius + .26f), .17f, 0x1c3748, TRIM);
      if (j % 6 == 0) {
        b.beam(p + x * (radius + .18f), p + x * (radius + .53f), .129f, 0xffdb4e, LAMP);
        fx(p + x * radius, GLOW, rgb(0x76fce5), 2.41f, 0, .73f, 1);
      }
    }
  }
  for (auto &c : chips) {
    float dist = (cam.pos - c.p).len();
    if (dist < .54f)
      continue;
    float size = min(c.size, (dist - .54f) * (c.type == 2 ? .157f : .123f));
    float s = size * limit(c.life * 2.8f), a = (c.total - c.life) * c.spin;
    float life = c.life / c.total;
    int variant = int(fabsf(c.spin) * 11.3f) % 8;
    if (c.type == 0) {
      b.put(c.p, {s * 1.65f, s, s * .75f}, c.col, c.spin < 0 ? CONCRETE + ROCK : TRIM,
            rz(a) * rx(a * 1.4f));
    } else if (c.type == 4) {
      b.put(c.p, {s * 1.66f, s * .093f, s * .98f}, c.col, 48 + ROCK, rz(a) * ry(a * 1.61f) * rx(a * .73f));
    } else if (c.type == 1) {
      fx(c.p, FIREBALL, c.col, size * (2.78f - .87f * life), a * .33f, life, variant);
      if (variant % 2 == 0)
        fx(c.p, GLOW, c.col, size * 5.6f, 0, life * .72f, variant);
    } else if (c.type == 2) {
      fx(c.p, PUFF, c.col * 1.24f, size * (.82f + 1.03f * (1. - life)), a * .123f, life, variant);
    }
    if (c.type == 3)
      b.beam(c.p, c.p - c.v * .034f, c.size * limit(c.life * 4), c.col, LAMP);
  }
  for (auto &f : wrecks) {
    Basis rot = rx(f.angle * f.axis.x) * rz(f.angle * f.axis.z);
    for (auto &o : f.model)
      b.add(o, f.p, rot, f.pivot);
  }
  for (auto &s : shots) {
    V d = s.vel.norm();
    // Keep the impact ray centered. Visually converge the muzzle and projectile
    // farther downrange so the exhaust never crosses the near plane.
    float dist = (s.p - cam.pos).len();
    if (dist < 1.35f)
      continue;
    float k = limit((dist - 1.1f) * .21f, .082f, 1.f);
    V head = s.p + (cam.r * .18f - cam.u * .20f) * limit(1.f - dist * .095f);
    b.tube(head - d * (.9f * k), head, .232f * k, 0x2d3640);
    fx(head - d * k, FLARE, rgb(toolCol[s.tool]), 1.74f * k, 0, 1.21f, 3);
    b.beam(head - d * (.69f * k), head - d * (1.26f * k), .22f * k, toolCol[s.tool], LAMP);
    b.beam(head - d * (1.26f * k), head - d * (1.9f * k), .131f * k, 0xffed9b, LAMP);
  }
  for (auto &t : traces)
    b.beam(t.a, t.b, t.radius * sqrtf(t.life / t.duration), t.color, LAMP);
  for (auto &e : events)
    if (e.effect == PULSE || e.effect == STORM) {
      float r = e.effect == PULSE ? 4.f * e.time : 2.f + e.time;
      V last = e.p + X * r;
      for (int i = 1; i <= 20; i++) {
        float a = TAU * i / 20;
        V p = e.p + V{r * cosf(a), .24f + r * .43f * sinf(a + time * 7), r * sinf(a)};
        b.beam(p, last, .11f, toolCol[e.effect], LAMP);
        last = p;
      }
      if (e.effect == STORM)
        b.beam(e.p, e.p + Y * 58, .065f, 0xe2ff79, LAMP);
      else
        b.put(e.p, same(.89f), 0xbd78ff, LAMP, rx(tm * 8) * rz(tm * 12));
    }
  if (anchored)
    b.beam(eye - side() * .46f - Y * .36f + look() * .35f, anchor, .06f, 0x90ffe8, LAMP);
  for (auto &d : bots)
    if (!d.dead) {
      V p = d.p;
      V to = eye - p;
      Basis m = ry(atan2f(to.x, to.z)) * rz(.12f * sinf(tm * 5 + d.phase));
      u32 danger = d.timer < 1.15f ? 0xff3716 : 0xff9c32;
      auto q = [&](float x, float y, float z) { return p + m * V{x, y, z}; };
      // Twin turbine sentries bank and track the player independently.
      auto bot = [&](V local, V size, u32 color, int mat = TRIM + CHAMFER, Basis o = {}) {
        b.put(p + m * local, size, color, mat, m * o);
      };
      const u32 casing = 0x272e3d, warm = 0xf25a1f, alloy = 0x647789;
      bot({0, 0, -.1f}, {1.54f, .8f, 1.12f}, casing);
      bot({0, .36f, -.18f}, {1.36f, .38f, 1.02f}, warm);
      bot({0, -.36f, -.08f}, {1.18f, .18f, 1.f}, alloy);
      bot({0, 0, .422f}, {.96f, .56f, .31f}, 0x151a25);
      Basis axis = rx(PI * .5f);
      bot({0, .006f, .582f}, {.70f, .16f, .70f}, alloy, METAL + ROUND, axis);
      bot({0, .006f, .686f}, {.60f, .116f, .60f}, casing, TRIM + ROUND, axis);
      bot({0, .006f, .748f}, {.462f, .081f, .462f}, danger, LAMP + ROUND, axis);
      bot({0, .006f, .788f}, {.301f, .027f, .301f}, 0xfff3ce, LAMP + ROUND, axis);
      fx(q(0, .006f, .81f), FLARE, rgb(danger), 2.18f, 0, d.timer < 1.15f ? 1.45f : .84f, 2);
      for (float i : {-1.f, 1.f}) {
        bot({i * .664f, .051f, .48f}, {.23f, .63f, .21f}, warm, TRIM + CHAMFER, rz(-i * .23f));
        bot({i * .66f, .07f, .594f}, {.086f, .326f, .047f}, danger, LAMP, rz(-i * .23f));
        bot({i * .79f, -.148f, -.03f}, {.51f, .34f, .56f}, alloy);
        float x = 1.17f * i;
        bot({x, .0f, 0}, {.87f, .67f, .87f}, warm, SKIN + ROUND);
        bot({x, .26f, 0}, {.91f, .184f, .91f}, casing, METAL + ROUND);
        bot({x, .34f, 0}, {.54f, .17f, .54f}, alloy, METAL + ROUND);
        bot({x, .47f, 0}, {.25f, .26f, .25f}, casing, TRIM + ROUND);
        bot({x, -.32f, 0}, {.754f, .191f, .754f}, casing, METAL + ROUND);
        bot({x, -.426f, 0}, {.586f, .077f, .586f}, 0x25e5ff, LAMP + ROUND);
        bot({x, -.491f, 0}, {.408f, .132f, .408f}, 0x97ffff, LAMP + ROUND);
        for (int j = 0; j < 2; j++)
          bot({x, .53f, 0}, {1.47f, .049f, .13f}, 0x2b4053, TRIM + CHAMFER, ry(tm * i * 41.f + j * 1.57f));
        fx(q(x, -.559f, 0), GLOW, rgb(0x2ffaff), 1.75f, 0, .83f, 1);
        b.tube(q(.48f * i, .45f, -.37f), q(.67f * i, .87f, -.62f), .067f, casing);
        bot({.67f * i, .87f, -.62f}, {.09f, .096f, .09f}, danger, LAMP);
      }
      if (hostile() && d.timer < 1.15f)
        b.beam(d.p, d.lock, .037f, 0xff3215, LAMP);
    }
  // Small gull flocks moving on independent beats above the port.
  for (int i = 0; i < 9; i++) {
    V p{fmodf(53 + tm * 4 + i * 3, 174) - 87, 32.f + float(i % 3) * 2, 3.f - i * 3};
    float h = .54f * sinf(tm * 4.3f + i * 3);
    for (float k : {-1.f, 1.f})
      b.beam(p, p + V{-.28f, h, k * .92f}, .095f, 0x303d52);
  }
}
