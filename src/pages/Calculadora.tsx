import { useState } from 'react';
import { 
  IonContent, 
  IonHeader, 
  IonPage, 
  IonTitle, 
  IonToolbar,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonItem,
  IonLabel,
  IonInput,
  IonActionSheet,
  IonToggle,
  IonReorderGroup,
  IonReorder,
  ItemReorderEventDetail
} from '@ionic/react';

const Calculadora: React.FC = () => {
  // --- ESTADO PRINCIPAL ---
  const [mostrarMenuAgregar, setMostrarMenuAgregar] = useState(false);
  
  const [gruposNP, setGruposNP] = useState<any[]>([
    {
      id: "1",
      tipo: "certamen",
      nombre: "Certamen 1",
      ponderacionNP: 35,
      notas: [0] 
    },
    {
      id: "2",
      tipo: "grupo",
      nombre: "Controles",
      ponderacionNP: 30,
      cantidadABorrar: 1,
      notas: [0, 0]
    }
  ]);

  const [examen, setExamen] = useState({
    activo: false,
    nota: 0,
    ponderacion: 30
  });

  // --- MOTOR MATEMÁTICO ---
  const formatearNota = (valor: number) => {
    if (!valor || valor <= 0) return 0;
    return Math.min(Math.max(valor, 1.0), 7.0);
  };

  const calcularPromedioGrupo = (grupo: any) => {
    const notasValidas = grupo.notas.map((n: number) => formatearNota(n)).filter((n: number) => n > 0);
    if (notasValidas.length === 0) return 0;

    if (grupo.tipo === 'certamen') return notasValidas[0] || 0;

    const notasOrdenadas = [...notasValidas].sort((a, b) => a - b);
    const borrarReal = Math.min(grupo.cantidadABorrar || 0, Math.max(0, notasOrdenadas.length - 1));
    const notasAProcesar = borrarReal > 0 ? notasOrdenadas.slice(borrarReal) : notasOrdenadas;
    
    const suma = notasAProcesar.reduce((acc: number, curr: number) => acc + curr, 0);
    return suma / notasAProcesar.length;
  };

  const notaPresentacion = gruposNP.reduce((acc, grupo) => {
    const promedio = calcularPromedioGrupo(grupo);
    return acc + (promedio * (grupo.ponderacionNP / 100));
  }, 0);

  const notaFinal = examen.activo 
    ? (notaPresentacion * ((100 - examen.ponderacion) / 100)) + (formatearNota(examen.nota) * (examen.ponderacion / 100))
    : notaPresentacion;

  // --- LÓGICA DE COLORES CONDICIONALES (< 4.0) ---
  const colorTextoNP = notaPresentacion > 0 && notaPresentacion < 4.0 ? '#eb445a' : '#333';
  const colorFondoNF = notaFinal > 0 && notaFinal < 4.0 ? '#eb445a' : '#2dd36f';

  // --- CONTROLADORES DE ESTADO ---
  const agregarCategoria = (tipo: 'certamen' | 'grupo') => {
    const base = { id: Date.now().toString(), ponderacionNP: 0, notas: [0] };
    const nuevo = tipo === 'certamen' 
      ? { ...base, tipo, nombre: `Certamen ${gruposNP.filter(g => g.tipo === 'certamen').length + 1}` }
      : { ...base, tipo, nombre: "Nuevo Grupo", cantidadABorrar: 0 };
    
    setGruposNP([...gruposNP, nuevo]);
  };

  const eliminarCategoria = (index: number) => {
    const nuevosGrupos = [...gruposNP];
    nuevosGrupos.splice(index, 1);
    setGruposNP(nuevosGrupos);
  };

  const actualizarAtributoGrupo = (index: number, atributo: string, valor: any) => {
    const nuevosGrupos = [...gruposNP];
    nuevosGrupos[index] = { ...nuevosGrupos[index], [atributo]: valor };
    setGruposNP(nuevosGrupos);
  };

  const actualizarNota = (indexGrupo: number, indexNota: number, valor: number) => {
    const nuevosGrupos = [...gruposNP];
    const notasModificadas = [...nuevosGrupos[indexGrupo].notas];
    notasModificadas[indexNota] = valor;
    nuevosGrupos[indexGrupo].notas = notasModificadas;
    setGruposNP(nuevosGrupos);
  };

  const agregarNota = (indexGrupo: number) => {
    const nuevosGrupos = [...gruposNP];
    nuevosGrupos[indexGrupo].notas.push(0);
    setGruposNP(nuevosGrupos);
  };

  const eliminarNota = (indexGrupo: number, indexNota: number) => {
    const nuevosGrupos = [...gruposNP];
    nuevosGrupos[indexGrupo].notas.splice(indexNota, 1);
    setGruposNP(nuevosGrupos);
  };

  // Función para reordenar el arreglo al arrastrar
  const manejarReorden = (event: CustomEvent<ItemReorderEventDetail>) => {
    const gruposReordenados = event.detail.complete([...gruposNP]);
    setGruposNP(gruposReordenados);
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
        
        {/* PANEL DE RESULTADOS DOBLE (Con colores dinámicos) */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <div style={{ flex: 1, background: '#e0e0e0', color: colorTextoNP, padding: '15px', borderRadius: '12px', textAlign: 'center', transition: 'color 0.3s ease' }}>
            <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Nota Presentación</h2>
            <h1 style={{ margin: '5px 0 0 0', fontSize: '2.5rem', fontWeight: 'bold' }}>
              {notaPresentacion > 0 ? notaPresentacion.toFixed(1) : '0.0'}
            </h1>
          </div>
          
          <div style={{ flex: 1, background: colorFondoNF, color: 'white', padding: '15px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', transition: 'background 0.3s ease' }}>
            <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Nota Final</h2>
            <h1 style={{ margin: '5px 0 0 0', fontSize: '2.5rem', fontWeight: 'bold' }}>
              {notaFinal > 0 ? notaFinal.toFixed(1) : '0.0'}
            </h1>
          </div>
        </div>

        <IonButton expand="block" onClick={() => setMostrarMenuAgregar(true)} style={{ marginBottom: '20px' }}>
          + Añadir Evaluación
        </IonButton>

        <IonActionSheet
          isOpen={mostrarMenuAgregar}
          onDidDismiss={() => setMostrarMenuAgregar(false)}
          buttons={[
            { text: 'Añadir Certamen Único', handler: () => agregarCategoria('certamen') },
            { text: 'Añadir Grupo (Controles, Tareas)', handler: () => agregarCategoria('grupo') },
            { text: 'Cancelar', role: 'cancel' }
          ]}
        />

        {/* CONTENEDOR REORDENABLE */}
        <IonReorderGroup disabled={false} onIonItemReorder={manejarReorden}>
          {gruposNP.map((grupo, indexGrupo) => (
            <div key={grupo.id} style={{ marginBottom: '20px', border: '1px solid #ccc', padding: '15px', borderRadius: '8px', position: 'relative', background: 'white' }}>
              
              {/* Ícono para Arrastrar y Botón Eliminar */}
              <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', alignItems: 'center', gap: '10px', zIndex: 10 }}>
                <IonButton fill="clear" color="danger" size="small" onClick={() => eliminarCategoria(indexGrupo)} style={{ margin: 0 }}>
                  Eliminar
                </IonButton>
                <IonReorder style={{ cursor: 'grab', fontSize: '1.5rem', color: '#888' }} />
              </div>

              {/* Cabecera */}
              <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', marginTop: '20px' }}>
                <IonItem style={{ flex: 2, '--padding-start': '0' }} lines="none">
                  <IonLabel position="stacked">Nombre</IonLabel>
                  <IonInput 
                    value={grupo.nombre} 
                    onIonInput={(e) => actualizarAtributoGrupo(indexGrupo, 'nombre', e.detail.value)}
                  />
                </IonItem>
                <IonItem style={{ flex: 1, '--padding-start': '0' }} lines="none">
                  <IonLabel position="stacked">Peso %</IonLabel>
                  <IonInput 
                    type="number" 
                    value={grupo.ponderacionNP} 
                    onIonInput={(e) => actualizarAtributoGrupo(indexGrupo, 'ponderacionNP', Number(e.detail.value))}
                  />
                </IonItem>
              </div>

              {grupo.tipo === 'grupo' && (
                <IonItem style={{ marginBottom: '15px', '--padding-start': '0' }} lines="none">
                  <IonLabel position="stacked">Cantidad a borrar</IonLabel>
                  <IonInput 
                    type="number" 
                    value={grupo.cantidadABorrar} 
                    min="0"
                    max={grupo.notas.length > 0 ? grupo.notas.length - 1 : 0}
                    onIonInput={(e) => actualizarAtributoGrupo(indexGrupo, 'cantidadABorrar', Number(e.detail.value))}
                  />
                </IonItem>
              )}

              {/* Sub-sección de Notas */}
              <div style={{ paddingLeft: '10px', borderLeft: `3px solid ${grupo.tipo === 'certamen' ? '#eb445a' : '#3880ff'}` }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                  
                  {grupo.notas.map((nota: number, indexNota: number) => (
                    <div key={indexNota} style={{ display: 'flex', alignItems: 'center', background: '#f4f5f8', borderRadius: '4px', border: '1px solid #dcdce0' }}>
                      <IonInput 
                        type="number" 
                        step="0.1"
                        placeholder="0.0"
                        style={{ width: '60px', textAlign: 'center' }}
                        value={nota > 0 ? nota : ''} 
                        onIonInput={(e) => actualizarNota(indexGrupo, indexNota, parseFloat(e.detail.value!) || 0)}
                      />
                      {grupo.tipo === 'grupo' && grupo.notas.length > 1 && (
                        <IonButton fill="clear" color="danger" size="small" onClick={() => eliminarNota(indexGrupo, indexNota)} style={{ margin: 0 }}>
                          X
                        </IonButton>
                      )}
                    </div>
                  ))}
                  
                  {grupo.tipo === 'grupo' && (
                    <IonButton fill="outline" size="small" onClick={() => agregarNota(indexGrupo)}>
                      + Nota
                    </IonButton>
                  )}
                </div>
              </div>
            </div>
          ))}
        </IonReorderGroup>

        {/* SECCIÓN DEL EXAMEN FINAL */}
        <div style={{ marginBottom: '40px', border: '2px dashed #989aa2', padding: '15px', borderRadius: '8px' }}>
          <IonItem lines="none" style={{ '--padding-start': '0' }}>
            <IonLabel style={{ fontWeight: 'bold' }}>Rinde Examen Final</IonLabel>
            <IonToggle 
              checked={examen.activo} 
              onIonChange={(e) => setExamen({ ...examen, activo: e.detail.checked })} 
            />
          </IonItem>

          {examen.activo && (
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <IonItem style={{ flex: 1, '--padding-start': '0' }} lines="none">
                <IonLabel position="stacked">Nota Examen</IonLabel>
                <IonInput 
                  type="number" 
                  step="0.1"
                  value={examen.nota > 0 ? examen.nota : ''} 
                  onIonInput={(e) => setExamen({ ...examen, nota: parseFloat(e.detail.value!) || 0 })}
                />
              </IonItem>
              <IonItem style={{ flex: 1, '--padding-start': '0' }} lines="none">
                <IonLabel position="stacked">Peso %</IonLabel>
                <IonInput 
                  type="number" 
                  value={examen.ponderacion} 
                  onIonInput={(e) => setExamen({ ...examen, ponderacion: Number(e.detail.value) })}
                />
              </IonItem>
            </div>
          )}
        </div>

      </IonContent>
    </IonPage>
  );
};

export default Calculadora;