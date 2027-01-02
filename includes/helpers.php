<?php


if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/schema.php';

add_action(
	'vidgalblk_after_block',
	function ( $attributes ) {
		vidgalblk_print_video_schema( $attributes );
	}
);


/**
 * Who may use the routes that spend a remote quota (YouTube key, AI provider).
 * Author and up by default; Contributors can still edit galleries.
 */
function vidgalblk_can_use_remote() {
	return current_user_can( apply_filters( 'vidgalblk_remote_capability', 'publish_posts' ) );
}

/** A draft or block preview, not a page a visitor sees. */
function vidgalblk_is_preview_request() {
	return ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || ( did_action( 'wp' ) && is_preview() );
}

/** Whether the block is rendered from attributes sent in a request (the block renderer), not from saved content. */
function vidgalblk_unsaved_render( $set = null ) {
	static $unsaved = false;
	if ( null !== $set ) {
		$unsaved = (bool) $set;
	}
	return $unsaved;
}
add_filter(
	'rest_request_before_callbacks',
	static function ( $response, $handler, $request ) {
		vidgalblk_unsaved_render( 0 === strpos( strtolower( $request->get_route() ), '/wp/v2/block-renderer/' ) );
		return $response;
	},
	10,
	3
);
add_filter(
	'rest_request_after_callbacks',
	static function ( $response ) {
		vidgalblk_unsaved_render( false );
		return $response;
	}
);

/**
 * Whether this render may ask YouTube or Vimeo and keep the answer. Not for attributes
 * sent with the request, and not for a preview by a user who may not use the remote services.
 */
function vidgalblk_render_may_look_up() {
	if ( vidgalblk_unsaved_render() ) {
		return false;
	}
	return ! ( is_user_logged_in() && vidgalblk_is_preview_request() && ! vidgalblk_can_use_remote() );
}

/** A picture address from Vimeo's own image server, or ''. */
function vidgalblk_vimeo_image( $url ) {
	return is_string( $url ) && preg_match( '#^https://i\.vimeocdn\.com/#', $url ) ? esc_url_raw( $url ) : '';
}

/**
 * JSON whose texts hold no plain square brackets, so a caption like "[audio]"
 * is not run as a shortcode later in the page. It reads back the same.
 */
function vidgalblk_json( $value, $flags = 0 ) {
	$json = (string) wp_json_encode( $value, $flags );
	$safe = preg_replace_callback(
		'/"(?:[^"\\\\]++|\\\\.)*+"/s',
		static function ( $text ) {
			return str_replace( array( '[', ']' ), array( '\u005b', '\u005d' ), $text[0] );
		},
		$json
	);
	return null === $safe ? $json : $safe;
}

/**
 * JSON for a data attribute. esc_attr() leaves an entity such as &quot; as it is,
 * and the browser would read it as a quote that ends the text. So entities are
 * decoded here, once, as the browser did, and none is left in the JSON.
 */
