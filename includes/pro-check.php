<?php
/**
 * Finds Video Gallery Pro, so this plugin can step aside for it.
 *
 * @package VIDGALBLK
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Whether Video Gallery Pro is active, or with $installed, on the site at all.
 *
 * Pro usually loads first, so its own function is the surest sign. The folder
 * checks also find Pro under another folder name, such as video-gallery-block-pro-1.
 *
 * @param bool $installed Count Pro even when it is not active.
 * @return bool
 */
function vidgalblk_has_pro( $installed = false ) {
	if ( function_exists( 'vgb_bootstrap' ) ) {
		return true;
	}

	// Plugins folder, taken from this plugin's own location.
	$plugins_root = dirname( untrailingslashit( plugin_dir_path( __DIR__ ) ) );

	if ( $installed ) {
		// Only used on uninstall, where WordPress has already loaded get_plugins().
		$plugins = function_exists( 'get_plugins' ) ? get_plugins() : array();

		foreach ( $plugins as $file => $data ) {
			// Pro shares this plugin's text domain, but only Pro ships includes/fs.php.
			// This finds Pro even in a renamed folder.
			$dir = dirname( $file );
			if ( 'video-gallery-block' === ( $data['TextDomain'] ?? '' ) && '.' !== $dir && file_exists( $plugins_root . '/' . $dir . '/includes/fs.php' ) ) {
				return true;
			}
		}
		$files = array_keys( $plugins );
	} else {
		$files = (array) get_option( 'active_plugins', array() );
		if ( is_multisite() ) {
			$files = array_merge( $files, array_keys( (array) get_site_option( 'active_sitewide_plugins', array() ) ) );
		}

		// The folder checks read files, so the answer is kept until the list of active plugins changes.
		$hash = md5( implode( '|', $files ) );
		$seen = get_option( 'vidgalblk_pro_seen' );
		// A Pro folder removed by hand stays in that list, so its file is looked for each time.
		if ( is_array( $seen ) && ( $seen[0] ?? '' ) === $hash && is_string( $seen[1] ?? null ) ) {
			return '' !== $seen[1] && file_exists( $plugins_root . '/' . $seen[1] );
		}
	}

	$found = '';
	foreach ( $files as $file ) {
		$file = (string) $file;
		if ( 0 === strpos( $file, 'video-gallery-block-pro' ) ) {
			$found = $file;
			break;
		}

		// Pro in a folder that sorts after this one loads later, so its function is not
		// there yet. Only folders with includes/fs.php (bPlugins Pro plugins) get read.
		$dir = dirname( $file );
		if ( ! $installed && '.' !== $dir && file_exists( $plugins_root . '/' . $dir . '/includes/fs.php' ) ) {
			$header = get_file_data( $plugins_root . '/' . $file, array( 'TextDomain' => 'Text Domain' ) );
			if ( 'video-gallery-block' === $header['TextDomain'] ) {
				$found = $file;
				break;
			}
		}
	}

	if ( ! $installed && isset( $hash ) ) {
		update_option( 'vidgalblk_pro_seen', array( $hash, $found ) );
	}

	return '' !== $found && file_exists( $plugins_root . '/' . $found );
}
