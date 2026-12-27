import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { ContactDetail } from "./pages/ContactDetail";
import { Contacts } from "./pages/Contacts";
import { Dashboard } from "./pages/Dashboard";
import { DealDetail } from "./pages/DealDetail";
import { Deals } from "./pages/Deals";
import { OrganizationDetail } from "./pages/OrganizationDetail";
import { Organizations } from "./pages/Organizations";
import { Pipeline } from "./pages/Pipeline";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="organizations" element={<Organizations />} />
        <Route path="organizations/:id" element={<OrganizationDetail />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="contacts/:id" element={<ContactDetail />} />
        <Route path="deals" element={<Deals />} />
        <Route path="deals/:id" element={<DealDetail />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="*" element={<p className="panel">There is no page at this address.</p>} />
      </Route>
    </Routes>
  );
}
