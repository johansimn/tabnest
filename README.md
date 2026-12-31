# TabNest - Smart Tab Groups

TabNest is a Chrome extension that automatically groups tabs by what they are about and learns from the groups you make. It reads page context (site, URL path, title, headings, description and structured data), not just the domain. Job tabs land in **Job Hunt**. IT and developer tabs land in **IT & Dev**. YouTube Music, YouTube Learning and other YouTube topics each get their own group. Group titles are plain text, with no emoji.

Everything runs on your computer. There is no account, no TabNest server and no analytics.

---

## Install

TabNest works in Chrome 116 or newer on Windows, macOS and Linux.

### Load the folder (quickest)

1. Keep the `tabnest` folder in a safe place. It contains `manifest.json`.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked**.
5. Select the `tabnest` folder.
6. Pin TabNest from the Extensions menu. Open a few tabs about the same topic and the group appears.

TabNest opens its settings page on first install. Open it again any time from the extension icon, then **Rules & settings**.

### Load from the ZIP

`tabnest-extension.zip` (in the project folder, next to `tabnest/`) holds the same files. Unzip it into a folder, then load that folder with **Load unpacked**. Unpacked extensions do not update by themselves. After you change a file, press the reload button for TabNest on `chrome://extensions`.

---

## Try it

Open these tabs in one window:

| Open these tabs | Result |
| --- | --- |
| A LinkedIn job, a Greenhouse role, a company careers page | **Job Hunt** (orange) |
| GitHub, Stack Overflow, Python docs, a router fix guide | **IT & Dev** (blue) |
| Two songs on YouTube | **YouTube · Music** (pink) |
| A Python course and a lecture on YouTube | **YouTube · Learning** (purple) |
| Two comedy or vlog videos on YouTube | **YouTube · Videos** (red) |
| One bank tab on its own | Stays ungrouped until a second finance tab appears |

YouTube Music and YouTube Learning never mix, even when the video is about the same subject as another site.

### Teach it your own groups

1. In Chrome, group two or more tabs yourself and give the group a plain name and a color. For example, **Recipes** with two cooking tabs.
2. Open TabNest settings, then **Smart learning**. The group appears as a learned pattern with its sites and title words.
3. Open a new tab that fits the pattern. TabNest adds it to your group if the group is open, or makes a new group with the same name and color when enough matching tabs are open.

TabNest only learns from groups you make yourself, plus tabs you add by hand to a learned group. It does not learn from its own automatic placements. Learned rules are stored on this device, and you can forget one or all of them in settings.

---

## What it does

