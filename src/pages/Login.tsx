import { useState } from 'react';
import { 
  IonContent, IonPage, IonInput, IonButton, 
  useIonToast, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonIcon
} from '@ionic/react';
import { logInOutline, personAddOutline } from 'ionicons/icons';
import { supabase } from '../supabaseClient';
import { useHistory } from 'react-router-dom';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [carrera, setCarrera] = useState('');
  const [cargando, setCargando] = useState(false);
  const [esRegistro, setEsRegistro] = useState(false);
  const [presentToast] = useIonToast();
  const history = useHistory();

  const mostrarMensaje = (mensaje: string, color: 'success' | 'danger') => {
    presentToast({ message: mensaje, duration: 3000, color, position: 'top' });
  };

  const iniciarSesion = async () => {
    setCargando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) mostrarMensaje(error.message, 'danger');
    else {
      mostrarMensaje('¡Bienvenido de vuelta!', 'success');
      history.push('/home'); 
    }
    setCargando(false);
  };

  const registrarse = async () => {
    if (!nombre || !carrera) return mostrarMensaje('Completa todos los datos', 'danger');
    setCargando(true);
    const { error } = await supabase.auth.signUp({
      email, password, options: { data: { nombre_completo: nombre, carrera_universitaria: carrera } }
    });
    if (error) mostrarMensaje(error.message, 'danger');
    else {
      mostrarMensaje('Cuenta creada con éxito. ¡Bienvenido!', 'success');
      setEsRegistro(false);
      setPassword(''); 
    }
    setCargando(false);
  };

  return (
    <IonPage>
      {/* Fondo con un degradado sutil */}
      <IonContent style={{ '--background': 'linear-gradient(135deg, #f4f5f8 0%, #e0e4eb 100%)' }}>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <IonCard style={{ width: '90%', maxWidth: '400px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
            
            <IonCardHeader style={{ textAlign: 'center', paddingBottom: '0' }}>
              <IonIcon 
                icon={esRegistro ? personAddOutline : logInOutline} 
                style={{ fontSize: '3rem', color: '#3880ff', marginBottom: '10px' }} 
              />
              <IonCardTitle style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                {esRegistro ? 'Crear Cuenta' : 'Bienvenido'}
              </IonCardTitle>
              <p style={{ color: '#666', marginTop: '5px' }}>
                {esRegistro ? 'Ingresa tus datos académicos' : 'Ingresa para ver tu progreso'}
              </p>
            </IonCardHeader>

            <IonCardContent style={{ paddingTop: '20px' }}>
              
              {esRegistro && (
                <>
                  {/* INPUTS MODERNOS: label y labelPlacement evitan el choque visual */}
                  <IonInput 
                    label="Nombre Completo" labelPlacement="floating" fill="outline"
                    placeholder="Ej: Felipe Heredia" value={nombre}
                    onIonInput={e => setNombre(e.detail.value!)} style={{ marginBottom: '15px' }}
                  />
                  <IonInput 
                    label="Carrera" labelPlacement="floating" fill="outline"
                    placeholder="Ej: Ingeniería Civil" value={carrera}
                    onIonInput={e => setCarrera(e.detail.value!)} style={{ marginBottom: '15px' }}
                  />
                </>
              )}

              <IonInput 
                type="email" label="Correo Electrónico" labelPlacement="floating" fill="outline"
                placeholder="ejemplo@udd.cl" value={email}
                onIonInput={e => setEmail(e.detail.value!)} style={{ marginBottom: '15px' }}
              />

              <IonInput 
                type="password" label="Contraseña" labelPlacement="floating" fill="outline"
                placeholder="Mínimo 6 caracteres" value={password}
                onIonInput={e => setPassword(e.detail.value!)} style={{ marginBottom: '25px' }}
              />

              {esRegistro ? (
                <>
                  <IonButton expand="block" shape="round" onClick={registrarse} disabled={cargando}>
                    {cargando ? 'Registrando...' : 'Confirmar Registro'}
                  </IonButton>
                  <IonButton expand="block" fill="clear" shape="round" onClick={() => setEsRegistro(false)} disabled={cargando}>
                    Volver al inicio de sesión
                  </IonButton>
                </>
              ) : (
                <>
                  <IonButton expand="block" shape="round" onClick={iniciarSesion} disabled={cargando}>
                    {cargando ? 'Cargando...' : 'Iniciar Sesión'}
                  </IonButton>
                  <IonButton expand="block" fill="outline" shape="round" onClick={() => setEsRegistro(true)} disabled={cargando} style={{ marginTop: '10px' }}>
                    Crear Cuenta Nueva
                  </IonButton>
                </>
              )}

            </IonCardContent>
          </IonCard>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;