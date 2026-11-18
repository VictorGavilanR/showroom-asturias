
---
name: git-workflow
description: Gestiona el flujo de trabajo Git y GitHub del proyecto Showroom Asturias. Utilizar cuando se creen ramas, se realicen commits, se sincronicen cambios, se preparen Pull Requests o se revisen modificaciones.
---

# Git Workflow — Showroom Asturias

## 1. Ramas principales

- `main`: rama estable del proyecto.
- `feat/nombre`: nuevas funcionalidades.
- `fix/nombre`: correcciones de errores.
- `refactor/nombre`: refactorizaciones.
- `docs/nombre`: documentación.

## 2. Reglas obligatorias

1. Nunca trabajar directamente sobre `main`.
2. Nunca realizar commits directamente sobre `main`.
3. Nunca hacer push directamente a `main`.
4. Cada funcionalidad debe desarrollarse en su propia rama.
5. No mezclar funcionalidades independientes en un mismo commit.
6. Mantener los commits pequeños y descriptivos.
7. No sobrescribir cambios existentes del usuario.
8. No utilizar `git reset --hard`, `git push --force` o comandos destructivos sin autorización explícita.
9. No resolver conflictos automáticamente sin analizar las diferencias.
10. No incorporar cambios a `main` sin revisión humana.

## 3. Flujo de trabajo

### Antes de comenzar

1. Ejecutar `git status`.
2. Identificar la rama actual.
3. Revisar los cambios pendientes.
4. Actualizar la referencia de `main` con `git fetch origin`.
5. Crear una nueva rama basada en `origin/main`.

Ejemplo:

`git switch -c feat/building-viewer origin/main`

### Durante el desarrollo

1. Trabajar exclusivamente en la rama correspondiente.
2. Revisar los archivos modificados.
3. Ejecutar las comprobaciones necesarias.
4. Preparar commits descriptivos.

Formato:

`feat: add building viewer`
`fix: correct apartment selection`
`refactor: simplify building components`
`docs: update project architecture`

### Al finalizar

1. Revisar `git diff`.
2. Verificar que no existan cambios ajenos a la tarea.
3. Ejecutar las pruebas y validaciones.
4. Crear el commit.
5. Subir la rama de funcionalidad a GitHub.
6. Preparar un Pull Request hacia `main`.
7. Entregar un resumen de los cambios realizados.

## 4. Pull Requests

Cada Pull Request debe incluir:

- Objetivo de la funcionalidad.
- Resumen de cambios.
- Archivos principales modificados.
- Pruebas realizadas.
- Posibles riesgos o consideraciones.

Claude puede preparar y subir una rama de funcionalidad, pero no debe aprobar ni fusionar el Pull Request.

La incorporación a `main` corresponde al usuario.

## 5. Seguridad

- Nunca incluir credenciales, tokens o secretos en commits.
- No modificar `.gitignore` para incorporar archivos sensibles.
- No eliminar ramas sin autorización.
- No descartar cambios locales del usuario.
- Ante cualquier conflicto, detenerse, analizar y explicar las alternativas.

## 6. Principio fundamental

El usuario mantiene el control del repositorio.

Claude desarrolla, verifica y prepara Pull Requests. El usuario revisa y decide cuándo integrar los cambios.
