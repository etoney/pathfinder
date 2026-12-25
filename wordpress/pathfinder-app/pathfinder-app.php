<?php
/**
 * Plugin Name:       Pathfinder Scales & Chords
 * Description:       Pathfinder in the browser: scales, chords and charts for guitar and bass. The full-page app is at /pathfinder-app/. Put it inside a page with the [pathfinder] shortcode.
 * Version:           %%VERSION%%
 * Requires at least: 5.8
 * Requires PHP:      7.2
 * Author:            Castle Danger Music Company
 * Text Domain:       pathfinder-app
 *
 * The app folder is made from the phone app's own code (repo etoney/pathfinder, npm run wordpress).
 * Don't edit it here: the next update replaces it.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Address of the full-page app, under the site's home address. */
define( 'CDPF_PATH', 'pathfinder-app' );

/**
 * Serves the app at /pathfinder-app/ and at each of its pages (/pathfinder-app/scales and so on), so
 * reloading and sharing a page works. No rewrite rules, so nothing to flush.
 */
function cdpf_serve( $wp ) {
	$path = trim( (string) $wp->request, '/' );
	if ( CDPF_PATH !== $path && 0 !== strpos( $path, CDPF_PATH . '/' ) ) {
		return;
	}
	$html = file_get_contents( plugin_dir_path( __FILE__ ) . 'app/index.html' );
	if ( false === $html ) {
		return;
	}
	/* Never cached: after an update an old copy would ask for files that are gone. The files themselves are. */
	nocache_headers();
	status_header( 200 );
	header( 'Content-Type: text/html; charset=utf-8' );
	$base = wp_parse_url( home_url( '/' . CDPF_PATH ), PHP_URL_PATH );
	echo strtr( // phpcs:ignore WordPress.Security.EscapeOutput -- our own file; each value is escaped here.
		$html,
		array(
			'%%ASSETS%%'    => esc_url( plugins_url( 'app', __FILE__ ) ),
			'"%%BASE%%"'    => wp_json_encode( $base ),
			'"%%FILES%%"'   => wp_json_encode( plugins_url( 'app', __FILE__ ) ),
		)
	);
	exit;
}
add_action( 'parse_request', 'cdpf_serve', 0 );

/**
 * [pathfinder height="860" link="yes"]
 * The app in a frame, so the site's styles and the app's can't disturb each other. height is the most it
 * gets, in pixels; it is always a little less than the screen, so the page around it can still be scrolled.
 */
function cdpf_shortcode( $atts ) {
	static $rendered = false;
	if ( $rendered ) {
		return ''; // One app per page.
	}
	$rendered = true;

	$atts   = shortcode_atts( array( 'height' => '860', 'link' => 'yes' ), $atts, 'pathfinder' );
	$height = max( 480, absint( $atts['height'] ) );
	$url    = home_url( '/' . CDPF_PATH . '/' );

	ob_start();
	?>
<div class="cdpf">
<style>
.cdpf{width:100%;margin:0 auto}
.cdpf iframe{display:block;width:100%;height:85vh;height:85svh;max-height:<?php echo (int) $height; ?>px;border:1px solid rgba(96,165,250,.45);border-radius:14px;background:#04060e;box-shadow:0 0 24px rgba(59,130,246,.3)}
.cdpf p{margin:12px 0 0;text-align:right}
.cdpf p a{color:#7cb8ff;text-decoration:none}
.cdpf p a:hover,.cdpf p a:focus-visible{text-decoration:underline}
</style>
<iframe src="<?php echo esc_url( $url ); ?>" title="Pathfinder Scales &amp; Chords" allow="autoplay; web-share"></iframe>
	<?php if ( 'no' !== strtolower( trim( $atts['link'] ) ) ) : ?>
<p><a href="<?php echo esc_url( $url ); ?>">Open full screen →</a></p>
	<?php endif; ?>
</div>
	<?php
	return ob_get_clean();
}
add_shortcode( 'pathfinder', 'cdpf_shortcode' );
