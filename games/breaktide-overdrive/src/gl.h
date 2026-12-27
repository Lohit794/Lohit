#pragma once
#include "city.h"
#include "glyphs.h"
GLuint program(const char *vert, const char *frag) {
  GLuint p = glCreateProgram();
  for (int j = 0; j < 2; j++) {
    const char *s = j ? frag : vert;
    GLuint sh = glCreateShader(j ? GL_FRAGMENT_SHADER : GL_VERTEX_SHADER);
    glShaderSource(sh, 1, &s, nullptr);
    glCompileShader(sh);
    int ok;
    glGetShaderiv(sh, GL_COMPILE_STATUS, &ok);
    if (!ok) {
      char msg[4096];
      glGetShaderInfoLog(sh, 4096, nullptr, msg);
      logit("Shader error %s", msg);
      glDeleteShader(sh);
      glDeleteProgram(p);
      return 0;
    }
    glAttachShader(p, sh);
    glDeleteShader(sh);
  }
  glLinkProgram(p);
  int ok;
  glGetProgramiv(p, GL_LINK_STATUS, &ok);
  if (!ok) {
    char msg[4096];
    glGetProgramInfoLog(p, 4096, nullptr, msg);
    logit("Link error %s", msg);
    glDeleteProgram(p);
    return 0;
  }
  return p;
}
#include "lit.h"
static const char *depthVert = R"(#version 300 es
layout(location=0) in vec3 coord;
layout(location=3) in vec4 center;
layout(location=4) in vec3 ax;
layout(location=5) in vec3 ay;
layout(location=6) in vec3 az;
uniform mat4 lightVP;
void main(){gl_Position=lightVP*vec4(center.xyz+mat3(ax,ay,az)*coord,1.);}
)";
static const char *depthFrag = R"(#version 300 es
precision mediump float;
void main(){}
)";
static const char *quadVert = R"(#version 300 es
out highp vec2 xy;
void main(){xy=vec2((gl_VertexID==1)?3.:-1.,(gl_VertexID==2)?3.:-1.);gl_Position=vec4(xy,1.,1.);}
)";
static const char *uiVert = R"(#version 300 es
layout(location=0)in vec2 p;
layout(location=1)in vec2 uv;
layout(location=2)in vec4 color;
uniform vec2 scale;
out highp vec2 tex;out mediump vec4 tint;
void main(){tex=uv;tint=color;gl_Position=vec4(p*scale+vec2(-1.,1.),0.,1.);}
)";
static const char *uiFrag = R"(#version 300 es
precision mediump float;
uniform sampler2D atlas;
in highp vec2 tex;
in mediump vec4 tint;
out vec4 pix;
void main(){pix=vec4(tint.rgb,tint.a*texture(atlas,tex).r);}
)";
struct Vertex {
  float x, y, z, nx, ny, nz, u, v;
};
#include "pixel.h"
#include "mesh.h"
struct Render {
  int width = 0, height = 0, rw = 0, rh = 0, last = -1, shadowSize = 3072;
  GLuint solid = 0, sky = 0, depth = 0, ui = 0, copy = 0, mesh = 0, indices = 0, empty = 0, uiVao = 0,
         uiBuf = 0, types = 0;
  int seenStain = -1;
  GLuint soot = 0;
  GLuint smap = 0, shadowFB = 0, viewFB = 0, frame = 0, depthBuf = 0;
  GLuint shapes[7]{}, elements[7]{}, lengths[7]{}, weather = 0, maps = 0, art = 0, pyro = 0, blur = 0,
                                                   sprite = 0, blurFbo[2]{}, blurTex[2]{};
  Batch split[7];
  V camPos{};
  GpuBatch fixed, moving, gun, visible;
  void sample(GLuint prog, const char *name, int slot, GLuint tex, bool array = false) {
    glActiveTexture(GL_TEXTURE0 + slot);
    glBindTexture(array ? GL_TEXTURE_2D_ARRAY : GL_TEXTURE_2D, tex);
    iVal(prog, name, slot);
  }
  // One immutable city buffer for shadow refreshes. A compact view buffer is reused
  // for every static camera, with near/far/frustum tests computed per instance.
  struct Sphere {
    V p;
    float radius;
  };
  vector<Sphere> bounds;
  Batch culled;
  Camera previousView{};
  bool fullView = false;
  // Only intact buildings can hide other instances. Each visible face forms a
  // conservative pyramid from the camera. Reject a sphere only if the whole
  // sphere lies inside that pyramid and completely beyond the face.
  struct Cover {
    V forward, side[4];
    float d, weight;
    bool hides(V a, float r) const {
      return dot(forward, a) > d + r && dot(side[0], a) > r && dot(side[1], a) > r && dot(side[2], a) > r &&
             dot(side[3], a) > r;
    }
  };
  vector<Cover> covers;
  vector<unsigned> byDepth[24];
  void computeCover(const vector<Tower> &towers, const Camera &cam) {
    covers.clear();
    for (auto &t : towers) {
      if (t.left != (int)t.live.size())
        continue;
      Hitbox box = t.bounds();
      V center = box.p - cam.pos;
      float z = dot(center, cam.f), rad = box.half.len(), w = cam.tanF * cam.aspect;
      if (z + rad < 0 || fabsf(dot(center, cam.r)) > w * z + sqrtf(1 + w * w) * rad)
        continue;
      auto face = [&](V axis, V u, V v) {
        float sign = dot(center, axis) < 0 ? -1.f : 1.f;
        V n = axis * sign, p = center - n * dot(box.half, axis);
        float d = dot(n, p);
        if (d < .23f)
          return;
        V edge[4] = {p - u - v, p + u - v, p + u + v, p - u + v};
        Cover f{};
        f.d = d;
        f.forward = n;
        f.weight = u.len() * v.len() * d / (.1f + p.len2() * p.len());
        for (int j = 0; j < 4; j++) {
          V plane = cross(edge[j], edge[(j + 1) % 4]).norm();
          f.side[j] = dot(plane, p) < 0 ? -plane : plane;
        }
        covers.push_back(f);
      };
      face(X, Y * box.half.y, Z * box.half.z);
      face(Z, X * box.half.x, Y * box.half.y);
      if (center.y < -box.half.y)
        face(Y, X * box.half.x, Z * box.half.z);
    }
    std::sort(covers.begin(), covers.end(), [](auto &a, auto &b) { return a.weight > b.weight; });
    if (covers.size() > 12)
      covers.resize(12);
  }
  void filter(const Batch &b, const Camera &cam, const vector<Tower> &towers, bool changed) {
    if (changed) {
      bounds.clear();
      bounds.reserve(b.size());
      for (const Box &q : b)
        bounds.push_back({q.pos, .501f * sqrtf(q.x.len2() + q.y.len2() + q.z.len2()) + .05f});
    }
    if (!changed && memcmp(previousView.vp.a, cam.vp.a, sizeof(cam.vp.a)) == 0)
      return;
    previousView = cam;
    computeCover(towers, cam);
    for (auto &row : byDepth)
      row.clear();
    culled.clear();
    culled.reserve(b.size());
    float h = cam.tanF, w = h * cam.aspect, mx = sqrtf(1 + w * w), my = sqrtf(1 + h * h);
    for (size_t i = 0; i < b.size(); i++) {
      const auto &s = bounds[i];
      V a = s.p - cam.pos;
      float z = dot(a, cam.f);
      if (z < -s.radius || (z > 32.f && s.radius < z * .00345f) ||
          fabsf(dot(a, cam.r)) > w * z + mx * s.radius || fabsf(dot(a, cam.u)) > h * z + my * s.radius)
        continue;
      bool hidden = false;
      for (const auto &face : covers)
        if (face.hides(a, s.radius)) {
          hidden = true;
          break;
        }
      if (hidden)
        continue;
      // Coarse front-to-back order helps the GPU skip shaded pixels behind nearer walls.
      byDepth[max(0, min(23, int(z * .16f)))].push_back((unsigned)i);
    }
    for (auto &bin : byDepth)
      for (auto i : bin)
        culled.push_back(b[i]);
    fullView = culled.size() * 100 > b.size() * 83;
    if (!fullView)
      fill(visible, culled);
  }
  Matrix lightVP;
  V sun;
  float quality = -1;
  bool good = false;
  void mat(GLuint prog, const char *n, const Matrix &m) {
    glUniformMatrix4fv(glGetUniformLocation(prog, n), 1, GL_FALSE, m.a);
  }
  void vec(GLuint prog, const char *n, V v) { glUniform3f(glGetUniformLocation(prog, n), v.x, v.y, v.z); }
  void val(GLuint prog, const char *n, float v) { glUniform1f(glGetUniformLocation(prog, n), v); }
  void iVal(GLuint prog, const char *n, int v) { glUniform1i(glGetUniformLocation(prog, n), v); }
  void attrib(int loc, int size, int stride, int offset, bool instance = false) {
    glEnableVertexAttribArray(loc);
    glVertexAttribPointer(loc, size, GL_FLOAT, GL_FALSE, stride, (const void *)(uintptr_t)offset);
    if (instance)
      glVertexAttribDivisor(loc, 1);
  }
  void bindPart(Piece &g, int shape) {
    mesh = shapes[shape];
    indices = elements[shape];
    glGenVertexArrays(1, &g.vao);
    glBindVertexArray(g.vao);
    glBindBuffer(GL_ARRAY_BUFFER, mesh);
    glBindBuffer(GL_ELEMENT_ARRAY_BUFFER, indices);
    attrib(0, 3, sizeof(Vertex), 0);
    attrib(1, 3, sizeof(Vertex), 12);
    attrib(2, 2, sizeof(Vertex), 24);
    glGenBuffers(1, &g.buf);
    glBindBuffer(GL_ARRAY_BUFFER, g.buf);
    attrib(3, 4, sizeof(Box), 0, true);
    for (int i = 0; i < 4; i++)
      attrib(4 + i, 3, sizeof(Box), 16 + 12 * i, true);
  }
  void bind(GpuBatch &g) {
    for (int i = 0; i < 7; i++)
      bindPart(g.prim[i], i);
  }
  GLuint texture(int w, int h, GLint format, GLenum channel, GLenum kind, void *src = nullptr) {
    GLuint img;
    glGenTextures(1, &img);
    glBindTexture(GL_TEXTURE_2D, img);
    glTexImage2D(GL_TEXTURE_2D, 0, format, w, h, 0, channel, kind, src);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE);
    return img;
  }
  bool setup(void *atlas) {
    logit("Renderer %s", glGetString(GL_RENDERER));
    GLint maxSide = 0;
    glGetIntegerv(GL_MAX_TEXTURE_SIZE, &maxSide);
    shadowSize = min(shadowSize, (int)maxSide);
    solid = program(boxVert, boxFrag);
    depth = program(depthVert, depthFrag);
    sky = program(quadVert, skyFrag);
    ui = program(uiVert, uiFrag);
    copy = program(quadVert, copyFrag);
    if (!(solid && depth && sky && ui && copy))
      return false;
    sprite = program(spriteVert, spriteFrag);
    blur = program(quadVert, blurFrag);
    if (!sprite || !blur)
      return false;
    weather = loadSet("sky", 4096, 1024, 3, 3);
    maps = loadSet("surface", 2048, 2048, 5, 4);
    art = loadSet("decals", 1024, 256, 16, 4, true);
    pyro = loadSet("pyro", 384, 384, 8, 4, true);
    if (!weather || !maps || !art || !pyro)
      return false;
    glGenVertexArrays(1, &empty);
    glBindVertexArray(empty);
    glGenBuffers(7, shapes);
    glGenBuffers(7, elements);
    for (int k = 0; k < 7; k++) {
      Mesh m;
      m.build(k);
      glBindBuffer(GL_ARRAY_BUFFER, shapes[k]);
      glBufferData(GL_ARRAY_BUFFER, m.verts.size() * sizeof(Vertex), m.verts.data(), GL_STATIC_DRAW);
      glBindBuffer(GL_ELEMENT_ARRAY_BUFFER, elements[k]);
      glBufferData(GL_ELEMENT_ARRAY_BUFFER, m.idx.size() * sizeof(uint16_t), m.idx.data(), GL_STATIC_DRAW);
      lengths[k] = m.idx.size();
    }
    bind(fixed);
    bind(moving);
    bind(gun);
    bind(visible);
    glGenVertexArrays(1, &uiVao);
    glBindVertexArray(uiVao);
    glGenBuffers(1, &uiBuf);
    glBindBuffer(GL_ARRAY_BUFFER, uiBuf);
    attrib(0, 2, sizeof(Pixel), 0);
    attrib(1, 2, sizeof(Pixel), 8);
    glEnableVertexAttribArray(2);
    glVertexAttribPointer(2, 4, GL_UNSIGNED_BYTE, GL_TRUE, sizeof(Pixel), (const void *)16);
    soot = texture(Island::resolution, Island::resolution, GL_R8, GL_RED, GL_UNSIGNED_BYTE);
    types = texture(2048, 1024, GL_R8, GL_RED, GL_UNSIGNED_BYTE, atlas);
    glGenerateMipmap(GL_TEXTURE_2D);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR_MIPMAP_LINEAR);
    glGenFramebuffers(1, &shadowFB);
    glBindFramebuffer(GL_FRAMEBUFFER, shadowFB);
    smap = texture(shadowSize, shadowSize, GL_DEPTH_COMPONENT24, GL_DEPTH_COMPONENT, GL_UNSIGNED_INT);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_COMPARE_MODE, GL_COMPARE_REF_TO_TEXTURE);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_COMPARE_FUNC, GL_LEQUAL);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT, GL_TEXTURE_2D, smap, 0);
    GLenum none = GL_NONE;
    glDrawBuffers(1, &none);
    glReadBuffer(GL_NONE);
    if (glCheckFramebufferStatus(GL_FRAMEBUFFER) != GL_FRAMEBUFFER_COMPLETE)
      return false;
    glBindFramebuffer(GL_FRAMEBUFFER, 0);
    glBlendFuncSeparate(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA, GL_ONE, GL_ONE_MINUS_SRC_ALPHA);
    glDepthFunc(GL_LEQUAL);
    GLenum err = glGetError();
    if (err)
      logit("setup error %x", err);
    return good = err == GL_NO_ERROR;
  }
  void resize(int w, int h, float q) {
    if (w == width && h == height && quality == q)
      return;
    width = w;
    height = h;
    quality = q;
    rw = max(2, int(w * q) & ~1);
    rh = max(2, int(h * q) & ~1);
    if (viewFB) {
      glDeleteFramebuffers(1, &viewFB);
      glDeleteTextures(1, &frame);
      glDeleteTextures(1, &depthBuf);
      glDeleteTextures(2, blurTex);
      glDeleteFramebuffers(2, blurFbo);
      viewFB = 0;
    }
    glActiveTexture(GL_TEXTURE0);
    glGenFramebuffers(1, &viewFB);
    glBindFramebuffer(GL_FRAMEBUFFER, viewFB);
    frame = texture(rw, rh, GL_RGBA8, GL_RGBA, GL_UNSIGNED_BYTE);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, frame, 0);
    depthBuf = texture(rw, rh, GL_DEPTH_COMPONENT24, GL_DEPTH_COMPONENT, GL_UNSIGNED_INT);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_NEAREST);
    glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_NEAREST);
    glFramebufferTexture2D(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT, GL_TEXTURE_2D, depthBuf, 0);
    if (glCheckFramebufferStatus(GL_FRAMEBUFFER) != GL_FRAMEBUFFER_COMPLETE) {
      logit("Render target failure");
      viewFB = 0;
      rw = w;
      rh = h;
    } else {
      glGenFramebuffers(2, blurFbo);
      for (int i = 0; i < 2; i++) {
        glBindFramebuffer(GL_FRAMEBUFFER, blurFbo[i]);
        blurTex[i] = texture(max(1, rw / 4), max(1, rh / 4), GL_RGBA8, GL_RGBA, GL_UNSIGNED_BYTE);
        glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, blurTex[i], 0);
      }
    }
    glBindFramebuffer(GL_FRAMEBUFFER, 0);
  }
  void fill(GpuBatch &g, const Batch &b, bool dynamic = true) {
    for (auto &v : split)
      v.clear();
    for (const auto &a : b) {
      int s = int(a.mat) / 64;
      if (a.mat >= 52 && a.mat <= 56)
        s = 6;
      split[s].push_back(a);
    }
    g.count = int(b.size());
    for (int j = 0; j < 7; j++) {
      auto &p = g.prim[j];
      auto &list = split[j];
      p.count = int(list.size());
      if (!p.count)
        continue;
      if (j == 6)
        std::sort(list.begin(), list.end(), [&](const Box &a, const Box &b) {
          return (a.pos - camPos).len2() > (b.pos - camPos).len2();
        });
      glBindBuffer(GL_ARRAY_BUFFER, p.buf);
      glBufferData(GL_ARRAY_BUFFER, list.size() * sizeof(Box), list.data(),
                   dynamic ? GL_STREAM_DRAW : GL_STATIC_DRAW);
    }
  }
  void draw(const GpuBatch &g, int begin = 0, int end = 6) {
    for (int i = begin; i < end; i++) {
      auto &p = g.prim[i];
      if (!p.count)
        continue;
      glBindVertexArray(p.vao);
      glDrawElementsInstanced(GL_TRIANGLES, lengths[i], GL_UNSIGNED_SHORT, nullptr, p.count);
    }
  }
  void shadow(int zone) {
    sun = (zone == 0   ? V{-.61f, .92f, .76f}
           : zone == 1 ? V{-.59f, .379f, -.822f}
                       : V{.36f, .817f, -.99f})
              .norm();
    V r = cross(-sun, Y).norm(), u = cross(r, -sun);
    lightVP.row(0, r / 119, 0);
    lightVP.row(1, u / 119, -.085f);
    lightVP.row(2, -sun / 167, 0);
    lightVP.row(3, {}, 1);
    glBindFramebuffer(GL_FRAMEBUFFER, shadowFB);
    glViewport(0, 0, shadowSize, shadowSize);
    glClear(GL_DEPTH_BUFFER_BIT);
    glUseProgram(depth);
    mat(depth, "lightVP", lightVP);
    glEnable(GL_POLYGON_OFFSET_FILL);
    glPolygonOffset(1.2f, 2);
    draw(fixed);
    glDisable(GL_POLYGON_OFFSET_FILL);
  }
  void scene(Camera &cam, int zone, float tm, const Island &island, bool fast, const Batch &motion,
             const Batch &weapon, V flash, float power, bool rain) {
    glEnable(GL_DEPTH_TEST);
    glDepthMask(GL_TRUE);
    glEnable(GL_CULL_FACE);
    glDisable(GL_BLEND);
    glDepthRangef(0, 1);
    camPos = cam.pos;
    auto &stat = island.world;
    auto &towers = island.towers;
    int version = island.version;
    bool changed = last != version;
    if (changed) {
      fill(fixed, stat, false);
      last = version;
      shadow(zone);
    }
    filter(stat, cam, towers, changed);
    fill(moving, motion);
    fill(gun, weapon);
    Palette p = colors[zone];
    if (rain) {
      p.fog = lerp(p.fog, zone == 2 ? rgb(0x353f69) : rgb(0x7697ae), .69f);
      p.light = p.light * V{.62f, .78f, .89f};
      p.shade = p.shade * V{.77f, .89f, 1.02f};
    }
    glBindFramebuffer(GL_FRAMEBUFFER, viewFB);
    glViewport(0, 0, rw, rh);
    glClear(GL_DEPTH_BUFFER_BIT | GL_COLOR_BUFFER_BIT);
    glDepthRangef(.1f, 1.f);
    glUseProgram(solid);
    sample(solid, "stains", 5, soot);
    if (seenStain != island.stainRevision) {
      glTexSubImage2D(GL_TEXTURE_2D, 0, 0, 0, Island::resolution, Island::resolution, GL_RED,
                      GL_UNSIGNED_BYTE, island.soot.data());
      seenStain = island.stainRevision;
    }
    iVal(solid, "fast", fast);
    sample(solid, "maps", 1, maps, true);
    sample(solid, "weather", 2, weather, true);
    sample(solid, "art", 3, art, true);
    val(solid, "tm", tm);
    val(solid, "rain", rain ? 1.f : 0.f);
    val(solid, "shadowTexel", 1.f / shadowSize);
    val(solid, "zone", float(zone));
    mat(solid, "vp", cam.vp);
    mat(solid, "lightVP", lightVP);
    glActiveTexture(GL_TEXTURE0);
    glBindTexture(GL_TEXTURE_2D, smap);
    iVal(solid, "smap", 0);
    vec(solid, "eye", cam.pos);
    vec(solid, "sun", sun);
    vec(solid, "fog", p.fog);
    vec(solid, "lux", p.light);
    vec(solid, "shade", p.shade);
    vec(solid, "neon", p.neon);
    val(solid, "night", p.night);
    vec(solid, "flash", flash);
    val(solid, "power", power);
    iVal(solid, "handheld", 0);
    draw(fullView ? fixed : visible);
    draw(moving);
    glBindVertexArray(empty);
    glUseProgram(sky);
    sample(sky, "maps", 1, maps, true);
    sample(sky, "weather", 2, weather, true);
    vec(sky, "sun", sun);
    val(sky, "zone", float(zone));
    vec(sky, "ahead", cam.f);
    vec(sky, "rightv", cam.r * (cam.tanF * cam.aspect));
    vec(sky, "up", cam.u * cam.tanF);
    vec(sky, "eye", cam.pos);
    vec(sky, "highCol", p.high);
    vec(sky, "horizon", p.horizon);
    vec(sky, "fog", p.fog);
    vec(sky, "water", p.water);
    vec(sky, "wave", p.wave);
    vec(sky, "suncol", p.sun);
    val(sky, "night", p.night);
    val(sky, "tm", tm);
    val(sky, "rain", rain ? 1.f : 0.f);
    glDrawArrays(GL_TRIANGLES, 0, 3);
    if (moving.prim[6].count) {
      glUseProgram(sprite);
      sample(sprite, "sprites", 4, pyro, true);
      vec(sprite, "rightv", cam.r);
      vec(sprite, "up", cam.u);
      mat(sprite, "vp", cam.vp);
      val(sprite, "night", p.night);
      glDepthMask(GL_FALSE);
      glEnable(GL_BLEND);
      glBlendFunc(GL_ONE, GL_ONE_MINUS_SRC_ALPHA);
      draw(moving, 6, 7);
      glDepthMask(GL_TRUE);
      glDisable(GL_BLEND);
      glBlendFuncSeparate(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA, GL_ONE, GL_ONE_MINUS_SRC_ALPHA);
    }
    if (gun.count) {
      Camera c;
      c.set({}, -Z, cam.aspect, .61f);
      glDepthRangef(0, .098f);
      glUseProgram(solid);
      mat(solid, "vp", c.vp);
      vec(solid, "eye", {});
      iVal(solid, "handheld", 1);
      val(solid, "power", power * .53f);
      draw(gun);
    }
    glDisable(GL_DEPTH_TEST);
    glDisable(GL_CULL_FACE);
    if (viewFB) {
      glDepthRangef(0, 1);
      glBindVertexArray(empty);
      glViewport(0, 0, rw / 4, rh / 4);
      glUseProgram(blur);
      for (int j = 0; j < 2; j++) {
        glBindFramebuffer(GL_FRAMEBUFFER, blurFbo[j]);
        sample(blur, "src", 0, j == 0 ? frame : blurTex[0]);
        iVal(blur, "stepnum", j);
        glUniform2f(glGetUniformLocation(blur, "ofs"), j ? 0.f : 5.f / rw, j ? 5.f / rh : 0.f);
        glDrawArrays(GL_TRIANGLES, 0, 3);
      }
      glBindFramebuffer(GL_FRAMEBUFFER, 0);
      glViewport(0, 0, width, height);
      glUseProgram(copy);
      sample(copy, "bloom", 1, blurTex[1]);
      sample(copy, "zbuf", 2, depthBuf);
      sample(copy, "frame", 0, frame);
      iVal(copy, "fast", fast);
      val(copy, "night", p.night);
      glUniform2f(glGetUniformLocation(copy, "texel"), 1.f / rw, 1.f / rh);
      glDrawArrays(GL_TRIANGLES, 0, 3);
    }
    glActiveTexture(GL_TEXTURE0);
  }
  void overlay(const vector<Pixel> &v, float w, float h) {
    if (v.empty())
      return;
    glEnable(GL_BLEND);
    glUseProgram(ui);
    glBindVertexArray(uiVao);
    glBindBuffer(GL_ARRAY_BUFFER, uiBuf);
    glBufferData(GL_ARRAY_BUFFER, v.size() * sizeof(Pixel), v.data(), GL_STREAM_DRAW);
    glUniform2f(glGetUniformLocation(ui, "scale"), 2.f / w, -2.f / h);
    glBindTexture(GL_TEXTURE_2D, types);
    glDrawArrays(GL_TRIANGLES, 0, v.size());
    glDisable(GL_BLEND);
  }
};
