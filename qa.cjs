const { chromium } = require("playwright-core");
(async () => {
  let b = await chromium.launch({ channel: "msedge" });
  try {
    let p = await b.newPage({ reducedMotion: "reduce" });
    p.on("pageerror", (e) => console.log(e.message));
    p.setDefaultTimeout(5500);
    await p.goto(process.argv[2] || "http://127.0.0.1:5187");
    await p.waitForSelector(".price");
    await p.evaluate(() => document.fonts.ready);
    for (let width of [1366, 390, 320, 768, 1024]) {
      await p.setViewportSize({ width, height: 900 });
      await p.waitForTimeout(200);
      if ([1366, 390].includes(width))
        await p.screenshot({ path: "pg" + width + ".png" });
      for (let j of [0, 1, 2, 3]) {
        await p.locator("nav button").nth(j).click();
        await p.waitForTimeout(90);
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          console.log("overflow", width, j);
      }
      await p.locator("nav button").first().click();
    }
    await p.locator(".item").nth(1).click();
    await p.locator("select").last().selectOption({ label: "Jawa Timur" });
    await p.locator(".tabs button").last().click();
    console.log(await p.innerText(".focus"));
    await p.locator("nav button").nth(1).click();
    await p.locator(".timeline button").click();
    await p.waitForTimeout(540);
    await p.locator(".timeline button").click();
    await p.locator(".rank button").first().click();
    console.log(await p.innerText(".regiontip"));
    await p.locator("nav button").nth(2).click();
    await p.locator(".qty button").nth(1).click();
    console.log(await p.innerText(".bill"));
    await p.locator("nav button").nth(3).click();
    await p.getByText("Lihat residual").click();
    let dl = p.waitForEvent("download");
    await p.getByText("Unduh CSV").click();
    console.log((await dl).suggestedFilename());
    await p.locator("nav button").first().click();
    await p.locator(".tools button").first().click();
    await p.locator(".product").click();
    await p.locator(".choice").last().click();
    console.log(
      await p.innerText(".product"),
      await p.evaluate(
        () => Array.from(document.images).filter((i) => !i.naturalWidth).length,
      ),
    );
  } finally {
    await b.close();
  }
})();
