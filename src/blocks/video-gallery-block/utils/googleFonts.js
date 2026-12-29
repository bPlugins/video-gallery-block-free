import { setGoogleFonts } from "../../../../../bpl-tools/utils/googleFonts";

// Google Fonts load only after the site owner turns them on in the dashboard.
// bpl-tools keeps them off until told, so pass the setting on before any
// typography CSS or Typography control renders. Administrators also get the
// Settings page link for the "Google Fonts are off" note.
export const syncGoogleFonts = () => {
  const on = true === window.vidgalblkGoogleFonts;
  setGoogleFonts({ enabled: on, settingsUrl: window.vidgalblkGoogleFontsUrl || "" });
  return on;
};
