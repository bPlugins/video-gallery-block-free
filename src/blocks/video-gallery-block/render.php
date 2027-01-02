<?php
/**
 * Server-side render for the Video Gallery block.
 *
 * The gallery is rendered here in full -- thumbnails, links, captions and the
 * filter bar -- and the block's script then replaces it with the interactive
 * version. This used to output nothing but an empty `<div>` carrying the
 * attributes, which meant nobody and nothing saw the gallery until the
 * JavaScript had run: not search engines, not a visitor on a slow connection
 * watching a blank space, and not anyone whose browser never got the script.
 *
 * What the markup below gives up on without JavaScript is the lightbox and the
 * filter buttons. The links still go to the videos, so the page still works.
 *
 * @package video-gallery-block
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$vidgalblk_id     = wp_unique_id( 'vidgalblkVideoGallery-' );
$vidgalblk_videos = isset( $attributes['videos'] ) && is_array( $attributes['videos'] ) ? $attributes['videos'] : array();

/*
 * Shorts, included, excluded, or kept as the only videos -- the owner's
 * choice, applied once, here, rather than as something a visitor's browser
 * would otherwise have to filter out itself. `$attributes['videos']` is
 * overwritten with the result so that the JSON a visitor's browser hydrates
 * from, and the video-schema markup fired below, both agree with what the
 * markup below actually shows -- none of the three ever disagree about which
 * videos this gallery contains.
 */
/*
 * A gallery fed from a YouTube channel or playlist shows that feed instead of
 * its own list -- which is left untouched, so switching back restores it.
 * Albums are hand-assigned, so a feed has none and the filter bar goes too.
 * The Shorts setting is already applied by the feed itself (it picks YouTube's
 * long-videos-only or Shorts-only list), because feed links never say
 * `/shorts/` and the link-based filter below would misread every one of them.
 */
$vidgalblk_feed_videos = vidgalblk_feed_videos_for_block( $attributes );

if ( null !== $vidgalblk_feed_videos ) {
	$vidgalblk_videos     = $vidgalblk_feed_videos;
	$attributes['albums'] = array();
} else {
	$vidgalblk_videos = vidgalblk_apply_shorts_filter(
		$vidgalblk_videos,
		$attributes['options']['shortsFilter'] ?? 'all'
	);
	$vidgalblk_videos = vidgalblk_upload_dates_for_videos( $vidgalblk_videos, ! empty( $attributes['options']['showUploadTime'] ) );
}
$vidgalblk_videos     = vidgalblk_apply_sort_order(
	$vidgalblk_videos,
	$attributes['options']['sortOrder'] ?? 'manual'
);
$vidgalblk_videos     = vidgalblk_clean_videos( $vidgalblk_videos );
$attributes['videos'] = $vidgalblk_videos;

$vidgalblk_albums     = isset( $attributes['albums'] ) && is_array( $attributes['albums'] ) ? array_values( array_filter( $attributes['albums'], 'is_scalar' ) ) : array();
$attributes['albums'] = $vidgalblk_albums;

$vidgalblk_filter = isset( $attributes['filter'] ) && is_array( $attributes['filter'] ) ? $attributes['filter'] : array();
if ( isset( $vidgalblk_filter['commonLabel'] ) && ! is_scalar( $vidgalblk_filter['commonLabel'] ) ) {
	unset( $vidgalblk_filter['commonLabel'], $attributes['filter']['commonLabel'] );
}
$vidgalblk_show_caption   = ! empty( $attributes['options']['showCaptionOnThumbnail'] );
$vidgalblk_show_channel   = ! empty( $attributes['options']['showChannel'] );
$vidgalblk_show_time      = ! empty( $attributes['options']['showUploadTime'] );
$vidgalblk_show_play_icon = false !== ( $attributes['options']['showPlayIcon'] ?? true );

// The filter bar is worth showing only when there is something to filter by.
$vidgalblk_show_filter = ( ! isset( $vidgalblk_filter['show'] ) || false !== $vidgalblk_filter['show'] )
	&& array_filter( $vidgalblk_albums, function ( $album ) { return '' !== trim( (string) $album ); } )
	&& ! empty( $vidgalblk_filter['commonLabel'] );

/*
 * Thumbnails resolved here and handed to the script, index-aligned with
 * `videos`. This is how a Vimeo poster reaches the browser without every
 * visitor's browser having to ask Vimeo for it.
 */
$vidgalblk_thumbs = array();