- **Groups tabs automatically.** New tabs, title changes, finished page loads and closed tabs trigger a short debounce, then TabNest plans and applies groups.
- **Uses context, not only domains.** A weighted score checks the host, URL path, title, meta description, visible headings, social meta and schema.org types. For example, a LinkedIn `/jobs` page is a job tab, while the LinkedIn feed is social and the Stripe dashboard is finance.
- **Learns from your groups.** Smart learning looks at groups you make yourself. It records sites (except large shared platforms), title words, the group name and the color. A new tab that matches the pattern strongly enough joins that group or a new group with the same plain title. Matching tabs you add by hand to a learned group strengthen the pattern.
- **Splits YouTube by topic.** On YouTube, TabNest reads the video genre (music, education, comedy, science & technology, and so on), channel name and title. If the page does not give a channel, it asks YouTube's public oEmbed endpoint for it. With **Give YouTube tabs their own topic groups** on (default), YouTube gets keys like `youtube:music`, `youtube:learning`, `youtube:tech` and `youtube:general`, so its groups stay separate from regular sites. Turn the setting off to merge them with regular topics.
- **Supports custom groups.** Add a name, color, websites and keywords. Custom rules win over learned and built-in topics. Example: **Design** for `figma.com` plus the keywords `design system` and `wireframe`. Group titles never include emoji. With **Sub-groups for custom groups** on, add an optional parent name so child groups show a shared prefix, like **Plans · Research** and **Plans · Jobs**.
- **Respects your edits.** See [Your edits win](#your-edits-win).
- **Shows a live preview.** The popup lists what TabNest sees in the current window before or after grouping. It can turn automatic grouping on or off, run **Group tabs now**, or **Ungroup TabNest groups**.

### Built-in topics

| Group | Color | What it catches |
| --- | --- | --- |
| Job Hunt | orange | Job boards (LinkedIn Jobs, Indeed), ATS pages (Greenhouse, Lever, Workday), company career pages, job-post titles and JobPosting schema |
| IT & Dev | blue | Code hosts, API docs, Stack Overflow, programming languages, networking, hardware, troubleshooting, tech news and reviews |
| Learning | purple | Courses, tutorials, lectures, study material and learning platforms |
| Music | pink | Songs, albums, playlists, artists, lyrics and music players |
| AI Tools | cyan | AI chat apps, image and video generators, model and prompt pages |
| Shopping | green | Stores, products, carts, orders and deals |
| Finance | yellow | Banking, investing, taxes, budgeting and invoicing |
| News | red | News outlets, live coverage, politics and current events |
| Social | grey | Social networks, feeds, chats and community threads |
| Travel | cyan | Flights, stays, itineraries and trip planning |
| Recipes | orange | Recipes, cooking videos, baking and meal ideas |
| Health | green | Fitness, workouts, nutrition, symptoms and wellbeing |
| Gaming | purple | Video games, playthroughs, esports, mods and game news |
| Work & Docs | blue | Documents, spreadsheets, email, calendars and team tools |
| YouTube Videos | red | YouTube videos that do not fit a clear topic (fallback for YouTube only) |

Each built-in topic has its own keywords, domains and optional URL rules in `lib/categories.js`.

### YouTube examples

- `Adele - Hello` with genre `Music` to **YouTube · Music**
- `Python Full Course for Beginners` with genre `Education` to **YouTube · Learning**
- `How to install Python on Windows 11` with genre `Science & Technology` to **YouTube · IT & Dev**
- `Keyboard Cat!` with genre `Comedy` to **YouTube · Videos**
- A video titled `Yoga for Beginners` on the Howto & Style channel goes to Health, not Learning, when Yoga/Health terms are the strongest signals.
- With **Give YouTube tabs their own topic groups** off, the same tabs join **Music**, **Learning**, **IT & Dev** and **Videos** with non-YouTube tabs.

### Grouping options

| Setting | Choices | Default | Effect |
| --- | --- | --- | --- |
| Grouping style | Strict, Balanced, Broad | Balanced | Minimum score needed to pick a topic: 8, 5 or 3 |
| Smallest group | 2, 3 or 4 tabs | 2 tabs | Topics with fewer matching tabs stay ungrouped |
| Sub-groups for custom groups | On or off | Off | Put custom groups under a parent name, like Plans · Research |

All three are in **Settings > General**. Strong signals such as a matching job-board domain or a job-post schema score well above the threshold. Weak single words need more support.

---

## Your edits win

TabNest stores its own group metadata, so it can tell the difference between its work and yours.

- **Pinned tabs** are always skipped.
- **Groups you made yourself** (or any group TabNest does not manage) are never renamed, recolored or ungrouped. With Smart learning on, TabNest can add matching tabs to a group you made after it learns that pattern. Your original tabs stay fixed in the group.
- **Rename or recolor a TabNest group** releases it, so the group is yours. If Smart learning is on, TabNest learns the new name and color as a fresh pattern.
- **Rename or recolor a learned group** keeps the rule in step with the new name or color. A group you made stays yours.
- **Drag an unrelated tab into a TabNest group** makes it a fixed tab. It stays in the group and counts toward the smallest-group size. In a learned group, that tab also teaches the pattern.
- **Drag a tab out of a TabNest group** suppresses the tab for its current URL. TabNest does not pull it back until the URL changes. If too few tabs remain, the group is ungrouped. A TabNest-added tab pulled out of a group you made stays out for that URL.
- **Delete a TabNest group, or close all its tabs** suppresses surviving tabs for their current URLs, so the group is not recreated at once.
- **Turn off a topic, or exclude a site** ungroups matching auto tabs. Fixed tabs stay put.
- **Ungroup TabNest groups** (popup or shortcut) removes TabNest-managed groups and TabNest-added tabs inside learned groups. Groups you made stay in place with your own tabs. Their tabs are suppressed for their current URLs, so automatic grouping does not rebuild them immediately. **Group tabs now** clears suppressions and groups again.
- **Group tabs now** is a forced sort: it uses the current rules and clears suppressions.
- **Forget a learned pattern** in settings stops TabNest from using it. The matching group you made must be renamed or recolored before TabNest learns it again.
- Chrome can shorten long group titles. A shortened title does not count as a rename.

---

## Popup

Click the TabNest icon in Chrome's toolbar.

- **Auto-grouping switch**: pause or resume automatic grouping. Pausing leaves current groups as they are.
- **This window**: a live list of the groups in the current window, with tab counts, `Ready` / `Grouped` status, a `Learned` note for learned groups and pending tabs. Rows marked `Ready` appear when auto-grouping is paused or tabs are waiting for the next sort. The list scrolls when there are many groups.
- **Group tabs now**: run a forced sort right away and report how many tabs were grouped or updated.
- **Ungroup TabNest groups**: remove only TabNest groups and TabNest-added tabs, and report how many tabs were ungrouped.
- **Rules & settings**: open the full settings page.

Keyboard shortcuts (change them at `chrome://extensions/shortcuts`):

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+G` | Group tabs now |
| `Alt+Shift+U` | Ungroup TabNest groups |

The toolbar badge flashes `✓` after grouping and `↩` after ungrouping.

---

## Settings page

- **General**: auto-grouping, separate YouTube topic groups, sub-groups for custom groups, grouping style, smallest group.
- **Topics**: turn any of the 15 built-in topics on or off. Changes apply right away.
- **Custom groups**: add, edit or delete your own rules. Use websites, keywords or both. A group needs a name and at least one website or keyword. When sub-groups are on, each group can have an optional parent name. Up to 40 custom groups are supported. Color swatches use Chrome's tab group colors.
- **Smart learning**: turn learning on or off, review saved patterns, forget one pattern or forget all of them. Learned patterns show their top sites, title words and how many tabs they came from.
- **Excluded sites**: one site per line or comma-separated. A full URL works too. Subdomains match. Example: `mail.google.com` blocks `https://mail.google.com/...`; `example.com/jobs` blocks only that path and below. Excluded tabs are never inspected or used for learning.
- **How it works**: a short explanation plus the keyboard shortcuts.

Changes save automatically. The header shows **Saving…**, **All changes saved**, or **Couldn’t save**. The **Group open tabs** button in the header runs the same forced sort as the popup button.

---

## How grouping works

1. **Collect.** For each window, TabNest lists normal http/https tabs that are not pinned, not blocked by an excluded site, and not on an extension or browser page.
2. **Read context.** For each eligible tab, it uses its URL host, path and query, then injects a short read-only script into the page once per URL to collect the title, meta description, first headings, Open Graph data, JSON-LD/schema types, and YouTube genre/channel. Results are cached in memory and `chrome.storage.session` so discarded tabs and a sleeping service worker keep their context. A per-page timeout keeps slow pages from blocking the sort.
3. **Score.** Each built-in topic adds points for matching domains, URL rules, schema types, YouTube genre/channel hints and whole-word keywords in the title, headings, description and URL. Custom groups are checked first. Learned groups come next, using their sites and title words with a sensitivity threshold. Built-in topics come last. The highest score at or above the style threshold wins; otherwise the tab stays ungrouped. YouTube videos with no clear topic fall back to YouTube Videos when that topic is enabled.
4. **Learn.** Before planning, TabNest reads groups you made yourself. It skips groups it manages, pinned tabs, excluded sites and titles that contain emoji. For each new tab example it records the site (unless the site is a large shared platform such as YouTube or Google), title words with stop words removed, and a fingerprint so the same page is not counted twice. Every pattern is capped and stored in `chrome.storage.local`. If a group you made matches a pattern, TabNest anchors to it and leaves its name, color and existing tabs alone.
5. **Plan.** A pure planner decides which groups to create, which tabs to add, move or ungroup, and which groups to release. New groups need at least the smallest-group number of tabs. Existing TabNest groups keep their IDs when possible, and fixed tabs count toward the minimum. Matching tabs can join a group you made only when Smart learning is on.
6. **Apply.** TabNest applies the plan through `chrome.tabs.group`, `chrome.tabs.ungroup`, `chrome.tabGroups.update` and `chrome.tabGroups` metadata. It writes suppressed tabs and managed-group metadata to storage, and retries briefly if Chrome reports a tab was closed or still loading.

Matching is whole-word and whole-phrase. For example, `ai` does not match `email`, and `job` does not match `jobs`; `jobs` matches `Jobs at Stripe`. Smart apostrophes are normalized, so `We’re Hiring` matches `we're hiring`.

### Data stored

| Storage | Key | Purpose |
| --- | --- | --- |
| `chrome.storage.local` | `tabnest_settings_v1` | Your settings and custom groups |
| `chrome.storage.local` | `tabnest_learning_v1` | Learned patterns, example fingerprints and dismissed patterns |
| `chrome.storage.local` | `tabnest_managed_v1` | Metadata for TabNest-managed groups: topic key, title, color, window, auto tabs, fixed tabs, anchor flag |
| `chrome.storage.session` | `tabnest_suppressed_v1` | Tabs you pulled out or ungrouped, with the URL they had then |
| `chrome.storage.session` | `tabnest_meta_cache_v1` | Page context cache for the current browser session |

Clearing extension data resets everything. Removing the extension removes its data.

---

## Permissions and privacy

| Permission | Why TabNest needs it |
| --- | --- |
| `tabs` | Read tab URLs, titles, pinned state, group IDs and window IDs; group and ungroup tabs |
| `tabGroups` | Read, create, rename and recolor tab groups; read group IDs and window IDs |
| `storage` | Save settings, custom rules, learned patterns, managed-group metadata, suppressions and the page-context cache |
| `scripting` | Run the small read-only page-context extractor on web tabs |
| `http://*/*`, `https://*/*` | Let the extractor read page metadata on whichever sites you open. Tabs on excluded sites and pinned tabs are never inspected. |

- There is no TabNest server, account, analytics, advertising or telemetry.
- Learning runs on this device with simple weighted patterns. No cloud model, account or API key is used.
- Page details are used only to choose a topic and are kept on this device in extension storage.
- The extractor reads metadata and headings only. It does not collect form input, passwords, cookies or page history.
- Chrome's own pages (`chrome://...`, the Web Store and other extensions' pages) cannot be inspected and are skipped. Local `file://` pages and `view-source:` pages are skipped too.
- One optional network request exists: for a YouTube video whose page has no channel name, TabNest calls YouTube's public oEmbed endpoint (`https://www.youtube.com/oembed`) to get the channel name. That request goes to YouTube, not to a TabNest server. No tab data is sent anywhere else.

