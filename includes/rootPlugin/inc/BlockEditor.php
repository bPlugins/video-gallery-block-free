<?php

namespace VIDGALBLK;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( __NAMESPACE__ . '\BlockEditor' ) ) {

class BlockEditor {

	/**
	 * The post type this is about.
	 */
	const POST_TYPE = 'video-gallery-block';

	/**
	 * Last word, deliberately. See the note at the top.
	 */
	const PRIORITY = 9999;

	public function __construct() {
		add_filter( 'use_block_editor_for_post_type', [ $this, 'for_post_type' ], self::PRIORITY, 2 );
		add_filter( 'use_block_editor_for_post', [ $this, 'for_post' ], self::PRIORITY, 2 );

		// The Gutenberg feature plugin's own older filter, for a site running it.
		add_filter( 'gutenberg_can_edit_post_type', [ $this, 'for_post_type' ], self::PRIORITY, 2 );

		add_filter( 'classic_editor_enabled_editors_for_post_type', [ $this, 'classic_editor_choice' ], self::PRIORITY, 2 );

		add_action( 'admin_notices', [ $this, 'stranded_notice' ] );
	}

	private function enabled() {
		return (bool) apply_filters( 'vidgalblk_force_block_editor', true );
	}

	public function for_post_type( $use, $post_type ) {
		if ( self::POST_TYPE !== $post_type || ! $this->enabled() ) {
			return $use;
		}

		return true;
	}

	public function for_post( $use, $post ) {
		if ( empty( $post->post_type ) || self::POST_TYPE !== $post->post_type || ! $this->enabled() ) {
			return $use;
		}

		return true;
	}


	public function classic_editor_choice( $editors, $post_type ) {
		if ( self::POST_TYPE !== $post_type || ! $this->enabled() ) {
			return $editors;
		}

		return [
			'classic_editor' => false,
			'block_editor'   => true,
		];
	}

	public function stranded_notice() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		if ( ! $screen || 'post' !== $screen->base || self::POST_TYPE !== $screen->post_type ) {
			return;
		}

		// `is_block_editor` is set by core once the screen has decided. On the
		// block editor there is nothing to warn about.
		if ( ! empty( $screen->is_block_editor ) ) {
			return;
		}

		$message = __( 'Video Gallery needs the WordPress block editor, and something on this site has switched it off for this screen — usually the Classic Editor plugin, a "Disable Gutenberg" plugin, or a theme option. The empty box below is the classic editor; the gallery builder cannot load into it. Switch the block editor back on for this site, or ask your developer to, and this screen will work.', 'video-gallery-block' );

		printf(
			'<div class="notice notice-error"><p><strong>%s</strong></p><p>%s</p></div>',
			esc_html__( 'The gallery builder cannot load.', 'video-gallery-block' ),
			esc_html( $message )
		);
	}
}
}
