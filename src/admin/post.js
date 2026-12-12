import { __ } from '@wordpress/i18n';
import './post.scss';

// Click a shortcode in the gallery list to copy it.
document.addEventListener('click', (e) => {
	const input = e.target.closest?.('.bPlAdminShortcode input');
	if (!input) {
		return;
	}
	const tooltip = input.parentElement.querySelector('.tooltip');

	input.select();
	input.setSelectionRange(0, input.value.length);
	if (navigator.clipboard?.writeText) {
		navigator.clipboard.writeText(input.value).catch(() => document.execCommand('copy'));
	} else {
		document.execCommand('copy');
	}

	if (tooltip) {
		tooltip.textContent = __('Copied Successfully!', 'video-gallery-block');
		setTimeout(() => {
			tooltip.textContent = __('Copy To Clipboard', 'video-gallery-block');
		}, 1500);
	}
});
