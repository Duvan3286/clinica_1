"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";

export default function AvailableSlots({ date }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedHour, setSelectedHour] = useState(null);

  const [form, setForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    servicio: "Consulta",
    notas: "",
  });

  const [booking, setBooking] = useState(false);
  const [open, setOpen] = useState(false);

  // ⭐ Nuevo modal de éxito ⭐
  const [successOpen, setSuccessOpen] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // Cargar horarios
  useEffect(() => {
    if (!date) return;

    const fetchSlots = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/citas/available?date=${date}`);
        const data = await res.json();
        setSlots(data.available ?? []);
      } catch (err) {
        console.error(err);
        toast("Error al cargar horarios", {
          description: "No se pudieron obtener las horas disponibles.",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSlots();
  }, [date]);

  const handleSelectHour = (h) => {
    setSelectedHour(h);
    setOpen(true);
  };

  const handleBook = async () => {
    const { nombre, email, telefono, servicio, notas } = form;

    if (!nombre.trim() || !email.trim()) {
      return toast("Campos incompletos", {
        description: "Ingresa nombre y correo para reservar.",
      });
    }

    setBooking(true);

    try {
      const fechaHora = `${date}T${selectedHour}:00`;

      const res = await fetch("/api/citas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          email,
          telefono,
          servicio,
          fechaHora,
          notas,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return toast("Error al reservar", {
          description: data.error || "Ocurrió un problema con la reserva.",
        });
      }

      // Guardar info para el modal de éxito ⭐
      setSuccessInfo({
        nombre,
        servicio,
        hora: selectedHour,
        fecha: date,
      });

      // Limpiar form
      setForm({
        nombre: "",
        email: "",
        telefono: "",
        servicio: "Consulta",
        notas: "",
      });

      setOpen(false);
      setSuccessOpen(true);

      // refrescar horarios
      const r2 = await fetch(`/api/citas/available?date=${date}`);
      const d2 = await r2.json();
      setSlots(d2.available ?? []);
    } catch (err) {
      console.error(err);
      toast("Error inesperado", {
        description: "No se pudo completar la reserva.",
      });
    } finally {
      setBooking(false);
    }
  };

  if (!date)
    return (
      <p className="text-center text-stone-500">
        Selecciona una fecha en el calendario
      </p>
    );

  return (
    <div className="mt-6">
      <h3 className="text-xl font-semibold mb-3 text-stone-700">
        Horas disponibles para {date}
      </h3>

      {loading ? (
        <p className="text-stone-600">Cargando horarios...</p>
      ) : slots.length === 0 ? (
        <p className="text-red-600">No hay horas disponibles ese día</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {slots.map((h) => (
            <button
              key={h}
              onClick={() => handleSelectHour(h)}
              className="px-3 py-2 rounded-lg border font-medium transition duration-200 bg-white border-gray-300 hover:bg-gray-100"
            >
              {h}
            </button>
          ))}
        </div>
      )}

      {/* Modal de reserva */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              Reservar cita
            </DialogTitle>
          </DialogHeader>

          {/* RESUMEN DE LA CITA */}
          <div className="text-center mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-lg font-semibold text-blue-700">Resumen de la cita</p>
            <p className="text-3xl font-bold text-blue-900 mt-1">{selectedHour}</p>
            <p className="text-xl text-blue-800">{date}</p>
          </div>

          {/* FORMULARIO */}
          <input
            value={form.nombre}
            onChange={(e) => updateField("nombre", e.target.value)}
            placeholder="Nombre"
            className="w-full mb-3 px-4 py-2 rounded-lg border border-gray-300"
          />
          <input
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="Correo"
            className="w-full mb-3 px-4 py-2 rounded-lg border border-gray-300"
          />
          <input
            value={form.telefono}
            onChange={(e) => updateField("telefono", e.target.value)}
            placeholder="Teléfono"
            className="w-full mb-3 px-4 py-2 rounded-lg border border-gray-300"
          />
          <input
            value={form.servicio}
            onChange={(e) => updateField("servicio", e.target.value)}
            placeholder="Servicio"
            className="w-full mb-3 px-4 py-2 rounded-lg border border-gray-300"
          />
          <textarea
            value={form.notas}
            onChange={(e) => updateField("notas", e.target.value)}
            placeholder="Notas"
            className="w-full mb-4 px-4 py-2 rounded-lg border border-gray-300"
          />

          <DialogFooter className="flex justify-between">
            <button
              onClick={handleBook}
              disabled={booking}
              className="bg-[#4A6D9C] hover:bg-[#3F5A86] text-white px-5 py-2 rounded-lg"
            >
              {booking ? "Reservando..." : "Confirmar"}
            </button>

            <button
              onClick={() => setOpen(false)}
              className="px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
            >
              Cancelar
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ⭐ MODAL DE ÉXITO ⭐ */}
      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="max-w-md text-center py-10">

          <DialogHeader>
            <DialogTitle className="text-3xl font-bold text-green-600">
              ¡Cita agendada con éxito! ✔️
            </DialogTitle>
            <DialogDescription className="text-xl mt-2">
              Tu cita fue reservada exitosamente
            </DialogDescription>
          </DialogHeader>

          {successInfo && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-xl">
              <p className="text-3xl font-bold text-green-800">
                {successInfo.hora}
              </p>
              <p className="text-xl text-green-700 mt-1">
                {successInfo.fecha}
              </p>

              <p className="text-lg text-green-700 mt-3">
                <span className="font-semibold">Paciente:</span> {successInfo.nombre}
              </p>

              <p className="text-lg text-green-700">
                <span className="font-semibold">Servicio:</span> {successInfo.servicio}
              </p>
            </div>
          )}

          <div className="mt-8">
            <button
              onClick={() => setSuccessOpen(false)}
              className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg text-lg"
            >
              Aceptar
            </button>
          </div>

        </DialogContent>
      </Dialog>
    </div>
  );
}
