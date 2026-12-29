// Plyr prints Vimeo caption text and track names as HTML, and both come from
// outside. The build changes these two functions so they show as plain text.
// It stops if Plyr's code no longer matches, so an update cannot undo this quietly.
const CHANGES = [
  // src/js/utils/strings.js, stripHTML()
  [
    "\telement.innerHTML = source;\n\treturn fragment.firstChild.textContent;",
    '\telement.textContent = new DOMParser().parseFromString(String(source), "text/html").body.textContent;\n\treturn element.innerHTML;',
  ],
  // src/js/captions.js, getLabel()
  [
    "return currentTrack.label;\n\t\t\tif (!is_default.empty(currentTrack.language)) return track.language.toUpperCase();",
    "return stripHTML(currentTrack.label);\n\t\t\tif (!is_default.empty(currentTrack.language)) return stripHTML(currentTrack.language.toUpperCase());",
  ],
];

module.exports = function plyrTextLoader(source) {
  return CHANGES.reduce((out, [from, to]) => {
    if (!out.includes(from)) {
      throw new Error(`plyr-text-loader: code not found in ${this.resourcePath}`);
    }
    return out.replace(from, () => to);
  }, source);
};
