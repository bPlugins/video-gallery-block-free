<?php
namespace VIDGALBLK;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* The galleries over REST, for users who can edit posts. Core's own checks still apply after this one. */
class GalleriesRestController extends \WP_REST_Posts_Controller {

	private function may_read() {
		if ( current_user_can( 'edit_posts' ) ) {
			return true;
		}
		return new \WP_Error(
			'rest_forbidden',
			__( 'Sorry, you are not allowed to see video galleries.', 'video-gallery-block' ),
			array( 'status' => rest_authorization_required_code() )
		);
	}

	public function get_items_permissions_check( $request ) {
		$allowed = $this->may_read();
		return true === $allowed ? parent::get_items_permissions_check( $request ) : $allowed;
	}

	public function get_item_permissions_check( $request ) {
		$allowed = $this->may_read();
		return true === $allowed ? parent::get_item_permissions_check( $request ) : $allowed;
	}
}
