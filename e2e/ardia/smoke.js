/**
 * Landing-page smoke test, run inside the page by `ardia browse eval --stdin`
 * (see e2e/run.sh). A failed check throws, so Ardia prints the reasons and
 * exits 1; a passing run returns the report below as JSON.
 */
(() => {
  const REPO_URL = "https://github.com/JustMarkDev/music-companion";
  const RELEASES_URL = `${REPO_URL}/releases`;
  const checks = [];
  const failures = [];

  function check(name, passed, detail) {
    checks.push(name);
    if (!passed) failures.push(detail ? `${name} (${detail})` : name);
  }

  const text = (node) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
  const href = (node) => node?.getAttribute("href") ?? "";
  const count = (selector) => document.querySelectorAll(selector).length;

  // Landing page shell.
  check("served over http(s)", location.protocol === "http:" || location.protocol === "https:");
  check("title names Music Companion", document.title.includes("Music Companion"), document.title);
  check("exactly one h1", count("h1") === 1, String(count("h1")));

  const brand = document.querySelector("header.nav a.brand");
  check("brand links home", href(brand) === "/" && text(brand).includes("Music Companion"));

  const headline = document.querySelector("main .hero h1");
  check("hero headline rendered", Boolean(headline) && text(headline).length >= 8, text(headline));

  const lede = document.querySelector("main .hero .lede");
  check("hero lede rendered", Boolean(lede) && text(lede).length >= 40);

  check("demo mounted", Boolean(document.querySelector("#demo")?.firstElementChild));
  check("players section", count("main .players .player-logos > li") === 6);
  check("open-source section", Boolean(document.querySelector("main .open-source.card")));
  check("footer navigation", Boolean(document.querySelector("footer.footer nav")));

  const githubLinks = [...document.querySelectorAll(`a[href="${REPO_URL}"]`)];
  check("GitHub calls to action", githubLinks.length >= 2, String(githubLinks.length));

  const footerLinks = [...document.querySelectorAll("footer.footer nav a")].map(href);
  check(
    "footer links releases, license and issues",
    footerLinks.includes(`${RELEASES_URL}`) &&
      footerLinks.includes(`${REPO_URL}/blob/main/LICENSE`) &&
      footerLinks.includes(`${REPO_URL}/issues`),
    footerLinks.join(", "),
  );

  // Download affordance: a real link on Windows/macOS, a coming-soon label on Linux.
  const userAgent = navigator.userAgent;
  const platform = /android|iphone|ipad|ipod/i.test(userAgent)
    ? "windows"
    : /mac os x|macintosh/i.test(userAgent)
      ? "macos"
      : /linux|x11|cros/i.test(userAgent)
        ? "linux"
        : "windows";
  const platformName = { windows: "Windows", macos: "macOS", linux: "Linux" }[platform];
  const downloadLinks = [...document.querySelectorAll("a[data-download]")];
  const disabledDownloads = [...document.querySelectorAll(".key.download[aria-disabled='true']")];

  if (platform === "linux") {
    check("no download link for unsupported platform", downloadLinks.length === 0);
    check(
      "two coming-soon labels",
      disabledDownloads.length === 2,
      String(disabledDownloads.length),
    );
    check(
      "coming-soon labels name Linux and say so",
      disabledDownloads.every(
        (node) => text(node).includes(platformName) && /coming soon|in arrivo/i.test(text(node)),
      ),
      disabledDownloads.map(text).join(" | "),
    );
  } else {
    check("two download links", downloadLinks.length === 2, String(downloadLinks.length));
    check("no disabled download label", disabledDownloads.length === 0);

    downloadLinks.forEach((link, index) => {
      const url = link.href;
      const label = text(link);
      const name = `download link ${index + 1}`;
      let absolute = null;
      try {
        absolute = new URL(url);
      } catch {
        // Reported by the next check.
      }

      check(`${name} is absolute https`, absolute?.protocol === "https:", url);
      check(
        `${name} points at GitHub releases`,
        absolute?.host === "github.com" &&
          absolute.pathname.startsWith("/JustMarkDev/music-companion/releases/"),
        url,
      );
      check(`${name} names ${platformName}`, label.includes(platformName), label);
      check(`${name} has download wording`, /download|scarica/i.test(label), label);
    });

    const heroDownloads = count("main .hero a[data-download]");
    const openSourceDownloads = count("main .open-source a[data-download]");
    check("hero has its download link", heroDownloads === 1, String(heroDownloads));
    check(
      "open-source card has its download link",
      openSourceDownloads === 1,
      String(openSourceDownloads),
    );
  }

  if (failures.length > 0) {
    throw new Error(
      `Landing smoke test failed (${failures.length}/${checks.length}):\n- ${failures.join("\n- ")}`,
    );
  }

  return {
    ok: true,
    checks: checks.length,
    platform,
    title: document.title,
    url: location.href,
    downloadLinks: downloadLinks.map((link) => link.href),
  };
})();
