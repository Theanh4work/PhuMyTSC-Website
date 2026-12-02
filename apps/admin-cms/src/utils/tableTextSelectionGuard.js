const TABLE_ROW_SELECTOR = ".ant-table-tbody > tr, .table tbody > tr";
const INTERACTIVE_TARGET_SELECTOR = [
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "[role='button']",
  ".ant-select",
  ".ant-checkbox-wrapper",
  ".ant-radio-wrapper",
  ".ant-switch",
  ".ant-dropdown",
  ".ant-popover",
].join(",");

const nodeToElement = (node) => {
  if (!node) return null;
  return node.nodeType === 1 ? node : node.parentElement;
};

const preventRowActionForSelectedText = (event, doc) => {
  const target = nodeToElement(event.target);
  const row = target?.closest(TABLE_ROW_SELECTOR);
  if (!row || target.closest(INTERACTIVE_TARGET_SELECTOR)) return;

  const selection = doc.getSelection?.();
  if (!selection || selection.isCollapsed || selection.toString().length === 0) return;

  const anchor = nodeToElement(selection.anchorNode);
  const focus = nodeToElement(selection.focusNode);
  if (!row.contains(anchor) && !row.contains(focus)) return;

  // Keep the native text selection and copy behavior; only stop the row action.
  event.stopPropagation();
};

export const installTableTextSelectionGuard = (doc = document) => {
  const guard = (event) => preventRowActionForSelectedText(event, doc);

  doc.addEventListener("click", guard, true);
  doc.addEventListener("dblclick", guard, true);

  return () => {
    doc.removeEventListener("click", guard, true);
    doc.removeEventListener("dblclick", guard, true);
  };
};