---

## Development

The extension has no build step and no runtime dependencies.

```bash
cd tabnest
npm test        # 51 unit tests for classifier, planner, settings and learning (node:test)
npm run check   # syntax check for every JavaScript file
```

Requires Node.js 20 or newer for the tests. The extension itself only needs Chrome 116+.

### Project layout

```
tabnest/
├── manifest.json              Chrome Manifest V3 definition
├── background/
│   ├── service-worker.js      Event handling, metadata cache, learning loop, plan apply, messages, shortcuts
│   └── extract.js             Read-only page metadata extractor (injected)
├── lib/
│   ├── url.js                 URL parsing, domain/path rules, YouTube host and kind helpers
│   ├── categories.js          Built-in topic rules, colors, plain group title formatting
│   ├── learning.js            On-device group learning, pattern storage, anchors and dismissals
│   ├── classifier.js          Weighted context scoring, custom and learned rules, topic selection
│   ├── planner.js             Pure grouping planner and popup preview summary
│   └── settings.js            Defaults, sanitizing, custom groups, input parsing
├── popup/                     Toolbar popup (HTML, CSS, JS)
├── options/                   Settings page (HTML, CSS, JS)
├── assets/logo.svg            Brand mark used in the UI
├── icons/                    16, 32, 48 and 128 px extension icons
├── scripts/icon.html          Source page used to render the icons
└── tests/                     Node tests (classifier, planner, settings, learning)
```

