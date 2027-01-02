<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Videos on one page of the YouTube API, the most it gives per request. */
const VIDGALBLK_FEED_PAGE = 50;

/**
 * Most videos read from one link: twenty API pages, so a refresh stays quick
 * and well inside YouTube's daily quota. A bigger channel shows its newest.
 */
const VIDGALBLK_FEED_MAX = 1000;
const VIDGALBLK_FEED_REFRESH_HOURS = array( 1, 6, 12, 24 );

/** API pages needed to show $count videos. Only those are read. */
function vidgalblk_feed_pages( $count ) {
	return (int) max( 1, min( VIDGALBLK_FEED_MAX / VIDGALBLK_FEED_PAGE, ceil( (int) $count / VIDGALBLK_FEED_PAGE ) ) );
}

/** A text from YouTube or Vimeo, or '' when they sent a list or nothing. */
function vidgalblk_feed_text( $value ) {
	return is_scalar( $value ) ? sanitize_text_field( (string) $value ) : '';
}

/**
 * A saved list, cleaned as a new one is: versions before 1.8.3 kept the texts of
 * YouTube and Vimeo as they came. The saved row itself is not changed.
 */
function vidgalblk_feed_clean_data( $data ) {
	$videos = array();
	foreach ( is_array( $data['videos'] ?? null ) ? $data['videos'] : array() as $video ) {
		$link = is_array( $video ) && is_string( $video['video'] ?? null ) ? $video['video'] : '';
		if ( ! preg_match( '#^https://(?:www\.youtube\.com/(?:watch\?v=|shorts/)[\w-]{11}|vimeo\.com/\d+)$#D', $link ) ) {
			continue;
		}
		$clean = array(
			'video'      => $link,
			'caption'    => vidgalblk_feed_text( $video['caption'] ?? '' ),
			'albs'       => array(),
			'dateAdded'  => is_numeric( $video['dateAdded'] ?? null ) ? (int) $video['dateAdded'] : 0,
			'uploadDate' => vidgalblk_feed_text( $video['uploadDate'] ?? '' ),
		);
		if ( isset( $video['poster'] ) ) {
			$clean['poster'] = vidgalblk_vimeo_image( $video['poster'] );
		}
		if ( isset( $video['channel'] ) ) {
			$clean['channel'] = vidgalblk_feed_text( $video['channel'] );
		}
		if ( isset( $video['channelUrl'] ) ) {
			$page                = is_string( $video['channelUrl'] ) ? $video['channelUrl'] : '';
			$clean['channelUrl'] = preg_match( '#^https://(?:www\.youtube\.com|vimeo\.com)/#', $page ) ? esc_url_raw( $page ) : '';
		}
		$videos[] = $clean;
	}

	return array(
		'title'         => vidgalblk_feed_text( $data['title'] ?? '' ),
		'kind'          => 'playlist' === ( $data['kind'] ?? '' ) ? 'playlist' : 'channel',
		'provider'      => 'vimeo' === ( $data['provider'] ?? '' ) ? 'vimeo' : 'youtube',
		'shortsApplied' => ! empty( $data['shortsApplied'] ),
		'videos'        => $videos,
	);
}

function vidgalblk_feed_api_key() {
	if ( defined( 'VIDGALBLK_YOUTUBE_API_KEY' ) && VIDGALBLK_YOUTUBE_API_KEY ) {
		return (string) VIDGALBLK_YOUTUBE_API_KEY;
	}

	return (string) get_option( 'vidgalblk_youtube_api_key', '' );
}

