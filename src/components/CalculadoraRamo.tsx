import React, { useState } from 'react';
import { 
  IonButton, IonInput, IonActionSheet, 
  IonToggle, IonItem, IonLabel, IonIcon, IonCard, IonCardContent
} from '@ionic/react';
import { documentTextOutline, libraryOutline, trashOutline, addOutline } from 'ionicons/icons';

interface CalculadoraRamoProps {
  configGuardada: any;
  onGuardar: (notaFinal: number, estado: string, config: any) => void;
  mostrarGuardar?: boolean; // <-- NUEVA PROP
}

const CalculadoraRamo: React.FC<CalculadoraRamoProps> = ({ configGuardada, onGuardar, mostrarGuardar = true }) => {
  const [mostrarMenuAgregar, setMostrarMenuAgregar] = useState(false);
  
  const [gruposNP, setGruposNP] = useState<any[]>(configGuardada?.gruposNP || [
    { id: "1", tipo: "certamen", nombre: "Certamen 1", ponderacionNP: 35, notas: [0] },
    { id: "2", tipo: "grupo", nombre: "Controles", ponderacionNP: 30, cantidadABorrar: 1, notas: [0, 0] }
  ]);

  const [examen, setExamen] = useState(configGuardada?.examen || { activo: false, nota: 0, ponderacion: 30 });

  // --- MOTOR MATEMÁTICO ---
  const formatearNota = (valor: number) => Math.min(Math.max(valor || 0, 1.0), 7.0);

  const calcularPromedioGrupo = (grupo: any) => {
    const notasValidas = grupo.notas.map((n: number) => formatearNota(n)).filter((n: number) => n > 0);
    if (notasValidas.length === 0) return 0;
    if (grupo.tipo === 'certamen') return notasValidas[0] || 0;

    const notasOrdenadas = [...notasValidas].sort((a, b) => a - b);
    const borrarReal = Math.min(grupo.cantidadABorrar || 0, Math.max(0, notasOrdenadas.length - 1));
    const notasAProcesar = borrarReal > 0 ? notasOrdenadas.slice(borrarReal) : notasOrdenadas;
    
    return notasAProcesar.reduce((acc: number, curr: number) => acc + curr, 0) / notasAProcesar.length;
  };

// 1. Calculamos las notas base
  const notaPresentacion = gruposNP.reduce((acc, grupo) => acc + (calcularPromedioGrupo(grupo) * (grupo.ponderacionNP / 100)), 0);
  const notaFinal = examen.activo 
    ? (notaPresentacion * ((100 - examen.ponderacion) / 100)) + (formatearNota(examen.nota) * (examen.ponderacion / 100))
    : notaPresentacion;

  // 2. Redondeamos para comparación lógica (evita el error de punto flotante)
  const npRedondeado = Number(notaPresentacion.toFixed(1));
  const nfRedondeado = Number(notaFinal.toFixed(1));

  // 3. Aplicamos los colores basados en los valores redondeados
  const colorTextoNP = npRedondeado > 0 && npRedondeado < 4.0 ? '#eb445a' : '#333';
  const colorFondoNF = nfRedondeado > 0 && nfRedondeado < 4.0 ? '#eb445a' : '#2dd36f';

  // --- CONTROLADORES ---
  const agregarCategoria = (tipo: 'certamen' | 'grupo') => {
    const base = { id: Date.now().toString(), ponderacionNP: 0, notas: [0] };
    const nuevo = tipo === 'certamen' 
      ? { ...base, tipo, nombre: `Certamen ${gruposNP.filter(g => g.tipo === 'certamen').length + 1}` }
      : { ...base, tipo, nombre: "Nuevo Grupo", cantidadABorrar: 0 };
    setGruposNP([...gruposNP, nuevo]);
  };

  const actualizarAtributoGrupo = (i: number, at: string, val: any) => {
    const nuevos = [...gruposNP]; nuevos[i] = { ...nuevos[i], [at]: val }; setGruposNP(nuevos);
  };
  
  const actualizarNota = (iG: number, iN: number, val: number) => {
    const nuevos = [...gruposNP]; nuevos[iG].notas[iN] = val; setGruposNP(nuevos);
  };

  const eliminarGrupo = (indexReal: number) => {
    const nuevos = [...gruposNP];
    nuevos.splice(indexReal, 1);
    setGruposNP(nuevos);
  };

  const ejecutarGuardado = () => {
    let estadoCalculado = 'cursando';
    if (notaFinal >= 4.0) estadoCalculado = 'aprobado';
    else if (notaFinal > 0 && notaFinal < 4.0) estadoCalculado = 'reprobado';

    const configCompleta = { gruposNP, examen };
    onGuardar(Number(notaFinal.toFixed(1)), estadoCalculado, configCompleta);
  };

  // --- FILTROS DE RENDERIZADO VISUAL ---
  // Mapeamos guardando el índice original para no romper la actualización de notas
  const certamenes = gruposNP.map((g, i) => ({ ...g, indexOriginal: i })).filter(g => g.tipo === 'certamen');
  const otros = gruposNP.map((g, i) => ({ ...g, indexOriginal: i })).filter(g => g.tipo === 'grupo');

  const renderTarjetaEvaluacion = (grupo: any) => {
    const i = grupo.indexOriginal;
    const esCertamen = grupo.tipo === 'certamen';

    return (
      <IonCard key={grupo.id} style={{ margin: '0 0 15px 0', borderRadius: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)', borderLeft: `5px solid ${esCertamen ? '#eb445a' : '#3880ff'}` }}>
        <IonCardContent style={{ padding: '15px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
            <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
              <IonInput 
                label="Nombre" labelPlacement="floating" fill="outline"
                value={grupo.nombre} onIonInput={e => actualizarAtributoGrupo(i, 'nombre', e.detail.value)} 
                style={{ flex: 2 }}
              />
              <IonInput 
                type="number" label="Peso %" labelPlacement="floating" fill="outline"
                value={grupo.ponderacionNP} onIonInput={e => actualizarAtributoGrupo(i, 'ponderacionNP', Number(e.detail.value))} 
                style={{ flex: 1 }}
              />
            </div>
            
            <IonButton fill="clear" color="danger" style={{ margin: '0 0 0 5px' }} onClick={() => eliminarGrupo(i)}>
              <IonIcon icon={trashOutline} slot="icon-only" />
            </IonButton>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            {grupo.notas.map((nota: number, indexNota: number) => (
              <IonInput 
                key={indexNota} type="number" step="0.1" fill="solid"
                style={{ width: '65px', textAlign: 'center', borderRadius: '8px', '--background': '#f4f5f8' }} 
                value={nota > 0 ? nota : ''} 
                onIonInput={e => actualizarNota(i, indexNota, parseFloat(e.detail.value!) || 0)} 
              />
            ))}
            {!esCertamen && (
              <IonButton fill="clear" size="small" onClick={() => { const n = [...gruposNP]; n[i].notas.push(0); setGruposNP(n); }}>
                <IonIcon icon={addOutline} slot="start" /> Nota
              </IonButton>
            )}
          </div>

          {!esCertamen && grupo.notas.length > 1 && (
             <div style={{ marginTop: '10px' }}>
               <IonInput 
                 type="number" label="Borrar peores notas (Cant.)" labelPlacement="floating" fill="outline"
                 value={grupo.cantidadABorrar} onIonInput={e => actualizarAtributoGrupo(i, 'cantidadABorrar', Number(e.detail.value))} 
               />
             </div>
          )}

        </IonCardContent>
      </IonCard>
    );
  };

  return (
    <div>
      {/* PANEL DE RESULTADOS */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '25px' }}>
        <div style={{ flex: 1, background: '#f4f5f8', color: colorTextoNP, padding: '15px', borderRadius: '12px', textAlign: 'center', border: '1px solid #e0e0e0' }}>
          <h2 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>Presentación</h2>
          <h1 style={{ margin: '5px 0 0 0', fontSize: '2.2rem', fontWeight: 'bold' }}>{notaPresentacion > 0 ? notaPresentacion.toFixed(1) : '0.0'}</h1>
        </div>
        <div style={{ flex: 1, background: colorFondoNF, color: 'white', padding: '15px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
          <h2 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>Nota Final</h2>
          <h1 style={{ margin: '5px 0 0 0', fontSize: '2.2rem', fontWeight: 'bold' }}>{notaFinal > 0 ? notaFinal.toFixed(1) : '0.0'}</h1>
        </div>
      </div>

      <IonButton expand="block" fill="outline" shape="round" color="primary" onClick={() => setMostrarMenuAgregar(true)} style={{ marginBottom: '25px' }}>
        <IonIcon icon={addOutline} slot="start" /> Añadir Evaluación
      </IonButton>
      
      <IonActionSheet isOpen={mostrarMenuAgregar} onDidDismiss={() => setMostrarMenuAgregar(false)} buttons={[
        { text: 'Añadir Certamen Único', icon: documentTextOutline, handler: () => agregarCategoria('certamen') },
        { text: 'Añadir Grupo de Notas', icon: libraryOutline, handler: () => agregarCategoria('grupo') },
        { text: 'Cancelar', role: 'cancel' }
      ]} />

      {/* BLOQUE 1: CERTÁMENES */}
      {certamenes.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#666', marginBottom: '10px', display: 'flex', alignItems: 'center' }}>
            <IonIcon icon={documentTextOutline} style={{ marginRight: '8px', color: '#eb445a' }} />
            Certámenes
          </h3>
          {certamenes.map(renderTarjetaEvaluacion)}
        </div>
      )}

      {/* BLOQUE 2: OTRAS EVALUACIONES */}
      {otros.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 'bold', color: '#666', marginBottom: '10px', display: 'flex', alignItems: 'center' }}>
            <IonIcon icon={libraryOutline} style={{ marginRight: '8px', color: '#3880ff' }} />
            Otras Evaluaciones
          </h3>
          {otros.map(renderTarjetaEvaluacion)}
        </div>
      )}

      {/* BLOQUE 3: EXAMEN */}
      <div style={{ marginBottom: '25px', border: '2px dashed #ccc', padding: '15px', borderRadius: '12px', background: '#fafafa' }}>
        <IonItem lines="none" style={{ '--padding-start': '0', '--background': 'transparent', marginBottom: examen.activo ? '15px' : '0' }}>
          <IonLabel style={{ fontWeight: 'bold', fontSize: '1rem', color: '#333' }}>Rinde Examen Final</IonLabel>
          <IonToggle checked={examen.activo} onIonChange={e => setExamen({ ...examen, activo: e.detail.checked })} />
        </IonItem>
        
        {examen.activo && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <IonInput 
              type="number" step="0.1" label="Nota Obtenida" labelPlacement="floating" fill="outline"
              value={examen.nota > 0 ? examen.nota : ''} 
              onIonInput={e => setExamen({ ...examen, nota: parseFloat(e.detail.value!) || 0 })} 
              style={{ flex: 1, '--background': 'white' }}
            />
            <IonInput 
              type="number" label="Peso Examen %" labelPlacement="floating" fill="outline"
              value={examen.ponderacion} 
              onIonInput={e => setExamen({ ...examen, ponderacion: Number(e.detail.value) })} 
              style={{ flex: 1, '--background': 'white' }}
            />
          </div>
        )}
      </div>

{mostrarGuardar && (
    <IonButton expand="block" shape="round" color="success" onClick={ejecutarGuardado} style={{ height: '50px', fontSize: '1.1rem', fontWeight: 'bold' }}>
      Guardar Registro
    </IonButton>
  )}
    </div>
  );
};

export default CalculadoraRamo;