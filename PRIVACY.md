# Privacy

Better Tab and Site-Wide Volume Control 1.1.0 processes audio on your device. It has no server, accounts, advertising, tracking, analytics or crash reporting. It does not record audio or send browsing or audio data to the developer or third parties.

- **Site access.** HTTP and HTTPS permissions let the add-on find audio and video players, including embedded players, and automatically apply your settings. It uses the top-level hostname to choose the rule. A pasted URL is parsed locally without opening it.
- **Saved rules.** Choosing Save stores the hostname and percentage in local Firefox extension storage. The add-on does not save URL paths, search terms, timestamps, page titles or a browsing log. It does not use Firefox Sync. Someone with access to your Firefox profile could see your saved websites.
- **Temporary settings.** Tab overrides and player status are kept in memory. Private tabs can use existing saved rules when explicitly enabled in Firefox. They cannot save a site from the popup. Rules are shared across containers.
- **Website behavior.** Some players require changing the media element's native volume. The site can observe this and may remember the level. The extension cannot control a website's own network traffic or Firefox's update checks.
- **Removal.** Open Settings and choose Remove next to a rule, or confirm Delete all rules to erase the entire saved list. Saved entries otherwise remain in the profile until removed. Deleting a rule leaves active tab overrides in place. Closing a tab clears its override.

## Scope

Firefox provides tab and frame URLs to the extension while it applies rules. The add-on extracts hostnames in memory. Pasted addresses are parsed within Settings. Ports carry volume levels, player status messages and refresh signals inside Firefox. The extension does not send these to a server. Private windows may still reveal existing preferences to someone using the same profile through the displayed volume or player behavior.

This notice covers the extension itself. If you publish it, document any separate processing by a support mailbox, issue tracker or distribution website. Avoid asking users for an entire list of saved sites when a single redacted example is enough.
