const fs = await import("node:fs/promises");
const task = await taskSpace(2);
const page = task.page("p3");
const OUT = "/Users/lixing/WorkRep/TodoList/xiaoe_audio";
const manifest = JSON.parse(await fs.readFile(`${OUT}/lessons.json`, "utf8"));
const all = [{ col: "充电日", cid: "p_6231df5de4b02b825855fad1", id: "v_62c2ee0de4b0a51feefb2972", title: "前言：丁叔的碎碎念" }, ...manifest];
const results = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let i = 0;
for (const l of all) {
  i++;
  try {
    await page.goto(`https://appn4n5bdvk6626.h5.xiaoeknow.com/p/course/column/${l.cid}`, { timeout: 30000 });
    await sleep(1200);
    const r = await page.evaluate(async ({ id, cid }) => {
      const res = await fetch("/xe.course.business_go.video.detail_info.get/2.0.0", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: `bizData[resource_id]=${id}&bizData[product_id]=${cid}`
      });
      const j = JSON.parse(await res.text());
      if (j.code !== 0) return { error: j.msg, code: j.code };
      return { url: j.data.video_info.video_audio_url, len: j.data.video_info.video_length };
    }, { id: l.id, cid: l.cid });
    results.push({ ...l, ...r });
    console.log(`${i}/${all.length} ${l.title} ok=${!!r.url} ${r.error || ''}`);
  } catch (e) {
    console.log(`${i}/${all.length} ${l.title} ERR ${String(e).slice(0,100)}`);
    results.push({ ...l, error: String(e) });
  }
}
await fs.writeFile(`${OUT}/audio_urls.json`, JSON.stringify(results, null, 2));
console.log("DONE " + results.filter(r=>r.url).length);
