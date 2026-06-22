import React, { useEffect, useState } from 'react';
import { Redirect, Route } from 'react-router-dom';
import { 
  IonApp, 
  IonRouterOutlet, 
  setupIonicReact,
  IonMenu,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonIcon,
  IonButton // <-- AQUÍ ESTABA EL CULPABLE, AHORA SÍ ESTÁ IMPORTADO
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { supabase } from './supabaseClient'; 

// <-- IMPORTAMOS LOS ÍCONOS MODERNOS PARA EL MENÚ
import { gridOutline, calculatorOutline, trendingUpOutline, settingsOutline, logOutOutline } from 'ionicons/icons';

import Home from './pages/Home';
import Calculadora from './pages/Calculadora';
import Login from './pages/Login'; 

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './theme/variables.css';

setupIonicReact();

const App: React.FC = () => {
  // --- LÓGICA DE SEGURIDAD (Manejo de Sesión) ---
  const [session, setSession] = useState<any>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setCargando(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (cargando) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Verificando seguridad...</div>;
  }

  return (
    <IonApp>
      <IonReactRouter>
        
        {session && (
          <IonMenu contentId="main-content">
            <IonHeader>
              <IonToolbar color="primary">
                <IonTitle>Panel de Control</IonTitle>
              </IonToolbar>
            </IonHeader>
            <IonContent>
              {/* lines="none" quita las rayas feas entre las opciones */}
              <IonList lines="none" style={{ paddingTop: '15px' }}>
                
                <IonItem button routerLink="/home" routerDirection="root" style={{ marginBottom: '5px' }}>
                  <IonIcon slot="start" icon={gridOutline} color="primary" />
                  <IonLabel>Mi Malla Interactiva</IonLabel>
                </IonItem>

                <IonItem button routerLink="/calculadora" routerDirection="forward" style={{ marginBottom: '5px' }}>
                  <IonIcon slot="start" icon={calculatorOutline} color="tertiary" />
                  <IonLabel>Calculadora Libre</IonLabel>
                </IonItem>
                
                <IonItem button onClick={() => alert('Esta función estará disponible pronto')} style={{ marginBottom: '5px' }}>
                  <IonIcon slot="start" icon={trendingUpOutline} color="medium" />
                  <IonLabel>Progreso Histórico</IonLabel>
                </IonItem>

                <IonItem button onClick={() => alert('Esta función estará disponible pronto')} style={{ marginBottom: '20px' }}>
                  <IonIcon slot="start" icon={settingsOutline} color="medium" />
                  <IonLabel>Configuración</IonLabel>
                </IonItem>

                {/* BOTÓN PARA CERRAR SESIÓN MODERNO */}
                <div style={{ padding: '0 15px' }}>
                  <IonButton 
                    expand="block" 
                    fill="outline" 
                    color="danger" 
                    shape="round" 
                    onClick={() => supabase.auth.signOut()}
                  >
                    <IonIcon slot="start" icon={logOutOutline} />
                    Cerrar Sesión
                  </IonButton>
                </div>

              </IonList>
            </IonContent>
          </IonMenu>
        )}

        <IonRouterOutlet id="main-content">
          <Route exact path="/login">
            {session ? <Redirect to="/home" /> : <Login />}
          </Route>

          <Route exact path="/home">
            {session ? <Home /> : <Redirect to="/login" />}
          </Route>
          
          <Route exact path="/calculadora">
            {session ? <Calculadora /> : <Redirect to="/login" />}
          </Route>

          <Route exact path="/">
            {session ? <Redirect to="/home" /> : <Redirect to="/login" />}
          </Route>
        </IonRouterOutlet>

      </IonReactRouter>
    </IonApp>
  );
};

export default App;