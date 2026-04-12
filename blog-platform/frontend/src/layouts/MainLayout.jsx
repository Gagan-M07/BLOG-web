import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import Footer from "../components/Footer/Footer";

function MainLayout({ children }) {
  const location = useLocation();
  const immersiveRoutes = new Set(["/", "/home", "/about", "/contact"]);
  const isImmersiveRoute = immersiveRoutes.has(location.pathname);

  return (
    <>
      <Navbar />
      <main
        key={location.pathname}
        style={{
          width: "100%",
          maxWidth: isImmersiveRoute ? "100%" : "1200px",
          margin: "0 auto",
          padding: isImmersiveRoute ? "0" : "clamp(1.2rem, 2vw, 2rem) clamp(1rem, 2.5vw, 1.6rem)",
          animation: "fadeInMain 280ms ease-out",
        }}
      >
        {children}
      </main>
      <Footer />
    </>
  );
}

export default MainLayout;
