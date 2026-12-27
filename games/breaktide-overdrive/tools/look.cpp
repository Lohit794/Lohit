#include "egl.h"
#include "ui.h"
void sound(int, float) {
}
int main(int argc, char **argv) {
  Surface s;
  Render r;
  int w = argc > 1 ? atoi(argv[1]) : 1440, h = argc > 2 ? atoi(argv[2]) : 720;
  vector<char> t(2048 * 1024);
  if (!s.open(0, w, h)) {
    logit("EGL %x", eglGetError());
    return 1;
  }
  auto *f = fopen("assets/types.bin", "rb");
  if (!f)
    return 1;
  if (fread(t.data(), 1, t.size(), f) != t.size())
    return 1;
  fclose(f);
  if (!r.setup(t.data()))
    return 1;
  Game g;
  g.time = 2;
  g.home();
  auto pic = [&](const char *name) {
    paint(g, r, w, h, argc > 3 ? atof(argv[3]) : 1.f);
    string file = string("build/") + name + ".ppm";
    snapshot(file.c_str(), w, h);
  };
  pic("menu");
  g.screen = GUIDE;
  pic("guide");
  g.screen = SETTING;
  pic("settings");
  g.screen = SELECT;
  pic("contracts");
  g.start();
  pic("play");
  logit("Visible starting instances: %d / %d", r.visible.count, r.fixed.count);
  g.screen = ARSENAL;
  pic("tools");
  g.screen = PAUSE;
  pic("pause");
  g.screen = PLAY;
  g.held = true;
  for (int i = 0; i < 270; i++) {
    g.advance(1.f / 60);
    if (i == 26)
      pic("boom");
    if (i == 88)
      pic("boom2");
    if (i == 266)
      pic("after");
  }
  logit("score %d towers %d chips %zu", g.score, g.towers, g.chips.size());
  g.save.map = 2;
  g.save.mode = 3;
  g.start();
  pic("siege");
  g.finish(false);
  pic("result");
  g.save.map = 1;
  g.save.mode = 0;
  g.start();
  g.tool = PULSE;
  g.thrust = true;
  for (int j = 0; j < 117; j++)
    g.advance(1.f / 60);
  g.pitch = -.56;
  pic("jet");
  g.save.map = 0;
  g.start();
  g.eye = {.3f, 1.92f, 18.5f};
  g.yaw = -.082f;
  g.pitch = .333f;
  for (int j = 0; j < 173; j++) {
    g.held = j >= 41 && j < 50;
    g.advance(1.f / 60);
    if (j == 37)
      pic("tram");
    if (j == 75)
      pic("derail");
    if (j == 116)
      pic("derail2");
  }
  logit("tram score %d", g.score);
}
