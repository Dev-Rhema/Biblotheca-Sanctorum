import Menu from "./components/Menu";
import logo from "../public/logo.svg";

function App() {
  return (
    <main className="min-h-screen p-10">
      <div className="h-10 w-10 will-change-transform">
        <img src={logo} alt="Biblotheca Sanctorum" className="h-full " />
      </div>
      <Menu />
    </main>
  );
}

export default App;
