import Header from "./components/Header";
import Menu from "./components/Menu";
import Globe from "./components/Globe/Globe";

function App() {
  return (
    <main className="min-h-screen p-10 max-md:p-6 md:max-xl:p-8">
      <Globe />
      <Header />
      <Menu />
    </main>
  );
}

export default App;
