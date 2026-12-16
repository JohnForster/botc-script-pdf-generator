import "botc-character-sheet/style.css";
import { EditMode } from "./components/EditMode";
import { ViewMode } from "./components/ViewMode";
import { getViewModeId } from "./utils/viewMode";
// After the components, so its rules still win over their stylesheets
import "./app.css";

export function App() {
  const viewModeId = getViewModeId();
  return viewModeId ? <ViewMode scriptId={viewModeId} /> : <EditMode />;
}