function vidgalblk_feed_parse_url( $input ) {
	$input = trim( (string) $input );

	if ( '' === $input ) {
		return new WP_Error( 'vidgalblk_feed_empty', __( 'Paste a YouTube or Vimeo channel or playlist link.', 'video-gallery-block' ) );
	}

	// A bare handle or id, typed rather than pasted.
	if ( preg_match( '#^@([\w.\-]{3,100})$#u', $input, $m ) ) {
		return array( 'type' => 'handle', 'id' => '@' . $m[1] );
	}
	if ( preg_match( '#^UC[\w-]{22}$#', $input ) ) {
		return array( 'type' => 'channel_id', 'id' => $input );
	}
	if ( preg_match( '#^(PL|OL|UU|FL|RD)[\w-]{10,}$#', $input ) ) {
		return array( 'type' => 'playlist', 'id' => $input );
	}

	if ( ! preg_match( '#^https?://#i', $input ) ) {
		$input = 'https://' . $input;
	}

	$host = strtolower( (string) wp_parse_url( $input, PHP_URL_HOST ) );
	$path = (string) wp_parse_url( $input, PHP_URL_PATH );
	parse_str( (string) wp_parse_url( $input, PHP_URL_QUERY ), $query );

	if ( preg_match( '#(^|\.)vimeo\.com$#', $host ) ) {
		return vidgalblk_vimeo_feed_parse( $host, $path );
	}

	if ( ! preg_match( '#(^|\.)(youtube\.com|youtu\.be)$#', $host ) ) {
		return new WP_Error( 'vidgalblk_feed_unsupported', __( 'That is not a YouTube or Vimeo link. Paste a channel link (youtube.com/@name, vimeo.com/name) or a playlist / showcase link.', 'video-gallery-block' ) );
	}

	// A playlist wins even on a watch URL: the person copied it from a playlist.
	if ( ! empty( $query['list'] ) && is_string( $query['list'] ) && preg_match( '#^[\w-]{10,}$#', $query['list'] ) ) {
		return array( 'type' => 'playlist', 'id' => $query['list'] );
	}

	if ( preg_match( '#^/@([^/]+)#u', $path, $m ) ) {
		return array( 'type' => 'handle', 'id' => '@' . rawurldecode( $m[1] ) );
	}
	if ( preg_match( '#^/channel/(UC[\w-]{22})#', $path, $m ) ) {
		return array( 'type' => 'channel_id', 'id' => $m[1] );
	}
	if ( preg_match( '#^/user/([^/]+)#', $path, $m ) ) {
		return array( 'type' => 'username', 'id' => rawurldecode( $m[1] ) );
	}
	// Old custom URLs (/c/name) became handles for most channels.
	if ( preg_match( '#^/c/([^/]+)#', $path, $m ) ) {
		return array( 'type' => 'handle', 'id' => '@' . rawurldecode( $m[1] ) );
	}

	if ( 'youtu.be' === $host || preg_match( '#^/(watch|shorts|live|embed)\b#', $path ) ) {
		return new WP_Error( 'vidgalblk_feed_single_video', __( 'This is a link to one video, not a list. Paste the channel link (youtube.com/@name) or a playlist link (.../playlist?list=...) instead.', 'video-gallery-block' ) );
	}

	return new WP_Error( 'vidgalblk_feed_unsupported', __( 'That does not look like a YouTube channel or playlist link.', 'video-gallery-block' ) );
}


