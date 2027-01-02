import { __, sprintf } from "@wordpress/i18n";
import blocks from "./blocks";
import { videoGalleryBanner } from "../assets/banner";

const slug = "video-gallery-block";

export const dashboardInfo = (info) => {
  const {
    version,
    licenseActiveNonce,
    adminUrl,
    restUrl,
    uninstallNonce,
    deleteDataOnUninstall,
    googleFonts,
    googleFontsNonce,
    logo = "",
  } = info;

  return {
    name: `Video Gallery Block`,
    displayName: __("Video Gallery Block - Display your videos as a gallery in a professional way", "video-gallery-block"),
    description: __(
      "Show your YouTube channel, playlist, Vimeo videos or your own videos as a fast, responsive gallery with albums, filters and a lightbox. New uploads appear by themselves. Video SEO markup, an ask-before-loading consent option and Google Analytics tracking are included free.",
      "video-gallery-block",
    ),
    slug,
    version,
    licenseActiveNonce,
    uninstallNonce,
    deleteDataOnUninstall,
    googleFonts,
    googleFontsNonce,
    adminUrl,
    restUrl,
    displayOurPlugins: false,
    media: {
      logo,
      thumbnail: videoGalleryBanner,
    },
    pages: {
      org: `https://wordpress.org/plugins/${slug}/`,
      landing: `https://bplugins.com/products/${slug}/`,
      docs: `https://bplugins.com/docs/${slug}/`,
      pricing: `https://bplugins.com/products/${slug}/pricing`,
    },
    freemius: {
      product_id: 20637,
      plan_id: 34353,
    },
    startButton: {
      label: __("Start Now", "video-gallery-block"),
      url: `${adminUrl}post-new.php?post_type=video-gallery-block`,
      // url: `wp-admin/post-new.php?post_type=page&title=Video Gallery Block&content=<!-- wp:vgb/video-gallery /-->&nonce=${nonce}`,
    },
  };
};

