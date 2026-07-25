"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Frown,
  Heart,
  MapPin,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const EVENT_DATE = new Date("2026-08-29T12:00:00-03:00");

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Espaço+e+Lazer+Morada+do+Lago";

type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

type Attendance = "yes" | "no";

function calculateCountdown(): Countdown {
  const difference = EVENT_DATE.getTime() - Date.now();

  if (difference <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / (1000 * 60)) % 60),
    seconds: Math.floor((difference / 1000) % 60),
  };
}

export default function Home() {
  const [countdown, setCountdown] = useState<Countdown>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const [attendance, setAttendance] = useState<Attendance>("yes");
  const [quantity, setQuantity] = useState(1);
  const [guestNames, setGuestNames] = useState<string[]>([""]);
  const [showNamesModal, setShowNamesModal] = useState(false);
  const [messageType, setMessageType] = useState<Attendance | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setCountdown(calculateCountdown());

    const interval = setInterval(() => {
      setCountdown(calculateCountdown());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  function changeQuantity(value: number) {
    setQuantity(value);

    setGuestNames((previousNames) =>
      Array.from(
        { length: value },
        (_, index) => previousNames[index] ?? "",
      ),
    );

    setShowNamesModal(true);
  }

  function updateGuestName(index: number, value: string) {
    setGuestNames((previousNames) =>
      previousNames.map((name, currentIndex) =>
        currentIndex === index ? value : name,
      ),
    );
  }

  function selectAttendance(value: Attendance) {
    setAttendance(value);

    if (value === "no") {
      setQuantity(1);
      setGuestNames([""]);
      setShowNamesModal(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (attendance === "yes") {
      const hasEmptyName = guestNames.some((name) => !name.trim());

      if (hasEmptyName) {
        setShowNamesModal(true);
        return;
      }
    }

    if (attendance === "no" && !guestNames[0]?.trim()) {
      alert("Digite seu nome antes de confirmar a resposta.");
      return;
    }

    const names =
      attendance === "yes"
        ? guestNames.map((name) => name.trim())
        : [guestNames[0].trim()];

    setIsSubmitting(true);

    const { error } = await supabase.from("confirmacoes").insert({
      status: attendance,
      quantidade: attendance === "yes" ? quantity : 1,
      nomes: names,
    });

    setIsSubmitting(false);

    if (error) {
      console.error("Erro ao salvar confirmação:", error);
      alert("Não foi possível salvar sua resposta. Tente novamente.");
      return;
    }

    setMessageType(attendance);
  }

  function resetForm() {
    setAttendance("yes");
    setQuantity(1);
    setGuestNames([""]);
    setShowNamesModal(false);
    setMessageType(null);
    setIsSubmitting(false);
  }

  return (
    <main className="invitation-page">
      <div className="leaf-decoration leaf-left" />
      <div className="leaf-decoration leaf-right" />

      <section className="invitation-card entrance-animation">
        <div className="gold-border">
          <header className="invitation-header">
            <p className="small-title fade-up">DUAS GERAÇÕES,</p>

            <h1 className="fade-up delay-one">uma só celebração.</h1>

            <div className="ornament fade-up delay-two">
              <span />
              <Heart className="heart-animation" size={22} />
              <span />
            </div>

            <p className="introduction fade-up delay-two">
              Entre a maturidade dos 50 anos e a energia dos 18, existe um laço
              que o tempo fortalece todos os dias:
            </p>

            <p className="script-text fade-up delay-three">
              o amor entre pai e filho.
            </p>

            <p className="invitation-message fade-up delay-three">
              Venha comemorar conosco
              <br />
              dois momentos muito especiais!
            </p>
          </header>

          <section className="ages-section fade-up delay-three">
            <div className="age-person">
              <div className="age-number">50</div>
              <span className="age-label">— anos —</span>
              <small>de</small>
              <h2>ADISTON</h2>
            </div>

            <div className="ampersand">&amp;</div>

            <div className="age-person">
              <div className="age-number">18</div>
              <span className="age-label">— anos —</span>
              <small>de</small>
              <h2>JOÃO PEDRO</h2>
            </div>
          </section>

          <section className="special-message fade-up">
            <p className="chapters">DOIS CAPÍTULOS INCRÍVEIS,</p>

            <p className="script-text">
              escritos com amor e vividos intensamente.
            </p>

            <p className="guest-message">
              <Heart size={15} fill="currentColor" />
              VOCÊ É NOSSO CONVIDADO ESPECIAL
              <Heart size={15} fill="currentColor" />
            </p>

            <p>
              para celebrar os <strong>50 anos</strong> de Adiston
              <br />e os <strong>18 anos</strong> de João Pedro!
            </p>
          </section>

          <section className="countdown-section fade-up">
            <h3>FALTAM</h3>

            <div className="countdown-grid">
              <div>
                <strong>{countdown.days}</strong>
                <span>DIAS</span>
              </div>

              <div>
                <strong>{String(countdown.hours).padStart(2, "0")}</strong>
                <span>HORAS</span>
              </div>

              <div>
                <strong>{String(countdown.minutes).padStart(2, "0")}</strong>
                <span>MINUTOS</span>
              </div>

              <div>
                <strong>{String(countdown.seconds).padStart(2, "0")}</strong>
                <span>SEGUNDOS</span>
              </div>
            </div>
          </section>

          <section className="event-details fade-up">
            <div className="detail-item">
              <CalendarDays size={31} />
              <h3>DATA</h3>
              <p>29/08/2026</p>
            </div>

            <div className="detail-item">
              <Clock3 size={31} />
              <h3>HORÁRIO</h3>
              <p>12:00</p>
            </div>

            <div className="detail-item">
              <MapPin size={31} />
              <h3>LOCAL</h3>

              <p>
                Espaço e Lazer
                <br />
                Morada do Lago
              </p>

              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer">
                ABRIR NO MAPS
                <MapPin size={15} />
              </a>
            </div>
          </section>

          <section className="confirmation-section fade-up">
            <h2>CONFIRME SUA PRESENÇA</h2>

            <form onSubmit={handleSubmit}>
              <div className="attendance-options">
                <button
                  type="button"
                  className={attendance === "yes" ? "selected" : ""}
                  onClick={() => selectAttendance("yes")}
                >
                  <Heart size={17} />
                  Eu irei
                </button>

                <button
                  type="button"
                  className={attendance === "no" ? "selected" : ""}
                  onClick={() => selectAttendance("no")}
                >
                  <Frown size={17} />
                  Não irei
                </button>
              </div>

              {attendance === "yes" ? (
                <>
                  <label className="quantity-label">
                    Quantas pessoas irão?
                  </label>

                  <select
                    value={quantity}
                    onChange={(event) =>
                      changeQuantity(Number(event.target.value))
                    }
                  >
                    <option value={1}>1 pessoa</option>
                    <option value={2}>2 pessoas</option>
                    <option value={3}>3 pessoas</option>
                    <option value={4}>4 pessoas</option>
                    <option value={5}>5 pessoas</option>
                    <option value={6}>6 pessoas</option>
                  </select>

                  <button
                    className="names-button"
                    type="button"
                    onClick={() => setShowNamesModal(true)}
                  >
                    Informar nome dos convidados
                  </button>
                </>
              ) : (
                <input
                  type="text"
                  placeholder="Digite seu nome"
                  value={guestNames[0] ?? ""}
                  onChange={(event) => setGuestNames([event.target.value])}
                  required
                />
              )}

              <button
                className="confirm-button"
                type="submit"
                disabled={isSubmitting}
              >
                <Heart size={18} fill="currentColor" />
                {isSubmitting ? "SALVANDO..." : "CONFIRMAR RESPOSTA"}
              </button>
            </form>
          </section>

          <footer>
            <p>Sua presença tornará este dia</p>
            <strong>ainda mais inesquecível!</strong>
          </footer>
        </div>
      </section>

      {showNamesModal && attendance === "yes" && (
        <div className="modal-overlay">
          <div className="names-modal">
            <button
              className="close-modal"
              type="button"
              onClick={() => setShowNamesModal(false)}
              aria-label="Fechar"
            >
              <X size={22} />
            </button>

            <h2>Nome dos convidados</h2>

            <p>Informe o nome de cada pessoa que estará presente.</p>

            <div className="guest-inputs">
              {guestNames.map((guestName, index) => (
                <input
                  key={index}
                  type="text"
                  placeholder={`Nome da pessoa ${index + 1}`}
                  value={guestName}
                  onChange={(event) =>
                    updateGuestName(index, event.target.value)
                  }
                />
              ))}
            </div>

            <button
              className="save-names"
              type="button"
              onClick={() => {
                const hasEmptyName = guestNames.some(
                  (name) => !name.trim(),
                );

                if (hasEmptyName) {
                  alert("Preencha o nome de todas as pessoas.");
                  return;
                }

                setShowNamesModal(false);
              }}
            >
              Salvar nomes
            </button>
          </div>
        </div>
      )}

      {messageType && (
        <div className="modal-overlay">
          <div className="response-modal">
            {messageType === "yes" ? (
              <>
                <div className="celebration-icon">
                  <Heart size={62} fill="currentColor" />
                </div>

                <h2>Presença confirmada com carinho!</h2>

                <p>
                  Que alegria saber que você estará conosco! Sua presença
                  tornará esse momento ainda mais especial, cheio de amor,
                  celebração e boas lembranças.
                </p>

                <strong className="celebration-text">
                  Esperamos você para comemorar conosco! ✨
                </strong>
              </>
            ) : (
              <>
                <Frown size={58} />

                <h2>Sentiremos sua falta!</h2>

                <p>
                  Ficamos tristes por você não poder estar presente, mas
                  agradecemos muito por nos avisar. Você estará em nossos
                  pensamentos nesse momento tão especial.
                </p>
              </>
            )}

            <button type="button" onClick={resetForm}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </main>
  );
}