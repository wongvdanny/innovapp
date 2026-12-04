// Sectores de Innovapp Clínica: tarjetas de /clinicas, select del formulario de demo y
// subpáginas /clinicas/[sector]. Solo funciones implementadas en el producto.

export type SlugSector = 'dental' | 'estetica' | 'fisioterapia' | 'psicologia' | 'accidentes-trafico' | 'general'

export type SectorClinica = {
  slug: SlugSector
  /** Nombre corto: tarjetas, select del formulario y asunto del email. */
  nombre: string
  /** Texto de la tarjeta en /clinicas. */
  resumen: string
  h1: string
  seoTitle: string
  seoDescription: string
  intro: string
  /** Motivos de consulta habituales (administrativos: el agente nunca hace triaje clínico). */
  motivos: string[]
  /** Flujo típico, paso a paso. */
  flujo: string[]
  destacados: { titulo: string; texto: string }[]
}

export const SECTORES_CLINICA: SectorClinica[] = [
  {
    slug: 'dental',
    nombre: 'Dental',
    resumen: 'Presupuestos por tratamiento con firma online, sillón como recurso, derivación a laboratorio y revisión a los 6 meses.',
    h1: 'Software para clínicas dentales con agente de IA por WhatsApp',
    seoTitle: 'Software para clínicas dentales con IA | Innovapp Clínica',
    seoDescription: 'Agenda por sillón, presupuestos con firma online, pago a plazos, derivación a laboratorio y un agente de IA que da citas por WhatsApp. Pago único por licencia.',
    intro: 'Agenda por profesional y sillón, presupuestos que el paciente firma desde el móvil y un agente de IA que atiende el WhatsApp de la clínica mientras recepción atiende a quien está delante.',
    motivos: ['Primera visita', 'Urgencia por dolor', 'Limpieza', 'Ortodoncia', 'Implantes'],
    flujo: [
      'El paciente escribe por WhatsApp y el agente le ofrece huecos reales.',
      'Antes de la cita recibe el formulario de alta y la anamnesis por enlace, con firma en el móvil.',
      'Tras la valoración, el presupuesto por tratamiento le llega por enlace y lo acepta con su firma.',
      'Se factura por plazos a medida que avanza el tratamiento.',
      'A los 6 meses, la revisión se le propone sola.',
    ],
    destacados: [
      { titulo: 'Presupuesto por tratamiento', texto: 'PDF con la marca de la clínica, versiones y aceptación con firma online desde el móvil.' },
      { titulo: 'Pago a plazos facturado por partes', texto: 'Un presupuesto aceptado se factura en varios plazos, sin rehacer conceptos.' },
      { titulo: 'El sillón como recurso', texto: 'La agenda reserva profesional y sillón a la vez y no permite la doble reserva.' },
      { titulo: 'Derivación a laboratorio o protésico', texto: 'Las derivaciones quedan en el caso del paciente, con su seguimiento.' },
      { titulo: 'Revisión automática a los 6 meses', texto: 'El aviso de revisión periódica sale solo, respetando la franja horaria.' },
    ],
  },
  {
    slug: 'estetica',
    nombre: 'Estética y medicina estética',
    resumen: 'Bonos que se descuentan solos, consentimiento por tratamiento, fotos de antes y después y cabina como recurso.',
    h1: 'Software para centros de estética y medicina estética con agente de IA por WhatsApp',
    seoTitle: 'Software para centros de estética con IA | Innovapp Clínica',
    seoDescription: 'Bonos de sesiones, consentimiento por tratamiento, fotos de antes y después, cabina como recurso y un agente de IA en WhatsApp. Pago único por licencia.',
    intro: 'Bonos que se descuentan solos, consentimientos por tratamiento y fotos de antes y después en la ficha, con un agente de IA que contesta el WhatsApp del centro.',
    motivos: ['Valoración', 'Tratamiento facial', 'Tratamiento corporal', 'Láser'],
    flujo: [
      'La clienta pide cita por WhatsApp para una valoración.',
      'Recibe el formulario y el consentimiento del tratamiento por enlace y los firma en el móvil.',
      'En la valoración se hacen las fotos de antes y se le ofrece un bono de sesiones.',
      'Cada sesión descuenta el bono sola y, cuando quedan pocas, se le avisa.',
      'Al terminar, se comparan las fotos y se le pide una reseña.',
    ],
    destacados: [
      { titulo: 'Bonos que se descuentan solos', texto: 'Cada sesión realizada descuenta el bono, con aviso cuando quedan pocas y fecha de caducidad.' },
      { titulo: 'Consentimiento por tratamiento', texto: 'Nunca premarcado y versionado: siempre sabes qué versión firmó cada clienta.' },
      { titulo: 'Fotos de antes y después', texto: 'Comparadas lado a lado en la ficha, con su fecha.' },
      { titulo: 'La cabina como recurso', texto: 'La agenda reserva profesional y cabina, sin dobles reservas.' },
      { titulo: 'Petición de reseña', texto: 'Un aviso automático después de la cita realizada.' },
    ],
  },
  {
    slug: 'fisioterapia',
    nombre: 'Fisioterapia',
    resumen: 'Bonos y sesiones periódicas, mutuas y aseguradoras con cierre mensual y derivaciones recibidas de médicos.',
    h1: 'Software para clínicas de fisioterapia con agente de IA por WhatsApp',
    seoTitle: 'Software para clínicas de fisioterapia con IA | Innovapp Clínica',
    seoDescription: 'Bonos de sesiones, citas periódicas, cierre mensual por mutua o aseguradora, derivaciones de médicos y un agente de IA en WhatsApp. Pago único por licencia.',
    intro: 'Sesiones periódicas, bonos y mutuas con cierre mensual, con un agente de IA que mueve citas por WhatsApp sin que nadie tenga que coger el teléfono.',
    motivos: ['Lesión', 'Dolor crónico', 'Fisioterapia deportiva', 'Suelo pélvico', 'Rehabilitación'],
    flujo: [
      'El paciente llega derivado por un médico o escribe por WhatsApp.',
      'Rellena el formulario de alta por enlace antes de la primera sesión.',
      'Se le asignan sesiones periódicas y, si quiere, un bono.',
      'Los recordatorios salen solos y puede mover la cita por WhatsApp.',
      'A final de mes, las sesiones de cada mutua o aseguradora se facturan juntas.',
    ],
    destacados: [
      { titulo: 'Bonos de sesiones', texto: 'Se descuentan solos al realizar la sesión, con aviso cuando quedan pocas.' },
      { titulo: 'Sesiones periódicas', texto: 'Citas repetidas para un tratamiento, con sus recordatorios.' },
      { titulo: 'Mutuas y aseguradoras', texto: 'Cierre mensual por pagador: una factura con todas las sesiones del periodo.' },
      { titulo: 'Derivaciones recibidas', texto: 'Registra quién deriva a cada paciente y su seguimiento en el caso.' },
    ],
  },
  {
    slug: 'psicologia',
    nombre: 'Psicología',
    resumen: 'Confidencialidad reforzada: sin transcripciones, motivo oculto en los avisos y sesiones online o presenciales.',
    h1: 'Software para consultas de psicología con agente de IA por WhatsApp',
    seoTitle: 'Software para consultas de psicología con IA | Innovapp Clínica',
    seoDescription: 'Agenda de sesiones online o presenciales, confidencialidad reforzada sin transcripciones y un agente de IA que gestiona citas por WhatsApp. Pago único por licencia.',
    intro: 'Agenda de sesiones online o presenciales con la confidencialidad reforzada: el agente gestiona citas, no guarda transcripciones y los avisos no muestran el motivo.',
    motivos: ['Primera consulta', 'Terapia individual', 'Terapia de pareja', 'Terapia infantil'],
    flujo: [
      'El paciente pide una primera consulta por WhatsApp o desde la web.',
      'Recibe el formulario de alta y el consentimiento por enlace, con firma en el móvil.',
      'Elige sesión presencial u online; en las online, el enlace de la videollamada va en el aviso.',
      'Los recordatorios no muestran el motivo de la consulta.',
      'Facturación de las sesiones, también por bonos.',
    ],
    destacados: [
      { titulo: 'Sin transcripciones', texto: 'El agente no guarda las conversaciones: guardar transcripciones viene desactivado.' },
      { titulo: 'Motivo oculto en los avisos', texto: 'Recordatorios y mensajes no incluyen el motivo de la consulta.' },
      { titulo: 'Online o presencial', texto: 'Cada cita indica su modalidad y, si es online, el enlace de la videollamada.' },
      { titulo: 'Acceso mínimo por rol', texto: 'Quien factura no ve los datos clínicos.' },
    ],
  },
  {
    slug: 'accidentes-trafico',
    nombre: 'Accidentes de tráfico y trauma',
    resumen: 'Aseguradora con nº de siniestro, asignación por código postal, informes PDF y facturación mensual a la aseguradora.',
    h1: 'Software para clínicas de accidentes de tráfico con agente de IA por WhatsApp',
    seoTitle: 'Software para clínicas de accidentes de tráfico | Innovapp Clínica',
    seoDescription: 'Casos con nº de siniestro, especialista por zona, informes PDF, rehabilitación y facturación mensual a la aseguradora, con un agente de IA en WhatsApp.',
    intro: 'Del accidente al alta: casos con su aseguradora y nº de siniestro, especialista asignado por zona, informes en PDF y facturación mensual a cada aseguradora.',
    motivos: ['Accidente de tráfico', 'Revisión del especialista', 'Informe', 'Rehabilitación'],
    flujo: [
      'El lesionado contacta tras el accidente por WhatsApp, teléfono o la web.',
      'Rellena el formulario de alta con los datos del accidente y la aseguradora.',
      'Se le asigna especialista según su código postal.',
      'El especialista emite el informe en PDF con su nº de colegiado.',
      'Sigue la rehabilitación y, a final de mes, se factura a la aseguradora.',
    ],
    destacados: [
      { titulo: 'Aseguradora y nº de siniestro', texto: 'Cada caso guarda la aseguradora y su referencia externa.' },
      { titulo: 'Asignación por código postal', texto: 'El especialista o la sede se asignan solos según la zona del paciente.' },
      { titulo: 'Informes en PDF', texto: 'Con la marca del centro y el nº de colegiado del profesional.' },
      { titulo: 'Facturación mensual a la aseguradora', texto: 'Cierre mensual por pagador con todas las citas realizadas.' },
    ],
  },
  {
    slug: 'general',
    nombre: 'General y especialidades',
    resumen: 'Consulta, revisión, pruebas y resultados con agenda, formularios, recordatorios y facturación. También podología, nutrición u óptica.',
    h1: 'Software para clínicas y consultas médicas con agente de IA por WhatsApp',
    seoTitle: 'Software para clínicas y consultas con IA | Innovapp Clínica',
    seoDescription: 'Agenda, pacientes, formularios, recordatorios y facturación para consultas médicas, podología, nutrición u óptica, con un agente de IA en WhatsApp.',
    intro: 'Para consultas y especialidades que necesitan lo esencial bien hecho: agenda, ficha, formularios, recordatorios y facturación, con un agente de IA en WhatsApp. También podología, nutrición u óptica.',
    motivos: ['Consulta', 'Revisión', 'Pruebas', 'Resultados'],
    flujo: [
      'El paciente pide cita por WhatsApp, teléfono, la web o en persona.',
      'Recibe el formulario de alta por enlace y lo firma en el móvil.',
      'Recordatorios automáticos 24 h y 2 h antes, con confirmar o cancelar.',
      'Documentos e informes quedan en la ficha.',
      'Factura y cobro al terminar.',
    ],
    destacados: [
      { titulo: 'Agenda por profesional y sede', texto: 'Arrastrar para mover citas, también en tablet, sin dobles reservas.' },
      { titulo: 'Formularios por enlace', texto: 'Alta y anamnesis antes de la cita, con firma con el dedo.' },
      { titulo: 'Recordatorios', texto: 'A las 24 h y 2 h, respetando la franja horaria.' },
      { titulo: 'Facturación', texto: 'Ordinarias, simplificadas y rectificativas, con exportación para la gestoría.' },
    ],
  },
]

export const LICENCIAS_CLINICA = ['Esencial', 'Pro', 'Completa'] as const
export const PROFESIONALES_CLINICA = ['1', '2–5', '6–15', 'Más de 15'] as const

export function sectorPorSlug(slug: string): SectorClinica | undefined {
  return SECTORES_CLINICA.find(s => s.slug === slug)
}