function vidgalblk_feed_api( $endpoint, $query, $key = null ) {
	$key = null === $key ? vidgalblk_feed_api_key() : $key;

	if ( '' === $key ) {
		return new WP_Error( 'vidgalblk_feed_no_key', __( 'Connect YouTube first: add your free API key in the block settings.', 'video-gallery-block' ) );
	}

	$response = wp_remote_get(
		add_query_arg( array_map( 'rawurlencode', array_merge( $query, array( 'key' => $key ) ) ), 'https://www.googleapis.com/youtube/v3/' . $endpoint ),
		array(
			'timeout' => 8,
			'headers' => array(
				// A key restricted to "Websites" checks this header. Sending the
				// site's own address means such a key works here too, instead
				// of failing with a message nobody would connect to it.
				'Referer' => home_url( '/' ),
			),
		)
	);

	if ( is_wp_error( $response ) ) {
		return new WP_Error( 'vidgalblk_feed_network', __( 'Your site could not reach YouTube just now. Please try again in a minute.', 'video-gallery-block' ) );
	}

	$code = (int) wp_remote_retrieve_response_code( $response );
	$body = json_decode( wp_remote_retrieve_body( $response ), true );

	if ( 200 === $code && is_array( $body ) ) {
		return $body;
	}

	// Google puts the useful reason in one of two places.
	$reasons = array();
	if ( isset( $body['error']['errors'] ) && is_array( $body['error']['errors'] ) ) {
		foreach ( $body['error']['errors'] as $error ) {
			$reasons[] = is_array( $error ) && is_string( $error['reason'] ?? null ) ? $error['reason'] : '';
		}
	}
	if ( isset( $body['error']['details'] ) && is_array( $body['error']['details'] ) ) {
		foreach ( $body['error']['details'] as $detail ) {
			$reasons[] = is_array( $detail ) && is_string( $detail['reason'] ?? null ) ? $detail['reason'] : '';
		}
	}
	$reasons = array_filter( $reasons );

	if ( array_intersect( $reasons, array( 'API_KEY_INVALID', 'keyInvalid' ) ) ) {
		return new WP_Error( 'vidgalblk_feed_key_invalid', __( 'This API key is not valid. Copy it again from Google Cloud -- it starts with "AIza".', 'video-gallery-block' ) );
	}
	if ( array_intersect( $reasons, array( 'SERVICE_DISABLED', 'accessNotConfigured' ) ) ) {
		return new WP_Error( 'vidgalblk_feed_api_disabled', __( 'The key works, but "YouTube Data API v3" is not turned on for its Google Cloud project. Open step 2 in the block settings, click Enable, wait a minute, and try again.', 'video-gallery-block' ) );
	}
	if ( array_intersect( $reasons, array( 'API_KEY_HTTP_REFERRER_BLOCKED', 'API_KEY_IP_ADDRESS_BLOCKED', 'API_KEY_SERVICE_BLOCKED', 'API_KEY_ANDROID_APP_BLOCKED', 'API_KEY_IOS_APP_BLOCKED' ) ) ) {
		return new WP_Error( 'vidgalblk_feed_key_restricted', __( 'This key has a restriction that blocks your site. In Google Cloud, open the key and set "Application restrictions" to None. Limiting it to "YouTube Data API v3" under API restrictions is fine.', 'video-gallery-block' ) );
	}
	if ( array_intersect( $reasons, array( 'quotaExceeded', 'dailyLimitExceeded', 'rateLimitExceeded', 'RATE_LIMIT_EXCEEDED' ) ) ) {
		return new WP_Error( 'vidgalblk_feed_quota', __( "This key's free daily YouTube quota is used up. Videos already shown stay up; new ones appear after the quota resets (midnight, Pacific time).", 'video-gallery-block' ) );
	}
	if ( 404 === $code || array_intersect( $reasons, array( 'playlistNotFound', 'channelNotFound', 'notFound' ) ) ) {
		return new WP_Error( 'vidgalblk_feed_not_found', __( 'We could not find that channel or playlist. Check that the link opens on YouTube and that the playlist is public or unlisted.', 'video-gallery-block' ) );
	}

	return new WP_Error(
		'vidgalblk_feed_api_error',
		sprintf(
			/* translators: %s: error message from YouTube. */
			__( 'YouTube answered with an error: %s', 'video-gallery-block' ),
			isset( $body['error']['message'] ) ? sanitize_text_field( $body['error']['message'] ) : (string) $code
		)
	);
}


