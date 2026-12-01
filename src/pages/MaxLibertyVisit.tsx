import { useLocation, useNavigate } from "react-router-dom";
import MaxLiberty from "@/components/world/MaxLiberty";

export default function MaxLibertyVisit() {
  const navigate = useNavigate();
  const fromLoft = useLocation().state?.from === "loft";
  return <MaxLiberty
    backLabel={fromLoft ? "Loft de Natasha" : "Atlas"}
    onBack={() => navigate(fromLoft ? "/natasha-loft" : "/atlas")}
  />;
}