`tabnest-extension.zip` sits next to the `tabnest` folder and contains only the files Chrome needs: `manifest.json`, `background/`, `lib/`, `popup/`, `options/`, `assets/` and `icons/`.

### Verification notes

- All 51 logic tests pass, and every JavaScript file passes `node --check`.
- A browser pass in Chrome for Testing 159 on an isolated profile passed: a plain **Job Hunt** title; learning a manual **Recipes** group; matching tabs joining the user group across two sites; auto-creating a learned **Recipes** group after closing the source group; the rule and group following a rename and recolor to **Weeknight Cooking**; settings and popup views in light, dark and 390 px mobile with no horizontal overflow; **Forget** removing the learned pattern and the TabNest-added tab while the user group and its original tabs stayed.
- Earlier browser passes covered new-tab joins, pause/resume, Group now, Ungroup all, custom groups, YouTube split, manual group protection, rename/recolor release, drag-in fixed tabs and drag-out suppression.
- Sub-groups were checked in Chrome for Testing 159 on an isolated profile with real tabs: Research and Jobs under Plans formed separate Chrome groups titled **Plans · Research** and **Plans · Jobs**, and turning the option off changed the same groups to **Research** and **Jobs**. The General toggle also shows and hides the custom parent field.
- Not verified in a browser: keyboard shortcuts and live YouTube tabs. Real LinkedIn and Greenhouse pages were not opened; job classification is tested with controlled pages and unit tests.