function vidgalblk_data_json( $value ) {
	if ( is_array( $value ) ) {
		array_walk_recursive(
			$value,
			static function ( &$item, $key ) {
				if ( is_string( $item ) ) {
					$item = html_entity_decode( $item, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
					// Decoding can turn &lt;b&gt; into a real tag, so a title is cleaned again.
					if ( 'caption' === $key ) {
						$item = vidgalblk_clean_caption( $item );
					}
				}
			}
		);
	}
	return vidgalblk_json( $value, JSON_HEX_AMP );
}

/** Square brackets as entities, for text printed in the page. Escape the result as usual. */
function vidgalblk_no_shortcode( $text ) {
	return str_replace( array( '[', ']' ), array( '&#91;', '&#93;' ), (string) $text );
}

function vidgalblk_youtube_id( $url ) {
	if ( ! is_string( $url ) || '' === $url ) {
		return '';
	}

	$patterns = array(
		'#youtu\.be/([\w-]{11})#',
		'#youtube\.com/watch\?(?:.*&)?v=([\w-]{11})#',
		'#youtube\.com/(?:embed|v|shorts|live)/([\w-]{11})#',
		'#youtube\.com/u/\w+/([\w-]{11})#',
	);

	foreach ( $patterns as $pattern ) {
		if ( preg_match( $pattern, $url, $matches ) ) {
			return $matches[1];
		}
	}

	return '';
}


function vidgalblk_vimeo_id( $url ) {
	if ( ! is_string( $url ) || '' === $url ) {
		return '';
	}

	if ( preg_match( '#vimeo\.com/(?:video/|channels/[\w-]+/|groups/[\w-]+/videos/)?(\d{6,})#', $url, $matches ) ) {
		return $matches[1];
	}

	return '';
}


function vidgalblk_is_facebook_video( $url ) {
	return is_string( $url ) && (bool) preg_match( '#(?:facebook\.com/.+/videos/|facebook\.com/watch/?\?|facebook\.com/reel/|facebook\.com/share/[rv]/|fb\.watch/)#', $url );
}


function vidgalblk_facebook_embed_url( $url ) {

	return add_query_arg(
		array(
			'href'      => rawurlencode( $url ),
			'show_text' => 'false',
		),
		'https://www.facebook.com/plugins/video.php'
	);
}


function vidgalblk_is_youtube_short( $url ) {
	return is_string( $url ) && (bool) preg_match( '#youtube\.com/shorts/#', $url );
}


function vidgalblk_apply_shorts_filter( $videos, $mode ) {
	if ( ! in_array( $mode, array( 'hide', 'only' ), true ) ) {
		return $videos;
	}

	return array_values(
		array_filter(
			$videos,
			function ( $video ) use ( $mode ) {
				$is_short = is_array( $video ) && vidgalblk_is_youtube_short( $video['video'] ?? '' );
				return 'only' === $mode ? $is_short : ! $is_short;
			}
		)
	);
}


function vidgalblk_apply_sort_order( $videos, $mode ) {
	if ( ! is_array( $videos ) || count( $videos ) < 2 ) {
		return $videos;
	}

	if ( ! in_array( $mode, array( 'newest', 'oldest' ), true ) ) {
		return $videos;
	}

	usort(
		$videos,
		function ( $a, $b ) use ( $mode ) {
			$a_date = is_array( $a ) && ! empty( $a['dateAdded'] ) ? (int) $a['dateAdded'] : 0;
			$b_date = is_array( $b ) && ! empty( $b['dateAdded'] ) ? (int) $b['dateAdded'] : 0;

			return 'newest' === $mode ? ( $b_date <=> $a_date ) : ( $a_date <=> $b_date );
		}
	);

	return $videos;
}


function vidgalblk_vimeo_thumbnail( $video_id ) {
	$cache_key = 'vidgalblk_vimeo_' . $video_id;
	$cached    = get_transient( $cache_key );

	if ( false !== $cached ) {
		return is_string( $cached ) ? $cached : '';
	}
	if ( ! vidgalblk_render_may_look_up() || ! vidgalblk_render_budget( 'vimeo_oembed', 10 ) ) {
		return '';
	}

	// `add_query_arg()` encodes the value itself -- encoding it first as well
	// produces a double-encoded URL that Vimeo answers with a 404.
	$response = wp_safe_remote_get(
		add_query_arg(
			'url',
			'https://vimeo.com/' . $video_id,
			'https://vimeo.com/api/oembed.json'
		),
		array( 'timeout' => 3 )
	);

	$thumbnail = '';

	if ( ! is_wp_error( $response ) && 200 === wp_remote_retrieve_response_code( $response ) ) {
		$data = json_decode( wp_remote_retrieve_body( $response ), true );

		$thumbnail = is_array( $data ) ? vidgalblk_vimeo_image( $data['thumbnail_url'] ?? '' ) : '';
	}

	// A week for a hit, an hour for a miss: long enough not to matter, short
	// enough that a transient failure fixes itself.
	set_transient( $cache_key, $thumbnail, $thumbnail ? WEEK_IN_SECONDS : HOUR_IN_SECONDS );

	return $thumbnail;
}


/**
 * A simple per-user hourly cap for editor REST routes that call other servers.
 * Returns true when the caller is over the cap (and counts the call otherwise).
 *
 * @param string $bucket Short name of the route.
 * @param int    $max    Calls allowed per window.
 * @param int    $window Seconds.
 * @return bool
 */
function vidgalblk_throttled( $bucket, $max, $window = HOUR_IN_SECONDS ) {
	$max = (int) apply_filters( 'vidgalblk_rate_limit', $max, $bucket );
	if ( $max <= 0 ) {
		return false;
	}
	$key   = 'vidgalblk_rl_' . sanitize_key( $bucket ) . '_' . get_current_user_id();
	$count = (int) get_transient( $key );
	if ( $count >= $max ) {
		return true;
	}
	set_transient( $key, $count + 1, $window );
	return false;
}

/**
 * Calls to other servers one page view may make while it renders, per kind.
 * Past it, the page shows what is cached and a later view fetches the rest.
 * Scheduled refreshes are not counted.
 *
 * @param string $bucket Kind of call.
 * @param int    $max    Calls allowed per page view.
 * @return bool True when the call may go ahead (and counts it).
 */
function vidgalblk_render_budget( $bucket, $max ) {
	static $used = array();
	if ( wp_doing_cron() ) {
		return true;
	}
	$max = (int) apply_filters( 'vidgalblk_render_budget', $max, $bucket );
	$now = $used[ $bucket ] ?? 0;
	if ( $now >= $max ) {
		return false;
	}
	$used[ $bucket ] = $now + 1;
	return true;
}

function vidgalblk_cache_remote_thumbnail( $remote_url, $cache_key ) {
	if ( '' === $remote_url ) {
		return '';
	}

	$option_name = 'vidgalblk_cthumb_' . $cache_key;
	$attachment_id = get_option( $option_name );

	if ( $attachment_id ) {
		$cached_url = wp_get_attachment_url( (int) $attachment_id );
		if ( $cached_url ) {
			return $cached_url;
		}
		// The attachment was deleted from under us -- fall through and redo it.
		delete_option( $option_name );
	}

	static $vidgalblk_caching_budget = 1;

	// The block renderer (attributes sent with the request), or a preview by a
	// user who cannot upload, must not download and keep media.
	$no_upload = vidgalblk_unsaved_render() || ( vidgalblk_is_preview_request() && ! current_user_can( 'upload_files' ) );

	if ( $no_upload || $vidgalblk_caching_budget < 1 ) {
		// The larger YouTube sizes are missing for many videos; hqdefault always exists.
		return preg_replace( '#/(maxres|sd)default\.jpg$#', '/hqdefault.jpg', $remote_url );
	}

	// A source that failed a minute ago is not worth trying again this second.
	$miss_key = 'vidgalblk_cmiss_' . $cache_key;
	if ( get_transient( $miss_key ) ) {
		return $remote_url;
	}

	// Another page view already downloading this picture: show the remote one this time.
	$lock = 'vidgalblk_clock_' . $cache_key;
	if ( ! vidgalblk_take_lock( $lock ) ) {
		return $remote_url;
	}

	$vidgalblk_caching_budget--;

	try {
		return vidgalblk_save_remote_thumbnail( $remote_url, $cache_key );
	} finally {
		vidgalblk_release_lock( $lock );
	}
}

/**
 * A short lock on a name, taken in one insert so two requests cannot both get it.
 * A lock older than a minute belongs to a request that died, and is taken over.
 */
function vidgalblk_take_lock( $name ) {
	global $wpdb;
	$now = time();

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- one insert is the lock.
	if ( $wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, %d, 'no')", $name, $now ) ) ) {
		return true;
	}

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- reads the lock row.
	$held = (int) $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", $name ) );
	if ( $now - $held < MINUTE_IN_SECONDS ) {
		return false;
	}

	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- takes over the old lock row.
	return (bool) $wpdb->update( $wpdb->options, array( 'option_value' => $now ), array( 'option_name' => $name ) );
}

