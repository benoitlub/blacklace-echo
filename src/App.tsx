import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./styles/blacklace.css";
import "./styles/blacklace-video-fix.css";
import "./styles/feuch-modal-fix.css";
import "./styles/rotas-real-fix.css";
import Index from "./pages/Index.tsx";
import Map from "./pages/Map.tsx";
import Aloisia from "./pages/Aloisia.tsx";
import NotFound from "./pages/NotFound.tsx";
import WorldDirectory from "./pages/WorldDirectory.tsx";
import MaxLibertyVisit from "./pages/MaxLibertyVisit.tsx";
import HangingForest from "./pages/HangingForest.tsx";
import NatashaLoft from "./pages/NatashaLoft.tsx";
import RotasLivingStreet from "./pages/RotasLivingStreet.tsx";

const queryClient = new QueryClient();

function IslandEntrance() {
  useEffect(() => { window.location.replace(`${import.meta.env.BASE_URL}port/`); }, []);
  return <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#07131f", color: "#ffeccc" }}><a href={`${import.meta.env.BASE_URL}port/`}>Entrer sur Blacklace Island →</a></main>;
}

function WorldSignal() {
  const { pathname } = useLocation();
  if (["/natasha-loft", "/max-liberty", "/foret-suspendue"].includes(pathname.replace(/\/$/, ""))) return null;
  return <>
    <div className="bl-build-marker">BLACKLACE ISLAND // SHERLOCK WORLD SIGNAL</div>
    <div className="bl-build-footer">MONDE VIVANT // ÉVÉNEMENTS VÉRIFIÉS PAR SHERLOCK</div>
  </>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter basename="/blacklace-echo">
        <WorldSignal />
        <Routes>
          <Route path="/" element={<IslandEntrance />} />
          <Route path="/control" element={<Index />} />
          <Route path="/map" element={<Map />} />
          <Route path="/aloisia" element={<Aloisia />} />
          <Route path="/atlas" element={<WorldDirectory />} />
          <Route path="/max-liberty" element={<MaxLibertyVisit />} />
          <Route path="/foret-suspendue" element={<HangingForest />} />
          <Route path="/natasha-loft" element={<NatashaLoft />} />
          <Route path="/rotas-live" element={<RotasLivingStreet />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
