# Trench Run

A browser arcade game with touch controls, local scores and an offline cache. Serve this folder at the web root so the service worker and manifest resolve correctly.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000). The game logic and drawing code are in [index.html](index.html).
