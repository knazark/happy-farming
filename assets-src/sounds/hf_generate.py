"""Generates the sounds no free recording was found for, with Stable Audio Open on Hugging Face.

    zsh -ic 'uv run --with gradio_client python assets-src/sounds/hf_generate.py'

Needs HF_TOKEN in the environment. Each sound is one ZeroGPU run; a free account gets only a few
a day, so the script stops at the first "quota exceeded" and can simply be run again later: sounds
already made (gen/<name>.wav in the current folder) are skipped. Afterwards convert them to mp3
into public/sounds/candidates and add them to credits.json so they show on /sounds/index.html.
"""
import os, shutil, sys, json
from gradio_client import Client
c = Client("artificialguybr/Stable-Audio-Open-Zero", token=os.environ.get("HF_TOKEN"), verbose=False)
jobs = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hf_jobs.json")))
os.makedirs("gen", exist_ok=True)
for name, prompt, seconds in jobs:
    out = f"gen/{name}.wav"
    if os.path.exists(out):
        print("have", name); continue
    try:
        path = c.predict(prompt=prompt, seconds_total=seconds, steps=60, cfg_scale=7, api_name="/predict")
        shutil.copy(path, out)
        print("ok", name, os.path.getsize(out) // 1024, "KB", flush=True)
    except Exception as e:
        print("FAIL", name, type(e).__name__, str(e)[:160], flush=True)
        if "quota" in str(e).lower() or "exceeded" in str(e).lower():
            break
