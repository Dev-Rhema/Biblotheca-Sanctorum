import Menu from "./components/Menu";
import Globe from "./components/Globe/Globe";

function App() {
  return (
    <main className="min-h-screen p-10">
      <Globe />
      <img
        src="/Logo.svg"
        alt="Biblotheca Sanctorum"
        className="h-10 will-change-transform"
      />
      <Menu />
    </main>
  );
}

export default App;
