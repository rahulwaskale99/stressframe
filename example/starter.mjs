// Start your local app and replace this URL. Only run on systems you control.
export default {
  title: "Homepage layout",
  builds: [{ name: "Local", url: "http://localhost:3000/" }],
  profiles: ["control", "compact", "text"],
  async flow({ page, frame, check }) {
    await page.locator("body").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await frame("Home");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    check("No horizontal scrolling", overflow <= 0, overflow + " px overflow");
    check("Page has a title", Boolean((await page.title()).trim()));
  },
};
