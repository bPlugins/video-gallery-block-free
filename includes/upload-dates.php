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

/**
 * Dates found so far, "provider:id" => array( date, expiry ), in one option that does not autoload.
 * Only dates the provider returned are kept, so a request cannot make rows.
 */
function vidgalblk_upload_dates_store() {
	$store = get_option( 'vidgalblk_upload_dates', array() );
	return is_array( $store ) ? $store : array();
}

function vidgalblk_upload_dates_rest( WP_REST_Request $request ) {
	// Contributors get fewer lookups, since each one can spend the site's API quota.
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
		if ( $ids && '' !== vidgalblk_feed_api_key() ) {
			$data = vidgalblk_feed_api( 'videos', array( 'part' => 'snippet', 'id' => implode( ',', array_keys( $ids ) ), 'maxResults' => 50 ) );
			foreach ( is_array( $data ) ? ( $data['items'] ?? array() ) : array() as $item ) {
				$date = isset( $item['snippet']['publishedAt'] ) ? strtotime( (string) $item['snippet']['publishedAt'] ) : false;
				// Only the videos that were asked for, so nothing else in the answer is stored.
				if ( $date && is_string( $item['id'] ?? null ) && isset( $ids[ $item['id'] ] ) ) {
					$found[ 'youtube:' . $item['id'] ] = gmdate( 'c', $date );
				}
			}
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

		// A date never changes: kept a week. Misses are not kept, so a key added later is noticed.
		if ( $found ) {
			// Another request may have saved dates meanwhile; read the option again so they are kept.
			wp_cache_delete( 'vidgalblk_upload_dates', 'options' );
			$store = vidgalblk_upload_dates_store();
			$now   = time();
			foreach ( $found as $key => $date ) {
				$store[ $key ] = array( $date, $now + WEEK_IN_SECONDS );
			}
			$store = array_filter(
				$store,
				static function ( $entry ) use ( $now ) {
					return is_array( $entry ) && isset( $entry[1] ) && $entry[1] > $now;
				}
			);
			uasort(
				$store,
				static function ( $a, $b ) {
					return $b[1] <=> $a[1];
				}
			);
			update_option( 'vidgalblk_upload_dates', array_slice( $store, 0, 2000, true ), false );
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
