#pragma once
#include "base.h"
struct Mesh {
  vector<Vertex> verts;
  vector<uint16_t> idx;
  int add(V p, V n, float u, float v) {
    verts.push_back({p.x, p.y, p.z, n.x, n.y, n.z, u, v});
    return int(verts.size()) - 1;
  }
  void tri(int i, int j, int k) {
    idx.push_back(uint16_t(i));
    idx.push_back(uint16_t(j));
    idx.push_back(uint16_t(k));
  }
  void quad(V a, V b, V c, V d, V norm) {
    if (dot(cross(b - a, c - a), norm) < 0)
      std::swap(a, c);
    int o = add(a, norm, 0, 0);
    add(b, norm, 1, 0);
    add(c, norm, 1, 1);
    add(d, norm, 0, 1);
    tri(o, o + 1, o + 2);
    tri(o + 2, o + 3, o);
  }
  void cube(float cut, bool slope = false) {
    float k = .5f - cut;
    auto warp = [&](V a) { return slope && a.y > 0 ? a * V{.89f, 1, .66f} - Z * .03f : a; };
    for (int j = 0; j < 6; j++) {
      V n = (j / 2 == 0   ? X
             : j / 2 == 1 ? Y
                          : Z) *
            (j % 2 ? -1.f : 1.f),
        v = j / 2 == 1 ? Z : Y, u = cross(v, n);
      V a = n * .5f;
      V A = warp(a - u * k - v * k), B = warp(a + u * k - v * k), C = warp(a + u * k + v * k),
        D = warp(a - u * k + v * k);
      quad(A, B, C, D, cross(B - A, C - A).norm());
    }
    if (cut <= 0)
      return;
    V ax[3] = {X, Y, Z};
    for (int t = 0; t < 3; t++)
      for (int i : {-1, 1})
        for (int j : {-1, 1}) {
          V a = ax[t] * i, b = ax[(t + 1) % 3] * j, c = ax[(t + 2) % 3] * k;
          V p = a * .5f + b * k, q = a * k + b * .5f;
          quad(p - c, q - c, q + c, p + c, (a + b).norm());
        }
    for (int i : {-1, 1})
      for (int j : {-1, 1})
        for (int t : {-1, 1}) {
          V p = V{float(i), float(j), float(t)}, n = p.norm();
          int x = add(p * k + X * (cut * i), n, .5f, 0);
          add(p * k + Y * (cut * j), n, 0, 1);
          add(p * k + Z * (cut * t), n, 1, 1);
          if (i * j * t > 0)
            tri(x, x + 1, x + 2);
          else
            tri(x, x + 2, x + 1);
        }
  }
  void cylinder() {
    int count = 16;
    for (int i = 0; i <= count; i++) {
      float a = TAU * i / count;
      V n{cosf(a), 0, sinf(a)};
      float rs[] = {.45, .49, .5, .5, .49, .45}, ys[] = {-.5, -.486, -.46, .46, .486, .5};
      for (int k = 0; k < 6; k++) {
        V nn = (n + Y * (k == 0 ? -1.5f : k == 5 ? 1.5f : k == 1 ? -.5f : k == 4 ? .5f : 0)).norm();
        int o = add(n * rs[k] + Y * ys[k], nn, float(i) / count, ys[k] + .5f);
        if (i && k) {
          tri(o - 7, o - 6, o);
          tri(o - 7, o, o - 1);
        }
      }
    }
    for (int side : {-1, 1}) {
      V p = Y * (.5f * side);
      int o = add(p, Y * side, .5f, .5f);
      for (int i = 0; i <= count; i++) {
        float a = TAU * i / count;
        V n{cosf(a), 0, sinf(a)};
        int k = add(p + n * .45f, Y * side, n.x * .5f + .5f, n.z * .5f + .5f);
        if (i) {
          if (side == 1)
            tri(o, k, k - 1);
          else
            tri(o, k - 1, k);
        }
      }
    }
  }
  void leaf() {
    for (int j = 0; j < 7; j++) {
      float t = j / 6.f, f = .09f + .88f * powf(max(0.f, sinf(PI * t)), .64f);
      for (int k = 0; k < 3; k++) {
        float d = (k - 1.f);
        V a{.5f * f * d, t * (1 - t) * 2.4f - .23f * d * d * f, t - .5f};
        int i = add(a, V{d * .4f, 1, .6f * (t - .5f)}.norm(), t, k * .5f);
        if (k && j) {
          tri(i - 4, i - 1, i);
          tri(i - 4, i, i - 3);
          tri(i, i - 1, i - 4);
          tri(i - 3, i, i - 4);
        }
      }
    }
  }
  void stone() {
    V ring[8];
    Random rng{39485};
    for (int j = 0; j < 8; j++) {
      float a = j * TAU / 8;
      ring[j] = {.5f * cosf(a), rng.get(-.28f, .28f), .5f * sinf(a)};
    }
    for (float s : {1.f, -1.f})
      for (int i = 0; i < 8; i++) {
        V a = {.07f * s, .5f * s, -.08f}, b = ring[i], c = ring[(i + 1) % 8];
        if (s == 1)
          std::swap(b, c);
        V n = cross(b - a, c - a).norm();
        int o = add(a, n, .5f, 1);
        add(b, n, 0, 0);
        add(c, n, 1, 0);
        tri(o, o + 1, o + 2);
      }
  }
  void build(int type) {
    switch (type) {
    case 0:
      cube(0);
      break;
    case 1:
      cylinder();
      break;
    case 2:
      cube(.092f);
      break;
    case 3:
      cube(0, true);
      break;
    case 4:
      leaf();
      break;
    case 5:
      stone();
      break;
    case 6:
      quad({-.5f, -.5f, 0}, {.5f, -.5f, 0}, {.5f, .5f, 0}, {-.5f, .5f, 0}, Z);
      break;
    }
  }
};
struct Piece {
  GLuint vao = 0, buf = 0;
  GLsizei count = 0;
};
struct GpuBatch {
  Piece prim[7];
  int count = 0;
};
#ifdef __ANDROID__
#include <android/asset_manager.h>
static AAssetManager *textureAssets = nullptr;
#endif
bool readTexture(const string &name, void *dst, int size) {
#ifdef __ANDROID__
  AAsset *asset = AAssetManager_open(textureAssets, name.c_str(), AASSET_MODE_STREAMING);
  if (!asset)
    return false;
  int read = 0;
  while (read < size) {
    int n = AAsset_read(asset, (char *)dst + read, size - read);
    if (n <= 0)
      break;
    read += n;
  }
  AAsset_close(asset);
  return read == size;
#else
  FILE *f = fopen(("assets/" + name).c_str(), "rb");
  if (!f)
    return false;
  bool ok = fread(dst, 1, size, f) == size_t(size);
  fclose(f);
  return ok;
#endif
}
GLuint loadSet(const char *prefix, int w, int h, int layers, int ch, bool packed = false) {
  GLuint tex = 0;
  glGenTextures(1, &tex);
  glBindTexture(GL_TEXTURE_2D_ARRAY, tex);
  // Some ES 3 implementations expose only 2048 pixels per axis. Average
  // pairs of sky texels on those GPUs before allocating the texture.
  GLint maxSide = 0;
  glGetIntegerv(GL_MAX_TEXTURE_SIZE, &maxSide);
  int width = (w > maxSide && ch == 3 && !packed) ? w / 2 : w;
  int levels = 1;
  for (int m = max(width, h); m > 1; m >>= 1)
    levels++;
  glTexStorage3D(GL_TEXTURE_2D_ARRAY, levels, ch == 4 ? GL_RGBA8 : GL_RGB8, width, h, layers);
  vector<unsigned char> src(w * h * ch * (packed ? layers : 1));
  for (int j = 0; j < (packed ? 1 : layers); j++) {
    string path = string(prefix) + (packed ? "" : std::to_string(j)) + ".bt";
    if (!readTexture(path, src.data(), int(src.size()))) {
      logit("Cannot load %s", path.c_str());
      return 0;
    }
    if (width < w)
      for (int k = 0; k < width * h; k++)
        for (int c = 0; c < ch; c++)
          src[k * ch + c] = (src[2 * k * ch + c] + src[(2 * k + 1) * ch + c] + 1) / 2;
    glTexSubImage3D(GL_TEXTURE_2D_ARRAY, 0, 0, 0, j, width, h, packed ? layers : 1,
                    ch == 4 ? GL_RGBA : GL_RGB, GL_UNSIGNED_BYTE, src.data());
  }
  glTexParameteri(GL_TEXTURE_2D_ARRAY, GL_TEXTURE_MIN_FILTER, GL_LINEAR_MIPMAP_LINEAR);
  glTexParameteri(GL_TEXTURE_2D_ARRAY, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
  if (ch == 3 || packed)
    glTexParameteri(GL_TEXTURE_2D_ARRAY, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
  glGenerateMipmap(GL_TEXTURE_2D_ARRAY);
  return tex;
}
