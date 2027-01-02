<?php
/**
 * Keeps the galleries when another copy of the plugin, in another folder, is
 * deleted while "Delete data on uninstall" is on. WordPress fires
 * `pre_uninstall_plugin` just before it loads that copy's uninstall.php, and
 * versions up to 1.8.2 do not look for other copies there.
 *
 * @package VIDGALBLK
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action(
	'pre_uninstall_plugin',
	static function ( $plugin ) {
		$file = plugin_basename( $plugin );
		if ( dirname( $file ) === basename( untrailingslashit( VIDGALBLK_DIR_PATH ) ) ) {
			return;
		}
		$data = get_file_data( WP_PLUGIN_DIR . '/' . $file, array( 'TextDomain' => 'Text Domain' ) );
		if ( 'video-gallery-block' === ( $data['TextDomain'] ?? '' ) ) {
			// For this one request: this active copy still uses the data.
			add_filter( 'pre_option_vidgalblk_delete_data_on_uninstall', '__return_zero' );
		}
	}
);
