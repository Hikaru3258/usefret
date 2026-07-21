import { useApp } from "../state/AppContext.jsx";
import RootSelector from "./RootSelector.jsx";
import KeySelector from "./KeySelector.jsx";
import ModeTabs from "./ModeTabs.jsx";
import TypeSelect from "./TypeSelect.jsx";
import ChordBuilder from "./ChordBuilder.jsx";
import BassSelector from "./BassSelector.jsx";
import NotationTabs from "./NotationTabs.jsx";
import TuningSelector from "./TuningSelector.jsx";
import SoundToggle from "./SoundToggle.jsx";
import HandedToggle from "./HandedToggle.jsx";
import PlayButton from "./PlayButton.jsx";

export default function ControlPanel() {
  const { mode } = useApp();
  return (
    <section className="panel control-panel" aria-label="コントロール">
      <RootSelector />
      <KeySelector />
      <ModeTabs />
      {mode === "custom" ? <ChordBuilder /> : <TypeSelect />}
      {mode !== "scale" && <BassSelector />}
      <NotationTabs />
      <TuningSelector />
      <SoundToggle />
      <HandedToggle />
      <PlayButton />
    </section>
  );
}
