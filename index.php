<?php
/**
 * Plugin Name: Video Gallery Block
 * Plugin URI: https://wordpress.org/plugins/video-gallery-block/
 * Description: Create responsive video galleries with YouTube, Vimeo, albums, filters, and lightbox popups in Gutenberg.
 * Version: 1.8.3
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Author: bPlugins
 * Author URI: https://bplugins.com/
 * License: GPLv3 or later
 * License URI: https://www.gnu.org/licenses/gpl-3.0.txt
 * Text Domain: video-gallery-block
 */

if (!defined('ABSPATH')) {
    exit;
}

// When the Pro plugin is active, this free plugin does nothing and switches itself off.
// A second copy of this plugin in another folder may have loaded the check already.
if (!function_exists('vidgalblk_has_pro')) {
    require_once __DIR__ . '/includes/pro-check.php';
}

// Another copy of this plugin in another folder (an older version uploaded as a
// new plugin) already loaded. Loading both would crash, so this copy steps aside.
$vidgalblk_other_copy = defined('VIDGALBLK_DIR_PATH');

if ($vidgalblk_other_copy || vidgalblk_has_pro()) {
    // Switched on a moment ago: remember it, so the page after WordPress's redirect can say so.
    add_action('activated_plugin', function ($plugin) {
        if (plugin_basename(__FILE__) === $plugin) {
            set_transient('vidgalblk_just_activated', 1, MINUTE_IN_SECONDS);
        }
    });

    // Active for a whole network with Pro on this site: stay idle here, other sites still use it.
    $vidgalblk_stay_idle = function () use ($vidgalblk_other_copy) {
        return !$vidgalblk_other_copy && is_plugin_active_for_network(plugin_basename(__FILE__));
    };

    $vidgalblk_just_activated = false;
    $vidgalblk_turned_off = false;
    add_action('admin_init', function () use (&$vidgalblk_just_activated, &$vidgalblk_turned_off, $vidgalblk_stay_idle) {
        if ($vidgalblk_stay_idle()) {
            return;
        }
        $vidgalblk_turned_off = true;
        // Only then would WordPress say "Plugin activated." for a plugin that switches itself off.
        // When Pro was the one just activated, that message is true and stays.
        if (get_transient('vidgalblk_just_activated')) {
            delete_transient('vidgalblk_just_activated');
            $vidgalblk_just_activated = true;
            unset($_GET['activate']);
        }
        deactivate_plugins(plugin_basename(__FILE__), true);
    });

    // Says why the plugin is not active. Shown once, on the request that switches it off.
    $vidgalblk_off_notice = function () use ($vidgalblk_other_copy, &$vidgalblk_just_activated, &$vidgalblk_turned_off) {
        if (!$vidgalblk_turned_off || !current_user_can('activate_plugins')) {
            return;
        }
        if ($vidgalblk_other_copy) {
            $message = sprintf(
                /* translators: 1: folder of the copy that was turned off, 2: folder of the copy that stays active. */
                __('Two copies of Video Gallery Block were active, so the copy in the "%1$s" folder was turned off. The copy in "%2$s" stays active. Before you delete the copy you do not use, switch off "Delete data on uninstall" under Video Gallery > Help & Demos > Settings, so your galleries are kept.', 'video-gallery-block'),
                dirname(plugin_basename(__FILE__)),
                basename(VIDGALBLK_DIR_PATH)
            );
        } elseif ($vidgalblk_just_activated) {
            $message = __('Video Gallery Block was not activated because Video Gallery Pro is active and already includes all of its features.', 'video-gallery-block');
        } else {
            $message = __('Video Gallery Block was turned off because Video Gallery Pro is active and already includes all of its features.', 'video-gallery-block');
        }
        echo '<div class="notice notice-warning is-dismissible"><p>' . esc_html($message) . '</p></div>';
    };
    add_action('admin_notices', $vidgalblk_off_notice);
    add_action('network_admin_notices', $vidgalblk_off_notice);
} else {
    define('VIDGALBLK_PLUGIN_VERSION', '1.8.3');
    define('VIDGALBLK_DIR_URL', plugin_dir_url(__FILE__));
    define('VIDGALBLK_PUBLIC_DIR', VIDGALBLK_DIR_URL . 'public/');
    define('VIDGALBLK_DIR_PATH', plugin_dir_path(__FILE__));

    // Drops this plugin's old entry from the Freemius SDK list (admin only, once).
    require_once VIDGALBLK_DIR_PATH . '/includes/legacy-sdk-cleanup.php';

    // Used by the block's server-side render; loaded before anything can render.
    require_once VIDGALBLK_DIR_PATH . '/includes/helpers.php';
    // Keeps the galleries when another copy in another folder is deleted.
    require_once VIDGALBLK_DIR_PATH . '/includes/uninstall-guard.php';
    require_once __DIR__ . '/includes/plugin-links.php';
    require_once __DIR__ . '/includes/block-category.php';

    // YouTube / Vimeo channel and playlist auto-feed, and its editor endpoints.
    require_once VIDGALBLK_DIR_PATH . '/includes/youtube-feed.php';
    require_once VIDGALBLK_DIR_PATH . '/includes/vimeo-feed.php';
    // "Show upload time": each video's upload date, looked up in the editor.
    require_once VIDGALBLK_DIR_PATH . '/includes/upload-dates.php';
    // Tells administrators when a feed stops updating (key, quota, a deleted playlist).
    require_once VIDGALBLK_DIR_PATH . '/includes/feed-alerts.php';
    // "Edit with AI": describe the gallery, preview the changes, apply. Uses WordPress's own AI Client (WP 7.0+).
    require_once VIDGALBLK_DIR_PATH . '/includes/ai-assistant.php';
    // Read-only abilities so AI apps (Claude, ChatGPT) can look at the site's galleries, through WordPress's Abilities API.
    require_once VIDGALBLK_DIR_PATH . '/includes/abilities.php';

    require_once VIDGALBLK_DIR_PATH . '/includes/rootPlugin/plugin.php';

    // Ready-made sections for the inserter.
    require_once VIDGALBLK_DIR_PATH . '/includes/patterns.php';

    // One polite, dismissible review request (admins only, after a week).
    require_once VIDGALBLK_DIR_PATH . '/includes/review-notice.php';

    // Main plugin class
    class VidGalBlkPlugin {
        public function __construct() {
            add_action('enqueue_block_assets', [$this, 'enqueueBlockAssets']);
            add_action( 'enqueue_block_editor_assets', [$this, 'enqueueBlockEditorAssets'] );
            add_action('enqueue_block_editor_assets', [$this, 'vidgalblkEnqueueBlockEditorAssets']);

            // Redirect to the Help & Demos page on first activation.
            register_activation_hook( __FILE__, [$this, 'onActivation'] );
            register_deactivation_hook( __FILE__, [$this, 'onDeactivation'] );
            add_action( 'admin_init', [$this, 'maybeRedirectAfterActivation'] );
        }

        public function onActivation( $network_wide = false ) {
            // Only a site's first activation in the browser opens the page, not one from WP-CLI, the REST API or a network.
            if ( $network_wide || ( defined( 'WP_CLI' ) && WP_CLI ) || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || get_option( 'vidgalblk_redirected_once' ) ) {
                return;
            }
            update_option( 'vidgalblk_activation_redirect', true );
        }

        // Pending jobs would run with no plugin to handle them. A stale feed schedules a new one.
        public function onDeactivation() {
            wp_unschedule_hook( 'vidgalblk_refresh_feed' );
            // Nothing would clean the YouTube dates while the plugin is off.
            wp_unschedule_hook( 'vidgalblk_clean_upload_dates' );
            delete_option( 'vidgalblk_upload_dates' );
        }

        public function maybeRedirectAfterActivation() {
            // Only an administrator can open the page, so only one uses up the redirect.
            if ( wp_doing_ajax() || is_network_admin() || ! current_user_can( 'manage_options' ) || ! get_option( 'vidgalblk_activation_redirect', false ) ) {
                return;
            }

            delete_option( 'vidgalblk_activation_redirect' );
            update_option( 'vidgalblk_redirected_once', true, false );
            // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- WordPress sets this after a bulk activation; it only skips the redirect.
            $activate_multi = isset( $_GET['activate-multi'] ) ? sanitize_text_field( wp_unslash( $_GET['activate-multi'] ) ) : '';
            if ( ! empty( $activate_multi ) ) {
                return;
            }

            wp_safe_redirect( admin_url( 'edit.php?post_type=video-gallery-block&page=vgb-help-demo' ) );
            exit;
        }

        public function enqueueBlockAssets() {
            // Plyr is bundled in the block scripts, so this handle only carries the icon path.
            wp_register_script('vidgalblk-plyr', false, [], '3.8.5', true);
            wp_register_style('vidgalblk-plyr', VIDGALBLK_PUBLIC_DIR . 'css/plyr.css', [], '3.8.5');
            // Plyr's icons come from this plugin, never from a remote server.
            wp_add_inline_script( 'vidgalblk-plyr', 'window.vidgalblkPlyrSprite = ' . wp_json_encode( esc_url_raw( VIDGALBLK_PUBLIC_DIR . 'plyr.svg' ) ) . ';', 'before' );
            wp_set_script_translations( 'vgb-video-gallery-view-script', 'video-gallery-block', VIDGALBLK_DIR_PATH . 'languages' );
        }

		public function enqueueBlockEditorAssets(){
			// Both addresses lead to the Help & Demos page, which only administrators can open.
			if ( ! current_user_can( 'manage_options' ) ) {
				return;
			}
			wp_add_inline_script( 'vgb-video-gallery-editor-script', sprintf(
				'const vidgalblkpricingurl = %1$s; const vidgalblkAiSettingsUrl = %2$s;',
				wp_json_encode( admin_url( 'edit.php?post_type=video-gallery-block&page=vgb-help-demo#pricing' ) ),
				wp_json_encode( admin_url( 'edit.php?post_type=video-gallery-block&page=vgb-help-demo#/ai' ) )
			), 'before' );
		}

        public function vidgalblkEnqueueBlockEditorAssets() {
            wp_enqueue_script('vidgalblk-plyr');
			wp_set_script_translations( 'vgb-video-gallery-editor-script', 'video-gallery-block', VIDGALBLK_DIR_PATH . 'languages' );
        }
    }
    new VidGalBlkPlugin();
}
