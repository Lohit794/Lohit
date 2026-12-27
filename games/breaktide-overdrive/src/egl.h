#pragma once
#include "gl.h"
struct Surface {
  EGLDisplay d = EGL_NO_DISPLAY;
  EGLSurface s = EGL_NO_SURFACE;
  EGLContext c = EGL_NO_CONTEXT;
  int width = 0, height = 0;
  bool open(EGLNativeWindowType window, int w = 0, int h = 0) {
    d = eglGetDisplay(EGL_DEFAULT_DISPLAY);
    if (d == EGL_NO_DISPLAY || !eglInitialize(d, NULL, NULL))
      return false;
    eglBindAPI(EGL_OPENGL_ES_API);
    EGLint attrib[] = {EGL_SURFACE_TYPE,
                       window ? EGL_WINDOW_BIT : EGL_PBUFFER_BIT,
                       EGL_RENDERABLE_TYPE,
                       0x40,
                       EGL_RED_SIZE,
                       8,
                       EGL_GREEN_SIZE,
                       8,
                       EGL_BLUE_SIZE,
                       8,
                       EGL_ALPHA_SIZE,
                       8,
                       EGL_DEPTH_SIZE,
                       24,
                       EGL_SAMPLES,
                       0,
                       EGL_NONE};
    EGLConfig cfg;
    EGLint n = 0;
    if (!eglChooseConfig(d, attrib, &cfg, 1, &n) || n < 1) {
      attrib[11] = 0; // A surface with no destination alpha is also sufficient.
      attrib[13] = 16;
      if (!eglChooseConfig(d, attrib, &cfg, 1, &n) || n < 1)
        return false;
    }
    EGLint ctx[] = {EGL_CONTEXT_CLIENT_VERSION, 3, EGL_NONE};
    c = eglCreateContext(d, cfg, EGL_NO_CONTEXT, ctx);
    if (c == EGL_NO_CONTEXT)
      return false;
    if (window) {
      EGLint format;
      eglGetConfigAttrib(d, cfg, EGL_NATIVE_VISUAL_ID, &format);
#ifdef __ANDROID__
      ANativeWindow_setBuffersGeometry(window, 0, 0, format);
#endif
      s = eglCreateWindowSurface(d, cfg, window, nullptr);
    } else {
      EGLint pb[] = {EGL_WIDTH, w, EGL_HEIGHT, h, EGL_NONE};
      s = eglCreatePbufferSurface(d, cfg, pb);
    }
    if (s == EGL_NO_SURFACE || !eglMakeCurrent(d, s, s, c))
      return false;
    eglSwapInterval(d, 1);
    size();
    return true;
  }
  void size() {
    eglQuerySurface(d, s, EGL_WIDTH, &width);
    eglQuerySurface(d, s, EGL_HEIGHT, &height);
  }
  void close() {
    if (d != EGL_NO_DISPLAY) {
      eglMakeCurrent(d, EGL_NO_SURFACE, EGL_NO_SURFACE, EGL_NO_CONTEXT);
      if (s != EGL_NO_SURFACE)
        eglDestroySurface(d, s);
      if (c != EGL_NO_CONTEXT)
        eglDestroyContext(d, c);
      eglTerminate(d);
    }
    d = EGL_NO_DISPLAY;
    s = EGL_NO_SURFACE;
    c = EGL_NO_CONTEXT;
    width = height = 0;
  }
  ~Surface() { close(); }
};
#ifndef __ANDROID__
void snapshot(const char *name, int w, int h, FILE *stream = nullptr) {
  vector<unsigned char> data(w * h * 4);
  glReadPixels(0, 0, w, h, GL_RGBA, GL_UNSIGNED_BYTE, data.data());
  FILE *file = stream ? stream : fopen(name, "wb");
  if (stream)
    fwrite(data.data(), 1, data.size(), file);
  else {
    fprintf(file, "P6\n%d %d\n255\n", w, h);
    for (int y = h - 1; y >= 0; y--)
      for (int x = 0; x < w; x++)
        fwrite(&data[(y * w + x) * 4], 1, 3, file);
    fclose(file);
  }
  GLenum e = glGetError();
  if (e) {
    logit("GL error %x", e);
    exit(2);
  }
}
#endif