function vidgalblk_feed_fetch( $url, $shorts, $pages = 1 ) {
	$parsed = vidgalblk_feed_parse_url( $url );
	if ( is_wp_error( $parsed ) ) {
		return $parsed;
	}

	if ( 'vimeo' === ( $parsed['provider'] ?? '' ) ) {
		return vidgalblk_vimeo_feed_fetch( $parsed );
	}

	$uploads = '';

	if ( 'playlist' === $parsed['type'] ) {
		$info = vidgalblk_feed_api( 'playlists', array( 'part' => 'snippet', 'id' => $parsed['id'] ) );
		if ( is_wp_error( $info ) ) {
			return $info;
		}
		if ( empty( $info['items'][0] ) ) {
			return new WP_Error( 'vidgalblk_feed_not_found', __( 'We could not find that playlist. Check that it is public or unlisted, not private.', 'video-gallery-block' ) );
		}

		$title       = $info['items'][0]['snippet']['title'] ?? '';
		$kind        = 'playlist';
		$playlist_id = $parsed['id'];
		$applied     = false;
	} else {
		$by = array(
			'channel_id' => 'id',
			'handle'     => 'forHandle',
			'username'   => 'forUsername',
		);

		$info = vidgalblk_feed_api(
			'channels',
			array(
				'part'               => 'snippet,contentDetails',
				$by[ $parsed['type'] ] => $parsed['id'],
			)
		);
		if ( is_wp_error( $info ) ) {
			return $info;
		}
		if ( empty( $info['items'][0]['contentDetails']['relatedPlaylists']['uploads'] ) ) {
			return new WP_Error( 'vidgalblk_feed_not_found', __( 'We could not find that channel. Open it on YouTube and copy the link from the address bar.', 'video-gallery-block' ) );
		}

		$title   = $info['items'][0]['snippet']['title'] ?? '';
		$kind    = 'channel';
		$uploads = $info['items'][0]['contentDetails']['relatedPlaylists']['uploads'];
		if ( ! is_string( $uploads ) || ! preg_match( '#^UU[\w-]+$#D', $uploads ) ) {
			return new WP_Error( 'vidgalblk_feed_api_error', __( 'YouTube sent something we could not read. Please try again later.', 'video-gallery-block' ) );
		}
		$suffix  = substr( $uploads, 2 );

		$prefixes    = array(
			'hide' => 'UULF',
			'only' => 'UUSH',
		);
		$playlist_id = isset( $prefixes[ $shorts ] ) ? $prefixes[ $shorts ] . $suffix : $uploads;
		$applied     = true;
	}

	// Each page costs one quota unit. A later page failing keeps what the
	// earlier ones gave rather than losing the lot.
	$items = array( 'items' => array() );
	$token = '';
	$read  = 0;
	do {
		$query = array(
			'part'       => 'snippet,contentDetails,status',
			'playlistId' => $playlist_id,
			'maxResults' => VIDGALBLK_FEED_PAGE,
		);
		if ( '' !== $token ) {
			$query['pageToken'] = $token;
		}

		$page = vidgalblk_feed_api( 'playlistItems', $query );

		if ( is_wp_error( $page ) ) {
			if ( $read ) {
				break;
			}
			// A channel with no Shorts (or only Shorts) has no such list at all.
			if ( 'vidgalblk_feed_not_found' === $page->get_error_code() && 'channel' === $kind && $playlist_id !== $uploads ) {
				break;
			}
			return $page;
		}

		$items['items'] = array_merge( $items['items'], is_array( $page['items'] ?? null ) ? $page['items'] : array() );
		$token          = is_string( $page['nextPageToken'] ?? null ) ? $page['nextPageToken'] : '';
	} while ( '' !== $token && ++$read < $pages );

	$videos = array();
	foreach ( $items['items'] as $item ) {
		if ( ! is_array( $item ) ) {
			continue;
		}
		$video_id = $item['contentDetails']['videoId'] ?? '';
		$privacy  = $item['status']['privacyStatus'] ?? 'public';

		// Private and deleted videos stay listed in playlists, as placeholders.
		if ( ! is_string( $video_id ) || ! preg_match( '#^[\w-]{11}$#D', $video_id ) || 'private' === $privacy || 'privacyStatusUnspecified' === $privacy ) {
			continue;
		}

		$published = $item['contentDetails']['videoPublishedAt'] ?? ( $item['snippet']['publishedAt'] ?? '' );
		$timestamp = is_string( $published ) && $published ? strtotime( $published ) : false;
		$owner_id  = is_string( $item['snippet']['videoOwnerChannelId'] ?? null ) ? $item['snippet']['videoOwnerChannelId'] : '';

		$videos[] = array(
			'video'      => ( 'only' === $shorts && $applied )
				? 'https://www.youtube.com/shorts/' . $video_id
				: 'https://www.youtube.com/watch?v=' . $video_id,
			'caption'    => vidgalblk_feed_text( $item['snippet']['title'] ?? '' ),
			'albs'       => array(),
			// Milliseconds, like the editor's own `Date.now()` stamps, so the
			// Newest/Oldest sort treats feed videos the same as added ones.
			'dateAdded'  => $timestamp ? $timestamp * 1000 : 0,
			'uploadDate' => $timestamp ? gmdate( 'c', $timestamp ) : '',
			// The video's own channel (a playlist can mix channels).
			'channel'    => vidgalblk_feed_text( $item['snippet']['videoOwnerChannelTitle'] ?? '' ),
			'channelUrl' => preg_match( '#^[\w-]+$#D', $owner_id ) ? 'https://www.youtube.com/channel/' . $owner_id : '',
		);
	}

	return array(
		'title'         => vidgalblk_feed_text( $title ),
		'kind'          => $kind,
		'provider'      => 'youtube',
		'shortsApplied' => $applied,
		'videos'        => $videos,
	);
}


