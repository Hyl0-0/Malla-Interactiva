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
  IonIcon
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import Home from './pages/Home';
import Calculadora from './pages/Calculadora';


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

const App: React.FC = () => (
  <IonApp>
    <IonReactRouter>
      
{/* 1. ESTE ES EL MENÚ LATERAL */}
      <IonMenu contentId="main-content">
        <IonHeader>
          <IonToolbar color="primary">
            <IonTitle>Herramientas</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent>
          <IonList>
            
            {/* Opción 1: La Malla (Funciona y cierra el menú al hacer clic) */}
            <IonItem button routerLink="/home" routerDirection="root">
              <IonLabel>Mi Malla Interactiva</IonLabel>
            </IonItem>

            {/* Opción 2: LA CALCULADORA ENLAZADA */}
            <IonItem button routerLink="/calculadora" routerDirection="forward">
              <IonLabel>Simulador de Notas</IonLabel>
            </IonItem>
            
            <IonItem button onClick={() => alert('Esta función estará disponible pronto')}>
              <IonLabel>Progreso Histórico</IonLabel>
            </IonItem>

            <IonItem button onClick={() => alert('Esta función estará disponible pronto')}>
              <IonLabel>Configuración</IonLabel>
            </IonItem>

          </IonList>
        </IonContent>
      </IonMenu>

      {/* 2. ESTE ES EL CONTENEDOR DE TUS PÁGINAS */}
      <IonRouterOutlet id="main-content">
        <Route exact path="/home">
          <Home />
        </Route>
        <Route exact path="/calculadora">
         <Calculadora />
        </Route>
        <Route exact path="/">
          <Redirect to="/home" />
        </Route>
      </IonRouterOutlet>

    </IonReactRouter>
  </IonApp>
);

export default App;