import React, { useState } from 'react';
import { 
  IonButton, IonInput, IonActionSheet, 
  IonToggle, IonReorderGroup, IonReorder, IonItem, IonLabel
} from '@ionic/react';

interface CalculadoraRamoProps {
  configGuardada: any;
  onGuardar: (notaFinal: number, estado: string, config: any) => void;
}

const CalculadoraRamo: React.FC<CalculadoraRamoProps> = ({ configGuardada, onGuardar }) => {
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

  const notaPresentacion = gruposNP.reduce((acc, grupo) => acc + (calcularPromedioGrupo(grupo) * (grupo.ponderacionNP / 100)), 0);
  const notaFinal = examen.activo 
    ? (notaPresentacion * ((100 - examen.ponderacion) / 100)) + (formatearNota(examen.nota) * (examen.ponderacion / 100))
    : notaPresentacion;

  const colorTextoNP = notaPresentacion > 0 && notaPresentacion < 4.0 ? '#eb445a' : '#333';
  const colorFondoNF = notaFinal > 0 && notaFinal < 4.0 ? '#eb445a' : '#2dd36f';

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

  const ejecutarGuardado = () => {
    let estadoCalculado = 'cursando';
    if (notaFinal >= 4.0) estadoCalculado = 'aprobado';
    else if (notaFinal > 0 && notaFinal < 4.0) estadoCalculado = 'reprobado';

    const configCompleta = { gruposNP, examen };
    onGuardar(Number(notaFinal.toFixed(1)), estadoCalculado, configCompleta);
  };

  return (
    <div>
      {/* PANEL DE RESULTADOS */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <div style={{ flex: 1, background: '#e0e0e0', color: colorTextoNP, padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '0.8rem', fontWeight: 'bold' }}>Presentación</h2>
          <h1 style={{ margin: '5px 0 0 0', fontSize: '2rem', fontWeight: 'bold' }}>{notaPresentacion > 0 ? notaPresentacion.toFixed(1) : '0.0'}</h1>
        </div>
        <div style={{ flex: 1, background: colorFondoNF, color: 'white', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '0.8rem', fontWeight: 'bold' }}>Final</h2>
          <h1 style={{ margin: '5px 0 0 0', fontSize: '2rem', fontWeight: 'bold' }}>{notaFinal > 0 ? notaFinal.toFixed(1) : '0.0'}</h1>
        </div>
      </div>

      <IonButton expand="block" fill="outline" shape="round" size="small" onClick={() => setMostrarMenuAgregar(true)} style={{ marginBottom: '20px' }}>
        + Añadir Evaluación
      </IonButton>
      
      <IonActionSheet isOpen={mostrarMenuAgregar} onDidDismiss={() => setMostrarMenuAgregar(false)} buttons={[
        { text: 'Añadir Certamen Único', handler: () => agregarCategoria('certamen') },
        { text: 'Añadir Grupo', handler: () => agregarCategoria('grupo') },
        { text: 'Cancelar', role: 'cancel' }
      ]} />

      {/* LISTADO DE NOTAS */}
      <IonReorderGroup disabled={false} onIonItemReorder={(e) => { setGruposNP(e.detail.complete([...gruposNP])); }}>
        {gruposNP.map((grupo, indexGrupo) => (
          <div key={grupo.id} style={{ marginBottom: '20px', border: '1px solid #e0e0e0', padding: '15px', borderRadius: '12px', background: 'white' }}>
            
            {/* INPUTS MODERNOS */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <IonInput 
                label="Nombre" labelPlacement="floating" fill="outline"
                value={grupo.nombre} onIonInput={e => actualizarAtributoGrupo(indexGrupo, 'nombre', e.detail.value)} 
                style={{ flex: 2 }}
              />
              <IonInput 
                type="number" label="Peso %" labelPlacement="floating" fill="outline"
                value={grupo.ponderacionNP} onIonInput={e => actualizarAtributoGrupo(indexGrupo, 'ponderacionNP', Number(e.detail.value))} 
                style={{ flex: 1 }}
              />
            </div>
            
            {/* CAJAS DE NOTAS */}
            <div style={{ paddingLeft: '10px', borderLeft: `4px solid ${grupo.tipo === 'certamen' ? '#eb445a' : '#3880ff'}` }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                {grupo.notas.map((nota: number, indexNota: number) => (
                  <IonInput 
                    key={indexNota} type="number" step="0.1" fill="solid"
                    style={{ width: '65px', textAlign: 'center', borderRadius: '8px', '--background': '#f4f5f8' }} 
                    value={nota > 0 ? nota : ''} 
                    onIonInput={e => actualizarNota(indexGrupo, indexNota, parseFloat(e.detail.value!) || 0)} 
                  />
                ))}
                {grupo.tipo === 'grupo' && (
                  <IonButton fill="clear" size="small" onClick={() => { const n = [...gruposNP]; n[indexGrupo].notas.push(0); setGruposNP(n); }}>
                    + Nota
                  </IonButton>
                )}
              </div>
            </div>
          </div>
        ))}
      </IonReorderGroup>

      {/* EXAMEN */}
      <div style={{ marginBottom: '25px', border: '2px dashed #e0e0e0', padding: '15px', borderRadius: '12px' }}>
        <IonItem lines="none" style={{ '--padding-start': '0', marginBottom: examen.activo ? '15px' : '0' }}>
          <IonLabel style={{ fontWeight: 'bold', fontSize: '1rem' }}>Examen Final</IonLabel>
          <IonToggle checked={examen.activo} onIonChange={e => setExamen({ ...examen, activo: e.detail.checked })} />
        </IonItem>
        
        {examen.activo && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <IonInput 
              type="number" step="0.1" label="Nota" labelPlacement="floating" fill="outline"
              value={examen.nota > 0 ? examen.nota : ''} 
              onIonInput={e => setExamen({ ...examen, nota: parseFloat(e.detail.value!) || 0 })} 
              style={{ flex: 1 }}
            />
            <IonInput 
              type="number" label="Peso %" labelPlacement="floating" fill="outline"
              value={examen.ponderacion} 
              onIonInput={e => setExamen({ ...examen, ponderacion: Number(e.detail.value) })} 
              style={{ flex: 1 }}
            />
          </div>
        )}
      </div>

      <IonButton expand="block" shape="round" color="success" onClick={ejecutarGuardado}>
        Guardar Progreso Calculado
      </IonButton>
    </div>
  );
};

export default CalculadoraRamo;