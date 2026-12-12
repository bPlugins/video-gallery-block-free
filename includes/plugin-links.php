<?php
/**
 * Plugins screen links, the same as the Video Player Block row.
 * Row meta: Docs, Support, Rate. Only links that point to a live page are added.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_filter( 'plugin_row_meta', function ( $meta, $file ) {
	if ( plugin_basename( dirname( __DIR__ ) . '/index.php' ) !== $file ) {
		return $meta;
	}

	$link = function ( $url, $label ) {
		return sprintf( '<a href="%s" target="_blank" rel="noopener noreferrer">%s</a>', esc_url( $url ), esc_html( $label ) );
	};

	$meta[] = $link( 'https://bplugins.com/docs/video-gallery-block/', __( 'Docs', 'video-gallery-block' ) );
	$meta[] = $link( 'https://wordpress.org/support/plugin/video-gallery-block/', __( 'Support', 'video-gallery-block' ) );
	$meta[] = $link( 'https://wordpress.org/support/plugin/video-gallery-block/reviews/#new-post', __( 'Rate this plugin', 'video-gallery-block' ) );

	return $meta;
}, 10, 2 );
