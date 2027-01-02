import { __ } from "@wordpress/i18n";
import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Welcome from "../../../../bpl-tools/Admin/Welcome";
import Demos from "../../../../bpl-tools/Admin/Demos";
import Pricing from "../../../../bpl-tools/Admin/Pricing";
import FeatureCompare from "../../../../bpl-tools/Admin/FeatureCompare";
import AiSetup from "./AiSetup";
import GoogleFontsSetting from "./GoogleFontsSetting";
import Layout from "./Layout";
import Settings from "../../../../bpl-tools/Admin/Settings";
import { demoInfo, pricingInfo, welcomeInfo } from "../utils/data";
import product from "../utils/productTexts";

// What uninstall.php really deletes
const cleanupItems = [
  __("All video galleries you made under Video Gallery", "video-gallery-block"),
  __("Plugin settings, the YouTube API key and saved feeds", "video-gallery-block"),
  __("Thumbnails the plugin saved in the Media Library, except those your posts use", "video-gallery-block"),
];

const App = (props) => {
  const { adminUrl } = props;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout {...props} />}>
          <Route
            index
            element={<Welcome {...props} {...welcomeInfo(adminUrl)} />}
          />
          <Route
            path="welcome"
            element={<Welcome {...props} {...welcomeInfo(adminUrl)} />}
          />
          <Route
            path="demos"
            element={<Demos demoInfo={demoInfo} {...props} />}
          />

          <Route path="ai" element={<AiSetup restUrl={props.restUrl} adminUrl={props.adminUrl} />} />

          <Route
            path="pricing"
            element={
              <Pricing product={product} pricingInfo={pricingInfo} options={{}} {...props} />
            }
          />

          <Route
            path="feature-comparison"
            element={<FeatureCompare product={product} plans={["free", "pro"]} {...props} />}
          />

          <Route
            path="settings"
            element={
              <Settings {...props} ajaxAction="vidgalblkSaveUninstallOption" cleanupItems={cleanupItems}>
                <GoogleFontsSetting {...props} ajaxAction="vidgalblkSaveGoogleFonts" />
              </Settings>
            }
          />
          <Route path="*" element={<Navigate to="/welcome" replace />} />
        </Route>
      </Routes>
    </Router>
  );
};
export default App;
