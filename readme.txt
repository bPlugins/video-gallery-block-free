=== Video Gallery Block - display your videos in a filterable gallery ===
Contributors: bplugins, abuhayat, himur98
Tags: video gallery, youtube gallery, vimeo gallery, youtube feed, video playlist
Tested up to: 7.2
Stable tag: 1.8.3
Requires PHP: 7.4
Requires at least: 6.5
Donate link: https://www.buymeacoffee.com/abuhayat
License: GPLv3 or later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Show a YouTube channel, playlist or Vimeo videos as a gallery that updates itself. Video SEO, visitor consent and Google Analytics tracking.

== Description ==

**Turn scattered YouTube and Vimeo videos into a filterable gallery your visitors can browse and play in a lightbox. No code required.**

**[Video Gallery Block](https://bplugins.com/products/video-gallery-block/)** | **[Pricing](https://bplugins.com/products/video-gallery-block/pricing/)** | **[Docs](https://bplugins.com/docs/video-gallery-block/)** | **[Support](https://bplugins.com/support/)** | **[Demo](https://bblockswp.com/demo/video-gallery)**

https://youtu.be/BqockphExRI

Build responsive video galleries from YouTube, Vimeo, Facebook and your own video files in the block editor. Organize videos into albums, let visitors filter by category, and play everything in a lightbox.

### Included Free

- **Automatic channel feeds** from a YouTube channel or playlist, or a Vimeo profile, channel, group or showcase.
- **Video SEO markup:** Schema.org `VideoObject` JSON-LD for every video that has a title and a thumbnail.
- **Ask before loading (off by default):** no player loads and no third-party cookie is set until the visitor agrees.
- **Google Analytics 4 video events:** play, 25%, 50%, 75% and finished.
- **Thumbnails served from your own site:** copied to your Media Library over the first page views. Once they are saved, a page view sends no request to YouTube or Vimeo until a visitor plays a video.
- **Fast:** no jQuery, rendered on the server, and scripts load only on pages that use the block.

### Free Features

Watch how a YouTube or Vimeo channel fills the gallery by itself:

https://youtu.be/mtPZe8Uxd8s

- **Responsive grid:** separate column counts and gaps for desktop, tablet and mobile.
- **Albums and filters:** organize videos into albums and let visitors filter by category.
- **Video sources:** YouTube, Vimeo, Facebook and your own video files from the Media Library.
- **Channel auto-feed:** new uploads appear on the schedule you choose (hourly to daily), or click Check now. Vimeo needs no key; YouTube needs a free Data API key once, with setup steps in the sidebar.
- **AI helper (optional):** describe the gallery you want and preview the changes before you apply them, write titles for videos that have none, and sort videos into albums. It needs WordPress 7.0 or newer and an AI provider connected under Settings > Connectors. Nothing happens until you press a button, and you can undo it.
- **Bulk import:** paste video links, one per line; titles and posters come from YouTube and Vimeo with no API key.
- **Section patterns:** five finished patterns in the inserter (album filters, course library, product demo, customer stories, portfolio showreel).
- **Load more:** show a first batch of videos and reveal the rest with a button.
- **YouTube Shorts filter:** show every video, hide Shorts, or show only Shorts.
- **Play in place:** play a video inside its own tile instead of the lightbox.
- **Easy editing:** pick many videos from the Media Library, drag files or links onto the gallery, and drag videos to reorder them.

### Pro Version

[Video Gallery Block Pro](https://bplugins.com/products/video-gallery-block/pricing/) is a separate plugin with extra blocks and options. Nothing in the free block is limited to make room for it.

- **31 more video blocks:** sliders, carousels, playlist galleries, masonry and bento grids, a video wall with floating player, hotspot scenes, map galleries and more.
- **More Video Gallery options:** Cards, List and Showcase layouts (a big player with a row of thumbnails, arrows, scroll dots, and search and sorting for visitors), title placement, view and like counts, preview on hover and live stream badges.
- **More feed sources:** merge up to 10 channels or playlists, plus Live, Search and chosen-videos feeds.
- **Design and support:** more styling options in the Pro blocks and priority email support.

The Pro blocks appear in the inserter next to the free block once the Pro plugin is active. See them in the [live demos](https://bblockswp.com/demo/video-gallery).

= Feedback =

- Enjoying Video Gallery Block? A quick [rating on WordPress.org](https://wordpress.org/support/plugin/video-gallery-block/reviews/#new-post) helps other people find it.
- Have a feature request? [Send us your feedback](mailto:support@bplugins.com 'Send feedback')

== Installation ==

1. Go to **Plugins > Add Plugin**, search for **Video Gallery Block**, then click **Install Now** and **Activate**. Or upload `video-gallery-block.zip` under **Plugins > Add Plugin > Upload Plugin**.
2. Add the **Video Gallery Block** to any post or page in the block editor.

== Frequently Asked Questions ==

= How do I show my latest YouTube videos automatically? =
In the block's **Video source** panel choose **YouTube / Vimeo**, paste your channel or playlist link and pick how often to check. New uploads then appear on their own. You can also click **Check now**. One feed shows up to 1,000 YouTube videos; Vimeo gives up to 60.

= Do I need a YouTube API key? =
For a YouTube channel or playlist feed, yes: a free YouTube Data API key, set up once. The sidebar walks you through it with links. Vimeo feeds need no key. Adding single videos by link, or many with Bulk Import, needs no key for either site. [How to get a YouTube API key in 2 minutes (video)](https://youtu.be/0cIHKcSjCmQ).

= Can videos wait for the visitor's consent before setting cookies? =
Yes. Turn on **Ask before loading YouTube / Vimeo** under Privacy & SEO. It covers Facebook videos too. The player, and with it any third-party cookie, loads only after the visitor agrees, and the choice is remembered.

= Does the plugin use AI? Is any of my data sent anywhere? =
Only if you choose to use it. The **Edit with AI** panel uses the AI provider you connect under Settings > Connectors. The plugin has no AI server. If you paste a provider's key on the AI Setup page, WordPress saves it in its own Connectors setting on your site; it is never sent to bPlugins. When you press a button, WordPress sends your provider the text you typed and the gallery's settings. For titles it sends the page title and the video links with their file names, and for albums the video titles and your album names. Nothing is applied until you click **Apply**, and you can **Undo** it. With no provider connected, nothing is sent.

= Does it add video schema so my videos can appear in Google? =
Yes. Each video that has a title and a thumbnail gets Schema.org `VideoObject` markup. If your SEO plugin already does this, switch **Video SEO markup** off under Privacy & SEO.

= Can I use it with Elementor or the classic editor? =
Yes. Use the `[vidgalblk_video_gallery]` shortcode (the older `[video_gallery]` still works) or the shortcode generator in the plugin dashboard.

= Is Video Gallery Block free? What does Pro add? =
Yes. The free version has everything listed under Free Features. Pro is a separate plugin that adds 31 more video blocks, Cards, List and Showcase layouts, live streams, view and like counts, preview on hover, and up to 10 channels merged in one feed.

= How do I get support? =
Use the WordPress.org support forum. Step by step guides are in the [documentation](https://bplugins.com/docs/video-gallery-block/).

== Screenshots ==

1. Show your YouTube or Vimeo channel on your site, with new uploads added automatically
2. Album filters for your video library
3. Classic Shortcode Generator
4. Videos play in a clean lightbox
5. Looks great on desktop and phone
6. Play videos inside the tile
7. Ask before loading YouTube (consent option)

== External Services ==

Nothing is sent anywhere when you install or activate the plugin. The admin fonts, icon and sample video ship with the plugin. The services below are contacted only to show the videos you add, or when you open a dashboard page that needs one.

= YouTube (Google) =
* **YouTube Data API** (`https://www.googleapis.com/youtube/v3/`): used only for a YouTube channel or playlist feed, and for "Show upload time". Your server sends the channel or playlist ID (or the video IDs), your own API key and your site's address, when the feed refreshes on the schedule you chose or when you click Check now. When you paste an API key, your server sends it once to check that it works. Your site keeps the answers for up to 30 days, then refreshes or deletes them. If you copy a feed's videos to My videos, their links and titles are saved in your gallery.
* **YouTube oEmbed** (`https://www.youtube.com/oembed`): when you paste a single video's link as a feed, your server sends that link to find the video's channel. When you add a YouTube video in the editor, WordPress asks oEmbed for its title and thumbnail.
* **Thumbnails** (`https://img.youtube.com`, `https://i.ytimg.com`): your server downloads a video's thumbnail by its video ID and saves it to your Media Library, so visitors load it from your site. Until it is saved, and in the editor, it loads from YouTube.
* **Player** (`https://www.youtube-nocookie.com`, `https://www.youtube.com`): when a visitor plays a YouTube video, the player loads from YouTube with the video ID, and YouTube receives the visitor's IP address and browser details. With the ask-before-loading option on, the player does not load until the visitor agrees.
* Terms: [YouTube Terms of Service](https://www.youtube.com/t/terms), [YouTube API Services Terms](https://developers.google.com/youtube/terms/api-services-terms-of-service). Privacy: [Google Privacy Policy](https://policies.google.com/privacy).

= Vimeo =
* **Vimeo API and feeds** (`https://vimeo.com/api/v2/`, `https://vimeo.com/.../videos/rss`): used only for a Vimeo feed. Your server sends the profile, channel, group or showcase name when the feed refreshes or when you click Check now.
* **Vimeo oEmbed** (`https://vimeo.com/api/oembed.json`): your server sends a Vimeo video link to get its thumbnail and upload date.
* **Thumbnails and player** (`https://i.vimeocdn.com`, `https://player.vimeo.com`): thumbnails are saved to your Media Library the same way. When a visitor plays a Vimeo video, the player loads from Vimeo with the video ID (with "do not track" on), and Vimeo receives the visitor's IP address and browser details.
* Terms: [Vimeo Terms of Service](https://vimeo.com/terms), [Vimeo API Terms](https://vimeo.com/legal/service-terms/api). Privacy: [Vimeo Privacy Policy](https://vimeo.com/privacy).

= Google Analytics (Google) =
* **Video events (off by default):** only when you turn on "Send play events to Google Analytics" in a gallery block. The plugin does not load Google Analytics itself. If your site already has Google Analytics 4 or Google Tag Manager, the visitor's browser passes the events video_start, video_play, video_watch_progress and video_watch_complete to it, with the video's title, provider and link. Without Google Analytics on the site, nothing is sent.
* Terms: [Google Analytics Terms of Service](https://marketingplatform.google.com/about/analytics/terms/us/). Privacy: [Google Privacy Policy](https://policies.google.com/privacy).

= Facebook (Meta) =
* **Video player** (`https://www.facebook.com/plugins/video.php`): only for Facebook videos you add. When a visitor plays one, the player loads from Facebook with the video's link, and Facebook receives the visitor's IP address and browser details. With the ask-before-loading option on, the player does not load until the visitor agrees.
* Terms: [Meta Terms of Service](https://www.facebook.com/terms.php). Privacy: [Meta Privacy Policy](https://www.facebook.com/privacy/policy/).

= Share buttons in the lightbox =
* **Facebook, X and Pinterest share links:** nothing is sent until a visitor clicks one. Then that site opens in a new tab with the video's link and title, and receives the visitor's IP address and browser details.
* Terms and privacy: [Meta](https://www.facebook.com/terms.php) / [Privacy](https://www.facebook.com/privacy/policy/), [X](https://x.com/tos) / [Privacy](https://x.com/privacy), [Pinterest](https://policy.pinterest.com/terms-of-service) / [Privacy](https://policy.pinterest.com/privacy-policy).

= Google Fonts =
* (`https://fonts.googleapis.com`, `https://fonts.gstatic.com`): used to display a Google font you pick in the block's typography settings. It is off by default. Nothing is requested from Google until an administrator turns on "Google Fonts" on the dashboard Settings page. With it on, the visitor's browser (and the editor, for the author) loads the font from Google, and Google receives the visitor's IP address and browser details.
* Terms: [Google Terms of Service](https://policies.google.com/terms). Privacy: [Google Privacy Policy](https://policies.google.com/privacy).

= AI provider =
* **Key page links.** The AI setup screen links to the key pages of Google (`aistudio.google.com`), OpenAI (`platform.openai.com`) and Anthropic (`console.anthropic.com`). They open in a new tab only if an administrator clicks them. Nothing is sent from your site. Terms and privacy: [Google](https://policies.google.com/terms) / [Privacy](https://policies.google.com/privacy), [OpenAI](https://openai.com/policies/terms-of-use/) / [Privacy](https://openai.com/policies/privacy-policy/), [Anthropic](https://www.anthropic.com/legal/consumer-terms) / [Privacy](https://www.anthropic.com/legal/privacy).
* **AI provider you connect (optional).** The Edit with AI panel sends your request to the provider you connected in WordPress, only when you press a button. What is sent: the text you typed and the gallery's settings; for titles, the page title and the video links with their file names; for albums, the video titles and your album names. Only Authors, Editors and Administrators can use it. When one of them selects a gallery block in the editor, or an administrator opens the AI Setup page, WordPress may also check that the provider can be reached, sending only your key.

= Plugin dashboard (Help & Demos) =
The Help & Demos and Upgrade pages are shown only to administrators. They make no requests on their own, except the AI Setup page (see AI provider above). The sites below are opened only when you click a link to them. No data about your site is sent.
* **Live demos** (`https://bblockswp.com`): only on the **Demos** tab, after you click a demo. The demo opens in a new browser tab, and your browser sends its IP address and browser details to that site. [Terms](https://bplugins.com/terms-of-service/) | [Privacy Policy](https://bplugins.com/privacy-policy/).
* **Facebook group** (`https://facebook.com`): only when you click the community link in the dashboard. The group opens in a new browser tab. [Terms](https://www.facebook.com/terms.php), [Privacy Policy](https://www.facebook.com/privacy/policy/).
* **Freemius checkout** (`https://checkout.freemius.com`): only when you click a Buy button on the **Pricing** tab. What you enter there goes to Freemius. [Terms](https://freemius.com/terms/), [Privacy Policy](https://freemius.com/privacy/).

== Source Code ==

The non-minified source code is public on GitHub:
* **Plugin source:** [github.com/bPlugins/video-gallery-block-free](https://github.com/bPlugins/video-gallery-block-free), version [1.8.3](https://github.com/bPlugins/video-gallery-block-free/tree/v1.8.3)
* **Shared components that `src` imports:** [github.com/bPlugins/bpl-tools](https://github.com/bPlugins/bpl-tools), version 3.2.1, commit [0d99103](https://github.com/bPlugins/bpl-tools/tree/0d99103)

To build it, clone both repositories into the same parent folder, check out commit `0d99103` in `bpl-tools` and run `npm ci` there, then `npm ci` and `npm run build` in the plugin folder.

== Third-Party Libraries ==

This plugin uses the following third-party libraries. The licence texts are in `public/third-party-licenses.txt`.

* [Plyr](https://github.com/sampotts/plyr) 3.8.5 - MIT License (compiled into the block's JavaScript, powers the video player UI). `scripts/plyr-text-loader.js` in the source makes it show Vimeo caption text and track names as plain text.
* [PeekBox](https://github.com/bPlugins/peekbox) 1.1.1 - MIT License (compiled into the block's JavaScript and stylesheet, powers the lightbox). Readable source: https://github.com/bPlugins/peekbox/tree/v1.1.1/src
* [Roboto](https://github.com/googlefonts/roboto-3-classic) and [Lato](https://www.latofonts.com/) fonts - SIL Open Font License 1.1 (bundled in `public/fonts` for the plugin's admin screens).
* [dnd kit](https://github.com/clauderic/dnd-kit) 6.3.1 - MIT License (editor, drag to reorder).
* [Immer](https://github.com/immerjs/immer) 11.2.26 - MIT License (compiled into the block editor script, keeps video edits undoable).
* [React Router](https://github.com/remix-run/react-router) 7.18.8 - MIT License (compiled into the Help & Demos page script, switches its tabs).
* Sample video at `public/sample/` (the block's default video and the patterns): a short clip from [Sprite Fright](https://studio.blender.org/projects/sprite-fright/) by Blender Studio, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).

= bpl-tools =
* Source: https://github.com/bPlugins/bpl-tools
* License: GPL-2.0-or-later
* Purpose: shared admin dashboard components and editor controls.

== Changelog ==

= 1.8.3 =
* Security: Text typed into block markup can no longer add its own CSS to the page.
* Security: Previews by Contributors no longer use the site's YouTube API quota.
* Security: Shortcodes typed into a video title or album name show as text and no longer run.
* Security: Colors saved in a block can no longer load an address in the editor.
* Security: Vimeo caption text and track names show as plain text.
* Security: Answers from YouTube and Vimeo are checked and cleaned before anything is saved.
* Security: Video titles are cleaned again on the page, so markup in a title, also in a feed saved by an older version, cannot run a script.
* Security: Galleries can be read through the REST API only by users who can edit posts.
* Security: A video link with a hidden character before "javascript:" no longer runs a script when a visitor clicks the tile.
* Security: A gallery typed by hand in the page code can no longer change the styles of other parts of the page.
* Security: Translated words in the player menu show as plain text.
* Security: The limits for new feed links and for the AI helper also count calls sent at the same time, and a forced refresh of a new link counts too.
* Security: Block previews in the editor, and previews by users who cannot use the remote services, no longer ask Vimeo for pictures, save video pictures or load and keep new feeds.
* Fix: With Ask before loading on, a video link typed in the poster field also waits for the visitor's consent.
* Fix: The line under the album filter bar takes theme colors too.
* Fix: The lightbox styles and the sidebar spacing of this block no longer reach other elements and blocks.
* Fix: Video Gallery Pro is found when the plugin folder is a link to another place.
* Fix: With Ask before loading on, youtube-nocookie, playlist, showcase and other YouTube, Vimeo and Facebook links also wait for the visitor's consent, in the video field and in the poster field.
* Fix: More texts can be translated: the player buttons, the Video label, the fit options, Start Now, Buy Now, the All Videos and Load More defaults, the dashboard texts, the AI preview and the feed link field.
* Fix: With Show upload time on, videos from your own site no longer add a database query each.
* Fix: YouTube Shorts and live links, and Vimeo channel and group links, play in the lightbox.
* Fix: Unlisted Vimeo videos play in the lightbox. A YouTube link with a start time (t= or start=) now starts there. youtube-nocookie links and links with capital letters play too.
* Fix: A Google font chosen only for the Load More button loads.
* Fix: A YouTube picture saved by version 1.5 or 1.6 is no longer deleted when someone opens the gallery. With "Delete data on uninstall" on, a picture that the site still uses anywhere is kept.
* Tweak: The Edit with AI panel is shown only to users who can use it, and it checks the AI provider at most 60 times an hour per user.
* Fix: Deleting a second copy of the plugin in another folder no longer removes the galleries of the copy you use.
* Fix: A block with a damaged saved value opens in the editor.
* Tweak: Smaller editor and dashboard files: unused styles and code are left out.
* Update: React Router 7.18.8.
* Privacy: Upload times of YouTube videos are refreshed every week and are no longer saved inside the gallery. To remove a time saved by an older version, open the gallery in the editor and save it.
* Fix: A video title with an encoded quote no longer stops the lightbox and the filter.
* Fix: A block with damaged settings no longer breaks the page on PHP 8.
* Fix: The gallery shortcode works when the gallery comes after another block or inside a group.
* Fix: Renaming an album keeps its videos in it.
* Fix: On a multisite network, Pro on one site no longer turns the free plugin off on the others.
* Fix: "Delete data on uninstall" also works when several plugins are deleted at once, removes galleries in the trash, and keeps saved thumbnails that your posts use.
* Fix: A long gallery shows its videos without a wait after a filter.
* Fix: The gallery keeps working when the Pro plugin's folder was removed by hand.
* Fix: The dashboard opens by itself only after the first activation, and not after WP-CLI.
* Fix: Keyboard users see which video they are on.
* Fix: A video title with "&" reaches search engines as it is written.
* Tweak: The refund texts on the Pricing and Feature Comparison pages match our refund policy.
* Tweak: The Settings page lists exactly what is deleted on uninstall.
* Tweak: The customer stories pattern uses neutral sample names.
* Security: Block style values that could break out of their CSS rule are ignored. Feed and lookup requests are limited per page view. The YouTube feed and the AI helper are for Authors and above.
* New: Shortcode name `[vidgalblk_video_gallery]`. The old `[video_gallery]` keeps working.
* Update: The dashboard no longer loads anything from other sites. AI Setup no longer installs or turns on plugins for you. Tested up to WordPress 7.2.
* Improvement: Gallery pages load one script file less (about 110 KB). Thumbnails of videos added by link, Bulk Import and Vimeo feeds are saved to your site too.
* Fix: A feed that fails to load is retried after 10 minutes instead of on every page view.
* Fix: With Ask before loading on, the lightbox no longer opens a YouTube or Vimeo slide before the visitor agrees.
* Fix: "Delete data on uninstall" removes all plugin data and keeps galleries when another copy is installed.
* Fix: The free plugin steps aside for Video Gallery Pro in any folder, and a notice says which copy was turned off.
* Fix: Removing an album also takes it off its videos, and an empty or repeated album name no longer adds an extra filter button.
* Fix: Facebook links written in capital letters play, and the AI helper reads the gap you set per device.
* Full list: see changelog.txt in the plugin folder.

= Older versions =
* See changelog.txt in the plugin folder for 1.8.2 and earlier.
