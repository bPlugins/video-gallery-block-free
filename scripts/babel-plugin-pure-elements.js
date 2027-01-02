// JSX becomes createElement() calls, which WordPress's babel preset does not
// mark as pure. Marking them lets the minifier drop elements nothing uses,
// such as unused icons from bpl-tools.
module.exports = ({ types: t }) => ({
  name: "pure-elements",
  visitor: {
    CallExpression(path) {
      const { callee } = path.node;
      if (!t.isIdentifier(callee, { name: "createElement" })) return;
      if (path.node.leadingComments?.some((c) => c.value === "#__PURE__")) return;
      t.addComment(path.node, "leading", "#__PURE__");
    },
  },
});
