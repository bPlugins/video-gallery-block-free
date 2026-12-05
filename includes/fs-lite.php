<?php
if ( !defined( 'ABSPATH' ) ) { exit; }

/**
 * Older versions kept the full Freemius SDK in vendor/freemius-lite, and it listed itself
 * in the fs_active_plugins option. The lite SDK in its place has no fs_dynamic_init(),
 * so another Freemius plugin that still picks this path as the newest SDK stops with
 * a fatal error. Remove that old entry so it loads its own SDK again.
 */
function vgb_forget_old_freemius_sdk() {
	global $fs_active_plugins;
	$path = plugin_basename( VIDGALBLK_DIR_PATH . 'vendor/freemius-lite' );
	$fs   = is_object( $fs_active_plugins ) ? $fs_active_plugins : get_option( 'fs_active_plugins' );
	if ( ! is_object( $fs ) || ! isset( $fs->plugins[ $path ] ) ) {
		return;
	}
	unset( $fs->plugins[ $path ] );
	if ( isset( $fs->newest->sdk_path ) && $path === $fs->newest->sdk_path ) {
		unset( $fs->newest );
	}
	update_option( 'fs_active_plugins', $fs );
}
vgb_forget_old_freemius_sdk();

 if (!function_exists('vgb_fs')) {
        function vgb_fs() {
            global $vgb_fs;
            if (!isset($vgb_fs)) {
                require_once VIDGALBLK_DIR_PATH . 'vendor/freemius-lite/start.php';
                $vgb_fs = fs_lite_dynamic_init([
                    'id'                  => '20637',
                    'slug'                => 'video-gallery-block',
                    '__FILE__'            => VIDGALBLK_DIR_PATH . 'index.php',
                    'premium_slug'        => 'video-gallery-block-pro',
                    'type'                => 'plugin',
                    'public_key'          => 'pk_02d017aab6844d54db3238a59e91c',
                    'is_premium'          => false,
                    'premium_suffix'      => 'Pro',
                    'has_premium_version' => true,
                    'has_addons'          => false,
                    'has_paid_plans'      => true,
                    'menu'                => array(
                        'slug'           => 'edit.php?post_type=video-gallery-block',
                        'first-path'     => 'edit.php?post_type=video-gallery-block&page=vgb-help-demo#/welcome',
                        'support'        => false,
                    ),
                ]); 
            }
            return $vgb_fs;
        }
        vgb_fs();
        // Show this plugin's own icon on the Freemius opt-in screen. Without it the SDK
        // looks inside its own folder and falls back to a grey plug.
        if ( method_exists( vgb_fs(), 'add_filter' ) ) vgb_fs()->add_filter( 'plugin_icon', function () {
            return wp_normalize_path( VIDGALBLK_DIR_PATH . 'public/icon.svg' );
        } );
        do_action('vgb_fs_loaded');
    }
