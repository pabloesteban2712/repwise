# Repwise

App de entrenamiento para programadores: la persona indica su experiencia y meta profesional, recibe un roadmap con tareas progresivas y puede apoyarse en un coach de IA contextual.

## Empezar

1. Instala dependencias con `npm install`.
2. Copia `.env.example` a `.env.local`.
3. Configura `DATABASE_URL` con la URL de PostgreSQL (Neon recomendado para Vercel Marketplace).
4. Ejecuta los SQL de `database/migrations` en orden en la base de datos. Las rutas profesionales sugeridas se generan y guardan con IA en la primera visita.
5. Añade `AI_GATEWAY_API_KEY` para habilitar la generación de rutas, roadmaps y respuestas del coach. `AI_GATEWAY_MODEL` es opcional; por defecto se usa `openai/gpt-4.1-mini`.
6. Ejecuta `npm run dev` y abre http://localhost:3000.

No compartas ni subas `.env.local` al repositorio.

## Comandos

- `npm run dev`: servidor local
- `npm run lint`: ESLint
- `npm test`: pruebas principales
- `npm run build`: build de producción

## Estructura

- `src/app`: páginas SSR y controllers de Next.js.
- `src/features/roadmaps`: perfil, generación del roadmap, etapas y tareas progresivas.
- `src/features/codewars`: katas verificadas y puntos extra por rango.
- `src/features/codeLab`: retos generados por el coach y práctica de código.
- `src/features/coach`: conversación contextual en streaming.
- `src/features/training`: calendario de actividad.
- `src/features/dashboard`: composición principal.
- `src/lib`: conexión a PostgreSQL e identidad anónima.
- `database/migrations`: esquema PostgreSQL y catálogo inicial.

La sección **Retos Codewars** consulta el perfil público de Codewars y concede puntos una sola vez por kata verificada. Si ya tenías las migraciones anteriores aplicadas, ejecuta `database/migrations/005_codewars_rewards.sql` en Neon antes de iniciar la app.

Los roadmaps nuevos contienen entre 6 y 8 etapas, con 3 o 4 tareas por etapa. Al completarlos, se puede descargar un certificado SVG. **Code Lab** guarda retos propios generados por el coach; aplica también `database/migrations/006_code_lab.sql`, `database/migrations/007_code_lab_solutions.sql` y `database/migrations/008_shared_points.sql` y `database/migrations/009_roadmap_task_points.sql` en ese orden. Cada tarea del roadmap completada añade 25 puntos al total común. Codewars y Code Lab comparten el saldo; las soluciones descuentan de ambos. Las soluciones quedan ocultas hasta desbloquearlas por 25 puntos. El código y los inputs de prueba se envían a Judge0 CE para compilarlos en un entorno aislado. Configura `JUDGE0_API_KEY` solo si el endpoint requiere autenticación.

## Arquitectura

La página consulta el perfil, roadmap y progreso desde PostgreSQL durante el render del servidor. Los Route Handlers actúan como controllers; services coordinan IA y lógica de negocio y los repositorios encapsulan SQL. El chat usa un Route Handler que transmite la respuesta y guarda el historial. El roadmap y las conversaciones se asocian a una cookie anónima HttpOnly; no hay cuentas ni sincronización entre navegadores.
