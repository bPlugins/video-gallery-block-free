<?php
namespace VIDGALBLK;

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class ShortCode {
    function __construct() {
        add_shortcode('vidgalblk_video_gallery', [$this, 'vidgalblk_shortcode']);
        // Old name, kept so galleries already placed with it keep working.
        // The name is generic, so another plugin that uses it keeps it. Added late on init for that.
        add_action('init', function () {
            if (!shortcode_exists('video_gallery')) {
                add_shortcode('video_gallery', [$this, 'vidgalblk_shortcode']);
            }
        }, 99);
    }
    function vidgalblk_shortcode($atts, $content = null, $tag = 'vidgalblk_video_gallery'){
        $atts = shortcode_atts( array(
            'id' => 0,
        ), $atts, $tag );

        $post_id = absint( $atts['id'] );
        if ( ! $post_id ) {
            return '';
        }

        $post = get_post( $post_id );
        if ( !$post || $post->post_type !== 'video-gallery-block' ) {
            return '';
        }

        if ( post_password_required( $post ) ) {
            return get_the_password_form( $post );
        }

        switch ( $post->post_status ) {
            case 'publish':
                return $this->displayContent( $post );
                
            case 'private':
                if (current_user_can('read_private_posts')) {
                    return $this->displayContent( $post );
                }
                return '';
                
            case 'draft':
            case 'pending':
            case 'future':
                if ( current_user_can( 'edit_post', $post_id ) ) {
                    return $this->displayContent( $post );
                }
                return '';
                
            default:
                return '';
        }
    }
    function displayContent( $post ){
        $gallery = $this->findGallery( parse_blocks( $post->post_content ) );

        return $gallery ? render_block( $gallery ) : '';
    }

    // The first gallery in the post, also after another block or inside a group.
    function findGallery( $blocks ){
        foreach ( $blocks as $block ) {
            $found = 'vgb/video-gallery' === $block['blockName'] ? $block : $this->findGallery( $block['innerBlocks'] );
            if ( $found ) {
                return $found;
            }
        }
        return null;
    }
}
