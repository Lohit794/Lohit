#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <utility>
#include <vector>
#include <chrono>
#include <atomic>
#include <memory>
#ifndef BREAKTIDE_LOGIC_ONLY
#include <EGL/egl.h>
#include <GLES3/gl3.h>
#endif
#ifdef __ANDROID__
#include <android/log.h>
#define logit(...) __android_log_print(ANDROID_LOG_INFO, "Breaktide", __VA_ARGS__)
#else
#define logit(...)                                                                                         \
  do {                                                                                                     \
    fprintf(stderr, __VA_ARGS__);                                                                          \
    fprintf(stderr, "\n");                                                                                 \
  } while (0)
#endif
using std::max;
using std::min;
using std::string;
using std::vector;
using u32 = uint32_t;
constexpr float PI = 3.14159265f, TAU = 2 * PI;
float limit(float x, float a = 0, float b = 1) {
  return std::clamp(x, a, b);
}
float lerp(float a, float b, float f) {
  return a + (b - a) * f;
}
float sq(float a) {
  return a * a;
}
double now() {
  using namespace std::chrono;
  return duration<double>(steady_clock::now().time_since_epoch()).count();
}
struct Random {
  u32 seed = 93331;
  u32 next() {
    seed ^= seed << 13;
    seed ^= seed >> 17;
    seed ^= seed << 5;
    return seed;
  }
  float get(float a = 0, float b = 1) { return lerp(a, b, (next() & 0xffffff) / 16777216.f); }
  int index(int n) { return int(next() % n); }
};
struct V {
  float x = 0, y = 0, z = 0;
  V operator+(V a) const { return {x + a.x, y + a.y, z + a.z}; }
  V operator-(V a) const { return {x - a.x, y - a.y, z - a.z}; }
  V operator-() const { return {-x, -y, -z}; }
  V operator*(float f) const { return {x * f, y * f, z * f}; }
  V operator*(V a) const { return {x * a.x, y * a.y, z * a.z}; }
  V operator/(float f) const { return *this * (1.f / f); }
  V &operator+=(V a) { return *this = *this + a; }
  V &operator-=(V a) { return *this = *this - a; }
  V &operator*=(float a) { return *this = *this * a; }
  float len2() const { return x * x + y * y + z * z; }
  float len() const { return sqrtf(len2()); }
  V norm() const { return *this / max(1e-7f, len()); }
};
V lerp(V a, V b, float t) {
  return a + (b - a) * t;
}
float dot(V a, V b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
V cross(V a, V b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
V rgb(u32 c) {
  return V{float(c >> 16 & 255), float(c >> 8 & 255), float(c & 255)} / 255.f;
}
V same(float s) {
  return {s, s, s};
}
V raydir(float yaw, float pitch) {
  return {sinf(yaw) * cosf(pitch), sinf(pitch), -cosf(yaw) * cosf(pitch)};
}
constexpr V X{1, 0, 0}, Y{0, 1, 0}, Z{0, 0, 1};
struct Basis {
  V x = X, y = Y, z = Z;
  V operator*(V v) const { return x * v.x + y * v.y + z * v.z; }
  Basis operator*(Basis a) const { return {*this * a.x, *this * a.y, *this * a.z}; }
};
Basis rx(float a) {
  return {X, {0, cosf(a), sinf(a)}, {0, -sinf(a), cosf(a)}};
}
Basis ry(float a) {
  return {{cosf(a), 0, -sinf(a)}, Y, {sinf(a), 0, cosf(a)}};
}
Basis rz(float a) {
  return {{cosf(a), sinf(a), 0}, {-sinf(a), cosf(a), 0}, Z};
}
Basis orient(V axis) {
  V z = axis.norm(), x = cross(fabsf(z.y) < .99f ? Y : X, z).norm();
  return {x, cross(z, x), z};
}
struct Matrix {
  float a[16];
  void row(int i, V v, float w) {
    a[i] = v.x;
    a[4 + i] = v.y;
    a[8 + i] = v.z;
    a[12 + i] = w;
  }
};
struct Camera {
  V pos, r, u, f;
  float aspect = 2, tanF = .65f;
  Matrix vp;
  void set(V eye, V dir, float ratio, float htan = .65f, float roll = 0) {
    pos = eye;
    f = dir.norm();
    aspect = ratio;
    tanF = htan;
    V right = cross(f, Y).norm();
    r = right * cosf(roll) + cross(right, f) * sinf(roll);
    u = cross(r, f);
    const float far = 410, near = .085;
    auto put = [&](int k, V a, float w = 0) { vp.row(k, a, w - dot(a, pos)); };
    put(0, r / (tanF * aspect));
    put(1, u / tanF);
    put(2, f * ((far + near) / (far - near)), -2 * far * near / (far - near));
    put(3, f);
  }
  bool project(V p, float &x, float &y) {
    V d = p - pos;
    float z = dot(d, f);
    x = dot(d, r);
    y = -dot(d, u);
    if (z > .1f) {
      x /= tanF * z * aspect;
      y /= tanF * z;
      return true;
    }
    return false;
  }
};
struct Hitbox {
  V p, half;
  float hit(V origin, V invdir, float dist) const {
    V a = (p - half - origin) * invdir, b = (p + half - origin) * invdir;
    float lo = max(max(min(a.x, b.x), min(a.y, b.y)), max(0.f, min(a.z, b.z)));
    float hi = min(min(max(a.x, b.x), max(a.y, b.y)), max(a.z, b.z));
    return lo <= hi && lo < dist ? lo : dist;
  }
  float d2(V q) const {
    return sq(max(0.f, fabsf(q.x - p.x) - half.x)) + sq(max(0.f, fabsf(q.y - p.y) - half.y)) +
           sq(max(0.f, fabsf(q.z - p.z) - half.z));
  }
};
V inverse(V d) {
  auto f = [](float x) { return fabsf(x) < 1e-8f ? 1e12f : 1.f / x; };
  return {f(d.x), f(d.y), f(d.z)};
}
enum Material {
  PAINT,
  GLASS,
  BAY,
  METAL,
  ROAD,
  GROUND,
  LAMP,
  CORE,
  CLAD,
  DARKGLASS,
  STRIPE,
  PANEL,
  TRIM,
  WOOD,
  CONCRETE,
  SKIN,
  TIRE,
  MIRROR,
  FROND,
  CABLE,
  RAILBED,
  TOWERFAR,
  GOLDGLASS,
  TARMARK,
  SOLAR,
  Fabric,
  BLACKTOP,
  CONDUIT,
  RIBBED,
  HOLO,
  MARBLE,
  VENT,
  SIGN,
  PUFF = 52,
  FIREBALL,
  FLARE,
  GLOW
};
constexpr int ROUND = 64, CHAMFER = 128, CABIN = 192, LEAF = 256, ROCK = 320;
struct Box {
  V pos;
  float mat;
  V x, y, z, color;
};
struct Batch : vector<Box> {
  void put(V p, V s, V c, int m = PAINT, Basis b = {}) {
    push_back({p, float(m), b.x * s.x, b.y * s.y, b.z * s.z, c});
  }
  void put(V p, V s, u32 c, int m = PAINT, Basis b = {}) { put(p, s, rgb(c), m, b); }
  void beam(V a, V b, float thick, V c, int m = PAINT) {
    V d = b - a;
    put((a + b) * .5f, {thick, thick, d.len()}, c, m, orient(d));
  }
  void beam(V a, V b, float t, u32 c, int m = PAINT) { beam(a, b, t, rgb(c), m); }
  void tube(V a, V b, float diameter, V c, int mat = METAL) {
    V d = b - a;
    Basis o = orient(d);
    put((a + b) * .5f, {diameter, d.len(), diameter}, c, mat + ROUND, {o.x, o.z, -o.y});
  }
  void tube(V a, V b, float d, u32 c, int mat = METAL) { tube(a, b, d, rgb(c), mat); }
  void add(const Box &q, V origin, Basis rot, V offset = {}, float s = 1) {
    push_back(
        {origin + rot * (q.pos - offset) * s, q.mat, rot * q.x * s, rot * q.y * s, rot * q.z * s, q.color});
  }
};
enum {
  S_CLICK = 0,
  S_LAUNCH,
  S_BOOM,
  S_BEAM,
  S_PULL,
  S_FALL,
  S_POINT,
  S_UP,
  S_DOWN,
  S_JET,
  S_HIT,
  S_BLIP,
  S_ALARM,
  S_COUNT
};
void sound(int id, float volume = 1);
struct Save {
  u32 magic = 0x42543032;
  int map = 0, mode = 0, mission = 0, won = 0, quality = 0, sens = 1, muted = 0, shake = 1, invert = 0,
      tips = 1;
  int rush[3]{}, waves[3]{}, best[9]{};
  int rain = 0, sling[3]{};
};
const char *zoneNames[] = {"Solar Quay", "Copper Reach", "Ion Heights"};
const char *zoneCaps[] = {"SOLAR QUAY", "COPPER REACH", "ION HEIGHTS"};
const char *modes[] = {"FREE PLAY", "CONTRACTS", "BLITZ", "DRONE SIEGE", "SLING RUN"};
const char *modeTip[] = {"Unlimited tools. No clock.", "Nine jobs across three districts.",
                         "Score as much as you can in 90s.", "Survive the drone waves.",
                         "Throw objects through rings in 90s."};
enum { ROCKET, RAIL, SCATTER, PULSE, STORM, QUAKE, TOOLS };
const char *toolName[] = {"RIPTIDE", "ARC LANCE", "SUNBURST", "GRAV WELL", "SKYFALL", "FAULT LINE"};
const char *toolDesc[] = {"Impact rocket",    "Piercing beam",   "Five bomblets",
                          "Pull, then burst", "Orbital barrage", "Rolling blasts"};
constexpr u32 toolCol[] = {0xff602b, 0x18dcff, 0xffb320, 0xb877ff, 0xb7fe48, 0xff5366};
constexpr float delay[] = {.57f, .185f, 1.08f, 1.48f, 2.36f, 1.30f};
enum { TOWERS, SALVAGE, SCORE, DRONES, CARGO, CHAIN };
struct Contract {
  const char *title;
  const char *detail;
  int goal, need, seconds;
};
constexpr Contract jobs[] = {{"FIRST FALL", "Drop a tower. Aim for the lowest floors.", TOWERS, 1, 0},
                             {"HOT FREIGHT", "Break four marked fuel cells.", CARGO, 4, 80},
                             {"AIR TRAFFIC", "Shoot down the patrol drones.", DRONES, 8, 80},
                             {"THE CUT", "Bring down three towers.", TOWERS, 3, 90},
                             {"CHAIN REACTION", "Keep firing to reach a 165-hit combo.", CHAIN, 165, 55},
                             {"HARVEST", "Break six rooftop power cores.", SALVAGE, 6, 110},
                             {"NEON STORM", "Score 300,000 before time runs out.", SCORE, 300000, 80},
                             {"BLACK SKY", "Destroy fourteen armed patrol drones.", DRONES, 14, 105},
                             {"THE LAST SHIFT", "Demolish eight towers in two minutes.", TOWERS, 8, 120}};
struct Palette {
  V high, horizon, fog, water, wave, sun, light, shade, neon;
  float night;
};
const Palette colors[] = {{rgb(0x147ee2),
                           rgb(0x9de3ff),
                           rgb(0xbcdee4),
                           rgb(0x007eae),
                           rgb(0x35efdc),
                           rgb(0xfff4bb),
                           {1.1f, 1.02f, .89f},
                           {.51f, .62f, .74f},
                           rgb(0xfd682f),
                           0},
                          {rgb(0x53439a),
                           rgb(0xffbf86),
                           rgb(0xffbca1),
                           rgb(0x25467c),
                           rgb(0x55c5c5),
                           rgb(0xffe571),
                           {1.23f, .87f, .63f},
                           {.47f, .46f, .64f},
                           rgb(0xffb926),
                           .48f},
                          {rgb(0x0c103e),
                           rgb(0xbd5d9b),
                           rgb(0x7469ac),
                           rgb(0x151d49),
                           rgb(0x17b7bc),
                           rgb(0xafffff),
                           {.48f, .71f, 1.f},
                           {.29f, .30f, .51f},
                           rgb(0x2affdf),
                           1.f}};
