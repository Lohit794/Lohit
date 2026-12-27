// Exercise the real shaders and compare the optimized view with a full-city draw.
#include "egl.h"
#include "ui.h"
#include <cassert>
void sound(int, float) {
}
int main() {
  constexpr int w = 1080, h = 486;
  Surface s;
  assert(s.open(0, w, h));
  Render r;
  vector<unsigned char> atlas(2048 * 1024);
  assert(readTexture("types.bin", atlas.data(), int(atlas.size())));
  assert(r.setup(atlas.data()));
  Game g;
  g.home();
  g.save.tips = 0;
  vector<uint8_t> a(w * h * 4), b(w * h * 4);
  auto grab = [&](vector<uint8_t> &p, float q) {
    paint(g, r, w, h, q);
    glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, p.data());
    assert(glGetError() == GL_NO_ERROR);
    auto result = std::minmax_element(p.begin(), p.end());
    assert(*result.first < 80 && *result.second > 205);
  };
  for (int map = 0; map < 3; map++) {
    g.save.map = map;
    g.save.mode = map == 2 ? 3 : 0;
    g.start();
    for (int j = 0; j < 6; j++) {
      g.tool = j;
      g.yaw = -.621f + j * .56f;
      g.pitch = .196f - j * .098f;
      if (j >= 3)
        g.eye.y = 22.f;
      g.save.quality = j % 3;
      g.save.rain = (j + map) % 2;
      float scale = j % 3 == 1 ? .75f : 1.f;
      g.fps = 93;
      if (j == 4) {
        g.blast({-6.5f, 2, 0}, 4.f, ROCKET);
        g.blast(g.island.towers[1].bounds().p, 6.1f, ROCKET);
        for (int t = 0; t < 25; t++)
          g.advance(1.f / 120);
      }
      grab(a, scale);
      int n = r.fullView ? r.fixed.count : r.visible.count;
      r.fullView = true;
      grab(b, scale);
      unsigned changed = 0;
      for (size_t i = 0; i < a.size(); i += 4) {
        int delta = 0;
        for (int k = 0; k < 3; k++)
          delta += abs(int(a[i + k]) - int(b[i + k]));
        changed += (delta > 90);
      }
      logit("%s tool %d, %d / %d drawn. Large pixel differences %u / %d", zoneCaps[map], j, n,
            r.fixed.count, changed, w * h);
      assert(changed < unsigned(w * h) / 100);
    }
  }
  logit("PASS / 3 districts, 6 tools, 3 graphics profiles, occlusion comparison, GLES readback");
}
