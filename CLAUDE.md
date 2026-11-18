# CLAUDE.md — Showroom Asturias

## 1. Descripción del proyecto

**Showroom Asturias** es una plataforma web de visualización inmobiliaria interactiva.

### Objetivo

Permitir que los usuarios exploren el edificio de forma visual e inmersiva para que la compra sea más efectiva y se retenga la atención del futuro comprador.

### Funcionalidades previstas

- Renders arquitectónicos.
- Vídeos generados a partir de los renders.
- Recorridos 360° de los pisos.
- Visualización mejorada de los planos.
- Canal de contacto sencillo y directo.

El proyecto se desarrollará de forma progresiva, priorizando una arquitectura organizada, mantenible y escalable.

## 2. Stack tecnológico

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui

## 3. Arquitectura frontend

Se utiliza **Feature-Sliced Design (FSD) simplificado**.

### Estructura de capas

| Capa        | Responsabilidad                                          |
| ----------- | -------------------------------------------------------- |
| `app/`      | Configuración general, proveedores, estilos y rutas.     |
| `pages/`    | Composición de las páginas.                              |
| `widgets/`  | Bloques completos de interfaz.                           |
| `features/` | Funcionalidades e interacciones con el usuario.          |
| `entities/` | Entidades y lógica de dominio.                           |
| `shared/`   | Componentes, utilidades, hooks y recursos reutilizables. |

### Reglas arquitectónicas

1. Mantener responsabilidades claramente separadas.
2. No mezclar lógica de negocio con componentes de presentación.
3. Respetar las dependencias entre capas de FSD.
4. Evitar dependencias circulares.
5. No crear abstracciones innecesarias.
6. No crear carpetas o módulos vacíos sin una necesidad real.
7. Cada funcionalidad debe tener una ubicación claramente definida.
8. Favorecer componentes pequeños, reutilizables y con responsabilidades específicas.

### Reglas de importación

1. Cada slice o segmento expone su API pública mediante un archivo de barril (`index.ts`).
2. Entre módulos distintos, importar siempre desde el barril usando el alias `@/` (apunta a `src/`).
   - Correcto: `import { HomePage } from '@/pages/home'`
   - Incorrecto: `import { HomePage } from '../../pages/home/ui/HomePage'`
3. No usar rutas relativas que suban de carpeta (`../`) para cruzar módulos.
4. Dentro de un mismo slice, usar rutas relativas cortas (`./`) y no importar el propio barril, para evitar dependencias circulares.
5. El alias está configurado en `apps/web/tsconfig.app.json` (`paths`) y en `apps/web/vite.config.ts` (`resolve.alias`); ambos deben mantenerse sincronizados.

## 4. Sistema de diseño

- Usar **shadcn/ui** como base de componentes.
- Usar **Tailwind CSS** para los estilos.
- Mantener la consistencia visual en toda la aplicación.
- Centralizar colores, tipografías, radios y demás tokens de diseño.
- Evitar estilos arbitrarios y la duplicación de componentes.
- Antes de crear un componente nuevo, comprobar si ya existe uno reutilizable.

## 5. Forma de trabajo

- Trabajar de forma incremental.
- Analizar antes de implementar.
- Explicar las decisiones arquitectónicas.
- No modificar archivos ajenos a la tarea sin justificación.
- No instalar dependencias sin explicar previamente su utilidad.
- No implementar funcionalidades que no hayan sido solicitadas.
- Priorizar soluciones simples y mantenibles.

## 6. Documentación

- Las decisiones arquitectónicas importantes deben documentarse en `docs/`.
- La documentación debe mantenerse sincronizada con la implementación real.

## 7. Principio fundamental

> La prioridad es construir una aplicación bien organizada, comprensible y escalable, evitando la complejidad innecesaria.
>
> No implementar soluciones sobredimensionadas para problemas que todavía no existen.

## Git y control de versiones

El proyecto utiliza Git y GitHub.

Se debe seguir obligatoriamente la Skill `git-workflow`
para todas las operaciones relacionadas con Git.

Nunca trabajar directamente sobre main.

Todos los cambios deben pasar por ramas independientes
y Pull Requests revisados por el usuario.

Claude no tiene autorización para fusionar Pull Requests.
