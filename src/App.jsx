import { useState } from "react";
import Header from "./components/Header";
import Menu from "./components/Menu";
import List from "./components/List";
import Spotlight from "./components/Spotlight";
import Gallery from "./components/Gallery";
import Globe from "./components/Globe/Globe";

function App() {
  const [view, setView] = useState(0);

  return (
    <main className="min-h-screen p-10 max-md:p-6 md:max-xl:p-8">
      <div className={view === 0 ? "" : "hidden"}>
        <Globe paused={view !== 0} />
      </div>
      {view === 1 && (
        <>
          <Gallery />
          <Spotlight />
        </>
      )}
      {view === 2 && <List />}
      <Header />
      <Menu active={view} onChange={setView} />
    </main>
  );
}

export default App;
