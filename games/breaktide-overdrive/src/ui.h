#pragma once
#include "models.h"
#ifdef BREAKTIDE_LOGIC_ONLY
#include "pixel.h"
#include "glyphs.h"
#else
#include "gl.h"
#endif
constexpr u32 ink = 0x0a1521, slate = 0x192a3c, bone = 0xf6f7ef, lime = 0xdfff50, orange = 0xff673b,
              dim = 0xb8cad3, aqua = 0x68ffdc;
string number(int score) {
  string s = std::to_string(score);
  for (int i = (int)s.size() - 3; i > 0; i -= 3)
    s.insert(i, ",");
  return s;
}
string timer(float time) {
  int s = max(0, int(ceilf(time)));
  char buf[48];
  snprintf(buf, sizeof(buf), "%02d:%02d", s / 60, s % 60);
  return buf;
}
string two(int n) {
  return (n < 10 ? "0" : "") + std::to_string(n);
}
enum Button {
  B_NO,
  B_PLAY,
  B_MODE,
  B_MODE1,
  B_MODE2,
  B_MODE3,
  B_MODE4,
  B_RAIN,
  B_LIFT,
  B_TIME,
  B_OPTIONS,
  B_PAUSE,
  B_GUIDE,
  B_RESET,
  B_BACK,
  B_HOME,
  B_ARM,
  B_NEXT,
  B_PREV,
  B_OK,
  B_JOBS,
  B_SKIP,
  B_MUTE,
  B_QUALITY,
  B_SENS,
  B_SHAKE,
  B_INVERT,
  B_TIPS,
  B_TOOL = 40,
  B_JOB = 60
};
struct Pad {
  float x, y, w, h;
  int action;
};
struct UI {
  vector<Pixel> v;
  vector<Pad> buttons;
  float W, H, A, L, R, T, C;
  Game *g = nullptr;
  UI() {
    v.reserve(24000);
    buttons.reserve(24);
  }
  u32 pack(u32 c, float a = 1.f) {
    return (c >> 16 & 255) | (c & 0xff00) | ((c & 255) << 16) | (u32(limit(a) * 255) << 24);
  }
  Pixel p(float x, float y, u32 c) { return {x, y, .00293f, .00586f, c}; }
  void tri(Pixel a, Pixel b, Pixel c) {
    v.push_back(a);
    v.push_back(b);
    v.push_back(c);
  }
  void quad(Pixel a, Pixel b, Pixel c, Pixel d) {
    tri(a, b, c);
    tri(a, c, d);
  }
  void rect(float x, float y, float w, float h, u32 c, float a = 1, float skew = 0) {
    u32 t = pack(c, a);
    quad(p(x + skew, y, t), p(x + w + skew, y, t), p(x + w, y + h, t), p(x, y + h, t));
  }
  void grad(float x, float y, float w, float h, u32 c, float a, float b, bool vertical = false) {
    u32 l = pack(c, a), r = pack(c, b);
    quad(p(x, y, l), p(x + w, y, vertical ? l : r), p(x + w, y + h, r), p(x, y + h, vertical ? r : l));
  }
  void line(float x, float y, float X, float Y, float thick, u32 c, float a = 1) {
    float t = thick * .5f / max(.001f, hypotf(X - x, Y - y)), i = (y - Y) * t, j = (X - x) * t;
    u32 k = pack(c, a);
    quad(p(x + i, y + j, k), p(X + i, Y + j, k), p(X - i, Y - j, k), p(x - i, y - j, k));
  }
  void arc(float x, float y, float r, float thick, u32 c, float a = 1, float beg = 0, float len = TAU,
           int steps = 42) {
    u32 k = pack(c, a);
    float inner = r - thick;
    if (r < 8)
      steps = 14;
    Pixel o = p(x + cosf(beg) * r, y + sinf(beg) * r, k),
          i = p(x + cosf(beg) * inner, y + sinf(beg) * inner, k);
    for (int n = 1; n <= steps; n++) {
      float u = cosf(beg + len * n / steps), z = sinf(beg + len * n / steps);
      Pixel q = p(x + u * r, y + z * r, k), s = p(x + u * inner, y + z * inner, k);
      if (inner > 0)
        quad(o, q, s, i);
      else
        tri(o, q, i);
      o = q;
      i = s;
    }
  }
  void circle(float x, float y, float r, u32 c, float a = 1) { arc(x, y, r, r, c, a); }
  void box(float x, float y, float w, float h, float t, u32 c, float a = 1) {
    rect(x, y, w, t, c, a);
    rect(x, y + h - t, w, t, c, a);
    rect(x, y + t, t, h - 2 * t, c, a);
    rect(x + w - t, y + t, t, h - 2 * t, c, a);
  }
  float length(const string &s, float size, int f, float gap = 0) {
    float n = 0;
    for (unsigned char c : s)
      if (c >= 32 && c < 127) {
        auto z = glyph[f][c - 32];
        n += size * z[6] / (100.f * z[7]) + gap;
      }
    return n;
  }
  float text(const string &s, float x, float base, float size, u32 color = bone, int f = 2, float align = 0,
             float a = 1, float gap = 0) {
    float start = x - align * length(s, size, f, gap);
    x = start;
    u32 k = pack(color, a);
    for (unsigned char ch : s)
      if (ch >= 32 && ch < 127) {
        auto m = glyph[f][ch - 32];
        float scale = size / m[7];
        float u = m[0] / 2048.f, t = m[1] / 1024.f, u1 = u + m[2] / 2048.f, t1 = t + m[3] / 1024.f;
        float x0 = x - m[4] * scale, y0 = base - m[5] * scale, x1 = x0 + m[2] * scale,
              y1 = y0 + m[3] * scale;
        if (ch != 32)
          quad({x0, y0, u, t, k}, {x1, y0, u1, t, k}, {x1, y1, u1, t1, k}, {x0, y1, u, t1, k});
        x += m[6] * scale / 100.f + gap;
      }
    return x - start;
  }
  void region(float x, float y, float w, float h, int code) { buttons.push_back({x, y, w, h, code}); }
  int hit(float x, float y) {
    for (auto it = buttons.rbegin(); it != buttons.rend(); ++it)
      if (x >= it->x && x <= it->x + it->w && y >= it->y && y <= it->y + it->h)
        return it->action;
    return B_NO;
  }
  void chevron(float x, float y, float d, float t, u32 c) {
    line(x - d * .45f, y - d, x + d * .55f, y, t, c);
    line(x + d * .55f, y, x - d * .45f, y + d, t, c);
  }
  void diamond(float x, float y, float r, float w, u32 c, float a = 1) {
    for (int i : {-1, 1})
      for (int j : {-1, 1})
        line(x + r * i, y, x, y + r * j, w, c, a);
  }
  void logo(float x, float y, float s) {
    auto bar = [&](float x1, float y1, float x2, float y2, float x3, float y3, u32 c) {
      tri(p(x + x1 * s, y + y1 * s, pack(c)), p(x + x2 * s, y + y2 * s, pack(c)),
          p(x + x3 * s, y + y3 * s, pack(c)));
    };
    bar(4, 13, 39, 13, 0, 26, lime);
    bar(0, 26, 39, 13, 20, 26, lime);
    bar(6, 29, 28, 29, 0, 54, lime);
    bar(23, 25, 62, -4, 44, 25, orange);
    bar(38, 18, 66, 18, 16, 56, orange);
    rect(x + s * 23, y - s * 2, s * 10, s * 10, bone, 1, s * 3);
    rect(x + s * 38, y, s * 8, s * 8, bone, 1, s * 2);
    rect(x + s * 46, y + s * 38, s * 10, s * 10, orange, 1, s * 3);
  }
  void modeIcon(float x, float y, int m, u32 c) {
    if (m == 4) {
      arc(x, y, 15, 2.8f, c);
      arc(x, y, 8, 2.2f, c);
      line(x - 19, y + 12, x + 2, y, 3, c);
      circle(x, y, 3, c);
      return;
    }
    if (m == 0) {
      for (int i : {-1, 1})
        arc(x + 8 * i, y, 10, 3.4f, c);
      return;
    }
    if (m == 1) {
      box(x - 12, y - 14, 24, 28, 2.4f, c);
      rect(x - 7, y - 6, 14, 2, c);
      rect(x - 7, y, 14, 2, c);
      rect(x - 7, y + 6, 8, 2, c);
      return;
    }
    if (m == 2) {
      arc(x, y + 2, 13, 3, c);
      rect(x - 5, y - 16, 10, 3, c);
      line(x, y + 2, x + 6, y - 6, 3, c);
      return;
    }
    for (int i : {-1, 1}) {
      rect(x + i * 14 - 2, y - 8, 4, 14, c);
      rect(x + i * 14 - 7, y - 12, 14, 2, c);
    }
    diamond(x, y, 11, 3, c);
    circle(x, y, 3, c);
  }
  void toolIcon(float x, float y, int id, u32 c) {
    if (id == ROCKET) {
      line(x - 9, y + 8, x + 9, y - 10, 11, c);
      line(x - 11, y + 16, x - 5, y + 10, 3, c);
      line(x - 16, y + 11, x - 10, y + 5, 3, c);
      u32 k = pack(c);
      tri(p(x + 5, y - 13, k), p(x + 15, y - 16, k), p(x + 13, y - 6, k));
    } else if (id == RAIL) {
      for (int i = -1; i <= 1; i++)
        line(x - 11 + i * 4, y + 10 + i * 4, x + 11 + i * 4, y - 10 + i * 4, 2.7, c);
    } else if (id == SCATTER) {
      for (int i = 0; i < 5; i++)
        circle(x + 11 * cosf(TAU * i / 5), y + 11 * sinf(TAU * i / 5), 4, c);
    } else if (id == PULSE) {
      for (int i = 0; i < 3; i++)
        arc(x, y, 17 - i * 5, 3, c, 1.f, i, 4.8f);
    } else if (id == STORM) {
      for (int i : {-1, 1})
        line(x + i * 11, y + 3, x, y + 14, 3, c);
      line(x, y - 16, x, y + 14, 5, c);
      rect(x - 16, y + 16, 32, 3, c);
    } else {
      line(x - 17, y, x - 8, y, 3, c);
      line(x - 8, y, x - 3, y - 13, 3, c);
      line(x - 3, y - 13, x + 3, y + 12, 3, c);
      line(x + 3, y + 12, x + 8, y, 3, c);
      line(x + 8, y, x + 17, y, 3, c);
    }
  }
  void square(float x, float y, int id, u32 col = bone) {
    rect(x - 29, y - 29, 58, 58, ink, .86f, 4);
    region(x - 33, y - 33, 66, 66, id);
    if (id == B_PAUSE) {
      rect(x - 8, y - 10, 6, 21, col);
      rect(x + 3, y - 10, 6, 21, col);
    }
    if (id == B_OPTIONS) {
      arc(x, y, 13, 5, col);
      for (int i = 0; i < 8; i++) {
        float a = i * PI * .25f;
        line(x + 10 * cosf(a), y + 10 * sinf(a), x + 16 * cosf(a), y + 16 * sinf(a), 5, col);
      }
    }
    if (id == B_MUTE) {
      rect(x - 13, y - 5, 8, 10, col);
      u32 k = pack(col);
      quad(p(x - 7, y - 5, k), p(x + 1, y - 11, k), p(x + 1, y + 11, k), p(x - 7, y + 5, k));
      if (g->save.muted) {
        line(x + 6, y - 5, x + 15, y + 5, 3, col);
        line(x + 6, y + 5, x + 15, y - 5, 3, col);
      } else
        for (float r : {8.f, 14.f})
          arc(x + 1, y, r, 2.6, col, 1, -.95f, 1.9f);
    }
    if (id == B_GUIDE)
      text("?", x, y + 11, 34, col, 2, .5f);
    if (id == B_BACK)
      chevron(x, y, -10, 3.4, col);
  }
  void button(float x, float y, float w, float h, const string &s, int id, bool bright = false) {
    rect(x, y, w, h, bright ? lime : slate, .98f, 6);
    text(s, x + w * .5f, y + h / 2 + 10, 31, bright ? ink : bone, 1, .5f, 1, .65f);
    region(x, y, w + 5, h, id);
  }
  void scene(Game &game) {
    g = &game;
    W = g->W;
    H = g->H;
    A = W / H;
    L = max(48.f, W * .048f);
    R = W - L;
    T = (H - 720.f) * .5f;
    C = W * .5f;
    v.clear();
    buttons.clear();
    if (g->screen == HOME)
      home();
    else if (g->screen == PLAY)
      hud();
    else
      menu();
  }
  void home() {
    Save &s = g->save;
    float x = L + 14, w = min(462.f, W * .382f), y = T;
    grad(0, 0, W * .74f, H, 0x071320, .99f, .0f);
    grad(0, 0, W * .45f, H, 0x071320, .87f, .0f);
    grad(0, H - 221, W, 221, 0x071320, 0, .66, true);
    grad(0, 0, W, 119, 0x071320, .25, 0, true);
    float t = limit((g->time + .03f) * 2);
    x -= 18 * sq(1 - t);
    logo(x, y + 59, .72f);
    text("OVERDRIVE   /   03", x + 61, y + 87, 17, dim, 3, 0, 1, 2);
    float fs = min(124.f, (w + 50) / length("BREAKTIDE", 1, 0));
    float split = text("BREAK", x - 4, y + 195, fs, bone, 0);
    text("TIDE", x + split - 4, y + 195, fs, lime, 0);
    for (int j = 0; j < 5; j++) {
      float sy = y + 215 + 56 * j;
      bool pick = s.mode == j;
      if (pick) {
        rect(x, sy, w, 51, ink, .89f, 7);
        rect(x, sy, 5, 51, lime, 1, 7);
      } else
        grad(x, sy, w, 51, ink, .38, .04);
      u32 c = pick ? lime : bone;
      modeIcon(x + 42, sy + 26, j, c);
      text(modes[j], x + 83, sy + 36, 30, c, 1, 0, 1, .8f);
      if (pick)
        chevron(x + w - 27, sy + 26, 8, 3, c);
      region(x - 8, sy - 2, w + 20, 55, B_MODE + j);
    }
    text(modeTip[s.mode], x + 4, y + 537, 20, bone, 2);
    rect(x - 4, y + 572, w + 4, 82, lime, 1, 9);
    text(s.mode == 1 ? "CHOOSE JOB" : "PLAY", x + 28, y + 627, 43, ink, 0, 0, 1, 1.f);
    for (int j = 0; j < 3; j++)
      chevron(x + w - 38 - 17 * j, y + 613, 14, 6, ink);
    region(x - 7, y + 569, w + 19, 93, B_PLAY);
    square(R - 28, 56, B_OPTIONS);
    square(R - 99, 56, B_MUTE);
    square(R - 170, 56, B_GUIDE);
    rect(R - 373, 27, 157, 58, ink, .88f, 5);
    if (s.rain) {
      arc(R - 343, 51, 11, 3, aqua, 1, PI, PI);
      for (int i = -1; i <= 1; i++)
        line(R - 341 + 8 * i, 56, R - 346 + 8 * i, 67, 3, aqua);
    } else {
      arc(R - 343, 56, 9, 3, 0xffd478);
      for (int i = 0; i < 8; i++) {
        float a = TAU * i / 8;
        line(R - 343 + 12 * cosf(a), 56 + 12 * sinf(a), R - 343 + 16 * cosf(a), 56 + 16 * sinf(a), 2,
             0xffd478);
      }
    }
    text(s.rain ? "RAIN" : "CLEAR", R - 282, 64, 24, bone, 1, .5f, 1, 1);
    region(R - 377, 22, 163, 66, B_RAIN);
    if (s.mode != 1) {
      float u = R - 367, ty = y + 564;
      rect(u, ty, 365, 90, ink, .88f, 7);
      text("DISTRICT    " + two(s.map + 1) + " / 03", u + 183, ty + 29, 15, lime, 3, .5f, 1, 1.4);
      text(zoneCaps[s.map], u + 183, ty + 67, 36, bone, 1, .5f);
      chevron(u + 34, ty + 46, -10, 3, bone);
      chevron(u + 333, ty + 46, 10, 3, bone);
      region(u, ty, 120, 90, B_PREV);
      region(u + 120, ty, 250, 90, B_NEXT);
      if (s.mode >= 2) {
        string hi = s.mode == 4   ? std::to_string(s.sling[s.map]) + " RINGS"
                    : s.mode == 2 ? number(s.rush[s.map])
                                  : std::to_string(s.waves[s.map]) + " DRONES";
        text("BEST   " + hi, R - 4, ty - 13, 20, bone, 2, 1);
      }
    } else {
      int won = 0;
      for (int i = 0; i < 9; i++)
        if (s.won & (1 << i))
          won++;
      rect(R - 295, y + 583, 295, 71, ink, .85f, 7);
      text(std::to_string(won) + " / 9   COMPLETE", R - 148, y + 629, 30, bone, 1, .5f);
      region(R - 295, y + 583, 301, 71, B_JOBS);
    }
  }
  void menu();
  void hud();
  void markers();
};
static UI overlay;
void UI::menu() {
  Save &s = g->save;
  float w = min(836.f, W - 180), x = C - w / 2, y = T + 78, ty = T + 144;
  auto panel = [&](const string &t, float h = 560.f) {
    rect(0, 0, W, H, ink, .57);
    rect(x - 25, y - 21, w + 50, h + 30, 0x0c1826, .953f);
    rect(x - 25, y - 21, w + 50, 4, lime);
    text(t, x + 10, ty, 57, bone, 0);
    if (g->screen != RESULT)
      square(x + w - 33, ty - 19, B_BACK);
  };
  if (g->screen == PAUSE || g->screen == RESULT) {
    w = 600;
    x = C - w / 2;
    bool end = g->screen == RESULT;
    panel(end ? (g->mode == 4   ? "RUN COMPLETE"
                 : g->mode == 3 ? "SIEGE ENDED"
                 : g->mode == 2 ? "BLITZ OVER"
                 : g->win       ? "JOB COMPLETE"
                                : "TIME'S UP")
              : "PAUSED",
          564);
    text(string(zoneCaps[g->zone]) + "    /    " + (g->mode == 1 ? jobs[g->job].title : modes[g->mode]),
         x + 12, ty + 47, 19, lime, 3);
    rect(x + 10, ty + 73, w - 20, 93, slate, .95f);
    const string val[] = {number(g->score), std::to_string(g->towers),
                          g->mode == 4   ? std::to_string(g->rings)
                          : g->hostile() ? std::to_string(g->kills)
                                         : std::to_string(g->recordCombo)};
    const char *label[] = {"SCORE", "TOWERS",
                           g->mode == 4   ? "RINGS"
                           : g->hostile() ? "DRONES"
                                          : "BEST COMBO"};
    for (int i = 0; i < 3; i++) {
      float a = x + w * (i + .5f) / 3;
      text(val[i], a, ty + 119, 39, bone, 1, .5);
      text(label[i], a, ty + 148, 16, dim, 2, .5);
    }
    float a = ty + 200;
    if (!end) {
      button(x + 8, a, w - 20, 70, "RESUME", B_BACK, true);
      button(x + 8, a + 85, w * .5 - 17, 64, "RESTART", B_RESET);
      button(C + 8, a + 85, w * .5 - 20, 64, "SETTINGS", B_OPTIONS);
      button(x + 8, a + 164, w * .5 - 17, 64, "HOW TO PLAY", B_GUIDE);
      button(C + 8, a + 164, w * .5 - 20, 64, "MAIN MENU", B_HOME);
    } else {
      if (g->mode == 1) {
        text(g->win ? "Finished in " + timer(g->elapsed) : jobs[g->job].detail, C, a + 20, 20, dim, 2, .5);
      } else {
        string best = g->mode == 4   ? std::to_string(s.sling[g->zone]) + " rings"
                      : g->mode == 2 ? number(s.rush[g->zone])
                                     : std::to_string(s.waves[g->zone]) + " drones";
        text("Personal best   /   " + best, C, a + 20, 20, dim, 2, .5);
      }
      bool next = g->win && g->mode == 1 && g->job < 8;
      button(x + 8, a + 46, w - 20, 73, next ? "NEXT JOB" : "PLAY AGAIN", next ? B_SKIP : B_RESET, true);
      if (g->mode == 1) {
        button(x + 8, a + 139, w * .5 - 17, 70, "CONTRACTS", B_JOBS);
        button(C + 8, a + 139, w * .5 - 20, 70, "MAIN MENU", B_HOME);
      } else
        button(x + 8, a + 139, w - 20, 70, "MAIN MENU", B_HOME);
    }
  } else if (g->screen == SETTING) {
    w = 720;
    x = C - w / 2;
    panel("SETTINGS");
    const char *ql[] = {"ULTRA", "MAX FPS", "NATIVE"}, *sens[] = {"LOW", "MEDIUM", "HIGH", "VERY HIGH"};
    const char *keys[] = {"Graphics",     "Look sensitivity",    "Sound effects",
                          "Camera shake", "Invert vertical aim", "Control hints"};
    string values[] = {ql[s.quality],           sens[s.sens],
                       s.muted ? "OFF" : "ON",  s.shake ? "ON" : "OFF",
                       s.invert ? "ON" : "OFF", s.tips ? "ON" : "OFF"};
    int actions[] = {B_QUALITY, B_SENS, B_MUTE, B_SHAKE, B_INVERT, B_TIPS};
    for (int j = 0; j < 6; j++) {
      float a = ty + 39 + j * 63;
      rect(x + 10, a, w - 20, 55, slate, .9);
      text(keys[j], x + 31, a + 36, 23, bone, 2);
      text(values[j], x + w - 66, a + 36, 25, lime, 1, 1);
      chevron(x + w - 36, a + 28, 7, 3, bone);
      region(x + 8, a - 4, w - 12, 62, actions[j]);
    }
    text(s.quality == 0   ? "Detailed visuals with adaptive resolution."
         : s.quality == 1 ? "Adaptive resolution prioritizes frame rate."
                          : "Renders at display resolution. May lower FPS.",
         C, ty + 461, 19, dim, 2, .5);
  } else if (g->screen == GUIDE) {
    panel("HOW TO PLAY");
    const char *keys[] = {"MOVE",  "AIM",  "FIRE",      "JET",     "GRAPPLE",
                          "TOOLS", "LIFT", "SLOW TIME", "DEMOLISH"};
    const char *lines[] = {"Drag on the left to run in any direction.",
                           "Swipe on the right. You can also aim while firing.",
                           "Hold the large button to repeat shots.",
                           "Hold the double arrows to fly. Release to refuel.",
                           "Hold the hook to pull yourself to a wall or roof.",
                           "Tap the tool name below to change weapons.",
                           "Tap to lift a car or wall. Tap again to throw.",
                           "In Free Play, tap the clock for quarter speed.",
                           "Hit low floors and orange fuel cells to start a collapse."};
    for (int j = 0; j < 9; j++) {
      float a = ty + 43 + j * 40;
      text(keys[j], x + 13, a, 24, lime, 1);
      text(lines[j], x + 163, a, 19, bone, 2);
    }
    button(x + 12, ty + 400, w - 25, 64, "GOT IT", B_BACK, true);
  } else if (g->screen == ARSENAL) {
    panel("TOOLS");
    float cellw = (w - 32) / 2;
    for (int j = 0; j < TOOLS; j++) {
      float u = x + 10 + (cellw + 12) * (j % 2), a = ty + 44 + 129 * (j / 2);
      bool selected = g->tool == j;
      rect(u, a, cellw, 115, selected ? lime : slate, .99f, 6);
      circle(u + 51, a + 58, 32, ink);
      toolIcon(u + 51, a + 58, j, toolCol[j]);
      text(toolName[j], u + 102, a + 53, 32, selected ? ink : bone, 1);
      text(toolDesc[j], u + 102, a + 84, 19, selected ? slate : dim, 2);
      region(u, a, cellw, 115, B_TOOL + j);
    }
    text("Unlimited ammo    /    Hold fire to repeat", C, ty + 467, 19, dim, 2, .5);
  } else if (g->screen == SELECT) {
    w = min(976.f, W - 134);
    x = C - w / 2;
    panel("CONTRACTS", 602);
    float cw = (w - 44) / 3;
    for (int j = 0; j < 9; j++) {
      float u = x + 10 + (cw + 12) * (j / 3), a = ty + 76 + 101 * (j % 3);
      if (j % 3 == 0)
        text(zoneCaps[j / 3], u + 4, ty + 56, 19, dim, 3);
      bool current = s.mission == j;
      rect(u, a, cw, 89, current ? lime : slate);
      text(two(j + 1) + "   " + jobs[j].title, u + 13, a + 40, 27, current ? ink : bone, 1);
      string note = (s.won & (1 << j)) ? ("BEST   " + timer(s.best[j] * .01f))
                    : jobs[j].seconds  ? timer(jobs[j].seconds)
                                       : "NO TIMER";
      text(note, u + 14, a + 69, 17, current ? slate : dim, 3);
      region(u, a, cw, 90, B_JOB + j);
    }
    text(jobs[s.mission].detail, C, ty + 417, 21, bone, 2, .5);
    button(x + 11, ty + 447, w - 25, 66, "START JOB", B_PLAY, true);
  }
}
void UI::markers() {
  bool hunt = g->hostile() || g->isHunt();
  int goal = g->mode == 1 ? jobs[g->job].goal : -1;
  auto tag = [&](V a, u32 color, float radius, bool edge) {
    float u, vv;
    bool shown = g->cam.project(a, u, vv);
    if (!shown || fabsf(u) > .854f || fabsf(vv) > .68f) {
      if (!edge)
        return;
      if (!shown) {
        u = u >= 0 ? 1 : -1;
        vv = limit(vv * .025f, -.65f, .65f);
      }
      float d = max(fabsf(u) / .79f, fabsf(vv) / .61f);
      u /= max(.01f, d);
      vv /= max(.01f, d);
      float x = C + u * C, y = H * .5f * (1 + vv), angle = atan2f(vv * H, u * W);
      auto arrow = [&](float f, float r) {
        return p(x + cosf(angle + f) * r, y + sinf(angle + f) * r, pack(color, .97f));
      };
      circle(x, y, 15, ink, .64f);
      tri(arrow(0, 10), arrow(2.4f, 8), arrow(-2.4f, 8));
      return;
    }
    float x = C * (1 + u), y = H * .5f * (1 + vv);
    if (hypotf(C - x, H * .5f - y) < 18)
      return;
    diamond(x, y, radius, 6, ink, .82f);
    diamond(x, y, radius, 3, color);
  };
  if (g->mode == 4 && g->ringDelay <= 0)
    tag(g->ringCenter(), aqua, 9, true);
  if (hunt)
    for (auto &b : g->bots)
      if (!b.dead)
        tag(b.p + Y * 1.85f, b.timer < 1.15f ? 0xff4b25 : lime, 11, true);
  if (goal == SALVAGE || goal == CARGO) {
    V best{};
    float dist = 1e6;
    auto one = [&](V a) {
      float d = (a - g->eye).len();
      if (d < dist) {
        best = a;
        dist = d;
      }
      if (d < 58)
        tag(a, lime, 10, false);
    };
    if (goal == SALVAGE) {
      for (auto &t : g->island.towers)
        if (t.has(t.core()))
          one(t.beacon() + Y * 1.9f);
    } else
      for (auto &p : g->island.props)
        if (p.live && p.type == FUEL)
          one(p.shape.p + Y * 2.2f);
    if (dist < 1e6)
      tag(best, aqua, 14, true);
  }
}
void UI::hud() {
  float mid = H * .5f, ay = H - 146, ax = L + 109, fx = R - 114, fy = H - 173;
  if (g->hurt > .02f) {
    for (int i : {0, 1})
      grad(i ? W - 230 : 0, 0, 230, H, 0xff2112, i ? 0 : g->hurt, i ? g->hurt : 0);
  }
  grad(0, 0, W, 131, ink, .47, 0, true);
  grad(0, H - 137, W, 137, ink, 0, .32, true);
  markers();
  // Score, mode and run target
  rect(L, 24, 237, 73, ink, .85, 7);
  rect(L, 24, 5, 73, lime, 1, 7);
  text("SCORE", L + 21, 48, 15, dim, 3, 0, 1, 1.7);
  text(number(g->score), L + 19, 86, 43 + g->pulse * 15, bone, 0);
  if (g->combo > 1 && g->chain > 0) {
    rect(L + 4, 105, 156, 38, ink, .86, 4);
    rect(L + 4, 141, 156 * limit(g->chain / 2.14f), 3, orange);
    text(std::to_string(g->combo) + "  COMBO", L + 20, 133, 25, lime, 1);
  }
  if (g->mode != 0) {
    string info;
    if (g->mode == 1) {
      auto &job = jobs[g->job];
      info = string(job.title) + "     " + number(g->progress()) + " / " + number(job.need);
    } else if (g->mode == 4)
      info = std::to_string(g->rings) + " RINGS   /   " + timer(g->clock);
    else if (g->mode == 3)
      info = "WAVE " + two(g->wave) + "    /    " + std::to_string(g->kills) + " DOWN";
    else
      info = "BLITZ   /   " + timer(g->clock);
    float width = max(205.f, length(info, 28, 1) + 56);
    rect(C - width * .5f, 23, width, 51, ink, .87f, 6);
    text(info, C, 58, 28, bone, 1, .5);
    if (g->timed() && g->mode == 1) {
      rect(C - 60, 74, 120, 38, ink, .95);
      text(timer(g->clock), C, 102, 25, g->clock < 12 ? orange : lime, 2, .5);
    }
    if (g->hostile()) {
      float cy = g->mode == 1 ? 120 : 81;
      rect(C - 79, cy, 158, 20, ink, .81);
      for (int j = 0; j < 5; j++)
        rect(C - 73 + j * 30, cy + 5, 26, 10, j < g->health ? aqua : 0x674753, 1, 3);
    }
  }
  square(R - 28, 54, B_PAUSE);
  if (g->fps > 0) {
    string s = std::to_string(int(g->fps + .5f)) + " FPS";
    rect(R - 177, 32, 104, 44, ink, .76, 4);
    text(s, R - 123, 61, 20, lime, 2, .5);
  }
  if (g->mode == 0) {
    float tx = R - 44, ty = 140;
    rect(tx - 44, ty - 27, 88, 55, ink, .81, 5);
    u32 color = g->slow ? aqua : bone;
    arc(tx - 20, ty, 12, 2.8f, color);
    line(tx - 20, ty, tx - 20, ty - 7, 2.5, color);
    line(tx - 20, ty, tx - 14, ty + 2, 2.5, color);
    text(g->slow ? "1/4" : "1x", tx + 15, ty + 8, 23, color, 1, .5);
    region(tx - 49, ty - 32, 98, 65, B_TIME);
  }
  if (g->info.left > 0) {
    float a = limit(g->info.left * 3.7f), z = length(g->info.line, 21, 2);
    float y = g->mode == 1 && g->hostile() ? 179 : 152;
    rect(C - z * .5f - 19, y - 28, z + 38, 42, ink, .83f * a, 6);
    text(g->info.line, C, y, 21, g->info.color, 2, .5, a);
  }
  // Reticle
  float gap = 8 + g->recoil * 8;
  for (int j = 0; j < 4; j++) {
    float dx = cosf(j * PI / 2), dy = sinf(j * PI / 2);
    for (int pass : {0, 1})
      line(C + dx * gap, mid + dy * gap, C + dx * (gap + 9), mid + dy * (gap + 9), pass ? 2.3f : 5,
           pass ? bone : ink, pass ? 1 : .73f);
    if (g->hitTime > 0) {
      float xx = dx - dy, yy = dy + dx;
      line(C + xx * 10, mid + yy * 10, C + xx * 17, mid + yy * 17, 3, lime);
    }
  }
  circle(C, mid, 3.5f, ink, .7);
  circle(C, mid, 2, bone);
  // Floating movement stick
  for (auto &f : g->fingers)
    if (f.mode == MOVE) {
      ax = f.startX;
      ay = f.startY;
    }
  circle(ax, ay, 79, ink, .28f);
  arc(ax, ay, 79, 2.5f, bone, .47f);
  for (int k = 0; k < 4; k++) {
    float a = k * PI * .5;
    arc(ax, ay, 71, 4, bone, .59f, a - .14f, .28f, 6);
  }
  circle(ax + g->moveX * 55, ay + g->moveY * 55, 34, bone, .53f);
  arc(ax + g->moveX * 55, ay + g->moveY * 55, 34, 2, bone, .82);
  // Fire, jet, grapple
  float jx = R - 235, jy = H - 93, hx = R - 45, hy = H - 314;
  auto pad = [&](float x, float y, float r, bool lit, u32 color) {
    circle(x, y, r + 3, ink, .36);
    circle(x, y, r - 5, lit ? color : ink, lit ? .87 : .61f);
    arc(x, y, r, 2.5f, color, .93);
  };
  pad(fx, fy, 67, g->held, lime);
  arc(fx, fy, 61, 5, lime, .95f, -PI / 2, TAU * (1 - limit(g->cool / delay[g->tool])));
  u32 fc = g->held ? ink : lime;
  arc(fx, fy, 21, 4, fc);
  for (int i = 0; i < 4; i++) {
    float a = i * PI * .5;
    line(fx + cosf(a) * 14, fy + sinf(a) * 14, fx + cosf(a) * 31, fy + sinf(a) * 31, 4, fc);
  }
  circle(fx, fy, 5, fc);
  pad(jx, jy, 49, g->thrust, bone);
  arc(jx, jy, 44, 4, aqua, .97, -PI / 2, TAU * g->boost);
  for (int z : {-1, 1})
    for (int i : {-1, 1})
      line(jx + i * 15, jy + z * 7 + 6, jx, jy + z * 7 - 5, 5, g->thrust ? ink : bone);
  pad(hx, hy, 47, g->anchored, bone);
  u32 hc = g->anchored ? ink : bone;
  arc(hx, hy + 7, 14, 4, hc, 1, 0, PI + .25);
  line(hx + 12, hy + 7, hx + 12, hy - 10, 4, hc);
  line(hx - 13, hy + 3, hx - 7, hy + 9, 4, hc);
  arc(hx + 12, hy - 15, 7, 3.4f, hc);
  float gx = R - 170, gy = H - 321;
  bool loaded = g->magnet.live();
  pad(gx, gy, 45, loaded, aqua);
  u32 mark = loaded ? ink : aqua;
  if (!loaded) {
    arc(gx, gy + 1, 16, 6, mark, 1, 0, PI);
    for (float i : {-1.f, 1.f}) {
      line(gx + i * 13, gy + 1, gx + i * 13, gy - 12, 6, mark);
      line(gx + i * 13, gy - 15, gx + i * 13, gy - 21, 6, mark);
    }
  } else {
    for (float i : {-1.f, 1.f})
      line(gx, gy - 17, gx + i * 15, gy, 5, mark);
    line(gx, gy - 17, gx, gy + 8, 5, mark);
    circle(gx, gy + 15, 5, mark);
  }
  region(gx - 55, gy - 56, 110, 112, B_LIFT);
  rect(gx - 39, gy - 78, 78, 26, ink, .79f, 3);
  text(loaded ? "THROW" : "LIFT", gx, gy - 58, 19, aqua, 1, .5, 1, 1);
  float sx = C - 132, by = H - 93;
  rect(sx, by, 260, 66, ink, .89f, 7);
  region(sx - 6, by - 7, 280, 86, B_ARM);
  toolIcon(sx + 39, by + 33, g->tool, toolCol[g->tool]);
  text(toolName[g->tool], sx + 80, by + 43, 29, bone, 1);
  for (int i = 0; i < 3; i++)
    rect(sx + 228, by + 24 + i * 8, 15, 3, lime);
  if (g->save.tips && g->elapsed < 16.f && g->mode == 0) {
    auto hint = [&](const string &s, float x, float y) {
      float w = length(s, 18, 2);
      rect(x - w / 2 - 8, y - 20, w + 16, 27, ink, .74, 3);
      text(s, x, y, 18, bone, 2, .5);
    };
    if (!g->usedMove)
      hint("MOVE", ax, ay - 96);
    if (!g->usedAim && g->info.left <= 0)
      hint("SWIPE TO AIM", C, mid + 78);
    if (!g->toolUsed)
      hint("FIRE", fx, fy + 97);
    if (!g->usedJet)
      hint("JET", jx, jy - 66);
    hint("GRAPPLE", hx - 20, hy - 62);
    hint("TOOLS", C, by - 13);
  }
}