function vidgalblk_release_lock( $name ) {
	global $wpdb;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- removes the lock row.
	$wpdb->delete( $wpdb->options, array( 'option_name' => $name ) );
}

/** Downloads a remote picture into the Media Library, small copy included. Returns its URL, or the remote one if it cannot. */
function vidgalblk_save_remote_thumbnail( $remote_url, $cache_key ) {
	$option_name = 'vidgalblk_cthumb_' . $cache_key;
	$miss_key    = 'vidgalblk_cmiss_' . $cache_key;

	if ( ! function_exists( 'download_url' ) ) {
		require_once ABSPATH . 'wp-admin/includes/file.php';
	}

	$tmp_file = download_url( $remote_url, 5 );

	if ( is_wp_error( $tmp_file ) ) {
		set_transient( $miss_key, 1, HOUR_IN_SECONDS );
		return $remote_url;
	}

	// Only keep what is really a small picture: check the bytes, not the name.
	$image_info = file_exists( $tmp_file ) && filesize( $tmp_file ) <= 5 * MB_IN_BYTES ? wp_getimagesize( $tmp_file ) : false;
	$mime_ext   = array(
		'image/jpeg' => 'jpg',
		'image/png'  => 'png',
		'image/webp' => 'webp',
	);
	if ( ! is_array( $image_info ) || empty( $image_info['mime'] ) || ! isset( $mime_ext[ $image_info['mime'] ] ) ) {
		wp_delete_file( $tmp_file );
		set_transient( $miss_key, 1, HOUR_IN_SECONDS );
		return $remote_url;
	}
	$extension = $mime_ext[ $image_info['mime'] ];

	$upload = wp_upload_bits(
		sanitize_file_name( $cache_key . '.' . $extension ),
		null,
		file_get_contents( $tmp_file ) // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local temp file from download_url().
	);

	wp_delete_file( $tmp_file );

	if ( ! empty( $upload['error'] ) ) {
		set_transient( $miss_key, 1, HOUR_IN_SECONDS );
		return $remote_url;
	}

	$filetype   = wp_check_filetype( $upload['file'] );
	$attach_id  = wp_insert_attachment(
		array(
			'post_mime_type' => $filetype['type'] ? $filetype['type'] : 'image/jpeg',
			'post_title'     => sanitize_file_name( $cache_key ),
			'post_status'    => 'inherit',
			'post_content'   => '',
			'guid'           => $upload['url'],
		),
		$upload['file']
	);

	if ( is_wp_error( $attach_id ) || ! $attach_id ) {
		set_transient( $miss_key, 1, HOUR_IN_SECONDS );
		return $remote_url;
	}


	update_option( $option_name, $attach_id, false );

	// The smaller copy the gallery serves to narrower tiles, made right away so
	// a new thumbnail is light from its first page view.
	$cached_size = wp_getimagesize( $upload['file'] );
	if ( is_array( $cached_size ) && ! empty( $cached_size[0] ) && (int) $cached_size[0] > VIDGALBLK_THUMB_SMALL + 80 ) {
		vidgalblk_make_small_thumbnail( $upload['file'] );
	}

	return $upload['url'];
}


