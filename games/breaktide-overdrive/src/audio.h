#pragma once
#include "base.h"
#ifdef __ANDROID__
#include <aaudio/AAudio.h>
#endif
// One producer and one audio callback. The callback never allocates or waits.
struct Mixer {
  struct Note {
    int id, age;
    float level;
    u32 seed;
    float low, last;
  };
  struct Start {
    int id;
    float amp;
  };
  Start queue[64]{};
  std::atomic<unsigned> reader{0}, writer{0};
  int hz = 48000, index = 0;
  bool muted = false;
  Note notes[24]{};
#ifdef __ANDROID__
  AAudioStream *stream = nullptr;
  std::atomic<bool> lost{false};
  static aaudio_data_callback_result_t out(AAudioStream *, void *u, void *dst, int32_t n) {
    ((Mixer *)u)->samples((float *)dst, n);
    return AAUDIO_CALLBACK_RESULT_CONTINUE;
  }
  static void err(AAudioStream *, void *u, aaudio_result_t) { ((Mixer *)u)->lost.store(true); }
  void open() {
    if (stream)
      return;
    AAudioStreamBuilder *b = nullptr;
    if (AAudio_createStreamBuilder(&b) != AAUDIO_OK || !b)
      return;
    AAudioStreamBuilder_setChannelCount(b, 1);
    AAudioStreamBuilder_setFormat(b, AAUDIO_FORMAT_PCM_FLOAT);
    AAudioStreamBuilder_setPerformanceMode(b, AAUDIO_PERFORMANCE_MODE_LOW_LATENCY);
    AAudioStreamBuilder_setDataCallback(b, out, this);
    AAudioStreamBuilder_setErrorCallback(b, err, this);
    auto result = AAudioStreamBuilder_openStream(b, &stream);
    AAudioStreamBuilder_delete(b);
    if (result == AAUDIO_OK && stream) {
      hz = AAudioStream_getSampleRate(stream);
      if (AAudioStream_requestStart(stream) != AAUDIO_OK)
        close();
    } else
      stream = nullptr;
  }
  void close() {
    if (stream) {
      AAudioStream_requestStop(stream);
      AAudioStream_close(stream);
      stream = nullptr;
    }
    lost = false;
    for (auto &n : notes)
      n.level = 0;
    reader.store(writer.load());
  }
#endif
  void post(int id, float level) {
    if (muted || level <= 0)
      return;
    unsigned w = writer.load(std::memory_order_relaxed);
    if (w - reader.load(std::memory_order_acquire) >= 64)
      return;
    queue[w % 64] = {id, level};
    writer.store(w + 1, std::memory_order_release);
  }
  void samples(float *dst, int count) {
    std::fill(dst, dst + count, 0.f);
    unsigned r = reader.load(std::memory_order_relaxed);
    unsigned w = writer.load(std::memory_order_acquire);
    for (; r < w; r++) {
      auto s = queue[r % 64];
      int k = index++ % 24;
      notes[k] = {s.id, 0, s.amp, 98413u + r * 10973u, 0, 0};
    }
    reader.store(r, std::memory_order_release);
    const float life[] = {.09f, .39f, .89f, .18f, .59f, 1.18f, .29f, .57f, .76f, .29f, .33f, .19f, .61f};
    float step = 1.f / hz;
    for (auto &n : notes) {
      if (n.level <= 0)
        continue;
      for (int i = 0; i < count; i++) {
        float t = step * n.age++;
        float u = 1.f - t / life[n.id];
        if (u <= 0) {
          n.level = 0;
          break;
        }
        n.seed = n.seed * 1664525u + 1013904223u;
        float noise = ((n.seed >> 8) / 8388608.f - 1.f);
        n.low += .137f * (noise - n.low);
        n.last += .046f * (n.low - n.last);
        auto wave = [&](float f) { return sinf(TAU * f * t); };
        float val = 0;
        switch (n.id) {
        case S_CLICK:
          val = wave(944) * .25f + wave(1450) * .14f;
          break;
        case S_LAUNCH:
          val = .68f * wave(136.f / (1 + 11 * t)) + .9f * n.low + .19f * noise;
          break;
        case S_BOOM:
          val = .91f * wave(82.f / (1 + 4 * t)) + n.low * 1.08f + 3 * n.last + .28f * noise * u;
          break;
        case S_BEAM:
          val = .42f * wave(990 / (1 + 6 * t)) + .15f * wave(530 / (1 + 5 * t));
          break;
        case S_PULL:
          val = wave(179 + 400 * t) * .36f + n.low * .66f;
          break;
        case S_FALL:
          val = n.last * 5 + n.low * .99f + .27f * wave(40) + .11f * noise;
          break;
        case S_POINT:
          val = wave(998) * .22f + wave(1497) * .25f;
          break;
        case S_UP:
          val = .4f * wave(t < .105f ? 440 : t < .21f ? 554 : 659) + wave(880) * .24f;
          break;
        case S_DOWN:
          val = wave(244 / (1 + t * 1.3f)) * .39f + .29f * wave(112.f);
          break;
        case S_JET:
          val = n.low * .79f + .16f * noise + .7f * n.last;
          break;
        case S_HIT:
          val = .48f * wave(128) + .64f * n.low + noise * .24f;
          break;
        case S_BLIP:
          val = wave(652) * .41f;
          break;
        case S_ALARM:
          val = wave(540.f + 40 * sinf(t * 28)) * .36f;
          break;
        }
        dst[i] += val * n.level * u * u * min(t * 800, 1.f) * .61f;
      }
    }
    for (int i = 0; i < count; i++)
      dst[i] = dst[i] / (1 + fabsf(dst[i]));
  }
};
static Mixer mix;
void sound(int id, float volume) {
  mix.post(id, volume);
}
