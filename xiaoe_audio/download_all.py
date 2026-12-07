import json, subprocess, os, time, sys, urllib.request, concurrent.futures
OUT = "/Users/lixing/WorkRep/TodoList/xiaoe_audio"
items = json.load(open(f"{OUT}/audio_urls.json"))
os.makedirs(f"{OUT}/mp3", exist_ok=True)
os.makedirs(f"{OUT}/wav", exist_ok=True)

def safe(s): return "".join(c for c in s if c not in '/\\:*?"<>|').strip()

def do(item):
    name = f"{item['col']}_{safe(item['title'])}"
    mp3 = f"{OUT}/mp3/{name}.mp3"
    wav = f"{OUT}/wav/{name}.wav"
    if os.path.exists(wav) and os.path.getsize(wav) > 1000:
        return (name, "exists")
    try:
        req = urllib.request.Request(item['url'], headers={"Referer": "https://appn4n5bdvk6626.h5.xiaoeknow.com/", "User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=180) as r, open(mp3, "wb") as f:
            while True:
                chunk = r.read(1 << 20)
                if not chunk: break
                f.write(chunk)
        r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", mp3, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", "-f", "wav", wav], capture_output=True)
        return (name, f"ok {os.path.getsize(wav)//1048576}MB" if r.returncode == 0 else "ffmpeg fail " + r.stderr.decode()[:120])
    except Exception as e:
        return (name, "ERR " + str(e)[:100])

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
    futs = {ex.submit(do, it): it for it in items}
    for f in concurrent.futures.as_completed(futs):
        name, status = f.result()
        print(f"{name}: {status}", flush=True)
print("DOWNLOAD ALL DONE")
