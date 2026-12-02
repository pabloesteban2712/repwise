# Spec — Entrenamiento para programadores

## Arquitectura

- Una aplicación Next.js con App Router; no habrá un backend separado.
- Las páginas de lectura obtienen los datos desde la base de datos en el servidor (SSR cuando la pantalla deba reflejar datos actuales).
- React y TypeScript componen la interfaz; solo las zonas interactivas usan componentes de cliente.
- Los Route Handlers funcionan como controllers: validan HTTP, invocan services y devuelven respuestas.
- Los services contienen los casos de uso: crear el perfil de aprendizaje, generar y avanzar roadmaps, proponer rutinas y gestionar el coach conversacional.
- Una capa de acceso a datos encapsula las consultas y escrituras a PostgreSQL.
- AI SDK y Vercel AI Gateway se usan exclusivamente desde el servidor. Roadmaps, tareas y mensajes se validan y persisten antes de reflejar cambios duraderos en la interfaz.
- Validar entradas y salidas de IA antes de guardar o renderizar.
- Acceso por email y contraseña para guardar el progreso asociado a una cuenta; la contraseña se almacena como hash y la sesión viaja en una cookie HttpOnly firmada.
- Permitir continuar como invitado. Cada elección de invitado crea una identidad nueva desde cero; el progreso queda asociado a ese navegador y no se sincroniza entre dispositivos.
- Despliegue en Vercel. PostgreSQL se conectará mediante un proveedor compatible del Marketplace de Vercel (por ejemplo, Neon); las credenciales se configuran como variables de entorno.
- UI con Tailwind CSS y shadcn/ui adaptados al producto.

### Flujo de lectura SSR

`Página de Next.js (servidor) → service → repositorio/consultas PostgreSQL → datos renderizados en HTML`

### Flujo de creación del roadmap

`Perfil y objetivo → Roadmap Service → AI SDK/Gateway → roadmap y tareas validados → PostgreSQL → página SSR`

### Flujo del coach

`Chat → Controller (Route Handler) → Coach Service → contexto del perfil, roadmap y progreso desde PostgreSQL → AI SDK/Gateway (respuesta en streaming) → guardar conversación`

### Organización

```text
src/
  app/                       # Páginas SSR y controllers de Next.js
  components/ui/              # Componentes compartidos de shadcn/ui
  features/
    auth/                    # Registro, inicio de sesión y acceso de invitado
    dashboard/                # Composición principal de la app
    roadmaps/                 # Roadmaps, etapas, tareas y desbloqueos
    codewars/                 # Katas externas, verificación y puntos extra
    codeLab/                  # Retos propios generados por el coach
    coach/                    # Chat contextual y streaming
    training/                 # Sesiones, calendario y progreso
  lib/                        # Utilidades y conexión compartida a datos
```

## Forma de trabajar

- Usar camelCase para archivos y funciones cuando la convención del framework lo permita.
- Nombrar componentes React en PascalCase; conservar nombres obligatorios de Next.js como `page.tsx` y `route.ts`.
- Aplicar Single Responsibility Principle cuando aporte claridad.
- Evitar sobreingeniería, capas, abstracciones y dependencias que no resuelvan una necesidad actual.
- Mantener controllers delgados y lógica de negocio en services.
- Implementar cada flujo completo, incluidos estados de carga y error.
- Priorizar pruebas de los flujos principales: generar y persistir roadmap; desbloquear la siguiente tarea; guardar y cargar el contexto del coach.
- No añadir funcionalidades fuera del MVP sin revisar primero el alcance.

## Producto

Un gimnasio de programación con una meta profesional. La persona indica su experiencia y en qué quiere convertirse; la IA crea un roadmap inicial por etapas y lo convierte en tareas de práctica acordes a su nivel. Completar tareas hace avanzar el roadmap. Un coach conversacional ayuda a resolver dudas y ajustar el entrenamiento usando ese contexto.

## Funciones del MVP

1. **Acceso:** registrarse o iniciar sesión con email y contraseña, o continuar como invitado con una identidad nueva.
2. **Roadmap y progreso:** indicar experiencia actual y elegir una ruta profesional (por ejemplo, desarrollo full stack, backend, ingeniería de datos o apps móviles). La IA crea un roadmap de 6 a 8 etapas, con 3 o 4 tareas por etapa, que se presenta como un mapa visual interactivo. Al completar todas las tareas se puede descargar un certificado/insignia vectorial SVG. El usuario avanza por él al completar tareas.
3. **Mis tareas y coach:** apartado separado con las tareas disponibles, bloqueadas y completadas y el calendario de actividad. Un botón flotante persistente abre el coach conversacional en cualquier vista; responde en streaming con contexto del perfil, roadmap y progreso. Si el usuario pide una ruta nueva, el coach la genera con IA y la activa; las rutas anteriores quedan guardadas y se pueden volver a activar desde el selector, conservando su progreso.
4. **Retos Codewars:** verificar una kata ya completada consultando el perfil público de Codewars. Cada kata da puntos según su rango y solo se recompensa una vez; el total y los retos verificados se guardan en PostgreSQL. Como la API pública no autentica al propietario del perfil indicado, la integración verifica el reto contra ese usuario público, pero no prueba la titularidad de la cuenta.
5. **Code Lab:** pedir al coach retos propios de Python o JavaScript, con pruebas automáticas privadas persistidas en PostgreSQL. Se ejecutan en Judge0 CE con límites de recursos y red desactivada; los puntos se otorgan una sola vez cuando pasan todas las pruebas.

## Datos principales

- **Career path option:** sugerencia de meta profesional generada por IA.
- **Account:** email y hash de contraseña para identidad persistente.
- **Profile:** nivel/experiencia, objetivo profesional y preferencias de aprendizaje de la identidad autenticada o invitada.
- **Roadmap:** perfil, objetivo, estado y versión del plan generado.
- **Stage/task:** roadmap, orden, competencias, dificultad, requisitos y estado de desbloqueo.
- **Training session:** tareas practicadas, tiempo y fechas; consultable por día para el calendario.
- **Conversation/message:** historial del coach asociado al perfil para mantener contexto entre visitas.
- **Codewars profile/completion:** nombre de usuario público vinculado, kata verificada, fecha y puntos otorgados.
- **Code challenge:** reto del usuario generado por IA, lenguaje, código inicial, casos de prueba privados y estado/puntos al completar.

Los objetivos sugeridos, los roadmaps y las tareas son contenido generado por IA y persistido en PostgreSQL. No se limita el camino de aprendizaje a una lista fija de lenguajes.

## Uso de serverless para el coach

El chat usa un Route Handler de Next.js desplegado como función serverless y transmite la respuesta progresivamente. Las funciones pueden escalar automáticamente para atender peticiones simultáneas, pero el escalado tiene límites y no elimina los límites del modelo, el coste por uso ni la capacidad de la base de datos. Se deben validar entradas, limitar el tamaño del contexto y aplicar límites de uso antes de abrir el producto a más usuarios.

## Stack

Next.js, React, TypeScript, Node.js, PostgreSQL (proveedor conectado desde Vercel Marketplace), Tailwind CSS, shadcn/ui, AI SDK, Vercel AI Gateway y Vercel.

## Fuera del MVP

Verificación y recuperación por email, sincronización del progreso invitado con una cuenta, editor de código ejecutable, revisión automática de repositorios, red social, rankings e integración con GitHub.
