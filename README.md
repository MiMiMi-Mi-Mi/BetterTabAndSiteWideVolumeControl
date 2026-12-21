# Better Tab and Site-Wide Volume Control

A Firefox desktop extension for setting per-site and per-tab volume. Firefox 140+ · Version 1.1.0 · Mozilla-signed installer available.

Set www.youtube.com to 50% and raise one tab to 80%. Other YouTube tabs stay at 50%, while unrelated sites keep their own levels.

[Privacy](PRIVACY.md) · [Testing](TESTING.md) · [Architecture](ARCHITECTURE.md) · [Release plan](RELEASING.md)

## Install in Firefox

1. Download the [signed 1.1.0 XPI](https://github.com/MiMiMi-Mi-Mi/BetterTabAndSiteWideVolumeControl/releases/download/v1.1.0/BetterTabAndSiteWideVolumeControl-1.1.0.xpi) or visit [Releases](https://github.com/MiMiMi-Mi-Mi/BetterTabAndSiteWideVolumeControl/releases).
2. In Firefox, open `about:addons`, select the gear menu, choose **Install Add-on From File** and select the downloaded XPI.
3. Review the site permissions, confirm installation and reload any open media tabs. Save a site rule to keep it across restarts.

If you used a temporary build, restart Firefox before installing. The source archives are for development. The [checksum](releases/SHA256SUMS) covers the original signed file.

## Try the source locally

1. Open `about:debugging#/runtime/this-firefox` and choose **Load Temporary Add-on**.
2. Select `src/manifest.json` or the packaged extension ZIP. Reload any media tabs already open.
3. Open the toolbar popup and set the tab volume. Use **Save for this site** for an exact hostname rule. Manage rules in **Settings**.

Firefox removes temporary extensions on restart. A permanent release for standard Firefox requires Mozilla signing. See [Mozilla's installation guide](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/).

## What the slider means

A tab override wins over the site rule. It survives same-host reloads and clears on a host change or tab closure. Rules ignore the path, port and HTTP versus HTTPS. Embedded HTTP(S) players follow the top-level site. Unlisted sites start at 100%.

For supported media, 50% halves the player's audio signal. It does not set system volume. Boost extends the slider to 300%. Lower device volume first. Loud sound can damage hearing and high gain can introduce distortion. Saved boosts apply automatically on subsequent visits.

## Compatibility

- Designed for standard HTML audio and video. Custom Web Audio players, protected content, detached elements and closed shadow trees may be unreachable.
- Some third-party players only allow a native volume ceiling. A site may remember that setting. If a player repeatedly overrides it, Better Tab and Site-Wide Volume Control stops trying and shows a warning. Use Firefox tab mute for reliable silence.
- An audio graph can remain connected after returning to 100%. If playback goes silent when a player switches sources, reset the volume, remove any site rule and reload. Other audio extensions may conflict.
- Browser-internal and restricted pages may block the extension. The popup may require a page click to start processing.

## Privacy and permissions

The add-on requests HTTP and HTTPS site access to apply rules automatically, including in embedded players. This is broad access. Review the files in src before installing. The storage permission saves hostname and percentage pairs in Firefox local extension storage. The add-on keeps current tab settings in memory. Private tabs, if allowed, can use existing rules but cannot save a site through the popup. Rules are shared across containers.

Better Tab and Site-Wide Volume Control has no telemetry, accounts, remote scripts, analytics or external dependencies. It does not record or upload audio. Removing a rule deletes it from the saved list. Please omit URLs, private browsing details and credentials from public bug reports.

## Development

The src directory contains the complete add-on. No dependency installation or compilation is needed. From the repository root, run the tests with Node.js 20+ and package a fresh ZIP with Info-ZIP.

```sh
node --test tests/*.mjs
(cd src && zip -X -FS ../BetterTabAndSiteWideVolumeControl-1.1.0.zip *.js *.html *.css *.svg manifest.json)
```

The tests use a mock Firefox background API. For real browser checks, see [Testing](TESTING.md).

See [Privacy](PRIVACY.md) for what websites can observe and how to remove saved rules. The internal Firefox ID retains the original Cadence identifier for update compatibility.

## Maintaining the code

See [Architecture](ARCHITECTURE.md) for entry points, state ownership and rules for future changes. The test suite runs directly with Node, without a package install.

### Changes in 1.1.0

- Updates the open popup and Settings on events instead of polling or guessing when storage writes finish.
- Checks the current tab again before a popup save and rejects private tabs and changed hostnames.
- Adds **Delete all rules** with confirmation. This clears site defaults while leaving current tab overrides alone.
- Keeps the Firefox extension ID and the existing saved rule format. Existing supported site rules require no conversion.
