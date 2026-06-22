import { useEffect, useState } from 'react';
import { 
  IonContent, IonHeader, IonPage, IonTitle, IonToolbar,
  IonButtons, IonMenuButton, IonButton, IonIcon,
  IonSegment, IonSegmentButton, IonLabel, IonModal,
  IonInput, IonSelect, IonSelectOption, useIonToast,
  IonCard, IonCardContent
} from '@ionic/react';
import { refreshOutline, calculatorOutline, flashOutline } from 'ionicons/icons';
import './Home.css';
import { supabase } from '../supabaseClient';
import CalculadoraRamo from '../components/CalculadoraRamo';

const Home: React.FC = () => {
  const [ramos, setRamos] = useState<any[]>([]);
  const [nombreUsuario, setNombreUsuario] = useState<string>('');
  const [presentToast] = useIonToast();

  // --- ESTADOS: MODO SIMULACIÓN ---
  const [aprobadosSimulacion, setAprobadosSimulacion] = useState<string[]>([]); 
  const [prereqsAILuminar, setPrereqsAILuminar] = useState<string[]>([]);
  
  // --- ESTADOS: MODO REAL ---
  const [modoReal, setModoReal] = useState(false); // false = Simulación, true = Real
  const [progresoReal, setProgresoReal] = useState<any[]>([]);
  
  // --- ESTADOS: MODAL DE NOTAS ---
  const [mostrarModal, setMostrarModal] = useState(false);
  const [ramoSeleccionado, setRamoSeleccionado] = useState<any>(null);
  const [tipoIngreso, setTipoIngreso] = useState('rapido'); // 'rapido' o 'calculadora'
  
  const [notaInput, setNotaInput] = useState('');
  const [estadoInput, setEstadoInput] = useState('aprobado');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    // 1. Cargar Usuario
    const { data: { user } } = await supabase.auth.getUser();
    if (user && user.user_metadata?.nombre_completo) {
      setNombreUsuario(user.user_metadata.nombre_completo.split(' ')[0]);
    }

    // 2. Cargar Malla
    const { data: ramosData } = await supabase.from('ramos').select('*').order('semestreramos', { ascending: true });
    const { data: prereqsData } = await supabase.from('prerrequisitos').select('*');
    
    if (ramosData && prereqsData) {
      const mallaConPrerrequisitos = ramosData.map((ramo) => ({
        ...ramo,
        prerrequisitos: prereqsData.filter((p) => p.ramo_id === ramo.idramos).map((p) => p.prerrequisito_id)
      }));
      setRamos(mallaConPrerrequisitos);
    }

    // 3. Cargar Progreso Real
    if (user) {
      const { data: progreso } = await supabase.from('progreso_usuarios').select('*').eq('user_id', user.id);
      if (progreso) setProgresoReal(progreso);
    }
  };

  // --- LÓGICA DE ESTADOS Y CLASES ---
  const obtenerEstadoRamo = (ramo: any) => {
    if (modoReal) {
      const registro = progresoReal.find(p => p.ramo_id === ramo.idramos);
      if (registro) return registro.estado; // 'aprobado', 'reprobado', 'cursando'
      
      const aprobadosReales = progresoReal.filter(p => p.estado === 'aprobado').map(p => p.ramo_id);
      const cumplePrereqs = ramo.prerrequisitos.every((id: string) => aprobadosReales.includes(id));
      return cumplePrereqs ? 'disponible' : 'bloqueado';
    } else {
      if (aprobadosSimulacion.includes(ramo.idramos)) return 'aprobado';
      const cumplePrereqs = ramo.prerrequisitos.every((id: string) => aprobadosSimulacion.includes(id));
      return cumplePrereqs ? 'disponible' : 'bloqueado';
    }
  };

  const handleRamoClick = (ramo: any, estado: string) => {
    if (estado === 'bloqueado') return; 

    if (modoReal) {
      setRamoSeleccionado(ramo);
      const registroExistente = progresoReal.find(p => p.ramo_id === ramo.idramos);
      if (registroExistente) {
        setNotaInput(registroExistente.nota_final?.toString() || '');
        setEstadoInput(registroExistente.estado);
      } else {
        setNotaInput('');
        setEstadoInput('aprobado');
      }
      setMostrarModal(true);
    } else {
      if (aprobadosSimulacion.includes(ramo.idramos)) {
        setAprobadosSimulacion(aprobadosSimulacion.filter(id => id !== ramo.idramos));
      } else {
        setAprobadosSimulacion([...aprobadosSimulacion, ramo.idramos]);
      }
    }
  };

  // --- GUARDAR EN SUPABASE ---
  const guardarNota = async (notaCalculada?: number, estadoCalculado?: string, configCalculadora?: any) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !ramoSeleccionado) return;

    const payload = {
      user_id: user.id,
      ramo_id: ramoSeleccionado.idramos,
      estado: estadoCalculado || estadoInput,
      nota_final: notaCalculada !== undefined ? notaCalculada : (notaInput ? parseFloat(notaInput) : null),
      configuracion_calculadora: configCalculadora || null
    };

    const existente = progresoReal.find(p => p.ramo_id === ramoSeleccionado.idramos);
    
    if (existente) {
      await supabase.from('progreso_usuarios').update(payload).eq('id', existente.id);
    } else {
      await supabase.from('progreso_usuarios').insert(payload);
    }

    presentToast({ message: 'Progreso guardado', duration: 2000, color: 'success' });
    setMostrarModal(false);
    cargarDatos();
  };

  // --- MOTOR MATEMÁTICO: PPA ---
  const calcularPPA = () => {
    let sumaNotasXCreditos = 0;
    let totalCreditos = 0;

    progresoReal.forEach(registro => {
      if (registro.nota_final) {
        const ramo = ramos.find(r => r.idramos === registro.ramo_id);
        if (ramo) {
          sumaNotasXCreditos += (registro.nota_final * ramo.creditosramos);
          totalCreditos += ramo.creditosramos;
        }
      }
    });

    return totalCreditos > 0 ? (sumaNotasXCreditos / totalCreditos).toFixed(2) : '0.00';
  };

  const semestres = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>Malla Interactiva</IonTitle>
          {!modoReal && (
            <IonButtons slot="end">
              <IonButton color="danger" onClick={() => setAprobadosSimulacion([])} title="Reiniciar Simulación">
                <IonIcon slot="icon-only" icon={refreshOutline} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      
      <IonContent className="ion-padding">
        
        {/* ENCABEZADO Y PPA */}
        {nombreUsuario && (
          <div style={{ marginBottom: '15px' }}>
            <h1 style={{ margin: '0 0 5px 0', fontSize: '1.8rem', fontWeight: 'bold' }}>Hola, {nombreUsuario} 👋</h1>
            {modoReal && (
              <IonCard color="tertiary" style={{ margin: '10px 0' }}>
                <IonCardContent style={{ padding: '10px', textAlign: 'center' }}>
                  <h2 style={{ margin: 0, fontWeight: 'bold', fontSize: '1.2rem' }}>PPA Actual: {calcularPPA()}</h2>
                </IonCardContent>
              </IonCard>
            )}
          </div>
        )}

        {/* SELECTOR DE MODOS */}
        <IonSegment value={modoReal ? 'real' : 'simulacion'} onIonChange={e => setModoReal(e.detail.value === 'real')} style={{ marginBottom: '20px' }}>
          <IonSegmentButton value="simulacion">
            <IonLabel>Simulación</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="real">
            <IonLabel>Mi Historial (Real)</IonLabel>
          </IonSegmentButton>
        </IonSegment>

        <div className="malla-container">
          {semestres.map((semestre) => (
            <div key={semestre} className="semestre-columna">
              <h3>Semestre {semestre}</h3>
              {ramos.filter((r) => r.semestreramos === semestre).map((ramo) => {
                const estado = obtenerEstadoRamo(ramo);
                const esPrerequisito = prereqsAILuminar.includes(ramo.idramos);
                return (
                  <div 
                    key={ramo.idramos} 
                    className={`ramo-card ${estado} ${esPrerequisito ? 'destacado-prereq' : ''}`}
                    onClick={() => handleRamoClick(ramo, estado)}
                    onMouseEnter={() => setPrereqsAILuminar(ramo.prerrequisitos)}
                    onMouseLeave={() => setPrereqsAILuminar([])}
                  >
                    <div className="ramo-id">{ramo.idramos}</div>
                    <div className="ramo-nombre">{ramo.nombreramos}</div>
                    <div className="ramo-creditos">{ramo.creditosramos} CR</div>
                    
                    {modoReal && progresoReal.find(p => p.ramo_id === ramo.idramos)?.nota_final && (
                      <div style={{ marginTop: '5px', fontWeight: 'bold', color: '#10dc60' }}>
                        Nota: {progresoReal.find(p => p.ramo_id === ramo.idramos)?.nota_final}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* MODAL PARA REGISTRAR NOTAS */}
        <IonModal isOpen={mostrarModal} onDidDismiss={() => setMostrarModal(false)} initialBreakpoint={0.65} breakpoints={[0, 0.65, 0.9]}>
          <IonContent className="ion-padding">
            {ramoSeleccionado && (
              <>
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontWeight: 'bold' }}>{ramoSeleccionado.nombreramos}</h2>
                
                <IonSegment value={tipoIngreso} onIonChange={e => setTipoIngreso(e.detail.value as string)} style={{ marginBottom: '20px' }}>
                  <IonSegmentButton value="rapido">
                    <IonIcon icon={flashOutline} />
                    <IonLabel>Rápido</IonLabel>
                  </IonSegmentButton>
                  <IonSegmentButton value="calculadora">
                    <IonIcon icon={calculatorOutline} />
                    <IonLabel>Calculadora</IonLabel>
                  </IonSegmentButton>
                </IonSegment>

                {tipoIngreso === 'rapido' ? (
                  <>
                    <IonSelect 
                      label="Estado del Ramo" labelPlacement="floating" fill="outline" 
                      value={estadoInput} onIonChange={e => setEstadoInput(e.detail.value)} 
                      style={{ marginBottom: '15px' }}
                    >
                      <IonSelectOption value="aprobado">Aprobado</IonSelectOption>
                      <IonSelectOption value="cursando">Cursando</IonSelectOption>
                      <IonSelectOption value="reprobado">Reprobado</IonSelectOption>
                    </IonSelect>

                    <IonInput 
                      type="number" step="0.1" label="Nota Final (Opcional)" labelPlacement="floating" fill="outline"
                      placeholder="Ej: 5.5" value={notaInput} onIonChange={e => setNotaInput(e.detail.value!)} 
                      style={{ marginBottom: '20px' }}
                    />

                    <IonButton expand="block" shape="round" onClick={() => guardarNota()}>
                      Guardar Progreso
                    </IonButton>
                  </>
                ) : (
                  <CalculadoraRamo 
                    configGuardada={progresoReal.find(p => p.ramo_id === ramoSeleccionado.idramos)?.configuracion_calculadora}
                    onGuardar={guardarNota}
                  />
                )}
              </>
            )}
          </IonContent>
        </IonModal>

      </IonContent>
    </IonPage>
  );
};

export default Home;