<?php
namespace VIDGALBLK;

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class Pricing {
    const PARENT_SLUG = 'edit.php?post_type=video-gallery-block';
    const PRICING_URL = 'edit.php?post_type=video-gallery-block&page=vgb-help-demo#/pricing';

    function __construct() {
        add_action( 'admin_menu', [ $this, 'addMenu' ], 20 );
    }

    function addMenu() {
        // No callback: WordPress then uses the slug itself as the link.
        // Inline color, so no menu CSS is printed on other admin pages.
        add_submenu_page(
            self::PARENT_SLUG,
            __( 'Upgrade', 'video-gallery-block' ),
            '<span style="color:greenyellow;">' . esc_html__( 'Upgrade', 'video-gallery-block' ) . '</span>',
            'manage_options',
            self::PRICING_URL
        );
    }
}
