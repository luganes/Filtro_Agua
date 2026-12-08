// Contenido de la página (sacado de la presentación y los planos del Grupo 4)

export type ParteFiltro =
  | "camara1"
  | "valvula"
  | "tubo"
  | "malla"
  | "grava"
  | "arenaGruesa"
  | "arenaFina"
  | "carbon"
  | "membrana"
  | "salida";

export const pasos: {
  parte: ParteFiltro;
  num?: number;
  titulo: string;
  texto: string;
  foco: number; // altura (pulgadas) a la que mira la cámara
}[] = [
  {
    parte: "camara1",
    titulo: "Entra por el bajante",
    texto:
      "El agua que cae en el techo baja por el bajante y entra por arriba de la primera cámara. No hace falta bomba: todo el filtro funciona por gravedad.",
    foco: 24,
  },
  {
    parte: "camara1",
    num: 7,
    titulo: "Los sedimentos se asientan",
    texto:
      "En la cámara de recolección y sedimentos el agua pierde velocidad. La tierra, las hojas y lo más pesado se van al fondo cónico.",
    foco: 14,
  },
  {
    parte: "valvula",
    num: 8,
    titulo: "Purga de lodo",
    texto:
      "Abajo está la válvula de purga. Se abre de vez en cuando para sacar el lodo acumulado sin desarmar nada.",
    foco: 7,
  },
  {
    parte: "tubo",
    titulo: "Pasa por el tubo a 150°",
    texto:
      "El agua de arriba, que ya soltó lo más pesado, pasa a la segunda cámara por un tubo de Ø2 pulgadas con pendiente de 150° para que fluya sin estancarse.",
    foco: 20,
  },
  {
    parte: "malla",
    num: 1,
    titulo: "Malla de distribución",
    texto:
      "La primera malla reparte el agua sobre toda la superficie del filtro, así ninguna capa se gasta de un solo lado.",
    foco: 16,
  },
  {
    parte: "grava",
    num: 2,
    titulo: "Grava",
    texto: "La capa de piedra atrapa las partículas grandes que todavía quedan.",
    foco: 14,
  },
  {
    parte: "arenaGruesa",
    num: 3,
    titulo: "Arena gruesa",
    texto: "Retiene partículas medianas y protege a la arena fina de taparse rápido.",
    foco: 12,
  },
  {
    parte: "arenaFina",
    num: 4,
    titulo: "Arena fina",
    texto: "Atrapa las partículas finas que se escaparon de las capas de arriba.",
    foco: 10,
  },
  {
    parte: "carbon",
    num: 5,
    titulo: "Carbón activado",
    texto: "Reduce olores, sabores y compuestos orgánicos del agua.",
    foco: 8,
  },
  {
    parte: "membrana",
    num: 6,
    titulo: "Filtro de membrana",
    texto: "La última barrera, para lo más pequeño antes de salir.",
    foco: 6,
  },
  {
    parte: "salida",
    titulo: "Sale filtrada",
    texto:
      "El agua sale por la salida de Ø2 pulgadas hacia el envase. Cada capa está separada por mallas cada 2 pulgadas, así que se cambia solo el medio filtrante.",
    foco: 3,
  },
];

export const componentes: { num: number; nombre: string; detalle: string }[] = [
  { num: 1, nombre: "Malla de distribución", detalle: "Reparte el agua de forma pareja sobre las capas." },
  { num: 2, nombre: "Cámara de grava", detalle: "Atrapa las partículas grandes." },
  { num: 3, nombre: "Cámara de arena gruesa", detalle: "Retiene partículas medianas." },
  { num: 4, nombre: "Cámara de arena fina", detalle: "Atrapa partículas finas." },
  { num: 5, nombre: "Cámara de carbón activado", detalle: "Reduce olores, sabores y compuestos orgánicos." },
  { num: 6, nombre: "Filtro de membrana", detalle: "Última barrera antes de la salida." },
  { num: 7, nombre: "Cámara de recolección y sedimentos", detalle: "Recibe el agua del techo y deja asentar lo pesado." },
  { num: 8, nombre: "Válvula de purga de lodo", detalle: "Saca el lodo acumulado sin desarmar el filtro." },
];

export const specs: { valor: string; unidad?: string; label: string }[] = [
  { valor: "28.5", unidad: "in", label: "Altura total" },
  { valor: "Ø2", unidad: "in", label: "Tubo de conexión a 150°" },
  { valor: "0.25", unidad: "in", label: "Pared impresa en 3D" },
  { valor: "2", unidad: "in", label: "Separación entre mallas" },
  { valor: "5", label: "Capas de filtración" },
  { valor: "1:6", label: "Escala de los planos" },
];

export const problema = [
  {
    titulo: "Se pierde el servicio de agua",
    texto:
      "Huracanes, terremotos e inundaciones dañan las tuberías y los sistemas de distribución, y las comunidades se quedan sin agua segura.",
  },
  {
    titulo: "Riesgo para la salud y la vida diaria",
    texto:
      "Cocinar, bañarse, lavar y la higiene se afectan, y tomar agua contaminada aumenta el riesgo de enfermarse.",
  },
  {
    titulo: "Las familias necesitan una alternativa",
    texto:
      "El agua de lluvia de los bajantes del techo está disponible durante las tormentas, pero hay que filtrarla antes de usarla.",
  },
];

export const proceso = [
  {
    fase: "Ideación",
    titulo: "Tres conceptos",
    texto:
      "Cada integrante hizo un boceto: un filtro al desagüe con canasta y tanque de 55 galones, una unidad compacta con cámara de sedimentos y capas, y un filtro exterior para huracanes.",
  },
  {
    fase: "Decisión",
    titulo: "Concepto 2 · 94 puntos",
    texto:
      "Ganó en la matriz ponderada (modelado CAD, claridad de dibujo, ensamblaje, viabilidad y utilidad): pocas piezas, ensamblaje simple y se imprime en secciones con pocos soportes.",
  },
  {
    fase: "Refinamiento",
    titulo: "Más simple, mejor flujo",
    texto:
      "Tubo con pendiente a 150°, se eliminó la canasta, se ajustaron las dimensiones de las cámaras y se simplificó la geometría para el dibujo y la impresión.",
  },
  {
    fase: "Diseño final",
    titulo: "Listo para fabricar",
    texto: "Modelo sólido 3D en AutoCAD, vistas acotadas a escala 1:6 y vista en sección A-A.",
  },
];

export const comparacion = [
  { nombre: "Filtro de bajante", hace: "Filtra los residuos del agua de lluvia", limite: "Una sola función" },
  { nombre: "Desviador de primer lavado", hace: "Desvía el primer lavado del techo", limite: "Requiere piezas aparte" },
  { nombre: "Barril plegable de lluvia", hace: "Recoge y almacena el agua", limite: "No filtra activamente" },
  { nombre: "Kit de filtro de emergencia", hace: "Purifica el agua", limite: "Cartuchos de reemplazo propietarios" },
  {
    nombre: "Nuestro Filtro de Emergencia",
    hace: "Separa sedimentos y filtra por capas en una sola unidad",
    limite: "Se imprime en 3D; solo se cambia el medio filtrante",
    nuestro: true,
  },
];

export const equipo = ["Kiamarys Fernández Ortiz", "Ivaniel J. Rosa Collazo", "Luis Añeses Vélez"];