export const welcomeInfo = (adminUrl = "") => ({
  // Hero card keyword chips
  keywords: [
    __("Channel Feed", "video-gallery-block"),
    __("Albums", "video-gallery-block"),
    __("Filters", "video-gallery-block"),
    __("Lightbox", "video-gallery-block"),
    __("Video SEO", "video-gallery-block"),
    __("Consent", "video-gallery-block"),
    __("Analytics", "video-gallery-block"),
  ],
  keywordsLabel: __("Features", "video-gallery-block"),

  // Getting Started tabbed steps
  gettingStarted: {
    tabs: [
      {
        key: "gutenberg",
        label: __("Gutenberg", "video-gallery-block"),
        video: "https://www.youtube.com/watch?v=mtPZe8Uxd8s",
        steps: [
          {
            num: 1,
            title: __("Add the Block", "video-gallery-block"),
            body: __(
              "Open the block editor. Click <strong>+</strong> or type <strong>/Video Gallery</strong>.",
              "video-gallery-block",
            ),
            link: {
              url: `${adminUrl}post-new.php`,
              label: __("Open Editor", "video-gallery-block"),
            },
          },
          {
            num: 2,
            title: __("Add Your Videos", "video-gallery-block"),
            body: __(
              "Paste <strong>YouTube</strong>, <strong>Vimeo</strong> or <strong>Facebook</strong> links, upload your own videos, or show a whole <strong>channel</strong> that updates itself.",
              "video-gallery-block",
            ),
          },
          {
            num: 3,
            title: __("Organize & Filter", "video-gallery-block"),
            body: __(
              "Group videos into <strong>albums</strong> and enable filters for visitors.",
              "video-gallery-block",
            ),
          },
          {
            num: 4,
            title: __("Style & Publish", "video-gallery-block"),
            body: __(
              "Adjust columns, captions, and lightbox, then publish.",
              "video-gallery-block",
            ),
          },
        ],
      },
      {
        key: "shortcode",
        label: __("Shortcode", "video-gallery-block"),
        steps: [
          {
            num: 1,
            title: __("Create a Gallery", "video-gallery-block"),
            body: __(
              "Go to <strong>Video Gallery</strong> in your admin menu and click <strong>Add New</strong>.",
              "video-gallery-block",
            ),
            link: {
              url: `${adminUrl}post-new.php?post_type=video-gallery-block`,
              label: __("Add New Gallery", "video-gallery-block"),
            },
          },
          {
            num: 2,
            title: __("Customize & Publish", "video-gallery-block"),
            body: __(
              "Add your videos and customize gallery settings, then click <strong>Publish</strong>.",
              "video-gallery-block",
            ),
          },
          {
            num: 3,
            title: __("Copy the Shortcode", "video-gallery-block"),
            body: __(
              'Go to <strong>Video Gallery -> All Video Gallery</strong> to find and copy your gallery shortcode (e.g. <code>[vidgalblk_video_gallery id="123"]</code>).',
              "video-gallery-block",
            ),
            link: {
              url: `${adminUrl}edit.php?post_type=video-gallery-block`,
              label: __("All Galleries", "video-gallery-block"),
            },
          },
          {
            num: 4,
            title: __("Paste & Display", "video-gallery-block"),
            body: __(
              "Paste the shortcode into any post, page, widget, or page builder layout where you want the gallery to render.",
              "video-gallery-block",
            ),
          },
        ],
      },
      {
        key: "elementor",
        label: __("Elementor", "video-gallery-block"),
        steps: [
          {
            num: 1,
            title: __("Create a Gallery", "video-gallery-block"),
            body: __(
              "Go to <strong>Video Gallery -> Add New</strong> to configure and publish a gallery, then copy its shortcode.",
              "video-gallery-block",
            ),
            link: {
              url: `${adminUrl}post-new.php?post_type=video-gallery-block`,
              label: __("Add New Gallery", "video-gallery-block"),
            },
          },
          {
            num: 2,
            title: __("Edit with Elementor", "video-gallery-block"),
            body: __(
              "Open any post or page in the <strong>Elementor</strong> editor.",
              "video-gallery-block",
            ),
          },
          {
            num: 3,
            title: __("Add Shortcode Widget", "video-gallery-block"),
            body: __(
              "Search for the <strong>Shortcode</strong> widget in the Elementor elements panel and drag it into your layout.",
              "video-gallery-block",
            ),
          },
          {
            num: 4,
            title: __("Paste Shortcode", "video-gallery-block"),
            body: __(
              'Paste your gallery shortcode (e.g., <code>[vidgalblk_video_gallery id="123"]</code>) into the widget input field and save your changes.',
              "video-gallery-block",
            ),
          },
        ],
      },
      {
        key: "php",
        label: __("PHP", "video-gallery-block"),
        steps: [
          {
            num: 1,
            title: __("Get Gallery ID", "video-gallery-block"),
            body: __(
              "Go to <strong>Video Gallery -> All Video Gallery</strong> and note the <strong>ID</strong> of the gallery you want to embed.",
              "video-gallery-block",
            ),
            link: {
              url: `${adminUrl}edit.php?post_type=video-gallery-block`,
              label: __("All Galleries", "video-gallery-block"),
            },
          },
          {
            num: 2,
            title: __("Copy PHP Function", "video-gallery-block"),
            body: __(
              "Copy the WordPress <code>do_shortcode</code> function: <pre><code>&lt;?php echo do_shortcode('[vidgalblk_video_gallery id=\"YOUR_ID\"]'); ?&gt;</code></pre>",
              "video-gallery-block",
            ),
          },
          {
            num: 3,
            title: __("Insert in Template", "video-gallery-block"),
            body: __(
              "Open your theme or template files (e.g., <code>single.php</code>, <code>page.php</code>) in an editor.",
              "video-gallery-block",
            ),
          },
          {
            num: 4,
            title: __("Replace ID & Save", "video-gallery-block"),
            body: __(
              "Paste the code into your PHP file and replace <code>YOUR_ID</code> with the actual ID of your video gallery.",
              "video-gallery-block",
            ),
          },
        ],
      },
    ],
  },

  // Changelogs — each list item starts with <strong>Type:</strong> for badges
  changelogs: [
    {
      version: "1.8.3",
      type: "update",
      list: [
        __(
          "<strong>Security:</strong> Text typed into block markup can no longer add its own CSS to the page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Previews by Contributors no longer use the site's YouTube API quota.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Shortcodes typed into a video title or album name show as text and no longer run.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Colors saved in a block can no longer load an address in the editor.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Vimeo caption text and track names show as plain text.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Answers from YouTube and Vimeo are checked and cleaned before anything is saved.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Video titles are cleaned again on the page, so markup in a title, also in a feed saved by an older version, cannot run a script.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Galleries can be read through the REST API only by users who can edit posts.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> A video link with a hidden character before \"javascript:\" no longer runs a script when a visitor clicks the tile.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> A gallery typed by hand in the page code can no longer change the styles of other parts of the page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Translated words in the player menu show as plain text.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> The limits for new feed links and for the AI helper also count calls sent at the same time, and a forced refresh of a new link counts too.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Block previews in the editor, and previews by users who cannot use the remote services, no longer ask Vimeo for pictures, save video pictures or load and keep new feeds.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> With Ask before loading on, a video link typed in the poster field also waits for the visitor's consent.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The line under the album filter bar takes theme colors too.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The lightbox styles and the sidebar spacing of this block no longer reach other elements and blocks.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Video Gallery Pro is found when the plugin folder is a link to another place.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> With Ask before loading on, youtube-nocookie, playlist, showcase and other YouTube, Vimeo and Facebook links also wait for the visitor's consent, in the video field and in the poster field.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> More texts can be translated: the player buttons, the Video label, the fit options, Start Now, Buy Now, the All Videos and Load More defaults, the dashboard texts, the AI preview and the feed link field.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> With Show upload time on, videos from your own site no longer add a database query each.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> YouTube Shorts and live links, and Vimeo channel and group links, play in the lightbox.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Unlisted Vimeo videos play in the lightbox. A YouTube link with a start time (t= or start=) now starts there. youtube-nocookie links and links with capital letters play too.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A Google font chosen only for the Load More button loads.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A YouTube picture saved by version 1.5 or 1.6 is no longer deleted when someone opens the gallery. With \"Delete data on uninstall\" on, a picture that the site still uses anywhere is kept.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Deleting a second copy of the plugin in another folder no longer removes the galleries of the copy you use.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A block with a damaged saved value opens in the editor.",
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> The Edit with AI panel is shown only to users who can use it, and it checks the AI provider at most 60 times an hour per user.",
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> Smaller editor and dashboard files: unused styles and code are left out.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> React Router 7.18.8.",
          "video-gallery-block",
        ),
        __(
          "<strong>Privacy:</strong> Upload times of YouTube videos are refreshed every week and are no longer saved inside the gallery. To remove a time saved by an older version, open the gallery in the editor and save it.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A video title with an encoded quote no longer stops the lightbox and the filter.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A block with damaged settings no longer breaks the page on PHP 8.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The gallery shortcode works when the gallery comes after another block or inside a group.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Renaming an album keeps its videos in it.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> On a multisite network, Pro on one site no longer turns the free plugin off on the others.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> \"Delete data on uninstall\" also removes galleries in the trash, and keeps saved thumbnails that your posts use.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A long gallery shows its videos without a wait after a filter.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The gallery keeps working when the Pro plugin's folder was removed by hand.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The dashboard opens by itself only after the first activation, and not after WP-CLI.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Keyboard users see which video they are on.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A video title with \"&\" reaches search engines as it is written.",
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> The refund texts on the Pricing and Feature Comparison pages match our refund policy.",
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> The Settings page lists exactly what is deleted on uninstall.",
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> The customer stories pattern uses neutral sample names.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Block style values that could break out of their CSS rule are now ignored.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The dashboard no longer loads anything from other sites. Pricing and the feature comparison come from the plugin itself.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> AI Setup no longer installs or turns on plugins for you. It links to the Plugins screen, where you install or turn on the AI provider yourself.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Demo cards on the dashboard are plain links. Each one opens the demo in a new tab.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> The Pro list and the feature comparison show only what Pro adds. Video sources, the lightbox, responsive columns, channel feeds, typography, the consent option and video SEO markup are now listed under Free.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> New shortcode name <code>[vidgalblk_video_gallery]</code>. The old <code>[video_gallery]</code> keeps working, so nothing on your pages changes.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Removed the Our Plugins tab from the dashboard. Old links to it open the Welcome tab.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Removed the Check Pro Version button from the block toolbar. Pro details are still on the Pricing tab of the dashboard.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> The lightbox library, PeekBox, is updated to 1.1.1. The lightbox keeps the same buttons, thumbnails, share box and slideshow.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> On phones, the lightbox player hides rewind, forward and the volume slider, so the progress bar has room. Mute and full screen stay.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Clicking a shortcode in the galleries list now copies the whole shortcode.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The video player files now load under this plugin's own name, so another plugin's copy of Plyr cannot replace them.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Tested up to WordPress 7.2.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> The lightbox thumbnail strip now uses the gallery's own thumbnails, the copies saved on your site.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Plainer upgrade text in the block sidebar and on the Help & Demos page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Only administrators see the first and last characters of the saved YouTube API key.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Thumbnails of videos added by link, by Bulk Import or by drag and drop, and of Vimeo feeds, are now saved to your site too, like the rest. A poster you chose yourself is used as before.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> When \"Delete data on uninstall\" is on, deleting the free plugin now also finds Video Gallery Pro in a renamed folder and keeps its galleries.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Gallery pages load one script file less (about 110 KB), since the player is already part of the block script.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Activating the free plugin while Video Gallery Pro is active now shows a notice explaining why it was not activated.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Searching for a video with AI no longer stops with an error on servers without the PHP mbstring extension.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> \"Delete data on uninstall\" now also removes the feed alert settings, the chosen AI provider, each user's hidden-alert choice and every cached item. Deactivating the plugin also clears its pending feed refreshes.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> With \"Delete data on uninstall\" on, deleting the free plugin now keeps all galleries and settings when a second copy of it is installed in another folder.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> The translation template now includes the dashboard and settings texts, so all of them can be translated.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Texts that change with a number, like \"3 videos added\" in the editor or the demo and site counts on the dashboard, can now be translated too.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The Help & Demos page now opens on WordPress 6.5 and other versions that do not load the data script there on their own.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The free plugin now also steps aside for Video Gallery Pro installed under a different folder name, instead of running next to it.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A YouTube or Vimeo feed that fails to load is tried again after 10 minutes instead of on every page view, and the same channel link with extra text at the end no longer asks YouTube again each time.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Pasting many single video links in a short time no longer asks YouTube or Vimeo for the channel of each one without limit. The same video with extra text in its link is looked up once.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A page with many new feeds, or many Vimeo videos without a poster, no longer asks YouTube or Vimeo for all of them in one page view. A few load each time, and the rest on the next views.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> The Padding fields in the block sidebar show two per row, so a typed value and its unit are easy to read.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> On WordPress 7.2 the General and Style tabs in the block sidebar keep their blue text, and hovering a tab tints the whole tab instead of showing a small grey box.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> With two copies of the plugin active, the notice now says which copy was turned off and which one stays active.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The old [video_gallery] shortcode no longer replaces another plugin's shortcode with the same name. [vidgalblk_video_gallery] always works.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> A self-hosted video without a poster now shows its frame at 2 seconds straight from the browser. The old react-video-thumbnail library is removed.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> The plugin's group in the WordPress Abilities list is now named video-gallery-block, so it cannot clash with another plugin.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Looking up upload dates, feeds and channel owners no longer saves a cache row for every link that is asked about. Only dates and owners that were found are kept, and a feed written in several ways gets one refresh, not one for each.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The Start Now button on the dashboard Welcome tab opens the new gallery screen, and the AI settings link in the block sidebar is shown to administrators only.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The block editor stylesheet no longer adds spacing classes such as mt10 or gap0 outside this plugin's own sidebar panels, popovers and dialogs.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> With Ask before loading on, the lightbox no longer opens a YouTube or Vimeo slide through Next, the thumbnail strip or the slideshow before the visitor agrees. The notice is off in the editor and can be used with the keyboard.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The block no longer breaks in editor screens that have no post, such as the widgets editor. A late answer from YouTube or Vimeo and Bulk Import no longer overwrite changes made while they run.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A page with several new feeds no longer shows empty galleries kept by a page cache, and a long feed is read in the background. YouTube pictures that are not ready yet use a size every video has. The drawn pictures of the patterns show on the page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Galleries added to a page after it loaded (popups, tabs) now work. The shortcode copy button works on sites without https.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A missing YouTube key no longer writes to the database on every page view. Deleting the plugin also removes the small thumbnail copies and waiting feed refreshes.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The Google Fonts setting is no longer added to every page of the site, only to pages that have a gallery.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The dashboard menu names can be translated, the consent option is no longer labelled GDPR, and the Shortcode, Elementor and PHP tabs on the Welcome page no longer repeat the Gutenberg video.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Two visitors opening a page with new videos at the same moment no longer save the same thumbnail twice.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The YouTube feed and the AI helper are now for Authors and above, so a Contributor can no longer use up the site's YouTube key or AI provider. Developers can change this with the vidgalblk_remote_capability filter.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A poster typed in for a Vimeo video is no longer reused by other galleries that use the same video.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Deleting the plugin on a multisite network now cleans every site that turned on Delete data on uninstall, not only the main one.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A link that is not a video now shows a short message with an Open in a new tab link, instead of a blank lightbox.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Removing an album also takes it off its videos, and an empty or repeated album name no longer adds an extra filter button.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The settings now say that Only Shorts hides every other video, also MP4 and Vimeo, and Show channel name appears only where there are channel names.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> An album name that is only a number, like 2025, is no longer lost when the AI helper sorts videos into albums.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Facebook links written in capital letters play, and the AI helper reads the gap you set per device.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> A damaged album list or All button label no longer stops the block in the editor, and YouTube links with a port number, like youtube.com:443, play.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> After many connection checks in one hour the AI panel says so instead of blaming the key, a feed alert mail names the page without what a visitor added to its address, and the message about two active copies also shows in the network dashboard.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.8.2 - 7 December 2026",
      type: "update",
      list: [
        __(
          "<strong>Improvement:</strong> The lightbox now runs on PeekBox (MIT licence). It keeps the same toolbar as before: counter, share, slideshow, full screen, thumbnails and close, plus zoom on pictures. The slideshow now plays each video to its end before moving to the next one. As before, theme and other plugin styles cannot change how the lightbox looks.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Video feeds are no longer cut at 50 videos. A feed now loads up to 1000 videos, or as many as the YouTube or Vimeo API allows.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The sample video in the ready-made patterns is now bundled with the plugin instead of loading from another site.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Dashboard fonts are bundled with the plugin. Google Fonts are off until you turn them on in the dashboard Settings page. While off, the font note in the block settings links there for administrators.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The plugin no longer adds styles or scripts to admin screens other than its own pages and the block editor.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> The review request no longer shows on the Dashboard.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Demos in the dashboard now open in a new browser tab.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> The readme lists every outside service with its Terms and Privacy links.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> No errors on older WordPress versions that do not have the AI abilities feature.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Removed the bundled Freemius SDK, so there is no opt-in screen.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> The video player uses Plyr 3.8.5.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The plugin now steps aside for Video Gallery Pro in any folder, and deleting it while Pro is installed keeps your galleries and API key for Pro.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Activating this version while an older copy of the plugin is active in another folder no longer stops with a fatal error. It shows a notice asking you to deactivate the other copy first.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.8.1 - 2 December 2026",
      type: "update",
      list: [
        __(
          '<strong>Improvement:</strong> Clearer AI Setup screen under Dashboard > AI Setup. A "Use this" button picks the AI provider you want, a status line at the top shows whether AI is ready with a "Test connection" button, and the screen now says whether the MCP Adapter is installed and active.',
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Edit with AI panel in the editor shows ready-made example prompts you can click, tells you that Ctrl+Enter previews the change, and the links in it are easier to tap on a phone.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Better keyboard use and phone layout. You can reach every button of the AI Setup screen and the Edit with AI panel with the Tab key, the focus is clearly visible, and nothing overflows on small screens.",
          "video-gallery-block",
        ),
        __(
          '<strong>Improvement:</strong> The dashboard now has a "Read Documentation" button that opens the plugin guide.',
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> Updated translation template (.pot) for the new texts.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Video thumbnails saved to your Media Library are now checked to be real pictures first. The YouTube refresh and upload date lookups in the editor are limited per hour, so they cannot be used to flood your site or your YouTube quota.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Plugins screen: the free plugin's action links no longer appear on the Pro plugin's row.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> AI Setup is now a step by step guide. You can install an AI provider, turn it on and paste your key on the same page, without leaving.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.8.0 - 17 November 2026",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Edit with AI. Describe the gallery you want and preview the changes before you apply them, write titles for videos that have none, and sort videos into albums. It needs WordPress 7.0 or newer and an AI provider connected under Settings > Connectors; nothing happens until you press a button, and you can undo it.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> A single, polite request to rate the plugin appears on the Dashboard and Plugins screens after a week of use. It can be dismissed or postponed, never returns once dismissed, and is not shown on sites with a Pro license.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Faster galleries. Cached YouTube and Vimeo thumbnails now get a smaller copy and explicit width and height, so phones and standard screens download less and the page no longer shifts while images load. The look of the gallery does not change.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Lightbox video playback fixes. Videos start reliably when opened, background audio stops upon switching slides, and returning to a watched YouTube video no longer freezes at 0:00.",
          "video-gallery-block",
        ),
        __(
          "<strong>Tweak:</strong> Added Help and Demo action links on the Plugins screen row.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.7.0 - 24 October 2026",
      type: "new",
      list: [
        __(
          "<strong>Security:</strong> Hardened video links and captions in the Video Gallery block. A video title or caption can no longer run script when the lightbox opens, whether the gallery video is opened from the page or from the editor. Thanks to Patchstack for the report.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Show a YouTube channel or playlist, or a Vimeo profile, channel, group or showcase, as a gallery. New uploads appear by themselves. Vimeo needs no key. YouTube needs a free YouTube Data API key once, with step-by-step setup in the sidebar.",
          "video-gallery-block",
        ),
        __(
          '<strong>New:</strong> Choose how often the gallery checks for new videos (every hour, 6 hours, 12 hours or once a day), or click "Check now". If YouTube or Vimeo can\'t be reached, the last videos stay on the page.',
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Paste a single video's link and the gallery offers that creator's whole channel.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> The YouTube Shorts option (all videos, hide Shorts, only Shorts) also works for channel feeds.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Play in place. A video can play inside its own tile instead of the lightbox (YouTube, Vimeo, Facebook and video files), one at a time.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Feed alerts. When a feed stops updating, for example because of a wrong or expired API key, a used-up daily quota or a deleted playlist, administrators see a notice saying what is wrong and where to fix it. It can be hidden for a day, sent by email if you turn that on, and goes away by itself once the feed works again.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Show the channel name under each title for YouTube and Vimeo feeds.",
          "video-gallery-block",
        ),
        __(
          '<strong>New:</strong> "Add from Media Library": pick or upload many videos at once.',
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Drag video files from your computer, or YouTube and Vimeo links from another tab, onto the gallery to add them.",
          "video-gallery-block",
        ),
        __(
          '<strong>New:</strong> "Copy these videos to My videos" turns a feed\'s videos into your own list, to reorder and edit.',
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Drag videos on the canvas to reorder them, or use the Move left / Move right buttons.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Clearer settings. Panels follow the order you work in (Video source, Videos, Layout, Display, Playback, Privacy & SEO), feed setup is a set of short steps, and short dropdowns are now buttons.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> YouTube thumbnails use the best size that exists for each video, and the live page now shows the same thumbnail as the editor instead of a cropped, blurrier one.",
          "video-gallery-block",
        ),
        __(
          "<strong>Improvement:</strong> Video SEO markup gives feed videos their real publish date.",
          "video-gallery-block",
        ),
        __(
          '<strong>Improvement:</strong> When "delete data on uninstall" is on, deleting the plugin also removes the YouTube API key and the cached feeds.',
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Full-width galleries no longer stick out past the edge of the page in classic themes such as Hello Elementor, on computers with a visible scrollbar.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The upgrade (checkout) window opens again; it could fail with a 520 error.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The lightbox no longer keeps following the mouse after the button is released outside the window.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Google Analytics never received 25/50/75% progress or video_watch_complete for Vimeo videos.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The lightbox no longer conflicts with other plugins that also load a lightbox.",
          "video-gallery-block",
        ),
        __(
          "<strong>Security:</strong> Hardened block CSS output.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.6.0 - 13 October 2026",
      type: "new",
      list: [
        __(
          "<strong>Update:</strong> Freemius SDK updated to 2.13.5.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> After activating the plugin, the page no longer says you are not allowed to access it. The Freemius opt-in now opens first, then the first page of the plugin.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.5.4 - 6 October 2026",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Video play events for Google Analytics. A video now sends video_play when a visitor presses play, and video_watch_progress at 25, 50 and 75 percent and video_watch_complete when they finish. Works with files, YouTube and Vimeo. Facebook videos only report that they were opened.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Video events are also sent straight to Google Analytics when gtag.js is on the page, for example with Site Kit. Google Tag Manager is no longer needed.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Facebook Reel links now open as Facebook videos.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.5.3 - 15 September 2026",
      type: "fix",
      list: [
        __(
          "<strong>Fix:</strong> Editor Hover Tooltip Visibility. Fixed an issue where the tooltip for the first row of videos in the gallery would be clipped by Gutenberg's block boundaries.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Editor Selection Border. Fixed an issue where the blue selection outline would be hidden behind poster images in the editor.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.5.2 - 12 September 2026",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Animated Album Filtering. Switching album filters now features smooth FLIP layout transitions (sliding into place, fade-in, and scale effects) with zero external library overhead.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Editor Interaction & Double-Click Preview. Single-clicking any video tile in the block editor selects it in the sidebar, while double-clicking opens the lightbox preview.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Editor Hover Tooltip Visibility. Fixed an issue where the hover hint tooltip was clipped and hidden by thumbnail overflow boundaries in the editor.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.5.1 - 9 September 2026",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Sort Order. Show the gallery in the order you added the videos, or set it to Newest First / Oldest First and let the block keep it sorted automatically.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Row Alignment. When the last row of a gallery doesn't fill every column, align it left, center, or right instead of it always stretching to one side.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Per-Device Column & Row Gap. Set the spacing between tiles separately for desktop, tablet, and mobile, the same way column counts already work per device.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Facebook Video Support. Add Facebook videos to the gallery alongside YouTube and Vimeo, using Facebook's public embed player. No app or API key required.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Consent-Gated Embeds. A Require Consent Before Playing option shows a consent overlay in place of the player until a visitor agrees, so no third-party cookie is set before that.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Google Analytics 4 Video Tracking. A Send Video Play Events to Google Analytics option pushes a video_start event (title, provider, URL) to window.dataLayer whenever a visitor plays a video. Works with GA4 or Google Tag Manager already on the site.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Cached Thumbnails. YouTube and Vimeo thumbnails are downloaded into your Media Library the first time they're needed and served from your own site after that, so a thumbnail can never 404 again just because a provider reshuffled its sizes. Warms up gradually, at most one new thumbnail per page view.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Load More Pagination. A Videos Per Page setting under Layout Settings starts the gallery with that many tiles and reveals the rest behind a Load More button. Off by default (0 = show everything) so no existing gallery's appearance changes on upgrade.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> YouTube Shorts Filter. Show every video, hide Shorts, or show only Shorts, detected from the link itself with no API key needed.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Play Icon on Thumbnails. A play icon now sits over every tile by default, so a gallery reads as video content before anyone hovers or clicks. Its color, background, size, and hover zoom are all customizable under Style > Item, or it can be turned off entirely under Options.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Item Border & Shadow. Style > Item now has Border and Shadow controls for each individual thumbnail tile, the same way the overall gallery box already did.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Filter button active/hover colors. The Button Hover/Active Colors control under Style > Filter had no effect on the active (current) filter button, and could leave the hover color stuck on the Load More button permanently instead of only on hover. Both now behave correctly.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Custom player controls in the lightbox. Videos now consistently get the plugin's Plyr-based controls instead of occasionally falling back to the browser's default video controls.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.5.0 - 7 September 2026",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Bulk Import. Paste a list of video links, one per line, and the whole gallery is built with titles and posters filled in automatically via WordPress oEmbed.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Thumbnail Shape. Tiles can be 16:9, 4:3, 1:1 or 9:16 instead of a fixed pixel height, so vertical Shorts and Reels are no longer cropped.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Video SEO markup (free). Each video gets Schema.org VideoObject JSON-LD so galleries can appear as video results in search.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Five ready-made sections. Video gallery with album filters, Course video library, Product demo showcase, Customer video stories, and Portfolio showreel wall.",
          "video-gallery-block",
        ),
        __(
          "<strong>New:</strong> Added a Show Filter Bar toggle.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> The gallery is now rendered by the server, so search engines see the content and galleries no longer depend on JavaScript loading first.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Patterns arrive fully configured with headings, columns, gaps, and thumbnail height already set.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Pattern thumbnails are drawn inline for instant rendering with no broken posters.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Vimeo thumbnails. Pasting a Vimeo URL now fills in the title and poster.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Removed jQuery and Isotope from the front end (~120 KB less JavaScript).",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Thumbnails are lazy-loaded with alt text; filter buttons and links carry accessible labels.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The gallery now appears on sites that delay JavaScript (WP Rocket, LiteSpeed, Perfmatters).",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Tablet and mobile column counts. Items no longer overflow their columns.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Album filters now work for non-English album names (Bengali, Cyrillic, Arabic, CJK, etc.).",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Broken YouTube thumbnails. The block now steps down through available sizes.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Captions with formatting no longer show literal HTML tags.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> One broken gallery no longer takes down every other gallery on the page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Galleries no longer appear in the site's own search results.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> Closing a lightbox no longer breaks other galleries on the same page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The editor's Get Premium link and translations now work correctly.",
          "video-gallery-block",
        ),
        __(
          "<strong>Fix:</strong> The Customer video stories section now uses the full width of its surrounding section.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.4.1 - 24 June 2026",
      type: "update",
      list: [
        __(
          "<strong>Update:</strong> Improved block metadata, keywords, and search discoverability in the Gutenberg editor.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.4.0 - 18 June 2026",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Introduced a redesigned admin dashboard with an improved user experience.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Greatly improved page performance when several video blocks are used on the same page.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Videos no longer load data in the background. They now load only when played (on hover or click), reducing bandwidth and CPU usage and keeping scrolling smooth.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Minor fixes and styling updates.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.1.2 - 10 May 2026",
      type: "update",
      list: [
        __(
          "<strong>Update:</strong> Compliance updates and security enhancements for directory guidelines.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.1.1 - 12 Aug 2025",
      type: "update",
      list: [
        __("<strong>Fix:</strong> Fixed minor issues.", "video-gallery-block"),
        __("<strong>New:</strong> Added new dashboard.", "video-gallery-block"),
      ],
    },
    {
      version: "1.1.0 - 30 Jan 2025",
      type: "update",
      list: [
        __(
          "<strong>Update:</strong> Updated the lightbox library.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.8 - 27 Nov 2024",
      type: "new",
      list: [
        __(
          '<strong>New:</strong> Added option to hide the "All" album filter.',
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.7 - 27 Nov 2024",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Added custom label option for common filter.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.6",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Added gallery shadow options.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.5",
      type: "update",
      list: [
        __(
          "<strong>Update:</strong> Improved vertical video height handling.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.4",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Added video captions.",
          "video-gallery-block",
        ),
        __(
          "<strong>Update:</strong> Prevented loading scripts when block is not used.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.3",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Added translation support.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.2",
      type: "update",
      list: [
        __(
          "<strong>Fix:</strong> Fixed add/remove video issues.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.1",
      type: "new",
      list: [
        __(
          "<strong>New:</strong> Automatic video thumbnail generation.",
          "video-gallery-block",
        ),
      ],
    },
    {
      version: "1.0.0",
      type: "new",
      list: [
        __("<strong>New:</strong> Initial release.", "video-gallery-block"),
      ],
    },
  ],
  changelogsLimit: 6,
  changelogsReadMoreLabel: __("View More Changelogs", "video-gallery-block"),

});

// Each card is a plain link that opens the demo in a new tab.
export const demoInfo = {
  demos: blocks.map((block) => ({
    icon: block.icon,
    /* translators: %s: name of a block. */
    title: block.isPremium ? sprintf(__("%s (Pro)", "video-gallery-block"), block.title) : block.title,
    url: block.demo,
  })),
};

export const pricingInfo = {
  pluginId: 20637,
  planId: 34353,
  licenses: [1, 3, null],
  button: {
    label: __("Buy Now", "video-gallery-block"),
  },
  featured: {
    selected: 3, // choose from licenses item
    text: __("Recommended", "video-gallery-block"),
  },
};
