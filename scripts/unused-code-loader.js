// bpl-tools' SVG sanitizer has a sanitizeFile() method that fetches a file.
// Nothing in this plugin calls it, so the build leaves it out. The build stops
// if the method is not found, so a bpl-tools update cannot bring it back quietly.
const UNUSED = [
  "\t// Sanitize from a File object / URL\n\tasync sanitizeFile(file) {\n\t\tconst response = await fetch(file);\n\t\tconst svgText = await response.text();\n\n\t\treturn this.sanitize(`${svgText}`);\n\t}\n",
];

module.exports = function unusedCodeLoader(source) {
  const text = source.replace(/\r\n/g, "\n");
  return UNUSED.reduce((out, code) => {
    if (!out.includes(code)) {
      throw new Error(`unused-code-loader: code not found in ${this.resourcePath}`);
    }
    return out.split(code).join("");
  }, text);
};
