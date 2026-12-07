import os, re
TXT = "/Users/lixing/WorkRep/TodoList/xiaoe_audio/txt"
for f in os.listdir(TXT):
    if not f.endswith(".txt"): continue
    p = os.path.join(TXT, f)
    t = open(p).read()
    # remove long runs of repeated single char (hallucination), e.g. 注注注注... (>=6)
    t = re.sub(r'(.)\1{5,}', '', t)
    # remove spaces
    t = re.sub(r'\s+', '', t)
    open(p, "w").write(t)
    print(f, len(t))
