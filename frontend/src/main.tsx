// punto de entrada del front, como el index.ts del back
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConfigProvider } from "antd";
// textos de antd en español (paginacion, botones de las tablas, etc)
import esES from "antd/locale/es_ES";
// los calendarios (DatePicker) usan dayjs: lo pongo en español para los nombres de meses y dias
import dayjs from "dayjs";
import "dayjs/locale/es";
import App from "./App";
import { AuthProvider } from "./context/AuthProvider";
import { tema } from "./configs/tema";
import "./index.css";

dayjs.locale("es");

// busca el <div id="root"> del index.html y ahi adentro dibuja toda la app
// el ! le dice a TS "confia, ese div existe" (sabemos q esta en el index.html)
createRoot(document.getElementById("root")!).render(
  // StrictMode solo sirve en desarrollo, avisa de errores comunes
  <StrictMode>
    {/* ConfigProvider configura antd para toda la app: idioma y tema (colores de Fundación SI en configs/tema.ts) */}
    <ConfigProvider locale={esES} theme={tema}>
      {/* BrowserRouter habilita las rutas, todo lo q este adentro puede usar Routes, useNavigate, etc */}
      <BrowserRouter>
        {/* AuthProvider comparte quien esta logueado con toda la app. va ADENTRO del router xq usa useNavigate */}
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ConfigProvider>
  </StrictMode>,
);