function vidgalblk_youtube_thumbnail( $id ) {
	$sizes = array( 'maxresdefault', 'sddefault', 'hqdefault' );

	foreach ( $sizes as $size ) {
		$attachment = get_option( 'vidgalblk_cthumb_yt_' . $size . '_' . $id );
		$cached     = $attachment ? wp_get_attachment_url( (int) $attachment ) : '';
		if ( $cached ) {
			vidgalblk_forget_legacy_youtube_thumbnail( $id );
			return $cached;
		}
	}

	foreach ( $sizes as $size ) {
		$key = 'yt_' . $size . '_' . $id;
		if ( get_transient( 'vidgalblk_cmiss_' . $key ) ) {
			continue;
		}
		return vidgalblk_cache_remote_thumbnail( 'https://img.youtube.com/vi/' . $id . '/' . $size . '.jpg', $key );
	}

	return 'https://img.youtube.com/vi/' . $id . '/hqdefault.jpg';
}


function vidgalblk_forget_legacy_youtube_thumbnail( $id ) {
	$option     = 'vidgalblk_cthumb_yt_' . $id;
	$attachment = (int) get_option( $option );

	if ( $attachment ) {
		// The owner may have picked the old picture for a post or as a featured image: then it stays.
		if ( ! vidgalblk_attachment_in_use( $attachment ) ) {
			wp_delete_attachment( $attachment, true );
		}
		delete_option( $option );
	}
}


/** Whether a picture is used outside the cache: in a post, page, widget or template, as a featured image, site logo or site icon. */
function vidgalblk_attachment_in_use( $attachment ) {
	global $wpdb;

	$name = pathinfo( (string) get_post_meta( $attachment, '_wp_attached_file', true ), PATHINFO_FILENAME );
	if ( '' === $name ) {
		return false;
	}
	$like = '%' . $wpdb->esc_like( $name ) . '%';

	// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- no API finds where a picture is used, and it runs once per old picture.
	return (int) get_option( 'site_logo' ) === $attachment
		|| (int) get_option( 'site_icon' ) === $attachment
		|| $wpdb->get_var( $wpdb->prepare( "SELECT 1 FROM {$wpdb->posts} WHERE post_type NOT IN ( 'revision', 'attachment' ) AND post_content LIKE %s LIMIT 1", $like ) )
		|| $wpdb->get_var( $wpdb->prepare( "SELECT 1 FROM {$wpdb->postmeta} WHERE post_id <> %d AND ( meta_value = %s OR meta_value LIKE %s ) LIMIT 1", $attachment, (string) $attachment, $like ) )
		|| $wpdb->get_var( $wpdb->prepare( "SELECT 1 FROM {$wpdb->options} WHERE option_name LIKE %s AND option_value LIKE %s LIMIT 1", 'widget\\_%', $like ) );
	// phpcs:enable
}


function vidgalblk_thumbnail_url( $video ) {
	$poster     = isset( $video['poster'] ) && is_string( $video['poster'] ) ? $video['poster'] : '';
	$url        = isset( $video['video'] ) ? $video['video'] : '';
	$youtube_id = vidgalblk_youtube_id( $url );
	$vimeo_id   = $youtube_id ? '' : vidgalblk_vimeo_id( $url );

	// A poster the owner chose is used as it is. YouTube's or Vimeo's own picture
	// for this video (the editor saves it when a link is added) is copied here first.
	if ( '' !== $poster && ! vidgalblk_is_provider_thumbnail( $poster, $youtube_id, $vimeo_id ) ) {
		return $poster;
	}

	if ( $youtube_id ) {
		return vidgalblk_youtube_thumbnail( $youtube_id );
	}

	if ( $vimeo_id ) {
		// A poster typed into the gallery is cached under its own key. Sharing the
		// video's key would let one gallery's picture show up in every other gallery
		// that uses the same video.
		if ( '' !== $poster ) {
			return vidgalblk_cache_remote_thumbnail( $poster, 'vimeo_' . $vimeo_id . '_' . substr( md5( $poster ), 0, 8 ) );
		}
		return vidgalblk_cache_remote_thumbnail( vidgalblk_vimeo_thumbnail( $vimeo_id ), 'vimeo_' . $vimeo_id );
	}

	return $poster;
}


/**
 * Whether a poster is just YouTube's or Vimeo's own picture for this video.
 */