/**
 * Cache key for one list. It names the channel or playlist, not the link as
 * typed, so the same list with extra query text is one entry and one API call.
 * $by_link gives the key used before 1.8.3, which was the link itself.
 */
function vidgalblk_feed_cache_key( $url, $shorts, $pages = 1, $by_link = false ) {
	$parsed = $by_link ? null : vidgalblk_feed_parse_url( $url );
	$source = is_array( $parsed ) ? ( $parsed['provider'] ?? 'youtube' ) . ':' . $parsed['type'] . ':' . $parsed['id'] : trim( (string) $url );

	return 'vidgalblk_feed_' . md5( $source . '|' . (string) $shorts ) . ( $pages > 1 ? '_' . $pages : '' );
}


/**
 * A clean link for a parsed list, so every way of typing it gives the same refresh job.
 */
function vidgalblk_feed_canonical_link( $parsed ) {
	$id   = rawurlencode( (string) $parsed['id'] );
	$base = array(
		'vimeo_channel' => 'https://vimeo.com/channels/',
		'vimeo_group'   => 'https://vimeo.com/groups/',
		'vimeo_album'   => 'https://vimeo.com/showcase/',
		'vimeo_user'    => 'https://vimeo.com/',
		'channel_id'    => 'https://www.youtube.com/channel/',
		'username'      => 'https://www.youtube.com/user/',
		'playlist'      => 'https://www.youtube.com/playlist?list=',
	);
	if ( 'handle' === $parsed['type'] ) {
		return 'https://www.youtube.com/@' . rawurlencode( ltrim( (string) $parsed['id'], '@' ) );
	}
	return isset( $base[ $parsed['type'] ] ) ? $base[ $parsed['type'] ] . $id : '';
}


/**
 * The list for a feed link, from the cache when it can.
 *
 * $editor is true when the editor asks: a lookup the cache cannot answer then
 * counts against a per-user cap, since each one spends the site's API quota.
 */
