import { createServer } from "node:http";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { record } from "../src/runner.mjs";
import { publish } from "../src/report.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export async function demo(dir) {
  const html = await readFile(new URL("./checkout.html", import.meta.url));
  const server = createServer(async (req, res) => {
    if (req.url === "/orders" && req.method === "POST") {
      await delay(450);
      res
        .writeHead(201, { "content-type": "application/json" })
        .end('{"ok":true}');
    } else if (["/original", "/fixed"].includes(req.url)) {
      res
        .writeHead(200, { "content-type": "text/html; charset=utf-8" })
        .end(html);
    } else res.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  try {
    const report = await record({
      title: "Ticket checkout",
      subtitle: "Solar Sound Festival",
      request: "**/orders",
      builds: [
        { name: "Original", url: base + "/original" },
        { name: "Fixed", url: base + "/fixed" },
      ],
      viewport: { width: 390, height: 438 },
      workers: 3,
      async flow({ page, frame, check, profile, press }) {
        const orders = [];
        page.on("response", (response) => {
          if (response.url().endsWith("/orders") && response.status() === 201)
            orders.push(response);
        });
        await frame("Open event");
        await page.locator("#add").click();
        await frame("Add ticket");
        check(
          "Basket total",
          (await page.locator("#amount").innerText()) === "$128.00",
          "2 tickets × $64.00",
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        check(
          "Fits viewport",
          overflow <= 0,
          overflow > 0
            ? overflow + " px horizontal overflow"
            : "No horizontal scrolling",
        );
        await press(page.locator("#buy"));
        await frame("Place order");
        await page.waitForSelector("body[data-done]");
        await frame("Receipt");
        if (profile.id === "drop") {
          const retry = await page.getByText("Try again").isVisible();
          check(
            "Recovery available",
            retry,
            retry ? "Retry button visible" : "Stuck on Processing…",
          );
          check("No order placed", !orders.length, orders.length + " accepted");
        } else {
          check(
            "Exactly one order",
            orders.length === 1,
            orders.length + " accepted",
          );
          const total = await page.locator("#amount").innerText();
          check(
            "Correct charge",
            total === "$128.00",
            total + " charged · $128.00 expected",
          );
        }
      },
    });
    return await publish(report, dir);
  } finally {
    server.close();
  }
}
if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
)
  await demo("dist");
