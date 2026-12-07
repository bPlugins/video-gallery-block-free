<?php
/**
 * Plugin Name: Video Gallery Block
 * Plugin URI: https://wordpress.org/plugins/video-gallery-block/
 * Description: Create responsive video galleries with YouTube, Vimeo, albums, filters, and lightbox popups in Gutenberg.
 * Version: 1.8.2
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
require_once __DIR__ . '/includes/pro-check.php';

// Another copy of this plugin in another folder (an older version uploaded as a
// new plugin) already loaded. Loading both would crash, so this copy steps aside.
$vidgalblk_other_copy = defined('VIDGALBLK_DIR_PATH');

if ($vidgalblk_other_copy || vidgalblk_has_pro()) {
    add_action('admin_init', function () {
        unset($_GET['activate']);
        deactivate_plugins(plugin_basename(__FILE__), true);
    });

    if ($vidgalblk_other_copy) {
        add_action('admin_notices', function () {
            if (current_user_can('activate_plugins')) {
                echo '<div class="notice notice-warning"><p>' . esc_html__('Video Gallery Block was not activated because another copy of it is already active. Deactivate the other copy, then activate this one.', 'video-gallery-block') . '</p></div>';
            }
        });
    }
} else {
    define('VIDGALBLK_PLUGIN_VERSION', (
        defined('WP_DEBUG') && WP_DEBUG
        && isset($_SERVER['HTTP_HOST'])
        && 'localhost' === strtok(sanitize_text_field(wp_unslash($_SERVER['HTTP_HOST'])), ':')
    ) ? time() : '1.8.2');
    define('VIDGALBLK_DIR_URL', plugin_dir_url(__FILE__));
    define('VIDGALBLK_PUBLIC_DIR', VIDGALBLK_DIR_URL . 'public/');
    define('VIDGALBLK_DIR_PATH', plugin_dir_path(__FILE__));

    // Drops this plugin's old entry from the Freemius SDK list (admin only, once).
    require_once VIDGALBLK_DIR_PATH . '/includes/legacy-sdk-cleanup.php';

    // Used by the block's server-side render; loaded before anything can render.
    require_once VIDGALBLK_DIR_PATH . '/includes/helpers.php';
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
    if (!class_exists('VidGalBlkPlugin')) {
        class VidGalBlkPlugin {
            public function __construct() {
                add_action('enqueue_block_assets', [$this, 'enqueueBlockAssets']);
                add_action( 'enqueue_block_editor_assets', [$this, 'enqueueBlockEditorAssets'] );
                add_action('enqueue_block_editor_assets', [$this, 'vidgalblkEnqueueBlockEditorAssets']);

                // Redirect to the Help & Demos page on first activation.
                register_activation_hook( __FILE__, [$this, 'onActivation'] );
                add_action( 'admin_init', [$this, 'maybeRedirectAfterActivation'] );
            }

            public function onActivation() {
                update_option( 'vidgalblk_activation_redirect', true );
            }

            public function maybeRedirectAfterActivation() {
                if ( ! get_option( 'vidgalblk_activation_redirect', false ) ) {
                    return;
                }

                delete_option( 'vidgalblk_activation_redirect' );
                $activate_multi = isset( $_GET['activate-multi'] ) ? sanitize_text_field( wp_unslash( $_GET['activate-multi'] ) ) : '';
                if ( wp_doing_ajax() || ( defined( 'WP_CLI' ) && WP_CLI ) || ! empty( $activate_multi ) ) {
                    return;
                }

                wp_safe_redirect( admin_url( 'edit.php?post_type=video-gallery-block&page=vgb-help-demo' ) );
                exit;
            }

            public function enqueueBlockAssets() {
                wp_register_script('plyr', VIDGALBLK_PUBLIC_DIR . 'js/plyr.js', [], '3.8.4', true);
                wp_register_style('plyr', VIDGALBLK_PUBLIC_DIR . 'css/plyr.css', [], '3.8.4');
                // Plyr's icons come from this plugin, never from a remote server.
                wp_add_inline_script( 'plyr', 'window.vidgalblkPlyrSprite = ' . wp_json_encode( esc_url_raw( VIDGALBLK_PUBLIC_DIR . 'plyr.svg' ) ) . ';', 'before' );
                wp_set_script_translations( 'vgb-video-gallery-view-script', 'video-gallery-block', VIDGALBLK_DIR_PATH . 'languages' );
            }

			public function enqueueBlockEditorAssets(){
				wp_add_inline_script( 'vgb-video-gallery-editor-script', sprintf(
					'const vidgalblkpricingurl = %s;',
					wp_json_encode( admin_url( 'edit.php?post_type=video-gallery-block&page=vgb-help-demo#pricing' ) )
				), 'before' );
			}

            public function vidgalblkEnqueueBlockEditorAssets() {
                wp_enqueue_script('plyr');

				wp_set_script_translations( 'vgb-video-gallery-editor-script', 'video-gallery-block', VIDGALBLK_DIR_PATH . 'languages' );
            }
        }
        new VidGalBlkPlugin();
    }
}
