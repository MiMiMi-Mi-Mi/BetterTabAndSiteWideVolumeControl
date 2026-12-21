# Architecture

The manifest is the load order for background and content scripts. Each extension page loads its own scripts. Shared classic scripts run in separate Firefox contexts. The extension ships as readable source with no bundler or runtime dependencies.

| File in src | Responsibility |
| --- | --- |
| policy.js | Validate volume and normalize HTTP(S) hostnames. Resolve tab override, saved site level and 100% default in that order. |
| rule-store.js | Read and serialize writes to the local sites array. Publish new state after storage accepts the change. |
| background.js | Own temporary overrides, frame connections, live tab checks and UI notifications. |
| audio.js | Attach players to a shared gain graph per frame. Manage media events and page lifecycle. |
| volume-cap.js | Limit native volume where Web Audio is unavailable. Track previous levels and detect players that fight changes. |
| popup.js | Display the active tab and handle overrides, boost confirmation and saving. |
| settings.js | Parse pasted input, validate the form and manage saved rules. |

## State and failure handling

- Persist only pairs of canonical hostname and integer percentage in the sites key. The 1.0.x format is unchanged. Zero means mute. A null edit removes a saved or temporary setting.
- Writes are ordered. A failed write leaves the previous state available. A failed initial read blocks edits to avoid overwriting unknown data. Failure notifications contain no URL.
- The background owns tab IDs. Closing a tab or leaving the hostname removes the override. Embedded players use the top-level hostname. Each frame receives only its effective percentage.
- A port from an extension page receives a refresh signal. The page reads current state from the background API. The background sends no rule list to a content script.
- A media element can be routed only once. Returning to 100% sets unity gain. The native fallback restores only a value it previously changed. Player references are weak.
- A bulk erase commits an empty list in one storage write. It never clears unrelated extension keys. Previously muted or boosted sites without a tab override return to 100%.

## Extending the add-on

For a new volume behavior, add a policy test first. Keep player-specific work in the audio layer and avoid writing browser history or page content to storage. When changing the volume range, review the slider, numeric input, boost warning and documentation together.

For a new stored field, document why it is needed, how long it remains, how to erase it and how to read older versions. Update tests before changing the schema. Review every permission change and repeat the manual Firefox checks in TESTING.md. Do not include real profiles or URLs in fixtures.