// One read for the saved-picture options of the whole list instead of one per video.
if ( function_exists( 'wp_prime_option_caches' ) ) {
	$vidgalblk_names = array();
	foreach ( $vidgalblk_videos as $vidgalblk_video ) {
		$vidgalblk_yt = is_array( $vidgalblk_video ) ? vidgalblk_youtube_id( (string) ( $vidgalblk_video['video'] ?? '' ) ) : '';
		foreach ( $vidgalblk_yt ? array( 'maxresdefault', 'sddefault', 'hqdefault' ) : array() as $vidgalblk_size ) {
			$vidgalblk_names[] = 'vidgalblk_cthumb_yt_' . $vidgalblk_size . '_' . $vidgalblk_yt;
		}
	}
	if ( $vidgalblk_names ) {
		wp_prime_option_caches( $vidgalblk_names );
	}
}

foreach ( $vidgalblk_videos as $vidgalblk_video ) {
	$vidgalblk_thumbs[] = vidgalblk_thumbnail_url( is_array( $vidgalblk_video ) ? $vidgalblk_video : array() );
}

/*
 * Size information for the cached thumbnails: their real width/height and, where
 * a smaller copy exists, a `srcset`. Index-aligned with `thumbs`; null for a poster
 * the owner chose or a picture still on YouTube/Vimeo, which render as before.
 */
$vidgalblk_thumb_sets  = array_map( 'vidgalblk_thumbnail_set', $vidgalblk_thumbs );
$vidgalblk_thumb_sizes = vidgalblk_thumbnail_sizes( $attributes );

/*
 * Everything goes through `get_block_wrapper_attributes()` rather than being
 * written out alongside it, so that the layout properties merge with whatever
 * `style` the block supports contribute instead of silently colliding with it.
 * It escapes every value it is given.
 */
$vidgalblk_wrapper_attrs = array(
	'id'              => $vidgalblk_id,
	'style'           => vidgalblk_layout_vars( $attributes ),
	'data-attributes' => vidgalblk_data_json( $attributes ),
	'data-thumbs'     => vidgalblk_data_json( $vidgalblk_thumbs ),
);

// Handed to the script too: it redraws the tiles, and must keep the same
// picture the server chose instead of fetching the full-size one again.
if ( array_filter( $vidgalblk_thumb_sets ) ) {
	$vidgalblk_wrapper_attrs['data-thumb-sets'] = vidgalblk_data_json(
		array(
			'sizes' => $vidgalblk_thumb_sizes,
			'sets'  => $vidgalblk_thumb_sets,
		)
	);
}

$vidgalblk_wrapper = get_block_wrapper_attributes( $vidgalblk_wrapper_attrs );

/**
 * Fires before a gallery's markup is printed.
 *
 * @param array  $attributes Block attributes.
 * @param string $id         Unique wrapper element id.
 */
do_action( 'vidgalblk_before_block', $attributes, $vidgalblk_id );

