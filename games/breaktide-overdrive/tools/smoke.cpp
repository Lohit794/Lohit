// Generate eight volumetric smoke and fire sprites in advance. Red and green are
// directional light and self-emission, blue is optical depth, alpha is coverage.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <cstdint>
using namespace std;
constexpr int N = 384;
uint8_t pixels[8][N][N][4];
float sat(float a) {
  return clamp(a, 0.f, 1.f);
}
float smooth(float x) {
  return x * x * (3 - 2 * x);
}
float mix(float a, float b, float t) {
  return a + (b - a) * t;
}
float randv(int x, int y, int z) {
  uint32_t a = x * 1173u + y * 334237u + z * 7725127u;
  a = (a ^ (a >> 16)) * 0x7feb352du;
  a = (a ^ (a >> 15)) * 0x846ca68bu;
  return ((a ^ (a >> 16)) & 0xffffff) / 16777216.f;
}
float noise(float x, float y, float z) {
  int i = floorf(x), j = floorf(y), k = floorf(z);
  float u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
  auto m = [&](int l) {
    return mix(mix(randv(i, j, l), randv(i + 1, j, l), u),
               mix(randv(i, j + 1, l), randv(i + 1, j + 1, l), u), v);
  };
  return mix(m(k), m(k + 1), w);
}
float density(float x, float y, float z, int f) {
  float r = x * x + y * y + z * z;
  if (r > .96f)
    return 0;
  float a = x * 2.43f + f * 71.3f, b = y * 2.43f - f * 34.8f, c = z * 2.43f + f * 7.34f;
  float u = noise(a, b, c), v = noise(c + 2.6f, a, b);
  a += v * .83f;
  b += u * .82f;
  float n = 0, scale = 1;
  for (int i = 0; i < 6; i++) {
    float val = noise(a, b, c);
    n += scale * (.34f - fabsf(val - .5f) * 1.31f);
    float t = a;
    a = b * 2.14f + .79f;
    b = c * 2.04f;
    c = t * 2.023f;
    scale *= .55f;
  }
  return sat((.47f + u * .29f + n * .39f - sqrtf(r)) * 4.5f) * sat((.97f - r) * 5);
}
int main() {
#pragma omp parallel for collapse(2) schedule(dynamic)
  for (int m = 0; m < 8; m++)
    for (int j = 0; j < N; j++)
      for (int i = 0; i < N; i++) {
        float x = 2.f * (i + .5f) / N - 1, y = 2.f * (j + .5f) / N - 1;
        float trans = 1, L = 0, em = 0, depth = 0;
        if (x * x + y * y < .99f)
          for (int k = 0; k < 57; k++) {
            float z = .99f - 2.f * k / 57.f, d = density(x, y, z, m);
            if (d <= .002f)
              continue;
            float a = trans * d * .164f;
            float occ = density(x - .046f, y + .083f, z + .058f, m) +
                        density(x - .119f, y + .22f, z + .16f, m) * .54f;
            float glow = (d * .55f + noise(x * 5 + m * 5, y * 5, z * 5) * .62f) *
                         (1.f - .53f * (x * x + y * y + z * z));
            L += a * (.16f + .71f * expf(-1.7f * occ) + .16f * y + .10f * z);
            em += a * glow;
            depth += a * z;
            trans -= a;
            if (trans < .005f)
              break;
          }
        float inv = 1.f / max(.001f, 1.f - trans);
        auto &p = pixels[m][j][i];
        p[0] = sat(L * inv) * 255;
        p[1] = sat(em * inv) * 255;
        p[2] = sat(depth * inv + .12f) * 255;
        p[3] = sat(1 - trans) * 255;
      }
  FILE *f = fopen("assets/pyro.bt", "wb");
  fwrite(pixels, 1, sizeof pixels, f);
  fclose(f);
}
