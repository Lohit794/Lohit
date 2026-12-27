#include <android/native_window.h>
#include <android/native_activity.h>
#include <android_native_app_glue.h>
#include <android/asset_manager.h>
#include <android/input.h>
#include <android/window.h>
#include <android/keycodes.h>
#include <dlfcn.h>
#include <sys/stat.h>
#include "egl.h"
#include "ui.h"
#include "audio.h"
#include "performance.h"
static std::atomic<float> panelHz{60};
extern "C" void BtCoreOnCreate(ANativeActivity *, void *, size_t);
static void (*glueFocus)(ANativeActivity *, int) = nullptr;
// Runs on the Android UI thread. Only request modes at the current physical resolution.
static void immersive(ANativeActivity *a) {
  JNIEnv *e = a->env;
  if (e->PushLocalFrame(48) < 0) {
    e->ExceptionClear();
    return;
  }
  auto method = [&](jobject o, const char *n, const char *sig) {
    jclass c = e->GetObjectClass(o);
    jmethodID id = e->GetMethodID(c, n, sig);
    e->DeleteLocalRef(c);
    return id;
  };
  auto obj = [&](jobject o, const char *n, const char *sig) -> jobject {
    if (!o || e->ExceptionCheck())
      return nullptr;
    jmethodID id = method(o, n, sig);
    return id ? e->CallObjectMethod(o, id) : nullptr;
  };
  jobject win = obj(a->clazz, "getWindow", "()Landroid/view/Window;");
  jobject view = obj(win, "getDecorView", "()Landroid/view/View;");
  if (view) {
    jmethodID id = method(view, "setSystemUiVisibility", "(I)V");
    if (id)
      e->CallVoidMethod(view, id,
                        jint(0x00000100 | 0x00000200 | 0x00000400 | 0x00000002 | 0x00000004 | 0x00001000));
  }
  if (e->ExceptionCheck())
    e->ExceptionClear();
  jobject wm = obj(a->clazz, "getWindowManager", "()Landroid/view/WindowManager;");
  jobject display = obj(wm, "getDefaultDisplay", "()Landroid/view/Display;");
  jobject mode = obj(display, "getMode", "()Landroid/view/Display$Mode;");
  jobjectArray all = (jobjectArray)obj(display, "getSupportedModes", "()[Landroid/view/Display$Mode;");
  if (all && mode && !e->ExceptionCheck()) {
    jmethodID w = method(mode, "getPhysicalWidth", "()I"), h = method(mode, "getPhysicalHeight", "()I");
    jmethodID hz = method(mode, "getRefreshRate", "()F"), id = method(mode, "getModeId", "()I");
    if (w && h && hz && id) {
      int dx = e->CallIntMethod(mode, w), dy = e->CallIntMethod(mode, h),
          bestId = e->CallIntMethod(mode, id);
      float best = e->CallFloatMethod(mode, hz);
      for (int i = 0; i < e->GetArrayLength(all); i++) {
        jobject m = e->GetObjectArrayElement(all, i);
        if (!m)
          continue;
        float f = e->CallFloatMethod(m, hz);
        if (f > best && e->CallIntMethod(m, w) == dx && e->CallIntMethod(m, h) == dy) {
          best = f;
          bestId = e->CallIntMethod(m, id);
        }
        e->DeleteLocalRef(m);
      }
      panelHz.store(limit(best, 30, 360));
      if (a->sdkVersion < 30 && win) {
        jobject params = obj(win, "getAttributes", "()Landroid/view/WindowManager$LayoutParams;");
        if (params) {
          jfieldID preferred = e->GetFieldID(e->GetObjectClass(params), "preferredDisplayModeId", "I");
          if (preferred && e->GetIntField(params, preferred) != bestId) {
            e->SetIntField(params, preferred, bestId);
            jmethodID apply = method(win, "setAttributes", "(Landroid/view/WindowManager$LayoutParams;)V");
            if (apply)
              e->CallVoidMethod(win, apply, params);
          }
        }
      }
    }
  }
  if (e->ExceptionCheck())
    e->ExceptionClear();
  e->PopLocalFrame(nullptr);
}
extern "C" JNIEXPORT void ANativeActivity_onCreate(ANativeActivity *a, void *saved, size_t size) {
  immersive(a);
  BtCoreOnCreate(a, saved, size);
  glueFocus = a->callbacks->onWindowFocusChanged;
  a->callbacks->onWindowFocusChanged = [](ANativeActivity *a, int active) {
    if (active)
      immersive(a);
    if (glueFocus)
      glueFocus(a, active);
  };
}
struct AndroidGame {
  android_app *app;
  Game g;
  Surface s;
  Render r;
  bool focus = false, resumed = false, ready = false, closing = false;
  double before = 0, nextAudio = 0;
  Pacing pacing;
  Progress store;
  vector<uint8_t> atlas;
  void requestRate() {
    pacing.target = panelHz.load();
    using SetRate = int32_t (*)(ANativeWindow *, float, int8_t);
    auto request = (SetRate)dlsym(RTLD_DEFAULT, "ANativeWindow_setFrameRate");
    if (request && app->window)
      request(app->window, pacing.target, 0);
  }
  void pause() {
    if (g.screen == PLAY || g.screen == ARSENAL)
      g.change(PAUSE);
    g.resetInput();
    mix.close();
    before = 0;
    if (g.saveDue)
      store.write(g);
  }
  bool init() {
    s.close();
    r = Render{};
    ready = false;
    if (!app->window || !s.open(app->window) || !r.setup(atlas.data()))
      return false;
    requestRate();
    ready = true;
    before = 0;
    pacing.reset();
    if (s.width > 0 && s.height > 0) {
      layout(g, s.width, s.height);
      overlay.scene(g);
    }
    return true;
  }
  void command(int cmd) {
    switch (cmd) {
    case APP_CMD_INIT_WINDOW:
      if (!init()) {
        logit("Failed to initialize display, EGL error = %x", eglGetError());
        g.leave = true;
      }
      break;
    case APP_CMD_TERM_WINDOW:
      pause();
      ready = false;
      s.close();
      break;
    case APP_CMD_RESUME:
      resumed = true;
      before = 0;
      break;
    case APP_CMD_GAINED_FOCUS:
      focus = true;
      requestRate();
      before = 0;
      break;
    case APP_CMD_PAUSE:
      resumed = false;
      pause();
      break;
    case APP_CMD_LOST_FOCUS:
      focus = false;
      pause();
      break;
    case APP_CMD_SAVE_STATE:
      if (g.saveDue)
        store.write(g);
      break;
    case APP_CMD_WINDOW_RESIZED:
    case APP_CMD_CONFIG_CHANGED:
    case APP_CMD_CONTENT_RECT_CHANGED:
      if (ready) {
        s.size();
        if (s.width && s.height) {
          layout(g, s.width, s.height);
          overlay.scene(g);
        }
      }
      break;
    case APP_CMD_DESTROY:
      pause();
      ready = false;
      break;
    }
  }
  int32_t input(AInputEvent *e) {
    if (AInputEvent_getType(e) == AINPUT_EVENT_TYPE_KEY) {
      if (AKeyEvent_getKeyCode(e) == AKEYCODE_BACK) {
        if (AKeyEvent_getAction(e) == AKEY_EVENT_ACTION_UP) {
          g.back();
          overlay.scene(g);
        }
        return 1;
      }
      return 0;
    }
    if (AInputEvent_getType(e) != AINPUT_EVENT_TYPE_MOTION || !ready || !s.width || !s.height)
      return 0;
    int raw = AMotionEvent_getAction(e), mask = raw & AMOTION_EVENT_ACTION_MASK;
    size_t which =
        (raw & AMOTION_EVENT_ACTION_POINTER_INDEX_MASK) >> AMOTION_EVENT_ACTION_POINTER_INDEX_SHIFT;
    if (mask == AMOTION_EVENT_ACTION_CANCEL) {
      g.resetInput();
      return 1;
    }
    int k = mask == AMOTION_EVENT_ACTION_MOVE                                                  ? 2
            : (mask == AMOTION_EVENT_ACTION_DOWN || mask == AMOTION_EVENT_ACTION_POINTER_DOWN) ? 0
                                                                                               : 1;
    for (size_t i = 0; i < AMotionEvent_getPointerCount(e); i++)
      if (k == 2 || i == which) {
        g.input(k, AMotionEvent_getPointerId(e, i), AMotionEvent_getX(e, i) * g.W / s.width,
                AMotionEvent_getY(e, i) * g.H / s.height);
      }
    return 1;
  }
  void run(android_app *a) {
    app = a;
    textureAssets = a->activity->assetManager;
    if (a->activity->internalDataPath) {
      mkdir(a->activity->internalDataPath, 0700);
      store.path = string(a->activity->internalDataPath) + "/scores.bt";
      store.read(g);
    }
    a->userData = this;
    a->onAppCmd = [](android_app *p, int32_t c) { static_cast<AndroidGame *>(p->userData)->command(c); };
    a->onInputEvent = [](android_app *p, AInputEvent *e) -> int32_t {
      return static_cast<AndroidGame *>(p->userData)->input(e);
    };
    ANativeActivity_setWindowFlags(a->activity, AWINDOW_FLAG_FULLSCREEN | AWINDOW_FLAG_KEEP_SCREEN_ON, 0);
    AAsset *f = AAssetManager_open(a->activity->assetManager, "types.bin", AASSET_MODE_BUFFER);
    if (f && AAsset_getLength(f) == 2048 * 1024) {
      auto src = (const uint8_t *)AAsset_getBuffer(f);
      if (src)
        atlas.assign(src, src + 2048 * 1024);
    }
    if (f)
      AAsset_close(f);
    if (atlas.empty())
      g.leave = true;
    g.home();
    mix.muted = g.save.muted;
    auto active = [&]() { return ready && resumed && focus && !closing; };
    while (!a->destroyRequested) {
      android_poll_source *source = nullptr;
      int flags;
      for (int i = 0; i < 128; i++) {
        int timeout = (i || active() || g.leave) ? 0 : -1;
        if (!i && active() && before > 0 && g.screen != PLAY) {
          const double interval = g.screen == HOME ? 1. / 30. : 1. / 20.;
          timeout = max(0, int((interval - (now() - before)) * 1000.0));
        }
        int id = ALooper_pollOnce(timeout, nullptr, &flags, (void **)&source);
        if (id < 0)
          break;
        if (source)
          source->process(a, source);
        if (a->destroyRequested)
          break;
      }
      if (a->destroyRequested)
        break;
      if (g.leave && !closing) {
        g.leave = false;
        closing = true;
        ANativeActivity_finish(a->activity);
      }
      if (!active())
        continue;
      if (mix.lost.load())
        mix.close();
      mix.muted = g.save.muted;
      if (!mix.stream && !mix.muted && now() >= nextAudio) {
        mix.open();
        nextAudio = mix.stream ? 0. : now() + 4.;
      }
      if (!s.width || !s.height) {
        s.size();
        continue;
      }
      double stamp = now();
      float delta = before ? float(stamp - before) : 1.f / 60;
      before = stamp;
      float q = pacing.update(g, s.height, delta);
      g.advance(delta);
      paint(g, r, s.width, s.height, q);
      if (g.saveDue)
        store.write(g);
      if (!eglSwapBuffers(s.d, s.s)) {
        if (!init())
          g.leave = true;
      }
    }
    mix.close();
    s.close();
    a->userData = nullptr;
  }
};
extern "C" void android_main(android_app *app) {
  auto engine = std::make_unique<AndroidGame>();
  engine->run(app);
}
