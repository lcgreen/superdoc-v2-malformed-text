import { SuperDoc } from "superdoc";
import "superdoc/style.layered.css";

// Only the vendor stylesheet is loaded — no consumer CSS is involved.
const params = new URLSearchParams(location.search);
const blob = await fetch("./deleted-paragraph-marks.docx").then((r) => r.blob());

window.__ready = false;
new SuperDoc({
  selector: document.getElementById("host"),
  document: blob,
  documentMode: params.get("mode") || "viewing",
  role: "editor",
  telemetry: { enabled: false },
  modules: {
    comments: false,
    trackChanges: { visible: true, mode: "review" },
    surfaces: { findReplace: false },
    toolbar: { selector: "#toolbar", excludeItems: [], responsiveToContainer: false },
  },
  onReady: () => {
    window.__ready = true;
  },
  onException: (p) => console.error("exception", p),
  onContentError: (p) => console.error("contentError", p),
});
