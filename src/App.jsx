import Header from "./components/Header";
import Menu from "./components/Menu";
import Globe from "./components/Globe/Globe";
import Constellations from "./components/Constellations";

function App() {
  return (
    <main className="min-h-screen p-10">
      <Globe />
      <Constellations />
      <Header />
      <Menu />
    </main>
  );
}

export default App;
