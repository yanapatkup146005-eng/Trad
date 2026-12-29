
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Trades from "./pages/Trades";
import Settings from "./pages/Settings";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/dashboard" element={<Dashboard />} />

      <Route path="/trades" element={<Trades />} />

      {/* เมนูอื่น ๆ จะเพิ่ม Component ในขั้นตอนถัดไป */}
      <Route path="/trades" element={<div>My Trades</div>} />
      <Route path="/analytics" element={<div>Analytics</div>} />
      <Route path="/calendar" element={<div>Trading Calendar</div>} />
      <Route path="/notes" element={<div>Notes</div>} />
      <Route path="/settings" element={<Settings />} />

      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/shop" element={<Navigate to="/dashboard" replace />} />

      {/* URL ที่ไม่ตรงกับหน้าใด ให้กลับ Dashboard */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
