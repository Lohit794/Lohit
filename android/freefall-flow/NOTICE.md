# Freefall for Android

The screen assistant is based on [Sandeepgaddam5432/freefall-android](https://github.com/Sandeepgaddam5432/freefall-android/tree/442fd68d6d33a82cee06bea277813bad1d42c1c9/android), revision 442fd68d6d33a82cee06bea277813bad1d42c1c9.

The quick launcher adapts the app-opening rules from [Freefall's instant.py](https://github.com/walidboulanouar/freefall/blob/8fc22dd0255aebf05d1aa777dd2920ebdcdd472a/src/freefall/instant.py). Changes include the native quick launcher, Telugu and English app names, a privacy prompt, default screenshot sharing off and a private application ID. Both Freefall projects use the MIT license below. This is an independent adaptation.

# NOTICE: attribution

This project's Android app (`app/`) is a port/re-implementation of the design and pure logic of **Freefall**,
<https://github.com/walidboulanouar/freefall>, which is licensed under the MIT License:

```
MIT License

Copyright (c) 2026 Freefall contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

Ported concepts: line-command grammar and lenient parser, safety gate rules and kill switch, six-clock latency model and JSONL telemetry,
credential redaction, instant commands, dry-run/live/guide modes, planner prompt structure. The Android code is original Kotlin.
The Android app itself is also offered under the MIT License.
