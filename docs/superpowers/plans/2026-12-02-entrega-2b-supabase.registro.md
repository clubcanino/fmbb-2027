# SDD ledger — plan: docs/superpowers/plans/2026-12-02-entrega-2b-supabase.md
Task 1-4: complete (SQL aplicado y PRUEBAS OK en el panel; app lee de Supabase; entrada y Publicar; cuentas). Ruling: flujo de entrada implícito y supabase-js como script clásico (el UMD no deja global con import()). Ruling: correo por Resend (SMTP propio) configurado en el panel.
Final review: revisor independiente (Opus): 0 Critical, 9 Important, 11 Minor.
Final: fixed I-1 listener de sesión repintaba otras pantallas — solo repinta en admin; listar() comprueba que sigue en cuentas
Final: fixed I-2 Publicar doble — estado.publicando; recargarDatos fuera del try
Final: fixed I-3 campeonato no contrastado — aplicar_accion exige salida del campeonato; puede_operar(campeonato, disciplina); perfil.campeonato_id; pruebas SQL
Final: fixed I-4 termina pasaba a pista otra disciplina — filtro por disciplina y fase; prueba SQL
Final: fixed I-5 ausentes incoherentes — importar rechaza dos salidas vivas con el mismo orden; estado 'anulada' + admin_anula_salida + botón Anular en ausentes
Final: fixed I-6 admin podía quitarse el rol — admin_perfil no toca la propia cuenta ni deja la app sin admin; UI sin botón en la propia fila y con confirmación
Final: fixed I-7 sin valor anterior — importar guarda los «antes» de cada cambio; admin_perfil registra en accion
Final: fixed I-8 correo sin confirmar — correo_confirmado() en mi_perfil/es_admin/tiene_perfil/puede_operar
Final: fixed I-9 pruebas SQL — ascenso, jefe cambiando de país, anon sin perfiles/acciones, campeonato que no cuadra, termina con dos disciplinas
Final: fixed Minor 2, 3, 4, 6 (error del enlace, «aún no ha entrado», mensaje que se quedaba, un jefe por país con índice único)
Final: minor (deferred): Minor 1 el aviso «datos de ejemplo» se oculta al cambiar de idioma o de red; antes de febrero, mostrar «sin datos» en vez del ejemplo
Final: minor (deferred): Minor 5 disciplinas del alta solo las del campeonato actual
Final: minor (deferred): Minor 7 (hecho: revoke all + default privileges), Minor 8 p_id inexistente deja la pantalla en blanco, Minor 9 copia de datos del SW se borra con cada versión, Minor 10 fase sensible a mayúsculas en unique(binomio_id, fase), Minor 11 columna campeonato.actual (ahora se usa en admin_perfil)
Final: Ruling: retiradas por jefes de equipo quedan para la fase 3 (la especificación las nombra; el plan 2b solo pide proponer correcciones) — coste si falla: un jefe de equipo tendrá que pedir la retirada al administrador en febrero
