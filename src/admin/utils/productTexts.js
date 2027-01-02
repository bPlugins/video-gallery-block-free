import { __ } from "@wordpress/i18n";
import product from "./product.json";

// The plan texts of product.json. Translation tools only find texts written out in a __() call.
const texts = {
  "Free": __("Free", "video-gallery-block"),
  "Video Albums with Filters": __("Video Albums with Filters", "video-gallery-block"),
  "Show or Hide the Filter Bar": __("Show or Hide the Filter Bar", "video-gallery-block"),
  "Auto Video Thumbnails": __("Auto Video Thumbnails", "video-gallery-block"),
  "Custom Video Posters": __("Custom Video Posters", "video-gallery-block"),
  "Popup Video Captions": __("Popup Video Captions", "video-gallery-block"),
  "Columns, Gaps & Aspect Ratio": __("Columns, Gaps & Aspect Ratio", "video-gallery-block"),
  "Gallery Background & Shadows": __("Gallery Background & Shadows", "video-gallery-block"),
  "Filter Button Style Controls": __("Filter Button Style Controls", "video-gallery-block"),
  "Set Gallery Item Height": __("Set Gallery Item Height", "video-gallery-block"),
  "YouTube, Vimeo, Facebook & Self-Hosted Videos": __("YouTube, Vimeo, Facebook & Self-Hosted Videos", "video-gallery-block"),
  "Lightbox Video Popup": __("Lightbox Video Popup", "video-gallery-block"),
  "Responsive Columns per Device": __("Responsive Columns per Device", "video-gallery-block"),
  "Self-Updating YouTube & Vimeo Channel Feeds": __("Self-Updating YouTube & Vimeo Channel Feeds", "video-gallery-block"),
  "Caption & Button Typography": __("Caption & Button Typography", "video-gallery-block"),
  "Ask Before Loading (Consent)": __("Ask Before Loading (Consent)", "video-gallery-block"),
  "Video SEO Markup": __("Video SEO Markup", "video-gallery-block"),
  "Pro": __("Pro", "video-gallery-block"),
  "31 More Video Blocks: Sliders, Carousels, Playlists & More": __("31 More Video Blocks: Sliders, Carousels, Playlists & More", "video-gallery-block"),
  "Cards, List & Showcase Layouts": __("Cards, List & Showcase Layouts", "video-gallery-block"),
  "Title Position & Length": __("Title Position & Length", "video-gallery-block"),
  "Live Streams with LIVE & Upcoming Badges": __("Live Streams with LIVE & Upcoming Badges", "video-gallery-block"),
  "View & Like Counts": __("View & Like Counts", "video-gallery-block"),
  "Preview on Hover": __("Preview on Hover", "video-gallery-block"),
  "Actions When a Video Ends": __("Actions When a Video Ends", "video-gallery-block"),
  "Merge Up to 10 Channels or Playlists": __("Merge Up to 10 Channels or Playlists", "video-gallery-block"),
  "Channel Feeds in 20 More Blocks": __("Channel Feeds in 20 More Blocks", "video-gallery-block"),
  "Wistia Videos": __("Wistia Videos", "video-gallery-block"),
  "Choice of Video Player": __("Choice of Video Player", "video-gallery-block"),
  "Priority Support": __("Priority Support", "video-gallery-block"),
};
const translated = (title) => texts[title] || title;

// Both plans get the same words, so the comparison table still finds the matching rows.
export default {
  ...product,
  plans: product.plans.map((plan) => ({
    ...plan,
    title: translated(plan.title),
    features: plan.features.map((feature) => ({ ...feature, title: translated(feature.title) })),
  })),
};
