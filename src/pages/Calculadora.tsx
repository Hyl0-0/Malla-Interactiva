import { 
  IonContent, 
  IonHeader, 
  IonPage, 
  IonTitle, 
  IonToolbar, 
  IonButtons, 
  IonMenuButton 
} from '@ionic/react';
import CalculadoraRamo from '../components/CalculadoraRamo';

const Calculadora: React.FC = () => {
  
  // Esta función se ejecuta al presionar "Guardar Registro" en el componente
  const manejarGuardadoCalculadora = (notaFinal: number, estado: string, config: any) => {
    // Como esta es la calculadora libre, simplemente mostramos el resultado
    alert(`Resultado: ${notaFinal.toFixed(1)} (${estado.toUpperCase()})`);
    console.log("Configuración actual:", config);
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>Calculadora de Notas</IonTitle>
        </IonToolbar>
      </IonHeader>
      
      <IonContent className="ion-padding">
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <p style={{ color: '#666', textAlign: 'center', marginBottom: '20px' }}>
            Calcula tus notas libremente.
          </p>
          
          {/* Aquí inyectamos el componente que centraliza toda la lógica y el diseño */}
         <CalculadoraRamo 
          configGuardada={null} 
          onGuardar={manejarGuardadoCalculadora} 
          mostrarGuardar={false} // <-- AQUÍ ELIMINAMOS EL BOTÓN
        />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Calculadora;