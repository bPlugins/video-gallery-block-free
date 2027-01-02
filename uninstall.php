<?php
/**
 * Uninstall handler for Video Gallery Block.
 *
 * Cleans up plugin data when the plugin is deleted from the admin.
 * Only runs if the user has opted in via the "Delete data on uninstall" setting.
 *
 * @package VIDGALBLK
 */

// Exit if not called by WordPress.
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

/**
 * Cleans one site: the plugin's data goes only where that site opted in.
 *
 * A closure, not a named function, because deleting two copies of the plugin in
 * one go loads this file twice.
 */
$vidgalblk_uninstall_site = function () {
	// Internal flags, not user data, so they go even without the opt-in.
	delete_option( 'vidgalblk_sdk_entry_cleaned' );
	delete_option( 'vidgalblk_pro_seen' );

	$vidgalblk_is_delete_data = get_option( 'vidgalblk_delete_data_on_uninstall', false );

	if ( ! $vidgalblk_is_delete_data ) {
		return;
	}

	// Pro uses the same galleries, API key and caches: leave them for it.
	// Another active copy of this plugin may have declared it already.
	if ( ! function_exists( 'vidgalblk_has_pro' ) ) {
		require_once __DIR__ . '/includes/pro-check.php';
	}
	if ( vidgalblk_has_pro( true ) ) {
		delete_option( 'vidgalblk_delete_data_on_uninstall' );
		delete_option( 'vidgalblk_google_fonts' );
		return;
	}

	// A second copy of this plugin in another folder (an older version uploaded as a
	// new plugin) uses all of it, its settings too. Pro, which shares the text
	// domain, is handled above. WordPress has loaded get_plugins() on uninstall.
	// WP_UNINSTALL_PLUGIN names only the first plugin of a bulk delete, so this copy is known by its folder.
	// A copy deleted a moment ago can still be in the list, so its file is checked too.
	foreach ( get_plugins() as $vidgalblk_file => $vidgalblk_data ) {
		if ( basename( __DIR__ ) === dirname( $vidgalblk_file ) || ! file_exists( WP_PLUGIN_DIR . '/' . $vidgalblk_file ) ) {
			continue;
		}
		if ( 'video-gallery-block' === ( $vidgalblk_data['TextDomain'] ?? '' ) ) {
			return;
		}
	}

	// 1. Delete all 'video-gallery-block' custom post type posts and their meta/revisions efficiently.
	$vidgalblk_post_ids = get_posts( array(
		'post_type'   => 'video-gallery-block',
		'post_status' => array_keys( get_post_stati() ), // 'any' leaves out the trash.
		'numberposts' => -1,
		'fields'      => 'ids',
	) );

	if ( ! empty( $vidgalblk_post_ids ) ) {
		foreach ( $vidgalblk_post_ids as $vidgalblk_post_id ) {
			wp_delete_post( $vidgalblk_post_id, true ); // Force delete (bypass trash).
		}
	}

	// 2. Delete cached thumbnails: the Media Library attachments and the options
	// that point at them. Named with a shared prefix specifically so this one
	// query can find all of them without a table storing the list separately.
	global $wpdb;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- no API deletes options by prefix, and uninstall runs once.
	$vidgalblk_cached_attachment_ids = $wpdb->get_col(
		"SELECT option_value FROM {$wpdb->options} WHERE option_name LIKE 'vidgalblk_cthumb_%'"
	);
	foreach ( $vidgalblk_cached_attachment_ids as $vidgalblk_attachment_id ) {
		// Maybe used outside the galleries: in a post, a featured image, an image or product gallery saved
		// as a list of numbers, a category, a user, a widget, a header or a logo. When unsure, it stays.
		$vidgalblk_id   = (int) $vidgalblk_attachment_id;
		$vidgalblk_name = pathinfo( (string) get_post_meta( $vidgalblk_id, '_wp_attached_file', true ), PATHINFO_FILENAME );
		$vidgalblk_like = '%' . $wpdb->esc_like( '' !== $vidgalblk_name ? $vidgalblk_name : 'vidgalblk-no-file' ) . '%';
		$vidgalblk_num  = '(^|[^0-9a-z])' . $vidgalblk_id . '([^0-9a-z]|$)'; // The number on its own, also inside a list.
		$vidgalblk_ids  = 'ids?["\']?[=:] ?["\']?\\[?["\']?([0-9]+["\']?, ?["\']?)*' . $vidgalblk_id . '([^0-9]|$)'; // ids="1,2", "id":1 and "ids":[1,2] in blocks and shortcodes.
		$vidgalblk_uses = array(
			$wpdb->prepare( "SELECT 1 FROM {$wpdb->posts} WHERE post_type NOT IN ( 'revision', 'attachment' ) AND ( post_content LIKE %s OR post_content REGEXP %s ) LIMIT 1", $vidgalblk_like, $vidgalblk_ids ),
			$wpdb->prepare( "SELECT 1 FROM {$wpdb->postmeta} WHERE post_id <> %d AND meta_key <> '_wp_attachment_metadata' AND ( meta_value LIKE %s OR meta_value REGEXP %s ) LIMIT 1", $vidgalblk_id, $vidgalblk_like, $vidgalblk_num ),
			$wpdb->prepare( "SELECT 1 FROM {$wpdb->termmeta} WHERE meta_value LIKE %s OR meta_value REGEXP %s LIMIT 1", $vidgalblk_like, $vidgalblk_num ),
			$wpdb->prepare( "SELECT 1 FROM {$wpdb->usermeta} WHERE meta_key <> 'session_tokens' AND ( meta_value LIKE %s OR meta_value REGEXP %s ) LIMIT 1", $vidgalblk_like, $vidgalblk_num ),
			$wpdb->prepare( "SELECT 1 FROM {$wpdb->options} WHERE option_name NOT LIKE %s AND option_name NOT LIKE %s AND option_name NOT IN ( 'cron', 'rewrite_rules' ) AND ( option_value LIKE %s OR option_value REGEXP %s ) LIMIT 1", 'vidgalblk\\_%', '%\\_transient\\_%', $vidgalblk_like, $vidgalblk_num ),
		);
		$vidgalblk_in_use = false;
		foreach ( $vidgalblk_uses as $vidgalblk_sql ) {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.PreparedSQL.NotPrepared -- prepared above; no API finds where a picture is used, and uninstall runs once.
			if ( $wpdb->get_var( $vidgalblk_sql ) || '' !== $wpdb->last_error ) { // A failed search keeps the picture too.
				$vidgalblk_in_use = true;
				break;
			}
		}
		if ( $vidgalblk_in_use ) {
			continue;
		}

		// The smaller copy made for narrow tiles is not an attachment of its own.
		$vidgalblk_file = get_attached_file( (int) $vidgalblk_attachment_id );
		if ( $vidgalblk_file ) {
			$vidgalblk_small = preg_replace( '#\.(jpe?g|png|webp)$#i', '-640w.$1', $vidgalblk_file );
			if ( $vidgalblk_small !== $vidgalblk_file && is_file( $vidgalblk_small ) ) {
				wp_delete_file( $vidgalblk_small );
			}
		}
		wp_delete_attachment( (int) $vidgalblk_attachment_id, true );
	}

	// Jobs still waiting to run (a silent deactivation skips the usual clean up).
	wp_unschedule_hook( 'vidgalblk_refresh_feed' );
	wp_unschedule_hook( 'vidgalblk_clean_upload_dates' );
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- no API deletes options by prefix, and uninstall runs once.
	$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE 'vidgalblk_cthumb_%' OR option_name LIKE 'vidgalblk_clock_%' OR option_name LIKE 'vidgalblk_rlock_%'" );

	// 3. Delete plugin options.
	delete_option( 'vidgalblk_delete_data_on_uninstall' );
	delete_option( 'vidgalblk_google_fonts' );
	delete_option( 'vidgalblk_youtube_api_key' );
	delete_option( 'vidgalblk_review_state' );
	delete_option( 'vidgalblk_feed_alerts' );
	delete_option( 'vidgalblk_feed_alerts_email' );
	delete_option( 'vidgalblk_ai_provider' );
	delete_option( 'vidgalblk_upload_dates' );
	delete_option( 'vidgalblk_activation_redirect' );
	delete_option( 'vidgalblk_redirected_once' );

	// 4. Delete the "hide feed alerts" choice of every user.
	delete_metadata( 'user', 0, 'vidgalblk_feed_alerts_hidden', '', true );

	// 5. Delete every cache the plugin keeps (feeds, thumbnails, upload dates, AI and rate limits): transients and their timeouts.
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- no API deletes options by prefix, and uninstall runs once.
	$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '\_transient\_vidgalblk\_%' OR option_name LIKE '\_transient\_timeout\_vidgalblk\_%'" );
};

// On a network, every site is cleaned, not only the one WordPress runs this on.
if ( is_multisite() ) {
	foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $vidgalblk_site_id ) {
		switch_to_blog( $vidgalblk_site_id );
		$vidgalblk_uninstall_site();
		restore_current_blog();
	}
} else {
	$vidgalblk_uninstall_site();
}
