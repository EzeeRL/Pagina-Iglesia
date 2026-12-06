import React from "react";
// import Nav from "./components/nav.jsx";
import "./App.css";
import Navbar from "./components/nav.jsx";

import { Routes, Route } from "react-router-dom";

// CALVE API: AIzaSyAK6-kZIK18LUT0EerYfx2xfVCK23jNWdE

// RUTAS

import Home from "./components/home.jsx";
// import Galeria from './paginas/galeria.jsx';
import Ministerios from "./paginas/ministerios.jsx";
import Contacto from "./paginas/contacto.jsx";
import AVI from "./paginas/avi.jsx";
import ReunionFemenina from "./paginas/reu-fem.jsx";
import EspacioVaron from "./paginas/ev.jsx";
import JovenesYAdolescentes from "./paginas/jov-ados.jsx";
import Domingos from "./paginas/domingos.jsx";
import Viernes from "./paginas/viernes.jsx";
import Himnos from "./paginas/himnos.jsx";
import Coros from "./paginas/coros.jsx";
import Campa from "./paginas/Campa.jsx";

import ListaDePedidos from "./paginas/pedidos-lista.jsx";
import Problemas from "./paginas/problemas.jsx";
import PedidosDeOracion from "./paginas/oracion.jsx";
import Coross from "./paginas/coros.jsx";
import Himnoss from "./paginas/himnos.jsx";
import CampamentoLista from "./paginas/anotados-campa.jsx";
import AndresCampa from "./paginas/AndresCampa.jsx";
import Footer from "./components/footer.jsx";
// import Prueba from './paginas/prueba.jsx';
import ScrollToHash from "./components/ScrollToHash";
import Organizador from "./paginas/organizador.jsx";
import OrganizadorLogin from "./paginas/OrganizadorLogin.jsx";

function App() {
  return (
    <>
      {/* <Nav></Nav> */}
      <Navbar></Navbar>

      <ScrollToHash></ScrollToHash>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/Coros" element={<Coros />} />

        <Route path="/Ministerios" element={<Ministerios />} />
        {/* <Route path='/Galeria' element={<Galeria/>}/> */}
        <Route path="/Contacto" element={<Contacto />} />
        <Route path="/AVI" element={<AVI />} />
        <Route path="/ReunionFemenina" element={<ReunionFemenina />} />
        <Route path="/EspacioVaron" element={<EspacioVaron />} />
        <Route path="/Viernes" element={<Viernes />} />
        <Route
          path="/JovenesYAdolescentes"
          element={<JovenesYAdolescentes />}
        />
        <Route path="/Domingos" element={<Domingos />} />
        <Route path="/Campa" element={<Campa />} />
        {/* <Route path='/Prueba' element={<Prueba/>}/> */}
        <Route path="/Himnos" element={<Himnos />} />

        <Route path="/PedidosDeOracion" element={<PedidosDeOracion />} />
        <Route path="/ListaDePedidos" element={<ListaDePedidos />}></Route>
        <Route path="/Problemas" element={<Problemas />}></Route>
        <Route path="/CampamentoLista" element={<CampamentoLista />}></Route>
        <Route path="/AndresInscripcion" element={<AndresCampa />}></Route>
        <Route path="/Organizador" element={<Organizador />}></Route>
        <Route path="/OrganizadorLogin" element={<OrganizadorLogin />}></Route>
      </Routes>

      <Footer></Footer>
    </>
  );
}

export default App;