void Game::back() {
  sound(S_CLICK);
  switch (screen) {
  case HOME:
    leave = true;
    break;
  case PLAY:
    change(PAUSE);
    break;
  case GUIDE:
  case SETTING:
    change(previous);
    break;
  case ARSENAL:
  case PAUSE:
    change(PLAY);
    break;
  case SELECT:
  case RESULT:
    home();
    break;
  }
}
void Game::menu(float x, float y) {
  int b = overlay.hit(x, y);
  if (!b)
    return;
  sound(S_CLICK, .59f);
  if (b >= B_JOB && b < B_JOB + 9) {
    save.mission = b - B_JOB;
    if (save.map != save.mission / 3) {
      zone = save.map = save.mission / 3;
      island.build(zone);
    }
    saveDue = true;
    return;
  }
  if (b >= B_TOOL && b < B_TOOL + TOOLS) {
    pickTool(b - B_TOOL);
    change(PLAY);
    return;
  }
  if (b >= B_MODE && b <= B_MODE4) {
    save.mode = mode = b - B_MODE;
    if (mode == 1 && zone != save.mission / 3) {
      zone = save.map = save.mission / 3;
      island.build(zone);
    }
    saveDue = true;
    return;
  }
  switch (b) {
  case B_RAIN:
    save.rain ^= 1;
    break;
  case B_LIFT:
    switchMagnet();
    return;
  case B_TIME:
    if (mode == 0) {
      slow = !slow;
      toast(slow ? "SLOW MOTION" : "FULL SPEED", 0x76fffa, slow ? .59f : 1.12f);
    }
    return;
  case B_PAUSE:
    change(PAUSE);
    break;
  case B_GUIDE:
    previous = screen;
    change(GUIDE);
    break;
  case B_OPTIONS:
    previous = screen;
    change(SETTING);
    break;
  case B_ARM:
    change(ARSENAL);
    break;
  case B_PLAY:
    if (save.mode == 1 && screen == HOME)
      change(SELECT);
    else
      start();
    break;
  case B_BACK:
    back();
    break;
  case B_SKIP:
    save.mission = min(8, job + 1);
    start();
    break;
  case B_RESET:
    start();
    break;
  case B_HOME:
    home();
    break;
  case B_JOBS:
    home();
    change(SELECT);
    break;
  case B_NEXT:
  case B_PREV:
    zone = save.map = (save.map + (b == B_NEXT ? 1 : 2)) % 3;
    island.build(zone);
    break;
  case B_QUALITY:
    save.quality = (save.quality + 1) % 3;
    break;
  case B_SENS:
    save.sens = (save.sens + 1) % 4;
    break;
  case B_MUTE:
    save.muted ^= 1;
    break;
  case B_SHAKE:
    save.shake ^= 1;
    break;
  case B_INVERT:
    save.invert ^= 1;
    break;
  case B_TIPS:
    save.tips ^= 1;
    break;
  }
  saveDue = true;
}
void Game::input(int action, int id, float x, float y) {
  if (action == 3) {
    resetInput();
    return;
  }
  if (screen == PLAY && clearTime > 0)
    return;
  if (id < 0 || id >= 32)
    return;
  Finger &q = fingers[id];
  float r = W - max(48.f, W * .048f);
  if (action == 0) {
    q = {UI_TOUCH, x, y, x, y};
    if (screen != PLAY || overlay.hit(x, y) != B_NO) {
      menu(x, y);
      overlay.scene(*this);
      return;
    }
    auto near = [&](float a, float b, float radius) { return sq(x - a) + sq(y - b) < sq(radius); };
    if (near(r - 114, H - 173, 83)) {
      q.mode = TRIGGER;
      held = quick = true;
    } else if (near(r - 235, H - 93, 67)) {
      q.mode = BOOST;
      thrust = usedJet = true;
    } else if (near(r - 45, H - 314, 68)) {
      q.mode = HOOK;
      grip = true;
    } else if (x < .395f * W) {
      q.mode = MOVE;
      q.startX = limit(x, 66, W * .395f);
      q.startY = limit(y, 96, H - 69);
    } else
      q.mode = AIM;
  } else if (action == 2 && screen == PLAY) {
    float dx = x - q.x, dy = y - q.y;
    if (q.mode == MOVE) {
      float ax = x - q.startX, ay = y - q.startY, mag = max(60.f, hypotf(ax, ay));
      moveX = ax / mag;
      moveY = ay / mag;
      if (mag > 60) {
        q.startX = x - 60 * moveX;
        q.startY = y - 60 * moveY;
      }
      if (sq(ax) + sq(ay) > 400)
        usedMove = true;
    } else if (q.mode == TRIGGER || q.mode == AIM || q.mode == HOOK || q.mode == BOOST) {
      constexpr float sensitivity[] = {.00235f, .00355f, .0049f, .0063f};
      float factor = sensitivity[save.sens] * (q.mode == AIM ? 1.f : .83f);
      yaw += dx * factor;
      pitch = limit(pitch + (save.invert ? 1 : -1) * dy * factor, -1.47f, 1.48f);
      if (sq(x - q.startX) + sq(y - q.startY) > 100)
        usedAim = true;
    }
    q.x = x;
    q.y = y;
  } else if (action == 1) {
    if (q.mode == MOVE)
      moveX = moveY = 0;
    if (q.mode == TRIGGER) {
      held = false;
      if (cool > 0)
        quick = false;
    }
    if (q.mode == BOOST)
      thrust = false;
    if (q.mode == HOOK)
      grip = anchored = false;
    q.mode = NONE;
  }
}
void layout(Game &g, int w, int h) {
  float scale = max(720.f / h, 1100.f / w);
  g.W = w * scale;
  g.H = h * scale;
}
#ifndef BREAKTIDE_LOGIC_ONLY
void paint(Game &g, Render &r, int w, int h, float q) {
  layout(g, w, h);
  g.present();
  overlay.scene(g);
  r.resize(w, h, q);
  r.scene(g.cam, g.zone, g.time, g.island, g.save.quality == 1, g.motion, g.weapon, g.flash, g.flashPower,
          g.save.rain != 0);
  r.overlay(overlay.v, g.W, g.H);
}
#endif
