<?php
namespace VIDGALBLK;

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

class AdminMenu  {
    function __construct() {
        add_action('admin_menu', [$this, 'adminMenu']);
        add_filter('plugin_action_links_' . plugin_basename(VIDGALBLK_DIR_PATH . 'index.php'), [$this, 'actionLinks']);
        add_action('admin_head', [$this, 'highlightHelpDemoMenu']);
    }

    function highlightHelpDemoMenu() { ?>
        <style>
            #adminmenu a[href$="page=vgb-help-demo"],
            #adminmenu a[href$="page=vgb-help-demo"] *,
            #adminmenu a[href$="page=vgb-help-demo"]:hover,
            #adminmenu a[href$="page=vgb-help-demo"]:hover *,
            #adminmenu a[href$="page=vgb-help-demo"]:focus,
            #adminmenu a[href$="page=vgb-help-demo"]:focus *,
            #adminmenu li.current a[href$="page=vgb-help-demo"],
            #adminmenu li.current a[href$="page=vgb-help-demo"] * {
                color: #f18500 !important;
            }
        </style>
    <?php }

    function actionLinks($links){
        $links[] = '<a href="' . esc_url(admin_url('edit.php?post_type=video-gallery-block&page=vgb-help-demo')) . '" target="_blank" rel="noopener" style="font-weight:700;color:#f18500;">' . esc_html__('Dashboard!', 'video-gallery-block') . '</a>';

        return $links;
    }

    function adminMenu(){
        add_submenu_page(
            'edit.php?post_type=video-gallery-block',
            __('Help - bPlugins', 'video-gallery-block'),
            __('Help & Demos', 'video-gallery-block'),
            'manage_options',
            'vgb-help-demo',
            [$this, 'renderDashboardPage']
        );
    }

    function renderDashboardPage(){
        ?>
            <div
                id='vidgalblkDashboard'
                data-info='<?php echo esc_attr( wp_json_encode( [
                    'version' => VIDGALBLK_PLUGIN_VERSION,
                    'adminUrl' => admin_url(),
                    'restUrl' => esc_url_raw( rest_url() ),
                    'nonce' => wp_create_nonce('vidgalblk_activation_nonce'),
                    'uninstallNonce' => wp_create_nonce('vidgalblk_activation_nonce'),
                    'deleteDataOnUninstall' => get_option('vidgalblk_delete_data_on_uninstall', false),
                    'googleFonts' => (bool) get_option('vidgalblk_google_fonts', false),
                    'googleFontsNonce' => wp_create_nonce('vidgalblk_google_fonts'),
                    'logo' => VIDGALBLK_DIR_URL . 'public/icon.svg',
                ] ) ); ?>'
            ></div>
        <?php
    }
}
