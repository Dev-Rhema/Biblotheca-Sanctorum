import Header from "./components/Header";
import Menu from "./components/Menu";
import Globe from "./components/Globe/Globe";

function App() {
  return (
    <main className="min-h-screen p-10">
      <Globe />
      <Header />
      <Menu />
    </main>
  );
}

export default App;
