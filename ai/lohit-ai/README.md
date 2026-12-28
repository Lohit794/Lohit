# Lohit AI

Looking for the app? [Lohit AI for Android](../../android/lohit-ai) includes offline Qwen3 chat, an eight-intent classifier and optional image and video tools.

A CPU-based experiment in routing English and Telugu text to six intents. A scikit-learn pipeline pairs character n-grams with logistic regression. The included synthetic dataset has 36 training prompts and 12 held-out prompts. The run in [evaluation.json](evaluation.json) assigned the expected label to 8 of the 12. This small test does not measure general conversational ability.

## Run locally

Use Python 3.11 or 3.12 from this directory.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python train.py
python assistant.py
```

Try `hello`, `/remember buy milk`, `/notes` and `/quit`. Notes are plaintext. Train locally before starting the assistant. Loading a model file from an untrusted source can execute code.

The optional chat fallback accepts an OpenAI-compatible endpoint via `LOHIT_CHAT_URL`, a model name via `LOHIT_CHAT_MODEL` and an optional `LOHIT_API_KEY`. Prompts sent to an external endpoint leave the device and may incur charges. Without those settings, the router and note commands run locally. Device control and web search are unimplemented.