function vidgalblk_feed_get( $url, $shorts, $refresh = 6, $force = false, $pages = 1, $editor = false ) {
	$shorts  = in_array( $shorts, array( 'hide', 'only' ), true ) ? $shorts : 'all';
	$parsed  = vidgalblk_feed_parse_url( $url );
	// Only a YouTube channel has separate Shorts lists; anything else is one
	// list whatever the setting, so it is cached once rather than three times.
	if ( is_wp_error( $parsed ) || ! empty( $parsed['provider'] ) || 'playlist' === $parsed['type'] ) {
		$shorts = 'all';
	}
	// Vimeo always gives its whole list (three pages at most).
	$pages   = is_array( $parsed ) && 'vimeo' === ( $parsed['provider'] ?? '' ) ? 1 : (int) max( 1, min( VIDGALBLK_FEED_MAX / VIDGALBLK_FEED_PAGE, (int) $pages ) );
	$refresh = in_array( (int) $refresh, VIDGALBLK_FEED_REFRESH_HOURS, true ) ? (int) $refresh : 6;
	$key     = vidgalblk_feed_cache_key( $url, $shorts, $pages );
	$cached  = get_transient( $key );
	if ( false === $cached ) {
		$cached = get_transient( vidgalblk_feed_cache_key( $url, $shorts, $pages, true ) );
	}
	$has = is_array( $cached ) && isset( $cached['data'], $cached['time'] ) && is_array( $cached['data'] );
	if ( $has ) {
		$cached['data'] = vidgalblk_feed_clean_data( $cached['data'] );
	}

	// A failed lookup is remembered for 10 minutes, so a broken or removed list
	// does not call the API again on every page view. The API key is part of the
	// name, so saving a new key tries again at once.
	$fail_key = $key . '_e' . substr( md5( vidgalblk_feed_api_key() ), 0, 8 );
	$failed   = $force ? false : get_transient( $fail_key );

	// A block preview in the editor sends its own attributes: it may show a saved feed, never start, refresh or keep one.
	$preview = ! $editor && ! $force && vidgalblk_unsaved_render();
	if ( $preview ) {
		return $has ? $cached['data'] + array( 'fetchedAt' => (int) $cached['time'] ) : new WP_Error( 'vidgalblk_feed_later', __( 'This feed loads on the next page view.', 'video-gallery-block' ) );
	}

	if ( $has && ! $force ) {
		if ( time() - (int) $cached['time'] < $refresh * HOUR_IN_SECONDS ) {
			return $cached['data'] + array( 'fetchedAt' => (int) $cached['time'] );
		}

		// Scheduled with the clean link, not the typed text, so variants share one job.
		$link = is_wp_error( $parsed ) ? '' : vidgalblk_feed_canonical_link( $parsed );
		$args = array( $link, $shorts, $refresh, $pages );
		if ( '' !== $link && ! $failed && ! wp_next_scheduled( 'vidgalblk_refresh_feed', $args ) ) {
			wp_schedule_single_event( time(), 'vidgalblk_refresh_feed', $args );
		}

		return $cached['data'] + array( 'fetchedAt' => (int) $cached['time'] );
	}

	if ( is_array( $failed ) ) {
		return new WP_Error( $failed[0], $failed[1] );
	}

	// A forced refresh of a saved feed has its own cap, in the REST route. On a new link it counts here too.
	if ( $editor && ( ! $force || ! $has ) && ! is_wp_error( $parsed ) && vidgalblk_throttled( 'feed_lookup', 30 ) ) {
		return new WP_Error( 'vidgalblk_rate', __( 'Too many new links in a short time. Please wait a little and try again.', 'video-gallery-block' ), array( 'status' => 429 ) );
	}

	// A preview by someone who may not spend the site's API quota shows only cached feeds.
	if ( ! $editor && ! $force && is_user_logged_in() && vidgalblk_is_preview_request() && ! vidgalblk_can_use_remote() ) {
		return new WP_Error( 'vidgalblk_feed_later', __( 'This feed loads on the next page view.', 'video-gallery-block' ) );
	}

	// A page with many new feeds loads two of them per view, and a long list
	// is never read inside a visitor's request; the cron job gets the rest.
	if ( ! $editor && ! $force && ( $pages > 4 || ! vidgalblk_render_budget( 'feed', 2 ) ) ) {
		$link = is_wp_error( $parsed ) ? '' : vidgalblk_feed_canonical_link( $parsed );
		$args = array( $link, $shorts, $refresh, $pages );
		if ( '' !== $link && ! $failed && ! wp_next_scheduled( 'vidgalblk_refresh_feed', $args ) ) {
			wp_schedule_single_event( time(), 'vidgalblk_refresh_feed', $args );
		}
		return new WP_Error( 'vidgalblk_feed_later', __( 'This feed loads on the next page view.', 'video-gallery-block' ) );
	}

	$data = vidgalblk_feed_fetch( $url, $shorts, $pages );

	if ( is_wp_error( $data ) ) {
		do_action( 'vidgalblk_feed_fetch_failed', $data, (string) $url );
		// Only answers from YouTube or Vimeo, and only from saved content: an editor request
		// must not be able to add rows. A bad link or a missing key asks no one.
		if ( ! $editor && ! is_wp_error( $parsed ) && 'vidgalblk_feed_no_key' !== $data->get_error_code() ) {
			set_transient( $fail_key, array( $data->get_error_code(), $data->get_error_message() ), 10 * MINUTE_IN_SECONDS );
		}
	} else {
		do_action( 'vidgalblk_feed_fetch_ok', (string) $url );
	}

	if ( is_wp_error( $data ) ) {
		if ( $has ) {
			return $cached['data'] + array(
				'fetchedAt' => (int) $cached['time'],
				'stale'     => true,
				'error'     => $data->get_error_message(),
			);
		}
		return $data;
	}

	// Kept well past its refresh time on purpose: it is the fallback above.
	set_transient( $key, array( 'time' => time(), 'data' => $data ), 30 * DAY_IN_SECONDS );

	return $data + array( 'fetchedAt' => time() );
}

add_action(
	'vidgalblk_refresh_feed',
	// Events scheduled before pages existed have three arguments.
	function ( $url, $shorts, $refresh, $pages = 1 ) {
		vidgalblk_feed_get( $url, $shorts, $refresh, true, $pages );
	},
	10,
	4
);

