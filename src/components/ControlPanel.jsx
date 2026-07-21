import RootSelector from "./RootSelector.jsx";
import ModeTabs from "./ModeTabs.jsx";
import TypeSelect from "./TypeSelect.jsx";
import NotationTabs from "./NotationTabs.jsx";
import PlayButton from "./PlayButton.jsx";

export default function ControlPanel() {
  return (
    <section className="panel control-panel" aria-label="コントロール">
      <RootSelector />
      <ModeTabs />
      <TypeSelect />
      <NotationTabs />
      <PlayButton />
    </section>
  );
}
