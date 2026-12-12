<?php
/**
 * Finds Video Gallery Pro, so this plugin can step aside for it.
 *
 * @package VIDGALBLK
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Loaded before the "another copy" check in index.php, so a second copy of
// this plugin in another folder must not declare it again.
if ( ! function_exists( 'vidgalblk_has_pro' ) ) {
	/**
	 * Whether Video Gallery Pro is active, or with $installed, on the site at all.
	 *
	 * Pro usually loads first, so its own function is the surest sign. The folder
	 * check also finds Pro uploaded again under a new folder name, such as
	 * video-gallery-block-pro-1.
	 *
	 * @param bool $installed Count Pro even when it is not active.
	 * @return bool
	 */
	function vidgalblk_has_pro( $installed = false ) {
		if ( function_exists( 'vgb_bootstrap' ) ) {
			return true;
		}

		if ( $installed ) {
			// Only used on uninstall, where WordPress has already loaded get_plugins().
			$plugins = function_exists( 'get_plugins' ) ? get_plugins() : array();

			foreach ( $plugins as $file => $data ) {
				// Pro shares this plugin's text domain, but only Pro ships includes/fs.php.
				// This finds Pro even in a renamed folder.
				$dir = dirname( $file );
				if ( 'video-gallery-block' === ( $data['TextDomain'] ?? '' ) && '.' !== $dir && file_exists( WP_PLUGIN_DIR . '/' . $dir . '/includes/fs.php' ) ) {
					return true;
				}
			}
			$files = array_keys( $plugins );
		} else {
			$files = (array) get_option( 'active_plugins', array() );
			if ( is_multisite() ) {
				$files = array_merge( $files, array_keys( (array) get_site_option( 'active_sitewide_plugins', array() ) ) );
			}
		}

		foreach ( $files as $file ) {
			if ( 0 === strpos( (string) $file, 'video-gallery-block-pro' ) ) {
				return true;
			}
		}

		return false;
	}
}
