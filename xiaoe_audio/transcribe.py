import os, json, time, sys
import mlx_whisper
WAV = "/Users/lixing/WorkRep/TodoList/xiaoe_audio/wav"
TXT = "/Users/lixing/WorkRep/TodoList/xiaoe_audio/txt"
os.makedirs(TXT, exist_ok=True)
files = sorted(os.listdir(WAV))
start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
end = int(sys.argv[2]) if len(sys.argv) > 2 else len(files)
for i, f in enumerate(files[start:end], start):
    if not f.endswith(".wav"): continue
    out = os.path.join(TXT, f.replace(".wav", ".txt"))
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        print(f"SKIP {i} {f}", flush=True); continue
    t0 = time.time()
    r = mlx_whisper.transcribe(os.path.join(WAV, f), path_or_hf_repo="mlx-community/whisper-large-v3-turbo",
        language="zh", initial_prompt="以下是普通话的课程录音，请使用简体中文并添加标点符号。", verbose=False)
    segs = r.get("segments", [])
    with open(out, "w") as fp:
        fp.write(r["text"].strip() + "\n")
    # also save segments with timestamps
    json.dump([{"s": s["start"], "e": s["end"], "t": s["text"].strip()} for s in segs],
              open(out.replace(".txt", ".seg.json"), "w"), ensure_ascii=False, indent=1)
    print(f"DONE {i} {f} chars={len(r['text'])} ({round(time.time()-t0)}s)", flush=True)
print("ALL TRANSCRIBE DONE", flush=True)