function vidgalblk_is_provider_thumbnail( $poster, $youtube_id, $vimeo_id ) {
	$host = strtolower( (string) wp_parse_url( $poster, PHP_URL_HOST ) );
	$path = (string) wp_parse_url( $poster, PHP_URL_PATH );

	if ( $youtube_id && in_array( $host, array( 'i.ytimg.com', 'img.youtube.com' ), true ) ) {
		return (bool) preg_match( '#^/vi(?:_webp)?/' . preg_quote( $youtube_id, '#' ) . '/#', $path );
	}

	return $vimeo_id && 'i.vimeocdn.com' === $host;
}

if ( ! defined( 'VIDGALBLK_THUMB_SMALL' ) ) {
	/** Width, in pixels, of the smaller copy made of a cached thumbnail. */
	define( 'VIDGALBLK_THUMB_SMALL', 640 );
}


function vidgalblk_cached_thumbnail_pattern() {
	return '#^(?:[\w/.-]+/)?(?:yt_(?:maxresdefault|sddefault)_[\w-]{11}|vimeo_\d+(?:_[0-9a-f]{8})?)\.(?:jpe?g|png|webp)$#i';
}


function vidgalblk_small_thumbnail_path( $file ) {
	return preg_replace( '#\.(jpe?g|png|webp)$#i', '-' . VIDGALBLK_THUMB_SMALL . 'w.$1', $file );
}


function vidgalblk_make_small_thumbnail( $file ) {
	$small = vidgalblk_small_thumbnail_path( $file );

	if ( is_file( $small ) ) {
		return true;
	}

	$miss_key = 'vidgalblk_smallmiss_' . md5( $file );
	if ( get_transient( $miss_key ) ) {
		return false;
	}

	$editor = wp_get_image_editor( $file );
	$saved  = null;

	if ( ! is_wp_error( $editor ) ) {
		$editor->set_quality( 80 );
		$resized = $editor->resize( VIDGALBLK_THUMB_SMALL, null, false );
		if ( ! is_wp_error( $resized ) ) {
			$saved = $editor->save( $small );
		}
	}

	if ( ! is_array( $saved ) || ! is_file( $small ) ) {
		// No image library, or an unreadable file: do not try again for a day.
		set_transient( $miss_key, 1, DAY_IN_SECONDS );
		return false;
	}

	return true;
}


function vidgalblk_thumbnail_set( $url ) {
	static $memo   = array();
	static $budget = 4;

	if ( ! is_string( $url ) || '' === $url ) {
		return null;
	}
	if ( array_key_exists( $url, $memo ) ) {
		return $memo[ $url ];
	}
	$memo[ $url ] = null;

	$uploads = wp_get_upload_dir();
	if ( ! empty( $uploads['error'] ) ) {
		return null;
	}

	$base = trailingslashit( $uploads['baseurl'] );
	if ( 0 !== strpos( $url, $base ) ) {
		return null;
	}

	$relative = substr( $url, strlen( $base ) );
	if ( false !== strpos( $relative, '..' ) || ! preg_match( vidgalblk_cached_thumbnail_pattern(), $relative ) ) {
		return null;
	}

	$file = trailingslashit( $uploads['basedir'] ) . $relative;
	if ( ! is_file( $file ) ) {
		return null;
	}

	$size = wp_getimagesize( $file );
	if ( ! is_array( $size ) || empty( $size[0] ) || empty( $size[1] ) ) {
		return null;
	}

	$set = array(
		'width'  => (int) $size[0],
		'height' => (int) $size[1],
		'srcset' => '',
	);

	// Only worth a smaller copy when the picture is clearly larger than it.
	if ( $set['width'] > VIDGALBLK_THUMB_SMALL + 80 ) {
		$small = vidgalblk_small_thumbnail_path( $file );

		if ( ! is_file( $small ) && $budget > 0 ) {
			--$budget;
			vidgalblk_make_small_thumbnail( $file );
		}

		if ( is_file( $small ) ) {
			$set['srcset'] = esc_url_raw( vidgalblk_small_thumbnail_path( $url ) ) . ' ' . VIDGALBLK_THUMB_SMALL . 'w, ' . esc_url_raw( $url ) . ' ' . $set['width'] . 'w';
		}
	}

	$memo[ $url ] = $set;

	return $set;
}


function vidgalblk_thumbnail_sizes( $attributes ) {
	$columns = isset( $attributes['columns'] ) ? $attributes['columns'] : array();

	if ( is_numeric( $columns ) ) {
		$desktop = (int) $columns;
		$tablet  = max( 1, $desktop - 1 );
		$mobile  = 1;
	} else {
		$columns = is_array( $columns ) ? $columns : array();
		$desktop = (int) ( $columns['desktop'] ?? 3 );
		$tablet  = (int) ( $columns['tablet'] ?? 2 );
		$mobile  = (int) ( $columns['mobile'] ?? 1 );
	}

	$share = function ( $count ) {
		return round( 100 / max( 1, min( 12, $count ) ), 2 ) . 'vw';
	};

	return '(max-width: 576px) ' . $share( $mobile ) . ', (max-width: 768px) ' . $share( $tablet ) . ', ' . $share( $desktop );
}