### Known limits

- Chrome tab groups live in one window. Tabs in different windows never join the same group.
- Chrome limits the number of colors, and long group titles are shortened by Chrome.
- Chrome cannot place one tab group inside another. Sub-groups are separate Chrome groups with a shared parent prefix, for example **Plans · Research** and **Plans · Jobs**. Chrome decides their order in the tab strip.
- Tabs with very little text or metadata may stay ungrouped. Try the Broad style or add a custom group with a website or keyword.
- Smart learning needs groups you make yourself. It does not invent topics without examples. Sites that host many unrelated topics (such as YouTube, Google, GitHub and LinkedIn) are learned by title words only, so a pattern there may need a few examples.
- Learned rules are capped at 20 groups, 20 sites and 36 words each. Older or rare examples can be trimmed as new examples arrive.
- Sites that need a login, or that load everything inside a canvas or cross-origin frame, may give little readable metadata. Domain, URL and title signals still work.
- YouTube pages change often. TabNest uses the genre meta tag, channel-name elements, video title and description, with oEmbed as a channel fallback. If YouTube markup changes, title and channel keywords still classify many videos.
- Ungrouped tabs are reconsidered when they change URL or when you press **Group tabs now**. If you ungroup a group with the popup, its tabs stay out of new groups until the URL changes or you press **Group tabs now**.
- TabNest is built and tested for Chrome only. It was not tested in Edge, Brave, Arc or other browsers.
