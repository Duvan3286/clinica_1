import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { sendEmail } from "../../../lib/sendEmail";

// Path al archivo JSON
const DATA_PATH = path.join(process.cwd(), "data", "citas.json");

// Email del dueño (desde .env.local)
const OWNER_EMAIL = process.env.OWNER_EMAIL;

// Duración de la cita en minutos
const DURATION_MINUTES = 60;

// Leer archivo JSON
async function readDB() {
  try {
    const raw = await fs.readFile(DATA_PATH, "utf8");
    return JSON.parse(raw || "[]");
  } catch {
    return [];
  }
}

// Guardar archivo JSON
async function writeDB(citas) {
  await fs.writeFile(DATA_PATH, JSON.stringify(citas, null, 2));
}

// Función correcta para formatear fechas del Calendar
function formatForCalendar(date) {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { nombre, email, telefono, servicio, fechaHora, notas } = body;

    // 1️⃣ Guardar nueva cita
    const citas = await readDB();

    const nueva = {
      id: Date.now(),
      nombre,
      email,
      telefono,
      servicio,
      fechaHora,
      notas,
    };

    citas.push(nueva);
    await writeDB(citas);

    // 2️⃣ Datos para email
    const fecha = fechaHora.slice(0, 10);
    const hora = fechaHora.slice(11, 16);

    // 3️⃣ Google Calendar Link — 100% exacto y sin desfases
    const startDate = new Date(fechaHora);
    const endDate = new Date(startDate.getTime() + DURATION_MINUTES * 60000);

    const start = formatForCalendar(startDate);
    const end = formatForCalendar(endDate);

    const calendarLink =
      `https://calendar.google.com/calendar/render?action=TEMPLATE` +
      `&text=${encodeURIComponent(servicio)}` +
      `&details=${encodeURIComponent("Cita con " + nombre)}` +
      `&dates=${start}/${end}`;

    // 4️⃣ Enviar correo al dueño
    await sendEmail({
      to: OWNER_EMAIL,
      subject: `Nueva cita agendada - ${nombre}`,
      html: `
        <h2>Nueva cita agendada</h2>
        <p><strong>Paciente:</strong> ${nombre}</p>
        <p><strong>Servicio:</strong> ${servicio}</p>
        <p><strong>Fecha:</strong> ${fecha}</p>
        <p><strong>Hora:</strong> ${hora}</p>
        <p><strong>Teléfono:</strong> ${telefono}</p>
        <p><strong>Notas:</strong> ${notas || "N/A"}</p>
        <br />
        <a href="${calendarLink}">
          ➕ Agregar a Google Calendar
        </a>
      `,
    });

    // 5️⃣ Respuesta al frontend
    return NextResponse.json({
      ok: true,
      cita: nueva,
      calendarLink,
    });
  } catch (err) {
    console.error("Error creando cita:", err);
    return NextResponse.json(
      { error: "Error al crear la cita" },
      { status: 500 }
    );
  }
}