function vidgalblk_feed_video_owner( $url ) {
	$url = trim( (string) $url );
	if ( ! preg_match( '#^https?://#i', $url ) ) {
		$url = 'https://' . $url;
	}
	$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );

	if ( preg_match( '#(^|\.)vimeo\.com$#', $host ) ) {
		$endpoint = 'https://vimeo.com/api/oembed.json';
		$owner_re = '#^https://vimeo\.com/[\w-]+/?$#D';
		$id       = 'vm_' . vidgalblk_vimeo_id( $url );
	} elseif ( preg_match( '#(^|\.)(youtube\.com|youtu\.be)$#', $host ) ) {
		$endpoint = 'https://www.youtube.com/oembed';
		$owner_re = '#^https://www\.youtube\.com/(@[^/?\#]+|channel/UC[\w-]{22}|user/[^/?\#]+|c/[^/?\#]+)/?$#uD';
		$id       = 'yt_' . vidgalblk_youtube_id( $url );
	} else {
		return null;
	}
	if ( 3 === strlen( $id ) ) {
		return null;
	}

	// Keyed by video, so extra text in the link reuses the same row.
	$cache_key = 'vidgalblk_owner_' . $id;
	$cached    = get_transient( $cache_key );
	if ( false !== $cached ) {
		return is_array( $cached ) ? $cached : null;
	}
	if ( vidgalblk_throttled( 'feed_owner', 30 ) ) {
		return null;
	}

	$owner    = null;
	$response = wp_remote_get(
		add_query_arg(
			array(
				'url'    => $url,
				'format' => 'json',
			),
			$endpoint
		),
		array( 'timeout' => 5 )
	);

	if ( ! is_wp_error( $response ) && 200 === (int) wp_remote_retrieve_response_code( $response ) ) {
		$body = json_decode( wp_remote_retrieve_body( $response ), true );
		$link = is_array( $body ) && is_string( $body['author_url'] ?? null ) ? $body['author_url'] : '';
		if ( preg_match( $owner_re, $link ) ) {
			$owner = array(
				'url'  => esc_url_raw( $link ),
				'name' => vidgalblk_feed_text( $body['author_name'] ?? '' ),
			);
		}
	}

	// Only a found owner is kept; a miss writes nothing, so made-up IDs add no rows.
	if ( $owner ) {
		set_transient( $cache_key, $owner, DAY_IN_SECONDS );
	}

	return $owner;
}

