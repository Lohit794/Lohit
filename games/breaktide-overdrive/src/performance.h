#pragma once
#include "game.h"
#include <cstddef>
// The display paces frames. Only scene resolution adapts, never the UI or simulation rate.
struct Pacing {
  float target = 60.f, total = 0, hold = 0;
  bool playing = false;
  int frames = 0, quality = -1, level = 0;
  void reset() {
    frames = level = 0;
    total = hold = 0;
    quality = -1;
    playing = false;
  }
  float update(Game &g, int h, float delta) {
    if (playing != (g.screen == PLAY)) {
      playing = g.screen == PLAY;
      total = 0;
      frames = 0;
      hold = .9f;
      g.fps = 0;
    }
    if (quality != g.save.quality) {
      quality = g.save.quality;
      level = 0;
      hold = .95f;
      frames = 0;
      total = 0;
    }
    if (delta > 0 && delta < .5f) {
      total += delta;
      frames++;
      hold -= delta;
      if (total >= .62f) {
        g.fps = float(frames) / total;
        if (g.screen == PLAY && hold <= 0) {
          if (g.fps < target * .84f && level < 4) {
            ++level;
            hold = 1.07f;
          } else if (g.fps > target * .977f && level > 0) {
            --level;
            hold = 3.3f;
          }
        }
        frames = 0;
        total = 0;
      }
    }
    if (quality == 2)
      return 1.f;
    float desired = quality == 0 ? min(1440.f, float(h)) : min(900.f, float(h));
    float base = desired / h;
    float lo = min(base, max((quality == 0 ? 780.f : 540.f) / h, base * .62f));
    return max(lo, base * (1.f - level * .092f));
  }
};
struct Progress {
  string path;
  void read(Game &g) {
    FILE *f = fopen(path.c_str(), "rb");
    if (!f)
      return;
    Save t;
    size_t size = fread(&t, 1, sizeof(t), f);
    bool ok = size == sizeof(t) || size == offsetof(Save, rain);
    fclose(f);
    if (ok && t.magic == g.save.magic && t.map >= 0 && t.map < 3 && t.mode >= 0 && t.mode < 5 &&
        t.rain >= 0 && t.rain <= 1 && t.mission >= 0 && t.mission < 9 && t.quality >= 0 && t.quality < 3 &&
        t.sens >= 0 && t.sens < 4)
      g.save = t;
  }
  void write(Game &g) {
    string tmp = path + ".tmp";
    FILE *f = fopen(tmp.c_str(), "wb");
    if (f) {
      bool ok = fwrite(&g.save, sizeof(Save), 1, f) == 1;
      if (fclose(f) == 0 && ok && rename(tmp.c_str(), path.c_str()) == 0)
        g.saveDue = false;
    }
  }
};
