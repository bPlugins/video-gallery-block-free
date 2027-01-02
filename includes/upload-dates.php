<?php


if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function vidgalblk_upload_dates_routes() {
	register_rest_route(
		'vidgalblk/v1',
		'/upload-dates',
		array(
			'methods'             => 'POST',
			'callback'            => 'vidgalblk_upload_dates_rest',
			'permission_callback' => static function () {
				return current_user_can( 'edit_posts' );
			},
			'args'                => array(
				'urls' => array(
					'required' => true,
					'type'     => 'array',
					'items'    => array( 'type' => 'string' ),
					'maxItems' => 50,
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'vidgalblk_upload_dates_routes' );

/**
 * Which video a link is: array( 'youtube'|'vimeo', id ), array( 'file', attachment id ), or null.
 */
function vidgalblk_upload_dates_source( $url ) {
	if ( ! is_string( $url ) || '' === $url || strlen( $url ) > 500 ) {
		return null;
	}
	$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );
	$path = (string) wp_parse_url( $url, PHP_URL_PATH );
	parse_str( (string) wp_parse_url( $url, PHP_URL_QUERY ), $query );

	if ( preg_match( '#(^|\.)(youtube\.com|youtube-nocookie\.com)$#', $host ) ) {
		if ( ! empty( $query['v'] ) && is_string( $query['v'] ) && preg_match( '/^[A-Za-z0-9_-]{11}$/', $query['v'] ) ) {
			return array( 'youtube', $query['v'] );
		}
		if ( preg_match( '#^/(embed|shorts|live|v)/([A-Za-z0-9_-]{11})(/|$)#', $path, $m ) ) {
			return array( 'youtube', $m[2] );
		}
		return null;
	}
	if ( 'youtu.be' === $host ) {
		return preg_match( '#^/([A-Za-z0-9_-]{11})(/|$)#', $path, $m ) ? array( 'youtube', $m[1] ) : null;
	}
	if ( preg_match( '#(^|\.)vimeo\.com$#', $host ) ) {
		return preg_match( '#/(\d{5,})(/|$)#', $path, $m ) ? array( 'vimeo', $m[1] ) : null;
	}
	// A file on this site: the Media Library knows when it was uploaded.
	$id = attachment_url_to_postid( $url );
	return $id ? array( 'file', (int) $id ) : null;
}

/** How long an outdated date may still be shown while it cannot be refreshed. With its week, under YouTube's 30 days. */
const VIDGALBLK_UPLOAD_DATES_GRACE = 3 * WEEK_IN_SECONDS;

/**
 * Dates found so far, "provider:id" => array( date, refresh time ), in one option that does not autoload.
 * Only dates the provider returned are kept, so a request cannot make rows.
 */
function vidgalblk_upload_dates_store() {
	$store = get_option( 'vidgalblk_upload_dates', array() );
	return is_array( $store ) ? $store : array();
}

/** The entries that may still be kept. */
function vidgalblk_upload_dates_alive( $store ) {
	$oldest = time() - VIDGALBLK_UPLOAD_DATES_GRACE;
	return array_filter(
		$store,
		static function ( $entry ) use ( $oldest ) {
			return is_array( $entry ) && isset( $entry[0], $entry[1] ) && is_string( $entry[0] ) && $entry[1] > $oldest;
		}
	);
}

/** Saves dates just looked up, "provider:id" => ISO date, for a week. */
function vidgalblk_upload_dates_save( $found ) {
	// Another request may have saved dates meanwhile; read the option again so they are kept.
	wp_cache_delete( 'vidgalblk_upload_dates', 'options' );
	$store = vidgalblk_upload_dates_store();
	foreach ( $found as $key => $date ) {
		$store[ $key ] = array( $date, time() + WEEK_IN_SECONDS );
	}
	$store = vidgalblk_upload_dates_alive( $store );
	uasort(
		$store,
		static function ( $a, $b ) {
			return $b[1] <=> $a[1];
		}
	);
	update_option( 'vidgalblk_upload_dates', array_slice( $store, 0, 2000, true ), false );
	vidgalblk_upload_dates_schedule();
}

function vidgalblk_upload_dates_schedule() {
	if ( ! wp_next_scheduled( 'vidgalblk_clean_upload_dates' ) ) {
		wp_schedule_single_event( time() + DAY_IN_SECONDS, 'vidgalblk_clean_upload_dates' );
	}
}

/** Once a day while there are dates: deletes the ones that were not refreshed in time. */
function vidgalblk_upload_dates_clean() {
	$store = vidgalblk_upload_dates_store();
	$alive = vidgalblk_upload_dates_alive( $store );
	if ( ! $alive ) {
		delete_option( 'vidgalblk_upload_dates' );
		return;
	}
	if ( count( $alive ) !== count( $store ) ) {
		update_option( 'vidgalblk_upload_dates', $alive, false );
	}
	vidgalblk_upload_dates_schedule();
}
add_action( 'vidgalblk_clean_upload_dates', 'vidgalblk_upload_dates_clean' );

// Dates stored before there was a clean up.
add_action(
	'admin_init',
	static function () {
		if ( vidgalblk_upload_dates_store() ) {
			vidgalblk_upload_dates_schedule();
		}
	}
);

/** Asks YouTube for the dates of up to 50 video ids: "youtube:id" => ISO date, or WP_Error. */
function vidgalblk_upload_dates_youtube( $ids ) {
	$data = vidgalblk_feed_api( 'videos', array( 'part' => 'snippet', 'id' => implode( ',', $ids ), 'maxResults' => 50 ) );
	if ( is_wp_error( $data ) ) {
		return $data;
	}
	$found = array();
	foreach ( is_array( $data['items'] ?? null ) ? $data['items'] : array() as $item ) {
		$date = isset( $item['snippet']['publishedAt'] ) ? strtotime( (string) $item['snippet']['publishedAt'] ) : false;
		// Only the videos that were asked for, so nothing else in the answer is stored.
		if ( $date && is_string( $item['id'] ?? null ) && in_array( $item['id'], $ids, true ) ) {
			$found[ 'youtube:' . $item['id'] ] = gmdate( 'c', $date );
		}
	}
	return $found;
}

/**
 * Gives a gallery's own YouTube videos their upload date. YouTube lets a site keep it for 30 days
 * only, so it comes from the store above, never from the date an older version saved in the block.
 *
 * @param array $videos    The gallery's own videos.
 * @param bool  $show_time Whether upload times are shown.
 */
function vidgalblk_upload_dates_for_videos( $videos, $show_time ) {
	$keys = array(); // index => "youtube:id".
	foreach ( $videos as $i => $video ) {
		// With upload times off, only a video that had a date needs one (for the video schema).
		if ( ! is_array( $video ) || ( ! $show_time && empty( $video['uploadDate'] ) ) ) {
			continue;
		}
		// Only YouTube links can have a date here; any other link would cost a query each.
		$link   = is_string( $video['video'] ?? null ) ? $video['video'] : '';
		$source = false === stripos( $link, 'youtu' ) ? null : vidgalblk_upload_dates_source( $link );
		if ( $source && 'youtube' === $source[0] ) {
			$keys[ $i ] = 'youtube:' . $source[1];
		}
	}
	if ( ! $keys ) {
		return $videos;
	}

	$dates = vidgalblk_upload_dates_alive( vidgalblk_upload_dates_store() );
	$due   = array();
	foreach ( array_unique( $keys ) as $key ) {
		if ( ! isset( $dates[ $key ] ) || $dates[ $key ][1] <= time() ) {
			$due[] = substr( $key, 8 );
		}
	}

	$api_key = vidgalblk_feed_api_key();
	// A preview by someone who may not spend the site's API quota shows only stored dates.
	if ( $due && '' !== $api_key && vidgalblk_render_may_look_up() ) {
		foreach ( array_chunk( $due, 50 ) as $ids ) {
			// The same question is not repeated on every page view when it fails or a video is gone.
			$asked = 'vidgalblk_ud_' . md5( $api_key . implode( ',', $ids ) );
			if ( get_transient( $asked ) ) {
				continue;
			}
			if ( ! vidgalblk_render_budget( 'upload_dates', 1 ) ) {
				break;
			}
			$found = vidgalblk_upload_dates_youtube( $ids );
			set_transient( $asked, 1, is_wp_error( $found ) ? 10 * MINUTE_IN_SECONDS : DAY_IN_SECONDS );
			if ( ! is_wp_error( $found ) && $found ) {
				vidgalblk_upload_dates_save( $found );
				foreach ( $found as $key => $date ) {
					$dates[ $key ] = array( $date );
				}
			}
		}
	}

	foreach ( $keys as $i => $key ) {
		if ( isset( $dates[ $key ] ) ) {
			$videos[ $i ]['uploadDate'] = $dates[ $key ][0];
		} else {
			unset( $videos[ $i ]['uploadDate'] );
		}
	}
	return $videos;
}

function vidgalblk_upload_dates_rest( WP_REST_Request $request ) {
	// Contributors get fewer lookups, and none that spends the site's YouTube quota.
	if ( vidgalblk_throttled( 'upload_dates', vidgalblk_can_use_remote() ? 120 : 20 ) ) {
		return new WP_Error( 'vidgalblk_rate', __( 'Too many requests. Please wait a little and try again.', 'video-gallery-block' ), array( 'status' => 429 ) );
	}
	$urls  = array_slice( array_values( (array) $request->get_param( 'urls' ) ), 0, 50 );
	$out   = array();
	$fresh = array(); // index => source still to look up.
	$store = vidgalblk_upload_dates_store();

	foreach ( $urls as $i => $url ) {
		$out[ $i ] = '';
		$source    = vidgalblk_upload_dates_source( $url );
		if ( ! $source ) {
			continue;
		}
		if ( 'file' === $source[0] ) {
			$time      = get_post_time( 'U', true, $source[1] );
			$out[ $i ] = $time ? gmdate( 'c', (int) $time ) : '';
			continue;
		}
		$key    = $source[0] . ':' . $source[1];
		$stored = $store[ $key ] ?? null;
		// The older per-video transient is still read until it expires.
		$cached = ( is_array( $stored ) && $stored[1] > time() ) ? $stored[0] : get_transient( 'vidgalblk_up_' . $source[0] . '_' . $source[1] );
		if ( false !== $cached ) {
			$out[ $i ] = (string) $cached;
		} else {
			$fresh[ $i ] = $source;
		}
	}

	if ( $fresh ) {
		$found = array(); // "provider:id" => ISO date.

		// YouTube: up to 50 videos in one Data API call, only with the site's key.
		$ids = array();
		foreach ( $fresh as $source ) {
			if ( 'youtube' === $source[0] ) {
				$ids[ $source[1] ] = true;
			}
		}
		if ( $ids && '' !== vidgalblk_feed_api_key() && vidgalblk_can_use_remote() ) {
			$dates = vidgalblk_upload_dates_youtube( array_map( 'strval', array_keys( $ids ) ) );
			$found = is_wp_error( $dates ) ? array() : $dates;
		}

		// Vimeo: its public oEmbed answer has the upload date. Built from the id alone.
		$asked = 0;
		foreach ( $fresh as $source ) {
			if ( 'vimeo' !== $source[0] || isset( $found[ 'vimeo:' . $source[1] ] ) || $asked >= 20 ) {
				continue;
			}
			++$asked;
			$response = wp_safe_remote_get(
				add_query_arg( 'url', rawurlencode( 'https://vimeo.com/' . $source[1] ), 'https://vimeo.com/api/oembed.json' ),
				array( 'timeout' => 6 )
			);
			if ( ! is_wp_error( $response ) && 200 === (int) wp_remote_retrieve_response_code( $response ) ) {
				$body = json_decode( wp_remote_retrieve_body( $response ), true );
				$date = is_array( $body ) && ! empty( $body['upload_date'] ) ? strtotime( (string) $body['upload_date'] . ' UTC' ) : false;
				if ( $date ) {
					$found[ 'vimeo:' . $source[1] ] = gmdate( 'c', $date );
				}
			}
		}

		foreach ( $fresh as $i => $source ) {
			$out[ $i ] = $found[ $source[0] . ':' . $source[1] ] ?? '';
		}

		// Misses are not kept, so a key added later is noticed.
		if ( $found ) {
			vidgalblk_upload_dates_save( $found );
		}
	}

	return rest_ensure_response(
		array(
			'dates'   => array_values( $out ),
			// So the editor can say why YouTube videos have no time.
			'youtube' => '' !== vidgalblk_feed_api_key(),
		)
	);
}