function vidgalblk_feed_videos_for_block( $attributes ) {
	$feed = isset( $attributes['feed'] ) && is_array( $attributes['feed'] ) ? $attributes['feed'] : array();

	if ( empty( $feed['enabled'] ) || empty( $feed['url'] ) || ! is_string( $feed['url'] ) ) {
		return null;
	}

	$count  = max( 1, min( VIDGALBLK_FEED_MAX, (int) ( $feed['count'] ?? 12 ) ) );
	$result = vidgalblk_feed_get(
		$feed['url'],
		$attributes['options']['shortsFilter'] ?? 'all',
		$feed['refresh'] ?? 6,
		false,
		vidgalblk_feed_pages( $count )
	);

	if ( is_wp_error( $result ) ) {
		// An empty gallery must not be kept by a page cache, unless only a new link in the block can fill it.
		$lasting = array( 'vidgalblk_feed_unsupported', 'vidgalblk_feed_single_video', 'vidgalblk_feed_not_found' );
		if ( ! in_array( $result->get_error_code(), $lasting, true ) && ! defined( 'DONOTCACHEPAGE' ) ) {
			// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- the name page cache plugins look for.
			define( 'DONOTCACHEPAGE', true );
		}
		return array();
	}

	return array_slice( $result['videos'], 0, $count );
}

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'vidgalblk/v1',
			'/youtube-feed',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'permission_callback' => function () {
					return vidgalblk_can_use_remote();
				},
				'args'                => array(
					'url'     => array(
						'type'              => 'string',
						'required'          => true,
						'sanitize_callback' => 'sanitize_text_field',
					),
					'shorts'  => array(
						'type'    => 'string',
						'default' => 'all',
						'enum'    => array( 'all', 'hide', 'only' ),
					),
					'refresh' => array(
						'type'    => 'integer',
						'default' => 6,
					),
					'force'   => array(
						'type'    => 'boolean',
						'default' => false,
					),
					'allModes' => array(
						'type'    => 'boolean',
						'default' => false,
					),
					'pages'    => array(
						'type'    => 'integer',
						'default' => 1,
						'minimum' => 1,
						'maximum' => VIDGALBLK_FEED_MAX / VIDGALBLK_FEED_PAGE,
					),
				),
				'callback'            => function ( WP_REST_Request $request ) {
					// A forced refresh goes straight to YouTube and spends the site's API quota.
					if ( $request['force'] && vidgalblk_throttled( 'feed_force', 30 ) ) {
						return new WP_Error( 'vidgalblk_rate', __( 'Too many refreshes. Please wait a little and try again.', 'video-gallery-block' ), array( 'status' => 429 ) );
					}
					// Whole pages of 50: the editor applies "Number of videos" itself,
					// so moving that slider is instant until it needs another page.
					$result = vidgalblk_feed_get(
						$request['url'],
						$request['shorts'],
						$request['refresh'],
						$request['force'],
						$request['pages'],
						true
					);

					if ( is_wp_error( $result ) ) {
						$data = array( 'status' => 'vidgalblk_rate' === $result->get_error_code() ? 429 : 400 );
						// One video pasted: offer its creator's whole channel instead.
						if ( 'vidgalblk_feed_single_video' === $result->get_error_code() ) {
							$owner = vidgalblk_feed_video_owner( $request['url'] );
							if ( $owner ) {
								$data['suggestion'] = $owner;
							}
						}
						$result->add_data( $data );
						return $result;
					}

					/*
					 * For a channel, the editor can ask for all three Shorts lists
					 * at once, in one request, and keep them: switching the Shorts
					 * setting then needs no request at all. One request rather
					 * than three matters on hosts that answer requests one by one.
					 */
					if ( $request['allModes'] && ! empty( $result['shortsApplied'] ) ) {
						$modes = array();
						foreach ( array( 'all', 'hide', 'only' ) as $mode ) {
							$list           = $mode === $request['shorts'] ? $result : vidgalblk_feed_get( $request['url'], $mode, $request['refresh'], false, $request['pages'], true );
							$modes[ $mode ] = is_wp_error( $list ) ? null : $list['videos'];
						}
						$result['modes'] = $modes;
					}

					return $result;
				},
			)
		);

		register_rest_route(
			'vidgalblk/v1',
			'/youtube-key',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'permission_callback' => function () {
						return current_user_can( 'edit_posts' );
					},
					'callback'            => function () {
						$key        = vidgalblk_feed_api_key();
						$can_manage = current_user_can( 'manage_options' );
						return array(
							'connected'   => '' !== $key,
							'canManage'   => $can_manage,
							'fromConfig'  => defined( 'VIDGALBLK_YOUTUBE_API_KEY' ) && VIDGALBLK_YOUTUBE_API_KEY,
							// Enough to recognise it, never enough to use it. Admins only.
							'masked'      => $can_manage && '' !== $key ? substr( $key, 0, 4 ) . '...' . substr( $key, -4 ) : '',
						);
					},
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'permission_callback' => function () {
						return current_user_can( 'manage_options' );
					},
					'args'                => array(
						'key' => array(
							'type'              => 'string',
							'default'           => '',
							'sanitize_callback' => 'sanitize_text_field',
						),
						// Only test the key and say so, without saving it.
						'check' => array(
							'type'    => 'boolean',
							'default' => false,
						),
					),
					'callback'            => function ( WP_REST_Request $request ) {
						$key = trim( (string) $request['key'] );

						if ( '' === $key && $request['check'] ) {
							return array( 'valid' => false );
						}

						if ( '' === $key ) {
							delete_option( 'vidgalblk_youtube_api_key' );
							return array( 'connected' => '' !== vidgalblk_feed_api_key() );
						}

						// Test before saving, with the cheapest call there is (1
						// unit), so a bad key is caught here, with its reason,
						// rather than later as an empty gallery.
						$test = vidgalblk_feed_api(
							'videos',
							array(
								'part' => 'id',
								'id'   => 'dQw4w9WgXcQ',
							),
							$key
						);

						if ( is_wp_error( $test ) ) {
							$test->add_data( array( 'status' => 400 ) );
							return $test;
						}

						if ( $request['check'] ) {
							return array( 'valid' => true );
						}

						update_option( 'vidgalblk_youtube_api_key', $key, false );

						return array(
							'connected' => true,
							'masked'    => substr( $key, 0, 4 ) . '...' . substr( $key, -4 ),
						);
					},
				),
			)
		);
	}
);