// Hover effect: the same classes as animationClasses() in utils/animation.js.
$vidgalblk_root_classes = array( 'vidgalblkVideoGallery' );
$vidgalblk_animation    = isset( $attributes['animation'] ) && is_array( $attributes['animation'] ) ? $attributes['animation'] : array();
if ( 'zoom' === ( $vidgalblk_animation['hover'] ?? '' ) ) {
	$vidgalblk_root_classes[] = 'vgbHover-zoom';
	if ( in_array( $vidgalblk_animation['speed'] ?? '', array( 'slow', 'fast' ), true ) ) {
		$vidgalblk_root_classes[] = 'vgbAnimSpeed-' . $vidgalblk_animation['speed'];
	}
}
?>
<div <?php echo $vidgalblk_wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped by get_block_wrapper_attributes(). ?>><div class="<?php echo esc_attr( implode( ' ', $vidgalblk_root_classes ) ); ?>">
	<?php if ( $vidgalblk_show_filter ) : ?>
		<div id="<?php echo esc_attr( $vidgalblk_id ); ?>-filter" class="filter" role="group">
			<button type="button" class="current" data-filter="*" aria-pressed="true"><?php $vidgalblk_common = vidgalblk_no_shortcode( $vidgalblk_filter['commonLabel'] ); echo esc_html( 'All Videos' === $vidgalblk_common ? __( 'All Videos', 'video-gallery-block' ) : $vidgalblk_common ); ?></button>
			<?php foreach ( array_unique( $vidgalblk_albums ) as $vidgalblk_album ) : ?>
				<?php if ( '' === trim( (string) $vidgalblk_album ) ) { continue; } ?>
				<button type="button" data-filter="<?php echo esc_attr( vidgalblk_album_class( $vidgalblk_albums, $vidgalblk_album ) ); ?>" aria-pressed="false"><?php echo esc_html( vidgalblk_no_shortcode( $vidgalblk_album ) ); ?></button>
			<?php endforeach; ?>
		</div>
	<?php endif; ?>

	<div id="<?php echo esc_attr( $vidgalblk_id ); ?>-gallery" class="videoGallery">
		<?php
		foreach ( $vidgalblk_videos as $vidgalblk_index => $vidgalblk_video ) :
			if ( ! is_array( $vidgalblk_video ) ) {
				continue;
			}

			$vidgalblk_src     = ! empty( $vidgalblk_video['video'] ) ? $vidgalblk_video['video'] : ( $vidgalblk_video['poster'] ?? '' );
			$vidgalblk_thumb   = $vidgalblk_thumbs[ $vidgalblk_index ];
			$vidgalblk_caption = isset( $vidgalblk_video['caption'] ) ? vidgalblk_no_shortcode( $vidgalblk_video['caption'] ) : '';
			$vidgalblk_alt     = trim( wp_strip_all_tags( $vidgalblk_caption ) );
			$vidgalblk_label   = '' !== $vidgalblk_alt
				? $vidgalblk_alt
				/* translators: %d: video number within the gallery. */
				: sprintf( __( 'Play video %d', 'video-gallery-block' ), (int) $vidgalblk_index + 1 );

			if ( '' === $vidgalblk_src ) {
				continue;
			}

			?>
			<a
				class="galleryItem <?php echo esc_attr( vidgalblk_album_classes( $vidgalblk_albums, $vidgalblk_video['albs'] ?? array() ) ); ?>"
				href="<?php echo esc_url( $vidgalblk_src ); ?>"
				aria-label="<?php echo esc_attr( $vidgalblk_label ); ?>"
			>
				<?php if ( $vidgalblk_thumb ) : ?>
					<figure class="galleryFigure">
						<?php $vidgalblk_set = $vidgalblk_thumb_sets[ $vidgalblk_index ] ?? null; ?>
						<img src="<?php echo esc_attr( vidgalblk_image_url( $vidgalblk_thumb ) ); ?>" alt="<?php echo esc_attr( $vidgalblk_alt ); ?>" loading="lazy" decoding="async"<?php if ( $vidgalblk_set ) : ?> width="<?php echo (int) $vidgalblk_set['width']; ?>" height="<?php echo (int) $vidgalblk_set['height']; ?>"<?php if ( '' !== $vidgalblk_set['srcset'] ) : ?> srcset="<?php echo esc_attr( $vidgalblk_set['srcset'] ); ?>" sizes="<?php echo esc_attr( $vidgalblk_thumb_sizes ); ?>" data-vgb-thumb<?php endif; ?><?php endif; ?> />
					</figure>
				<?php endif; ?>

				<?php
				// "Show channel name": the channel under the title. A tile
				// without one keeps the caption it always had.
				$vidgalblk_channel = vidgalblk_item_details( $vidgalblk_video, $vidgalblk_show_channel, $vidgalblk_show_time );
				if ( '' !== $vidgalblk_channel ) :
					?>
					<div class="galleryItemCaption"><?php if ( $vidgalblk_show_caption && '' !== $vidgalblk_caption ) : ?><span class="galleryItemCaption__text"><?php echo vidgalblk_no_shortcode( wp_kses( $vidgalblk_caption, vidgalblk_caption_tags() ) ); ?></span><?php endif; ?><span class="vgbItemDetails"><?php echo vidgalblk_no_shortcode( wp_kses( $vidgalblk_channel, vidgalblk_details_tags() ) ); ?></span></div>
				<?php elseif ( $vidgalblk_show_caption && '' !== $vidgalblk_caption ) : ?>
					<div class="galleryItemCaption"><?php echo vidgalblk_no_shortcode( wp_kses( $vidgalblk_caption, vidgalblk_caption_tags() ) ); ?></div>
				<?php endif; ?>

				<?php if ( $vidgalblk_show_play_icon ) : ?>
					<span class="playIcon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></span>
				<?php endif; ?>
			</a>
		<?php endforeach; ?>
	</div>
</div></div>
<?php
/** This document's counterpart -- see `vidgalblk_before_block` above. */
do_action( 'vidgalblk_after_block', $attributes, $vidgalblk_id );