function vidgalblk_keep_thumbnail_sizes( $image ) {
	if ( is_string( $image ) && false !== strpos( $image, 'data-vgb-thumb' ) ) {
		$image = str_replace( 'sizes="auto, ', 'sizes="', $image );
	}

	return $image;
}
// After WordPress's own filter (priority 10), so it has already added `auto`.
add_filter( 'wp_content_img_tag', 'vidgalblk_keep_thumbnail_sizes', 20 );


function vidgalblk_delete_small_thumbnail( $post_id ) {
	$file = get_attached_file( $post_id );

	if ( $file && preg_match( '#(?:yt_(?:maxresdefault|sddefault)_[\w-]{11}|vimeo_\d+(?:_[0-9a-f]{8})?)\.(?:jpe?g|png|webp)$#i', $file ) ) {
		wp_delete_file( vidgalblk_small_thumbnail_path( $file ) );
	}
}
add_action( 'delete_attachment', 'vidgalblk_delete_small_thumbnail' );


function vidgalblk_album_class( $albums, $album ) {
	if ( ! is_array( $albums ) ) {
		return '';
	}

	$index = array_search( $album, $albums, true );

	return false === $index ? '' : 'vgbAlb' . (int) $index;
}


function vidgalblk_album_classes( $albums, $albs ) {
	if ( ! is_array( $albs ) ) {
		return '';
	}

	$classes = array();

	foreach ( $albs as $alb ) {
		$class = vidgalblk_album_class( $albums, $alb );
		if ( $class ) {
			$classes[] = $class;
		}
	}

	return implode( ' ', $classes );
}


function vidgalblk_caption_tags() {
	return array(
		'b'      => array( 'class' => array(), 'style' => array() ),
		'strong' => array( 'class' => array(), 'style' => array() ),
		'i'      => array( 'class' => array(), 'style' => array() ),
		'em'     => array( 'class' => array(), 'style' => array() ),
		'span'   => array( 'class' => array(), 'style' => array() ),
		'a'      => array(
			'class'  => array(),
			'style'  => array(),
			'href'   => array(),
			'target' => array(),
			'rel'    => array(),
		),
		'br'     => array(),
	);
}

/** A video title: the allowed tags only, each one closed. */
function vidgalblk_clean_caption( $caption ) {
	return force_balance_tags( wp_kses( (string) $caption, vidgalblk_caption_tags() ) );
}

/** A link to a YouTube, Vimeo or Facebook video page, which is never a picture. */
function vidgalblk_is_video_page( $url ) {
	// Any page of these sites: a playlist, a showcase or an embed link too. Their pictures come from
	// other hosts (i.ytimg.com, i.vimeocdn.com, fbcdn.net), and img.youtube.com only has pictures.
	$host = strtolower( rtrim( (string) wp_parse_url( trim( (string) $url ), PHP_URL_HOST ), '.' ) );
	if ( 'img.youtube.com' !== $host && preg_match( '#(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com|facebook\.com|fb\.com|fb\.watch)$#', $host ) ) {
		return true;
	}

	return '' !== vidgalblk_youtube_id( $url ) || '' !== vidgalblk_vimeo_id( $url ) || vidgalblk_is_facebook_video( $url );
}


/**
 * The drawn pictures the inserter patterns use: a data address, which
 * esc_url() would strip. Only the plain, url-encoded form the patterns make.
 */
function vidgalblk_is_pattern_poster( $url ) {
	return 1 === preg_match( '#^data:image/svg\+xml;charset=utf-8,[A-Za-z0-9%._~\'=/:\- ]{1,2000}$#', (string) $url );
}


/** An image address: a link, or one of the pattern pictures. */
function vidgalblk_image_url( $url ) {
	return vidgalblk_is_pattern_poster( $url ) ? $url : esc_url_raw( $url );
}


function vidgalblk_clean_link( $url ) {
	$url = trim( (string) $url );

	if ( '' === $url ) {
		return '';
	}

	if ( vidgalblk_is_pattern_poster( $url ) ) {
		return $url;
	}

	if ( preg_match( '/\.(avif|bmp|gif|ico|jpe?g|png|svg|webp)(?:[?#]|$)/i', $url ) ) {
		if ( preg_match( '#youtube(?:-nocookie)?\.com|youtu\.be#i', $url ) && preg_match( '#(?:[?&]v=|youtu\.be/|/embed/|/shorts/|/live/)([A-Za-z0-9_-]{11})#i', $url, $match ) ) {
			$url = 'https://www.youtube.com/watch?v=' . $match[1];
		} elseif ( preg_match( '#vimeo\.com/(?:.*/)?(\d+)#i', $url, $match ) ) {
			$url = 'https://vimeo.com/' . $match[1];
		}
	}

	return esc_url_raw( $url );
}


