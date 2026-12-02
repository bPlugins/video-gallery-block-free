<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Group the block in its own inserter category instead of the shared "widgets" one.
add_filter( 'block_categories_all', function ( $categories ) {
	foreach ( $categories as $category ) {
		if ( isset( $category['slug'] ) && 'videoblocks' === $category['slug'] ) {
			return $categories;
		}
	}
	array_unshift( $categories, [
		'slug'  => 'videoblocks',
		'title' => __( 'Video Gallery', 'video-gallery-block' ),
		'icon'  => 'categories-icon dashicons dashicons-playlist-video',
	] );
	return $categories;
} );
