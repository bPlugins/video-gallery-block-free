<?php

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class VIDGALBLK_REST_Handler {

	public function __construct() {
		add_action( 'wp_ajax_vidgalblkSaveUninstallOption', array( $this, 'handle_uninstall_option' ) );
		add_action( 'wp_ajax_vidgalblkSaveGoogleFonts', array( $this, 'handle_google_fonts' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'google_fonts_front_flag' ) );
		add_action( 'admin_head', array( $this, 'google_fonts_flag' ), 1 );
	}

	/**
	 * Google Fonts stay off until the site owner turns them on in the dashboard Settings page.
	 */
	public function handle_google_fonts() {
		$nonce = isset( $_POST['nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['nonce'] ) ) : '';
		if ( ! wp_verify_nonce( $nonce, 'vidgalblk_google_fonts' ) ) {
			wp_send_json_error( array( 'message' => __( 'Invalid security token.', 'video-gallery-block' ) ), 403 );
		}

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'You do not have permission to perform this action.', 'video-gallery-block' ) ), 403 );
		}

		$enabled = isset( $_POST['enabled'] ) && 'true' === sanitize_text_field( wp_unslash( $_POST['enabled'] ) );
		update_option( 'vidgalblk_google_fonts', $enabled );

		wp_send_json_success( array( 'enabled' => $enabled ) );
	}

	/**
	 * Tells the gallery script on the page that Google Fonts may be loaded. It rides on that
	 * script, so only pages with a gallery get it.
	 */
	public function google_fonts_front_flag() {
		if ( get_option( 'vidgalblk_google_fonts', false ) ) {
			wp_add_inline_script( 'vgb-video-gallery-view-script', 'window.vidgalblkGoogleFonts=true;', 'before' );
		}
	}

	/**
	 * Tells the block editor the same. While Google Fonts are off, administrators get the
	 * Settings page link for the typography note.
	 */
	public function google_fonts_flag() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || ! $screen->is_block_editor() ) {
			return;
		}

		if ( get_option( 'vidgalblk_google_fonts', false ) ) {
			wp_print_inline_script_tag( 'window.vidgalblkGoogleFonts=true;' );
		} elseif ( current_user_can( 'manage_options' ) ) {
			wp_print_inline_script_tag( 'window.vidgalblkGoogleFontsUrl=' . wp_json_encode( admin_url( 'edit.php?post_type=video-gallery-block&page=vgb-help-demo#/settings' ) ) . ';' );
		}
	}

	/**
	 * Handle AJAX for saving uninstall data deletion preference.
	 */
	public function handle_uninstall_option() {
		$nonce = isset( $_POST['nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['nonce'] ) ) : null;
		if ( ! wp_verify_nonce( $nonce, 'vidgalblk_activation_nonce' ) ) {
			wp_send_json_error( array( 'message' => __( 'Invalid security token.', 'video-gallery-block' ) ) );
		}

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'You do not have permission to perform this action.', 'video-gallery-block' ) ) );
		}

		// Support both string 'true' and actual boolean/numeric values
		$raw_enabled = isset( $_POST['enabled'] ) ? sanitize_text_field( wp_unslash( $_POST['enabled'] ) ) : '';
		$enabled = ( 'true' === $raw_enabled || '1' === $raw_enabled );
		update_option( 'vidgalblk_delete_data_on_uninstall', $enabled );

		wp_send_json_success( array(
			'enabled' => $enabled,
			'message' => __( 'Setting saved successfully.', 'video-gallery-block' ),
		) );
	}
}

new VIDGALBLK_REST_Handler();
