import { useEffect, useState } from 'react';
import { 
  IonContent, 
  IonHeader, 
  IonPage, 
  IonTitle, 
  IonToolbar,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonIcon 
} from '@ionic/react';
import './Home.css';
import { refreshOutline } from 'ionicons/icons';
import { supabase } from '../supabaseClient';

const Home: React.FC = () => {
  const [ramos, setRamos] = useState<any[]>([]);
  // Este estado guardará los códigos (idramos) de las asignaturas que el usuario pinche
  const [aprobados, setAprobados] = useState<string[]>([]); 
  // Este estado guardará los prerrequisitos del ramo que estamos apuntando con el mouse
  const [prereqsAILuminar, setPrereqsAILuminar] = useState<string[]>([]);

  useEffect(() => {
    const cargarMalla = async () => {
      // 1. Descargar todos los ramos ordenados
      const { data: ramosData, error: ramosError } = await supabase
        .from('ramos')
        .select('*')
        .order('semestreramos', { ascending: true });

      // 2. Descargar todos los mapeos de prerrequisitos
      const { data: prereqsData, error: prereqsError } = await supabase
        .from('prerrequisitos')
        .select('*');

      if (ramosError || prereqsError) {
        console.error('Error al cargar la base de datos:', ramosError || prereqsError);
        return;
      }

      if (ramosData && prereqsData) {
        // 3. Cruzar la información en memoria: indexamos los prerrequisitos dentro de cada ramo
        const mallaConPrerrequisitos = ramosData.map((ramo) => {
          const susPrereqs = prereqsData
            .filter((p) => p.ramo_id === ramo.idramos)
            .map((p) => p.prerrequisito_id);
          
          return {
            ...ramo,
            prerrequisitos: susPrereqs
          };
        });

        setRamos(mallaConPrerrequisitos);
      }
    };

    cargarMalla();
  }, []);

  // REGLA DE NEGOCIO: Evalúa el estado actual de un ramo en base a lo aprobado
  const obtenerEstadoRamo = (ramo: any) => {
    if (aprobados.includes(ramo.idramos)) {
      return 'aprobado';
    }
    // Si todos los prerrequisitos del ramo están incluidos en el arreglo de aprobados...
    const todosPrereqsPasados = ramo.prerrequisitos.every((id: string) => aprobados.includes(id));
    
    return todosPrereqsPasados ? 'disponible' : 'bloqueado';
  };

  // INTERACTIVIDAD: Agrega o remueve ramos del progreso
  const toggleRamo = (idramos: string, estado: string) => {
    if (estado === 'bloqueado') return; // Un ramo bloqueado no reacciona al click

    if (aprobados.includes(idramos)) {
      // Si el usuario lo desmarca, lo sacamos de la lista y limpiamos en cadena
      // Nota: En una versión avanzada aquí removeríamos recursivamente los ramos futuros que dependían de este
      setAprobados(aprobados.filter(id => id !== idramos));
    } else {
      // Si lo marca, lo sumamos al listado de aprobados
      setAprobados([...aprobados, idramos]);
    }
  };

  // Generamos un arreglo del 1 al 10 para maquetar las columnas de los semestres
  const semestres = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <IonPage>
<IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          
          <IonTitle>Malla Interactiva</IonTitle>

          {/* Botón de reinicio ahora con Ícono */}
          <IonButtons slot="end">
            <IonButton 
              color="danger" 
              onClick={() => setAprobados([])}
              title="Reiniciar Malla"
            >
              <IonIcon slot="icon-only" icon={refreshOutline} />
            </IonButton>
          </IonButtons>

        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        
        {/* Contenedor de la malla con scroll horizontal */}
        <div className="malla-container">
          {semestres.map((semestre) => (
            <div key={semestre} className="semestre-columna">
              <h3>Semestre {semestre}</h3>
              
              {ramos
                .filter((r) => r.semestreramos === semestre)
.map((ramo) => {
                  const estado = obtenerEstadoRamo(ramo);
                  
                  // NUEVO: Verificamos si este ramo es prerrequisito del ramo apuntado
                  const esPrerequisitoDestacado = prereqsAILuminar.includes(ramo.idramos);

                  return (
                    <div 
                      key={ramo.idramos} 
                      // NUEVO: Agregamos la clase 'destacado-prereq' si corresponde
                      className={`ramo-card ${estado} ${esPrerequisitoDestacado ? 'destacado-prereq' : ''}`}
                      onClick={() => toggleRamo(ramo.idramos, estado)}
                      
                      // NUEVO: Detectamos cuándo el mouse entra y sale de la tarjeta
                      onMouseEnter={() => setPrereqsAILuminar(ramo.prerrequisitos)}
                      onMouseLeave={() => setPrereqsAILuminar([])}
                    >
                      <div className="ramo-id">{ramo.idramos}</div>
                      <div className="ramo-nombre">{ramo.nombreramos}</div>
                      <div className="ramo-creditos">{ramo.creditosramos} CR</div>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>

      </IonContent>
    </IonPage>
  );
};

export default Home;