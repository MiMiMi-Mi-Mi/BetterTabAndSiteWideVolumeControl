# Release checks for 1.1.0

The packaged extension was loaded temporarily in Firefox ESR 153.8.0 on Linux. A local looping tone and virtual audio output were used. With a nominal peak of 200 sample units, recorded peaks were 100 at 50%, 299 at 150%, 0 at mute and 149 at 75%. These are signal measurements, not hearing safety measurements.

## Repeat manually

1. Start at low device volume. Play the same HTML audio file in two tabs on one hostname. Save 50%, then mute one tab and change the rule to 75%. Only the unmuted tab should follow the change.
2. Reset the muted tab to the site rule. Enable boost and check the warning and extra confirmation before saving. Remove the boosted rule.
3. Reload a tab with an override. Navigate to a second hostname and check the default is 100%.
4. Test media served by another origin without CORS. Expect a ceiling and no boost. If the player continuously resets its own volume, expect a warning and no endless volume writes.
5. Reject FTP, file URLs, wildcard hosts and links with credentials. Check hostname normalization on HTTP(S) paths.
6. If private access is enabled, verify the popup hides Save and the regular window's rule list remains unchanged after a private tab adjustment.

## Scope

The popup was tested as an extension page with the active tab supplied by a harness. The private flag was simulated. Full toolbar interaction, actual private windows, live YouTube, DRM playback and cross-browser support remain unverified. No CPU or memory benchmark was performed.

## Privacy checks

A browser HTTP observer saw zero requests attributed to this extension while testing local pages, rules, volume changes and navigation. The browser and pages also made their own requests. The observer checked HTTP(S) attribution, not all browser traffic. The static tests flag common networking and remote-resource APIs and cannot establish the absence of all future leaks.

A temporary 1.0.2 installation saved a 42% rule from a URL with a path and query. Loading 1.1.0 over it in the same profile retained only the hostname and level. The harness tested cancellation and acceptance of Delete all rules with simulated confirmation responses. The saved list emptied and a 25% tab override remained active.

## Signed release verification

Firefox ESR 153.8.0 on Linux accepted the original 1.1.0 XPI as a permanent installation with signature enforcement enabled. Firefox reported the signed state and an active extension before and after a clean restart in the same profile. A saved 42% example.org rule persisted. Eleven payload files were byte-identical to src/. The manifest matched exactly after deterministic JSON formatting. Five additional files contained Mozilla signing metadata.
