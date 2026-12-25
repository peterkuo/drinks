# Drinking Glass

**[Open Drinking Glass](https://peterkuo.github.io/drinks/)** · [Browse all apps](https://peterkuo.github.io/webApps/)

A virtual glass for iPhone, iPad, Android phones and tablets, and desktop browsers. Pick from 5 classics (ice water, beer, cola, hot Americano, bubble milk tea) or 16 photorealistic wild prank drinks. Hold the device upright, shake gently or tilt to take a sip. Tap the down arrow at the top to choose a drink. Use ↻ beside it to top up. A full glass ripples when tapped. Open **?** for the Share link, language switcher, offline download and version history.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/drinks/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Controls and limitations

- Hold the device upright and tap **Enable motion**. Grant access if prompted. Wait for **Motion on** before tilting. A green motion icon means the glass has received a usable upright reading. Tap the icon to stop sensing and use touch. If the signal drops out, hold the device upright and retry.
- For a smooth performance on iPhone or iPad, hold the device upright and switch on rotation lock in Control Center before you begin. The app requests portrait lock where supported. Screen compensation alone cannot prevent the system rotation animation. Tilt sideways or bring the top toward your mouth. Setting the device down flat after lifting it can empty the drink.
- Motion depends on browser permissions, available sensors and a secure context. A local network HTTP link supports touch even when sensors are unavailable. Drag across the glass or hold an arrow key to pour, then release. Tap to stir.
- Sound is synthesized after interaction. Check the speaker button, system mute and volume. Backgrounding or locking the device can suspend the simulation and sound.
- The language, last drink and sound preference are stored locally when available. A new visit starts with a full glass. No account, microphone or external assets. Sensor data stays on the device. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs IP addresses for security.
- Open **?** to select one of 18 languages. Automatic uses your primary browser language or English if unsupported. A URL like `?lang=zh-TW` overrides your preference for that visit.

[English](https://peterkuo.github.io/drinks/?lang=en) · [繁體中文](https://peterkuo.github.io/drinks/?lang=zh-TW) · [简体中文](https://peterkuo.github.io/drinks/?lang=zh-CN) · [日本語](https://peterkuo.github.io/drinks/?lang=ja) · [한국어](https://peterkuo.github.io/drinks/?lang=ko) · [Español](https://peterkuo.github.io/drinks/?lang=es) · [Português](https://peterkuo.github.io/drinks/?lang=pt) · [Français](https://peterkuo.github.io/drinks/?lang=fr) · [Deutsch](https://peterkuo.github.io/drinks/?lang=de) · [Italiano](https://peterkuo.github.io/drinks/?lang=it) · [Русский](https://peterkuo.github.io/drinks/?lang=ru) · [Türkçe](https://peterkuo.github.io/drinks/?lang=tr) · [العربية](https://peterkuo.github.io/drinks/?lang=ar) · [हिन्दी](https://peterkuo.github.io/drinks/?lang=hi) · [বাংলা](https://peterkuo.github.io/drinks/?lang=bn) · [Bahasa Indonesia](https://peterkuo.github.io/drinks/?lang=id) · [Tiếng Việt](https://peterkuo.github.io/drinks/?lang=vi) · [ไทย](https://peterkuo.github.io/drinks/?lang=th)

## Install, save and update

In Safari on iPhone or iPad, choose **Share → Add to Home Screen → Add**. On an Android phone or tablet, open Chrome’s **⋮** menu and choose **Install** or **Add to Home screen**. Launch once online from a secure site to finish caching.

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. An incomplete download leaves the installed version in place. Clearing browser data or losing the cache may load a newer release.

To keep this version, press **Ctrl+S** or **⌘S**, or choose **? → Download offline HTML**. Open the downloaded `drinks.html` by itself in a browser that supports JavaScript. Motion and audio availability depend on the browser. The file never checks for updates, even online. Keep it and download a new copy for later versions.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+. Run from the project root.

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). Pass a different port as the last argument to avoid reusing an installed copy. Regenerate the icons when the artwork changes. Rebuild `offline.html` whenever markup, styles, scripts, translations, version or license change. Keep the generated HTML and icons with the source.

After release authorization, use Git and run `node tools/publish.mjs` on a clean main with the confirmed origin. Check the 18 names in `tools/directory-names.json` first. The publisher uses the sibling webapp-kit and webApps checkouts and authenticated GitHub CLI to check the deployment and update the shared directory. Retry the same command after fixing a failed sync. Check the live UI separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Credits](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