function vidgalblk_clean_videos( $videos ) {
	if ( ! is_array( $videos ) ) {
		return array();
	}

	foreach ( $videos as $index => $video ) {
		if ( ! is_array( $video ) ) {
			continue;
		}

		foreach ( array( 'video', 'poster' ) as $key ) {
			if ( isset( $video[ $key ] ) ) {
				$video[ $key ] = is_string( $video[ $key ] ) ? vidgalblk_clean_link( $video[ $key ] ) : '';
			}
		}

		foreach ( array( 'channel', 'channelUrl', 'uploadDate' ) as $key ) {
			if ( isset( $video[ $key ] ) && ! is_scalar( $video[ $key ] ) ) {
				$video[ $key ] = '';
			}
		}

		// A video page typed as the poster is played as the video; it is no picture.
		if ( isset( $video['poster'] ) && vidgalblk_is_video_page( $video['poster'] ) ) {
			if ( empty( $video['video'] ) ) {
				$video['video'] = $video['poster'];
			}
			$video['poster'] = '';
		}

		if ( isset( $video['caption'] ) ) {
			$video['caption'] = is_scalar( $video['caption'] ) ? vidgalblk_clean_caption( $video['caption'] ) : '';
		}

		$videos[ $index ] = $video;
	}

	return $videos;
}


function vidgalblk_layout_vars( $attributes ) {
	$columns = isset( $attributes['columns'] ) ? $attributes['columns'] : array();

	if ( is_numeric( $columns ) ) {
		$columns = array(
			'desktop' => (int) $columns,
			'tablet'  => max( 1, (int) $columns - 1 ),
			'mobile'  => 1,
		);
	}

	$columns = wp_parse_args(
		is_array( $columns ) ? $columns : array(),
		array(
			'desktop' => 3,
			'tablet'  => 2,
			'mobile'  => 1,
		)
	);

	
	$vidgalblk_device_gap = function ( $legacy, $responsive ) {
		$responsive = is_array( $responsive ) ? $responsive : array();
		$defaults   = array(
			'desktop' => 10,
			'tablet'  => 10,
			'mobile'  => 10,
		);
		$responsive_customized = (
			(int) ( $responsive['desktop'] ?? 10 ) !== 10
			|| (int) ( $responsive['tablet'] ?? 10 ) !== 10
			|| (int) ( $responsive['mobile'] ?? 10 ) !== 10
		);

		if ( $responsive_customized ) {
			return wp_parse_args( $responsive, $defaults );
		}

		if ( is_numeric( $legacy ) && 10 !== (int) $legacy ) {
			return array(
				'desktop' => (int) $legacy,
				'tablet'  => (int) $legacy,
				'mobile'  => (int) $legacy,
			);
		}

		return wp_parse_args( $responsive, $defaults );
	};

	$column_gap = $vidgalblk_device_gap( $attributes['columnGap'] ?? null, $attributes['columnGapResponsive'] ?? array() );
	$row_gap    = $vidgalblk_device_gap( $attributes['rowGap'] ?? null, $attributes['rowGapResponsive'] ?? array() );

	// Only visible when the video count doesn't divide evenly into the column
	// count -- where the incomplete last row of tiles sits horizontally.
	$row_align_map = array(
		'start'  => 'flex-start',
		'center' => 'center',
		'end'    => 'flex-end',
	);
	$row_align     = $attributes['options']['rowAlign'] ?? 'center';
	$row_align     = is_string( $row_align ) ? ( $row_align_map[ $row_align ] ?? 'center' ) : 'center';

	// Only the ratios the editor offers. Anything else is treated as unset,
	// rather than passed through into a stylesheet.
	$ratio = $attributes['aspectRatio'] ?? '';
	if ( ! in_array( $ratio, array( '16/9', '4/3', '1/1', '9/16' ), true ) ) {
		$ratio = '';
	}

	// Only a plain CSS length, a bare number or "auto"; anything else falls back.
	$item_height = $attributes['itemHeight'] ?? '200px';
	if ( is_numeric( $item_height ) ) {
		$item_height = $item_height . 'px';
	}
	if ( ! is_string( $item_height ) || ! preg_match( '/^(auto|\d+(\.\d+)?(px|%|em|rem|vh|vw)?)$/', trim( $item_height ) ) ) {
		$item_height = '200px';
	}
	$item_height = trim( $item_height );

	$fit = $attributes['options']['objectFit'] ?? 'cover';
	if ( ! in_array( $fit, array( 'cover', 'contain', 'fill', 'none', 'scale-down' ), true ) ) {
		$fit = 'cover';
	}

	$vars = array(
		'--vgbCols'    => max( 1, (int) $columns['desktop'] ),
		'--vgbColsT'   => max( 1, (int) $columns['tablet'] ),
		'--vgbColsM'   => max( 1, (int) $columns['mobile'] ),
		'--vgbColGap'  => max( 0, (int) $column_gap['desktop'] ) . 'px',
		'--vgbColGapT' => max( 0, (int) $column_gap['tablet'] ) . 'px',
		'--vgbColGapM' => max( 0, (int) $column_gap['mobile'] ) . 'px',
		'--vgbRowGap'  => max( 0, (int) $row_gap['desktop'] ) . 'px',
		'--vgbRowGapT' => max( 0, (int) $row_gap['tablet'] ) . 'px',
		'--vgbRowGapM' => max( 0, (int) $row_gap['mobile'] ) . 'px',
		'--vgbRowAlign' => $row_align,
		/*
		 * A tile is sized by one of these two, never both -- a definite height
		 * wins over aspect-ratio, so the height has to step aside for the ratio
		 * to mean anything.
		 */
		'--vgbItemH'  => $ratio ? 'auto' : $item_height,
		'--vgbRatio'  => $ratio ? $ratio : 'auto',
		'--vgbFit'    => $fit,
	);

	$declarations = array();

	foreach ( $vars as $name => $value ) {
		// The two free-text values are the only ones that are not already
		// integers, and a CSS value has no business containing either of these.
		$value = str_replace( array( ';', '}' ), '', (string) $value );

		$declarations[] = $name . ':' . $value;
	}

	// Trailing semicolon on purpose: `get_block_wrapper_attributes()` merges a
	// caller's `style` with the block supports' own by joining them with a
	// space, so the last declaration has to be closed.
	return implode( ';', $declarations ) . ';';
}


