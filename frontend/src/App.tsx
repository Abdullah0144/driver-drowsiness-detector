import { Route, Routes } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Landing } from "@/pages/Landing";
import { Monitor } from "@/pages/Monitor";
import { Dashboard } from "@/pages/Dashboard";

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/monitor" element={<Monitor />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
