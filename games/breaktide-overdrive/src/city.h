#pragma once
#include "base.h"
constexpr float CELL = 3.2f, FLOOR = 3.05f, PAD = .18f;
constexpr V brickSize = {CELL, FLOOR, CELL};
struct Tower {
  int nx, nz, ny, style, number, skin;
  V base, color, accent;
  vector<uint8_t> live;
  bool down = false;
  int left = 0;
  int area() const { return nx * nz; }
  int layer(int n) const { return n / area(); }
  V span() const { return brickSize * V{float(nx), float(ny), float(nz)}; }
  Hitbox bounds() const { return {base + span() * .5f, span() * .5f}; }
  V center(int n) const {
    return base + V{(n % nx + .5f) * CELL, (layer(n) + .5f) * FLOOR, (n / nx % nz + .5f) * CELL};
  }
  Hitbox cell(int n) const { return {center(n), brickSize * .5f}; }
  int at(int x, int y, int z) const {
    return x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? -1 : y * area() + z * nx + x;
  }
  bool has(int i) const { return i >= 0 && i < (int)live.size() && live[i]; }
  bool surface(int n) const {
    return n % nx == 0 || n % nx == nx - 1 || n / nx % nz == 0 || n / nx % nz == nz - 1 || !has(n - 1) ||
           !has(n + 1) || !has(n + nx) || !has(n - nx) || !has(n + area()) || !has(n - area());
  }
  template <class Func> void near(V lo, V hi, Func fn) const {
    lo -= base;
    hi -= base;
    int ax = max(0, int(floorf(lo.x / CELL))), bx = min(nx - 1, int(floorf(hi.x / CELL)));
    int ay = max(0, int(floorf(lo.y / FLOOR))), by = min(ny - 1, int(floorf(hi.y / FLOOR)));
    int az = max(0, int(floorf(lo.z / CELL))), bz = min(nz - 1, int(floorf(hi.z / CELL)));
    for (int j = ay; j <= by; j++)
      for (int k = az; k <= bz; k++)
        for (int i = ax; i <= bx; i++) {
          int n = at(i, j, k);
          if (live[n])
            fn(n);
        }
  }
  void block(Batch &b, int n, bool detail = true) const {
    V p = center(n);
    int x = n % nx, y = layer(n), z = n / nx % nz;
    bool out = x == 0 || x == nx - 1 || z == 0 || z == nz - 1;
    int m = out ? skin : CONCRETE;
    V c = out ? color : rgb(0x8996a4);
    if (out && !y) {
      m = BAY;
      c = c * .78f;
    }
    if (out && style == 3 && y % 3 == 1) {
      m = CLAD;
      c = accent;
    }
    if (out && style == 1 && ((x + 2) % 3 == 0) && (z == 0 || z == nz - 1) && y) {
      m = CLAD;
      c = accent;
    }
    b.put(p, brickSize, c, m);
    if (!detail)
      return;
    bool top = y == ny - 1;
    // Extruded spandrels, recessed arcades and façade equipment follow their host cells.
    if (out) {
      auto frontage = [&](V dir) {
        Basis m{cross(Y, dir), Y, dir};
        V q = p + dir * 1.6f;
        auto fit = [&](float i, float j, float k, V size, V shade, int mat = TRIM) {
          b.put(q + m * V{i, j, k}, size, shade, mat, m);
        };
        bool main = dir.z == 1 || dir.x == 1;
        int step = dir.z == 0 ? z : x, wide = dir.z == 0 ? nz : nx;
        V coal = rgb(0x243039), alum = rgb(0x8a968e);
        if (y == 0) {
          fit(-1.50f, 0, .11f, {.24f, 3.05f, .39f}, color * .66f, CONCRETE);
          fit(0, 1.1f, .38f, {3.2f, .21f, 1.02f}, coal);
          fit(0, 1.08f, .9f, {3.2f, .14f, .08f}, accent, LAMP);
          if (step == wide / 2) {
            fit(0, -.16f, .065f, {2.84f, 2.55f, .095f}, rgb(0x1e414c), MIRROR);
            for (float f : {-1.31f, 0.f, 1.31f})
              fit(f, -.21f, .132f, {.069f, 2.6f, .075f}, alum, METAL);
            for (float f : {-.19f, .19f})
              fit(f, -.26f, .198f, {.038f, .72f, .04f}, color);
            fit(0, -1.445f, .36f, {3.2f, .14f, .61f}, coal, CONCRETE);
          }
        } else if (style == 0 || style == 1) {
          fit(-1.52f, 0, .055f, {style == 1 ? .264f : .132f, FLOOR, .245f}, color * .8f);
          if (style == 0 && y > 1 && y % 3 == 0) {
            fit(0, -1.34f, .283f, {3.2f, .17f, .68f}, accent);
            fit(0, -.57f, .59f, {3.2f, .072f, .082f}, coal);
            fit(-1.46f, -.98f, .59f, {.068f, .81f, .068f}, coal);
          }
        } else if (style == 2) {
          fit(0, 1.33f, .035f, {3.2f, .074f, .32f}, coal);
        } else if (style == 3 && step % 2 == 0 && y % 2 == 1) {
          V end = q + m * V{1.38f, 1.45f, .25f};
          b.beam(q + m * V{-1.38f, -1.45f, .25f}, end, .21f, alum);
        }
        if (y == 1 && step == wide / 2 && main) {
          int label = number == 9 ? 0 : (number + style * 2) % 8;
          float dx = wide % 2 == 0 ? -.91f : 0.f;
          if (dir.x < 0 || dir.z > 0)
            dx = -dx;
          if (dir.z == 1)
            dx = -fabsf(dx);
          fit(dx, -.63f, .33f, {6.25f, 1.62f, .44f}, coal);
          fit(dx, -.63f, .58f, {6.f, 1.47f, .067f}, same(1), SIGN + label);
        }
        if (top) {
          fit(0, 1.615f, .13f, {3.2f, .28f, .74f}, coal);
          fit(0, 1.62f, .525f, {3.2f, .069f, .08f}, accent, LAMP);
          if (step == wide / 2 && main && ((number % 3 == 1) || number == 9)) {
            int label = number == 9 ? 8 : (number * 3 + style) % 8;
            fit(0, 2.83f, .125f, {8.1f, 2.12f, .27f}, coal);
            fit(0, 2.83f, .289f, {7.92f, 1.97f, .074f}, same(1), SIGN + label);
          }
        }
        if (y > 0 && !top && ((step * 77 + y * 23 + number) % 13 == 0)) {
          fit(.75f, -.76f, .267f, {1.19f, .67f, .48f}, rgb(0xa9adb1));
          fit(.75f, -.76f, .516f, {1.07f, .54f, .05f}, alum, VENT);
          fit(1.4f, -.45f, .19f, {.067f, 1.25f, .11f}, coal);
        }
      };
      if (z == nz - 1)
        frontage(Z);
      if (z == 0)
        frontage(-Z);
      if (x == nx - 1)
        frontage(X);
      if (x == 0)
        frontage(-X);
    }
    if (out && ((style == 0 && y % 2 == 0) || top || !y || style == 2)) {
      V rail = top || !y || (style == 2 && y % 4 == 0) ? accent : color * 1.06f;
      b.put(p + Y * (FLOOR * .5f - .11f), {CELL + .36f, .24f, CELL + .36f}, rail, TRIM);
    }
    if ((x == 0 || x == nx - 1) && (z == 0 || z == nz - 1)) {
      V d{(x ? 1.f : -1.f) * 1.50f, 0, (z ? 1.f : -1.f) * 1.50f};
      b.put(p + d, {.48f, FLOOR, .48f}, style == 2 ? accent : color * 1.1f, TRIM);
      if (style == 0 || style == 3)
        b.put(p + d * 1.17f, {.115f, FLOOR, .115f}, accent * 1.35f, LAMP);
    }
    if (top && x == nx / 2 && z == nz / 2) {
      p += Y * (FLOOR / 2);
      b.put(p + Y * .68f, {4.8f, 1.35f, 4.8f}, 0x485265, METAL);
      b.put(p + Y * 1.42f, {5.1f, .2f, 5.1f}, color);
      b.put(p + Y * 2.7f, {2.25f, 2.4f, 2.25f}, 0xff6b1b, ROUND + CORE);
      for (int j = 0; j < 6; j++) {
        V d = {sinf(j * TAU / 6), 0, cosf(j * TAU / 6)};
        b.tube(p + Y * 1.52f + d * 1.13f, p + Y * 4.1f + d * 1.13f, .156f, 0x303d4a, METAL);
      }
      for (float h : {1.8f, 3.635f})
        b.put(p + Y * h, {2.48f, .16f, 2.48f}, 0x383e44, ROUND + METAL);
      b.put(p + V{0, 2.73f, 1.18f}, {1.76f, .44f, .061f}, 0xffffff, SIGN + 9);
      b.put(p + Y * 4.f, {2.7f, .28f, 2.7f}, 0x293745, ROUND + TRIM);
      b.put(p + Y * 4.23f, {2.4f, .18f, 2.4f}, 0xffc737, ROUND + LAMP);
      if (style == 1 || style == 2) {
        b.put(p + Y * 6.9f, {.19f, 5, .19f}, 0x38495d);
        b.put(p + Y * 9.5f, same(.38f), 0xff512b, LAMP);
        b.put(p + Y * 7.3f, {1.68f, .14f, .14f}, 0x8e9dac);
      }
    } else if (top && (x + z * 7 + number) % 6 == 2) {
      b.put(p + Y * 1.96f, {2.1f, .85f, 1.9f}, 0x798596, METAL);
      b.put(p + Y * 2.41f, {2.22f, .12f, 2}, 0xced4d1);
      b.put(p + Y * 2.5f, {1.52f, .1f, 1.52f}, 0x344854, VENT + ROUND);
    } else if (top && x % 2 == 0 && z % 2 == 1) {
      b.put(p + Y * 1.945f, {2.76f, .102f, 2.36f}, 0x315179, SOLAR, rx(.22f));
      b.put(p + Y * 1.74f, {.19f, .51f, .19f}, 0x435167);
    }
  }
  int core() const { return at(nx / 2, ny - 1, nz / 2); }
  V beacon() const { return center(core()) + Y * 4.15f; }
};
enum DecorType { FUEL, VAN, PALM, CRATE, LIGHT, ARRAY, STACK, PIER, TRACK, SKYTRAM, SIGNAL };
struct Prop {
  Hitbox shape;
  int type = 0;
  bool live = true;
  Batch model;
  int index = 0;
};
struct Island {
  int zone = -1;
  vector<Tower> towers;
  vector<Prop> props;
  Batch staticGeo, world, ruins;
  static constexpr int resolution = 512;
  vector<uint8_t> soot;
  int stainRevision = 0;
  void scorch(V p, float radius) {
    if (p.y > radius + 1.f)
      return;
    float r = radius * 3.2f * sqrtf(limit(1.f - sq(p.y / (radius + 1.f))));
    if (r < 1.f)
      return;
    float x = p.x * 3.2f + resolution * .5f, z = p.z * 3.2f + resolution * .5f;
    Random noise{0xa1179u + unsigned(stainRevision)};
    for (int j = max(0, int(z - r)); j < min(resolution, int(z + r + 1)); ++j)
      for (int i = max(0, int(x - r)); i < min(resolution, int(x + r + 1)); ++i) {
        float t = sqrtf(sq(i + .5f - x) + sq(j + .5f - z)) / r;
        float a = limit((1.f - t) * noise.get(1.2f, 2.15f));
        auto &v = soot[j * resolution + i];
        v = max(v, uint8_t(255.f * a * noise.get(.71f, 1.f)));
      }
    ++stainRevision;
  }
  void ruin(const Tower &t) {
    Random rnd{5214u + (u32)t.number * 95237u};
    V p = t.bounds().p;
    p.y = PAD;
    V s = t.span();
    // Shattered foundation pieces stay in the cached mesh after physics settles.
    for (int j = 0; j < 30; j++) {
      V a = p + V{rnd.get(-.54, .54) * s.x, rnd.get(.01, .29), rnd.get(-.54, .54) * s.z};
      V scale = {rnd.get(.68f, 2.68f), rnd.get(.21f, .76f), rnd.get(.52f, 1.58f)};
      V color = j % 6 == 0   ? t.accent * .92f
                : j % 4 == 0 ? t.color * .67f
                             : rgb(0x566170) * rnd.get(.55f, 1.35f);
      ruins.put(a, scale, color, j % 4 == 0 ? TRIM : CONCRETE,
                ry(rnd.get(0, TAU)) * rz(rnd.get(-.36f, .36f)));
      if (j % 7 == 0)
        ruins.beam(a, a + V{rnd.get(-.48f, .48f), 1.24f, rnd.get(-.62f, .52f)}, .12f, 0x394151);
    }
  }
  bool dirty = true;
  int version = 1;
  void palm(float x, float z, Random &rnd) {
    Prop p{{{x, 3, z}, {.45f, 3, .45f}}, PALM};
    auto &b = p.model;
    V a{x, PAD, z}, tip = a + V{rnd.get(-1, 1), rnd.get(5.2, 7.6), rnd.get(-1, 1)};
    V knee = lerp(a, tip, .56f) + X * .29f;
    b.tube(a, knee, .47f, 0x89684d, WOOD);
    b.tube(knee, tip, .34f, 0x866039, WOOD);
    b.put(a + Y * .14f, {1.32f, .28f, 1.32f}, 0x75827b, ROUND + CONCRETE);
    for (int j = 0; j < 19; j++) {
      float t = TAU * j * .38196f;
      V d{cosf(t), 0, sinf(t)};
      float l = (j % 3 == 0 ? 2.65f : 3.67f) + .4f * sinf(j * 31.f);
      V e = d * l + Y * (1.86f - 3.94f * j / 19.f);
      u32 c = j % 3 == 0 ? 0x517523 : j % 3 == 1 ? 0x267244 : 0x73a33f;
      b.put(tip + e * .5f, {.942f, .96f, e.len()}, c, LEAF + FROND, orient(e) * rz(.32f * sin(t)));
    }
    props.push_back(std::move(p));
  }
  void decor(int type, float x, float z, int k = 0) {
    V a{x, PAD, z};
    Prop p{};
    p.type = type;
    auto &b = p.model;
    constexpr u32 palette[] = {0xff6425, 0x26c2b1, 0xffb921, 0xe6e7d4, 0x478ad4, 0xd74533};
    u32 c = palette[(k % 6 + 6) % 6];
    if (type == FUEL) {
      p.shape = {a + Y * 1.34f, {1.19f, 1.34f, 1.19f}};
      b.put(a + Y * 1.34f, {2.32f, 2.25f, 2.32f}, 0xff5226, ROUND + CORE);
      for (int j = 0; j < 4; j++)
        b.put(a + Y * 1.44f + ry(j * PI * .5f) * Z * 1.2f, {1.74f, .435f, .064f}, 0xffffff, SIGN + 9,
              ry(j * PI * .5f));
      b.put(a + Y * .688f, {2.38f, .15f, 2.38f}, 0x3b4140, ROUND + METAL);
      b.put(a + Y * 2.16f, {2.38f, .13f, 2.38f}, 0x3b4140, ROUND + METAL);
      for (int j : {0, 1})
        b.put(a + Y * (.2f + j * 2.32f), {2.63f, .37f, 2.63f}, 0x34394a, STRIPE);
      b.put(a + Y * 2.8f, {1.09f, .3f, 1.09f}, 0xff8a26, LAMP);
      for (int i : {-1, 1})
        for (int j : {-1, 1})
          b.put(a + V{1.14f * i, 1.32f, 1.14f * j}, {.16f, 2.2f, .16f}, 0x2a3241);
    } else if (type == VAN) {
      Basis rot = ry((k % 4) * PI / 2);
      p.shape = {a + Y * .94f, k % 2 ? V{2.42f, .94f, 1.11f} : V{1.11f, .94f, 2.42f}};
      auto r = [&](float x, float y, float z, V scale, u32 co, int m = PAINT) {
        b.put(a + rot * V{x, y, z}, scale, co, m, rot);
      };
      r(0, .645f, 0, {2.12f, .748f, 4.64f}, c, CHAMFER + SKIN);
      r(0, .975f, 1.58f, {2.04f, .171f, 1.4f}, c, CHAMFER + METAL);
      r(0, 1.391f, -.201f, {1.963f, .792f, 3.38f}, 0x244258, CABIN + MIRROR);
      r(0, 1.821f, -.301f, {1.847f, .146f, 2.273f}, c, CHAMFER + SKIN);
      r(0, .508f, 2.304f, {2.092f, .283f, .163f}, 0x121c27, CHAMFER + METAL);
      r(0, .751f, 2.33f, {1.03f, .406f, .063f}, 0x29323c, VENT);
      r(0, .466f, 2.394f, {.593f, .157f, .016f}, 0xf1eddd, SIGN + 12);
      r(0, .56f, -2.326f, {2.08f, .294f, .161f}, 0x26323c, CHAMFER + SKIN);
      r(0, .60f, -2.412f, {.593f, .157f, .024f}, 0xf1eddd, SIGN + 12);
      for (int i : {-1, 1}) {
        r(i * .782f, .868f, 2.31f, {.428f, .16f, .092f}, 0xfff6db, CHAMFER + LAMP);
        r(i * .765f, .861f, -2.318f, {.45f, .137f, .086f}, 0xff1508, LAMP);
        r(i * .978f, 1.36f, -.184f, {.116f, .78f, .137f}, 0x232b35);
        r(i * 1.116f, 1.222f, .89f, {.259f, .129f, .268f}, c, CHAMFER + SKIN);
        for (int j : {-1, 1}) {
          r(i * 1.062f, .814f, j * .641f - .33f, {.045f, .057f, .234f}, 0x2a3138, METAL);
          V hub = a + rot * V{1.017f * i, .384f, j * 1.459f};
          b.tube(hub - rot * X * .134f, hub + rot * X * .134f, .793f, 0x111419, TIRE);
          hub += rot * X * (.132f * i);
          b.tube(hub, hub + rot * X * (.023f * i), .492f, 0x97a4b4, METAL);
          b.tube(hub, hub + rot * X * (.032f * i), .32f, 0x25303c, TIRE);
          for (int w = 0; w < 3; w++)
            b.put(hub + rot * X * (.034f * i), {.028f, .046f, .431f}, 0xc6caca, METAL,
                  rot * rx(w * PI / 3));
        }
      }
    } else if (type == CRATE) {
      p.shape = {a + Y * 1.39f, {3, 1.39f, 1.36f}};
      b.put(a + Y * 1.39f, {6, 2.78f, 2.72f}, c, PANEL);
      for (int j : {-1, 1})
        for (int i : {-1, 1})
          b.put(a + V{0, 1.39f + i * 1.29f, j * 1.34f}, {6.06f, .2f, .15f}, rgb(c) * .72f);
      b.put(a + V{1.6f, 1.56f, 1.38f}, {1.38f, .89f, .08f}, 0xfff8ed, STRIPE);
    } else if (type == LIGHT) {
      p.shape = {a + Y * 2.86f, {.13f, 2.86f, .13f}};
      b.put(a + Y * 2.86f, {.19f, 5.72f, .19f}, 0x294355, ROUND + METAL);
      b.put(a + Y * .58f, {.36f, 1.16f, .36f}, 0xf29d2a, ROUND + STRIPE);
      float s = k ? 1.f : -1.f;
      b.tube(a + Y * 5.22f, a + V{1.24f * s, 6, 0}, .15f, 0x294355);
      b.put(a + V{1.85f * s, 6, 0}, {1.79f, .28f, .54f}, 0x24374a);
      b.put(a + V{1.85f * s, 5.84f, 0}, {1.65f, .09f, .48f}, 0xffed95, LAMP);
    } else {
      p.shape = {a + Y * 6, {1.2f, 6, 1.2f}};
      for (int j = 0; j < 6; j++)
        b.put(a + Y * (1 + 2 * j), {2.4f - j * .1f, 2, 2.4f - j * .1f}, j % 2 ? 0xff6739 : 0xe8ebdb,
              ROUND + TRIM);
      b.put(a + Y * 12, {2.38f, .42f, 2.38f}, 0x314454, ROUND + METAL);
    }
    props.push_back(std::move(p));
  }
  void crane(V p, float angle) {
    Batch &b = staticGeo;
    Basis rot = ry(angle);
    auto q = [&](float x, float y, float z = 0) { return p + rot * V{x, y, z}; };
    u32 gold = 0xf8991e, ink = 0x313d4e;
    b.put(q(0, 1.6f), {4, 6, 4}, 0x506377, CONCRETE, rot);
    for (int k : {-1, 1}) {
      for (int l : {-1, 1})
        b.beam(q(k, 4, l), q(k, 26, l), .3f, gold);
      for (int t = 4; t < 26; t += 2) {
        b.beam(q(k, t, (t % 4 ? 1 : -1)), q(k, t + 2, (t % 4 ? -1 : 1)), .16f, gold);
        b.beam(q((t % 4 ? 1 : -1), t, k), q((t % 4 ? -1 : 1), t + 2, k), .16f, gold);
      }
      b.beam(q(-7, 26, k), q(20, 26, k), .31f, gold);
      b.beam(q(-7, 26, k), q(0, 32, k), .09f, ink);
      b.beam(q(0, 32, k), q(19, 26, k), .09f, ink);
      b.beam(q(0, 26, k), q(0, 32, k), .34f, gold);
      b.beam(q(16, 26, k), q(16, 12, k), .08f, ink);
    }
    b.put(q(0, 25), {3, 2.7f, 3}, ink, DARKGLASS, rot);
    b.put(q(-5.3f, 25), {3.4f, 2.2f, 3}, gold, STRIPE, rot);
    b.put(q(16, 10.65f), {5.38f, 2.7f, 2.45f}, 0xe65027, PANEL, rot);
    b.beam(q(-7, 27.4f), q(20, 27.4f), .25f, gold);
    for (int t = -7; t < 20; t += 1)
      for (int k : {-1, 1})
        b.beam(q(t, 26, k), q(t + 1, 27.4f), .14f, gold);
    b.put(q(0, 32.3f), {.5f, .5f, .5f}, 0xff472e, LAMP);
  }
  // A viaduct made of separate piers and spans. Tram coordinates stay local to each moving car.
  static float carX(float t, int j) { return 54.f * sinf(t * .236f - .27f) + (j - 1) * 11.57f; }
  void skyrail() {
    for (int j = -6; j < 6; j++) {
      float x = j * 13.f + 6.5f;
      Prop pier{};
      pier.type = PIER;
      pier.index = j;
      pier.shape = {{x, 3.83f, 0}, {.76f, 3.9f, .71f}};
      auto &p = pier.model;
      p.put({x, 3.69f, 0}, {1.37f, 7.4f, 1.29f}, 0x929a9b, CONCRETE + CHAMFER);
      p.put({x, .58f, 0}, {1.67f, 1.16f, 1.62f}, 0x303b42, CHAMFER + METAL);
      p.put({x, 1.34f, 0}, {1.5f, .51f, 1.45f}, 0xfebf3d, STRIPE);
      p.put({x, 7.37f, 0}, {1.89f, .65f, 3.86f}, 0xb9bab7, CONCRETE + CHAMFER);
      for (int k : {-1, 1}) {
        p.beam({x, 5.62f, 0}, {x, 7.24f, k * 1.58f}, .63f, 0x80888e, CONCRETE);
        p.put({x, 4.51f, .67f * k}, {1.14f, .3f, .067f}, 0xfefefe, SIGN + 15);
      }
      props.push_back(std::move(pier));
      Prop t{};
      t.type = TRACK;
      t.index = j;
      t.shape = {{x, 8.29f, 0}, {6.5f, .62f, 2.03f}};
      auto &b = t.model;
      b.put({x, 8.09f, 0}, {12.99f, .78f, 4.03f}, 0x5e6975, TRIM);
      for (int k : {-1, 1}) {
        b.put({x, 8.44f, k * 1.92f}, {12.96f, .88f, .31f}, 0xc3c6c3, CONCRETE);
        b.put({x, 8.36f, k * 2.092f}, {12.98f, .23f, .053f}, 0xff773a, TRIM);
        b.put({x, 8.81f, k * 2.094f}, {12.98f, .06f, .053f}, 0x70f5ff, LAMP);
        b.put({x, 8.59f, k * .96f}, {13, .23f, .17f}, 0x4b4f50, METAL);
        b.put({x, 7.6f, k * 1.71f}, {12.98f, .31f, .19f}, 0x324251, METAL);
        b.put({x, 7.67f, k * 1.21f}, {3.34f, .09f, .24f}, 0xffecab, LAMP);
      }
      for (int a = -5; a <= 5; a++)
        b.put({x + a * 1.1f, 8.515f, 0}, {.26f, .074f, 3.69f}, 0x3e4850);
      if (j % 3 == 0)
        b.put({x, 8.62f, 2.14f}, {4.25f, 1.07f, .12f}, 0xffffff, SIGN + 11);
      props.push_back(std::move(t));
    }
    for (int i = 0; i < 3; i++) {
      Prop d{};
      d.type = SKYTRAM;
      d.index = i;
      d.shape = {{carX(0, i), 10.26f, 0}, {5.56f, 1.54f, 1.53f}};
      Batch &b = d.model;
      b.put({0, 0, 0}, {11.27f, 2.95f, 2.93f}, 0xf8e6ca, CHAMFER + TRIM);
      b.put({0, -.73f, 0}, {11.31f, .58f, 2.98f}, 0x177787, TRIM);
      b.put({0, 1.61f, 0}, {7, .38f, 2.39f}, 0x5e7280, CHAMFER + METAL);
      for (int k : {-1, 1}) {
        b.put({5.625f * k, .17f, 0}, {.072f, 1.44f, 2.44f}, 0x21415a, MIRROR);
        b.put({5.65f * k, -.62f, 0}, {.09f, .18f, 2.38f}, 0xffda9d, LAMP);
        b.put({0, .21f, k * 1.475f}, {10.89f, 1.41f, .065f}, 0x0d2e3e, MIRROR);
        b.put({0, 1.13f, k * 1.458f}, {10.62f, .073f, .087f}, 0xb6f9f1, LAMP);
        b.put({0, -.756f, k * 1.54f}, {2.49f, .617f, .04f}, 0xffffff, SIGN + 13);
        b.put({3.45f * k, -1.25f, 0}, {2.81f, .66f, 2.63f}, 0x182d36, METAL);
        for (int a = -3; a <= 3; a++) {
          b.put({a * 1.47f, .21f, k * 1.516f}, {.098f, 1.44f, .06f}, 0x192732, TRIM);
          b.put({a * 1.47f + .59f, .82f, k * 1.517f}, {.94f, .04f, .046f}, 0xffdd92, LAMP);
        }
      }
      props.push_back(std::move(d));
    }
  }
  void junction(float x, float z, int axis) {
    Prop q{};
    q.type = SIGNAL;
    q.shape = {{x, 2.86f, z}, {.2f, 2.86f, .2f}};
    Batch &b = q.model;
    V p{x, .18f, z};
    Basis o = ry(axis * PI * .5f);
    b.tube(p, p + Y * 5.77f, .207f, 0x253949);
    b.tube(p + Y * 5.66f, p + Y * 5.66f + o * X * 5.68f, .145f, 0x253946);
    b.put(p + Y * .74f, {.425f, 1.48f, .425f}, 0x515856, METAL + ROUND);
    for (float i : {.03f, 3.89f, 5.22f}) {
      V at = p + Y * (i < 1 ? 3.36f : 4.96f) + o * (X * i + Z * .21f);
      b.put(at, {.68f, 1.66f, .44f}, 0x242e32, CHAMFER + METAL, o);
      for (int j = -1; j <= 1; j++) {
        V base = at + Y * (.46f * j) + o * Z * .209f;
        bool go = (axis % 2 == 0 ? j == -1 : j == 1);
        b.tube(base, base + o * Z * .098f, .332f, go ? (j > 0 ? 0xff3019 : 0x2ef6a5) : 0x141b21,
               go ? LAMP : METAL);
        b.put(base + o * (Y * .178f + Z * .113f), {.41f, .051f, .26f}, 0x232731, METAL, o);
      }
    }
    b.put(p + Y * 5.71f + o * (X * 1.75f + Z * .19f), {2.9f, .728f, .087f}, 0xffffff, SIGN + 11, o);
    props.push_back(std::move(q));
  }
  void build(int id) {
    zone = id;
    Random rnd{u32(11857414 + id * 98334)};
    towers.clear();
    props.clear();
    staticGeo.clear();
    ruins.clear();
    soot.assign(resolution * resolution, 0);
    ++stainRevision;
    auto &b = staticGeo;
    // Quayside retaining walls and roads
    b.put({0, -2.6f, 0}, {158, 5.2f, 158}, 0x3b4b5d, ROAD);
    for (int side : {-1, 1})
      for (int d = 0; d < 2; d++) {
        Basis r = ry(d * PI / 2);
        V a = r * (Z * 79.f * side);
        b.put(a - Y * .85f, {158.6f, 1.82f, .58f}, 0x9faeb4, CONCRETE, r);
        for (int j = -77; j < 79; j += 6) {
          b.put(a + r * (X * j) - Y * .75f, {.73f, 2.3f, 1.15f}, 0x263949, METAL, r);
          b.put(a + r * (X * j) + Y * .45f, {.84f, .21f, 1.2f}, 0xffb52b, PAINT, r);
        }
      }
    const u32 wall[] = {0xf7eee0, 0xb4cdd3, 0xfaf2e6, 0x597693, 0xefe0bf, 0xc0c8cb};
    const u32 stripe[][5] = {{0xff612c, 0x17c4ae, 0xffb125, 0xff6d34, 0x18a9bd},
                             {0xf7412c, 0xffad26, 0x18b7bb, 0xff5531, 0xf18e17},
                             {0x00f4de, 0xff4682, 0x59cfff, 0xffaf45, 0xff3983}};
    for (int row = -1; row < 5; row++)
      for (int col = -1; col < 5; col++) {
        bool central = row >= 0 && col >= 0 && row < 4 && col < 4;
        int num = central ? row * 4 + col : 20 + (row + 1) * 6 + col + 1;
        float x = 26.f * col - 39, z = 26.f * row - 39;
        b.put({x, .077f, z}, {18.82f, .18f, 18.82f}, 0xbac6c7, GROUND);
        for (int i : {-1, 1}) {
          b.put({x + i * 9.36f, .13f, z}, {.23f, .1f, 18.82f}, 0xe1ddcf);
          b.put({x, .13f, z + i * 9.36f}, {18.82f, .1f, .23f}, 0xe1ddcf);
        }
        int style = (rnd.index(4) + num) % 4;
        bool empty = id == 0   ? (num == 3 || num == 12 || num == 14)
                     : id == 1 ? (num == 0 || num == 5 || num == 11 || num == 15)
                               : (num == 7 || num == 13 || num == 4);
        if (!central)
          empty = (num + id) % 5 == 1 || num == 54 || num == 55;
        if (!empty) {
          Tower t{};
          t.nx = 4 + rnd.index(2);
          t.nz = 4 + rnd.index(2);
          t.ny = 3 + rnd.index(7) + id;
          if (num == 9) {
            t.ny = 6 + id;
            t.nx = t.nz = 4;
            style = id == 0 ? 0 : id + 1;
          }
          if (num == 10) {
            t.ny = 4 + id;
            t.nx = 4;
            t.nz = 4;
            style = 1;
          }
          if (num == 5 || num == 6)
            t.ny = 10 + id;
          if (!central) {
            t.nx = t.nz = 4;
            t.ny = 5 + (num * 11 + id * 3) % 13;
            if (num == 20 || num == 26 || num == 22)
              t.ny = 21;
          }
          t.base = V{x, PAD, z} - V{t.nx * CELL / 2, 0, t.nz * CELL / 2};
          t.style = style;
          t.number = num;
          t.color = rgb(wall[num == 9 ? 0 : rnd.index(6)]);
          t.accent = rgb(stripe[id][num == 9 ? 0 : rnd.index(5)]);
          t.skin = (style == 3 ? DARKGLASS : style == 2 ? BAY : GLASS);
          if (num == 9) {
            t.skin = GLASS;
            t.color = rgb(0xe9dfcc);
            t.accent = rgb(id == 2 ? 0xff3842 : 0xff682e);
          }
          if ((num % 8 == 3 || (id == 1 && num % 4 == 1)) && num != 9)
            t.skin = GOLDGLASS;
          t.left = t.area() * t.ny;
          t.live.assign(t.left, 1);
          towers.push_back(std::move(t));
          if ((row + col) % 2 || num == 10)
            decor(FUEL, x + 8 * (col < 2 ? 1 : -1), z + (num == 9 ? 5 : -5));
        } else {
          decor(CRATE, x - 4, z - 4, 1 + num);
          decor(CRATE, x + 3, z - 4, num);
          decor(CRATE, x - 2, z + 4, 2 + num);
          decor(FUEL, x + 5, z + 5);
          if (id == 1 || num == 3) {
            decor(STACK, x - 7, z + 2);
            decor(STACK, x - 7, z + 6);
          }
        }
        if (id != 1)
          palm(x + (col < 2 ? 8.1f : -8.1f), z + (row >= 2 ? 8.1f : -8.1f), rnd);
        if ((num + id) % 2 == 0 && num != 8)
          decor(LIGHT, x + (col % 2 ? 8.8f : -8.8f), z + 6, (col + 2) % 2);
        if ((num + id) % 3 == 1 && num != 9)
          decor(VAN, x + 10.8f, z - 2, num % 2 * 2);
      }
    for (int d = 0; d < 2; d++)
      for (int j = -2; j <= 2; j++) {
        Basis r = ry(d * PI / 2);
        auto mark = [&](float x, float z, float w, float l, u32 c) {
          b.put(r * V{x + 26 * j, .012f, z}, {w, .016f, l}, c, TARMARK, r);
        };
        for (int k = -3; k < 3; k++) {
          float z = k * 26.f + 13;
          for (int v : {-1, 1}) {
            mark(.145f * v, z, .085f, 16, 0xfeb731);
            mark(3.03f * v, z, .09f, 16, 0xccc8b4);
          }
          if (j == 0 || d == 0)
            for (int i = -4; i < 5; i++)
              mark(.736f * i, z + 8.44f, .38f, 1.44f, 0xdce3d9);
        }
      }
    decor(VAN, 2.3f, 18.7f, 0);
    decor(VAN, -15.1f, 28.05f, 3);
    decor(VAN, 23, -24, 1);
    for (int j : {-2, -1, 0, 1, 2}) {
      junction(26.f * j - 3.68f, 22.3f, 0);
      junction(26.f * j + 3.67f, -22.3f, 2);
    }
    skyrail();
    crane({-83, 0, -15}, -.28f);
    crane({82, 0, 36}, 3.14f);
    crane({-20, 0, -82}, -1.6f);
    // Modular high-rises and rooftop plant across the shipping channel.
    for (int j = 0; j < 96; j++) {
      float a = j * TAU / 96;
      float r = rnd.get(142, 252);
      V p = {sinf(a) * r, 0, cosf(a) * r};
      float w = rnd.get(9, 24), h = rnd.get(16, 93), d = rnd.get(11, 24);
      V co = rgb(j % 3 == 0 ? 0x8198a7 : j % 3 == 1 ? 0x355975 : 0x496572);
      b.put(p - Y * 3, {w + 6, 6, d + 5}, 0x274255);
      b.put(p + Y * (h * .5f), {w, h, d}, co, TOWERFAR);
      b.put(p + Y * (h + 2), {w * .82f, 4, d * .78f}, co * .67f, TRIM);
      b.put(p + Y * (h + 5), {w * .48f, 4, d * .42f}, co * .73f, TOWERFAR);
      b.put(p + Y * (h + 4), {w * .84f, .32f, d * .8f}, id == 2 ? 0x67d4ed : 0xe2ead4, LAMP);
      if (j % 3 == 0) {
        b.put(p + Y * (h + 14), {.44f, 17, .44f}, 0x434c5a, METAL);
        b.put(p + Y * (h + 22.5f), {.86f, .86f, .86f}, 0xff3714, LAMP);
      }
    }
    // Two cable-stayed road bridges frame the east and north shores.
    for (int j = 0; j < 2; j++) {
      Basis axis = ry(j * PI * .5f);
      V ctr = axis * (Z * (j ? 99.f : -112.f));
      b.put(ctr + Y * 10, {290, 1.8f, 9}, 0x8b9392, TRIM, axis);
      for (int k : {-1, 1}) {
        V base = ctr + axis * (X * (42 * k));
        b.put(base + Y * 17, {3.34f, 48, 4.2f}, 0xebdbbd, CONCRETE, axis);
        b.put(base + Y * 41.3f, {3.6f, .44f, 4.3f}, 0xff7144, LAMP, axis);
        for (int i = 1; i <= 8; i++)
          for (float s : {-1.f, 1.f}) {
            b.beam(base + Y * (21 + i * 2.42f), base + Y * 11 + axis * (X * (5.f * i * s)), .135f,
                   0xe3d0b3);
          }
      }
    }
    dirty = true;
    rebuild();
  }
  void rebuild() {
    if (!dirty)
      return;
    world.clear();
    world.reserve(24000);
    world.insert(world.end(), staticGeo.begin(), staticGeo.end());
    world.insert(world.end(), ruins.begin(), ruins.end());
    for (auto &p : props)
      if (p.live && p.type != SKYTRAM)
        world.insert(world.end(), p.model.begin(), p.model.end());
    for (auto &t : towers)
      for (int i = 0; i < (int)t.live.size(); i++)
        if (t.live[i] && t.surface(i))
          t.block(world, i);
    dirty = false;
    ++version;
  }
};
