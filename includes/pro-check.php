<?php
/**
 * Finds Video Gallery Pro, so this plugin can step aside for it.
 *
 * @package VIDGALBLK
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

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
			if ( ! function_exists( 'get_plugins' ) ) {
				require_once ABSPATH . 'wp-admin/includes/plugin.php';
			}
			$files = array_keys( get_plugins() );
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
