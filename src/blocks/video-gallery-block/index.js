import { registerBlockType, updateCategory } from "@wordpress/blocks";
// Shared inspector styles (tabs, panels, controls). Direct component imports skip the barrel that loads them.
import "../../../../bpl-tools/Components/style.scss";
import "./editor.scss";
import metadata from "./block.json";
import Edit from "./Components/Backend/Edit";
import { videoGalleryIcon } from "../../Components/Common/utils/icons";

// The inserter category shows the same blue logo as the block.
updateCategory("videoblocks", { icon: videoGalleryIcon });

registerBlockType(metadata, {
  icon: videoGalleryIcon,
  // Build in Functions
  edit: Edit,
  save: () => null,
});
