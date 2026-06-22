import { useEffect, useState } from 'react';
import { 
  IonContent, IonHeader, IonPage, IonTitle, IonToolbar,
  IonButtons, IonMenuButton, IonButton, IonIcon,
  IonSegment, IonSegmentButton, IonLabel, IonModal,
  IonInput, IonSelect, IonSelectOption, useIonToast,
  IonCard, IonCardContent
} from '@ionic/react';
import { refreshOutline, calculatorOutline, flashOutline, checkmarkCircleOutline } from 'ionicons/icons';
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
  const [modoReal, setModoReal] = useState(false); 
  const [progresoReal, setProgresoReal] = useState<any[]>([]);
  
  // --- ESTADOS: MODAL DE NOTAS ---
  const [mostrarModal, setMostrarModal] = useState(false);
  const [ramoSeleccionado, setRamoSeleccionado] = useState<any>(null);
  const [tipoIngreso, setTipoIngreso] = useState('rapido'); 
  
  const [notaInput, setNotaInput] = useState('');
  const [estadoInput, setEstadoInput] = useState('aprobado');

  // --- DETECTOR DE PANTALLA (Web vs Móvil) ---
  const [esDesktop, setEsDesktop] = useState(window.innerWidth >= 768);

  useEffect(() => {
    const handleResize = () => setEsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user && user.user_metadata?.nombre_completo) {
      setNombreUsuario(user.user_metadata.nombre_completo.split(' ')[0]);
    }

    const { data: ramosData } = await supabase.from('ramos').select('*').order('semestreramos', { ascending: true });
    const { data: prereqsData } = await supabase.from('prerrequisitos').select('*');
    
    if (ramosData && prereqsData) {
      const mallaConPrerrequisitos = ramosData.map((ramo) => ({
        ...ramo,
        prerrequisitos: prereqsData.filter((p) => p.ramo_id === ramo.idramos).map((p) => p.prerrequisito_id)
      }));
      setRamos(mallaConPrerrequisitos);
    }

    if (user) {
      const { data: progreso } = await supabase.from('progreso_usuarios').select('*').eq('user_id', user.id);
      if (progreso) setProgresoReal(progreso);
    }
  };

  const obtenerEstadoRamo = (ramo: any) => {
    if (modoReal) {
      const registro = progresoReal.find(p => p.ramo_id === ramo.idramos);
      if (registro) return registro.estado; 
      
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
      
      <IonContent className="ion-padding" style={{ '--background': '#f8f9fa' }}>
        
        {/* ENCABEZADO Y PPA */}
        {nombreUsuario && (
          <div style={{ marginBottom: '20px', padding: '10px 5px' }}>
            <h1 style={{ margin: '0 0 8px 0', fontSize: '1.8rem', fontWeight: '800', color: '#1f1f1f' }}>Hola, {nombreUsuario} 👋</h1>
            {modoReal && (
              <IonCard style={{ margin: '10px 0 0 0', borderRadius: '12px', boxShadow: '0 4px 15px rgba(56, 128, 255, 0.15)', background: 'linear-gradient(135deg, #3880ff 0%, #3171e0 100%)', color: 'white' }}>
                <IonCardContent style={{ padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '1rem', fontWeight: '600', opacity: 0.9 }}>PPA Actual</span>
                  <h2 style={{ margin: 0, fontWeight: 'bold', fontSize: '1.6rem', color: 'white' }}>{calcularPPA()}</h2>
                </IonCardContent>
              </IonCard>
            )}
          </div>
        )}

        {/* SELECTOR DE MODOS */}
        <IonSegment value={modoReal ? 'real' : 'simulacion'} onIonChange={e => setModoReal(e.detail.value === 'real')} style={{ marginBottom: '25px', background: 'white', borderRadius: '8px', padding: '4px' }}>
          <IonSegmentButton value="simulacion">
            <IonLabel style={{ fontWeight: '600' }}>Simulación</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="real">
            <IonLabel style={{ fontWeight: '600' }}>Mi Historial</IonLabel>
          </IonSegmentButton>
        </IonSegment>

        <div className="malla-container">
          {semestres.map((semestre) => (
            <div key={semestre} className="semestre-columna">
              <h3 style={{ color: '#666', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '15px' }}>Semestre {semestre}</h3>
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
                    
                    {/* --- NUEVA INSIGNIA DE NOTA --- */}
                    {modoReal && (() => {
                      const registro = progresoReal.find(p => p.ramo_id === ramo.idramos);
                      if (registro && registro.nota_final != null) {
                        const esAprobado = registro.nota_final >= 4.0;
                        return (
                          <div style={{ 
                            marginTop: '10px', 
                            padding: '4px 0', 
                            backgroundColor: esAprobado ? 'rgba(45, 211, 111, 0.15)' : 'rgba(235, 68, 90, 0.15)', 
                            color: esAprobado ? '#219653' : '#eb445a', 
                            borderRadius: '6px',
                            fontWeight: '800', 
                            display: 'flex', 
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.9rem',
                            width: '100%'
                          }}>
                            <IonIcon icon={esAprobado ? checkmarkCircleOutline : undefined} />
                            Nota: {Number(registro.nota_final).toFixed(1)}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* MODAL MODERNO PARA REGISTRAR NOTAS */}
        <IonModal 
          isOpen={mostrarModal} 
          onDidDismiss={() => setMostrarModal(false)} 
          // Si es computador, anulamos los breakpoints. Si es móvil, los activamos.
          initialBreakpoint={esDesktop ? undefined : 0.90} 
          breakpoints={esDesktop ? undefined : [0, 0.5, 0.90, 1]}
          className={esDesktop ? 'modal-web-centrado' : ''}
          style={esDesktop ? {} : { '--border-radius': '24px 24px 0 0' }}
        >
          <IonContent className="ion-padding" style={{ '--background': '#f8f9fa' }}>
            {ramoSeleccionado && (
              <div style={{ paddingBottom: '40px' }}>
                
                {/* ENCABEZADO DEL MODAL */}
                <div style={{ textAlign: 'center', padding: '15px 10px 25px' }}>
                  <div style={{ display: 'inline-block', background: '#e0e4eb', color: '#3880ff', padding: '6px 16px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', letterSpacing: '0.5px', marginBottom: '12px' }}>
                    {ramoSeleccionado.idramos} • {ramoSeleccionado.creditosramos} CR
                  </div>
                  <h2 style={{ margin: 0, fontWeight: '900', fontSize: '1.4rem', color: '#1f1f1f', lineHeight: '1.3' }}>
                    {ramoSeleccionado.nombreramos}
                  </h2>
                </div>
                
                {/* SELECTOR DE TIPO DE INGRESO */}
                <IonSegment value={tipoIngreso} onIonChange={e => setTipoIngreso(e.detail.value as string)} style={{ marginBottom: '25px', background: 'white', borderRadius: '10px', padding: '4px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <IonSegmentButton value="rapido">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 0' }}>
                      <IonIcon icon={flashOutline} />
                      <IonLabel style={{ fontWeight: '600' }}>Rápido</IonLabel>
                    </div>
                  </IonSegmentButton>
                  <IonSegmentButton value="calculadora">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 0' }}>
                      <IonIcon icon={calculatorOutline} />
                      <IonLabel style={{ fontWeight: '600' }}>Calculadora</IonLabel>
                    </div>
                  </IonSegmentButton>
                </IonSegment>

                {tipoIngreso === 'rapido' ? (
                  <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: '1px solid #f0f0f0' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '1rem', color: '#666', fontWeight: '600' }}>Ingreso Directo</h3>
                    
                    <IonSelect 
                      label="Estado Académico" labelPlacement="floating" fill="outline" 
                      value={estadoInput} onIonChange={e => setEstadoInput(e.detail.value)} 
                      style={{ marginBottom: '20px' }}
                    >
                      <IonSelectOption value="aprobado">Aprobado</IonSelectOption>
                      <IonSelectOption value="cursando">Cursando</IonSelectOption>
                      <IonSelectOption value="reprobado">Reprobado</IonSelectOption>
                    </IonSelect>

                    <IonInput 
                      type="number" step="0.1" label="Nota Final (Opcional)" labelPlacement="floating" fill="outline"
                      placeholder="Ej: 5.5" value={notaInput} onIonChange={e => setNotaInput(e.detail.value!)} 
                      style={{ marginBottom: '25px' }}
                    />

                    <IonButton expand="block" shape="round" color="primary" onClick={() => guardarNota()} style={{ height: '50px', fontSize: '1.05rem', fontWeight: 'bold' }}>
                      Guardar Progreso
                    </IonButton>
                  </div>
                ) : (
                  <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: '1px solid #f0f0f0' }}>
                    <CalculadoraRamo 
                      configGuardada={progresoReal.find(p => p.ramo_id === ramoSeleccionado.idramos)?.configuracion_calculadora}
                      onGuardar={guardarNota}
                      mostrarGuardar={true}
                    />
                  </div>
                )}
              </div>
            )}
          </IonContent>
        </IonModal>

      </IonContent>
    </IonPage>
  );
};

export default Home;