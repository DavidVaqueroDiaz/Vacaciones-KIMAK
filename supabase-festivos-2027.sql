-- ============================================================
--  FESTIVOS 2027 — Calendario Laboral KIMAK
--  Sacados del PDF "Calendario Laboral KIMAK - 2027" que pasó la empresa.
--  Ejecútalo UNA vez en Supabase -> SQL Editor.
--
--  Entre paréntesis, el tipo según la leyenda del calendario. En la
--  aplicación todos se comportan igual: no gastan días de vacaciones y no
--  cuentan horas. Los "no laborables" del 24 y el 31 de diciembre van aquí
--  por eso mismo, aunque en el calendario tengan su propio color.
--
--  Tres caen en fin de semana (1 de mayo, 15 de agosto y 25 de diciembre),
--  así que no cambian nada; se dejan para que la lista sea la oficial.
-- ============================================================

insert into festivos (fecha, nombre) values
  ('2027-01-01', 'Año Nuevo'),                    -- nacional   · viernes
  ('2027-01-06', 'Reyes'),                        -- nacional   · miércoles
  ('2027-02-09', 'Festivo local'),                -- local      · martes
  ('2027-03-19', 'San José'),                     -- autonómico · viernes
  ('2027-03-25', 'Jueves Santo'),                 -- autonómico · jueves
  ('2027-03-26', 'Viernes Santo'),                -- nacional   · viernes
  ('2027-05-01', 'Día del Trabajo'),              -- nacional   · sábado
  ('2027-05-17', 'Letras Galegas'),               -- autonómico · lunes
  ('2027-06-24', 'San Juan'),                     -- local      · jueves
  ('2027-08-15', 'Asunción'),                     -- nacional   · domingo
  ('2027-10-12', 'Fiesta Nacional'),              -- nacional   · martes
  ('2027-11-01', 'Todos los Santos'),             -- nacional   · lunes
  ('2027-12-06', 'Constitución'),                 -- nacional   · lunes
  ('2027-12-08', 'Inmaculada'),                   -- nacional   · miércoles
  ('2027-12-24', 'Nochebuena (no laborable)'),    -- no laborable · viernes
  ('2027-12-25', 'Navidad'),                      -- nacional   · sábado
  ('2027-12-31', 'Nochevieja (no laborable)')     -- no laborable · viernes
on conflict (fecha) do nothing;

-- Para comprobar que han entrado los 17:
--   select fecha, nombre from festivos where fecha >= '2027-01-01'
--    and fecha <= '2027-12-31' order by fecha;