function vidgalblk_item_channel( $video ) {
	$channel = is_array( $video ) && isset( $video['channel'] ) ? trim( (string) $video['channel'] ) : '';
	if ( '' === $channel ) {
		return '';
	}

	$url = isset( $video['channelUrl'] ) && preg_match( '#^https://#', (string) $video['channelUrl'] ) ? esc_url( (string) $video['channelUrl'] ) : '';

	return '' !== $url
		? sprintf( '<span class="vgbItemChannel" role="link" tabindex="0" data-href="%1$s">%2$s</span>', $url, esc_html( vidgalblk_no_shortcode( $channel ) ) )
		: sprintf( '<span class="vgbItemChannel">%s</span>', esc_html( vidgalblk_no_shortcode( $channel ) ) );
}


function vidgalblk_time_ago( $timestamp ) {
	$diff  = max( 0, time() - (int) $timestamp );
	$steps = array(
		/* translators: %s: a number of years. */
		array( YEAR_IN_SECONDS, _n_noop( '%s year ago', '%s years ago', 'video-gallery-block' ) ),
		/* translators: %s: a number of months. */
		array( 30 * DAY_IN_SECONDS, _n_noop( '%s month ago', '%s months ago', 'video-gallery-block' ) ),
		/* translators: %s: a number of weeks. */
		array( WEEK_IN_SECONDS, _n_noop( '%s week ago', '%s weeks ago', 'video-gallery-block' ) ),
		/* translators: %s: a number of days. */
		array( DAY_IN_SECONDS, _n_noop( '%s day ago', '%s days ago', 'video-gallery-block' ) ),
		/* translators: %s: a number of hours. */
		array( HOUR_IN_SECONDS, _n_noop( '%s hour ago', '%s hours ago', 'video-gallery-block' ) ),
		/* translators: %s: a number of minutes. */
		array( MINUTE_IN_SECONDS, _n_noop( '%s minute ago', '%s minutes ago', 'video-gallery-block' ) ),
	);
	foreach ( $steps as $step ) {
		if ( $diff >= $step[0] ) {
			$count = (int) floor( $diff / $step[0] );
			return sprintf( translate_nooped_plural( $step[1], $count, 'video-gallery-block' ), number_format_i18n( $count ) );
		}
	}
	return __( 'Just now', 'video-gallery-block' );
}


/** The markup vidgalblk_item_details() makes. */
function vidgalblk_details_tags() {
	return array(
		'span' => array( 'class' => true, 'role' => true, 'tabindex' => true, 'data-href' => true ),
		'time' => array( 'class' => true, 'datetime' => true ),
	);
}

function vidgalblk_item_details( $video, $show_channel, $show_time ) {
	$parts = array();
	if ( $show_channel ) {
		$channel = vidgalblk_item_channel( $video );
		if ( '' !== $channel ) {
			$parts[] = $channel;
		}
	}
	$uploaded = $show_time && is_array( $video ) && ! empty( $video['uploadDate'] ) ? strtotime( (string) $video['uploadDate'] ) : false;
	if ( $uploaded ) {
		$parts[] = sprintf(
			'<time class="vgbItemTime" datetime="%1$s">%2$s</time>',
			esc_attr( gmdate( 'c', $uploaded ) ),
			esc_html( vidgalblk_time_ago( $uploaded ) )
		);
	}
	return implode( ' · ', $parts );
}
