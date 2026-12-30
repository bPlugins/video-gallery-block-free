<?php


if ( ! defined( 'ABSPATH' ) ) {
	exit;
}


function vidgalblk_video_schema_node( $video, $upload_date ) {
	if ( ! is_array( $video ) ) {
		return null;
	}

	$name = isset( $video['caption'] ) ? trim( html_entity_decode( wp_strip_all_tags( (string) $video['caption'] ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) ) : '';
	$url  = isset( $video['video'] ) ? (string) $video['video'] : '';

	// No title, no node. See the note at the top of this file.
	if ( '' === $name || '' === $url ) {
		return null;
	}

	$thumbnail = vidgalblk_thumbnail_url( $video );

	// `thumbnailUrl` is required too, and a data: URI is not a thumbnail Google
	// can fetch -- the bundled patterns draw their posters inline.
	if ( ! $thumbnail || 0 === strpos( $thumbnail, 'data:' ) ) {
		return null;
	}

	$node = array(
		'@type'        => 'VideoObject',
		'name'         => $name,
		'thumbnailUrl' => $thumbnail,
		// Feed videos know when YouTube published them; hand-added ones do not.
		'uploadDate'   => ! empty( $video['uploadDate'] ) ? (string) $video['uploadDate'] : $upload_date,
	);

	$youtube_id = vidgalblk_youtube_id( $url );
	$vimeo_id   = vidgalblk_vimeo_id( $url );

	if ( $youtube_id ) {
		// embedUrl for a hosted video, not contentUrl: contentUrl has to be a
		// file Google can fetch, and a YouTube watch page is not one.
		$node['embedUrl'] = 'https://www.youtube.com/embed/' . $youtube_id;
	} elseif ( $vimeo_id ) {
		$node['embedUrl'] = 'https://player.vimeo.com/video/' . $vimeo_id;
	} elseif ( vidgalblk_is_facebook_video( $url ) ) {
		$node['embedUrl'] = vidgalblk_facebook_embed_url( $url );
	} else {
		$node['contentUrl'] = $url;
	}

	return apply_filters( 'vidgalblk_video_schema_node', $node, $video );
}


function vidgalblk_video_schema_nodes( $attributes ) {
	$videos = isset( $attributes['videos'] ) && is_array( $attributes['videos'] ) ? $attributes['videos'] : array();

	if ( empty( $videos ) ) {
		return array();
	}

	/*
	 * When the video itself does not say when it was published, the date the
	 * page was is the honest stand-in -- it is the date this video became
	 * available here. Sites that know better can say so through the filter.
	 */
	$post        = get_post();
	$upload_date = $post ? get_post_time( 'c', true, $post ) : current_time( 'c', true );
	$upload_date = apply_filters( 'vidgalblk_video_schema_upload_date', $upload_date, $attributes, $post );

	$nodes = array();

	foreach ( $videos as $video ) {
		$node = vidgalblk_video_schema_node( $video, $upload_date );

		if ( $node ) {
			$nodes[] = $node;
		}
	}

	return $nodes;
}


function vidgalblk_video_schema_enabled( $attributes ) {
	// Not in the editor's block preview, not in feeds: in both places the
	// markup is either never read or actively unwanted.
	if ( is_feed() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
		return false;
	}

	// Per-gallery switch, for a site whose SEO plugin already describes the
	// same videos and would end up saying it twice.
	if ( isset( $attributes['options']['videoSchema'] ) && false === $attributes['options']['videoSchema'] ) {
		return false;
	}
	return (bool) apply_filters( 'vidgalblk_video_schema_enabled', true, $attributes );
}


function vidgalblk_print_video_schema( $attributes ) {
	if ( ! vidgalblk_video_schema_enabled( $attributes ) ) {
		return;
	}

	$nodes = vidgalblk_video_schema_nodes( $attributes );

	if ( empty( $nodes ) ) {
		return;
	}

	foreach ( $nodes as $node ) {
		$node = array_merge( array( '@context' => 'https://schema.org' ), $node );
		wp_print_inline_script_tag(
			vidgalblk_json( $node, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP ),
			array( 'type' => 'application/ld+json' )
		);
	}
}
