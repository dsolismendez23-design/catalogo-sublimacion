# Actualizar el catálogo del celular cuando cambia el Drive

El script `Codigo.gs` corre en Google, cada 5 minutos, aunque la computadora esté apagada.
Si ve un diseño nuevo o modificado en **CATALOGO MODATELAS**, le pide a GitHub que publique.
El diseño aparece en el celular en unos 5 a 10 minutos.

Se instala una sola vez. Use la cuenta de Google que ve la carpeta del catálogo
(la suya o la de MODATEX Sublimado).

## 1. Crear la llave de GitHub
1. Abra https://github.com/settings/personal-access-tokens/new (cuenta **dsolismendez23-design**).
2. **Token name:** `Catalogo Drive`.
3. **Expiration:** la fecha más lejana que permita, o **No expiration** si aparece.
4. **Repository access:** *Only select repositories* → elija **catalogo-sublimacion**.
5. **Permissions → Repository permissions → Actions:** cambie a **Read and write**.
6. Presione **Generate token** y **copie** la llave (empieza con `github_pat_`).
   No la envíe por chat ni WhatsApp: solo se pega en el paso 2.4.

## 2. Crear el script en Google
1. Abra https://script.google.com y presione **Nuevo proyecto**.
2. Arriba, cambie "Proyecto sin título" por `Catálogo Sublimación - publicar`.
3. Borre todo lo que hay en el editor, pegue el contenido completo de `Codigo.gs` y presione **Guardar** (💾).
4. A la izquierda, **⚙ Configuración del proyecto** → abajo **Propiedades de la secuencia de comandos** →
   **Agregar propiedad**: nombre `GITHUB_TOKEN`, valor: la llave copiada. Presione **Guardar**.

## 3. Probar e instalar
Vuelva al editor (**< >** a la izquierda). En la lista de arriba, junto a **Ejecutar**, elija la función y presione **Ejecutar**:

1. **probarDeteccion** — la primera vez pide permisos: *Revisar permisos* → elija la cuenta →
   "Google no verificó esta app" → **Configuración avanzada** → **Ir a Catálogo Sublimación - publicar** → **Permitir**.
   (El aviso es normal: el script es suyo.) Abajo debe listar diseños del catálogo.
2. **probarPublicar** — debe decir "GitHub recibió la orden".
3. **instalar** — debe decir "Listo: revisará la carpeta cada 5 minutos".

## Si algo falla
- En **Ejecuciones** (ícono ☰▶ a la izquierda) se ve cada revisión y su resultado.
- "GitHub rechazó la llave": la llave venció o se copió mal. Cree otra (paso 1) y reemplace `GITHUB_TOKEN`.
- Se quedan como respaldo: la tarea de Windows de cada hora y el horario propio de GitHub.
  Esos también publican diseños **borrados**, que el script no detecta.
