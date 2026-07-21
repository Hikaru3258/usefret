import { AppProvider } from "./state/AppContext.jsx";
import ControlPanel from "./components/ControlPanel.jsx";
import Fretboard from "./components/Fretboard.jsx";
import InfoBar from "./components/InfoBar.jsx";
import InversionsPanel from "./components/InversionsPanel.jsx";
import DiatonicPanel from "./components/DiatonicPanel.jsx";
import CircleOfFifths from "./components/CircleOfFifths.jsx";
import Metronome from "./components/Metronome.jsx";
import ProgressionBar from "./components/ProgressionBar.jsx";
import ScaleSuggestPanel from "./components/ScaleSuggestPanel.jsx";
import LibraryPanel from "./components/LibraryPanel.jsx";
import Tuner from "./components/Tuner.jsx";

export default function App() {
  return (
    <AppProvider>
      <div className="app">
        <header className="app-header">
          <h1 className="app-title">Usefret</h1>
          <p className="app-tagline">指板を見て、鳴らして、確かめる。</p>
        </header>
        <main style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <ControlPanel />
          <Fretboard />
          <InfoBar />
          <InversionsPanel />
          <ProgressionBar />
          <div className="tool-grid">
            <DiatonicPanel />
            <ScaleSuggestPanel />
            <Metronome />
            <CircleOfFifths />
            <Tuner />
            <LibraryPanel />
          </div>
        </main>
      </div>
    </AppProvider>
  );
}
