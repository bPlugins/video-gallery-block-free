<?php
namespace VIDGALBLK;

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}
class Enqueue {
    function __construct() {
        add_action( 'admin_enqueue_scripts', [$this, 'adminEnqueueScripts']);
    }
    function adminEnqueueScripts($screen) {
        global $typenow;
        // For post type screens
        if ('video-gallery-block' === $typenow) {
            wp_enqueue_script('vidgalblk-admin-post-js', VIDGALBLK_DIR_URL . 'build/admin/post.js', ['wp-i18n'], VIDGALBLK_PLUGIN_VERSION, true);
            wp_set_script_translations( 'vidgalblk-admin-post-js', 'video-gallery-block', VIDGALBLK_DIR_PATH . 'languages' );
            wp_enqueue_style('vidgalblk-admin-post-css', VIDGALBLK_DIR_URL . 'build/admin/post.css', [], VIDGALBLK_PLUGIN_VERSION);
        }
        // For the dashboard page and the sale page under it (its slug starts with the dashboard slug)
        if (false !== strpos($screen, "video-gallery-block_page_vgb-help-demo")) {
            // The build lists what the script imports (wp-data too, which older WordPress
            // does not load here on its own). wp-util is for bpl-tools' global wp.ajax calls.
            $asset = include VIDGALBLK_DIR_PATH . 'build/admin/dashboard.asset.php';
            wp_enqueue_script('vidgalblk-admin-dashboard-js', VIDGALBLK_DIR_URL . 'build/admin/dashboard.js', array_unique(array_merge($asset['dependencies'], ['wp-util'])), VIDGALBLK_PLUGIN_VERSION, true);
            // Roboto and Lato ship with the plugin, so the dashboard asks Google for nothing.
            wp_register_style('vidgalblk-admin-fonts', VIDGALBLK_DIR_URL . 'public/css/admin-fonts.css', [], VIDGALBLK_PLUGIN_VERSION);
            wp_enqueue_style('vidgalblk-admin-dashboard-css', VIDGALBLK_DIR_URL . 'build/admin/dashboard.css', ['vidgalblk-admin-fonts'], VIDGALBLK_PLUGIN_VERSION);
            wp_set_script_translations( 'vidgalblk-admin-dashboard-js', 'video-gallery-block', VIDGALBLK_DIR_PATH . 'languages' );
            wp_localize_script('vidgalblk-admin-dashboard-js', 'vidgalblkAdmin', [
                'ajaxUrl' => admin_url('admin-ajax.php'),
            ]);
        }
    }
}
